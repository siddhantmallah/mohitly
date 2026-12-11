import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { Sparkline, WeekBars } from '@/components/Charts';
import { CountUp } from '@/components/CountUp';
import { Icon, type IconName } from '@/components/Icon';
import { Glyph, GlyphTile } from '@/components/Glyphs';
import { Appear, PressScale, tap } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Card, IconButton, Label, screenPad, T } from '@/components/ui';
import { accentColor, badges, level, points, stats } from '@/lib/achievements';
import { bmi, bmiBand } from '@/lib/body';
import { useNow, useTicker } from '@/lib/healthLabels';
import { analyze, clockOf, hm as sleepHm, scoreColor } from '@/lib/sleep';
import { computeTargets, fmt, sumMeals, todayKey } from '@/lib/nutrition';
import { useNavScroll } from '@/lib/navScroll';
import { bankDay } from '@/lib/bank';
import { fastDef, fastEnd } from '@/lib/fasting';
import { future, WEEKS } from '@/lib/future';
import { findPatterns } from '@/lib/patterns';
import { sugarColor, sugarDay, SUGAR_IDEAL_G } from '@/lib/sugar';
import { readiness, VERDICT_COLOR } from '@/lib/readiness';
import { useStore } from '@/lib/store';
import { useHealthSync } from '@/lib/useHealthSync';
import { C, isDark } from '@/theme/tokens';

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
  const amber = isDark() ? '#F2C14E' : '#7A5A00';
  const amberStrong = isDark() ? '#FFE3A0' : '#3D2D00';
  const backupDue = state.meals.length >= 3 && (!state.backup.lastAt || now - Date.parse(state.backup.lastAt) > 7 * 86400000);
  const { today: health, connected, sync, syncing } = useHealthSync({ auto: true });
  const p = state.profile;
  const bank = bankDay(state);
  const t = { ...computeTargets(p), kcal: bank.target };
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
  const onScroll = useNavScroll(y);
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
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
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
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="target" size={20} color={C.lime} />
            </View>
            <View style={{ flex: 1 }}>
              <T color={C.onLime} w="extrabold" size={14}>Set up your body & goal</T>
              <T color={C.onLime} size={12}>Age, height and weight on quick sliders. Get your BMI and a calorie plan.</T>
            </View>
            <Icon color={C.onLime} name="chevron" size={18} />
          </PressScale>
        </Appear>
      )}

      <Appear index={1}>
        <TodayHero left={left} budget={budget} eaten={eaten} burned={burned} goal={t.kcal} accent={accent} targets={t}>
          {(bank.cut > 0 || bank.treat > 0) && (
            <PressScale onPress={() => router.push('/bank' as Href)} accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 }}>
              <Glyph name="piggy" size={18} color={C.lime} />
              <T w="semibold" size={12} color="#E3E5E8" style={{ flex: 1 }} numberOfLines={1}>
                {bank.today ? `${bank.today.name}: +${fmt(bank.treat)} kcal today` : `Saving ${fmt(bank.cut)} kcal for ${bank.plans[0]?.event.name ?? 'a big day'}`}
              </T>
              <Icon name="chevron" size={14} color="#A9AEB6" />
            </PressScale>
          )}
        </TodayHero>
      </Appear>

      {state.fast && <FastCard />}

      <Appear index={2}>
        <ReadinessCard />
      </Appear>

      <Appear index={2} style={{ flexDirection: 'row', gap: 12 }}>
        <PressScale onPress={() => router.push('/achievements' as Href)} accessibilityRole="button" accessibilityLabel={`Achievements. Level ${lv.n}, ${lv.name}, ${pts} points`}
          style={{ flex: 1, backgroundColor: isDark() ? '#3A2F12' : '#FFE7A8', borderRadius: 20, padding: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label color={amber}>Level {lv.n}</Label>
            <Icon name="trophy" size={18} color={amber} />
          </View>
          <T w="extrabold" size={18} color={amberStrong}>{lv.name}</T>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: isDark() ? 'rgba(255,214,102,0.18)' : 'rgba(122,90,0,0.18)', overflow: 'hidden' }}>
            <View style={{ width: `${lv.progress * 100}%`, height: 6, backgroundColor: amber }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T w="bold" size={11} color={amber}>{fmt(pts)} pts ·</T>
            <Glyph name="flame" size={13} color={amber} />
            <T w="bold" size={11} color={amber}>{st.streak} day{st.streak === 1 ? '' : 's'}</T>
          </View>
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
              <Icon name="shield" size={20} color={C.sky} />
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

      <PatternsCard />

      <Appear index={3} style={{ flexDirection: 'row', gap: 12 }}>
        <FutureTile />
        <SugarTile />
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
              <T w="extrabold" size={12} color={C.sky}>+ Glass</T>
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
              <View style={{ height: 36, borderRadius: 18, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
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
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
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

type Macros = { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };

/** The day at a glance: a lit, glowing card that is the first thing you see, in both themes. */
function TodayHero({ left, budget, eaten, burned, goal, accent, targets: t, children }: {
  left: number; budget: number; eaten: Macros; burned: number; goal: number; accent: string; targets: Macros; children?: React.ReactNode;
}) {
  const over = left < 0;
  const pct = budget ? eaten.kcal / budget : 0;
  const status = over ? `Over by ${fmt(-left)}` : eaten.kcal === 0 ? 'Fresh start' : pct < 0.8 ? 'On track' : 'Nearly there';
  const tint = over ? '#FF8A5B' : C.lime;
  const dark = isDark();
  const [box, setBox] = useState({ w: 0, h: 0 });
  // A sliver of arc under a glow and a knob reads as a switch, so they wait until there is some progress.
  const shown = over || pct >= 0.06;
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ borderRadius: 28, overflow: 'hidden', padding: 18, paddingTop: 16, gap: 16, backgroundColor: '#0E0F12', zIndex: 0,
        borderWidth: 1, borderColor: dark ? 'rgba(214,243,91,0.28)' : 'rgba(15,16,18,1)' }}>
      {box.w > 0 && <HeroGlow over={over} w={box.w} h={box.h} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tint }} />
          <T w="extrabold" size={11} color={tint} style={{ letterSpacing: 1.6 }}>TODAY&apos;S BUDGET</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: over ? 'rgba(255,122,69,0.16)' : 'rgba(214,243,91,0.14)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Icon name={over ? 'flame' : 'spark'} size={12} color={tint} />
          <T w="extrabold" size={11} color={tint}>{status} · {Math.round(pct * 100)}%</T>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Ring size={164} stroke={16} progress={pct} color={accent} gradient={over ? ['#FFB36B', '#FF4D4D'] : [accent, '#3FD8A4']} glow={shown} knob={shown} track="rgba(255,255,255,0.08)">
          <CountUp w="extrabold" size={40} color="#fff" value={Math.abs(left)} format={fmt} />
          <T w="bold" size={12} color="#C3C7CE" style={{ marginTop: -2 }}>{over ? 'kcal over' : 'kcal left'}</T>
        </Ring>
        <View style={{ flex: 1, gap: 8 }}>
          <HeroStat icon="food" color={accent} label="Eaten" value={eaten.kcal} />
          <HeroStat icon="flame" color="#FF8A5B" label="Burned" value={burned || null} />
          <HeroStat icon="target" color="#FFFFFF" label="Goal" value={goal} />
        </View>
      </View>

      {children}

      <View style={{ flexDirection: 'row', gap: 4, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 6 }}>
        <MacroRing label="Protein" v={eaten.proteinG} max={t.proteinG} color={C.lime} delay={150} />
        <MacroRing label="Carbs" v={eaten.carbsG} max={t.carbsG} color="#8FC1F0" delay={250} />
        <MacroRing label="Fat" v={eaten.fatG} max={t.fatG} color="#FF8A5B" delay={350} />
        <MacroRing label="Fibre" v={eaten.fiberG} max={t.fiberG} color="#B9A5F5" delay={450} />
      </View>
    </View>
  );
}

