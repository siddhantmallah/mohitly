import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { C } from '@/theme/tokens';
import { T } from './ui';

/** One bar that grows from the bottom when it first shows. */
function GrowBar({ pct, color, delay }: { pct: number; color: string; delay: number }) {
  const h = useSharedValue(0);
  useEffect(() => { h.set(withDelay(delay, withTiming(pct, { duration: 700, easing: Easing.out(Easing.cubic) }))); }, [pct, delay, h]);
  const style = useAnimatedStyle(() => ({ height: `${h.value}%` }));
  return <Animated.View style={[{ width: '100%', borderRadius: 8, backgroundColor: color }, style]} />;
}

/** Seven-day bar chart with a dashed goal line. */
export function WeekBars({ days, goal, height = 110 }: { days: { key: string; label: string; value: number; today?: boolean }[]; goal: number; height?: number }) {
  const peak = Math.max(goal * 1.15, ...days.map((d) => d.value), 1);
  const goalPct = (goal / peak) * 100;
  return (
    <View>
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: `${goalPct}%`, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#C7CBD1' }} />
        {days.map((d, i) => (
          <View key={d.key} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
            <GrowBar pct={Math.max(4, (d.value / peak) * 100)} delay={i * 50}
              color={d.today ? C.orange : d.value > goal ? '#FFB899' : d.value > 0 ? C.ink : C.track} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        {days.map((d) => (
          <T key={d.key} w={d.today ? 'extrabold' : 'semibold'} size={10} color={d.today ? C.ink : C.muted} style={{ flex: 1, textAlign: 'center' }}>{d.label}</T>
        ))}
      </View>
    </View>
  );
}

/** Small line chart for a trend such as body weight. */
export function Sparkline({ values, width, height, color = C.ink }: { values: number[]; width: number; height: number; color?: string }) {
  // Each chart needs its own gradient id, or several on one screen share the first one's colour.
  const id = `spark${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (values.length < 2 || width <= 0) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pad = 6;
  const pts = values.map((v, i) => ({ x: pad + (i / (values.length - 1)) * (width - pad * 2), y: pad + (1 - (v - min) / span) * (height - pad * 2) }));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`;
  const last = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.18} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill={`url(#${id})`} />
      <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={4.5} fill={color} />
      <Circle cx={last.x} cy={last.y} r={2} fill="#fff" />
    </Svg>
  );
}
