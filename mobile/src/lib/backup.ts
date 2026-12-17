// Backups to a folder the user picks (Downloads, Documents, an SD card...). The folder is outside
// the app, so it survives uninstalling: install Mohitly again, tap Restore, pick the same folder.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { diaryOf } from './merge';
import type { AppState } from './store';

export const BACKUP_FILE = 'mohitly-backup.json';
const PHOTOS = 'mohitly-photos';
const VERSION = 1;

type Entry = Directory | File;
const nameOf = (e: Entry) => decodeURIComponent(e.uri.replace(/\/$/, '').split(/%2F|\//).pop() ?? '');
const find = (dir: Directory, name: string) => dir.list().find((e) => nameOf(e) === name || e.name === name);

export type BackupResult = { at: string; meals: number; photos: number; sizeKb: number };

/** Ask for a folder. Throws if the user backs out. */
export async function pickFolder() {
  return Directory.pickDirectoryAsync();
}

/** Write the whole diary, plus meal photos not already in the folder. */
export async function writeBackup(state: AppState, dirUri: string): Promise<BackupResult> {
  const dir = new Directory(dirUri);
  const at = new Date().toISOString();
  const data = diaryOf(state);
  const meals = state.meals.map((m) => (m.photoUri ? { ...m, photoUri: undefined, photoName: m.photoUri.split('/').pop() } : m));
  const json = JSON.stringify({ app: 'Mohitly', version: VERSION, at, data: { ...data, meals } });

  const existing = find(dir, BACKUP_FILE);
  const file = existing instanceof File ? existing : dir.createFile(BACKUP_FILE, 'application/json');
  await file.write(json);
  // Read it back: a full SD card or a folder that was moved can fail without an error.
  const saved = find(dir, BACKUP_FILE);
  const back = saved instanceof File ? await saved.text() : '';
  if (back.length !== json.length) throw new Error('the copy in that folder is incomplete');

  let photos = 0;
  const withPhotos = state.meals.filter((m) => m.photoUri);
  if (withPhotos.length) {
    const found = find(dir, PHOTOS);
    const pdir = found instanceof Directory ? found : dir.createDirectory(PHOTOS);
    const have = new Set(pdir.list().map(nameOf));
    for (const m of withPhotos) {
      const name = m.photoUri!.split('/').pop()!;
      if (have.has(name)) { photos++; continue; }
      try {
        const src = new File(m.photoUri!);
        if (!src.exists) continue;
        await pdir.createFile(name, 'image/jpeg').write(await src.bytes());
        photos++;
      } catch {
        // One unreadable photo should not stop the backup.
      }
    }
  }
  return { at, meals: state.meals.length, photos, sizeKb: Math.round(json.length / 1024) };
}

export type BackupPreview = { at: string; meals: number; days: number; vitals: number; labs: number; state: AppState; dirUri: string };

/** Read a backup from a folder, copying its photos back into the app. */
export async function readBackup(dirUri: string): Promise<BackupPreview> {
  const dir = new Directory(dirUri);
  const file = find(dir, BACKUP_FILE);
  if (!(file instanceof File)) throw new Error(`No ${BACKUP_FILE} in that folder. Pick the folder you backed up to.`);
  type Saved = Omit<AppState, 'meals'> & { meals: (AppState['meals'][number] & { photoName?: string })[] };
  const parsed = JSON.parse(await file.text()) as { app?: string; at: string; data: Saved };
  if (parsed.app !== 'Mohitly' || !parsed.data) throw new Error('That file is not a Mohitly backup.');

  const pfound = find(dir, PHOTOS);
  const local = new Directory(Paths.document, 'meal-photos');
  if (!local.exists) local.create();
  const meals = parsed.data.meals.map(({ photoName, ...m }) => {
    if (!photoName || !(pfound instanceof Directory)) return m;
    try {
      const src = find(pfound, photoName);
      const dest = new File(local, photoName);
      if (src instanceof File && !dest.exists) src.copySync(dest);
      return dest.exists ? { ...m, photoUri: dest.uri } : m;
    } catch {
      return m;
    }
  });
  const state = { ...parsed.data, meals } as AppState;
  return {
    at: parsed.at, state, dirUri,
    meals: meals.length,
    days: new Set(meals.map((m) => m.date)).size,
    vitals: state.vitals?.length ?? 0,
    labs: state.labs?.length ?? 0,
  };
}

/** Delete every meal photo the app keeps (used when erasing everything). */
export function deleteAllPhotos() {
  if (Platform.OS === 'web') return;
  const d = new Directory(Paths.document, 'meal-photos');
  if (d.exists) d.delete();
}

/** Delete a meal's photo from the app's storage (the backup folder keeps its copy). */
export function deletePhoto(uri?: string) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone.
  }
}
