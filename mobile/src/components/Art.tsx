// Decorative vector art: slow-moving page backgrounds and small illustrations. Everything here is
// pointer-transparent and purely visual.
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { C, isDark } from '@/theme/tokens';
import { Glyph, type GlyphName } from './Glyphs';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** 0 → 1 → 0 forever, eased. */
function useLoop(duration: number, delay = 0) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [v, duration, delay]);
  return v;
}

/** A shape that drifts and breathes. */
function Drift({ x, y, dx = 0, dy = 14, rotate = 0, scale = 0.06, duration = 6000, delay = 0, style, children }: {
  x: number; y: number; dx?: number; dy?: number; rotate?: number; scale?: number; duration?: number; delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode;
}) {
  const t = useLoop(duration, delay);
  const a = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx * t.value }, { translateY: dy * t.value },
      { rotate: `${rotate * t.value}deg` }, { scale: 1 + scale * t.value },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: y }, style, a]}>{children}</Animated.View>;
}

function Twinkle({ x, y, size = 14, color, delay = 0 }: { x: number; y: number; size?: number; color: string; delay?: number }) {
  const t = useLoop(1800, delay);
  const a = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * t.value, transform: [{ scale: 0.7 + 0.4 * t.value }, { rotate: `${t.value * 45}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y }, a]}>
      <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill={color} /></Svg>
    </Animated.View>
  );
}

const Blob = ({ size, color, opacity = 1 }: { size: number; color: string; opacity?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200" opacity={opacity}>
    <Path fill={color} d="M152 38c22 20 36 52 28 82s-34 56-66 64-64-4-84-28S2 98 16 70 58 22 88 16s42 2 64 22z" />
  </Svg>
);

const Dots = ({ w, h, color = '#0F1012', opacity = 0.08 }: { w: number; h: number; color?: string; opacity?: number }) => (
  <Svg width={w} height={h}>
    <Defs>
      <Pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><Circle cx="2" cy="2" r="1.6" fill={color} opacity={opacity} /></Pattern>
    </Defs>
    <Rect width={w} height={h} fill="url(#dots)" />
  </Svg>
);

const Leaf = ({ size = 40, color = C.limeEdge }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    <Path d="M6 34C6 16 18 6 34 6c0 16-10 28-28 28z" fill={color} opacity={0.55} />
    <Path d="M8 32L30 10" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
  </Svg>
);

const Ring = ({ size, color, width = 3, opacity = 0.5 }: { size: number; color: string; width?: number; opacity?: number }) => (
  <Svg width={size} height={size}><Circle cx={size / 2} cy={size / 2} r={size / 2 - width} stroke={color} strokeWidth={width} fill="none" opacity={opacity} /></Svg>
);

/** An ECG trace that draws itself across the top of the vitals page. */
function Heartbeat({ width }: { width: number }) {
  const len = width * 1.6;
  const t = useSharedValue(0);
  useEffect(() => { t.set(withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false)); }, [t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - t.value) }));
  const mid = 40;
  const seg = width / 3;
  let d = `M0 ${mid}`;
  for (let i = 0; i < 3; i++) {
    const x = i * seg;
    d += ` L${x + seg * 0.35} ${mid} l8 -10 l8 10 l6 0 l7 -30 l8 52 l7 -22 l6 0 L${x + seg} ${mid}`;
  }
  return (
    <Svg width={width} height={80}>
      <Path d={d} stroke={C.skyInk} strokeOpacity={0.12} strokeWidth={2} fill="none" />
      <AnimatedPath d={d} stroke="#E0475B" strokeOpacity={0.55} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round"
        strokeDasharray={[len * 0.35, len]} animatedProps={props} />
    </Svg>
  );
}

/** Rings that spread out like a signal. */
function Pulse({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <View style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      {[0, 1, 2].map((i) => <PulseRing key={i} size={size} color={color} delay={i * 900} />)}
    </View>
  );
}
function PulseRing({ size, color, delay }: { size: number; color: string; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => { t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2700, easing: Easing.out(Easing.quad) }), -1, false))); }, [t, delay]);
  const a = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - t.value), transform: [{ scale: 0.25 + 0.75 * t.value }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, a]}><Ring size={size} color={color} width={2} opacity={1} /></Animated.View>;
}

export type BackdropVariant = 'today' | 'diary' | 'vitals' | 'devices' | 'reports' | 'awards' | 'profile' | 'backup' | 'meal' | 'sleep';

/** Soft, slowly moving shapes behind a page's header. Put it first inside a flex:1 container. */
export function Backdrop({ variant, width = 400 }: { variant: BackdropVariant; width?: number }) {
  // Dark mode stays plain: the shapes read as smudges on a dark page.
  if (isDark()) return null;
  return (
    // In dark mode the same art sits back at low strength, as a soft glow instead of bright shapes.
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: isDark() ? 0.22 : 1 }]}>
      {variant === 'today' && (
        <>
          <Drift x={width - 190} y={-70} dx={-10} dy={18} rotate={12}><Blob size={280} color={C.lime} opacity={0.55} /></Drift>
          <Drift x={-90} y={260} dx={12} dy={-10} rotate={-10} duration={8000}><Blob size={220} color={C.sky} opacity={0.7} /></Drift>
          <View style={{ position: 'absolute', left: 0, top: 0 }}><Dots w={150} h={130} /></View>
          <Drift x={width - 70} y={210} dy={10} rotate={20} duration={5000}><Leaf size={36} /></Drift>
          <Drift x={width * 0.42} y={40} dy={8} duration={4500} delay={600}><Ring size={26} color={C.orange} /></Drift>
          <Twinkle x={width - 120} y={150} color={C.limeEdge} />
        </>
      )}
      {variant === 'diary' && (
        <>
          <Drift x={width - 200} y={-80} dx={-8} dy={16} rotate={-14}><Blob size={260} color="#FFD3C2" opacity={0.7} /></Drift>
          <Drift x={-70} y={380} dx={10} dy={-12} duration={9000}><Blob size={200} color={C.lime} opacity={0.4} /></Drift>
          <Drift x={width - 110} y={60} dy={10} rotate={-8} duration={7000}><Plate size={96} /></Drift>
          <Drift x={24} y={200} dy={8} rotate={14} duration={5200}><Leaf size={30} color="#F28B5B" /></Drift>
          <View style={{ position: 'absolute', right: 0, top: 230 }}><Dots w={110} h={90} color={C.orange} opacity={0.18} /></View>
        </>
      )}
      {variant === 'vitals' && (
        <>
          <Drift x={width - 180} y={-60} dx={-10} dy={14}><Blob size={240} color={C.sky} opacity={0.9} /></Drift>
          <Drift x={-80} y={300} dy={-10} duration={8000}><Blob size={180} color="#FAD4DA" opacity={0.7} /></Drift>
          <View style={{ position: 'absolute', left: 0, top: 70 }}><Heartbeat width={width} /></View>
          <Twinkle x={width - 60} y={190} color="#E0475B" size={12} delay={400} />
        </>
      )}
      {variant === 'devices' && (
        <>
          <Drift x={-100} y={-40} dx={12} dy={10}><Blob size={260} color={C.lime} opacity={0.45} /></Drift>
          <Pulse x={width - 60} y={50} size={220} color={C.limeEdge} />
          <View style={{ position: 'absolute', left: 0, top: 260 }}><Dots w={width} h={60} opacity={0.06} /></View>
        </>
      )}
      {variant === 'reports' && (
        <>
          <Drift x={width - 200} y={-60} dx={-10} dy={14}><Blob size={260} color={C.lime} opacity={0.5} /></Drift>
          <View style={{ position: 'absolute', left: 0, top: 40, opacity: 0.5 }}><Grid w={width} h={160} /></View>
          <Drift x={-60} y={360} dy={-12} duration={8000}><Blob size={180} color={C.sky} opacity={0.8} /></Drift>
        </>
      )}
      {variant === 'awards' && (
        <>
          <Drift x={width - 220} y={-90} dx={-10} dy={16} rotate={10}><Blob size={300} color="#FFE7A8" opacity={0.85} /></Drift>
          <Drift x={-80} y={340} dy={-10} duration={8000}><Blob size={200} color={C.lime} opacity={0.4} /></Drift>
          {[[30, 60, 0], [width - 60, 200, 300], [width * 0.5, 30, 700], [80, 230, 1100], [width - 120, 90, 1500]].map(([x, y, d], i) => (
            <Twinkle key={i} x={x} y={y} delay={d} size={i % 2 ? 12 : 16} color={i % 2 ? C.orange : '#E8B100'} />
          ))}
        </>
      )}
      {variant === 'profile' && (
        <>
          <Drift x={width - 190} y={-70} dx={-8} dy={14}><Blob size={260} color={C.lime} opacity={0.5} /></Drift>
          <View style={{ position: 'absolute', left: 0, top: 96, opacity: 0.6 }}><Ticks w={width} /></View>
        </>
      )}
      {variant === 'backup' && (
        <>
          <Drift x={width - 200} y={-60} dx={-8} dy={14}><Blob size={260} color={C.sky} opacity={0.9} /></Drift>
          <Drift x={-60} y={320} dy={-10} duration={8000}><Blob size={190} color={C.lime} opacity={0.45} /></Drift>
          <View style={{ position: 'absolute', left: 0, top: 0 }}><Dots w={140} h={140} color={C.skyInk} opacity={0.15} /></View>
        </>
      )}
      {variant === 'sleep' && (
        <>
          <Drift x={width - 210} y={-80} dx={-10} dy={16}><Blob size={280} color="#C9D3F5" opacity={0.9} /></Drift>
          <Drift x={-80} y={420} dy={-12} duration={9000}><Blob size={210} color="#E6DDFB" opacity={0.9} /></Drift>
          <Drift x={width - 92} y={64} dy={8} rotate={-8} duration={7000}><Moon size={56} /></Drift>
          {[[30, 40, 0], [width * 0.45, 18, 500], [width - 150, 120, 900], [70, 170, 1300], [width * 0.6, 150, 1700]].map(([x, y, d], i) => (
            <Twinkle key={i} x={x} y={y} delay={d} size={i % 2 ? 10 : 14} color={i % 2 ? '#8FA0E6' : '#5B6BC9'} />
          ))}
        </>
      )}
      {variant === 'meal' && (
        <>
          <Drift x={-60} y={340} dy={-10} duration={8000}><Blob size={200} color={C.lime} opacity={0.4} /></Drift>
          <Drift x={width - 150} y={520} dy={10} duration={9000}><Blob size={180} color={C.sky} opacity={0.7} /></Drift>
        </>
      )}
    </View>
  );
}

const Moon = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 60 60">
    <Path d="M40 6a24 24 0 1 0 14 38A20 20 0 0 1 40 6z" fill="#5B6BC9" opacity={0.85} />
    <Circle cx="24" cy="30" r="3" fill="#fff" opacity={0.35} />
    <Circle cx="32" cy="44" r="2" fill="#fff" opacity={0.3} />
  </Svg>
);

const Plate = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" opacity={0.6}>
    <Circle cx="50" cy="50" r="40" fill="#fff" />
    <Circle cx="50" cy="50" r="28" fill="none" stroke="#FFD3C2" strokeWidth={3} />
    <Path d="M14 10v24M10 10v10a4 4 0 0 0 8 0V10M88 90V64c-4 0-6-6-6-12s2-12 6-12" stroke={C.orange} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.6} />
  </Svg>
);

const Grid = ({ w, h }: { w: number; h: number }) => (
  <Svg width={w} height={h}>
    {Array.from({ length: 6 }, (_, i) => <Path key={i} d={`M0 ${i * 30 + 5}H${w}`} stroke={C.ink} strokeOpacity={0.06} strokeWidth={1} />)}
    <Path d={`M0 ${h - 30} C ${w * 0.2} ${h - 40}, ${w * 0.3} ${h - 90}, ${w * 0.5} ${h - 80} S ${w * 0.8} ${h - 140}, ${w} ${h - 150}`} stroke={C.limeEdge} strokeWidth={3} fill="none" strokeOpacity={0.6} />
  </Svg>
);

const Ticks = ({ w }: { w: number }) => (
  <Svg width={w} height={30}>
    {Array.from({ length: Math.ceil(w / 10) }, (_, i) => (
      <Path key={i} d={`M${i * 10} 0V${i % 5 === 0 ? 18 : 9}`} stroke={C.ink} strokeOpacity={0.12} strokeWidth={1.5} />
    ))}
  </Svg>
);

// ---- illustrations -----------------------------------------------------------------------------

/** A bin with a lid that lifts, for the remove warning. */
export function TrashArt({ size = 120 }: { size?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withSequence(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }), withDelay(900, withTiming(0, { duration: 380 })), withTiming(0, { duration: 700 })), -1, false));
  }, [t]);
  const lid = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * t.value }, { rotate: `${-16 * t.value}deg` }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Circle cx="60" cy="62" r="54" fill="#FDE7DC" />
        <Path d="M36 46h48l-5 52a6 6 0 0 1-6 5H47a6 6 0 0 1-6-5z" fill="#fff" stroke={C.warn} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M52 58v34M68 58v34" stroke={C.warn} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, lid]}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Path d="M30 44h60M50 44v-6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6" stroke={C.warn} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** A phone sending a file into a folder. */
export function VaultArt({ size = 150 }: { size?: number }) {
  const t = useLoop(1600);
  const doc = useAnimatedStyle(() => ({ transform: [{ translateY: 26 * t.value }, { translateX: 22 * t.value }, { scale: 1 - 0.25 * t.value }], opacity: 1 - 0.6 * t.value }));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 150 150" style={StyleSheet.absoluteFill}>
        <Circle cx="75" cy="78" r="66" fill="#fff" opacity={0.6} />
        <Path d="M70 92a6 6 0 0 1 6-6h18l6 6h26a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H76a6 6 0 0 1-6-6z" fill={C.skyInk} />
        <Path d="M70 102h62v24a6 6 0 0 1-6 6H76a6 6 0 0 1-6-6z" fill="#3E6A90" />
        <Path d="M92 116l6 6 12-12" stroke={C.lime} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M24 26a8 8 0 0 1 8-8h28a8 8 0 0 1 8 8v64a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill={C.inverse} />
        <Path d="M30 30h32v54H30z" fill={C.lime} />
        <Path d="M40 92h12" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: size * 0.32, top: size * 0.36 }, doc]}>
        <Svg width={size * 0.2} height={size * 0.24} viewBox="0 0 30 36">
          <Path d="M2 4a3 3 0 0 1 3-3h14l9 9v22a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#fff" stroke={C.ink} strokeWidth={2} />
          <Path d="M8 16h14M8 22h14M8 28h9" stroke={C.ink} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Icon colour on each medal's white face. */
const MEDAL_INK = { bronze: '#8A4A1C', silver: '#4F5964', gold: '#8A6200', lime: '#4D5C0E' } as const;

export const MEDAL_COLORS = {
  bronze: ['#F2B88B', '#C9783F'],
  silver: ['#E6EAEE', '#9AA3AD'],
  gold: ['#FFE38A', '#E8A800'],
  lime: ['#E9FB9D', '#9DB52A'],
} as const;

/** A badge: a scalloped medal with an icon, greyed out until earned. */
export function Medal({ glyph, tier = 'gold', size = 72, locked, progress }: { glyph: GlyphName; tier?: keyof typeof MEDAL_COLORS; size?: number; locked?: boolean; progress?: number }) {
  const [a, b] = locked ? ['#EEF0F2', '#C9CDD2'] : MEDAL_COLORS[tier];
  const id = `m${tier}${locked ? 'l' : ''}`;
  const points = Array.from({ length: 24 }, (_, i) => {
    const ang = (i / 24) * Math.PI * 2;
    const r = i % 2 ? 44 : 48;
    return `${50 + r * Math.cos(ang)},${50 + r * Math.sin(ang)}`;
  }).join(' ');
  const pr = Math.max(0, Math.min(1, progress ?? 0));
  const circ = 2 * Math.PI * 47;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient>
        </Defs>
        <Path d={`M${points}Z`} fill={`url(#${id})`} />
        <Circle cx="50" cy="50" r="34" fill="#fff" opacity={locked ? 0.7 : 0.9} />
        {locked && pr > 0 && (
          <G rotation={-90} origin="50,50">
            <Circle cx="50" cy="50" r="47" stroke={C.ink} strokeWidth={4} fill="none" strokeDasharray={[circ * pr, circ]} strokeLinecap="round" />
          </G>
        )}
        {!locked && <Path d="M28 30a30 30 0 0 1 24-12" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.8} fill="none" />}
      </Svg>
      <View style={{ opacity: locked ? 0.4 : 1 }}>
        <Glyph name={glyph} size={size * 0.38} color={locked ? '#8A9099' : MEDAL_INK[tier]} />
      </View>
    </View>
  );
}

/** Pieces of confetti falling once, for celebrations. */
export function Confetti({ width, height, count = 28 }: { width: number; height: number; count?: number }) {
  const colors = [C.lime, C.orange, '#8FC1F0', '#E8B100', '#B9A5F5'];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => (
        <Piece key={i} x={(i * 97) % width} delay={(i * 53) % 600} color={colors[i % colors.length]} height={height} spin={i % 2 ? 1 : -1} round={i % 3 === 0} />
      ))}
    </View>
  );
}
function Piece({ x, delay, color, height, spin, round }: { x: number; delay: number; color: string; height: number; spin: number; round: boolean }) {
  const t: SharedValue<number> = useSharedValue(0);
  useEffect(() => { t.set(withDelay(delay, withTiming(1, { duration: 2200, easing: Easing.in(Easing.quad) }))); }, [t, delay]);
  const a = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [{ translateY: -40 + (height + 80) * t.value }, { translateX: Math.sin(t.value * 8) * 18 }, { rotate: `${spin * 720 * t.value}deg` }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: 0, width: round ? 9 : 7, height: round ? 9 : 14, borderRadius: round ? 5 : 2, backgroundColor: color }, a]} />;
}
