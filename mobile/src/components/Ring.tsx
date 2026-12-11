import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** A progress ring that animates to `progress` (0–1; values above 1 show a full ring).
 *  `gradient` paints the arc from one colour to another, `glow` adds a soft halo under it and
 *  `knob` puts a bright dot on the arc's leading end. */
export function Ring({ size, stroke, progress, color, track, children, delay = 0, gradient, glow, knob }: {
  size: number; stroke: number; progress: number; color: string; track: string; children?: React.ReactNode; delay?: number;
  gradient?: [string, string]; glow?: boolean; knob?: boolean;
}) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const c = size / 2;
  const p = useSharedValue(0);
  const id = useId().replace(/:/g, '');

  useEffect(() => {
    const t = setTimeout(() => {
      p.set(withTiming(Math.max(0, Math.min(1, progress)), { duration: 900, easing: Easing.out(Easing.cubic) }));
    }, delay);
    return () => clearTimeout(t);
  }, [progress, delay, p]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  const knobProps = useAnimatedProps(() => {
    const a = 2 * Math.PI * p.value;
    return { cx: c + r * Math.cos(a), cy: c + r * Math.sin(a), opacity: p.value > 0.01 ? 1 : 0 };
  });
  const paint = gradient ? `url(#${id})` : color;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        {gradient && (
          <Defs>
            <LinearGradient id={id} x1="1" y1="0.3" x2="0.2" y2="1">
              <Stop offset="0" stopColor={gradient[0]} />
              <Stop offset="1" stopColor={gradient[1]} />
            </LinearGradient>
          </Defs>
        )}
        <Circle cx={c} cy={c} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {glow && (
          <AnimatedCircle cx={c} cy={c} r={r} stroke={paint} strokeWidth={stroke + 10} strokeOpacity={0.16} fill="none"
            strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={animatedProps} />
        )}
        <AnimatedCircle cx={c} cy={c} r={r} stroke={paint} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={animatedProps} />
        {knob && <AnimatedCircle r={stroke / 2 - 2.5} fill="#FFFFFF" animatedProps={knobProps} />}
      </Svg>
      {children}
    </View>
  );
}
