import { useRef, useState } from 'react';
import { Platform, Pressable, RefreshControl, View } from 'react-native';
import Animated, { useAnimatedRef, scrollTo, runOnUI } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WeekBars } from '@/components/Charts';
import { ConfirmSheet, type Impact } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { Appear, PressScale } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Button, Card, Label, Row, screenPad, ScreenTitle, SectionHeader, T } from '@/components/ui';
import { WatchSheet } from '@/components/WatchSheet';
import { BANDS } from '@/data/bands';
import { APPS, appName, bandById, clock, DEVICE_TYPE, deviceOf, deviceTitle, timeAgo, TYPE_LABEL, wearableSource } from '@/lib/healthLabels';
import { fmt, todayKey } from '@/lib/nutrition';
import { useNavScroll } from '@/lib/navScroll';
import { useStore } from '@/lib/store';
import type { HealthSource } from '@/lib/types';
import { useHealthSync } from '@/lib/useHealthSync';
import { C } from '@/theme/tokens';

/** Shown before the system permission screen: what is read, what for, and where it goes. */
const READS: Impact[] = [
  { icon: 'flame', text: 'Steps and active calories, for your day and calorie budget.' },
  { icon: 'heart', text: 'Heart rate, resting heart rate, blood oxygen and blood pressure, for Vitals and morning readiness.' },
  { icon: 'moon', text: 'Sleep, for your sleep score.' },
  { icon: 'shield', tone: 'good', text: 'Never used for ads, never sold, and Mohitly never writes to your health store. It stays on this phone, plus your own Google Drive if you sign in.' },
];

export default function Devices() {
  const insets = useSafeAreaInsets();
  const navScroll = useNavScroll();
  const { state } = useStore();
  const { platform, connected, device, syncing, error, sync, connect, setWatch, disconnect } = useHealthSync({ auto: true });
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [changing, setChanging] = useState(false);
  const list = useAnimatedRef<Animated.ScrollView>();
  const brandsY = useRef(0);
  const toBrands = (brand?: string) => {
    if (brand) setOpen(brand);
    const y = brandsY.current - insets.top - 12;
    runOnUI(() => { scrollTo(list, 0, y, true); })();
  };
  const sources = device?.sources ?? [];
  const band = wearableSource(device);
  const wanted = bandById(device?.preferred);
  const off = (device?.ignored ?? []).map(appName);
  const today = state.health[todayKey()];
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { key: k, label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), value: state.health[k]?.steps ?? 0, today: i === 6 };
  });
  const unavailable = platform.id === 'none' || platform.nativeModuleMissing();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.ScrollView ref={list} onScroll={navScroll} scrollEventThrottle={16} style={{ flex: 1 }}
      contentContainerStyle={[screenPad, { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }]}
      refreshControl={connected ? <RefreshControl refreshing={syncing} onRefresh={sync} colors={[C.ink]} progressBackgroundColor={C.lime} /> : undefined}>
      <ScreenTitle kicker="Wearables" title="Devices" />

      {band ? (
        <Appear index={0}><DeviceCard source={band} lastSync={device?.lastSync} syncing={syncing} onSync={sync} onChange={() => setChanging(true)} /></Appear>
      ) : (
        <Appear index={0}>
          <Card tone="ink" style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="watch" color={C.onLime} size={26} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={18} color="#fff">{connected ? (wanted ? `Waiting for your ${wanted.name} watch` : 'No watch data yet') : 'Connect your band'}</T>
                <T size={12} color="#C9CDD2" style={{ lineHeight: 17 }}>
                  {unavailable ? 'Band data needs the installed Mohitly app on Android or iPhone.'
                    : connected && wanted ? `Nothing from ${wanted.name} has reached ${platform.label} yet.${off.length ? ` ${off.join(', ')} is switched off, so it won’t come back.` : ''} The steps for ${wanted.name} are below.`
                    : connected ? `${platform.label} is linked, but no watch app has sent data in the last 7 days. Follow the steps for your brand below.`
                    : `Mohitly reads your band through ${platform.label}.`}
                </T>
              </View>
            </View>
            {!unavailable && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button tone="lime" title={connected ? (syncing ? 'Syncing…' : 'Sync now') : `Connect ${platform.label}`} onPress={connected ? sync : () => setAsking(true)} disabled={syncing} style={{ flex: 1 }} />
                {connected && <Button tone="white" title="Change" onPress={() => setChanging(true)} />}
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
                        : t.status === 'error' ? (t.error?.includes('ermission') ? 'Not allowed: tap Permissions below' : t.error)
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
                <View style={{ flex: 1 }}>
                  <T w="bold" size={13}>{appName(s.pkg)}</T>
                  <T size={11} color={C.muted}>{fmt(s.records)} records · {timeAgo(s.lastAt)}</T>
                </View>
                {device?.ignored?.includes(s.pkg) && <T w="bold" size={11} color={C.muted}>Not used</T>}
              </Row>
            ))}
          </Card>
        </>
      )}

      {connected && platform.openSettings && <Button tone="white" title={`${platform.label} permissions`} onPress={platform.openSettings} />}

      <View onLayout={(e) => { brandsY.current = e.nativeEvent.layout.y; }}><SectionHeader title={band ? 'Link another watch' : 'Link your watch'} /></View>
      <Card style={{ paddingVertical: 2 }}>
        {BANDS.map((b, i) => {
          const active = b.packages.some((p) => sources.some((s) => s.pkg === p && !device?.ignored?.includes(p)));
          const expanded = open === b.id;
          const steps = Platform.OS === 'ios' ? b.ios : b.android;
          return (
            <View key={b.id} style={{ borderBottomWidth: i === BANDS.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : b.id)}>
                <Row last style={{ paddingVertical: 10, gap: 12 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: active ? C.good : C.track }} />
                  <View style={{ flex: 1 }}>
                    <T w="bold" size={14}>{b.name}</T>
                    <T size={12} color={active ? C.good : C.muted}>{active ? 'Connected and sending data' : b.devices}</T>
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
      <WatchSheet visible={changing} device={device} platformLabel={platform.label} onClose={() => setChanging(false)} onUse={setWatch} onDisconnect={disconnect} onAddBrand={toBrands} />
    </View>
  );
}

/** The connected watch or band, with everything we know about it. */
function DeviceCard({ source, lastSync, syncing, onSync, onChange }: { source: HealthSource; lastSync?: string; syncing: boolean; onSync: () => void; onChange: () => void }) {
  const { state } = useStore();
  const { platform } = useHealthSync();
  const dev = deviceOf(source);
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
        <PressScale onPress={onChange} accessibilityRole="button"
          style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" size={14} color="#fff">Change watch</T>
        </PressScale>
      </View>
    </Card>
  );
}
