// Google sign-in. Asks for the name, the email and one folder in the person's Drive that only Mohitly
// can see.
import { DEMO, GOOGLE_WEB_CLIENT_ID } from '@/config';
import { CloudError, type CloudStore } from './cloudStore';
import { DEMO_ACCOUNT, demoStore } from './demo';
import { driveStore } from './drive';
import type { Account } from './store';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
type Lib = typeof import('@react-native-google-signin/google-signin');
let lib: Lib | null = null;

/** Loaded only when used, so a phone without Google services still opens the app. */
function google(): Lib['GoogleSignin'] {
  if (!lib) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily on purpose
    lib = require('@react-native-google-signin/google-signin') as Lib;
    lib.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, scopes: [SCOPE] });
  }
  return lib.GoogleSignin;
}

const AGAIN = 'Google needs you to sign in again.';
// Google's library reports a missing connection as status code 7.
const isOffline = (e: unknown) => (e as { code?: string })?.code === '7' || /network/i.test(String(e));

/** Null when the person closes Google's window. */
export async function signIn(): Promise<Account | null> {
  if (DEMO) { await new Promise((r) => setTimeout(r, 900)); return DEMO_ACCOUNT; }
  const g = google();
  try {
    await g.hasPlayServices({ showPlayServicesUpdateDialog: true });
    let r = await g.signIn();
    if (r.type !== 'success') return null;
    if (!r.data.scopes.includes(SCOPE)) {
      const more = await g.addScopes({ scopes: [SCOPE] });
      if (more?.type !== 'success') {
        await g.signOut();
        throw new CloudError('auth', 'To keep your diary, Mohitly needs its own folder in your Drive. It cannot see anything else there.');
      }
      r = more;
    }
    const u = r.data.user;
    return { id: u.id, email: u.email, name: u.name ?? u.givenName ?? '', photo: u.photo ?? undefined };
  } catch (e) {
    if (e instanceof CloudError) throw e;
    const code = (e as { code?: string }).code;
    if (code === lib!.statusCodes.IN_PROGRESS) return null;
    if (code === lib!.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new CloudError('other', 'This phone has no Google Play services, so Google sign-in is not available.');
    // Code 10: Google does not know this copy of the app (its package name and signing key are not registered).
    if (code === '10' || /DEVELOPER_ERROR/.test(String(e))) throw new CloudError('other', 'Google sign-in is not set up for this copy of Mohitly yet.');
    throw isOffline(e) ? new CloudError('offline', 'No internet connection.') : new CloudError('other', 'Google sign-in did not work. Please try again.');
  }
}

export async function signOut() {
  if (!DEMO) await google().signOut();
}

/** Signs out and removes Mohitly from the Google account's connected apps. */
export async function revoke() {
  if (DEMO) return;
  await google().revokeAccess().catch(() => {});
  await google().signOut();
}

const drive = driveStore({
  async token() {
    const g = google();
    try {
      if (!g.getCurrentUser() && (await g.signInSilently()).type !== 'success') throw new CloudError('auth', AGAIN);
      return (await g.getTokens()).accessToken;
    } catch (e) {
      if (e instanceof CloudError) throw e;
      throw isOffline(e) ? new CloudError('offline', 'No internet connection.') : new CloudError('auth', AGAIN);
    }
  },
  async expired(token) { await google().clearCachedAccessToken(token); },
});

export const cloudStore = (): CloudStore => (DEMO ? demoStore : drive);
