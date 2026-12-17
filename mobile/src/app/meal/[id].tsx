// One logged meal: what it was, when, how often you have it, and advice for that time of day.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CountUp } from '@/components/CountUp';
import { Segmented } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tap, tick } from '@/components/Motion';
import { Bar, Button, Card, IconButton, Label, T } from '@/components/ui';
import { adviceFor, frequency, hourLabel, mealAdvice, type Advice } from '@/lib/insights';
import { FoodThumb, photoKey } from '@/components/FoodThumb';
import { MealIcon } from '@/components/Glyphs';
import { FOOD_PHOTOS } from '@/data/foodPhotos';
import { ConfirmSheet, type Impact } from '@/components/ConfirmSheet';
import { Backdrop } from '@/components/Art';
import { streak } from '@/lib/achievements';
import { deletePhoto } from '@/lib/backup';
import { computeTargets, fmt, loggedAt, mealTypeForNow, scaleItem, sumItems, sumMeals, todayKey } from '@/lib/nutrition';
import { newId, useStore } from '@/lib/store';
import type { FoodItem, MealEntry, MealType } from '@/lib/types';
import { C, isDark } from '@/theme/tokens';

const TONE_ = () => ({
  good: { bg: isDark() ? `${C.good}22` : '#E3F5EA', fg: C.good, icon: 'check' as const },
  tip: { bg: C.sky, fg: C.skyInk, icon: 'spark' as const },
  warn: { bg: isDark() ? `${C.warn}22` : '#FDE7DC', fg: C.warn, icon: 'flame' as const },
});

