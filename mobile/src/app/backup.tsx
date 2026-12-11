// Back up the diary to a folder on the phone, and restore it after reinstalling.
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, VaultArt } from '@/components/Art';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tap } from '@/components/Motion';
import { Card, IconButton, Label, T, Toggle } from '@/components/ui';
import { pickFolder, readBackup, writeBackup, type BackupPreview } from '@/lib/backup';
import { timeAgo, useNow } from '@/lib/healthLabels';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';
import { Glyph } from '@/components/Glyphs';

const folderName = (uri?: string) => {
  if (!uri) return '';
  const tail = decodeURIComponent(uri).split(/tree\/|document\//).pop() ?? uri;
  return tail.replace(/^primary:/, 'Phone storage / ').replace(/:/g, ' / ');
};

export default function Backup() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const [busy, setBusy] = useState<'save' | 'restore' | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const now = useNow();
  const b = state.backup;
  const days = new Set(state.meals.map((m) => m.date)).size;
  const photos = state.meals.filter((m) => m.photoUri).length;
  const stale = !b.lastAt || now - Date.parse(b.lastAt) > 7 * 86400000;

  const save = async (choose: boolean) => {
    setBusy('save'); setMsg(null);
    try {
      let dir = b.dirUri;
      if (choose || !dir) dir = (await pickFolder()).uri;
      const r = await writeBackup(state, dir);
      dispatch({ type: 'backup', patch: { dirUri: dir, lastAt: r.at } });
      tap();
      setMsg({ ok: true, text: `Saved ${r.meals} meals and ${r.photos} photos (${r.sizeKb} KB of data).` });
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e);
      setMsg({ ok: false, text: /cancel/i.test(text) ? 'No folder picked.' : `Could not save: ${text}. Try "Choose another folder".` });
    } finally { setBusy(null); }
  };

  const restore = async () => {
    setBusy('restore'); setMsg(null);
    try {
      const dir = await pickFolder();
      setPreview(await readBackup(dir.uri));
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e);
      setMsg({ ok: false, text: /cancel/i.test(text) ? 'No folder picked.' : text });
    } finally { setBusy(null); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="backup" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 32, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Your data</Label><T w="extrabold" size={26}>Backup & restore</T></View>
        </View>

        <Appear index={0}>
          <Card tone="sky" style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
            <VaultArt size={140} />
            <T w="extrabold" size={20} color={C.skyInk} style={{ textAlign: 'center' }}>
              {b.lastAt ? `Backed up ${timeAgo(b.lastAt)}` : 'Not backed up yet'}
            </T>
            <T size={12} color={C.skyInk} style={{ textAlign: 'center', lineHeight: 18 }}>
              {state.meals.length} meals over {days} days, {state.vitals.length} readings, {state.labs.length} lab reports and {photos} photos are stored only on this phone.
            </T>
            {b.dirUri ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}>
                <Icon name="folder" size={14} color={C.skyInk} />
                <T w="bold" size={11} color={C.skyInk} numberOfLines={1}>{folderName(b.dirUri)}</T>
              </View>
            ) : null}
          </Card>
        </Appear>

        <Appear index={1} style={{ gap: 10 }}>
          <PressScale onPress={() => save(false)} disabled={!!busy} accessibilityRole="button"
            style={{ height: 56, borderRadius: 28, backgroundColor: C.inverse, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: busy ? 0.7 : 1 }}>
            {busy === 'save' ? <ActivityIndicator color={C.lime} /> : <Icon name="shield" size={20} color={C.lime} />}
            <T w="extrabold" size={15} color="#fff">{b.dirUri ? 'Back up now' : 'Choose a folder and back up'}</T>
          </PressScale>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {b.dirUri && (
              <PressScale onPress={() => save(true)} disabled={!!busy} accessibilityRole="button"
                style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={13}>Choose another folder</T>
              </PressScale>
            )}
            <PressScale onPress={restore} disabled={!!busy} accessibilityRole="button"
              style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {busy === 'restore' ? <ActivityIndicator color={C.ink} /> : <Icon name="refresh" size={16} />}
              <T w="extrabold" size={13}>Restore</T>
            </PressScale>
          </View>
          {msg && (
            <View style={{ backgroundColor: msg.ok ? '#E3F5EA' : '#FDE7DC', borderRadius: 14, padding: 12, flexDirection: 'row', gap: 8 }}>
              <Icon name={msg.ok ? 'check' : 'close'} size={16} color={msg.ok ? C.good : C.warn} stroke={2.4} />
              <T w="semibold" size={12} color={msg.ok ? C.good : C.warn} style={{ flex: 1 }}>{msg.text}</T>
            </View>
          )}
        </Appear>

        <Appear index={2}>
          <Card style={{ paddingVertical: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <View style={{ flex: 1 }}>
                <T w="bold" size={14}>Back up every day</T>
                <T size={11} color={C.muted}>{b.dirUri ? 'Updates the backup in your folder once a day, when you leave the app.' : 'Back up once to pick a folder, then this keeps it fresh.'}</T>
              </View>
              <Toggle on={b.auto} label="Back up every day" onPress={() => dispatch({ type: 'backup', patch: { auto: !b.auto } })} />
            </View>
          </Card>
        </Appear>

        <Appear index={3}>
          <Card tone={stale ? 'lime' : 'white'} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Glyph name="phone" size={22} color={stale ? C.onLime : C.ink} />
              <T w="extrabold" size={15}>Before you uninstall</T>
            </View>
            <T size={12} style={{ lineHeight: 18 }}>
              Uninstalling deletes everything Mohitly keeps on this phone. {Platform.OS === 'android' ? 'Android does not let any app stop an uninstall or show a message first, so Mohitly keeps a copy outside the app for you instead:' : 'Keep a copy outside the app first:'}
            </T>
            {[
              'Tap "Back up now" and pick a folder such as Documents or Download. Mohitly saves mohitly-backup.json and a mohitly-photos folder there.',
              'Uninstalling leaves that folder alone.',
              'After reinstalling, open Backup & restore, tap Restore and pick the same folder.',
            ].map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="extrabold" size={11} color={C.lime}>{i + 1}</T>
                </View>
                <T size={12} style={{ flex: 1, lineHeight: 18 }}>{s}</T>
              </View>
            ))}
            {Platform.OS === 'android' && (
              <T size={11} color={C.muted} style={{ lineHeight: 16 }}>
                If Google backup is on for this phone, Android may also save a copy of the app’s data to your Google account and bring it back when you reinstall.
              </T>
            )}
          </Card>
        </Appear>
      </ScrollView>

      <ConfirmSheet
        visible={!!preview}
        title="Restore this backup?"
        subtitle={preview ? `Saved ${new Date(preview.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}
        art={<VaultArt size={110} />}
        impacts={preview ? [
          { icon: 'refresh', text: `Brings back ${preview.meals} meals over ${preview.days} days, ${preview.vitals} readings and ${preview.labs} lab reports, with your profile and goals.` },
          { icon: 'trash', text: `Replaces what is on this phone now (${state.meals.length} meals, ${state.vitals.length} readings). Anything added since that backup is lost.`, tone: 'warn' },
          { icon: 'trophy', text: 'Streaks, reports and badges are recalculated from the restored diary.' },
        ] : []}
        confirm="Restore"
        confirmIcon="refresh"
        cancel="Cancel"
        onClose={() => setPreview(null)}
        onConfirm={() => {
          if (!preview) return;
          dispatch({ type: 'restore', state: preview.state });
          dispatch({ type: 'backup', patch: { dirUri: preview.dirUri } });
          setMsg({ ok: true, text: `Restored ${preview.meals} meals.` });
        }}
      />
    </View>
  );
}
