// Pretend Google account and Drive for test builds (EXPO_PUBLIC_DEMO=1). The files sit in a separate
// folder that "erase" and "sign out" don't touch, the way a real cloud copy would survive them.
import { Directory, File, Paths } from 'expo-file-system';
import type { CloudStore } from './cloudStore';
import type { Account } from './store';

export const DEMO_ACCOUNT: Account = { id: 'demo-1', email: 'test.user@example.com', name: 'Asha Test' };

const dir = () => {
  const d = new Directory(Paths.document, 'demo-cloud');
  if (!d.exists) d.create();
  return d;
};
const info = (f: File) => ({ id: f.name, name: f.name, rev: `${f.size}-${f.modificationTime ?? 0}`, at: new Date(f.modificationTime ?? 0).toISOString() });

export const demoStore: CloudStore = {
  async list() {
    await new Promise((r) => setTimeout(r, 500));
    return dir().list().filter((e): e is File => e instanceof File).map(info);
  },
  readText: (id) => new File(dir(), id).text(),
  readBytes: async (id) => new Uint8Array(await new File(dir(), id).bytes()),
  async write(name, data) {
    const f = new File(dir(), name);
    if (f.exists) f.delete();
    f.create();
    await f.write(data);
    return info(f);
  },
  async remove(id) {
    const f = new File(dir(), id);
    if (f.exists) f.delete();
  },
};
