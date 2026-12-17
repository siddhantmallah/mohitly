// The signed-in account: when the diary was last saved, signing out and deleting the account.
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { Appear } from '@/components/Motion';
import { Button, Card, IconButton, T } from '@/components/ui';
import { useCloudStatus } from '@/lib/cloud';
import { CloudError } from '@/lib/cloudStore';
import { timeAgo } from '@/lib/healthLabels';
import { closeModal } from '@/lib/nav';
import { useStore } from '@/lib/store';
import { useAccount } from '@/lib/useAccount';
import { C } from '@/theme/tokens';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const { account, lastAt, syncNow, signIn, choose, signOut, deleteAccount } = useAccount();
  const status = useCloudStatus();
  const [sheet, setSheet] = useState<'out' | 'unsaved' | 'delete' | null>(null);
  const [busy, setBusy] = useState<'out' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!account) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 10, paddingHorizontal: 18, gap: 16 }}><IconButton name="back" label="Back" onPress={() => closeModal()} /><T size={14} color={C.muted}>You are not signed in.</T></View>;

  const leave = async (anyway: boolean) => {
    setBusy('out'); setError(null);
    const ok = await signOut(anyway);
    setBusy(null);
    if (!ok) { setSheet('unsaved'); return; }
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };
  const remove = async () => {
    setBusy('delete'); setError(null);
    try { await deleteAccount(); closeModal(); }
    catch (e) { setError(e instanceof CloudError ? `${e.message} Nothing was deleted.` : 'That did not work. Please try again.'); }
    finally { setBusy(null); }
  };
  const again = async () => {
    setError(null);
    try { const r = await signIn(); if (r?.result === 'ask') choose(r, 'both'); }
    catch (e) { setError(e instanceof CloudError ? e.message : 'Google sign-in did not work. Please try again.'); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => closeModal()} />
          <T w="extrabold" size={26} style={{ flex: 1 }}>Account</T>
        </View>
        <Appear index={0}>
          <Card style={{ padding: 18, gap: 16 }}>
            <View style={{ gap: 2 }}>
              <T w="extrabold" size={20}>{account.name || 'Signed in'}</T>
              <T size={13} color={C.muted}>{account.email}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: status.error ? C.bg : C.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name={status.error ? 'close' : status.busy ? 'refresh' : 'check'} size={18} color={status.error ? C.warn : C.onLime} stroke={2.4} /></View>
              <View style={{ flex: 1 }}>
                <T w="bold" size={14}>{status.busy ? 'Saving…' : status.error ? 'Not saved yet' : lastAt ? `Saved ${timeAgo(lastAt)}` : 'Waiting to save'}</T>
                <T size={12} color={status.error ? C.warn : C.muted} style={{ lineHeight: 17 }}>{status.error ?? 'Saves by itself a few seconds after each change.'}</T>
              </View>
            </View>
            {status.needsSignIn ? <Button title="Sign in again" onPress={again} /> : <Button title="Save now" tone="white" style={{ backgroundColor: C.bg }} disabled={status.busy} onPress={() => { syncNow(); }} />}
          </Card>
        </Appear>
        <Appear index={1}>
          <Card style={{ padding: 18, gap: 8 }}>
            <T w="extrabold" size={16}>Where it is kept</T>
            <T size={13} color={C.muted} style={{ lineHeight: 20 }}>In a hidden Mohitly folder in your own Google Drive, with your profile, meals, photos, readings, sleep and reminders. Mohitly cannot see anything else in your Drive, and the developer cannot see any of it.</T>
            <T size={13} color={C.muted} style={{ lineHeight: 20 }}>If you remove Mohitly under Google Drive, Settings, Manage apps, Google deletes that folder too.</T>
          </Card>
        </Appear>
        <Button title={busy === 'out' ? 'Saving and signing out…' : 'Sign out'} tone="white" disabled={!!busy} onPress={() => setSheet('out')} />
        <Button title={busy === 'delete' ? 'Deleting…' : 'Delete account and saved copy'} tone="white" disabled={!!busy} onPress={() => setSheet('delete')} />
        {error && <T w="semibold" size={13} color={C.warn} style={{ lineHeight: 19 }}>{error}</T>}
      </ScrollView>

      <ConfirmSheet visible={sheet === 'out'} danger={false} title="Sign out?" heading="What happens" confirm="Sign out" confirmIcon="arrow" cancel="Stay"
        art={<View />} impacts={[
          { icon: 'check', tone: 'good', text: 'Your diary is saved to your Google Drive first. Sign in again and it all comes back.' },
          { icon: 'phone', text: 'Then it is removed from this phone, so the next person starts fresh.' },
        ]} onConfirm={() => leave(false)} onClose={() => setSheet((s) => (s === 'out' ? null : s))} />
      <ConfirmSheet visible={sheet === 'unsaved'} title="Not saved yet" subtitle={status.error ?? 'The newest changes could not be saved.'} confirm="Sign out anyway" confirmIcon="arrow" cancel="Stay"
        impacts={[
          { icon: 'trash', tone: 'warn', text: `Anything since the last save (${timeAgo(lastAt)}) is lost if you sign out now.` },
          { icon: 'refresh', text: 'Or stay, get back online and try again.' },
        ]} onConfirm={() => leave(true)} onClose={() => setSheet((s) => (s === 'unsaved' ? null : s))} />
      <ConfirmSheet visible={sheet === 'delete'} title="Delete your account?" confirm="Delete" cancel="Keep it"
        impacts={[
          { icon: 'trash', tone: 'warn', text: 'The saved copy in your Google Drive is deleted and Mohitly is disconnected from your Google account.' },
          { icon: 'phone', text: `The diary on this phone stays (${state.meals.length} meals). To delete that too, use Privacy, Erase everything.` },
          ...(state.pro.active ? [{ icon: 'star' as const, text: 'Mohitly Pro keeps running. Cancel it in Google Play.' }] : []),
          { icon: 'close', tone: 'warn', text: 'This cannot be undone.' },
        ]} onConfirm={remove} onClose={() => setSheet((s) => (s === 'delete' ? null : s))} />
    </View>
  );
}
