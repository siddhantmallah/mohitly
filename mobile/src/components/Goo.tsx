// Flat drops of colour that drift, meet and merge. Decorative: ignored by touch and screen readers.
import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { gooPath } from '@/lib/goo';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Where a drop rests, its size, how far it wanders and how many rounds it makes per cycle. */
export type Drop = { x: number; y: number; r: number; dx?: number; dy?: number; turns?: number; phase?: number };

export function Goo({ width, height, drops, color, cycle = 16000, reach = 1.55, style }: {
  width: number; height: number; drops: Drop[]; color: string; cycle?: number; reach?: number; style?: StyleProp<ViewStyle>;
}) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!still) t.set(withRepeat(withTiming(1, { duration: cycle, easing: Easing.linear }), -1, false));
  }, [t, cycle, still]);
  // Plain numbers only: this list is copied to the UI thread.
  const flat = drops.flatMap((o) => [o.x, o.y, o.r, o.dx ?? 0, o.dy ?? 0, o.turns ?? 1, o.phase ?? 0]);
  const props = useAnimatedProps(() => {
    const c: number[] = [];
    for (let i = 0; i < flat.length; i += 7) {
      const a = (t.value * flat[i + 5] + flat[i + 6]) * Math.PI * 2;
      c.push(flat[i] + Math.cos(a) * flat[i + 3], flat[i + 1] + Math.sin(a) * flat[i + 4], flat[i + 2]);
    }
    return { d: gooPath(c, reach) };
  });
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', left: 0, top: 0, width, height }, style]}>
      <Svg width={width} height={height}><AnimatedPath fill={color} animatedProps={props} /></Svg>
    </View>
  );
}
