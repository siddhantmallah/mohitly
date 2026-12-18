// Today's three quests, the streak with its shields, and the level gem. A quest that gets done while you
// watch pops its tick and floats its XP up; nothing moves otherwise.
import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { level, points, badges, stats } from '@/lib/achievements';
import { fmt, todayKey } from '@/lib/nutrition';
import { isPerfect, PERFECT_XP, questsFor, type Quest } from '@/lib/quests';
import { useStore } from '@/lib/store';
import { C, isDark } from '@/theme/tokens';
import { Flame, Gem, Shield, Spin, Tile, Trophy, shade } from './Depth';
import { Glyph } from './Glyphs';
import { Icon } from './Icon';
import { Fill, PressScale } from './Motion';
import { T } from './ui';

/** One colour per level, so each new level gets a new stone. */
export const GEMS = ['#7BC86C', '#43C6A0', '#5FA8F5', '#9B87F0', '#F07AA8', '#FF8A4C', '#F5C542', '#E8524A', '#36B5C9', '#7A6CF0', '#D9A93A', '#C9D2DC'];
export const gemColor = (n: number) => GEMS[(n - 1) % GEMS.length];

export function QuestCard() {
  const { state } = useStore();
  const st = stats(state);
  const pts = points(st, badges(st));
  const lv = level(pts);
  const qs = questsFor(state, todayKey());
  const perfect = isPerfect(qs);
  const left = qs.filter((q) => !q.done).length;

  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PressScale onPress={() => router.push('/achievements' as Href)} accessibilityRole="button"
          accessibilityLabel={`${st.streak} day streak, ${st.shields} streak shield${st.shields === 1 ? '' : 's'}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Spin spin={st.streak}><Flame size={42} lit={st.streak > 0} /></Spin>
          <View style={{ gap: 2 }}>
            <T w="extrabold" size={20}>{st.streak} day{st.streak === 1 ? '' : 's'}</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Shield size={14} on={st.shields > 0} /><Shield size={14} on={st.shields > 1} />
              <T w="semibold" size={11} color={C.muted}> {st.shields ? `${st.shields} shield${st.shields === 1 ? '' : 's'}` : 'streak'}</T>
            </View>
          </View>
        </PressScale>
        <PressScale onPress={() => router.push('/achievements' as Href)} accessibilityRole="button" accessibilityLabel={`Level ${lv.n}, ${lv.name}, ${fmt(pts)} XP`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <T w="extrabold" size={13}>Level {lv.n} · {lv.name}</T>
            <View style={{ width: 96 }}><Fill pct={lv.progress} color={gemColor(lv.n)} track={C.track} height={6} /></View>
            <T w="semibold" size={10} color={C.muted}>{lv.next ? `${fmt(lv.next - pts)} XP to ${lv.nextName}` : `${fmt(pts)} XP`}</T>
          </View>
          <Spin spin={lv.n} delay={200}><Gem color={gemColor(lv.n)} size={44} /></Spin>
        </PressScale>
      </View>

      <View style={{ height: 1, backgroundColor: C.line }} />

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <T w="extrabold" size={16}>Today’s quests</T>
        <T w="bold" size={11} color={C.muted}>{perfect ? 'All done' : `${left} to go · +${PERFECT_XP} XP for all 3`}</T>
      </View>
      <View style={{ gap: 12 }}>
        {qs.map((q) => <QuestRow key={q.id} q={q} />)}
      </View>

      {perfect && <Perfect shields={st.shields} />}
    </View>
  );
}

const litres = (ml: number) => (ml / 1000).toFixed(1).replace(/\.0$/, '');

const GLYPH_BG: Record<string, string> = { log3: '#D6F35B', protein: '#FFB27A', breakfast: '#FFD66B', snap: '#B9A5F5', water: '#8FC1F0', steps: '#FF8A65' };

function QuestRow({ q }: { q: Quest }) {
  const still = useReducedMotion();
  const was = useRef(q.done);
  const pop = useSharedValue(1), rise = useSharedValue(0);
  useEffect(() => {
    if (q.done && !was.current && !still) {
      pop.set(withSequence(withTiming(1.35, { duration: 140 }), withSpring(1, { damping: 7, stiffness: 220 })));
      rise.set(withSequence(withTiming(1, { duration: 900 }), withDelay(300, withTiming(0, { duration: 0 }))));
    }
    was.current = q.done;
  }, [q.done, still, pop, rise]);
  const tick = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const xp = useAnimatedStyle(() => ({ opacity: rise.value > 0 ? 1 - rise.value * 0.9 : 0, transform: [{ translateY: -rise.value * 26 }] }));
  const bg = GLYPH_BG[q.id] ?? C.lime;
  const tileBg = isDark() ? shade(bg, -0.55) : bg;
  const progress = q.unit === 'ml' ? `${litres(q.value)} of ${litres(q.goal)} L` : q.goal > 1 ? `${fmt(q.value)} of ${fmt(q.goal)}${q.unit && q.unit !== 'meals' ? ` ${q.unit}` : ''}` : q.done ? 'Done' : 'Not yet';
  return (
    <View accessible accessibilityLabel={`${q.title}. ${q.done ? 'Done' : progress}. ${q.xp} XP`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Tile color={tileBg} radius={14} depth={4} style={{ width: 44, height: 46 }}>
        <Glyph name={q.glyph} size={22} color={isDark() ? bg : '#0F1012'} />
      </Tile>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <T w="bold" size={13} numberOfLines={1} style={{ flex: 1, textDecorationLine: q.done ? 'line-through' : 'none' }} color={q.done ? C.muted : C.ink}>{q.title}</T>
          <T w="semibold" size={11} color={C.muted}>{progress}</T>
        </View>
        <Fill pct={q.value / q.goal} color={q.done ? C.good : C.ink} track={C.track} height={6} />
      </View>
      <View style={{ width: 52, alignItems: 'center' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -6 }, xp]}>
          <T w="extrabold" size={12} color={C.good}>+{q.xp} XP</T>
        </Animated.View>
        {q.done ? (
          <Animated.View style={[{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.good, alignItems: 'center', justifyContent: 'center' }, tick]}>
            <Icon name="check" size={16} color="#fff" stroke={2.8} />
          </Animated.View>
        ) : (
          <View style={{ backgroundColor: C.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
            <T w="extrabold" size={11}>+{q.xp}</T>
          </View>
        )}
      </View>
    </View>
  );
}

function Perfect({ shields }: { shields: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: isDark() ? '#2A2410' : '#FFF4CC', borderRadius: 18, padding: 12 }}>
      <Spin delay={150}><Trophy size={48} /></Spin>
      <View style={{ flex: 1 }}>
        <T w="extrabold" size={15} color={isDark() ? '#FFE3A0' : '#3D2D00'}>Perfect day, +{PERFECT_XP} XP</T>
        <T size={12} color={isDark() ? '#F2C14E' : '#7A5A00'} style={{ lineHeight: 17 }}>
          {shields >= 2 ? 'Both streak shields are full.' : 'You earned a streak shield: it covers one missed day.'}
        </T>
      </View>
    </View>
  );
}

/** Badges and level, for the row under the quests. */
export function BadgeTile() {
  const { state } = useStore();
  const st = stats(state);
  const list = badges(st);
  const got = list.filter((b) => b.earned).length;
  return (
    <PressScale onPress={() => router.push('/achievements' as Href)} accessibilityRole="button" accessibilityLabel={`Badges: ${got} of ${list.length}`}
      style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="bold" size={12} color={C.muted}>Badges</T>
        <Trophy size={26} />
      </View>
      <T w="extrabold" size={18}>{got} of {list.length}</T>
      <Fill pct={got / list.length} color={C.ink} track={C.track} height={6} />
      <T w="bold" size={11} color={C.muted}>{st.perfectDays} perfect day{st.perfectDays === 1 ? '' : 's'}</T>
    </PressScale>
  );
}
