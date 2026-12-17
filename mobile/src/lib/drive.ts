// Google Drive's hidden per-app folder (appDataFolder). Only Mohitly can read it, it counts towards the
// person's own storage, and Mohitly has no access to anything else in their Drive.
import { CloudError, type CloudStore, type RemoteFile } from './cloudStore';

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FIELDS = 'id,name,md5Checksum,modifiedTime';
type Raw = { id: string; name: string; md5Checksum?: string; modifiedTime?: string };
const toFile = (f: Raw): RemoteFile => ({ id: f.id, name: f.name, rev: f.md5Checksum ?? f.modifiedTime ?? '', at: f.modifiedTime ?? '' });

export function driveStore(auth: { token(): Promise<string>; expired(token: string): Promise<void> }): CloudStore {
  const call = async (url: string, init: RequestInit = {}, again = true): Promise<Response> => {
    const token = await auth.token();
    let res: Response;
    try {
      res = await fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
    } catch {
      throw new CloudError('offline', 'No internet connection.');
    }
    if (res.ok) return res;
    if (res.status === 401 && again) { await auth.expired(token); return call(url, init, false); }
    const text = await res.text().catch(() => '');
    if (res.status === 401 || /insufficient/i.test(text)) throw new CloudError('auth', 'Google needs you to sign in again.');
    if (/storageQuotaExceeded/.test(text)) throw new CloudError('full', 'Your Google storage is full.');
    throw new CloudError('other', `Google Drive answered with error ${res.status}.`);
  };

  return {
    async list() {
      const out: RemoteFile[] = [];
      let page = '';
      do {
        const url = `${API}?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(${FIELDS})${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`;
        const r = (await (await call(url)).json()) as { files: Raw[]; nextPageToken?: string };
        out.push(...r.files.map(toFile));
        page = r.nextPageToken ?? '';
      } while (page);
      return out;
    },
    readText: async (id) => (await call(`${API}/${id}?alt=media`)).text(),
    readBytes: async (id) => new Uint8Array(await (await call(`${API}/${id}?alt=media`)).arrayBuffer()),
    async write(name, data, id) {
      let target = id;
      if (!target) {
        const made = await call(`${API}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, parents: ['appDataFolder'] }) });
        target = ((await made.json()) as { id: string }).id;
      }
      const type = typeof data === 'string' ? 'application/json' : 'image/jpeg';
      const res = await call(`${UPLOAD}/${target}?uploadType=media&fields=${FIELDS}`, { method: 'PATCH', headers: { 'Content-Type': type }, body: data });
      return toFile((await res.json()) as Raw);
    },
    remove: async (id) => { await call(`${API}/${id}`, { method: 'DELETE' }); },
  };
}
