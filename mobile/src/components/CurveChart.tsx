// A smooth line chart for weight and similar series: a monotone curve (it never bulges above or below
// the real values), a soft area under it, an optional dashed goal line and a dot on the latest value.
//
// The line draws itself in from left to right the first time the chart is seen, the area fades in
// behind it and the end dot pops in when the line arrives. When a new value is added later, the curve
// simply updates and the end dot pops again, so the eye goes to the new point. All of it stops when
// it is done: four props animate for about a second, then nothing runs.
//
// Drop-in for Sparkline (same values / width / height / color props).
import { useIsFocused } from 'expo-router';
import { useEffect, useId, useMemo, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { C } from '@/theme/tokens';


/** motion.md "settle" for the draw; "pop" spring for the dot. */
const SETTLE = Easing.bezier(0.22, 1, 0.36, 1);
const POP = { duration: 420, dampingRatio: 0.55 } as const;

type Pt = { x: number; y: number };

/** Monotone cubic through the points (the same rule as d3's curveMonotoneX), as an SVG path, plus its
 *  length so the draw-in can be timed to the real line. */
export function monotonePath(pts: Pt[]): { d: string; length: number } {
  const n = pts.length;
  if (n < 2) return { d: '', length: 0 };
  // Slope at each point: zero at a peak or valley, otherwise a weighted mean that cannot overshoot.
  const t = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = pts[i].x - pts[i - 1].x, h1 = pts[i + 1].x - pts[i].x;
    const s0 = h0 ? (pts[i].y - pts[i - 1].y) / h0 : 0, s1 = h1 ? (pts[i + 1].y - pts[i].y) / h1 : 0;
    const p = h0 + h1 ? (s0 * h1 + s1 * h0) / (h0 + h1) : 0;
    t[i] = s0 * s1 <= 0 ? 0 : (Math.sign(s0) || 1) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) * 2;
  }
  const end = (a: Pt, b: Pt, inner: number) => {
    const h = b.x - a.x;
    return h ? (3 * (b.y - a.y) / h - inner) / 2 : inner;
  };
  t[0] = n > 2 ? end(pts[0], pts[1], t[1]) : (pts[1].y - pts[0].y) / (pts[1].x - pts[0].x || 1);
  t[n - 1] = n > 2 ? end(pts[n - 2], pts[n - 1], t[n - 2]) : t[0];

  const f = (v: number) => v.toFixed(2);
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  let length = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i + 1], h = (b.x - a.x) / 3;
    const c1 = { x: a.x + h, y: a.y + t[i] * h }, c2 = { x: b.x - h, y: b.y - t[i + 1] * h };
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.x)} ${f(b.y)}`;
    // Length of this piece, by walking it in short straight steps.
    let px = a.x, py = a.y;
    for (let j = 1; j <= 16; j++) {
      const u = j / 16, v = 1 - u;
      const x = v * v * v * a.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * b.x;
      const y = v * v * v * a.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * b.y;
      length += Math.hypot(x - px, y - py);
      px = x; py = y;
    }
  }
  return { d, length };
}

export function CurveChart({ values, width, height, color = C.ink, fill = true, goal, xs, strokeWidth = 2.4, delay = 250, accessibilityLabel }: {
  values: number[]; width: number; height: number; color?: string;
  /** Shade the area under the line. Default on. */
  fill?: boolean;
  /** Draws a dashed line at this value and keeps it inside the chart. */
  goal?: number;
  /** Optional x positions (e.g. timestamps), same length as values, for unevenly spaced weigh-ins. */
  xs?: number[];
  strokeWidth?: number;
  /** Milliseconds before the first draw-in, so it starts after the card has appeared. */
  delay?: number;
  accessibilityLabel?: string;
}) {
  // Each chart needs its own gradient id, or several on one screen share the first one's colour.
  const id = `curve${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const still = useReducedMotion();
  const focused = useIsFocused();
  const ok = values.length >= 2 && width > 0;

  const geo = useMemo(() => {
    if (!ok) return null;
    const pad = 7; // room for the end dot's halo
    const all = goal != null ? [...values, goal] : values;
    const lo = Math.min(...all), hi = Math.max(...all);
    // Keep small wobbles small: always show at least a 10% band around the values.
    const mid = (lo + hi) / 2, half = Math.max((hi - lo) / 2, Math.abs(mid) * 0.05, 1);
    const min = mid - half, span = half * 2;
    const x0 = xs?.length === values.length ? xs[0] : 0, x1 = xs?.length === values.length ? xs[xs.length - 1] : values.length - 1;
    const X = (i: number) => pad + (((xs?.length === values.length ? xs[i] : i) - x0) / (x1 - x0 || 1)) * (width - pad * 2);
    const Y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
    const pts = values.map((v, i) => ({ x: X(i), y: Y(v) }));
    const { d, length } = monotonePath(pts);
    const last = pts[pts.length - 1];
    return {
      line: d,
      // The dash is a little longer than the line so no sliver is left undrawn at the end.
      dash: length + 2,
      area: `${d}L${last.x.toFixed(2)} ${height}L${pts[0].x.toFixed(2)} ${height}Z`,
      last,
      goalY: goal != null ? Y(goal) : null,
    };
  }, [ok, values, goal, xs, width, height]);

  // draw: 0 nothing drawn, 1 the whole line. dot: the end dot's size, 0 to 1.
  const draw = useSharedValue(still ? 1 : 0);
  const dot = useSharedValue(still ? 1 : 0);
  const played = useRef(false);
  const lastSig = useRef('');
  const sig = `${values.length}:${values[values.length - 1] ?? ''}`;

  useEffect(() => {
    if (!ok || !focused) return;
    if (still) { draw.set(1); dot.set(1); played.current = true; lastSig.current = sig; return; }
    if (!played.current) {
      // First time in view: draw the line, then pop the dot as the line reaches it.
      played.current = true;
      lastSig.current = sig;
      draw.set(withDelay(delay, withTiming(1, { duration: 1000, easing: SETTLE })));
      dot.set(withDelay(delay + 650, withSpring(1, POP)));
    } else if (lastSig.current !== sig) {
      // A new latest value: the curve has already moved; pop the dot to point at it.
      lastSig.current = sig;
      dot.set(0);
      dot.set(withDelay(120, withSpring(1, POP)));
    }
  }, [ok, focused, still, sig, delay, draw, dot]);

  // The draw-in is a window sliding open over a still drawing: the outer view moves in from the left
  // while the drawing inside moves the other way, so the line stays put and is uncovered left to
  // right. Only view transforms move, which draw reliably; animated SVG props did not on a cold start.
  const outer = useAnimatedStyle(() => ({ transform: [{ translateX: -width * (1 - draw.get()) }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateX: width * (1 - draw.get()) }] }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: dot.get() > 0.01 ? 1 : 0, transform: [{ scale: dot.get() }] }));

  if (!geo) return null;
  return (
    <View style={{ width, height }} accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel}>
      <Animated.View style={[{ width, height, overflow: 'hidden' }, outer]}>
        <Animated.View style={[{ width, height }, inner]}>
          <Svg width={width} height={height}>
            {fill && (
              <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.24} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </LinearGradient>
              </Defs>
            )}
            {geo.goalY != null && (
              <Line x1={0} x2={width} y1={geo.goalY} y2={geo.goalY} stroke={color} strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray={[3, 4]} />
            )}
            {fill && <Path d={geo.area} fill={`url(#${id})`} />}
            <Path d={geo.line} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
      {/* The end dot pops once the line reaches it. */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: geo.last.x - 6.5, top: geo.last.y - 6.5, width: 13, height: 13, borderRadius: 6.5, backgroundColor: `${color}38`, alignItems: 'center', justifyContent: 'center' }, dotStyle]}>
        <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color }} />
      </Animated.View>
    </View>
  );
}
