// Browser preview: the diary lives in localStorage under the same key as before.
const KEY = 'mohitly/state/v1';

export async function loadState(): Promise<unknown | null> {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as unknown) : null;
}

export async function saveState(json: string) {
  localStorage.setItem(KEY, json);
}

export async function eraseStorage() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(`${KEY}/unreadable`);
}

export async function setAside() {
  const raw = localStorage.getItem(KEY);
  if (raw) localStorage.setItem(`${KEY}/unreadable`, raw);
  localStorage.removeItem(KEY);
}
