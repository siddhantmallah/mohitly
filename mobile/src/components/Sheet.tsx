// The bottom sheet every dialog uses. It springs up, follows a finger pulling the handle down, and
// closes with a tap outside or the back button.
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/theme/tokens';

export type SheetRef = { /** Slides the sheet away, then runs `then`. */ close: (then?: () => void) => void };

export function Sheet({ visible, onClose, ref, children }: { visible: boolean; onClose: () => void; ref?: Ref<SheetRef>; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const still = useReducedMotion();
  const y = useSharedValue(700);
  const fade = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    y.set(700);
    fade.set(withTiming(1, { duration: 220 }));
    y.set(still ? withTiming(0, { duration: 1 }) : withSpring(0, { damping: 22, stiffness: 210, mass: 0.9 }));
  }, [visible, y, fade, still]);

  const close = (then?: () => void) => {
    fade.set(withTiming(0, { duration: 200 }));
    y.set(withTiming(700, { duration: 230, easing: Easing.in(Easing.quad) }, (done) => {
      if (done) { runOnJS(onClose)(); if (then) runOnJS(then)(); }
    }));
  };
  useImperativeHandle(ref, () => ({ close }));
  const latest = useRef(close);
  useEffect(() => { latest.current = close; });

  // eslint-disable-next-line react-hooks/refs -- read in the release handler, never while drawing
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => { y.set(g.dy > 0 ? g.dy : g.dy / 6); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 110 || g.vy > 0.9) latest.current();
      else y.set(withSpring(0, { mass: 1, damping: 20, stiffness: 240 }));
    },
    onPanResponderTerminate: () => { y.set(withSpring(0, { mass: 1, damping: 20, stiffness: 240 })); },
  }), [y]);

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: fade.value }));
  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,16,18,0.55)' }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      {/* Taller than it looks: the spare part below the screen shows while the spring overshoots. */}
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: -40, backgroundColor: C.card, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingBottom: 40, maxHeight: height - insets.top - 24 }, sheet]}>
        <View {...pan.panHandlers} style={{ height: 30, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.track }} />
        </View>
        <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 18, gap: 14 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}
