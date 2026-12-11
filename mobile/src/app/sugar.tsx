import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { FoodThumb } from '@/components/FoodThumb';
import { GlyphTile } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, tick } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { Card, IconButton, Label, T } from '@/components/ui';
import { todayKey } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { sugarColor, SUGAR_IDEAL_G, SUGAR_MAX_G, sugarDay, sugarWeek, SWAPS, TSP_G } from '@/lib/sugar';
import { C } from '@/theme/tokens';

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export default function Sugar() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const tsp = state.chaiSugarTsp;
  const day = sugarDay(state.meals, todayKey(), tsp);
  const week = sugarWeek(state.meals, tsp);
  const logged = week.filter((d) => state.meals.some((m) => m.date === d.key));
  const avg = logged.length ? Math.round(logged.reduce((a, d) => a + d.sugar, 0) / logged.length) : 0;
  const maxBar = Math.max(SUGAR_MAX_G + 10, ...week.map((d) => d.sugar));
  const lateCup = day.lastCup && new Date(day.lastCup).getHours() >= 16;
  const color = sugarColor(day.sugar);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="today" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Hidden sugar</Label><T w="extrabold" size={26}>Chai & sugar</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ padding: 18, gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              <Ring size={132} stroke={13} progress={day.sugar / SUGAR_IDEAL_G} color={color} track="rgba(255,255,255,0.09)">
                <T w="extrabold" size={32} color="#fff">{day.sugar}</T>
                <T w="bold" size={11} color="#A9AEB6">g of {SUGAR_IDEAL_G} g</T>
              </Ring>
              <View style={{ flex: 1, gap: 8 }}>
                <T w="extrabold" size={17} color="#fff">
                  {day.sugar === 0 ? 'No added sugar yet' : day.sugar <= SUGAR_IDEAL_G ? 'Within the ideal limit' : day.sugar <= SUGAR_MAX_G ? 'Over the ideal limit' : 'Well over the limit'}
                </T>
                <T size={12} color="#C9CDD2" style={{ lineHeight: 17 }}>
                  About {Math.round(day.sugar / TSP_G)} teaspoons, {day.sugar * 4} kcal. The WHO suggests under {SUGAR_IDEAL_G} g a day, and no more than {SUGAR_MAX_G} g.
                </T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, paddingVertical: 10 }}>
              {[['Cups today', `${day.cups}`], ['Caffeine', `${day.caffeine} mg`], ['Last cup', day.lastCup ? clock(day.lastCup) : '—']].map(([l, v], i) => (
                <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
                  <T w="extrabold" size={17} color={l === 'Last cup' && lateCup ? '#FFB37A' : '#fff'}>{v}</T>
                  <T w="semibold" size={10} color="#A9AEB6">{l}</T>
                </View>
              ))}
            </View>
            {lateCup && <T size={12} color="#FFB37A">A cup after 4 pm can keep caffeine in your body at bedtime. Try your last one before 3 pm.</T>}
          </Card>
        </Appear>

        <Appear index={1}>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <GlyphTile name="cup" size={40} tint="#F3E3C3" ink="#7A4E14" />
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={14}>Sugar in your chai</T>
                <T size={12} color={C.muted}>Teaspoons in one cup of chai or coffee</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg, borderRadius: 14, padding: 8 }}>
              <IconButton name="minus" label="One teaspoon less" size={38} onPress={() => { tick(); dispatch({ type: 'chaiSugar', tsp: tsp - 0.5 }); }} />
              <View style={{ flex: 1, alignItems: 'center' }}>
                <T w="extrabold" size={20}>{tsp === 0 ? 'No sugar' : `${tsp} tsp`}</T>
                <T size={11} color={C.muted}>{tsp * TSP_G} g a cup</T>
              </View>
              <IconButton name="plus" label="One teaspoon more" size={38} onPress={() => { tick(); dispatch({ type: 'chaiSugar', tsp: tsp + 0.5 }); }} />
            </View>
          </Card>
        </Appear>

        <Appear index={2}>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <T w="extrabold" size={15}>This week</T>
              <T w="bold" size={12} color={C.muted}>{logged.length ? `${avg} g a day on average` : 'No meals logged'}</T>
            </View>
            <View style={{ height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              {week.map((d, i) => (
                <View key={d.key} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <T w="bold" size={9} color={C.muted}>{d.sugar || ''}</T>
                  <View style={{ width: '100%', height: Math.max(4, (d.sugar / maxBar) * 86), borderRadius: 6, backgroundColor: d.sugar ? sugarColor(d.sugar) : C.track }} />
                  <T w={i === 6 ? 'extrabold' : 'semibold'} size={10} color={i === 6 ? C.ink : C.muted}>{i === 6 ? 'Today' : d.d.toLocaleDateString('en-IN', { weekday: 'narrow' })}</T>
                </View>
              ))}
            </View>
          </Card>
        </Appear>

        {day.items.length > 0 && (
          <Appear index={3}>
            <Card style={{ gap: 10 }}>
              <T w="extrabold" size={15}>Where it came from today</T>
              {day.items.map((x, i) => (
                <View key={`${x.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <FoodThumb name={x.name} size={34} radius={10} />
                  <View style={{ flex: 1 }}>
                    <T w="bold" size={13} numberOfLines={1}>{x.name}</T>
                    <T size={11} color={C.muted}>{clock(x.at)}</T>
                  </View>
                  <T w="extrabold" size={14}>{Math.round(x.sugar)} g</T>
                </View>
              ))}
            </Card>
          </Appear>
        )}

        <Appear index={4}>
          <Card style={{ gap: 12 }}>
            <T w="extrabold" size={15}>Easy swaps</T>
            {SWAPS.map(([t, b]) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
                <Icon name="leaf" size={18} color={C.good} />
                <View style={{ flex: 1 }}>
                  <T w="bold" size={13}>{t}</T>
                  <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{b}</T>
                </View>
              </View>
            ))}
          </Card>
        </Appear>
        <T size={11} color={C.muted} style={{ lineHeight: 16, paddingHorizontal: 4 }}>
          Added sugar is estimated from the type of food; fruit and plain milk are not counted. Name a drink “no sugar” when logging it to leave it out.
        </T>
      </ScrollView>
    </View>
  );
}
