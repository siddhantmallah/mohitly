// Keeps one copy of the diary in the signed-in person's own Google Drive, and joins it with this
// phone's when they differ. The phone stays the main copy: everything works offline and is copied later.
import { useSyncExternalStore } from 'react';
import { CloudError, type RemoteFile } from './cloudStore';
import { cloudStore } from './google';
import { diaryOf, mergeDiaries, type Diary } from './merge';
import { localPhoto, readPhoto, savePhoto } from './photos';
import type { AppState, useStore } from './store';

const FILE = 'mohitly-diary.json';
const PHOTO = 'photo-';
const PHOTOS_PER_RUN = 25;
type Dispatch = ReturnType<typeof useStore>['dispatch'];

// ---- what the screens show about it ----------------------------------------------------------

export type CloudStatus = { busy: boolean; error?: string; needsSignIn?: boolean };
let status: CloudStatus = { busy: false };
const watchers = new Set<() => void>();
const setStatus = (s: CloudStatus) => { status = s; watchers.forEach((f) => f()); };
const subscribe = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export const useCloudStatus = () => useSyncExternalStore(subscribe, () => status, () => status);

// ---- the file --------------------------------------------------------------------------------

const nameOf = (uri: string) => uri.split('/').pop()!;

export const encode = (s: AppState) =>
  JSON.stringify({ app: 'Mohitly', version: 2, data: { ...diaryOf(s), meals: s.meals.map(({ photoUri, ...m }) => (photoUri ? { ...m, photoName: nameOf(photoUri) } : m)) } });

export function decode(text: string): Diary {
  let v: { app?: string; data?: Diary } = {};
  try { v = JSON.parse(text) as typeof v; } catch { /* handled below */ }
  if (v.app !== 'Mohitly' || !v.data) throw new CloudError('other', 'The copy in Google Drive could not be read.');
  const meals = (v.data.meals ?? []).map((m) => {
    const uri = m.photoName ? localPhoto(m.photoName) : undefined;
    return uri ? { ...m, photoUri: uri, photoName: undefined } : m;
  });
  return { ...v.data, meals };
}

const mainOf = (files: RemoteFile[]) => files.filter((f) => f.name === FILE).sort((a, b) => b.at.localeCompare(a.at))[0] as RemoteFile | undefined;

/** The copy already in the account, if there is one. */
export async function peek(): Promise<{ diary: Diary; rev: string } | null> {
  const store = cloudStore();
  const main = mainOf(await store.list());
  return main ? { diary: decode(await store.readText(main.id)), rev: main.rev } : null;
}

// ---- keeping both sides the same -------------------------------------------------------------

let running: Promise<boolean> | null = null;
let sent = ''; // the last text that went up, to skip copies that would change nothing

/** Copies the diary up, first joining in anything another phone added. Resolves true when both sides
 *  match. Asked for while one is under way, it runs once more afterwards so the newest change is in. */
export async function sync(get: () => AppState, dispatch: Dispatch): Promise<boolean> {
  if (running) await running;
  running ??= run(get, dispatch).finally(() => { running = null; });
  return running;
}

async function run(get: () => AppState, dispatch: Dispatch): Promise<boolean> {
  const account = get().cloud.account;
  if (!account) return false;
  const same = () => get().cloud.account?.id === account.id; // false once signed out
  setStatus({ busy: true });
  try {
    const store = cloudStore();
    const files = await store.list();
    const main = mainOf(files);
    let mine = get();
    const changedElsewhere = !!main && main.rev !== mine.cloud.rev;
    if (changedElsewhere) {
      const diary = decode(await store.readText(main.id));
      if (!same()) return false;
      mine = mergeDiaries(get(), diary);
      dispatch({ type: 'merge', diary });
    }
    const text = encode(mine);
    let rev = main?.rev;
    if (text !== sent || changedElsewhere || !main) {
      rev = (await store.write(FILE, text, main?.id)).rev;
      sent = text;
    }
    if (!same()) return false;
    dispatch({ type: 'cloud', patch: { rev, lastAt: new Date().toISOString() } });
    await copyPhotos(mine, files, dispatch, !changedElsewhere);
    setStatus({ busy: false });
    return true;
  } catch (e) {
    const c = e instanceof CloudError ? e : new CloudError('other', 'The copy to Google did not finish. It will try again.');
    setStatus({ busy: false, error: c.message, needsSignIn: c.kind === 'auth' });
    return false;
  }
}

/** Photos go one by one, a few each time, once the diary itself is safe. */
async function copyPhotos(s: AppState, files: RemoteFile[], dispatch: Dispatch, tidy: boolean) {
  const store = cloudStore();
  const have = new Map(files.filter((f) => f.name.startsWith(PHOTO)).map((f) => [f.name.slice(PHOTO.length), f]));
  let left = PHOTOS_PER_RUN;
  for (const m of [...s.meals].reverse()) { // newest first
    if (left <= 0) return;
    if (m.photoUri && !have.has(nameOf(m.photoUri))) {
      const bytes = await readPhoto(m.photoUri);
      if (bytes?.length) { await store.write(PHOTO + nameOf(m.photoUri), bytes); left--; }
    } else if (!m.photoUri && m.photoName && have.has(m.photoName)) {
      dispatch({ type: 'mealPhoto', id: m.id, uri: await savePhoto(m.photoName, await store.readBytes(have.get(m.photoName)!.id)) });
      left--;
    }
  }
  if (!tidy) return;
  // Photos of deleted meals go too, once a day old: another phone may still be adding its meal.
  const used = new Set(s.meals.map((m) => (m.photoUri ? nameOf(m.photoUri) : m.photoName)));
  const old = new Date(Date.now() - 86_400_000).toISOString();
  for (const [name, f] of have) if (!used.has(name) && f.at < old) await store.remove(f.id);
}

/** Deletes everything Mohitly keeps in the account. */
export async function deleteCloudCopy() {
  if (running) await running;
  const store = cloudStore();
  for (const f of await store.list()) await store.remove(f.id);
  sent = '';
}

export function resetCloudStatus() {
  sent = '';
  setStatus({ busy: false });
}
