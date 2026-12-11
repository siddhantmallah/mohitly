import { router, type Href } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { Sparkline, WeekBars } from '@/components/Charts';
import { CountUp } from '@/components/CountUp';
import { Icon } from '@/components/Icon';
import { Glyph } from '@/components/Glyphs';
import { Appear, PressScale, tap } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Card, IconButton, Label, screenPad, T } from '@/components/ui';
import { accentColor, badges, level, points, stats } from '@/lib/achievements';
import { bmi, bmiBand } from '@/lib/body';
import { useNow } from '@/lib/healthLabels';
import { analyze, clockOf, hm as sleepHm, scoreColor } from '@/lib/sleep';
import { computeTargets, fmt, sumMeals, todayKey } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { useHealthSync } from '@/lib/useHealthSync';
import { C } from '@/theme/tokens';

const litres = (ml: number) => (ml / 1000).toFixed(2).replace(/\.?0+$/, '');
const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const STEP_GOAL = 8000;
const GLASS_ML = 250;

export default function Today() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const now = useNow();
  const accent = accentColor(state.accent);
  const st = stats(state);
  const list = badges(st);
  const pts = points(st, list);
  const lv = level(pts);
  const backupDue = state.meals.length >= 3 && (!state.backup.lastAt || now - Date.parse(state.backup.lastAt) > 7 * 86400000);
  const { today: health, connected, sync, syncing } = useHealthSync({ auto: true });
  const p = state.profile;
  const t = computeTargets(p);
  const key = todayKey();
  const eaten = sumMeals(state.meals.filter((m) => m.date === key));
  const water = state.waterMl[key] ?? 0;
  const burned = health?.activeKcal ?? 0;
  const budget = t.kcal + burned;
  const left = budget - eaten.kcal;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { key: k, label: DAY[d.getDay()], value: sumMeals(state.meals.filter((m) => m.date === k)).kcal, today: i === 6 };
  });
  const logged = week.filter((w) => w.value > 0);
  const avg = logged.length ? logged.reduce((s, w) => s + w.value, 0) / logged.length : 0;

  const weights = state.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at)).map((v) => v.value);
  const weightNow = weights.at(-1) ?? p.weightKg;
  const b = bmi(weightNow, p.heightCm);
  const band = bmiBand(b);

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const initial = (p.name || 'You').charAt(0).toUpperCase();
  const addWater = (ml: number) => { tap(); dispatch({ type: 'water', date: key, deltaMl: ml }); };
  const glasses = Math.round(p.waterGoalMl / GLASS_ML);

  // The greeting drifts up and fades as the page scrolls, so the hero card takes over.
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.set(e.contentOffset.y); });
  const header = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, 90], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(y.value, [-120, 0, 120], [30, 0, 40], 'clamp') }, { scale: interpolate(y.value, [0, 120], [1, 0.94], 'clamp') }],
  }));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <Backdrop variant="today" width={width} />
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} style={{ flex: 1 }} contentContainerStyle={[screenPad, { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }]}>
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, header]}>
        <PressScale accessibilityRole="button" accessibilityLabel="Profile and goals" onPress={() => router.push('/profile')}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" size={17} color={C.lime}>{initial}</T>
        </PressScale>
        <View style={{ flex: 1 }}>
          <T w="semibold" size={12} color={C.muted}>{hello}{p.name ? ',' : ''}</T>
          <T w="extrabold" size={18} numberOfLines={1}>{p.name || 'Welcome'}</T>
        </View>
        {connected && <IconButton name="refresh" label={syncing ? 'Syncing wearables' : 'Sync wearables'} onPress={sync} />}
        <View style={{ backgroundColor: C.card, borderRadius: 22, paddingHorizontal: 14, height: 44, justifyContent: 'center' }}>
          <T w="bold" size={12}>{dateLabel}</T>
        </View>
      </Animated.View>

      {!p.isSet && (
        <Appear index={0}>
          <PressScale onPress={() => router.push('/profile')} accessibilityRole="button"
            style={{ backgroundColor: C.lime, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="target" size={20} color={C.lime} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" size={14}>Set up your body & goal</T>
              <T size={12}>Age, height and weight on quick sliders. Get your BMI and a calorie plan.</T>
            </View>
            <Icon name="chevron" size={18} />
          </PressScale>
        </Appear>
      )}

      <Appear index={1}>
        <Card tone="ink" style={{ padding: 18, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Ring size={148} stroke={14} progress={budget ? eaten.kcal / budget : 0} color={left >= 0 ? accent : C.orange} track="#2A2D33">
              <CountUp w="extrabold" size={32} color="#fff" value={Math.abs(left)} format={fmt} />
              <T w="bold" size={11} color="#A9AEB6">{left >= 0 ? 'kcal left' : 'kcal over'}</T>
            </Ring>
            <View style={{ flex: 1, gap: 12 }}>
              <HeroStat dot={accent} label="Eaten" value={eaten.kcal} />
              <HeroStat dot={C.orange} label="Burned" value={burned || null} />
              <HeroStat dot="#fff" label="Goal" value={t.kcal} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <MacroRing label="Protein" v={eaten.proteinG} max={t.proteinG} color={C.lime} delay={150} />
            <MacroRing label="Carbs" v={eaten.carbsG} max={t.carbsG} color="#8FC1F0" delay={250} />
            <MacroRing label="Fat" v={eaten.fatG} max={t.fatG} color={C.orange} delay={350} />
            <MacroRing label="Fibre" v={eaten.fiberG} max={t.fiberG} color="#B9A5F5" delay={450} />
          </View>
        </Card>
      </Appear>

      <Appear index={2} style={{ flexDirection: 'row', gap: 12 }}>
        <PressScale onPress={() => router.push('/achievements' as Href)} accessibilityRole="button" accessibilityLabel={`Achievements. Level ${lv.n}, ${lv.name}, ${pts} points`}
          style={{ flex: 1, backgroundColor: '#FFE7A8', borderRadius: 20, padding: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label color="#7A5A00">Level {lv.n}</Label>
            <Icon name="trophy" size={18} color="#7A5A00" />
          </View>
          <T w="extrabold" size={18} color="#3D2D00">{lv.name}</T>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(122,90,0,0.18)', overflow: 'hidden' }}>
            <View style={{ width: `${lv.progress * 100}%`, height: 6, backgroundColor: '#7A5A00' }} />
          </View>
          <T w="bold" size={11} color="#7A5A00">{fmt(pts)} pts · 🔥 {st.streak} day{st.streak === 1 ? '' : 's'}</T>
        </PressScale>
        <PressScale onPress={() => router.push('/reports' as Href)} accessibilityRole="button" accessibilityLabel="Reports: week, month and year"
          style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label>Reports</Label>
            <Glyph name="bars" size={22} />
          </View>
          <T w="extrabold" size={18}>{list.filter((b) => b.earned).length} badges</T>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {['W', 'M', 'Y'].map((x) => (
              <View key={x} style={{ flex: 1, height: 22, borderRadius: 8, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={10}>{x}</T>
              </View>
            ))}
          </View>
          <T w="bold" size={11} color={C.muted}>Week · Month · Year</T>
        </PressScale>
      </Appear>

      <Appear index={2}>
        <SleepCard />
      </Appear>

      {backupDue && (
        <Appear index={2}>
          <PressScale onPress={() => router.push('/backup' as Href)} accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.sky, borderRadius: 20, padding: 14 }}>
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.skyInk, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="shield" size={20} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" size={14} color={C.skyInk}>{state.backup.lastAt ? 'Your backup is over a week old' : 'Back up your diary'}</T>
              <T size={11} color={C.skyInk}>Your data lives only on this phone. Keep a copy that survives uninstalling.</T>
            </View>
            <Icon name="chevron" size={16} color={C.skyInk} />
          </PressScale>
        </Appear>
      )}

      <Appear index={3}>
        <PressScale scaleTo={0.98} onPress={() => router.push('/reports' as Href)} style={{ backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View>
              <Label>This week</Label>
              <T w="extrabold" size={20}>{avg ? `${fmt(avg)} kcal` : 'No meals yet'}<T w="semibold" size={12} color={C.muted}>{avg ? '  daily average' : ''}</T></T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 14, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#AEB3BA' }} />
              <T w="semibold" size={11} color={C.muted}>goal</T>
            </View>
          </View>
          <WeekBars days={week} goal={t.kcal} />
        </PressScale>
      </Appear>

      <Appear index={4} style={{ flexDirection: 'row', gap: 12 }}>
        <Card tone="sky" style={{ flex: 1, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label color={C.skyInk}>Water</Label>
            <Icon name="drop" size={18} color={C.skyInk} />
          </View>
          <T w="extrabold" size={22} color={C.skyInk}>{litres(water)}<T w="bold" size={12} color={C.skyInk}> / {(p.waterGoalMl / 1000).toFixed(1)} L</T></T>
          <View style={{ flexDirection: 'row', gap: 3 }} accessible accessibilityLabel={`${Math.floor(water / GLASS_ML)} of ${glasses} glasses`}>
            {Array.from({ length: glasses }, (_, i) => (
              <View key={i} style={{ flex: 1, maxWidth: 14, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: C.skyInk, backgroundColor: i < Math.floor(water / GLASS_ML) ? C.skyInk : 'transparent' }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton name="minus" label="Remove a glass of water" size={36} tone="white" onPress={() => addWater(-GLASS_ML)} />
            <PressScale accessibilityRole="button" accessibilityLabel="Add a 250 ml glass of water" onPress={() => addWater(GLASS_ML)}
              style={{ flex: 1, height: 36, borderRadius: 18, backgroundColor: C.skyInk, alignItems: 'center', justifyContent: 'center' }}>
              <T w="extrabold" size={12} color="#fff">+ Glass</T>
            </PressScale>
          </View>
        </Card>

        <Card style={{ flex: 1, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label>Steps</Label>
            <Icon name="flame" size={18} color={C.orange} />
          </View>
          {health?.steps != null ? (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Ring size={92} stroke={10} progress={health.steps / STEP_GOAL} color={C.orange} track={C.track}>
                <T w="extrabold" size={16}>{fmt(health.steps)}</T>
                <T size={9} color={C.muted}>of {fmt(STEP_GOAL)}</T>
              </Ring>
              <T w="semibold" size={11} color={C.muted}>{health.activeKcal ? `${fmt(health.activeKcal)} kcal burned` : 'today'}</T>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => router.push('/devices')} style={{ flex: 1, justifyContent: 'space-between', gap: 8 }}>
              <T size={12} color={C.muted}>Link Huawei, Amazfit, Fitbit or any band to see steps and calories burned.</T>
              <View style={{ height: 36, borderRadius: 18, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={12} color={C.lime}>Connect a band</T>
              </View>
            </Pressable>
          )}
        </Card>
      </Appear>

      <Appear index={5}>
        <PressScale scaleTo={0.98} accessibilityRole="button" accessibilityLabel="Body and weight goal" onPress={() => router.push('/profile')}
          style={{ backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label>Body</Label>
            <T w="extrabold" size={12}>Update ›</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T w="extrabold" size={28}>{weightNow}<T w="bold" size={13}> kg</T></T>
                {p.targetWeightKg && p.targetWeightKg !== weightNow ? <T w="semibold" size={12} color={C.muted}>→ {p.targetWeightKg} kg</T> : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: band.color, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <T w="extrabold" size={11} color="#fff">BMI {b.toFixed(1)}</T>
                </View>
                <T w="bold" size={12} color={C.muted}>{band.label}</T>
              </View>
            </View>
            {weights.length >= 2 ? (
              <Sparkline values={weights.slice(-12)} width={130} height={56} color={C.ink} />
            ) : (
              <T size={11} color={C.muted} style={{ width: 130, textAlign: 'right' }}>Update your weight now and then to see the trend here.</T>
            )}
          </View>
        </PressScale>
      </Appear>

      <Appear index={6}>
        <Card tone="lime" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="spark" size={18} color={C.lime} />
          </View>
          <T size={12} style={{ flex: 1, lineHeight: 18 }}>
            <T w="extrabold" size={12}>Coach · </T>{coachTip(eaten, t, water, p.waterGoalMl)}
          </T>
        </Card>
      </Appear>
    </Animated.ScrollView>
    </View>
  );
}

function HeroStat({ dot, label, value }: { dot: string; label: string; value: number | null }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
      <T w="semibold" size={12} color="#A9AEB6" style={{ flex: 1 }}>{label}</T>
      {value === null ? <T w="extrabold" size={16} color="#fff">—</T> : <CountUp w="extrabold" size={16} color="#fff" value={value} format={fmt} />}
    </View>
  );
}

function MacroRing({ label, v, max, color, delay }: { label: string; v: number; max: number; color: string; delay: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${label} ${Math.round(v)} of ${max} grams`}>
      <Ring size={62} stroke={7} progress={max ? v / max : 0} color={color} track="#2A2D33" delay={delay}>
        <T w="extrabold" size={13} color="#fff">{Math.round(v)}</T>
      </Ring>
      <View style={{ alignItems: 'center' }}>
        <T w="bold" size={11} color="#fff">{label}</T>
        <T size={10} color="#A9AEB6">of {max} g</T>
      </View>
    </View>
  );
}

/** Simple rule-based nudge from today's numbers. */
function coachTip(e: { kcal: number; proteinG: number; fiberG: number }, t: { kcal: number; proteinG: number; fiberG: number }, water: number, waterGoal: number) {
  const hour = new Date().getHours();
  if (e.kcal === 0) return hour < 11 ? 'Start with a protein-rich breakfast: eggs, paneer, curd or sprouts. Snap it to log it.' : 'Nothing logged yet today. Tap the camera to snap your next meal.';
  if (e.kcal > t.kcal) return 'You are over today’s calories. A walk after dinner and a lighter, vegetable-heavy plate will help.';
  const pGap = t.proteinG - e.proteinG;
  if (pGap > 25 && hour >= 15) return `${Math.round(pGap)} g protein short. Add dal, paneer, chicken, eggs or curd to dinner.`;
  if (water < waterGoal * 0.5 && hour >= 14) return 'You are under half your water goal. Keep a bottle nearby this afternoon.';
  if (e.fiberG < t.fiberG * 0.4 && hour >= 15) return 'Fibre is low today. Add a salad, fruit or a bowl of sabzi.';
  return 'Nicely on track. Keep logging each meal to keep the numbers accurate.';
}

/** Last night at a glance; opens the Sleep screen. */
function SleepCard() {
  const { state } = useStore();
  const nights = Object.values(state.sleep).sort((a, b) => a.date.localeCompare(b.date));
  const n = nights.at(-1);
  const a = n ? analyze(n, nights) : null;
  return (
    <PressScale onPress={() => router.push('/sleep' as Href)} accessibilityRole="button" accessibilityLabel={a ? `Sleep: ${sleepHm(a.asleep)}, score ${a.score}` : 'Sleep'}
      style={{ backgroundColor: '#141A33', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {a ? (
        <Ring size={58} stroke={6} progress={a.score / 100} color={scoreColor(a.score)} track="#232B4D">
          <T w="extrabold" size={16} color="#fff">{a.score}</T>
        </Ring>
      ) : (
        <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#232B4D', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontSize: 26, lineHeight: 32 }}>🌙</T>
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Label color="#AEB6D9">{n && n.date === todayKey() ? 'Last night' : 'Sleep'}</Label>
        <T w="extrabold" size={18} color="#fff">{a ? `${sleepHm(a.asleep)} · ${a.label}` : 'Track your sleep'}</T>
        <T w="semibold" size={11} color="#AEB6D9" numberOfLines={1}>
          {n ? `${clockOf(n.start)} → ${clockOf(n.end)} · ${n.source === 'band' ? 'from your band' : n.source === 'phone' ? 'estimated from phone' : 'logged by you'}` : 'From your band or your phone, with a quality score'}
        </T>
      </View>
      <Icon name="chevron" size={16} color="#AEB6D9" />
    </PressScale>
  );
}
