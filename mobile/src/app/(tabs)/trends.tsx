import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bars } from '@/components/Bars';
import { CurveChart } from '@/components/CurveChart';
import { GreenButton, Ground, ON_GREEN_SOFT } from '@/components/GreenHero';
import { Lu, type LuName } from '@/components/Lucide';
import { Appear, PressScale, tick } from '@/components/Motion';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { T } from '@/components/ui';
import { useNow } from '@/lib/healthLabels';
import { useNavScroll } from '@/lib/navScroll';
import { computeTargets, fmt, sumMeals, todayKey } from '@/lib/nutrition';
import { summarize, type Period } from '@/lib/reports';
import { useStore } from '@/lib/store';
import { C, isDark } from '@/theme/tokens';

const PERIODS: { id: Period; label: string }[] = [{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'year', label: 'Year' }];
const CHART_H = 170;

export default function Trends() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const onScroll = useNavScroll();
  const clock = useNow();
  const [period, setPeriod] = useState<Period>('week');
  const now = summarize(state, period, 0);
  const before = summarize(state, period, 1);
  const goal = now.target.kcal;
  // Compared only once this period has a couple of days in it, so a half-logged morning doesn't read as a big drop.
  const change = before.avgKcal > 0 && now.daysLogged >= 2 ? (now.avgKcal - before.avgKcal) / before.avgKcal : null;

  // Protein over the last seven days, one dot a day.
  const proteinGoal = computeTargets(state.profile).proteinG;
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { key: k, hit: sumMeals(state.meals.filter((m) => m.date === k)).proteinG >= proteinGoal, today: i === 6 };
  });
  const proteinDays = last7.filter((d) => d.hit).length;

  const weights = state.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at));
  // Only a real weigh-in or a weight the person gave counts; the starting default does not.
  const weightNow = weights.at(-1)?.value ?? (state.profile.isSet ? state.profile.weightKg : null);
  const monthAgo = clock - 30 * 86400000;
  const base = weights.find((w) => Date.parse(w.at) >= monthAgo);
  const weightChange = base && weightNow != null && weights.length >= 2 ? weightNow - base.value : null;

  const week = summarize(state, 'week', 0);
  // This week's latest resting heart rate; an older reading would be mislabelled.
  const weekAgo = todayKey(new Date(clock - 6 * 86400000));
  const rhr = Object.keys(state.health).filter((k) => k >= weekAgo).sort().reverse().map((k) => state.health[k].restingHr).find((x) => !!x);
  const hasWatch = Object.values(state.devices).some((d) => d?.connected) || week.steps.avg > 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 24 }}>
          <Ground cy="20%" />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T w="extrabold" size={29} color="#FFFFFF" style={{ letterSpacing: -1 }}>Trends</T>
            <GreenButton label="Full report" onPress={() => router.push('/reports' as Href)}>
              <Lu name="ClipboardList" size={18} color="#FFFFFF" stroke={2.3} />
              <T w="bold" size={13} color="#FFFFFF">Report</T>
            </GreenButton>
          </View>

          <View style={{ flexDirection: 'row', padding: 4, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 16 }}>
            {PERIODS.map((p) => {
              const on = p.id === period;
              return (
                <PressScale key={p.id} haptic={false} scaleTo={0.95} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); setPeriod(p.id); }}
                  style={{ flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#FFFFFF' : 'transparent' }}>
                  <T w="bold" size={14} color={on ? C.ground : ON_GREEN_SOFT}>{p.label}</T>
                </PressScale>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 20 }}>
            <View>
              <T w="semibold" size={14} color={ON_GREEN_SOFT}>Average a day</T>
              {now.daysLogged ? (
                <T w="extrabold" size={44} color="#FFFFFF" style={{ letterSpacing: -2 }}>
                  {fmt(now.avgKcal)}<T w="bold" size={16} color={ON_GREEN_SOFT}> kcal</T>
                </T>
              ) : (
                <T w="bold" size={20} color="#FFFFFF" style={{ marginTop: 6 }}>No meals logged yet</T>
              )}
            </View>
            {change != null && Math.abs(change) >= 0.01 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: C.lime, marginBottom: 8 }}>
                <Lu name={change < 0 ? 'TrendingDown' : 'TrendingUp'} size={16} color={C.onLime} stroke={2.6} />
                <T w="extrabold" size={13} color={C.onLime}>{Math.round(Math.abs(change) * 100)}% vs last {period}</T>
              </View>
            )}
          </View>

          <View>
            <Bars buckets={now.buckets} goal={goal} key={period} />
            {!now.daysLogged && (
              <T w="semibold" size={13} color={ON_GREEN_SOFT} style={{ position: 'absolute', left: 0, right: 0, top: 18 + CHART_H * 0.55, textAlign: 'center' }}>
                Log a meal and your days fill in here
              </T>
            )}
          </View>
        </View>

        <View style={{ flexGrow: 1, backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 16, paddingBottom: TAB_BAR_SPACE + insets.bottom, gap: 12 }}>
          <Appear index={0} style={{ flexDirection: 'row', gap: 10 }}>
            <PressScale scaleTo={0.97} onPress={() => router.push('/body' as Href)} accessibilityRole="button" accessibilityLabel={weightNow != null ? `Weight ${weightNow} kilograms` : 'Add your weight'}
              style={{ flex: 1, height: 132, borderRadius: 24, padding: 16, backgroundColor: C.lime }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Lu name="Scale" size={16} color={C.onLime} stroke={2.4} />
                <T w="bold" size={14} color={C.onLime}>Weight</T>
              </View>
              {weightNow != null ? (
                <T w="extrabold" size={27} color={C.onLime} style={{ letterSpacing: -1, marginTop: 4 }}>{weightNow}<T w="bold" size={14} color={C.onLime}> kg</T></T>
              ) : (
                <T w="extrabold" size={19} color={C.onLime} style={{ marginTop: 6 }} numberOfLines={1}>Not added yet</T>
              )}
              <View style={{ position: 'absolute', left: 16, right: 16, bottom: 12 }}>
                {weights.length >= 2 ? <CurveChart values={weights.slice(-12).map((w) => w.value)} xs={weights.slice(-12).map((w) => Date.parse(w.at))} width={130} height={34} color={C.onLime} strokeWidth={2.2} /> : (
                  <T w="semibold" size={11} color={C.onLime} style={{ opacity: 0.75 }}>Weigh in now and then to see the line</T>
                )}
              </View>
              {weightChange != null && Math.abs(weightChange) >= 0.1 && (
                <T w="bold" size={11} color={C.onLime} style={{ position: 'absolute', right: 14, top: 16, opacity: 0.75 }}>{weightChange > 0 ? '+' : '−'}{Math.abs(weightChange).toFixed(1)} kg</T>
              )}
            </PressScale>
            <View accessible accessibilityLabel={`Protein goal reached on ${proteinDays} of the last 7 days`}
              style={{ flex: 1, height: 132, borderRadius: 24, padding: 16, backgroundColor: C.inverse }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Lu name="Target" size={16} color="#FFFFFF" stroke={2.4} />
                <T w="bold" size={14} color="#FFFFFF">Protein goal</T>
              </View>
              <T w="extrabold" size={27} color="#FFFFFF" style={{ letterSpacing: -1, marginTop: 4 }}>{proteinDays}<T w="bold" size={14} color={ON_GREEN_SOFT}> of 7 days</T></T>
              <View style={{ position: 'absolute', left: 16, right: 16, bottom: 18, flexDirection: 'row', justifyContent: 'space-between' }}>
                {last7.map((d) => (
                  <View key={d.key} style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: d.hit ? C.lime : 'rgba(255,255,255,0.22)', borderWidth: d.today && !d.hit ? 2 : 0, borderColor: C.lime }} />
                ))}
              </View>
            </View>
          </Appear>

          <Appear index={1}>
            <PressScale scaleTo={0.98} onPress={() => router.navigate(hasWatch ? ('/sleep' as Href) : '/devices')} accessibilityRole="button"
              style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T w="extrabold" size={15}>From your watch</T>
                <T w="bold" size={12} color={C.muted}>{hasWatch ? 'This week' : 'Not connected'}</T>
              </View>
              {hasWatch ? (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <WatchStat icon="Footprints" tint="#E2F7D9" ink="#2E8B47" value={week.steps.avg ? fmt(week.steps.avg) : '—'} label="steps a day" />
                  <WatchStat icon="Moon" tint="#ECEAFF" ink="#5B4BE0" value={week.sleepAvg ? `${Math.floor(week.sleepAvg / 60)} h ${String(Math.round(week.sleepAvg % 60)).padStart(2, '0')}` : '—'} label="sleep" />
                  <WatchStat icon="HeartPulse" tint="#FFE6E6" ink="#D93A40" value={rhr ? String(rhr) : '—'} label="resting bpm" />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
                    <Lu name="Watch" size={20} color={C.lime} />
                  </View>
                  <T size={13} color={C.muted} style={{ flex: 1, lineHeight: 19 }}>Connect your watch to see steps, sleep and heart rate here.</T>
                  <Lu name="ChevronRight" size={18} color={C.navIdle} />
                </View>
              )}
            </PressScale>
          </Appear>

          <Appear index={2} style={{ flexDirection: 'row', gap: 10 }}>
            <LinkTile icon="Moon" title="Sleep" onPress={() => router.push('/sleep' as Href)} />
            <LinkTile icon="TrendingUp" title="Future you" onPress={() => router.push('/future' as Href)} />
            <LinkTile icon="Brain" title="Patterns" onPress={() => router.push('/insights' as Href)} />
          </Appear>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function WatchStat({ icon, tint, ink, value, label }: { icon: LuName; tint: string; ink: string; value: string; label: string }) {
  const dark = isDark();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: dark ? `${ink}40` : tint, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
        <Lu name={icon} size={18} color={dark ? tint : ink} stroke={2.3} />
      </View>
      <T w="extrabold" size={17}>{value}</T>
      <T w="semibold" size={11} color={C.muted}>{label}</T>
    </View>
  );
}

function LinkTile({ icon, title, onPress }: { icon: LuName; title: string; onPress: () => void }) {
  return (
    <PressScale scaleTo={0.95} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, paddingVertical: 14, alignItems: 'center', gap: 8 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isDark() ? C.track : '#E2F7D9', alignItems: 'center', justifyContent: 'center' }}>
        <Lu name={icon} size={19} color={isDark() ? C.lime : C.inverse} stroke={2.3} />
      </View>
      <T w="bold" size={13}>{title}</T>
    </PressScale>
  );
}

/** Calories per day (or per month in a year), with today in lime, the part over the goal in orange, and
 *  the goal as a dashed line. Bars grow up one after another. */
