// A bottom sheet for confirming something that can't be undone, with what it will change spelled out.
import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { TrashArt } from './Art';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Motion';
import { Sheet, type SheetRef } from './Sheet';
import { T } from './ui';
import { C } from '@/theme/tokens';

export type Impact = { icon: IconName; text: string; tone?: 'warn' | 'muted' | 'good' };

export function ConfirmSheet({ visible, title, subtitle, impacts, confirm, cancel = 'Keep it', onConfirm, onCancel, onClose, art, confirmIcon = 'trash', danger = true, heading = 'What this changes' }: {
  visible: boolean; title: string; subtitle?: string; impacts: Impact[]; confirm: string; cancel?: string; confirmIcon?: IconName; danger?: boolean; heading?: string;
  onConfirm: () => void; /** Runs when the left button is used, for sheets with two real choices. */ onCancel?: () => void; onClose: () => void; art?: React.ReactNode;
}) {
  const sheet = useRef<SheetRef>(null);
  useEffect(() => {
    if (visible && danger && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, [visible, danger]);

  return (
    <Sheet ref={sheet} visible={visible} onClose={onClose}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        {art ?? <TrashArt size={110} />}
        <T w="extrabold" size={22} style={{ textAlign: 'center' }}>{title}</T>
        {subtitle ? <T size={13} color={C.muted} style={{ textAlign: 'center', lineHeight: 19 }}>{subtitle}</T> : null}
      </View>
      <View style={{ backgroundColor: C.bg, borderRadius: 20, padding: 14, gap: 12 }}>
        <T w="extrabold" size={12} color={C.muted}>{heading}</T>
        {impacts.map((im, i) => {
          const fg = im.tone === 'warn' ? C.warn : im.tone === 'good' ? C.good : C.ink;
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={im.icon} size={14} color={fg} stroke={2.2} />
              </View>
              <T size={13} color={fg} style={{ flex: 1, lineHeight: 19, paddingTop: 3 }}>{im.text}</T>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PressScale onPress={() => sheet.current?.close(onCancel)} accessibilityRole="button"
          style={{ flex: 1, height: 54, borderRadius: 27, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
          <T w="extrabold" size={15} style={{ textAlign: 'center' }}>{cancel}</T>
        </PressScale>
        <PressScale onPress={() => sheet.current?.close(onConfirm)} accessibilityRole="button"
          style={{ flex: 1.3, height: 54, borderRadius: 27, backgroundColor: danger ? '#D9480F' : C.inverse, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 }}>
          <Icon name={confirmIcon} size={18} color={danger ? '#fff' : C.lime} />
          <T w="extrabold" size={15} color="#fff">{confirm}</T>
        </PressScale>
      </View>
    </Sheet>
  );
}
