import { useState } from 'react';
import { Linking, Platform, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { WeekBars } from '@/components/Charts';
import { ConfirmSheet, type Impact } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { Appear, PressScale } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Button, Card, Label, Row, screenPad, ScreenTitle, SectionHeader, T } from '@/components/ui';
import { APPS, appName, clock, DEVICE_TYPE, deviceTitle, timeAgo, TYPE_LABEL, wearableSource } from '@/lib/healthLabels';
import { fmt, todayKey } from '@/lib/nutrition';
import { useNavScroll } from '@/lib/navScroll';
import { useStore } from '@/lib/store';
import type { HealthSource } from '@/lib/types';
import { useHealthSync } from '@/lib/useHealthSync';
import { C } from '@/theme/tokens';

/** How to get each brand's data into the phone's health store. */
const BRANDS = [
  {
    id: 'amazfit', name: 'Amazfit · Zepp', devices: 'T-Rex, GTR, GTS, Balance, Bip, Band',
    packages: ['com.huami.watch.hmwatchmanager', 'com.huami.midong'],
    android: ['Open the Zepp app and go to Profile.', 'Tap "Add accounts", then "Health Connect".', 'Turn on every data type and tap Allow.', 'Pull down on Zepp’s home screen to sync your watch. Zepp then writes to Health Connect.'],
    ios: ['In Zepp: Profile → Add accounts → Apple Health, and allow all types.'],
  },
  {
    id: 'samsung', name: 'Samsung Health', devices: 'Galaxy Watch, Galaxy Fit, Galaxy Ring',
    packages: ['com.sec.android.app.shealth'],
    android: ['Open Samsung Health → menu → Settings → Health Connect.', 'Allow Samsung Health to write all data types.'],
    ios: ['Samsung Health is Android only.'],
  },
  {
    id: 'fitbit', name: 'Fitbit · Pixel Watch', devices: 'Pixel Watch, Charge, Sense, Versa',
    packages: ['com.google.android.apps.fitness', 'com.fitbit.FitbitMobile'],
    android: ['Open the Fitbit app → Settings → Health Connect.', 'Turn on syncing for all data types.'],
    ios: ['Fitbit does not write to Apple Health.'],
  },
  {
    id: 'huawei', name: 'Huawei Health', devices: 'Watch GT, Watch Fit, Band',
    packages: ['com.huawei.health'],
    android: ['Huawei Health shares with Health Connect only in some versions and regions: look under Me → Privacy / Data sharing.'],
    ios: ['In Huawei Health: Me → Privacy management → Data sharing → Apple Health.'],
  },
] as const;

/** Shown before the system permission screen: what is read, what for, and where it goes. */
const READS: Impact[] = [
  { icon: 'flame', text: 'Steps and active calories, for your day and calorie budget.' },
  { icon: 'heart', text: 'Heart rate, resting heart rate, blood oxygen and blood pressure, for Vitals and morning readiness.' },
  { icon: 'moon', text: 'Sleep, for your sleep score.' },
  { icon: 'shield', tone: 'good', text: 'It stays on this phone. Mohitly never writes to your health store, shares this data or uses it for ads.' },
];

