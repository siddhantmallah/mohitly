// Calories per day (or per month in a year) on the green ground of Trends.
//
//  - Bars rise one after another from the bottom. Each bar is drawn at full chart height inside a
//    clipping column and slid up (translateY), so nothing is laid out again while it moves and the
//    rounded top keeps its shape the whole way (scaling would squash the corners).
//  - Today is lime; the part of any day above the goal is orange; days to come are faint stubs.
//  - The goal is a dashed SVG line (Android draws a one-sided dashed border as a solid line).
//  - A small label sits on the selected bar (today to start with) and its number counts up. Tap
//    another bar and the label glides over to it while the number rolls to the new value.
// After the bars have risen, nothing runs.
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { C } from '@/theme/tokens';
import { CountUp } from './CountUp';
import { tick } from './Motion';
import { T } from './ui';

export type BarBucket = { key: string; label: string; value: number; highlight?: boolean; future?: boolean };

const OVER = '#FFB347';
const ON_GREEN_SOFT = 'rgba(255,255,255,0.82)';
/** motion.md: "settle" for data, "move" spring for the label gliding between bars. */
const SETTLE = Easing.bezier(0.22, 1, 0.36, 1);
const MOVE = { duration: 380, dampingRatio: 0.85 } as const;
const GROW_MS = 650, START_MS = 120;
const LABEL_W = 64, LABEL_H = 24;

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

export function Bars({ buckets, goal, height = 170 }: { buckets: BarBucket[]; goal: number; height?: number }) {
  const still = useReducedMotion();
  const [w, setW] = useState(0);
  const n = buckets.length;
  const thin = n > 12;
  const gap = thin ? 3 : 8;
  const top = Math.max(goal * 1.18, ...buckets.map((b) => b.value), 1);
  const goalY = height - (goal / top) * height;
  // Bars start one after another, but the whole wave never takes more than ~0.4 s to set off.
  const stagger = Math.min(60, 420 / Math.max(1, n));
  const barH = (b: BarBucket) => (b.value > 0 ? Math.max(6, (b.value / top) * height) : 6);

  // The selected bar: today if it is in view, otherwise the last day that has happened.
  const today = buckets.findIndex((b) => b.highlight);
  const fallback = today >= 0 ? today : Math.max(0, buckets.map((b) => !b.future).lastIndexOf(true));
  const [picked, setPicked] = useState<number | null>(null);
  const sel = picked != null && picked < n ? picked : fallback;
  const selB = buckets[sel];
  const showLabel = !!selB && selB.value > 0 && !selB.future;

  // Where the label sits: centred over the selected bar, just above its top.
  const slot = n ? (w - gap * (n - 1)) / n : 0;
  const lx = Math.min(Math.max(0, sel * (slot + gap) + slot / 2 - LABEL_W / 2), Math.max(0, w - LABEL_W));
  const ly = selB ? Math.max(0, height - barH(selB) - LABEL_H - 6) : 0;
  const x = useSharedValue(lx), y = useSharedValue(ly), seen = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!w) return;
    if (!placed.current || still) {
      // First placement: put it there, then fade it in as the selected bar finishes rising.
      placed.current = true;
      x.set(lx); y.set(ly);
      const last = START_MS + sel * stagger + GROW_MS * 0.7;
      seen.set(still ? 1 : withDelay(last, withTiming(1, { duration: 260, easing: SETTLE })));
      return;
    }
    x.set(withSpring(lx, MOVE));
    y.set(withSpring(ly, MOVE));
  }, [w, lx, ly, sel, stagger, still, x, y, seen]);
  const labelStyle = useAnimatedStyle(() => ({
    opacity: seen.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() + (1 - seen.get()) * 6 }],
  }));

  return (
    <View style={{ marginTop: 18 }}>
      <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={4} style={{ position: 'absolute', left: 0, top: goalY - 2 }} pointerEvents="none">
            <Line x1={1} x2={w - 1} y1={2} y2={2} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} strokeDasharray={[5, 6]} strokeLinecap="round" />
          </Svg>
        )}
        <T w="bold" size={11} color={ON_GREEN_SOFT} style={{ position: 'absolute', right: 0, top: goalY - 20 }}>Goal {fmt(goal)}</T>
        <View style={{ flex: 1, flexDirection: 'row', gap }}>
          {buckets.map((b, i) => (
            <Bar key={b.key} b={b} h={barH(b)} over={b.value > goal ? ((b.value - goal) / top) * height : 0} chartH={height}
              delay={START_MS + i * stagger} radius={thin ? 4 : Math.min(10, slot / 2 || 10)} selected={i === sel} goal={goal}
              onPress={() => { if (i !== sel) { tick(); setPicked(i); } }} />
          ))}
        </View>
        {showLabel && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: LABEL_W, height: LABEL_H, borderRadius: LABEL_H / 2,
            backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, labelStyle]}>
            <CountUp w="extrabold" size={12} color={C.ground} value={selB.value} format={fmt} delay={START_MS + sel * stagger} />
          </Animated.View>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap, marginTop: 8 }}>
        {buckets.map((b, i) => (
          <T key={b.key} w={b.highlight || i === sel ? 'extrabold' : 'bold'} size={11} color={b.highlight || i === sel ? '#FFFFFF' : ON_GREEN_SOFT}
            style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{b.label}</T>
        ))}
      </View>
    </View>
  );
}

function Bar({ b, h, over, chartH, delay, radius, selected, goal, onPress }: {
  b: BarBucket; h: number; over: number; chartH: number; delay: number; radius: number; selected: boolean; goal: number; onPress: () => void;
}) {
  const still = useReducedMotion();
  // How much of the bar shows, in points. The bar itself is always chartH tall and slides up.
  const shown = useSharedValue(still ? h : 0);
  const first = useRef(true);
  useEffect(() => {
    if (still) { shown.set(h); return; }
    const grow = withTiming(h, { duration: first.current ? GROW_MS : 480, easing: SETTLE });
    shown.set(first.current ? withDelay(delay, grow) : grow);
    first.current = false;
  }, [h, delay, still, shown]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: chartH - shown.get() }] }));

  const base = b.highlight ? C.lime : b.future || !b.value ? 'rgba(255,255,255,0.12)' : selected ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)';
  return (
    <Pressable onPress={b.future ? undefined : onPress} style={{ flex: 1, height: chartH, overflow: 'hidden' }}
      accessibilityRole="button" accessibilityState={{ selected, disabled: !!b.future }}
      accessibilityLabel={b.future ? `${b.label}, still to come` : `${b.label}, ${fmt(b.value)} kilocalories${b.value > goal ? ', over goal' : ''}`}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: chartH, backgroundColor: base,
        borderTopLeftRadius: radius, borderTopRightRadius: radius }, slide]}>
        {over > 0 && <View style={{ height: over, backgroundColor: OVER, borderTopLeftRadius: radius, borderTopRightRadius: radius }} />}
      </Animated.View>
    </Pressable>
  );
}
