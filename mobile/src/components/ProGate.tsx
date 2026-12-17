// Shown in place of a Pro feature while it is locked: what it does, and the way to Pro.
import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closeModal } from '@/lib/nav';
import { locked, PRO_FEATURES, type ProFeature } from '@/lib/pro';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';
import { Glyph } from './Glyphs';
import { Appear } from './Motion';
import { Button, Card, IconButton, T } from './ui';

export function ProTag() {
  return <View style={{ backgroundColor: C.lime, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><T w="extrabold" size={10} color={C.onLime}>Pro</T></View>;
}

/** The card that stands in for a locked part inside an otherwise free screen. */
export function ProCard({ feature }: { feature: ProFeature }) {
  const f = PRO_FEATURES.find((x) => x.id === feature)!;
  return (
    <Card style={{ padding: 20, gap: 14 }}>
      <View style={{ width: 60, height: 60, borderRadius: 22, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Glyph name={f.glyph} size={32} color={C.onLime} /></View>
      <View style={{ gap: 4 }}>
        <T w="extrabold" size={20}>{f.title}</T>
        <T size={14} color={C.muted} style={{ lineHeight: 20 }}>{f.note}. Part of Mohitly Pro: your diary, Snap & Count, reminders and health records stay free.</T>
      </View>
      <Button title="See Mohitly Pro" icon="arrow" onPress={() => router.push('/pro' as Href)} />
    </Card>
  );
}

/** Wraps a whole screen: shows it when Pro is on (or isn't sold), else the card above. */
export function ProGate({ feature, children }: { feature: ProFeature; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  if (!locked(state)) return children;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingHorizontal: 18, paddingTop: insets.top + 10, gap: 16 }}>
      <IconButton name="back" label="Back" onPress={() => closeModal()} />
      <Appear><ProCard feature={feature} /></Appear>
    </View>
  );
}
