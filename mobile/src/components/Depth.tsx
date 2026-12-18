// Things with a little physical depth. Objects are cut into flat facets, each a plain shade of one colour,
// so they read as solid and lit from the top left without gradients or glows. Buttons sit on a darker lip
// and sink into it when pressed. Movement is transforms only, which the phone's graphics chip draws
// cheaply, and nothing loops: objects turn when they appear or are tapped, then rest.
import { useEffect } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Polygon } from 'react-native-svg';
import { tap } from './Motion';

/** `hex` moved towards white (amount > 0) or black (amount < 0). */
export function shade(hex: string, amount: number) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const to = amount > 0 ? 255 : 0, k = Math.abs(amount);
  const ch = (v: number) => Math.round(v + (to - v) * k).toString(16).padStart(2, '0');
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable slab: its face sits on a darker lip `depth` tall and sinks into it when pressed. */
export function Slab({ color, lip, depth = 5, radius, style, faceStyle, children, onPress, disabled, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  color: string; lip?: string; depth?: number; radius: number; style?: StyleProp<ViewStyle>; faceStyle?: StyleProp<ViewStyle>; children: React.ReactNode;
}) {
  const still = useReducedMotion();
  const p = useSharedValue(0);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: p.value * (depth - 1) }] }));
  return (
    <AnimatedPressable {...rest} disabled={disabled}
      onPressIn={(e) => { p.set(withTiming(1, { duration: 70 })); rest.onPressIn?.(e); }}
      onPressOut={(e) => { p.set(still ? withTiming(0, { duration: 100 }) : withSpring(0, { damping: 12, stiffness: 420, mass: 0.6 })); rest.onPressOut?.(e); }}
      onPress={(e) => { tap(); onPress?.(e); }}
      style={[{ borderRadius: radius, backgroundColor: lip ?? shade(color, -0.3), paddingBottom: depth }, style]}>
      <Animated.View style={[{ borderRadius: radius, backgroundColor: color }, faceStyle, face]}>{children}</Animated.View>
    </AnimatedPressable>
  );
}

/** Turns once around its upright axis when it appears and whenever `spin` changes. */
export function Spin({ spin = 0, delay = 0, children, style }: { spin?: number; delay?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const a = useSharedValue(0), s = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    const id = setTimeout(() => {
      a.set(withSequence(withTiming(0, { duration: 0 }), withTiming(360, { duration: 900, easing: Easing.out(Easing.cubic) })));
      s.set(withSequence(withTiming(1.12, { duration: 420 }), withSpring(1, { mass: 1, damping: 8, stiffness: 160 })));
    }, delay);
    return () => clearTimeout(id);
  }, [spin, delay, still, a, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { rotateY: `${a.value}deg` }, { scale: s.value }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

/** A cut gem, for levels. */
export function Gem({ color, size = 48 }: { color: string; size?: number }) {
  const f = (k: number) => shade(color, k);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Polygon points="16,38 32,18 42,38" fill={f(0.3)} />
      <Polygon points="32,18 68,18 58,38 42,38" fill={f(0.55)} />
      <Polygon points="68,18 84,38 58,38" fill={f(0.12)} />
      <Polygon points="16,38 42,38 50,92" fill={f(0.08)} />
      <Polygon points="42,38 58,38 50,92" fill={f(0.25)} />
      <Polygon points="58,38 84,38 50,92" fill={f(-0.22)} />
      <Polygon points="38,24 50,24 46,32" fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}

/** A flame cut into a lit left side and a shaded right side, with a hot core. */
export function Flame({ size = 40, lit = true }: { size?: number; lit?: boolean }) {
  const [a, b, c, d] = lit ? ['#FF8A3D', '#E5531A', '#FFD25E', '#FFB224'] : ['#C9CDD2', '#A9AEB6', '#E7E9EC', '#D5D8DC'];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Polygon points="50,4 50,96 30,88 18,64 26,40 38,50" fill={a} />
      <Polygon points="50,4 50,96 70,88 82,64 76,36 64,30" fill={b} />
      <Polygon points="50,44 50,90 40,84 36,68" fill={c} />
      <Polygon points="50,44 50,90 60,84 64,68" fill={d} />
    </Svg>
  );
}

/** A shield for the days a streak is covered. */
export function Shield({ size = 18, on = true }: { size?: number; on?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 6 L50 96 C26 84 12 66 12 40 L12 18 Z" fill={on ? '#5FA8F5' : '#D5D8DC'} />
      <Path d="M50 6 L50 96 C74 84 88 66 88 40 L88 18 Z" fill={on ? '#2F7FD6' : '#BFC3C9'} />
    </Svg>
  );
}

/** A trophy on a block, for a perfect day. */
export function Trophy({ size = 56, color = '#F5C542' }: { size?: number; color?: string }) {
  const f = (k: number) => shade(color, k);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M24 16 C8 16 8 40 30 44" stroke={f(-0.15)} strokeWidth={6} fill="none" />
      <Path d="M76 16 C92 16 92 40 70 44" stroke={f(-0.3)} strokeWidth={6} fill="none" />
      <Polygon points="22,10 50,10 50,58 38,54 28,42" fill={f(0.2)} />
      <Polygon points="50,10 78,10 72,42 62,54 50,58" fill={f(-0.12)} />
      <Polygon points="44,58 50,58 50,72 42,72" fill={f(0.05)} />
      <Polygon points="50,58 56,58 58,72 50,72" fill={f(-0.25)} />
      <Polygon points="26,72 74,72 80,80 20,80" fill={f(0.35)} />
      <Polygon points="20,80 80,80 80,92 20,92" fill={f(-0.2)} />
      <Polygon points="32,14 40,14 36,36 31,30" fill="#FFFFFF" opacity={0.55} />
    </Svg>
  );
}

/** A rounded tile with a visible bottom edge, like a key on a keyboard. Not pressable. */
export function Tile({ color, depth = 4, radius = 16, style, children }: { color: string; depth?: number; radius?: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  return (
    <View style={[{ borderRadius: radius, backgroundColor: shade(color, -0.25), paddingBottom: depth }, style]}>
      <View style={{ flex: 1, borderRadius: radius, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
