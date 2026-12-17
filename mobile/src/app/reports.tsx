// Week, month and year summaries, with a day-by-day (or month-by-month) log underneath.
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G } from 'react-native-svg';
import { CountUp } from '@/components/CountUp';
import { Icon } from '@/components/Icon';
import { Appear, tick } from '@/components/Motion';
import { AdSlot } from '@/components/AdSlot';
import { ProCard } from '@/components/ProGate';
import { Card, IconButton, Label, T } from '@/components/ui';
import { FoodThumb } from '@/components/FoodThumb';
import { Glyph, GlyphTile, MealIcon, type GlyphName } from '@/components/Glyphs';
import { fmt } from '@/lib/nutrition';
import { summarize, type Bucket, type Period } from '@/lib/reports';
import { locked } from '@/lib/pro';
import { useStore } from '@/lib/store';
import type { MealType } from '@/lib/types';
import { C } from '@/theme/tokens';

const TABS: { id: Period; label: string }[] = [{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'year', label: 'Year' }];
const MEAL_COLOR: Record<MealType, string> = { Breakfast: '#F5C542', Lunch: '#9DB52A', Snacks: C.orange, Dinner: '#5A9BD8' };
const hm = (m: number) => `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`;

export default function Reports() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const [period, setPeriod] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const shut = period !== 'week' && locked(state);
  const r = summarize(state, period, offset);
  const prev = summarize(state, period, offset + 1);
  const diff = prev.daysLogged && r.daysLogged ? r.avgKcal - prev.avgKcal : null;
  const pick = (p: Period) => { tick(); setPeriod(p); setOffset(0); setOpen(null); };

  // The tab highlight slides between Week, Month and Year.
  const tabW = (Math.min(width, 560) - 36 - 8) / 3;
  const x = useSharedValue(0);
  useEffect(() => { x.set(withTiming(TABS.findIndex((t) => t.id === period) * tabW, { duration: 260, easing: Easing.out(Easing.cubic) })); }, [period, tabW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const splitTotal = Object.values(r.split).reduce((a, b) => a + b, 0);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 32, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Reports</Label><T w="extrabold" size={26}>Your summary</T></View>
          <IconButton name="trophy" label="Achievements" tone="ink" onPress={() => router.push('/achievements' as Href)} />
        </View>

        <View style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 22, padding: 4 }}>
          <Animated.View style={[{ position: 'absolute', top: 4, left: 4, width: tabW, height: 40, borderRadius: 18, backgroundColor: C.inverse }, pill]} />
          {TABS.map((t) => (
            <Pressable key={t.id} onPress={() => pick(t.id)} accessibilityRole="tab" accessibilityState={{ selected: t.id === period }}
              style={{ width: tabW, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <T w="extrabold" size={13} color={t.id === period ? C.lime : C.ink}>{t.label}</T>
            </Pressable>
          ))}
        </View>

        {shut ? <ProCard feature="reports" /> : (<>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton name="back" label={`Previous ${period}`} size={38} onPress={() => { tick(); setOffset((o) => o + 1); }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T w="extrabold" size={16}>{r.label}</T>
            <T w="semibold" size={11} color={C.muted}>{offset === 0 ? `This ${period}` : `${offset} ${period}${offset > 1 ? 's' : ''} ago`}</T>
          </View>
          <View style={{ opacity: offset === 0 ? 0.3 : 1 }}>
            <IconButton name="chevron" label={`Next ${period}`} size={38} onPress={() => { if (offset > 0) { tick(); setOffset((o) => o - 1); } }} />
          </View>
        </View>

        <Appear key={`${period}${offset}a`} index={0}>
          <Card tone="ink" style={{ gap: 14, padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View>
                <Label color="#A9AEB6">Average a day</Label>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                  <CountUp w="extrabold" size={38} color="#fff" value={r.avgKcal} format={fmt} />
                  <T w="bold" size={13} color="#A9AEB6">kcal</T>
                </View>
              </View>
              {diff != null && (
                <View style={{ backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}>
                  <T w="extrabold" size={12} color={diff <= 0 ? '#5BE39A' : '#FFB067'}>{diff > 0 ? '▲' : '▼'} {fmt(Math.abs(diff))} vs last {period}</T>
                </View>
              )}
            </View>
            <PeriodBars buckets={r.buckets} goal={r.target.kcal} height={period === 'month' ? 110 : 120} />
            <View style={{ flexDirection: 'row' }}>
              {[
                ['Days logged', `${r.daysLogged}/${r.daysElapsed}`],
                ['On target', `${r.onTarget} days`],
                ['Entries', `${r.entries}`],
              ].map(([k, v]) => (
                <View key={k} style={{ flex: 1 }}>
                  <T w="extrabold" size={18} color={C.lime}>{v}</T>
                  <T w="semibold" size={11} color="#A9AEB6">{k}</T>
                </View>
              ))}
            </View>
          </Card>
        </Appear>

        <Appear key={`${period}${offset}b`} index={1} style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <Label style={{ alignSelf: 'flex-start' }}>Macros a day</Label>
            <MacroDonut p={r.avgProtein} c={r.avgCarbs} f={r.avgFat} />
            <View style={{ alignSelf: 'stretch', gap: 3 }}>
              {[['Protein', r.avgProtein, r.target.proteinG, '#9DB52A'], ['Carbs', r.avgCarbs, r.target.carbsG, '#5A9BD8'], ['Fat', r.avgFat, r.target.fatG, C.orange]].map(([l, v, m, c]) => (
                <View key={l as string} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c as string }} />
                  <T w="bold" size={11} style={{ flex: 1 }}>{l}</T>
                  <T w="semibold" size={11} color={C.muted}>{Math.round(v as number)}/{m as number} g</T>
                </View>
              ))}
            </View>
          </Card>
          <View style={{ flex: 1, gap: 12 }}>
            <MiniStat glyph="steps" ink="#2C5E86" label="Steps a day" value={r.steps.avg ? fmt(r.steps.avg) : '—'} note={r.steps.best ? `best ${fmt(r.steps.best)}` : 'Connect a band'} tone={C.sky} />
            <MiniStat glyph="moon" ink="#4B3C99" label="Sleep a night" value={r.sleepAvg ? hm(r.sleepAvg) : '—'} note={r.sleepAvg ? (r.sleepAvg >= 420 ? 'well rested' : 'aim for 7h+') : 'From your band'} tone="#EDE7FF" />
            <MiniStat glyph="drop" ink="#1F6E9C" label="Water a day" value={r.waterAvg ? `${(r.waterAvg / 1000).toFixed(1)} L` : '—'} note={`goal ${(state.profile.waterGoalMl / 1000).toFixed(1)} L`} tone="#E3F2FB" />
          </View>
        </Appear>

        {(r.weight || splitTotal > 0) && (
          <Appear key={`${period}${offset}c`} index={2}>
            <Card style={{ gap: 12 }}>
              {splitTotal > 0 && (
                <>
                  <Label>Where the calories came from</Label>
                  <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2 }}>
                    {(Object.keys(r.split) as MealType[]).filter((k) => r.split[k] > 0).map((k) => (
                      <GrowSeg key={k} flex={r.split[k] / splitTotal} color={MEAL_COLOR[k]} />
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
                    {(Object.keys(r.split) as MealType[]).map((k) => (
                      <View key={k} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <MealIcon meal={k} size={30} />
                        <View>
                          <T w="bold" size={12}>{k}</T>
                          <T w="semibold" size={11} color={C.muted}>{Math.round((r.split[k] / splitTotal) * 100)}% · {fmt(Math.round(r.split[k]))} kcal</T>
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}
              {r.weight && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: splitTotal > 0 ? 1 : 0, borderTopColor: C.line, paddingTop: splitTotal > 0 ? 12 : 0 }}>
                  <GlyphTile name="scale" size={30} tint="#E9EDF2" ink="#3C4652" />
                  <T w="bold" size={13} style={{ flex: 1 }}>Weight {r.weight.first} → {r.weight.last} kg</T>
                  <T w="extrabold" size={13} color={r.weight.change < 0 ? C.good : r.weight.change > 0 ? C.warn : C.muted}>{r.weight.change > 0 ? '+' : ''}{r.weight.change.toFixed(1)} kg</T>
                </View>
              )}
            </Card>
          </Appear>
        )}

        {r.topFoods.length > 0 && (
          <Appear key={`${period}${offset}d`} index={3}>
            <Card style={{ gap: 10 }}>
              <Label>Most eaten</Label>
              {r.topFoods.map((f, i) => (
                <View key={f.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <T w="extrabold" size={12} color={C.muted} style={{ width: 14 }}>{i + 1}</T>
                  <FoodThumb name={f.name} size={38} radius={12} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T w="bold" size={13} numberOfLines={1}>{f.name}</T>
                    <View style={{ height: 5, borderRadius: 3, backgroundColor: C.track }}>
                      <GrowWidth pct={f.n / r.topFoods[0].n} color={C.ink} delay={i * 80} />
                    </View>
                  </View>
                  <T w="extrabold" size={13}>{f.n}×</T>
                </View>
              ))}
            </Card>
          </Appear>
        )}

        <T w="extrabold" size={18} style={{ marginTop: 6 }}>{period === 'year' ? 'Month by month' : 'Day by day'}</T>
        {period === 'year' ? (
          r.months.length ? r.months.map((m, i) => (
            <Appear key={`${r.label}${m.key}`} index={i}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
                  <Glyph color={C.onLime} name="calendar" size={22} />
                </View>
                <View style={{ flex: 1 }}>
                  <T w="extrabold" size={14}>{m.label}</T>
                  <T size={11} color={C.muted}>{m.days} days logged · {m.meals} entries</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T w="extrabold" size={15}>{fmt(m.kcal)}</T>
                  <T size={10} color={C.muted}>kcal a day</T>
                </View>
              </Card>
            </Appear>
          )) : <Empty text={`Nothing logged in ${r.label} yet.`} />
        ) : r.logs.length ? (
          <Card style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
            {r.logs.map((l, i) => {
              const expanded = open === l.key;
              const pct = Math.min(1, l.kcal / r.target.kcal);
              return (
                <View key={l.key} style={{ borderBottomWidth: i === r.logs.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
                  <Pressable onPress={() => { tick(); setOpen(expanded ? null : l.key); }} accessibilityRole="button" accessibilityState={{ expanded }}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? C.bg : 'transparent' })}>
                    <View style={{ width: 44, alignItems: 'center' }}>
                      <T w="bold" size={10} color={C.muted}>{l.date.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase()}</T>
                      <T w="extrabold" size={18}>{l.date.getDate()}</T>
                    </View>
                    <View style={{ flex: 1, gap: 5 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <T w="bold" size={13}>{l.meals.length ? `${fmt(l.kcal)} kcal` : 'Nothing logged'}</T>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {l.steps != null && <><Glyph name="steps" size={12} color={C.muted} /><T size={11} color={C.muted}>{fmt(l.steps)}</T></>}
                          {l.waterMl > 0 && <><Glyph name="drop" size={12} color={C.muted} /><T size={11} color={C.muted}>{(l.waterMl / 1000).toFixed(1)} L</T></>}
                        </View>
                      </View>
                      <View style={{ height: 5, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden' }}>
                        <View style={{ width: `${pct * 100}%`, height: 5, backgroundColor: l.kcal > r.target.kcal * 1.1 ? C.orange : l.kcal >= r.target.kcal * 0.85 ? C.good : C.ink }} />
                      </View>
                      {l.meals.length > 0 && !expanded && (
                        <View style={{ flexDirection: 'row', gap: 4 }}>
                          {l.meals.flatMap((m) => m.items).slice(0, 7).map((it, k) => <FoodThumb key={k} name={it.name} size={22} radius={6} />)}
                        </View>
                      )}
                    </View>
                    {l.meals.length > 0 && <Icon name={expanded ? 'minus' : 'plus'} size={16} color={C.muted} />}
                  </Pressable>
                  {expanded && l.meals.map((m) => m.items.map((it, k) => (
                    <Pressable key={`${m.id}${k}`} onPress={() => router.push(`/meal/${m.id}` as Href)}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 72, paddingRight: 16, paddingVertical: 8, backgroundColor: pressed ? C.bg : 'transparent' })}>
                      <FoodThumb name={it.name} size={30} radius={9} />
                      <View style={{ flex: 1 }}>
                        <T w="bold" size={12} numberOfLines={1}>{it.name}</T>
                        <T size={10} color={C.muted}>{m.mealType} · {new Date(m.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</T>
                      </View>
                      <T w="extrabold" size={12}>{fmt(it.kcal)}</T>
                    </Pressable>
                  )))}
                </View>
              );
            })}
          </Card>
        ) : <Empty text="This period hasn't started yet." />}
        {period === 'week' && <AdSlot />}
        </>)}
      </ScrollView>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
      <Glyph name="bars" size={40} color={C.muted} />
      <T w="semibold" size={13} color={C.muted}>{text}</T>
    </Card>
  );
}

function MiniStat({ glyph, ink, label, value, note, tone }: { glyph: GlyphName; ink: string; label: string; value: string; note: string; tone: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={glyph} size={21} color={ink} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="semibold" size={10} color={C.muted} numberOfLines={1}>{label}</T>
        <T w="extrabold" size={15} numberOfLines={1}>{value}</T>
        <T w="semibold" size={10} color={C.muted} numberOfLines={1}>{note}</T>
      </View>
    </View>
  );
}

/** Bars for each day (or month), rising in one after another, with a dashed goal line. */
function PeriodBars({ buckets, goal, height }: { buckets: Bucket[]; goal: number; height: number }) {
  const peak = Math.max(goal * 1.15, ...buckets.map((b) => b.value), 1);
  const gap = buckets.length > 12 ? 2 : 6;
  return (
    <View>
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: `${(goal / peak) * 100}%`, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#5E636B' }} />
        {buckets.map((b, i) => (
          <View key={b.key} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
            <GrowBar pct={b.value ? Math.max(3, (b.value / peak) * 100) : 2} delay={i * (buckets.length > 12 ? 15 : 45)}
              color={b.future ? '#22252A' : b.highlight ? C.lime : b.value > goal * 1.1 ? C.orange : b.value ? '#E9ECEF' : 'rgba(255,255,255,0.09)'} radius={buckets.length > 12 ? 3 : 7} />
          </View>
        ))}
      </View>
      {buckets.length > 12 ? (
        // Too many days for a label under each bar: show a few, spread across.
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          {buckets.filter((b) => b.label).map((b) => <T key={b.key} w="bold" size={10} color={b.highlight ? C.lime : '#6B7079'}>{b.label}</T>)}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap, marginTop: 6 }}>
          {buckets.map((b) => <T key={b.key} w="bold" size={10} color={b.highlight ? C.lime : '#6B7079'} style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{b.label}</T>)}
        </View>
      )}
    </View>
  );
}

function GrowBar({ pct, color, delay, radius }: { pct: number; color: string; delay: number; radius: number }) {
  const h = useSharedValue(0);
  useEffect(() => { h.set(withDelay(delay, withTiming(pct, { duration: 520, easing: Easing.out(Easing.cubic) }))); }, [h, pct, delay]);
  const a = useAnimatedStyle(() => ({ height: `${h.value}%` }));
  return <Animated.View style={[{ borderRadius: radius, backgroundColor: color }, a]} />;
}

function GrowWidth({ pct, color, delay }: { pct: number; color: string; delay: number }) {
  const w = useSharedValue(0);
  useEffect(() => { w.set(withDelay(delay, withTiming(pct * 100, { duration: 700 }))); }, [w, pct, delay]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: color }, a]} />;
}

function GrowSeg({ flex, color }: { flex: number; color: string }) {
  const f = useSharedValue(0);
  useEffect(() => { f.set(withTiming(flex, { duration: 700 })); }, [f, flex]);
  const a = useAnimatedStyle(() => ({ flex: f.value }));
  return <Animated.View style={[{ backgroundColor: color }, a]} />;
}

/** Calories from protein, carbs and fat as a ring. */
function MacroDonut({ p, c, f }: { p: number; c: number; f: number }) {
  const kc = [p * 4, c * 4, f * 9];
  const total = kc.reduce((a, b) => a + b, 0);
  const size = 104, r = 40, circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.track} strokeWidth={14} fill="none" />
        <G rotation={-90} origin={`${size / 2},${size / 2}`}>
          {total > 0 && kc.map((v, i) => {
            const len = (v / total) * circ;
            const el = <Circle key={i} cx={size / 2} cy={size / 2} r={r} stroke={['#9DB52A', '#5A9BD8', C.orange][i]} strokeWidth={14} fill="none"
              strokeDasharray={[Math.max(0, len - 2), circ]} strokeDashoffset={-acc} />;
            acc += len;
            return el;
          })}
        </G>
      </Svg>
      <T w="extrabold" size={15}>{total ? `${Math.round((kc[0] / total) * 100)}%` : '—'}</T>
      <T size={9} color={C.muted}>protein</T>
    </View>
  );
}
