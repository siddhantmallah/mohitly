import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** A progress ring that animates to `progress` (0–1; values above 1 show a full ring). */
export function Ring({ size, stroke, progress, color, track, children, delay = 0 }: {
  size: number; stroke: number; progress: number; color: string; track: string; children?: React.ReactNode; delay?: number;
}) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const p = useSharedValue(0);

  useEffect(() => {
    const id = setTimeout(() => {
      p.set(withTiming(Math.max(0, Math.min(1, progress)), { duration: 900, easing: Easing.out(Easing.cubic) }));
    }, delay);
    return () => clearTimeout(id);
  }, [progress, delay, p]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={animatedProps} />
      </Svg>
      {children}
    </View>
  );
}
