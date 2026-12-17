import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Field, num, Segmented } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { PressScale, tick } from '@/components/Motion';
import { Button, Card, IconButton, Label, T, StatusShield } from '@/components/ui';
import { CATEGORIES, inCategory, nutrientsFor, POPULAR, searchFoods, SOURCE_NAME, type Food } from '@/lib/foods';
import { closeModal } from '@/lib/nav';
import { fmt, loggedAt, mealTypeForNow, todayKey } from '@/lib/nutrition';
import { newId, useStore } from '@/lib/store';
import type { FoodItem, MealType } from '@/lib/types';
import { C, F } from '@/theme/tokens';

const PAGE = 40;
const SERVINGS = [0.5, 1, 1.5, 2, 3];
const frac = (n: number) => (n === 0.5 ? '½' : n === 1.5 ? '1½' : n === 2.5 ? '2½' : String(n));

export default function AddFood() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mealType?: MealType; q?: string; date?: string }>();
  const { state, dispatch } = useStore();
  const date = params.date ?? todayKey();
  const [mealType, setMealType] = useState<MealType>(params.mealType ?? (mealTypeForNow() as MealType));
  const [query, setQuery] = useState(params.q ?? '');
  const [cat, setCat] = useState('Popular');
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState<Food | null>(null);
  const [servings, setServings] = useState(1);
  const [manual, setManual] = useState(false);

  const q = query.trim();
  const list = useMemo(() => (q ? searchFoods(q, 80) : cat === 'Popular' ? POPULAR : inCategory(cat)), [q, cat]);
  const shown = list.slice(0, limit);
  // The newest version of each food logged, for one-tap logging again.
  const recent = useMemo(() => {
    const seen = new Map<string, FoodItem>();
    for (const m of [...state.meals].sort((a, b) => b.at.localeCompare(a.at))) {
      for (const i of m.items) if (!seen.has(i.name)) seen.set(i.name, i);
      if (seen.size >= 6) break;
    }
    return [...seen.values()].slice(0, 6);
  }, [state.meals]);

  const add = (item: FoodItem) => {
    dispatch({ type: 'addMeal', meal: { id: newId(), date, at: loggedAt(date, mealType), mealType, source: 'manual', items: [item] } });
    closeModal();
  };

  const pick = (f: Food) => { setPicked(f); setServings(1); };
  const step = (d: number) => { tick(); setServings((s) => Math.max(0.5, Math.min(10, s + d))); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name={picked || manual ? 'back' : 'close'} label={picked || manual ? 'Back to the food list' : 'Close'}
            onPress={() => (picked ? setPicked(null) : manual ? setManual(false) : closeModal())} />
          <View style={{ flex: 1 }}><Label>{date === todayKey() ? 'Food diary' : `For ${new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}`}</Label><T w="extrabold" size={26}>Add food</T></View>
        </View>
        <Segmented label="Meal" value={mealType} onChange={setMealType} options={(['Breakfast', 'Lunch', 'Snacks', 'Dinner'] as const).map((m) => ({ value: m, label: m }))} />

        {picked ? (
          <Portion food={picked} servings={servings} setServings={(s) => { tick(); setServings(s); }} step={step} onAdd={(item) => add(item)} />
        ) : manual ? (
          <ManualEntry onAdd={add} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 14, height: 52 }}>
              <Icon name="search" size={20} color={C.muted} />
              <TextInput accessibilityLabel="Search foods" value={query} onChangeText={(v) => { setQuery(v); setLimit(PAGE); }}
                placeholder="Search 1,100+ foods: dal, paneer, egg, idli…" placeholderTextColor="#8A9099" autoCorrect={false}
                style={{ flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.ink, paddingVertical: 0 }} />
              {query.length > 0 && <IconButton name="close" label="Clear search" size={32} onPress={() => setQuery('')} />}
            </View>

            {!q && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 8 }}>
                {['Popular', ...CATEGORIES].map((c) => {
                  const on = c === cat;
                  return (
                    <Pressable key={c} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); setCat(c); setLimit(PAGE); }}
                      style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: on ? C.inverse : C.card }}>
                      <T w="bold" size={12} color={on ? C.lime : C.ink}>{c}</T>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {!q && cat === 'Popular' && recent.length > 0 && (
              <View style={{ gap: 8 }}>
                <T w="extrabold" size={15}>You had lately</T>
                <Card style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
                  {recent.map((i, k) => (
                    <Pressable key={i.name} onPress={() => add(i)} accessibilityRole="button" accessibilityLabel={`Log ${i.name}, ${fmt(i.kcal)} kilocalories`}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: pressed ? C.bg : 'transparent', borderBottomWidth: k === recent.length - 1 ? 0 : 1, borderBottomColor: C.line })}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <T w="bold" size={14} numberOfLines={1}>{i.name}</T>
                        <T size={12} color={C.muted}>{Math.round(i.grams)} g, same as last time</T>
                      </View>
                      <T w="extrabold" size={14}>{fmt(i.kcal)} <T w="semibold" size={11} color={C.muted}>kcal</T></T>
                      <Icon name="plus" size={16} />
                    </Pressable>
                  ))}
                </Card>
              </View>
            )}

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T w="extrabold" size={15}>{q ? 'Results' : cat}</T>
              <T w="semibold" size={12} color={C.muted}>{list.length} {list.length === 1 ? 'food' : 'foods'}</T>
            </View>

            {shown.length > 0 ? (
              <Card style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
                {shown.map((f, i) => <FoodRow key={f.id} food={f} last={i === shown.length - 1} onPress={() => pick(f)} />)}
              </Card>
            ) : (
              <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
                <T w="bold" size={14}>No match for “{q}”</T>
                <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Try a shorter word, a Hindi name, or add it yourself.</T>
              </Card>
            )}
            {list.length > shown.length && (
              <Button tone="white" title={`Show ${Math.min(PAGE, list.length - shown.length)} more`} onPress={() => setLimit((l) => l + PAGE)} />
            )}
            <Pressable accessibilityRole="button" onPress={() => setManual(true)} style={{ alignItems: 'center', paddingVertical: 8 }}>
              <T w="bold" size={13}>Can’t find it? <T w="extrabold" size={13} style={{ textDecorationLine: 'underline' }}>Enter it from the pack label</T></T>
            </Pressable>
          </>
        )}
      </ScrollView>
      <StatusShield />
    </KeyboardAvoidingView>
  );
}