/** Soft coloured light behind the ring and in two corners. Each light is a circle filled with a centred
 *  radial gradient: Android draws off-centre or elliptical radial gradients with hard edges. */
function HeroGlow({ over, w, h }: { over: boolean; w: number; h: number }) {
  const glow = over ? '#FF6A3D' : '#D6F35B';
  const lights = [
    { id: 'heroG1', x: w * 0.27, y: h * 0.33, r: w * 0.55, c: glow, o: 0.24 },
    { id: 'heroG2', x: w * 1.0, y: 0, r: w * 0.5, c: '#3FD8A4', o: 0.2 },
    { id: 'heroG3', x: w * 0.95, y: h, r: w * 0.55, c: '#8FA2FF', o: 0.16 },
  ];
  return (
    <Svg pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: -1 }]} width={w} height={h}>
      <Defs>
        <LinearGradient id="heroBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={over ? '#2A1912' : '#1C2113'} />
          <Stop offset="0.55" stopColor="#111316" />
          <Stop offset="1" stopColor="#0B0C0E" />
        </LinearGradient>
        {lights.map((l) => (
          <RadialGradient key={l.id} id={l.id} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={l.c} stopOpacity={l.o} />
            <Stop offset="1" stopColor={l.c} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width={w} height={h} fill="url(#heroBg)" />
      {lights.map((l) => <Circle key={l.id} cx={l.x} cy={l.y} r={l.r} fill={`url(#${l.id})`} />)}
    </Svg>
  );
}

function HeroStat({ icon, color, label, value }: { icon: IconName; color: string; label: string; value: number | null }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8 }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: `${color}26`, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={14} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="semibold" size={10} color="#A9AEB6">{label}</T>
        {value === null ? <T w="extrabold" size={16} color="#fff">—</T> : <CountUp w="extrabold" size={16} color="#fff" value={value} format={fmt} />}
      </View>
    </View>
  );
}

