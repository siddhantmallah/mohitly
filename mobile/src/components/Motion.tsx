import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Platform, Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

/** Cards rise in one after another when a screen opens, with a little give at the end. */
export function Appear({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(40 * Math.min(index, 6)).springify().damping(17).stiffness(170).mass(0.8)} style={style}>
      {children}
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable that squashes like jelly: it spreads sideways as it is pushed down and wobbles back. */
export function PressScale({ style, children, haptic = true, scaleTo = 0.97, onPress, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; children: React.ReactNode; haptic?: boolean; scaleTo?: number;
}) {
  const still = useReducedMotion();
  const p = useSharedValue(0); // 0 at rest, 1 fully pressed
  const give = 1 - Math.max(scaleTo, 0.9);
  const anim = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - give * 0.5 * p.value }, { scaleY: 1 - give * 1.25 * p.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => { p.set(withTiming(1, { duration: 90 })); rest.onPressIn?.(e); }}
      onPressOut={(e) => { p.set(still ? withTiming(0, { duration: 120 }) : withSpring(0, { damping: 9, stiffness: 320, mass: 0.7 })); rest.onPressOut?.(e); }}
      onPress={(e) => { if (haptic) tap(); onPress?.(e); }}
      style={[style, anim]}>
      {children}
    </AnimatedPressable>
  );
}

/** A bar that flows to its value instead of jumping. `pct` is 0 to 1. */
export function Fill({ pct, color, height = 8, track, delay = 0 }: { pct: number; color: string; height?: number; track: string; delay?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    const id = setTimeout(() => v.set(withSpring(Math.max(0, Math.min(1, pct)), { damping: 16, stiffness: 70, mass: 0.9, overshootClamping: pct >= 1 })), delay);
    return () => clearTimeout(id);
  }, [pct, v, delay]);
  const s = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, s]} />
    </View>
  );
}

export function tap() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function tick() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
