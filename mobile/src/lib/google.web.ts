// The browser preview only has the pretend account.
import { DEMO } from '@/config';
import { CloudError } from './cloudStore';
import { DEMO_ACCOUNT, demoStore } from './demo';

export async function signIn() {
  if (!DEMO) throw new CloudError('other', 'Sign-in needs the phone app.');
  await new Promise((r) => setTimeout(r, 700));
  return DEMO_ACCOUNT;
}
export const signOut = async () => {};
export const revoke = async () => {};
export const cloudStore = () => demoStore;
