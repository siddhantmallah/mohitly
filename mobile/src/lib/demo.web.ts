import type { CloudStore } from './cloudStore';
import type { Account } from './store';

export const DEMO_ACCOUNT: Account = { id: 'demo-1', email: 'test.user@example.com', name: 'Asha Test' };

const K = 'demo-cloud/';
const info = (name: string, v: string) => ({ id: name, name, rev: `${v.length}-${v.slice(-200)}`, at: new Date().toISOString() });

export const demoStore: CloudStore = {
  list: async () => Object.keys(localStorage).filter((k) => k.startsWith(K)).map((k) => info(k.slice(K.length), localStorage.getItem(k)!)),
  readText: async (id) => localStorage.getItem(K + id) ?? '',
  readBytes: async () => new Uint8Array(),
  async write(name, data) {
    const v = typeof data === 'string' ? data : '';
    localStorage.setItem(K + name, v);
    return info(name, v);
  },
  remove: async (id) => localStorage.removeItem(K + id),
};
