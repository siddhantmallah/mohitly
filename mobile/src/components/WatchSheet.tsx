// Changing watches: pick which one to use, find out how to add a new one, or stop.
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { appName, deviceTitle, isWearable, timeAgo, wearableSource } from '@/lib/healthLabels';
import type { DeviceState } from '@/lib/types';
import { C } from '@/theme/tokens';
import { ConfirmSheet } from './ConfirmSheet';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Motion';
import { Sheet, type SheetRef } from './Sheet';
import { Label, T } from './ui';

export function WatchSheet({ visible, device, platformLabel, onClose, onUse, onDisconnect, onAddBrand }: {
  visible: boolean; device?: DeviceState; platformLabel: string; onClose: () => void;
  /** Called with the packages to leave out from now on. */
  onUse: (ignored: string[]) => void;
  onDisconnect: (forget: boolean) => void;
  onAddBrand: () => void;
}) {
  const sheet = useRef<SheetRef>(null);
  const [leaving, setLeaving] = useState(false);
  const watches = (device?.sources ?? []).filter(isWearable);
  const inUse = wearableSource(device);
  const use = (pkg: string) => sheet.current?.close(() => onUse(watches.map((w) => w.pkg).filter((x) => x !== pkg)));
  const drop = (pkg: string) => sheet.current?.close(() => onUse([...new Set([...(device?.ignored ?? []), pkg])]));

  return (
    <>
      <Sheet ref={sheet} visible={visible} onClose={onClose}>
        <View style={{ gap: 4 }}>
          <T w="extrabold" size={22}>Change your watch</T>
          <T size={13} color={C.muted} style={{ lineHeight: 19 }}>Mohitly uses one watch at a time, so two are never counted twice.</T>
        </View>

        {watches.length > 0 && (
          <View style={{ gap: 8 }}>
            <Label>Seen in the last 7 days</Label>
            {watches.map((w) => {
              const on = w.pkg === inUse?.pkg;
              return (
                <Pressable key={w.pkg} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Use ${deviceTitle(w)}`} onPress={() => (on ? undefined : use(w.pkg))}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderRadius: 18, padding: 14, borderWidth: 2, borderColor: on ? C.limeEdge : 'transparent' }}>
                  <Icon name="watch" size={22} color={C.ink} />
                  <View style={{ flex: 1 }}>
                    <T w="extrabold" size={14}>{deviceTitle(w)}</T>
                    <T size={12} color={C.muted}>{appName(w.pkg)} · last data {timeAgo(w.lastAt)}</T>
                  </View>
                  <T w="extrabold" size={12} color={on ? C.good : C.ink}>{on ? 'In use' : 'Use this'}</T>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={{ gap: 8 }}>
          <Label>Adding a new watch</Label>
          <View style={{ backgroundColor: C.bg, borderRadius: 18, padding: 14, gap: 12 }}>
            <View style={{ gap: 2 }}>
              <T w="extrabold" size={13}>Same brand as before</T>
              <T size={12} color={C.muted} style={{ lineHeight: 18 }}>Pair it in the same app ({inUse ? appName(inUse.pkg) : 'for example Zepp'}). It appears here by itself after its first sync.</T>
            </View>
            <View style={{ gap: 2 }}>
              <T w="extrabold" size={13}>A different brand</T>
              <T size={12} color={C.muted} style={{ lineHeight: 18 }}>Link its app to {platformLabel} once. The newest data wins, or choose it above.</T>
            </View>
            <PressScale accessibilityRole="button" onPress={() => sheet.current?.close(onAddBrand)} style={{ height: 46, borderRadius: 23, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
              <T w="extrabold" size={13} color="#fff">Show steps for my brand</T>
            </PressScale>
          </View>
        </View>

        <View style={{ gap: 2 }}>
          {inUse && <Line icon="minus" text={`Stop using ${deviceTitle(inUse)}`} note="Other apps and your phone’s step counter keep working" onPress={() => drop(inUse.pkg)} />}
          {!!device?.ignored?.length && <Line icon="refresh" text="Use every watch again" note={`Left out now: ${device.ignored.map(appName).join(', ')}`} onPress={() => sheet.current?.close(() => onUse([]))} />}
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
