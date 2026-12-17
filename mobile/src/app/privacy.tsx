// Privacy policy, medical note and the button that erases everything.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Button, Card, IconButton, Label, T } from '@/components/ui';
import { MEDICAL_NOTE, PRIVACY, PRIVACY_SUMMARY, PRIVACY_UPDATED, PRIVACY_URL } from '@/data/privacy';
import { deleteAllPhotos } from '@/lib/backup';
import { CloudError } from '@/lib/cloudStore';
import { eraseStorage } from '@/lib/storage';
import { useStore } from '@/lib/store';
import { useAccount } from '@/lib/useAccount';
import { C } from '@/theme/tokens';

export default function Privacy() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const { deleteAccount } = useAccount();
  const signedIn = !!state.cloud.account;
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const erase = async () => {
    setFailed(null);
    // The copy in Google goes first: once this phone has forgotten the account it can't be reached.
    if (signedIn) {
      try { await deleteAccount(); } catch (e) {
        setFailed(`${e instanceof CloudError ? e.message : 'The copy in your Google Drive could not be deleted.'} Nothing was erased. Get online and try again.`);
        return;
      }
    }
    try {
      deleteAllPhotos();
      await eraseStorage();
    } catch {
      setFailed('Some files could not be deleted. Try again, or uninstall Mohitly to remove everything.');
      return;
    }
    dispatch({ type: 'erase' });
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={back} />
          <View style={{ flex: 1 }}><Label>Updated {PRIVACY_UPDATED}</Label><T w="extrabold" size={26}>Privacy</T></View>
        </View>

        <Card style={{ padding: 18 }}><T w="bold" size={15} style={{ lineHeight: 22 }}>{PRIVACY_SUMMARY}</T></Card>

        <Card style={{ padding: 18, gap: 20 }}>
          {PRIVACY.map((s) => (
            <View key={s.title} style={{ gap: 8 }}>
              <T w="extrabold" size={15}>{s.title}</T>
              {s.body.map((b) => <T key={b} size={13} color={C.muted} style={{ lineHeight: 20 }}>{b}</T>)}
            </View>
          ))}
        </Card>

        <Card style={{ padding: 18, gap: 8 }}>
          <T w="extrabold" size={15}>Not medical advice</T>
          <T size={13} color={C.muted} style={{ lineHeight: 20 }}>{MEDICAL_NOTE}</T>
        </Card>

        <Button title="Open this policy on the web" tone="white" onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Button title="Erase everything in the app" tone="white" onPress={() => setAsking(true)} />
        {failed && <T w="semibold" size={12} color={C.warn} style={{ lineHeight: 18 }}>{failed}</T>}
      </ScrollView>
      <ConfirmSheet visible={asking} title="Erase everything?" subtitle="Mohitly goes back to how it was when you first installed it."
        impacts={[
          { icon: 'trash', tone: 'warn', text: 'Every meal, photo, reading, night, report, goal and badge is deleted from the app.' },
          ...(signedIn ? [{ icon: 'user' as const, tone: 'warn' as const, text: 'The copy in your Google Drive is deleted too, and Mohitly is disconnected from your Google account.' }] : []),
          { icon: 'shield', text: 'Backup files in your own folder stay. Delete them yourself if you want them gone.' },
          { icon: 'watch', text: 'Health Connect keeps its own data. Turn off Mohitly’s access in Health Connect settings.' },
          { icon: 'close', tone: 'warn', text: 'This cannot be undone.' },
        ]}
        confirm="Erase" onClose={() => setAsking(false)} onConfirm={erase} />
    </View>
  );
}