export default function Devices() {
  const insets = useSafeAreaInsets();
  const navScroll = useNavScroll();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const { platform, connected, device, syncing, error, sync, connect } = useHealthSync({ auto: true });
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const sources = device?.sources ?? [];
  const band = wearableSource(sources);
  const today = state.health[todayKey()];
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { key: k, label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), value: state.health[k]?.steps ?? 0, today: i === 6 };
  });
  const unavailable = platform.id === 'none' || platform.nativeModuleMissing();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="devices" width={width} />
      <Animated.ScrollView onScroll={navScroll} scrollEventThrottle={16} style={{ flex: 1 }}
      contentContainerStyle={[screenPad, { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
      refreshControl={connected ? <RefreshControl refreshing={syncing} onRefresh={sync} colors={[C.ink]} progressBackgroundColor={C.lime} /> : undefined}>
      <ScreenTitle kicker="Wearables" title="Devices" />

      {band ? (
        <Appear index={0}><DeviceCard source={band} lastSync={device?.lastSync} syncing={syncing} onSync={sync} /></Appear>
      ) : (
        <Appear index={0}>
          <Card tone="ink" style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="watch" color={C.onLime} size={26} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={18} color="#fff">{connected ? 'No watch data yet' : 'Connect your band'}</T>
                <T size={12} color="#C9CDD2" style={{ lineHeight: 17 }}>
                  {unavailable ? 'Band data needs the installed Mohitly app on Android or iPhone.'
                    : connected ? `${platform.label} is linked, but no watch app has sent data in the last 7 days. Follow the steps for your brand below.`
                    : `Mohitly reads your band through ${platform.label}. Your data stays on this phone.`}
                </T>
              </View>
            </View>
            {!unavailable && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button tone="lime" title={connected ? (syncing ? 'Syncing…' : 'Sync now') : `Connect ${platform.label}`} onPress={connected ? sync : () => setAsking(true)} disabled={syncing} style={{ flex: 1 }} />
                {connected && platform.openSettings && <Button tone="white" title="Permissions" onPress={platform.openSettings} />}
              </View>
            )}
            {error && <T size={12} color={C.lime} style={{ lineHeight: 17 }}>{error}</T>}
          </Card>
        </Appear>
      )}

      {band && error && <T size={12} color={C.warn}>{error}</T>}

      {connected && (
        <Appear index={1}>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <View>
                <Label>Steps this week</Label>
                <T w="extrabold" size={20}>{fmt(today?.steps ?? 0)}<T w="semibold" size={12} color={C.muted}>  today</T></T>
              </View>
              <T w="bold" size={11} color={C.muted}>goal 8,000</T>
            </View>
            <WeekBars days={week} goal={8000} height={90} />
          </Card>
        </Appear>
      )}

      {connected && (device?.types?.length ?? 0) > 0 && (
        <Appear index={2}>
          <SectionHeader title="What’s coming in" />
          <Card style={{ paddingVertical: 2 }}>
            {device!.types!.map((t, i, all) => {
              const ok = t.status === 'ok';
              const from = sources.filter((s) => s.types.includes(t.type)).map((s) => appName(s.pkg)).join(', ');
              return (
                <Row key={t.type} last={i === all.length - 1}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? '#E3F5EA' : t.status === 'error' ? '#FDE7DC' : C.bg }}>
                    <Icon name={ok ? 'check' : t.status === 'error' ? 'close' : 'minus'} size={14} color={ok ? C.good : t.status === 'error' ? C.warn : C.muted} stroke={2.4} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T w="bold" size={13}>{TYPE_LABEL[t.type] ?? t.type}</T>
                    <T size={11} color={t.status === 'error' ? C.warn : C.muted} numberOfLines={2}>
                      {ok ? `${fmt(t.count)} readings · from ${from} · last ${timeAgo(t.lastAt)}`
                        : t.status === 'error' ? (t.error?.includes('ermission') ? 'Not allowed: tap Permissions above' : t.error)
                        : 'Nothing in the last 7 days'}
                    </T>
                  </View>
                </Row>
              );
            })}
          </Card>
        </Appear>
      )}

      {sources.length > 0 && (
        <>
          <SectionHeader title="Apps sending data" />
          <Card style={{ paddingVertical: 2 }}>
            {sources.map((s, i) => (
              <Row key={s.pkg} last={i === sources.length - 1}>
                <T w="bold" size={13} style={{ flex: 1 }}>{appName(s.pkg)}</T>
                <T size={11} color={C.muted}>{fmt(s.records)} records · {timeAgo(s.lastAt)}</T>
              </Row>
            ))}
          </Card>
        </>
      )}

      <SectionHeader title={band ? 'Link another band' : 'Link your band'} />
      <Card style={{ paddingVertical: 2 }}>
        {BRANDS.map((b, i) => {
          const active = b.packages.some((p) => sources.some((s) => s.pkg === p));
          const expanded = open === b.id;
          const steps = Platform.OS === 'ios' ? b.ios : b.android;
          return (
            <View key={b.id} style={{ borderBottomWidth: i === BRANDS.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : b.id)}>
                <Row last>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: active ? C.good : C.track }} />
                  <View style={{ flex: 1 }}>
                    <T w="bold" size={14}>{b.name}</T>
                    <T size={11} color={active ? C.good : C.muted}>{active ? 'Connected and sending data' : b.devices}</T>
                  </View>
                  <T w="extrabold" size={12}>{expanded ? 'Hide' : 'How to link'}</T>
                </Row>
              </Pressable>
              {expanded && (
                <View style={{ paddingBottom: 14, gap: 8 }}>
                  {steps.map((st, k) => (
                    <View key={st} style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
                        <T w="extrabold" size={10} color={C.lime}>{k + 1}</T>
                      </View>
                      <T size={12} style={{ flex: 1, lineHeight: 18 }}>{st}</T>
                    </View>
                  ))}
                  {b.id === 'amazfit' && Platform.OS === 'android' && (
                    <Button tone="ink" title="Zepp in Play Store" onPress={() => Linking.openURL('market://details?id=com.huami.watch.hmwatchmanager').catch(() => {})} style={{ marginTop: 4 }} />
                  )}
                </View>
              )}
            </View>
          );
        })}
      </Card>
      <T size={11} color={C.muted} style={{ lineHeight: 16, textAlign: 'center' }}>
        Your watch app writes to {Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect'} after it syncs with the watch; Mohitly reads it from there. Pull down to sync.
      </T>
    </Animated.ScrollView>
      <ConfirmSheet visible={asking} title={`Connect ${platform.label}`} subtitle="Optional. You choose each type on the next screen and can turn it off any time."
        heading="What Mohitly reads, and why" impacts={READS} danger={false} confirm="Continue" confirmIcon="arrow" cancel="Not now"
        art={<View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}><Icon name="watch" size={30} color={C.onLime} /></View>}
        onConfirm={connect} onClose={() => setAsking(false)} />
    </View>
  );
}

