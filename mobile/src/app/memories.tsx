import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { FoodThumb } from '@/components/FoodThumb';
import { Glyph } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { Card, IconButton, Label, T } from '@/components/ui';
import { fmt, sumMeals, todayKey } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import type { MealEntry } from '@/lib/types';
import { C } from '@/theme/tokens';

/** Your week as a wall of what you actually ate: your own snaps first, logged foods after. */
export default function Memories() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const [weeks, setWeeks] = useState(0);
  const inner = Math.min(width, 560) - 36;
  const cell = (inner - 2 * 8) / 3;

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - weeks * 7 - i);
    const key = todayKey(d);
    const meals = state.meals.filter((m) => todayKey(new Date(m.at)) === key).sort((a, b) => a.at.localeCompare(b.at));
    return { d, key, meals };
  }).filter((x) => x.meals.length > 0);
  const photos = days.reduce((n, x) => n + x.meals.filter((m) => m.photoUri).length, 0);
  const label = weeks === 0 ? 'This week' : weeks === 1 ? 'Last week' : `${weeks} weeks ago`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="diary" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Food diary</Label><T w="extrabold" size={26}>Food memories</T></View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton name="back" label="Earlier week" size={38} onPress={() => { tick(); setWeeks((w) => w + 1); }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T w="extrabold" size={15}>{label}</T>
            <T size={11} color={C.muted}>{photos} photo{photos === 1 ? '' : 's'} · {days.length} day{days.length === 1 ? '' : 's'} logged</T>
          </View>
          <View style={{ opacity: weeks === 0 ? 0.3 : 1, transform: [{ rotate: '180deg' }] }}>
            <IconButton name="back" label="Later week" size={38} onPress={() => { if (weeks > 0) { tick(); setWeeks((w) => w - 1); } }} />
          </View>
        </View>

        {days.length === 0 && (
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
            <Glyph name="lens" size={44} color={C.muted} />
            <T w="extrabold" size={17}>Nothing logged {weeks === 0 ? 'yet this week' : 'that week'}</T>
            <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Snap your meals and they show up here as a photo diary.</T>
            {weeks === 0 && (
              <PressScale onPress={() => router.push('/snap')} style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.inverse, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="camera" size={17} color={C.lime} /><T w="extrabold" size={13} color="#fff">Snap a meal</T>
              </PressScale>
            )}
          </Card>
        )}

        {days.map(({ d, key, meals }, i) => (
          <Appear key={key} index={i} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <T w="extrabold" size={15}>{d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</T>
              <T w="bold" size={12} color={C.muted}>{fmt(sumMeals(meals).kcal)} kcal</T>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {meals.map((m) => <Tile key={m.id} m={m} size={cell} />)}
            </View>
          </Appear>
        ))}
      </ScrollView>
    </View>
  );
}

function Tile({ m, size }: { m: MealEntry; size: number }) {
  const name = m.items.map((i) => i.name).join(', ');
  const time = new Date(m.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return (
    <Pressable onPress={() => router.push(`/meal/${m.id}` as Href)} accessibilityRole="button" accessibilityLabel={`${m.mealType} at ${time}: ${name}`}
      style={{ width: size, height: size * 1.2, borderRadius: 18, overflow: 'hidden', backgroundColor: C.card }}>
      {m.photoUri ? (
        <Image source={{ uri: m.photoUri }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={200} />
      ) : (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 38, alignItems: 'center', justifyContent: 'center' }}>
          <FoodThumb name={m.items[0]?.name ?? ''} size={size * 0.6} radius={size * 0.18} />
        </View>
      )}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 7, backgroundColor: m.photoUri ? 'rgba(0,0,0,0.42)' : 'transparent' }}>
        <T w="bold" size={10} color={m.photoUri ? '#fff' : C.ink} numberOfLines={1}>{name}</T>
        <T w="semibold" size={9} color={m.photoUri ? '#E3E5E8' : C.muted}>{time} · {fmt(sumMeals([m]).kcal)} kcal</T>
      </View>
      {m.photoUri && (
        <View style={{ position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={11} color={C.onLime} />
        </View>
      )}
    </Pressable>
  );
}
