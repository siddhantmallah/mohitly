// Today's three quests. A quest that gets done while you watch pops its tick and floats its XP up.
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { stats } from '@/lib/achievements';
import { fmt, todayKey } from '@/lib/nutrition';
import { isPerfect, PERFECT_XP, questsFor, type Quest } from '@/lib/quests';
import { useStore } from '@/lib/store';
import { C, isDark, pair } from '@/theme/tokens';
import { Glyph } from './Glyphs';
import { Lu } from './Lucide';
import { Fill } from './Motion';
import { T } from './ui';

/** One colour per level, so each new level gets a new colour. */
export const GEMS = ['#7BC86C', '#43C6A0', '#5FA8F5', '#9B87F0', '#F07AA8', '#FF8A4C', '#F5C542', '#E8524A', '#36B5C9', '#7A6CF0', '#D9A93A', '#C9D2DC'];
export const gemColor = (n: number) => GEMS[(n - 1) % GEMS.length];

/** Tint and ink for each quest's icon circle. */

const TONE: Record<string, [string, string]> = {
  log3: ['#E9F8B5', '#4D6B00'], protein: ['#ECEAFF', '#5B4BE0'], breakfast: ['#FFF1D6', '#B86F00'],
  snap: ['#E2F7D9', '#2E8B47'], water: ['#E2F0FF', '#1F64C2'], steps: ['#FFEBDD', '#C9541A'],
};

export function QuestCard() {
  const { state } = useStore();
  const qs = questsFor(state, todayKey());
  const perfect = isPerfect(qs);
  const earned = qs.reduce((s, q) => s + (q.done ? q.xp : 0), 0);
  const total = qs.reduce((s, q) => s + q.xp, 0);
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="extrabold" size={18} style={{ letterSpacing: -0.4 }}>Daily quests</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: isDark() ? '#22331F' : '#E2F7D9', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 }}>
          <T w="extrabold" size={12} color={isDark() ? C.lime : C.inverse}>{earned} / {total} XP</T>
        </View>
      </View>
      <View style={{ gap: 14 }}>
        {qs.map((q) => <QuestRow key={q.id} q={q} />)}
      </View>
      {perfect && <Perfect shields={stats(state).shields} />}
    </View>
  );
}

const litres = (ml: number) => (ml / 1000).toFixed(2).replace(/\.?0+$/, '');

function QuestRow({ q }: { q: Quest }) {
  const still = useReducedMotion();
  const was = useRef(q.done);
  const pop = useSharedValue(1), rise = useSharedValue(0);
  useEffect(() => {
    if (q.done && !was.current && !still) {
      pop.set(withSequence(withTiming(1.2, { duration: 140 }), withSpring(1, { duration: 420, dampingRatio: 0.5 })));
      rise.set(withSequence(withTiming(1, { duration: 900 }), withDelay(300, withTiming(0, { duration: 0 }))));
    }
    was.current = q.done;
  }, [q.done, still, pop, rise]);
  const tick = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const xp = useAnimatedStyle(() => ({ opacity: rise.value > 0 ? 1 - rise.value * 0.9 : 0, transform: [{ translateY: -rise.value * 26 }] }));
  const [tint, ink] = TONE[q.id] ?? TONE.log3;
  const c = pair(tint, ink);
  const progress = q.unit === 'ml' ? `${litres(q.value)} of ${litres(q.goal)} L` : q.goal > 1 ? `${fmt(q.value)} of ${fmt(q.goal)}${q.unit && q.unit !== 'meals' ? ` ${q.unit}` : ''}` : q.done ? 'Done' : 'Not yet';
  return (
    <View accessible accessibilityLabel={`${q.title}. ${q.done ? 'Done' : progress}. ${q.xp} XP`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={q.glyph} size={20} color={c.fg} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <T w="bold" size={14} numberOfLines={1} style={{ flex: 1 }} color={q.done ? C.muted : C.ink}>{q.title}</T>
          <T w="semibold" size={11} color={C.muted}>{progress}</T>
        </View>
        <Fill pct={q.value / q.goal} color={c.fg} track={C.track} height={6} />
      </View>
      <View style={{ width: 44, alignItems: 'center' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -6 }, xp]}>
          <T w="extrabold" size={12} color={C.inverse}>+{q.xp} XP</T>
        </Animated.View>
        {q.done ? (
          <Animated.View style={[{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }, tick]}>
            <Lu name="Check" size={17} color={C.lime} stroke={3} />
          </Animated.View>
        ) : (
          <T w="extrabold" size={13} color={isDark() ? C.lime : C.inverse}>+{q.xp}</T>
        )}
      </View>
    </View>
  );
}

function Perfect({ shields }: { shields: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.lime, borderRadius: 18, padding: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.onLime, alignItems: 'center', justifyContent: 'center' }}>
        <Lu name="Trophy" size={22} color={C.lime} stroke={2.3} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="extrabold" size={15} color={C.onLime}>Perfect day, +{PERFECT_XP} XP</T>
        <T size={12} color={C.onLime} style={{ lineHeight: 17, opacity: 0.8 }}>
          {shields >= 2 ? 'Both streak shields are full.' : 'You earned a streak shield: it covers one missed day.'}
        </T>
      </View>
    </View>
  );
}
