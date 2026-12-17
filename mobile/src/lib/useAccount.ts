import { useCallback, useEffect, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';
import { deleteAllPhotos } from './backup';
import { deleteCloudCopy, peek, resetCloudStatus, sync } from './cloud';
import { revoke, signIn as googleSignIn, signOut as googleSignOut } from './google';
import { isEmpty, type Diary } from './merge';
import { eraseStorage } from './storage';
import { useStore, type Account } from './store';

type Remote = { diary: Diary; rev: string };
export type SignedIn = {
  account: Account;
  /** new: nothing was saved before. restored: this phone was empty, so the saved diary is back.
   *  ask: both sides have a diary and the person should choose. */
  result: 'new' | 'restored' | 'ask';
  remote?: Remote;
};

export function useAccount() {
  const { state, dispatch } = useStore();
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const get = useCallback(() => latest.current, []);

  const link = useCallback((account: Account, remote?: Remote) => {
    if (remote) dispatch({ type: 'merge', diary: remote.diary });
    dispatch({ type: 'cloud', patch: { account, rev: remote?.rev, lastAt: undefined } });
  }, [dispatch]);

  const signIn = useCallback(async (): Promise<SignedIn | null> => {
    const account = await googleSignIn();
    if (!account) return null;
    resetCloudStatus();
    const remote = (await peek()) ?? undefined;
    if (!remote || isEmpty(remote.diary)) { link(account, remote); return { account, result: 'new' }; }
    if (isEmpty(latest.current)) { link(account, remote); return { account, result: 'restored', remote }; }
    return { account, result: 'ask', remote };
  }, [link]);

  /** After "ask": join both diaries, or start again from the saved one. */
  const choose = useCallback((s: SignedIn, how: 'both' | 'saved') => {
    if (how === 'saved') { deleteAllPhotos(); dispatch({ type: 'signedOut' }); }
    link(s.account, s.remote);
  }, [dispatch, link]);

  /** Saves the newest changes, then clears this phone for the next person. Resolves false, and changes
   *  nothing, when they could not be saved, unless `anyway`. */
  const signOut = useCallback(async (anyway = false) => {
    if (!anyway && !(await sync(get, dispatch))) return false;
    await googleSignOut().catch(() => {});
    deleteAllPhotos();
    await eraseStorage();
    dispatch({ type: 'signedOut' });
    resetCloudStatus();
    return true;
  }, [dispatch, get]);

  /** Deletes the copy in Google and disconnects. The diary on this phone stays. */
  const deleteAccount = useCallback(async () => {
    await deleteCloudCopy();
    await revoke().catch(() => {});
    dispatch({ type: 'cloud', patch: { account: undefined, rev: undefined, lastAt: undefined } });
    resetCloudStatus();
  }, [dispatch]);

  const syncNow = useCallback(() => sync(get, dispatch), [get, dispatch]);
  return { account: state.cloud.account, lastAt: state.cloud.lastAt, signIn, choose, signOut, deleteAccount, syncNow };
}

const AFTER_MS = 12_000;

/** Copies changes up shortly after they happen, when the app is left, and when it opens. */
export function useCloudSync() {
  const { state, dispatch } = useStore();
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const on = !!state.cloud.account;
  const { meals, vitals, labs, waterMl, profile, sleep, bank, fast, reminders, badgesSeen, theme, accent } = state;
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => { sync(() => latest.current, dispatch); }, AFTER_MS);
    return () => clearTimeout(t);
  }, [on, dispatch, meals, vitals, labs, waterMl, profile, sleep, bank, fast, reminders, badgesSeen, theme, accent]);
  useEffect(() => {
    if (!on) return;
    sync(() => latest.current, dispatch);
    const sub = RNAppState.addEventListener('change', (x) => { if (x === 'background' || x === 'active') sync(() => latest.current, dispatch); });
    return () => sub.remove();
  }, [on, dispatch]);
}