function FoodRow({ food, last, onPress }: { food: Food; last: boolean; onPress: () => void }) {
  const n = nutrientsFor(food, food.unitG);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${food.name}, ${food.unit}, ${n.kcal} kilocalories`} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: pressed ? C.bg : 'transparent', borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line })}>
      <View style={{ flex: 1, gap: 2 }}>
        <T w="bold" size={14} numberOfLines={2}>{food.name}</T>
        <T size={12} color={C.muted}>{food.unit === `${food.unitG} g` ? food.unit : `${food.unit} · ${Math.round(food.unitG)} g`}</T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <T w="extrabold" size={14}>{fmt(n.kcal)} <T w="semibold" size={11} color={C.muted}>kcal</T></T>
        {n.proteinG >= 5 && (
          <View style={{ backgroundColor: C.lime, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
            <T color={C.onLime} w="extrabold" size={10}>{Math.round(n.proteinG)} g protein</T>
          </View>
        )}
      </View>
    </Pressable>
  );
}

function Portion({ food, servings, setServings, step, onAdd }: { food: Food; servings: number; setServings: (s: number) => void; step: (d: number) => void; onAdd: (item: FoodItem) => void }) {
  const grams = food.unitG * servings;
  const n = nutrientsFor(food, grams);
  const per100 = food.unit === '100 g';
  return (
    <Animated.View entering={FadeInDown.duration(320)} style={{ gap: 14 }}>
      <Card tone="ink" style={{ gap: 14, padding: 18 }}>
        <View style={{ gap: 2 }}>
          <T w="extrabold" size={20} color="#fff">{food.name}</T>
          <T size={12} color="#A9AEB6">{food.cat} · {SOURCE_NAME[food.src]}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Animated.View key={n.kcal} entering={FadeIn.duration(180)}>
              <T w="extrabold" size={44} color={C.lime}>{fmt(n.kcal)}</T>
            </Animated.View>
            <T w="bold" size={12} color="#fff">kcal · {fmt(grams)} g</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Macro label="Protein" v={n.proteinG} />
            <Macro label="Carbs" v={n.carbsG} />
            <Macro label="Fat" v={n.fatG} />
          </View>
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Label>How much?</Label>
            <T w="extrabold" size={18}>{per100 ? `${fmt(grams)} g` : `${frac(servings)} × ${food.unit.replace(/^1 /, '')}`}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconButton name="minus" label="Less" tone="soft" onPress={() => step(-0.5)} />
            <IconButton name="plus" label="More" tone="ink" onPress={() => step(0.5)} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {SERVINGS.map((s) => {
            const on = s === servings;
            return (
              <PressScale key={s} haptic={false} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setServings(s)}
                style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.lime : C.bg }}>
                <T color={on ? C.onLime : C.ink} w="extrabold" size={13}>{per100 ? `${Math.round(s * 100)} g` : `${frac(s)}×`}</T>
              </PressScale>
            );
          })}
        </View>
        {food.fried && (
          <T size={11} color={C.warn} style={{ lineHeight: 16 }}>Fried food: an estimate that counts the oil it soaks up, not the whole pan.</T>
        )}
      </Card>
      <Button title="Add to diary" icon="check" onPress={() => onAdd(n)} />
    </Animated.View>
  );
}

function Macro({ label, v }: { label: string; v: number }) {
  return (
    <View style={{ backgroundColor: '#22252A', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center', minWidth: 58 }}>
      <T w="extrabold" size={15} color="#fff">{Math.round(v)}g</T>
      <T w="semibold" size={10} color="#A9AEB6">{label}</T>
    </View>
  );
}

function ManualEntry({ onAdd }: { onAdd: (item: FoodItem) => void }) {
  const [name, setName] = useState('');
  const [grams, setGrams] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const num1 = num(kcal);
  const opt = (s: string) => (s.trim() === '' ? 0 : num(s));
  const valid = name.trim().length > 0 && num1 >= 0 && num1 <= 5000 && [grams, protein, carbs, fat].every((s) => s.trim() === '' || num(s) >= 0);
  return (
    <Animated.View entering={FadeInDown.duration(320)} style={{ gap: 14 }}>
      <Field label="Food" value={name} onChange={setName} placeholder="e.g. Protein bar" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Amount" value={grams} onChange={setGrams} keyboard="decimal-pad" suffix="g" />
        <Field label="Calories" value={kcal} onChange={setKcal} keyboard="decimal-pad" suffix="kcal" />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Protein" value={protein} onChange={setProtein} keyboard="decimal-pad" suffix="g" />
        <Field label="Carbs" value={carbs} onChange={setCarbs} keyboard="decimal-pad" suffix="g" />
        <Field label="Fat" value={fat} onChange={setFat} keyboard="decimal-pad" suffix="g" />
      </View>
      <T size={11} color={C.muted}>Copy the values from the nutrition label on the pack.</T>
      <Button title="Add to diary" icon="check" disabled={!valid}
        onPress={() => onAdd({ name: name.trim(), grams: opt(grams), kcal: Math.round(num(kcal)), proteinG: opt(protein), carbsG: opt(carbs), fatG: opt(fat), fiberG: 0 })} />
    </Animated.View>
  );
}
