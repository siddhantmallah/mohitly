// A bottom sheet for confirming something that can't be undone, with what it will change spelled out.
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TrashArt } from './Art';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Motion';
import { T } from './ui';
import { C } from '@/theme/tokens';

export type Impact = { icon: IconName; text: string; tone?: 'warn' | 'muted' | 'good' };

export function ConfirmSheet({ visible, title, subtitle, impacts, confirm, cancel = 'Keep it', onConfirm, onClose, art, confirmIcon = 'trash', danger = true, heading = 'What this changes' }: {
  visible: boolean; title: string; subtitle?: string; impacts: Impact[]; confirm: string; cancel?: string; confirmIcon?: IconName; danger?: boolean; heading?: string;
  onConfirm: () => void; onClose: () => void; art?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const y = useSharedValue(600);
  const fade = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    fade.set(withTiming(1, { duration: 220 }));
    y.set(withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) }));
  }, [visible, y, fade]);

  const close = (then?: () => void) => {
    fade.set(withTiming(0, { duration: 200 }));
    y.set(withTiming(600, { duration: 240, easing: Easing.in(Easing.quad) }, (done) => {
      if (done) { runOnJS(onClose)(); if (then) runOnJS(then)(); }
    }));
  };

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: fade.value }));

  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,16,18,0.55)' }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={() => close()} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.card, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 10, paddingBottom: insets.bottom + 18, gap: 14 }, sheet]}>
        <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.track }} />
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
          <PressScale onPress={() => close()} accessibilityRole="button"
            style={{ flex: 1, height: 54, borderRadius: 27, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
            <T w="extrabold" size={15}>{cancel}</T>
          </PressScale>
          <PressScale onPress={() => close(onConfirm)} accessibilityRole="button"
            style={{ flex: 1.3, height: 54, borderRadius: 27, backgroundColor: danger ? '#D9480F' : C.inverse, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name={confirmIcon} size={18} color={danger ? '#fff' : C.lime} />
            <T w="extrabold" size={15} color="#fff">{confirm}</T>
          </PressScale>
        </View>
      </Animated.View>
    </Modal>
  );
}