/** The connected watch or band, with everything we know about it. */
function DeviceCard({ source, lastSync, syncing, onSync }: { source: HealthSource; lastSync?: string; syncing: boolean; onSync: () => void }) {
  const { state } = useStore();
  const { platform } = useHealthSync();
  const dev = source.devices.find((d) => d.type !== 2) ?? source.devices[0];
  // "Live" when the watch had sent data within 3 hours of our last check.
  const fresh = !!source.lastAt && !!lastSync && Date.parse(lastSync) - Date.parse(source.lastAt) < 3 * 3600 * 1000;
  const today = state.health[todayKey()];
  const steps = today?.steps ?? 0;
  const details: [string, string][] = [
    ['Brand', dev?.manufacturer ?? APPS[source.pkg]?.brand ?? '—'],
    ['Model', dev?.model ?? 'Not shared by the app'],
    ['Type', dev?.type ? DEVICE_TYPE[dev.type] ?? 'Wearable' : 'Wearable'],
    ['Syncs through', `${appName(source.pkg)} → ${platform.label}`],
    ['Latest data', source.lastAt ? `${timeAgo(source.lastAt)} (${clock(source.lastAt)})` : '—'],
    ['Checked by Mohitly', lastSync ? timeAgo(lastSync) : '—'],
    ['Readings this week', fmt(source.records)],
  ];
  return (
    <Card tone="ink" style={{ gap: 16, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Ring size={84} stroke={8} progress={steps / 8000} color={C.lime} track="#2A2D33">
          <Icon name="watch" color="#fff" size={26} />
        </Ring>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: fresh ? '#1F3B2B' : '#3A2A1E', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: fresh ? '#5BE39A' : '#FFB067' }} />
            <T w="bold" size={11} color={fresh ? '#5BE39A' : '#FFB067'}>{fresh ? 'Connected · live' : 'Connected · waiting for watch sync'}</T>
          </View>
          <T w="extrabold" size={20} color="#fff" numberOfLines={2}>{deviceTitle(source)}</T>
          <T w="semibold" size={12} color="#A9AEB6">{fmt(steps)} steps today</T>
        </View>
      </View>

      <View style={{ backgroundColor: '#1B1D21', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 }}>
        {details.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: 'row', paddingVertical: 9, borderBottomWidth: i === details.length - 1 ? 0 : 1, borderBottomColor: 'rgba(255,255,255,0.09)', gap: 12 }}>
            <T w="semibold" size={12} color="#A9AEB6" style={{ width: 128 }}>{k}</T>
            <T w="bold" size={12} color="#fff" style={{ flex: 1, textAlign: 'right' }}>{v}</T>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {source.types.map((t) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.09)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 }}>
            <Icon name="check" size={12} color={C.lime} stroke={2.4} />
            <T w="bold" size={11} color="#fff">{TYPE_LABEL[t] ?? t}</T>
          </View>
        ))}
      </View>

      {!fresh && (
        <T size={12} color="#FFB067" style={{ lineHeight: 17 }}>
          Nothing new from the watch in the last 3 hours. Open {appName(source.pkg)} and pull down to sync the watch; Mohitly picks it up on the next sync.
        </T>
      )}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <PressScale onPress={onSync} disabled={syncing} accessibilityRole="button"
          style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: C.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="refresh" size={18} color={C.onLime} />
          <T color={C.onLime} w="extrabold" size={14}>{syncing ? 'Syncing…' : 'Sync now'}</T>
        </PressScale>
        {platform.openSettings && (
          <PressScale onPress={platform.openSettings} accessibilityRole="button"
            style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.09)', alignItems: 'center', justifyContent: 'center' }}>
            <T w="extrabold" size={14} color="#fff">Permissions</T>
          </PressScale>
        )}
      </View>
    </Card>
  );
}
