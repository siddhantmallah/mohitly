// Water on Today: the card itself fills up, with a surface that sloshes when a glass goes in and then
// settles. Nothing moves while you only look at it, so scrolling Today stays smooth.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { C, isDark } from '@/theme/tokens';
import { Icon } from './Icon';
import { PressScale, tap } from './Motion';
import { IconButton, T } from './ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const litres = (ml: number) => (ml / 1000).toFixed(2).replace(/\.?0+$/, '');

export function WaterCard({ ml, goalMl, glassMl, onAdd }: { ml: number; goalMl: number; glassMl: number; onAdd: (ml: number) => void }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const still = useReducedMotion();
  const level = useSharedValue(0), t = useSharedValue(0), slosh = useSharedValue(1);
  const pct = Math.min(1, goalMl ? ml / goalMl : 0);
  useEffect(() => {
    level.set(still ? pct : withSpring(pct, { mass: 1, damping: 11, stiffness: 60 }));
    if (still || pct <= 0 || pct >= 1) return;
    // A few gentle rolls that slow to a stop.
    t.set(withTiming(t.get() + 1.4, { duration: 4200, easing: Easing.out(Easing.quad) }));
    return () => cancelAnimation(t);
  }, [pct, level, still, t]);
  const add = (n: number) => { tap(); slosh.set(withSequence(withTiming(3.2, { duration: 120 }), withTiming(1, { duration: 1400 }))); onAdd(n); };
  const { w, h } = box;
  const wave = useAnimatedProps(() => {
    if (!w || level.value <= 0.001) return { d: 'M0 0' };
    const top = h - level.value * h, a = level.value > 0.995 ? 0 : 3.5 * slosh.value, p = t.value * Math.PI * 2;
    let d = `M0 ${h}L0 ${top + Math.sin(p) * a}`;
    for (let i = 1; i <= 12; i++) { const k = i / 12; d += `L${k * w} ${top + Math.sin(p + k * Math.PI * 2.2) * a}`; }
    return { d: `${d}L${w} ${h}Z` };
  });
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: isDark() ? C.card : C.sky, padding: 16, gap: 10, justifyContent: 'space-between' }}>
      {w > 0 && <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}><AnimatedPath animatedProps={wave} fill={C.skyInk} fillOpacity={isDark() ? 0.22 : 0.2} /></Svg>}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="bold" size={12} color={C.skyInk}>Water</T>
        <Icon name="drop" size={18} color={C.skyInk} />
      </View>
      <View accessible accessibilityLabel={`${litres(ml)} of ${litres(goalMl)} litres of water`}>
        <T w="extrabold" size={28} color={C.skyInk}>{litres(ml)}<T w="bold" size={14} color={C.skyInk}> L</T></T>
        <T w="bold" size={12} color={C.skyInk}>{pct >= 1 ? 'Goal reached' : `of ${litres(goalMl)} L`}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <IconButton name="minus" label="Remove a glass of water" size={36} tone="white" onPress={() => add(-glassMl)} />
        <PressScale scaleTo={0.9} accessibilityRole="button" accessibilityLabel="Add a 250 ml glass of water" onPress={() => add(glassMl)}
          style={{ flex: 1, height: 36, borderRadius: 18, backgroundColor: C.skyInk, alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" size={12} color={isDark() ? C.bg : C.sky}>+ Glass</T>
        </PressScale>
      </View>
    </View>
  );
}
