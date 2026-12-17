// Where the diary is kept on the phone: one JSON file, written in full to a second file first and
// then swapped in, so a crash or a full disk mid-save never damages the copy already there.
//
// Earlier versions kept it in AsyncStorage, which on Android is one database row. Rows over about
// 2 MB can't be read back, so a long diary would have become unreadable. That copy is read once.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

const LEGACY_KEY = 'mohitly/state/v1';
const dir = () => new Directory(Paths.document, 'diary');
const at = (name: string) => new File(dir(), name);
const MAIN = 'diary.json';
const NEXT = 'diary.next.json';
const PREV = 'diary.prev.json';

async function read(f: File): Promise<unknown | undefined> {
  try {
    const v = JSON.parse(await f.text()) as unknown;
    return v && typeof v === 'object' ? v : undefined;
  } catch {
    return undefined;
  }
}

/** The saved state, or null on a first launch. Throws when something is saved but can't be read,
 *  so the caller never mistakes a damaged diary for an empty one. */
export async function loadState(): Promise<unknown | null> {
  const files = [MAIN, NEXT, PREV].map(at).filter((f) => f.exists);
  for (const f of files) {
    const v = await read(f);
    if (v) return v;
  }
  const raw = await AsyncStorage.getItem(LEGACY_KEY);
  if (raw) return JSON.parse(raw) as unknown;
  if (files.length) throw new Error('The saved diary could not be read.');
  return null;
}

let queue: Promise<void> = Promise.resolve();

/** Saves run one after another, so an older state can never land on top of a newer one. */
export function saveState(json: string): Promise<void> {
  queue = queue.catch(() => {}).then(async () => {
    const d = dir();
    if (!d.exists) d.create({ intermediates: true });
    const next = at(NEXT);
    if (next.exists) next.delete();
    next.create();
    await next.write(json);
    const main = at(MAIN);
    if (main.exists) {
      const prev = at(PREV);
      if (prev.exists) prev.delete();
      await main.move(prev);
    }
    await at(NEXT).move(at(MAIN));
    // Two good copies now exist, so the one from before version 1.3 can go.
    if (at(PREV).exists) await AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
  });
  return queue;
}

/** Deletes every copy the app keeps: current, previous, set aside and from older versions. */
export function eraseStorage(): Promise<void> {
  queue = queue.catch(() => {}).then(async () => {
    for (const x of new Directory(Paths.document).list()) {
      if (x instanceof Directory && /^diary(-unreadable-\d+)?$/.test(x.name)) x.delete();
    }
    await AsyncStorage.removeItem(LEGACY_KEY);
  });
  return queue;
}

/** Sets an unreadable diary aside (it is kept, not deleted) so the app can start again. */
export async function setAside() {
  const d = dir();
  if (d.exists) await d.move(new Directory(Paths.document, `diary-unreadable-${Date.now()}`));
  await AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
}
