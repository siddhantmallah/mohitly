// Meal photos in the app's own storage, as bytes for copying to and from the cloud.
import { Directory, File, Paths } from 'expo-file-system';
import type { Bytes } from './cloudStore';

const dir = () => {
  const d = new Directory(Paths.document, 'meal-photos');
  if (!d.exists) d.create();
  return d;
};

/** This phone's copy of a meal photo, when it has one. */
export function localPhoto(name: string) {
  const f = new File(dir(), name);
  return f.exists ? f.uri : undefined;
}

export async function readPhoto(uri: string): Promise<Bytes | null> {
  const f = new File(uri);
  return f.exists ? new Uint8Array(await f.bytes()) : null;
}

export async function savePhoto(name: string, bytes: Bytes) {
  const f = new File(dir(), name);
  if (!f.exists) f.create();
  await f.write(bytes);
  return f.uri;
}
