// Mohitly Pro: what it adds, what it costs and how to stop. The price comes from Google Play, so it is
// always the one that will be charged.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Goo } from '@/components/Goo';
import { Glyph } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { Button, Card, IconButton, T } from '@/components/ui';
import { DEMO } from '@/config';
import { PRIVACY_URL } from '@/data/privacy';
import { useBilling } from '@/lib/billing';
import { closeModal } from '@/lib/nav';
import { PRO_FEATURES } from '@/lib/pro';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

export default function Pro() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const { plans, busy, message, buy, restore, manage } = useBilling();
  const [pick, setPick] = useState<'year' | 'month'>('year');
  const active = state.pro.active;
  const chosen = plans?.find((p) => p.id === pick) ?? plans?.[0];
  const year = plans?.find((p) => p.id === 'year'), month = plans?.find((p) => p.id === 'month');
  const saving = year?.amount && month?.amount ? Math.round((1 - year.amount / (month.amount * 12)) * 100) : 0;
  const w = Math.min(width, 560);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ height: insets.top + 236, overflow: 'hidden' }}>
          <Goo width={w} height={insets.top + 236} color={C.lime} cycle={14000} drops={[
            { x: w * 0.78, y: 70, r: 92, dx: 10, dy: 12 }, { x: w * 0.5, y: 46, r: 58, dx: 34, dy: 18, phase: 0.3 }, { x: w * 0.96, y: 170, r: 44, dx: 14, dy: 24, phase: 0.6 },
          ]} />
          <View style={{ position: 'absolute', left: 18, top: insets.top + 10 }}><IconButton name="close" label="Close" onPress={() => closeModal()} /></View>
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 12, gap: 4 }}>
            <T w="extrabold" size={34} style={{ lineHeight: 40 }}>Mohitly Pro</T>
            <T size={15} color={C.muted} style={{ lineHeight: 21 }}>{active ? 'Pro is on. Thank you for supporting Mohitly.' : 'No ads, and a deeper look at your own data.'}</T>
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 14, marginTop: 8 }}>
          <Appear index={0}>
            <Card style={{ gap: 16, padding: 18 }}>
              {[{ id: 'ads', glyph: 'shield' as const, title: 'No ads', note: 'Every screen, for as long as Pro is on' }, ...PRO_FEATURES].map((f) => (
                <View key={f.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Glyph name={f.glyph} size={26} color={C.ink} />
                  <View style={{ flex: 1 }}>
                    <T w="extrabold" size={14}>{f.title}</T>
                    <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{f.note}</T>
                  </View>
                </View>
              ))}
            </Card>
          </Appear>

          {active ? <Button title={DEMO ? 'Turn Pro off (test)' : 'Manage in Google Play'} tone="white" onPress={manage} /> : (
            <Appear index={1} style={{ gap: 10 }}>
              {plans === null && <T size={13} color={C.muted} style={{ textAlign: 'center' }}>Getting prices from Google Play…</T>}
              {plans?.map((p) => {
                const on = p.id === chosen?.id;
                return (
                  <PressScale key={p.id} scaleTo={0.95} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${p.price} per ${p.id}`} onPress={() => { tick(); setPick(p.id); }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, padding: 18, borderWidth: 2.5, borderColor: on ? C.limeEdge : 'transparent' }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 2, borderColor: C.track, backgroundColor: on ? C.lime : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={14} color={C.onLime} stroke={3} />}</View>
                    <View style={{ flex: 1 }}>
                      <T w="extrabold" size={16}>{p.price} per {p.id}</T>
                      <T size={12} color={C.muted}>{p.id === 'year' ? (saving > 4 ? `${saving}% less than paying monthly` : 'One payment a year') : 'Stop whenever you like'}</T>
                    </View>
                  </PressScale>
                );
              })}
              {chosen && <Button title={busy ? 'One moment…' : `Start Pro · ${chosen.price} per ${chosen.id}`} disabled={busy} onPress={() => buy(chosen)} />}
              {chosen && (
                <T size={12} color={C.muted} style={{ lineHeight: 18 }}>
                  {chosen.price} is charged to your Google Play account now and again every {chosen.id} until you cancel. Cancel any time in Google Play under Payments and subscriptions; Pro then stays on until the paid time ends. You can keep using Mohitly free without Pro.
                </T>
              )}
            </Appear>
          )}
          {message && <T w="semibold" size={13} style={{ textAlign: 'center', lineHeight: 19 }}>{message}</T>}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22, paddingVertical: 8 }}>
            {!active && <Pressable accessibilityRole="button" hitSlop={10} onPress={restore}><T w="bold" size={13}>Restore purchase</T></Pressable>}
            <Pressable accessibilityRole="link" hitSlop={10} onPress={() => (router.canGoBack() ? router.push('/privacy') : Linking.openURL(PRIVACY_URL))}><T w="bold" size={13}>Privacy</T></Pressable>
          </View>
          {DEMO && <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Test build: nothing is charged.</T>}
        </View>
      </ScrollView>
    </View>
  );
}
