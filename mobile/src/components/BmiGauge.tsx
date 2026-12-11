import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { BMI_BANDS } from '@/lib/body';
import { C } from '@/theme/tokens';

const MIN = 15, MAX = 32; // BMI shown across the dial
const AnimatedG = Animated.createAnimatedComponent(G);

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}
function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from), b = polar(cx, cy, r, to);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}
const toDeg = (v: number) => 180 + ((Math.max(MIN, Math.min(MAX, v)) - MIN) / (MAX - MIN)) * 180;

/** Half-dial with the four Asian BMI bands and a needle that swings to the value. */
export function BmiGauge({ value, width = 220 }: { value: number; width?: number }) {
  const h = width / 2 + 14, cx = width / 2, cy = width / 2, r = width / 2 - 12;
  const needle = useSharedValue(180);
  useEffect(() => { needle.set(withTiming(toDeg(value), { duration: 1000, easing: Easing.out(Easing.back(1.2)) })); }, [value, needle]);
  const props = useAnimatedProps(() => ({ rotation: needle.value }));

  return (
    <View style={{ width, height: h }}>
      <Svg width={width} height={h}>
        {BMI_BANDS.map((b, i) => {
          const from = i === 0 ? MIN : BMI_BANDS[i - 1].max;
          const to = Math.min(MAX, b.max);
          const d = arc(cx, cy, r, toDeg(from) + 1.5, toDeg(to) - 1.5);
          return <Path key={b.label} d={d} stroke={b.color} strokeWidth={14} strokeLinecap="round" fill="none" />;
        })}
        <G x={cx} y={cy}>
          <AnimatedG animatedProps={props}>
            <Line x1={0} y1={0} x2={r - 22} y2={0} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
          </AnimatedG>
        </G>
        <Circle cx={cx} cy={cy} r={8} fill={C.ink} />
        <Circle cx={cx} cy={cy} r={3} fill={C.lime} />
      </Svg>
    </View>
  );
}
