// Small illustrations for sheets and celebrations.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { C } from '@/theme/tokens';
import { Glyph, type GlyphName } from './Glyphs';

/** 0 → 1 → 0 twice, eased, then still: art moves as it arrives, not forever. */
function useLoop(duration: number, delay = 0) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), 4, true)));
  }, [v, duration, delay]);
  return v;
}

/** A bin with a lid that lifts, for the remove warning. */
export function TrashArt({ size = 120 }: { size?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withSequence(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }), withDelay(900, withTiming(0, { duration: 380 })), withTiming(0, { duration: 700 })), 2, false));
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