function MacroRing({ label, v, max, color, delay }: { label: string; v: number; max: number; color: string; delay: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${label} ${Math.round(v)} of ${max} grams`}>
      <Ring size={58} stroke={6} progress={max ? v / max : 0} color={color} track="rgba(255,255,255,0.09)" delay={delay}>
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
/** The fast in progress, counting down. */
function FastCard() {
  const { state } = useStore();
  const now = useTicker(60_000);
  const f = state.fast!;
  const def = fastDef(f.mode);
  const since = Date.parse(f.since);
  const end = fastEnd(f).getTime();
  const left = Math.max(0, end - now);
  const done = left === 0;
  return (
    <Appear index={2}>
      <PressScale onPress={() => router.push('/fasting' as Href)} accessibilityRole="button" accessibilityLabel={`${def.name} fast`}
        style={{ backgroundColor: C.inverse, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Ring size={58} stroke={6} progress={Math.min(1, (now - since) / (end - since))} color={done ? '#55C98F' : C.lime} track="rgba(255,255,255,0.12)">
          <Glyph name={def.glyph} size={22} color="#fff" />
        </Ring>
        <View style={{ flex: 1, gap: 2 }}>
          <Label color="#A9AEB6">{def.name}</Label>
          <T w="extrabold" size={18} color="#fff">{done ? 'Fast complete' : `${Math.floor(left / 3_600_000)}h ${String(Math.floor((left % 3_600_000) / 60000)).padStart(2, '0')}m left`}</T>
          <T w="semibold" size={11} color="#A9AEB6">{done ? 'Break it gently: water, then protein' : `Ends ${new Date(end).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`}</T>
        </View>
        <Icon name="chevron" size={16} color="#A9AEB6" />
      </PressScale>
    </Appear>
  );
}

/** This morning's readiness in one line, or how to get one. */
function ReadinessCard() {
  const { state } = useStore();
  const r = readiness(state);
  const top = r?.factors.find((f) => f.tone !== 'good') ?? r?.factors[0];
  return (
    <PressScale onPress={() => router.push('/readiness' as Href)} accessibilityRole="button" accessibilityLabel={r ? `Readiness ${r.score}, ${r.title}` : 'Morning readiness'}
      style={{ backgroundColor: C.card, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {r ? (
        <Ring size={58} stroke={6} progress={r.score / 100} color={VERDICT_COLOR[r.verdict] === '#D6F35B' ? C.limeEdge : VERDICT_COLOR[r.verdict]} track={C.track}>
          <T w="extrabold" size={16}>{r.score}</T>
        </Ring>
      ) : (
        <GlyphTile name="bolt" size={58} tint="#E5F5A6" ink="#4D5C0E" />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Label>Morning readiness</Label>
        <T w="extrabold" size={18}>{r ? r.title : Object.keys(state.sleep).length ? 'Waiting for last night' : 'Not enough data yet'}</T>
        <T w="semibold" size={11} color={C.muted} numberOfLines={1}>{r ? top?.detail ?? r.advice : Object.keys(state.sleep).length ? 'Last night has not synced yet: open your band’s app' : 'Wear your band to bed for a daily score'}</T>
      </View>
      <Icon name="chevron" size={16} color={C.navIdle} />
    </PressScale>
  );
}

/** Weight in 12 weeks at the current pace. */
function FutureTile() {
  const { state } = useStore();
  const f = state.profile.isSet ? future(state) : null;
  const end = f?.current.points[WEEKS];
  return (
    <PressScale onPress={() => router.push('/future' as Href)} accessibilityRole="button" accessibilityLabel="Future you"
      style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label>Future you</Label>
        <Glyph name="trend" size={18} color="#8FA2FF" />
      </View>
      {f && end != null ? (
        <>
          <T w="extrabold" size={22}>{end.toFixed(1)}<T w="bold" size={12} color={C.muted}> kg</T></T>
          <T w="semibold" size={11} color={C.muted}>in {WEEKS} weeks at your pace ({end - f.start > 0 ? '+' : '−'}{Math.abs(end - f.start).toFixed(1)})</T>
        </>
      ) : (
        <T w="semibold" size={12} color={C.muted}>Log 4 full days to see where your weight is heading</T>
      )}
    </PressScale>
  );
}

/** Added sugar today against the ideal limit. */
function SugarTile() {
  const { state } = useStore();
  const d = sugarDay(state.meals, todayKey(), state.chaiSugarTsp);
  return (
    <PressScale onPress={() => router.push('/sugar' as Href)} accessibilityRole="button" accessibilityLabel={`Sugar today ${d.sugar} grams`}
      style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label>Sugar</Label>
        <Glyph name="cup" size={18} color="#C0843A" />
      </View>
      <T w="extrabold" size={22}>{d.sugar}<T w="bold" size={12} color={C.muted}> / {SUGAR_IDEAL_G} g</T></T>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden' }}>
        <View style={{ width: `${Math.min(100, (d.sugar / SUGAR_IDEAL_G) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: sugarColor(d.sugar) }} />
      </View>
      <T w="semibold" size={11} color={C.muted}>{d.cups ? `${d.cups} cup${d.cups === 1 ? '' : 's'} of chai or coffee` : 'No chai yet'}</T>
    </PressScale>
  );
}

/** The strongest pattern found in the user's own data, linking to the rest. */
function PatternsCard() {
  const { state } = useStore();
  const { patterns } = findPatterns(state);
  if (!patterns.length) return null;
  const p = patterns[0];
  return (
    <Appear index={3}>
      <PressScale onPress={() => router.push('/insights' as Href)} accessibilityRole="button" accessibilityLabel={`Your patterns: ${p.title}`}
        style={{ backgroundColor: C.card, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <GlyphTile name="brain" size={44} tint="#ECE7FF" ink="#4B3C99" />
        <View style={{ flex: 1, gap: 2 }}>
          <Label>Your patterns{patterns.length > 1 ? ` · ${patterns.length} found` : ''}</Label>
          <T w="extrabold" size={14} style={{ lineHeight: 19 }}>{p.title}</T>
        </View>
        <Icon name="chevron" size={16} color={C.navIdle} />
      </PressScale>
    </Appear>
  );
}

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
          <Glyph name="moon" size={28} color="#C9D2FF" />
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
