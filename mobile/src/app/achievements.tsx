// Level, XP, badges and the colour rewards they unlock.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Medal } from '@/components/Art';
import { Gem, Spin } from '@/components/Depth';
import { gemColor } from '@/components/QuestCard';
import { CountUp } from '@/components/CountUp';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { Card, IconButton, Label, T } from '@/components/ui';
import { badges, level, points, REWARDS, stats, type Badge } from '@/lib/achievements';
import { fmt } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';
import { Glyph } from '@/components/Glyphs';

export default function Achievements() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const st = stats(state);
  const list = badges(st);
  const pts = points(st, list);
  const lv = level(pts);
  const earned = list.filter((b) => b.earned).length;
  const [picked, setPicked] = useState<Badge | null>(null);
  const groups = [...new Set(list.map((b) => b.group))];
  const cols = 3;
  const cell = (Math.min(width, 560) - 36 - 32 - (cols - 1) * 10) / cols;

  const bar = useSharedValue(0);
  useEffect(() => { bar.set(withDelay(300, withTiming(lv.progress * 100, { duration: 900 }))); }, [bar, lv.progress]);
  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value}%` }));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 32, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Rewards</Label><T w="extrabold" size={26}>Achievements</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ padding: 18, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Spin spin={lv.n}><Gem color={gemColor(lv.n)} size={84} /></Spin>
              <View style={{ flex: 1, gap: 2 }}>
                <T w="bold" size={12} color="#A9AEB6">Level {lv.n}</T>
                <T w="extrabold" size={26} color="#fff">{lv.name}</T>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                  <CountUp w="extrabold" size={18} color={C.lime} value={pts} format={fmt} />
                  <T w="bold" size={12} color="#A9AEB6">XP</T>
                </View>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}>
                <Animated.View style={[{ height: 10, borderRadius: 5, backgroundColor: C.lime }, barStyle]} />
              </View>
              <T w="semibold" size={11} color="#A9AEB6">
                {lv.next ? `${fmt(lv.next - pts)} XP to ${lv.nextName}` : 'Top level reached!'}
              </T>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {([['flame', `${st.streak}`, 'day streak'], ['bars', `${earned}/${list.length}`, 'badges'], ['calendar', `${st.daysLogged}`, 'days logged']] as const).map(([g, v, l]) => (
                <View key={l} style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Glyph name={g} size={18} color={C.lime} />
                    <T w="extrabold" size={18} color="#fff">{v}</T>
                  </View>
                  <T w="semibold" size={11} color="#A9AEB6">{l}</T>
                </View>
              ))}
            </View>
          </Card>
        </Appear>

        <Appear index={1}>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="gift" size={18} />
              <T w="extrabold" size={15} style={{ flex: 1 }}>Rewards: card colours</T>
            </View>
            <T size={12} color={C.muted}>Each level unlocks a new colour for the carbs, protein and fat card on Today.</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {REWARDS.map((r) => {
                const unlocked = lv.n >= r.level;
                const on = state.accent === r.id;
                return (
                  <PressScale key={r.id} disabled={!unlocked} onPress={() => { tick(); dispatch({ type: 'accent', id: r.id }); }}
                    accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !unlocked }} accessibilityLabel={`${r.name}${unlocked ? '' : `, unlocks at level ${r.level}`}`}
                    style={{ alignItems: 'center', gap: 4, width: 64 }}>
                    <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: on ? 3 : 0, borderColor: C.ink, padding: 3 }}>
                      <View style={{ flex: 1, borderRadius: 24, backgroundColor: unlocked ? r.color : C.track, alignItems: 'center', justifyContent: 'center' }}>
                        {!unlocked ? <T w="extrabold" size={11} color={C.muted}>L{r.level}</T> : on ? <Icon name="check" size={18} stroke={2.6} /> : null}
                      </View>
                    </View>
                    <T w="bold" size={10} color={unlocked ? C.ink : C.muted}>{r.name}</T>
                  </PressScale>
                );
              })}
            </View>
          </Card>
        </Appear>

        {groups.map((g, gi) => (
          <Appear key={g} index={2 + gi}>
            <Card style={{ gap: 12 }}>
              <T w="extrabold" size={15}>{g}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {list.filter((b) => b.group === g).map((b) => (
                  <PressScale key={b.id} onPress={() => setPicked(picked?.id === b.id ? null : b)} accessibilityRole="button"
                    accessibilityLabel={`${b.title}. ${b.how}. ${b.earned ? 'Earned' : `${Math.round(b.progress * 100)} percent`}`}
                    style={{ width: cell, alignItems: 'center', gap: 4, paddingVertical: 6, borderRadius: 16, backgroundColor: picked?.id === b.id ? C.bg : 'transparent' }}>
                    <Medal glyph={b.glyph} tier={b.tier} size={64} locked={!b.earned} progress={b.progress} />
                    <T w="extrabold" size={11} style={{ textAlign: 'center' }} numberOfLines={2}>{b.title}</T>
                    <T w="semibold" size={10} color={b.earned ? C.good : C.muted}>{b.earned ? `+${b.points} XP` : `${fmtv(b.value)}/${b.goal}`}</T>
                  </PressScale>
                ))}
              </View>
              {picked && picked.group === g && (
                <View style={{ backgroundColor: picked.earned ? '#E3F5EA' : C.bg, borderRadius: 14, padding: 12, gap: 2 }}>
                  <T w="extrabold" size={13}>{picked.title}</T>
                  <T size={12} color={C.muted}>{picked.how}. {picked.earned ? `Earned, worth ${picked.points} XP.` : `${fmtv(picked.value)} of ${picked.goal} so far. Worth ${picked.points} points.`}</T>
                </View>
              )}
            </Card>
          </Appear>
        ))}

        <Card tone="lime" style={{ gap: 6 }}>
          <T w="extrabold" size={14}>How XP works</T>
          <T size={12} style={{ lineHeight: 18 }}>
            Each day has three quests on Today, worth 10 to 15 XP each, and all three earn 30 more: a perfect day. A perfect day also gives a streak shield, which covers one missed day; you can hold two. Badges give their XP once, and you also earn 2 for every meal logged and 10 for each day on your calorie target.
          </T>
        </Card>
      </ScrollView>
    </View>
  );
}

const fmtv = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
