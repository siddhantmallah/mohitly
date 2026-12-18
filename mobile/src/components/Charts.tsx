import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C, isDark, F } from '@/theme/tokens';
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
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: `${goalPct}%`, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.navIdle }} />
        {days.map((d, i) => (
          <View key={d.key} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
            <GrowBar pct={Math.max(4, (d.value / peak) * 100)} delay={i * 50}
              color={isDark() ? (d.today ? C.lime : d.value > goal ? '#8C5A43' : d.value > 0 ? '#5B616C' : C.track) : (d.today ? C.orange : d.value > goal ? '#FFB899' : d.value > 0 ? C.ink : C.track)} />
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

type Pt = { x: number; y: number };

/** A smooth curve through the points that never overshoots them (monotone cubic). */
export function smoothPath(pts: Pt[]): string {
  if (pts.length < 2) return '';
  const n = pts.length;
  const dx: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1].x - pts[i].x); m.push((pts[i + 1].y - pts[i].y) / (dx[i] || 1)); }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
  t.push(m[n - 2]);
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i].x + h).toFixed(1)},${(pts[i].y + t[i] * h).toFixed(1)} ${(pts[i + 1].x - h).toFixed(1)},${(pts[i + 1].y - t[i + 1] * h).toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

/** Small line chart for a trend such as body weight. */
export function Sparkline({ values, width, height, color = C.ink }: { values: number[]; width: number; height: number; color?: string }) {
  // Each chart needs its own gradient id, or several on one screen share the first one's colour.
  const id = `spark${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (values.length < 2 || width <= 0) return null;
  const lo = Math.min(...values), hi = Math.max(...values);
  // Keep small wobbles small: always show at least a 10% band around the values.
  const mid = (lo + hi) / 2, half = Math.max((hi - lo) / 2, Math.abs(mid) * 0.05, 1);
  const min = mid - half, span = half * 2;
  const pad = 6;
  const pts = values.map((v, i) => ({ x: pad + (i / (values.length - 1)) * (width - pad * 2), y: pad + (1 - (v - min) / span) * (height - pad * 2) }));
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`;
  const last = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.22} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill={`url(#${id})`} />
      <Path d={line} stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={5} fill={color} fillOpacity={0.25} />
      <Circle cx={last.x} cy={last.y} r={3} fill={color} />
    </Svg>
  );
}

/** Heart rate through the day: 10-minute averages as a smooth line over shaded zones, with a resting line,
 *  the peak marked, gridlines with bpm values and clock times along the bottom. */
