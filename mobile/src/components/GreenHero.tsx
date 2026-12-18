// The green top of the main screens: a lit green ground, the calorie dial, the food and water cards,
// and the lime macro card. Every gradient here is static; only small things move.
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { C } from '@/theme/tokens';
import { FoodThumb } from './FoodThumb';
import { WaterGlass } from './WaterGlass';
import { Lu } from './Lucide';
import { PressScale } from './Motion';
import { T } from './ui';

/** Quiet text on the green ground. */
export const ON_GREEN_SOFT = '#B9D7CC';

/** The green ground: one flat colour. Flat reads as deliberate, and costs nothing to draw. */
export function Ground(_: { cy?: string }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.ground }]} />;
}

/** A round button on the green ground. */
export function GreenButton({ children, label, onPress, style }: { children: React.ReactNode; label: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <PressScale haptic={false} scaleTo={0.9} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={[{ height: 44, minWidth: 44, borderRadius: 22, backgroundColor: C.groundButton, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 11 }, style]}>
      {children}
    </PressScale>
  );
}

/** The streak flame. */
export function FlameFlicker({ size = 20 }: { size?: number }) {
  return <Lu name="Flame" size={size} color="#FFB347" stroke={2} />;
}

// The dial lives in ./Dial: three SVG shapes instead of one per tick.
export { Dial } from './Dial';

// ---- food and water ----------------------------------------------------------------------------------

// Built on each render, so it follows the light or dark theme.
const cardStyle = (bg: string): ViewStyle => ({ flex: 1, height: 132, borderRadius: 20, padding: 16, backgroundColor: bg });
/** The food card is warm and the water card is cool, so the two read apart at a glance. */
const FOOD_BG = '#FF8A3D', WATER_BG = '#2F8CFF', ON_COLOR_SOFT = 'rgba(255,255,255,0.88)';

/** Litres the way people say them: 0.25, 1.5, 2. */
export const litres = (ml: number) => (ml / 1000).toFixed(2).replace(/\.?0+$/, '');

/** A number with its unit, the way every metric on the green is written. */
function Metric({ value, unit }: { value: string; unit: string }) {
  const ON_GREEN_SOFT = ON_COLOR_SOFT;
  return (
    <T w="extrabold" size={28} color="#FFFFFF" style={{ position: 'absolute', left: 16, bottom: 14 }}>
      {value}<T w="semibold" size={14} color={ON_GREEN_SOFT}> {unit}</T>
    </T>
  );
}

/** Food eaten today. Once something is logged, the latest dish sits cut out of the card's corner. */
export function FoodCard({ kcal, dish, uri, onPress }: { kcal: number; dish?: string; uri?: string; onPress?: () => void }) {
  const still = useReducedMotion();
  const f = useSharedValue(1);
  const has = !!(dish || uri);
  useEffect(() => {
    // The dish rises into place once, then stays put.
    if (has) f.set(still ? 0 : withDelay(250, withSpring(0, { mass: 1, damping: 16, stiffness: 140 })));
  }, [f, still, has, dish]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: 12 * f.value }, { scale: 1 - 0.08 * f.value }] }));
  return (
    <PressScale scaleTo={0.97} onPress={onPress} accessibilityRole="button" accessibilityLabel={`Food today, ${Math.round(kcal)} kilocalories`} style={cardStyle(FOOD_BG)}>
      <T w="bold" size={13} color={ON_COLOR_SOFT}>Food</T>
      <Metric value={Math.round(kcal).toLocaleString('en-IN')} unit="kcal" />
      {has ? (
        <Animated.View style={[{ position: 'absolute', right: 12, top: -16, borderRadius: 41, borderWidth: 3, borderColor: '#FFFFFF' }, rise]}>
          <FoodThumb name={dish ?? ''} uri={uri} size={76} radius={38} />
        </Animated.View>
      ) : (
        <View style={{ position: 'absolute', right: 16, top: 16 }}><Lu name="Utensils" size={22} color="#FFFFFF" /></View>
      )}
    </PressScale>
  );
}

