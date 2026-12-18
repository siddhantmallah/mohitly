import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GreenButton, Ground, ON_GREEN_SOFT } from '@/components/GreenHero';
import { Lu } from '@/components/Lucide';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tap, tick } from '@/components/Motion';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Bar, Card, T } from '@/components/ui';
import { searchFoods } from '@/lib/foods';
import { FoodThumb } from '@/components/FoodThumb';
import { GlyphTile, MealIcon } from '@/components/Glyphs';
import { AdSlot } from '@/components/AdSlot';
import { ProTag } from '@/components/ProGate';
import { bankDay } from '@/lib/bank';
import { locked } from '@/lib/pro';
import { computeTargets, extraBurn, fmt, loggedAt, sumItems, sumMeals, todayKey } from '@/lib/nutrition';
import { usualMeals } from '@/lib/usuals';
import { useNavScroll } from '@/lib/navScroll';
import { newId, useStore } from '@/lib/store';
import type { MealEntry, MealType } from '@/lib/types';
import { C } from '@/theme/tokens';

/** Each meal's share of the day, its usual time and a colour. */
const MEALS: { type: MealType; share: number; window: string; color: string; ideas: string[] }[] = [
  { type: 'Breakfast', share: 0.25, window: '7 – 10 am', color: '#FFE7A8', ideas: ['Poha', 'Idli', 'Besan chilla', 'Upma', 'Boiled egg'] },
  { type: 'Lunch', share: 0.35, window: '12 – 3 pm', color: '#E2F7D9', ideas: ['Dal makhani', 'Kidney bean curry', 'Chapati', 'Curd / dahi', 'Cucumber and yogurt'] },
  { type: 'Snacks', share: 0.1, window: '4 – 6 pm', color: '#FFD3C2', ideas: ['Sprouted moong salad', 'Banana (kela)', 'Chaas', 'Almonds'] },
  { type: 'Dinner', share: 0.3, window: '7 – 9 pm', color: '#ECEAFF', ideas: ['Washed moong dal', 'Paneer curry', 'Spinach khichri', 'Chicken curry', 'Bottle gourd soup'] },
];

