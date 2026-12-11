import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** Cards rise in one after another when a screen opens. */
export function Appear({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(35 * Math.min(index, 6)).duration(320).easing(Easing.out(Easing.cubic))} style={style}>
      {children}
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable that dips slightly under the finger, with an optional light haptic tap. */
export function PressScale({ style, children, haptic = true, scaleTo = 0.97, onPress, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; children: React.ReactNode; haptic?: boolean; scaleTo?: number;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => { s.set(withTiming(Math.max(scaleTo, 0.95), { duration: 90, easing: Easing.out(Easing.quad) })); rest.onPressIn?.(e); }}
      onPressOut={(e) => { s.set(withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })); rest.onPressOut?.(e); }}
      onPress={(e) => { if (haptic) tap(); onPress?.(e); }}
      style={[style, anim]}>
      {children}
    </AnimatedPressable>
  );
}

export function tap() {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function tick() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