/** Water today as a glass. The lime button adds a glass and the small one above takes one back;
 *  the surface sloshes for a moment after a change and then lies still. */
export function WaterCard({ ml, goalMl, onAdd, onRemove }: { ml: number; goalMl: number; onAdd: () => void; onRemove: () => void }) {
  const round = { position: 'absolute', right: 12, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={cardStyle(WATER_BG)} accessible={false}>
      <T w="bold" size={13} color={ON_COLOR_SOFT} accessibilityLabel={`Water today ${litres(ml)} of ${litres(goalMl)} litres`}>Water</T>
      <Metric value={litres(ml)} unit="L" />
      <WaterGlass fill={goalMl ? ml / goalMl : 0} width={36} height={58} style={{ position: 'absolute', right: 56, top: 16 }} />
      {ml > 0 && (
        <PressScale scaleTo={0.9} haptic={false} onPress={onRemove} accessibilityRole="button" accessibilityLabel="Take back a glass of water" hitSlop={6}
          style={[round, { top: 12, backgroundColor: 'rgba(255,255,255,0.22)' }]}>
          <Lu name="Minus" size={18} color="#FFFFFF" />
        </PressScale>
      )}
      <PressScale scaleTo={0.9} haptic={false} onPress={onAdd} accessibilityRole="button" accessibilityLabel="Add a glass of water" hitSlop={6}
        style={[round, { bottom: 12, backgroundColor: C.lime }]}>
        <Lu name="Plus" size={18} color={C.onLime} stroke={2.4} />
      </PressScale>
    </View>
  );
}

// ---- macros --------------------------------------------------------------------------------------------

/** A slim bar that fills once to its value. */
export function MacroBar({ pct, color, delay = 300, track = 'rgba(255,255,255,0.6)', height = 10 }: { pct: number; color: string; delay?: number; track?: string; height?: number }) {
  const still = useReducedMotion();
  const w = useSharedValue(0);
  useEffect(() => { w.set(still ? pct : withDelay(delay, withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) }))); }, [pct, delay, still, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, w.value)) * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: track }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}

function Macro({ label, v, max, color, delay }: { label: string; v: number; max: number; color: string; delay: number }) {
  return (
    <View style={{ flex: 1, gap: 8 }} accessible accessibilityLabel={`${label} ${Math.round(v)} of ${max} grams`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
        <T w="semibold" size={13} color={C.onLime}>{label}</T>
      </View>
      <T w="extrabold" size={24} color={C.onLime}>{Math.round(v)}<T w="semibold" size={13} color="rgba(18,59,45,0.6)"> / {max} g</T></T>
      <MacroBar pct={max ? v / max : 0} color={color} delay={delay} />
    </View>
  );
}

/** Carbs, protein and fat on one lime card. */
export function MacroCard({ carbs, protein, fat, t, color = C.lime }: { carbs: number; protein: number; fat: number; t: { carbsG: number; proteinG: number; fatG: number }; color?: string }) {
  return (
    <View style={{ backgroundColor: color, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14 }}>
      <Macro label="Carbs" v={carbs} max={t.carbsG} color={C.carbs} delay={400} />
      <Macro label="Protein" v={protein} max={t.proteinG} color={C.protein} delay={480} />
      <Macro label="Fat" v={fat} max={t.fatG} color={C.fat} delay={560} />
    </View>
  );
}

/** Keeps a pop-in for small things (a tick) consistent everywhere. */
export function usePop(on: boolean) {
  const s = useSharedValue(on ? 1 : 0);
  useEffect(() => { s.set(on ? withSequence(withTiming(1.2, { duration: 140 }), withSpring(1, { duration: 420, dampingRatio: 0.5 })) : withTiming(0)); }, [on, s]);
  return useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
}
