// Changing watches: say which brand you wear, switch the others off, or stop.
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BANDS, type Band } from '@/data/bands';
import { appName, bandOf, deviceTitle, isWearable, timeAgo, wearableSource } from '@/lib/healthLabels';
import type { DeviceState, HealthSource } from '@/lib/types';
import { C } from '@/theme/tokens';
import { ConfirmSheet } from './ConfirmSheet';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Motion';
import { Sheet, type SheetRef } from './Sheet';
import { T } from './ui';

export function WatchSheet({ visible, device, platformLabel, onClose, onUse, onDisconnect, onAddBrand }: {
  visible: boolean; device?: DeviceState; platformLabel: string; onClose: () => void;
  /** Called with the apps to leave out from now on, and the brand the person wears. */
  onUse: (ignored: string[], preferred?: string) => void;
  onDisconnect: (forget: boolean) => void;
  onAddBrand: (brand?: string) => void;
}) {
  const sheet = useRef<SheetRef>(null);
  const [leaving, setLeaving] = useState(false);
  const watches = (device?.sources ?? []).filter(isWearable);
  const inUse = wearableSource(device);
  const chosen = device?.preferred ?? (inUse ? bandOf(inUse.pkg)?.id : undefined);
  // Every other watch app is left out, so the old watch can't come back on the next sync.
  const pick = (b: Band) => sheet.current?.close(() => {
    onUse(watches.map((w) => w.pkg).filter((x) => !b.packages.includes(x)), b.id);
    if (!watches.some((w) => b.packages.includes(w.pkg))) onAddBrand(b.id);
  });
  const pickApp = (pkg: string) => sheet.current?.close(() => onUse(watches.map((w) => w.pkg).filter((x) => x !== pkg)));
  const drop = (pkg: string) => sheet.current?.close(() => onUse([...new Set([...(device?.ignored ?? []), pkg])], device?.preferred));
  const brands = BANDS.filter((b) => b.id !== 'other');
  const unknown = watches.filter((w) => !bandOf(w.pkg));

  return (
    <>
      <Sheet ref={sheet} visible={visible} onClose={onClose}>
        <View style={{ gap: 4 }}>
          <T w="extrabold" size={22}>Which watch do you wear?</T>
          <T size={13} color={C.muted} style={{ lineHeight: 19 }}>Mohitly uses one watch at a time, so steps are never counted twice. The others are switched off until you pick them again.</T>
        </View>

        <View style={{ gap: 8 }}>
          {[...brands.map((b) => ({ b, seen: newestOf(watches.filter((w) => b.packages.includes(w.pkg))) })), ...unknown.map((w) => ({ b: null, seen: w }))].map(({ b, seen }) => {
            const on = b ? chosen === b.id : seen?.pkg === inUse?.pkg;
            const live = !!seen && seen.pkg === inUse?.pkg;
            const note = live ? `In use · last data ${timeAgo(seen!.lastAt)}`
              : seen ? `${appName(seen.pkg)} · last data ${timeAgo(seen.lastAt)}${device?.ignored?.includes(seen.pkg) ? ' · switched off' : ''}`
              : on ? 'Chosen · waiting for its first data' : b!.devices;
            return (
              <Pressable key={b?.id ?? seen!.pkg} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Use ${b?.name ?? deviceTitle(seen!)}`}
                onPress={() => (b ? pick(b) : pickApp(seen!.pkg))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderRadius: 18, padding: 14, borderWidth: 2, borderColor: on ? C.limeEdge : 'transparent' }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.limeEdge : C.track, alignItems: 'center', justifyContent: 'center' }}>
                  {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.ink }} />}
                </View>
                <View style={{ flex: 1 }}>
                  <T w="extrabold" size={14}>{b?.name ?? deviceTitle(seen!)}</T>
                  <T size={12} color={live ? C.good : C.muted} numberOfLines={2}>{note}</T>
                </View>
                {seen && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: live ? C.good : C.track }} />}
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: 2 }}>
          {inUse && <Line icon="minus" text={`Stop using ${deviceTitle(inUse)}`} note="Your phone’s own step counter keeps working" onPress={() => drop(inUse.pkg)} />}
          {(!!device?.ignored?.length || !!device?.preferred) && <Line icon="refresh" text="Use every watch again" note={device?.ignored?.length ? `Switched off now: ${device.ignored.map(appName).join(', ')}` : 'The newest data wins'} onPress={() => sheet.current?.close(() => onUse([]))} />}
          <Line icon="close" text={`Disconnect ${platformLabel}`} note="Mohitly stops reading steps, heart rate and sleep" warn onPress={() => sheet.current?.close(() => setLeaving(true))} />
        </View>
      </Sheet>
      <ConfirmSheet visible={leaving} title={`Disconnect ${platformLabel}?`} subtitle="You can connect again any time."
        impacts={[
          { icon: 'watch', text: 'No new steps, heart rate or sleep. Your meals, weight and goals are not touched.' },
          { icon: 'trash', tone: 'warn', text: 'Choose whether band data from before stays in your history or is deleted from this phone.' },
          { icon: 'info', tone: 'muted', text: `To take away the permission as well, open ${platformLabel} and remove Mohitly there.` },
        ]}
        cancel="Keep history" onCancel={() => onDisconnect(false)} confirm="Delete history" onConfirm={() => onDisconnect(true)} onClose={() => setLeaving(false)}
        art={<View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}><Icon name="watch" size={30} color={C.ink} /></View>} />
    </>
  );
}

function Line({ icon, text, note, onPress, warn }: { icon: IconName; text: string; note: string; onPress: () => void; warn?: boolean }) {
  const fg = warn ? C.warn : C.ink;
  return (
    <PressScale accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 4 }}>
      <Icon name={icon} size={18} color={fg} />
      <View style={{ flex: 1 }}>
        <T w="bold" size={14} color={fg}>{text}</T>
        <T size={11} color={C.muted}>{note}</T>
      </View>
    </PressScale>
  );
}

const newestOf = (xs: HealthSource[]) => [...xs].sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''))[0];