export default function Diary() {
  const insets = useSafeAreaInsets();
  const navScroll = useNavScroll();
  const { state } = useStore();
  const [offset, setOffset] = useState(0); // days back from today
  // Arriving from Today's Food card always shows today, whichever day was open here before.
  const { today: jump } = useLocalSearchParams<{ today?: string }>();
  const [seenJump, setSeenJump] = useState(jump);
  if (jump !== seenJump) { setSeenJump(jump); setOffset(0); }
  // The same budget Today shows: the plan for the day plus what a watch says was burned beyond it.
  const target = (k: string) => bankDay(state, k).target + extraBurn(state.profile, state.health[k]?.activeKcal);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { k, off: 6 - i, day: d.toLocaleDateString('en-IN', { weekday: 'short' }), num: d.getDate(), kcal: sumMeals(state.meals.filter((m) => m.date === k)).kcal };
  });
  const day = new Date(); day.setDate(day.getDate() - offset);
  const key = todayKey(day);
  const t = { ...computeTargets(state.profile), kcal: target(key) };
  const meals = state.meals.filter((m) => m.date === key).sort((a, b) => a.at.localeCompare(b.at));
  const totals = sumMeals(meals);
  const left = t.kcal - totals.kcal;

  const title = offset === 0 ? 'Diary' : offset === 1 ? 'Yesterday' : day.toLocaleDateString('en-IN', { weekday: 'long' });
  const pct = t.kcal ? Math.min(1, totals.kcal / t.kcal) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Animated.ScrollView onScroll={navScroll} scrollEventThrottle={16} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Ground cy="10%" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T w="extrabold" size={29} color="#FFFFFF" style={{ flex: 1, letterSpacing: -1 }} numberOfLines={1}>{title}</T>
          <GreenButton label="Food memories" onPress={() => router.push('/memories' as Href)}><Lu name="Image" size={18} color="#FFFFFF" stroke={2.3} /></GreenButton>
          <GreenButton label="Reports" onPress={() => router.push('/reports' as Href)}>
            <Lu name="CalendarDays" size={17} color="#FFFFFF" stroke={2.3} />
            <T w="bold" size={13} color="#FFFFFF">{day.toLocaleDateString('en-IN', { month: 'long' })}</T>
          </GreenButton>
        </View>

        {/* Week strip: the dot says whether that day stayed in its budget. */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }}>
          {days.map((d) => {
            const on = d.off === offset;
            const dot = !d.kcal ? 'rgba(255,255,255,0.25)' : d.kcal > target(d.k) * 1.1 ? '#FFB347' : C.lime;
            return (
              <PressScale key={d.k} haptic={false} scaleTo={0.92} onPress={() => { tick(); setOffset(d.off); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                accessibilityLabel={`${d.day} ${d.num}, ${fmt(d.kcal)} kcal`}
                style={{ width: 44, alignItems: 'center', gap: 6, paddingTop: 9, paddingBottom: 10, borderRadius: 22, backgroundColor: on ? C.lime : 'transparent' }}>
                <T w="bold" size={11} color={on ? C.onLime : ON_GREEN_SOFT}>{d.day}</T>
                <T w="extrabold" size={17} color={on ? C.onLime : '#FFFFFF'}>{d.num}</T>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? C.onLime : dot }} />
              </PressScale>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
            <View style={{ width: `${pct * 100}%`, height: 10, borderRadius: 5, backgroundColor: left >= 0 ? '#FFFFFF' : '#FFB347' }} />
          </View>
          <T w="extrabold" size={14} color="#FFFFFF">{fmt(totals.kcal)}<T w="semibold" size={13} color={ON_GREEN_SOFT}> / {fmt(t.kcal)} kcal</T></T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {[{ l: 'Carbs', v: totals.carbsG, c: C.carbs }, { l: 'Protein', v: totals.proteinG, c: C.protein }, { l: 'Fat', v: totals.fatG, c: C.fat }].map((x) => (
            <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
              <View style={{ width: 4, height: 12, borderRadius: 2, backgroundColor: x.c }} />
              <T w="bold" size={12} color="#FFFFFF">{x.l} {Math.round(x.v)} g</T>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexGrow: 1, backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 16, paddingBottom: TAB_BAR_SPACE + insets.bottom, gap: 12 }}>
      {MEALS.map((meal, i) => (
        <Appear key={meal.type} index={i + 1}>
          <MealCard meal={meal} entries={meals.filter((m) => m.mealType === meal.type)} target={Math.round(t.kcal * meal.share)} date={key} />
        </Appear>
      ))}

      {offset === 0 && (
        <Appear index={MEALS.length + 1}>
          <PressScale onPress={() => router.push('/menu' as Href)} accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 14 }}>
            <GlyphTile name="compass" size={42} tint="#E8ECFB" ink="#3E4C8A" />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T w="extrabold" size={14}>Eating out?</T>{locked(state) && <ProTag />}</View>
              <T size={12} color={C.muted}>Photograph the menu and see the best picks for what you have left today.</T>
            </View>
            <Icon name="chevron" size={16} color={C.navIdle} />
          </PressScale>
        </Appear>
      )}
      <AdSlot />
      </View>
    </Animated.ScrollView>
    </View>
  );
}

function MealCard({ meal, entries, target, date }: { meal: (typeof MEALS)[number]; entries: MealEntry[]; target: number; date: string }) {
  const { state, dispatch } = useStore();
  const sub = sumMeals(entries);
  const rows = entries.flatMap((m) => m.items.map((item, k) => ({ m, item, k })));
  const usual = rows.length ? [] : usualMeals(state.meals, meal.type);
  const logUsual = (items: MealEntry['items']) => {
    tap();
    dispatch({ type: 'addMeal', meal: { id: newId(), date, at: loggedAt(date, meal.type), mealType: meal.type, source: 'manual', items } });
  };
  const ideas = meal.ideas.map((n) => searchFoods(n, 1)[0]).filter(Boolean).slice(0, 4);

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: rows.length ? 8 : 12 }}>
        <MealIcon meal={meal.type} size={50} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <T w="extrabold" size={17}>{meal.type}</T>
            <T w="extrabold" size={14}>{fmt(sub.kcal)}<T w="semibold" size={11} color={C.muted}> / {fmt(target)} kcal</T></T>
          </View>
          <Bar value={sub.kcal} max={target} color={sub.kcal > target * 1.15 ? C.orange : C.ink} height={5} />
          <T w="semibold" size={11} color={C.muted}>{rows.length ? `${rows.length} item${rows.length > 1 ? 's' : ''} · P ${Math.round(sub.proteinG)} g · C ${Math.round(sub.carbsG)} g · F ${Math.round(sub.fatG)} g` : `Usually ${meal.window}`}</T>
        </View>
      </View>

      {/* Snapped meals lead with the photo you took, so you can see what you actually ate. */}
      {entries.filter((m) => m.photoUri).map((m) => (
        <Pressable key={`photo-${m.id}`} onPress={() => router.push(`/meal/${m.id}` as Href)} accessibilityRole="button" accessibilityLabel={`Your photo of ${m.items.map((i) => i.name).join(', ')}`}
          style={{ marginHorizontal: 16, marginBottom: 6, height: 150, borderRadius: 18, overflow: 'hidden', backgroundColor: C.track }}>
          <Image source={{ uri: m.photoUri }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={200} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.38)' }}>
            <Icon name="camera" size={14} color={C.lime} />
            <T w="bold" size={12} color="#fff" numberOfLines={1} style={{ flex: 1 }}>{m.items.map((i) => i.name).join(' · ')}</T>
            <T w="extrabold" size={12} color="#fff">{new Date(m.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</T>
          </View>
        </Pressable>
      ))}

      {rows.map(({ m, item, k }) => (
        <Pressable key={`${m.id}-${k}`} accessibilityRole="button" accessibilityLabel={`${item.name}, ${fmt(item.kcal)} kcal. Open details`}
          onPress={() => router.push(`/meal/${m.id}` as Href)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: pressed ? C.bg : 'transparent' })}>
          <FoodThumb name={item.name} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <T w="bold" size={14} numberOfLines={1}>{item.name}</T>
            <T size={11} color={C.muted}>
              {new Date(m.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · {Math.round(item.grams)} g{m.source === 'snap' ? ' · snapped' : ''}
            </T>
          </View>
          <T w="extrabold" size={14}>{fmt(item.kcal)}</T>
          <Icon name="chevron" size={16} color={C.navIdle} />
        </Pressable>
      ))}

      {usual.length > 0 && (
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <T w="bold" size={11} color={C.muted}>Your usual: tap to log</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {usual.map((u) => (
              <PressScale key={u.name} haptic={false} onPress={() => logUsual(u.items)} accessibilityRole="button" accessibilityLabel={`Log ${u.name} for ${meal.type.toLowerCase()}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 240, backgroundColor: C.bg, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                <FoodThumb name={u.items[0].name} size={28} radius={9} />
                <View style={{ flexShrink: 1 }}>
                  <T w="bold" size={12} numberOfLines={1}>{u.name}</T>
                  <T w="semibold" size={11} color={C.muted}>{fmt(sumItems(u.items).kcal)} kcal · {u.times} times</T>
                </View>
                <Icon name="plus" size={14} />
              </PressScale>
            ))}
          </ScrollView>
        </View>
      )}

      {usual.length === 0 && rows.length === 0 && ideas.length > 0 && (
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <T w="bold" size={11} color={C.muted}>Ideas</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {ideas.map((f) => (
              <PressScale key={f.id} onPress={() => router.push({ pathname: '/add-food', params: { mealType: meal.type, q: f.name, date } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.bg, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                <FoodThumb name={f.name} size={24} radius={8} />
                <T w="bold" size={12}>{f.name}</T>
                <T w="semibold" size={11} color={C.muted}>{Math.round((f.kcal * f.unitG) / 100)} kcal</T>
              </PressScale>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 8, padding: 16, paddingTop: 12 }}>
        <PressScale accessibilityRole="button" onPress={() => router.push({ pathname: '/snap', params: { mealType: meal.type, date } })}
          style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: C.inverse, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="camera" size={18} color={C.lime} /><T w="extrabold" size={13} color="#fff">Snap</T>
        </PressScale>
        <PressScale accessibilityRole="button" onPress={() => router.push({ pathname: '/add-food', params: { mealType: meal.type, date } })}
          style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: C.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="search" size={18} /><T w="extrabold" size={13}>Add food</T>
        </PressScale>
      </View>
    </Card>
  );
}