export function HeartChart({ samples, resting, width, height = 150, dark = true }: {
  samples: { t: string; bpm: number }[]; resting?: number; width: number; height?: number; dark?: boolean;
}) {
  const id = `hr${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (samples.length < 2 || width <= 0) return null;
  // Average into 10-minute buckets so the line reads as a trend, not noise.
  const buckets = new Map<number, { s: number; n: number }>();
  for (const p of samples) {
    const k = Math.floor(Date.parse(p.t) / 600000);
    const b = buckets.get(k) ?? { s: 0, n: 0 };
    b.s += p.bpm; b.n++; buckets.set(k, b);
  }
  const raw = [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([k, b]) => ({ t: k * 600000 + 300000, v: b.s / b.n }));
  // A light rolling average over neighbouring buckets takes out the last of the jitter.
  const pts0 = raw.map((p, i) => {
    const near = raw.slice(Math.max(0, i - 1), i + 2);
    return { t: p.t, v: near.reduce((a, q) => a + q.v, 0) / near.length };
  });
  if (pts0.length < 2) return null;
  const left = 30, right = 8, top = 10, bottom = 20;
  const pw = width - left - right, ph = height - top - bottom;
  const t0 = pts0[0].t, t1 = pts0[pts0.length - 1].t;
  const vals = pts0.map((p) => p.v);
  const lo = Math.floor((Math.min(...vals, resting ?? 999) - 6) / 10) * 10;
  // An even span keeps the middle grid line on a round number, halfway up.
  const hi = lo + Math.ceil((Math.max(...vals) + 6 - lo) / 20) * 20;
  const X = (t: number) => left + ((t - t0) / (t1 - t0 || 1)) * pw;
  const Y = (v: number) => top + (1 - (v - lo) / (hi - lo || 1)) * ph;
  const pts = pts0.map((p) => ({ x: X(p.t), y: Y(p.v) }));
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1].x} ${top + ph} L ${pts[0].x} ${top + ph} Z`;
  const peakI = vals.indexOf(Math.max(...vals));
  const grid = [lo, (lo + hi) / 2, hi];
  const ink = dark ? '#6B7079' : C.muted;
  const gridC = dark ? '#ffffff' : '#000000';
  const zones = [
    { from: 100, to: hi, color: '#FF6B4A' },
    { from: Math.max(lo, 40), to: 60, color: '#8FC1F0' },
  ].filter((z) => z.to > z.from && z.from < hi && z.to > lo);
  const ticks: number[] = [];
  const span = (t1 - t0) / 3600000;
  const step = span > 12 ? 6 : span > 6 ? 3 : span > 3 ? 1 : 0.5;
  // Ticks on round local clock times (midnight, 6 am, noon...), not UTC.
  const day0 = new Date(t0); day0.setHours(0, 0, 0, 0);
  for (let t = day0.getTime(); t <= t1; t += step * 3600000) if (t >= t0 + 20 * 60000 && t <= t1 - 20 * 60000) ticks.push(t);
  const fmt = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(' ', '');
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FF6B81" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#FF6B81" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FF8A65" />
          <Stop offset="1" stopColor="#FF5C8A" />
        </LinearGradient>
      </Defs>
      {zones.map((z) => (
        <Rect key={z.from} x={left} y={Y(Math.min(z.to, hi))} width={pw} height={Y(Math.max(z.from, lo)) - Y(Math.min(z.to, hi))} fill={z.color} fillOpacity={0.08} />
      ))}
      {grid.map((g) => (
        <G key={g}>
          <Line x1={left} x2={left + pw} y1={Y(g)} y2={Y(g)} stroke={gridC} strokeOpacity={0.08} />
          <SvgText fontFamily={F.semibold} x={left - 6} y={Y(g) + 3.5} fontSize={10.5} fill={ink} textAnchor="end">{g}</SvgText>
        </G>
      ))}
      <Path d={area} fill={`url(#${id})`} />
      <Path d={line} stroke={`url(#${id}l)`} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {resting ? (
        <G>
          {/* The dashed line stops short of its label, so nothing runs through the text. */}
          <Line x1={left + 74} x2={left + pw} y1={Y(resting)} y2={Y(resting)} stroke="#8FC1F0" strokeWidth={1.2} strokeDasharray={[4, 4]} />
          <Rect x={left + 2} y={Y(resting) - 9} width={68} height={18} rx={9} fill={dark ? '#1C2733' : '#E6F0FA'} stroke="#8FC1F0" strokeOpacity={0.5} strokeWidth={1} />
          <SvgText x={left + 36} y={Y(resting) + 3.5} fontSize={10.5} fontFamily={F.bold} fill="#8FC1F0" textAnchor="middle">{`resting ${resting}`}</SvgText>
        </G>
      ) : null}
      <Circle cx={pts[peakI].x} cy={pts[peakI].y} r={3.5} fill="#FF6B4A" stroke={dark ? C.ink : '#fff'} strokeWidth={2} />
      <SvgText x={Math.min(Math.max(pts[peakI].x, left + 16), left + pw - 16)} y={pts[peakI].y - 8} fontSize={10.5} fontFamily={F.bold} fill="#FF8A65" textAnchor="middle">{`${Math.round(vals[peakI])}`}</SvgText>
      <Circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={7} fill="#fff" fillOpacity={0.18} />
      <Circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={3.5} fill="#fff" />
      {ticks.map((t) => (
        <SvgText fontFamily={F.semibold} key={t} x={X(t)} y={height - 5} fontSize={10.5} fill={ink} textAnchor="middle">{fmt(t)}</SvgText>
      ))}
    </Svg>
  );
}