export default function MealDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const { width } = useWindowDimensions();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const entry = state.meals.find((m) => m.id === id);
  if (!entry) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: C.bg }}>
        <T w="bold">This entry was removed.</T>
        <IconButton name="close" label="Close" onPress={() => router.back()} />
      </View>
    );
  }

  const t = computeTargets(state.profile);
  const at = new Date(entry.at);
  const kcal = entry.items.reduce((a, i) => a + i.kcal, 0);
  const sum = (k: 'proteinG' | 'carbsG' | 'fatG' | 'fiberG') => entry.items.reduce((a, i) => a + i[k], 0);
  const main = entry.items.reduce((a, b) => (b.kcal > a.kcal ? b : a), entry.items[0]);
  const title = entry.items.length === 1 ? main.name : `${main.name} + ${entry.items.length - 1} more`;
  const freq = frequency(main.name, state.meals, at);
  const seen = new Set<string>();
  const advice: Advice[] = [
    ...mealAdvice(entry, t),
    ...entry.items.flatMap((i) => adviceFor(i.name, at, state.meals, state.profile)),
  ].filter((a) => (seen.has(a.title) ? false : (seen.add(a.title), true)));

  // What removing changes, worked out before the user confirms.
  const dayMeals = state.meals.filter((m) => m.date === entry.date);
  const dayKcal = sumMeals(dayMeals).kcal;
  const others = state.meals.filter((m) => m.id !== entry.id);
  const streakNow = streak(state.meals);
  const streakAfter = streak(others);
  const lastOfDay = dayMeals.length === 1;
  const weekKeys = new Set(Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return todayKey(d); }));
  const weekAvg = (ms: typeof state.meals) => {
    const w = ms.filter((m) => weekKeys.has(m.date));
    const n = new Set(w.map((m) => m.date)).size;
    return n ? sumMeals(w).kcal / n : 0;
  };
  const impacts: Impact[] = [
    { icon: 'minus', text: `${fmt(kcal)} kcal comes off ${entry.mealType} on ${at.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}. That day's total goes from ${fmt(dayKcal)} to ${fmt(dayKcal - kcal)} kcal.` },
    { icon: 'chart', text: `Macros, the week chart and reports update${weekKeys.has(entry.date) ? `: your 7-day average moves from ${fmt(weekAvg(state.meals))} to ${fmt(weekAvg(others))} kcal` : ''}.` },
    ...(lastOfDay ? [{ icon: 'flame' as const, tone: 'warn' as const, text: streakNow !== streakAfter ? `This is the only entry that day, so your logging streak drops from ${streakNow} to ${streakAfter} days.` : 'This is the only entry that day, so the day no longer counts as logged.' }] : []),
    ...(entry.photoUri ? [{ icon: 'camera' as const, text: `The photo is deleted from the app${state.backup.lastAt ? '. The copy in your backup folder stays' : ''}.` }] : []),
    { icon: 'trophy', tone: 'good', text: 'Badges you have already earned stay earned.' },
    { icon: 'close', tone: 'warn', text: 'This cannot be undone.' },
  ];
  const again = () => {
    tap();
    const mealType = mealTypeForNow();
    dispatch({ type: 'addMeal', meal: { id: newId(), date: todayKey(), at: new Date().toISOString(), mealType, source: 'manual', items: entry.items } });
    router.back();
  };
  const remove = () => {
    dispatch({ type: 'removeMeal', id: entry.id });
    deletePhoto(entry.photoUri);
    router.back();
  };

  const when = at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const day = at.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="meal" width={width} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32, gap: 12 }}>
        {/* Hero: the photo if there is one, else a big food icon on lime. */}
        <View style={{ height: 300, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {entry.photoUri || photoKey(main.name) ? (
            <Image source={entry.photoUri ? { uri: entry.photoUri } : FOOD_PHOTOS[photoKey(main.name)!]} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={250} />
          ) : (
            <Appear><FoodThumb name={main.name} size={150} radius={44} /></Appear>
          )}
          {!entry.photoUri && photoKey(main.name) && (
            <View style={{ position: 'absolute', right: 12, bottom: 52, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <T w="semibold" size={9} color="#fff">Example photo · Wikimedia Commons</T>
            </View>
          )}
          <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconButton name="close" label="Close" onPress={() => router.back()} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.inverse, paddingHorizontal: 12, height: 36, borderRadius: 18 }}>
              <Icon name={entry.source === 'snap' ? 'camera' : 'search'} size={14} color={C.lime} />
              <T w="bold" size={12} color="#fff">{entry.source === 'snap' ? 'Snapped' : 'Added'} at {when}</T>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 12, marginTop: -44 }}>
          <Appear index={0}>
            <Card style={{ gap: 14, padding: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <FoodThumb name={main.name} uri={entry.photoUri} size={56} radius={18} />
                <View style={{ flex: 1 }}>
                  <T w="extrabold" size={20} numberOfLines={2}>{title}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <MealIcon meal={entry.mealType} size={22} />
                    <T w="semibold" size={12} color={C.muted}>{entry.mealType} · {day}</T>
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <CountUp w="extrabold" size={40} value={kcal} format={fmt} />
                <T w="bold" size={14} color={C.muted}>kcal · {Math.round((kcal / t.kcal) * 100)}% of your day</T>
              </View>
              <View style={{ gap: 10 }}>
                {[
                  { l: 'Protein', v: sum('proteinG'), m: t.proteinG, c: C.limeEdge },
                  { l: 'Carbs', v: sum('carbsG'), m: t.carbsG, c: '#5A9BD8' },
                  { l: 'Fat', v: sum('fatG'), m: t.fatG, c: C.orange },
                  { l: 'Fibre', v: sum('fiberG'), m: t.fiberG, c: '#9C86E8' },
                ].map((x) => (
                  <View key={x.l} style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <T w="bold" size={12}>{x.l}</T>
                      <T w="semibold" size={12} color={C.muted}>{x.v.toFixed(1)} g of {x.m} g</T>
                    </View>
                    <Bar value={x.v} max={x.m} color={x.c} height={7} />
                  </View>
                ))}
              </View>
            </Card>
          </Appear>

          {editing ? (
            <MealEditor entry={entry} onDone={() => setEditing(false)} />
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Edit" tone="white" style={{ flex: 1 }} onPress={() => setEditing(true)} />
              <Button title="Log again now" tone="white" style={{ flex: 1.4 }} onPress={again} />
            </View>
          )}

          {!editing && entry.items.length > 1 && (
            <Appear index={1}>
              <Card style={{ gap: 4 }}>
                <Label>On the plate</Label>
                {entry.items.map((i, k) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                    <FoodThumb name={i.name} size={40} radius={12} />
                    <View style={{ flex: 1 }}>
                      <T w="bold" size={14}>{i.name}</T>
                      <T size={11} color={C.muted}>{Math.round(i.grams)} g · P {Math.round(i.proteinG)} · C {Math.round(i.carbsG)} · F {Math.round(i.fatG)}</T>
                    </View>
                    <T w="extrabold" size={14}>{fmt(i.kcal)}</T>
                  </View>
                ))}
              </Card>
            </Appear>
          )}

          <Appear index={2}>
            <Card tone="ink" style={{ gap: 14 }}>
              <Label color="#A9AEB6">How often you have {main.name.toLowerCase()}</Label>
              <View style={{ flexDirection: 'row' }}>
                {[['Today', freq.today], ['This week', freq.week], ['30 days', freq.month]].map(([k, v]) => (
                  <View key={k} style={{ flex: 1 }}>
                    <T w="extrabold" size={26} color={C.lime}>{v}×</T>
                    <T w="semibold" size={11} color="#A9AEB6">{k}</T>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {freq.days.map((d, i) => (
                  <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ width: '100%', height: 28, borderRadius: 8, backgroundColor: d.had ? C.lime : 'rgba(255,255,255,0.09)' }} />
                    <T w="bold" size={10} color={i === 6 ? '#fff' : '#A9AEB6'}>{d.label}</T>
                  </View>
                ))}
              </View>
              <T size={12} color="#C9CDD2">
                {freq.usualHour != null ? `You usually have it around ${hourLabel(freq.usualHour)}.` : `Logged at ${when}. Log it a few more times to see your usual time.`}
              </T>
            </Card>
          </Appear>

          <Appear index={3}>
            <T w="extrabold" size={18} style={{ marginTop: 6 }}>For you, at {when}</T>
          </Appear>
          {advice.map((a, i) => (
            <Appear key={a.title} index={4 + i}>
              <View style={{ backgroundColor: TONE_()[a.tone].bg, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={TONE_()[a.tone].icon} size={17} color={TONE_()[a.tone].fg} stroke={2} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T w="extrabold" size={14} color={TONE_()[a.tone].fg}>{a.title}</T>
                  <T size={13} color={C.ink} style={{ lineHeight: 19 }}>{a.body}</T>
                </View>
              </View>
            </Appear>
          ))}
          <T size={11} color={C.muted} style={{ lineHeight: 16 }}>General guidance for healthy adults, not medical advice.</T>

          <PressScale onPress={() => setConfirming(true)} accessibilityRole="button" accessibilityLabel="Remove this entry"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 14, marginTop: 8 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: isDark() ? `${C.warn}22` : '#FDE7DC', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="trash" size={20} color={C.warn} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" size={14} color={C.warn}>Remove this entry</T>
              <T size={11} color={C.muted}>Wrong food or logged twice? See what changes first.</T>
            </View>
            <Icon name="chevron" size={16} color={C.navIdle} />
          </PressScale>
        </View>
      </ScrollView>
      <ConfirmSheet visible={confirming} title="Remove this entry?" subtitle={`${title} · ${fmt(kcal)} kcal · ${when}`}
        impacts={impacts} confirm="Remove" onConfirm={remove} onClose={() => setConfirming(false)} />
    </View>
  );
}

const MEALS = (['Breakfast', 'Lunch', 'Snacks', 'Dinner'] as const).map((m) => ({ value: m, label: m }));

const times = (i: FoodItem, n: number): FoodItem => {
  if (n === 1) return i;
  if (i.grams > 0) return scaleItem(i, Math.round(i.grams * n));
  return { ...i, kcal: Math.round(i.kcal * n), proteinG: i.proteinG * n, carbsG: i.carbsG * n, fatG: i.fatG * n, fiberG: i.fiberG * n }; // typed in without a weight
};

/** Fix a logged meal: portions, foods, which meal it was and which day. */
function MealEditor({ entry, onDone }: { entry: MealEntry; onDone: () => void }) {
  const { dispatch } = useStore();
  const [items, setItems] = useState(() => entry.items.map((base) => ({ base, n: 1 })));
  const [mealType, setMealType] = useState<MealType>(entry.mealType);
  const [date, setDate] = useState(entry.date);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return todayKey(d); });
  const choices = days.includes(entry.date) ? days : [entry.date, ...days];
  const scaled = items.map(({ base, n }) => times(base, n));
  const step = (i: number, d: number) => { tick(); setItems((xs) => xs.map((x, k) => (k === i ? { ...x, n: Math.max(0.25, Math.min(10, x.n + d)) } : x))); };
  const save = () => {
    tap();
    const at = date === entry.date ? entry.at : loggedAt(date, mealType);
    dispatch({ type: 'updateMeal', meal: { ...entry, items: scaled, mealType, date, at } });
    onDone();
  };
  return (
    <Card style={{ gap: 16, padding: 16 }}>
      {items.map(({ base, n }, i) => (
        <View key={`${base.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1 }}>
            <T w="bold" size={14} numberOfLines={2}>{base.name}</T>
            <T size={12} color={C.muted}>{scaled[i].grams ? `${Math.round(scaled[i].grams)} g · ` : ''}{fmt(scaled[i].kcal)} kcal</T>
          </View>
          <IconButton name="minus" label={`Less ${base.name}`} size={36} tone="soft" onPress={() => step(i, -0.25)} />
          <T w="extrabold" size={13} style={{ width: 42, textAlign: 'center' }}>{n}×</T>
          <IconButton name="plus" label={`More ${base.name}`} size={36} tone="soft" onPress={() => step(i, 0.25)} />
          {items.length > 1 && <IconButton name="trash" label={`Remove ${base.name}`} size={36} tone="soft" onPress={() => setItems((xs) => xs.filter((_, k) => k !== i))} />}
        </View>
      ))}
      <Segmented label="Meal" value={mealType} onChange={setMealType} options={MEALS} />
      <Segmented label="Day" value={date} onChange={setDate} options={choices.map((k) => ({
        value: k, label: k === days[0] ? 'Today' : k === days[1] ? 'Yesterday' : new Date(`${k}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      }))} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title="Cancel" tone="white" style={{ flex: 1, backgroundColor: C.bg }} onPress={onDone} />
        <Button title={`Save · ${fmt(sumItems(scaled).kcal)} kcal`} style={{ flex: 1.6 }} onPress={save} />
      </View>
    </Card>
  );
}
