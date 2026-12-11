// Sleep: last night's score, stages, overnight vitals and advice, plus the week.
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Backdrop } from '@/components/Art';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { CountUp } from '@/components/CountUp';
import { Glyph, GlyphTile, type GlyphName } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { Card, IconButton, Label, T } from '@/components/ui';
import { appName } from '@/lib/healthLabels';
import { analyze, clockOf, hm, lastNights, scoreColor, SLEEP_GOAL_MIN, sleepTips, STAGE_META, weekSummary } from '@/lib/sleep';
import { useStore } from '@/lib/store';
import type { SleepNight } from '@/lib/types';
import { useHealthSync } from '@/lib/useHealthSync';
import { C, F, isDark } from '@/theme/tokens';

const NIGHT = '#141A33';
const NIGHT_2 = '#232B4D';
const TONE_ = () => (isDark()
  ? { good: { bg: `${C.good}22`, fg: C.good, icon: 'check' as const }, tip: { bg: '#8FA2FF1F', fg: '#B9C4FF', icon: 'spark' as const }, warn: { bg: `${C.warn}22`, fg: C.warn, icon: 'flame' as const } }
  : { good: { bg: '#E3F5EA', fg: C.good, icon: 'check' as const }, tip: { bg: '#E8ECFB', fg: '#3E4C8A', icon: 'spark' as const }, warn: { bg: '#FDE7DC', fg: C.warn, icon: 'flame' as const } });
const FEEL = ['Exhausted', 'Tired', 'Okay', 'Rested', 'Great'];

/** A simple face whose mouth curves from a frown (1) to a big smile (5). */
function Face({ level, size = 28, color }: { level: number; size?: number; color: string }) {
  const curve = (level - 3) * 2.2; // -4.4 … 4.4
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} fill="none" />
      <Circle cx="9" cy="10" r="1.2" fill={color} />
      <Circle cx="15" cy="10" r="1.2" fill={color} />
      <Path d={`M8 ${15.5 - curve / 3} Q12 ${15.5 + curve / 1.4} 16 ${15.5 - curve / 3}`} stroke={color} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export default function Sleep() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const { connected, sync, syncing } = useHealthSync();
  const week = lastNights(state.sleep, 7);
  const withData = week.filter((w) => w.night);
  const [picked, setPicked] = useState<string | null>(null);
  const sel = week.find((w) => w.key === picked && w.night) ?? withData.at(-1);
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const nightsSorted = Object.values(state.sleep).sort((a, b) => a.date.localeCompare(b.date));
  const summary = weekSummary(withData.map((w) => w.night!));
  const inner = Math.min(width, 560) - 36;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="sleep" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 32, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Health</Label><T w="extrabold" size={26}>Sleep</T></View>
          {connected && <IconButton name="refresh" label={syncing ? 'Syncing' : 'Sync band'} tone="ink" onPress={sync} />}
        </View>

        {/* The last 7 nights: tap one to look at it. */}
        <WeekChart week={week} sel={sel?.key} nightsSorted={nightsSorted} width={inner}
          onPick={(w) => { tick(); if (w.night) setPicked(w.key); else setEditing(w.key); }} />

        {sel?.night ? (
          <NightView key={sel.key} night={sel.night} recent={nightsSorted.filter((n) => n.date <= sel.key)} inner={inner}
            onRate={(r) => dispatch({ type: 'sleepSet', night: { ...sel.night!, rating: r } })}
            onEdit={() => setEditing(sel.key)} onRemove={() => setRemoving(true)} />
        ) : (
          <Appear index={0}>
            <Card style={{ backgroundColor: NIGHT, alignItems: 'center', gap: 10, paddingVertical: 26 }}>
              <Glyph name="moon" size={58} color="#C9D2FF" />
              <T w="extrabold" size={20} color="#fff">No sleep recorded yet</T>
              <T size={13} color="#AEB6D9" style={{ textAlign: 'center', lineHeight: 19 }}>
                {connected ? 'Wear your band to bed and sync in the morning. Without a band, Mohitly estimates your night from when your phone goes still.' : 'Connect your band in Devices to get sleep stages, or log a night yourself.'}
              </T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {!connected && <PressScale onPress={() => router.push('/devices' as Href)} style={pill('#D6F35B')}><T w="extrabold" size={13}>Connect band</T></PressScale>}
                <PressScale onPress={() => setEditing(week[6].key)} style={pill(NIGHT_2)}><T w="extrabold" size={13} color="#fff">Log last night</T></PressScale>
              </View>
            </Card>
          </Appear>
        )}

        {withData.length >= 2 && (
          <Appear index={6}>
            <Card style={{ gap: 12 }}>
              <Label>This week</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
                {[
                  ['Average sleep', hm(summary.avgAsleep)],
                  ['Average score', `${summary.avgScore}`],
                  ['Sleep owed', summary.debt > 30 ? hm(summary.debt) : 'None'],
                  ['Usual bedtime', summary.bedtime],
                  ['Usual wake-up', summary.wake],
                  ['Regularity', summary.consistency == null ? '—' : summary.consistency <= 30 ? 'Steady' : summary.consistency <= 60 ? 'Fair' : 'Irregular'],
                ].map(([k, v]) => (
                  <View key={k} style={{ width: '33.3%' }}>
                    <T w="extrabold" size={16}>{v}</T>
                    <T w="semibold" size={10} color={C.muted}>{k}</T>
                  </View>
                ))}
              </View>
              <T size={11} color={C.muted} style={{ lineHeight: 16 }}>
                Sleep owed is how far the week fell short of 8 hours a night. Paying it back slowly, with 30 to 60 minutes more a night, works better than one long lie-in.
              </T>
            </Card>
          </Appear>
        )}

        <Appear index={7}>
          <Card style={{ gap: 10 }}>
            <T w="extrabold" size={15}>Where sleep data comes from</T>
            {[
              ['devices', 'Your band', 'Sleep stages, heart rate and oxygen through the night, from the band’s app (Zepp, Samsung Health, Fitbit…) via Health Connect. The most accurate.'],
              ['phone', 'Your phone', 'On nights without a band, Mohitly estimates sleep from when your phone stopped counting steps and wasn’t used. Times only, no stages.'],
              ['pen', 'You', 'Log or correct a night yourself by tapping an empty day above, or Edit times.'],
            ].map(([e, t, b]) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
                <GlyphTile name={e as GlyphName} size={34} tint="#ECE7FF" ink="#4B3C99" />
                <View style={{ flex: 1 }}><T w="bold" size={13}>{t}</T><T size={12} color={C.muted} style={{ lineHeight: 17 }}>{b}</T></View>
              </View>
            ))}
          </Card>
        </Appear>
      </ScrollView>

      {editing && <SleepEditor date={editing} existing={state.sleep[editing]} onClose={() => setEditing(null)}
        onSave={(n) => { dispatch({ type: 'sleepSet', night: n }); setPicked(n.date); setEditing(null); }} />}

      <ConfirmSheet visible={removing} title="Remove this night?"
        subtitle={sel?.night ? `${sel.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })} · ${hm(analyze(sel.night, []).asleep)}` : ''}
        impacts={[
          { icon: 'chart', text: 'Your weekly averages, sleep owed and regularity are worked out again without it.' },
          { icon: 'refresh', text: sel?.night?.source === 'band' ? 'The band record stays in Health Connect and comes back on the next sync.' : 'You can log the night again any time.' },
          { icon: 'trophy', tone: 'good', text: 'Badges you have already earned stay earned.' },
        ]}
        confirm="Remove" onClose={() => setRemoving(false)} onConfirm={() => { if (sel) dispatch({ type: 'sleepRemove', date: sel.key }); setPicked(null); }} />
    </View>
  );
}

const pill = (bg: string) => ({ height: 42, paddingHorizontal: 16, borderRadius: 21, backgroundColor: bg, alignItems: 'center' as const, justifyContent: 'center' as const });

function NightView({ night, recent, inner, onRate, onEdit, onRemove }: { night: SleepNight; recent: SleepNight[]; inner: number; onRate: (r: number) => void; onEdit: () => void; onRemove: () => void }) {
  const { state } = useStore();
  const a = analyze(night, recent);
  const tips = sleepTips(night, a, recent, state.meals);
  const src = night.source === 'band' ? `${night.sourcePkg ? appName(night.sourcePkg) : 'Band'}` : night.source === 'phone' ? 'Estimated from phone' : 'Logged by you';
  const metrics: [GlyphName, string, string, string, string][] = [
    ['moon', 'Time in bed', hm(a.inBed), '#ECE7FF', '#4B3C99'],
    ['trend', 'Efficiency', a.efficiency != null ? `${Math.round(a.efficiency * 100)}%` : '—', '#E5F5A6', '#4D5C0E'],
    ['bars', 'Woke up', night.stages ? `${a.wakeUps}×` : '—', '#FFE7D6', '#A33A12'],
    ['heart', 'Lowest HR', night.minHr ? `${night.minHr} bpm` : '—', '#FFE0E6', '#C2264B'],
    ['pulse', 'Average HR', night.avgHr ? `${night.avgHr} bpm` : '—', '#FFE0E6', '#C2264B'],
    ['lungs', 'Blood oxygen', night.spo2 ? `${night.spo2}%` : '—', '#DFF1FB', '#1F6E9C'],
  ];

  return (
    <>
      <Appear index={0}>
        <Card style={{ backgroundColor: NIGHT, padding: 18, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Ring size={124} stroke={12} progress={a.score / 100} color={scoreColor(a.score)} track={NIGHT_2}>
              <CountUp w="extrabold" size={34} color="#fff" value={a.score} />
              <T w="bold" size={11} color="#AEB6D9">{a.label}</T>
            </Ring>
            <View style={{ flex: 1, gap: 6 }}>
              <T w="semibold" size={12} color="#AEB6D9">{new Date(`${night.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</T>
              <T w="extrabold" size={28} color="#fff">{hm(a.asleep)}</T>
              <T w="semibold" size={12} color="#AEB6D9">asleep · goal {hm(SLEEP_GOAL_MIN)}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Icon name="moon" size={14} color="#C9D2FF" />
                <T w="bold" size={12} color="#fff">{clockOf(night.start)}</T>
                <T size={12} color="#6E78A8"> – </T>
                <Icon name="sun" size={14} color="#FFD866" />
                <T w="bold" size={12} color="#fff">{clockOf(night.end)}</T>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: NIGHT_2, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Glyph name={night.source === 'band' ? 'devices' : night.source === 'phone' ? 'steps' : 'calendar'} size={14} color="#AEB6D9" />
            <T w="bold" size={11} color="#AEB6D9">{src}</T>
          </View>
          {night.stages?.length ? <Hypnogram night={night} width={inner - 36} /> : <Timeline night={night} width={inner - 36} />}
        </Card>
      </Appear>

      {a.detailed && (
        <Appear index={1}>
          <Card style={{ gap: 12 }}>
            <Label>Sleep stages</Label>
            <StageBreakdown a={a} />
          </Card>
        </Appear>
      )}

      <Appear index={2} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {metrics.map(([g, k, v, tint, ink]) => (
          <View key={k} style={{ width: (inner - 20) / 3, backgroundColor: C.card, borderRadius: 18, padding: 12, gap: 6 }}>
            <GlyphTile name={g} size={30} tint={tint} ink={ink} />
            <T w="extrabold" size={15} numberOfLines={1}>{v}</T>
            <T w="semibold" size={10} color={C.muted} numberOfLines={1}>{k}</T>
          </View>
        ))}
      </Appear>

      <Appear index={3}>
        <Card style={{ gap: 10 }}>
          <T w="extrabold" size={15}>How rested do you feel?</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {FEEL.map((f, i) => {
              const on = night.rating === i + 1;
              return (
                <PressScale key={f} onPress={() => onRate(i + 1)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={f}
                  style={{ alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.lime : C.bg }}>
                    <Face level={i + 1} color={on ? C.onLime : C.muted} />
                  </View>
                  <T w={on ? 'extrabold' : 'semibold'} size={9} color={on ? C.ink : C.muted}>{f}</T>
                </PressScale>
              );
            })}
          </View>
          {night.rating ? <T size={11} color={C.muted}>{night.rating >= 4 ? 'Good to hear. Your score agrees.' : a.score >= 70 ? 'Your numbers look fine, but feeling tired can also come from stress, diet or a late meal.' : 'Your score is low too. See the notes below.'}</T> : null}
        </Card>
      </Appear>

      <Appear index={4}><T w="extrabold" size={18} style={{ marginTop: 4 }}>What we noticed</T></Appear>
      {tips.map((t, i) => (
        <Appear key={t.title} index={5 + i}>
          <View style={{ backgroundColor: TONE_()[t.tone].bg, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={TONE_()[t.tone].icon} size={16} color={TONE_()[t.tone].fg} stroke={2} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T w="extrabold" size={14} color={TONE_()[t.tone].fg}>{t.title}</T>
              <T size={13} style={{ lineHeight: 19 }}>{t.body}</T>
            </View>
          </View>
        </Appear>
      ))}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PressScale onPress={onEdit} style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="calendar" size={16} /><T w="extrabold" size={13}>Edit times</T>
        </PressScale>
        <PressScale onPress={onRemove} style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="trash" size={16} color={C.warn} /><T w="extrabold" size={13} color={C.warn}>Remove</T>
        </PressScale>
      </View>
    </>
  );
}

/** Stages through the night, one row per stage. */
const TYPICAL: Record<'deep' | 'rem' | 'light' | 'awake', [number, number]> = { deep: [13, 23], rem: [20, 25], light: [50, 60], awake: [0, 10] };

/** One stacked bar for the whole night, then each stage against its healthy range. */
function StageBreakdown({ a }: { a: ReturnType<typeof analyze> }) {
  const keys = ['deep', 'light', 'rem', 'awake'] as const;
  const mins = (k: (typeof keys)[number]) => (k === 'light' ? a.stageMin.light + a.stageMin.asleep : k === 'awake' ? a.stageMin.awake + a.stageMin.out : a.stageMin[k]);
  const total = keys.reduce((t, k) => t + mins(k), 0) || 1;
  const scale = 70; // the range bars run 0 to 70%
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', gap: 2 }}>
        {keys.map((k) => mins(k) > 0 && <View key={k} style={{ flex: mins(k) / total, backgroundColor: STAGE_META[k].color }} />)}
      </View>
      {(['deep', 'rem', 'light', 'awake'] as const).map((k) => {
        const pct = Math.round((mins(k) / total) * 100);
        const [lo, hi] = TYPICAL[k];
        const inRange = pct >= lo && pct <= hi;
        const word = inRange ? 'In range' : pct < lo ? 'Low' : 'High';
        const wordColor = inRange ? C.good : k === 'awake' || pct < lo ? C.warn : C.muted;
        return (
          <View key={k} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: STAGE_META[k].color }} />
              <T w="bold" size={13} style={{ flex: 1 }}>{STAGE_META[k].label}</T>
              <T w="extrabold" size={13}>{hm(mins(k))}</T>
              <T w="extrabold" size={13} color={C.muted} style={{ width: 40, textAlign: 'right' }}>{pct}%</T>
            </View>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: C.bg, justifyContent: 'center' }}>
              <View style={{ position: 'absolute', left: `${(lo / scale) * 100}%`, width: `${((hi - lo) / scale) * 100}%`, top: 0, bottom: 0, borderRadius: 5, backgroundColor: STAGE_META[k].color, opacity: 0.25 }} />
              <View style={{ position: 'absolute', left: `${(Math.min(pct, scale) / scale) * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: STAGE_META[k].color, borderWidth: 2.5, borderColor: '#fff',
                shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T w="semibold" size={10} color={C.muted}>Healthy: {STAGE_META[k].typical}</T>
              <T w="extrabold" size={10} color={wordColor}>{word}</T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Hypnogram({ night, width }: { night: SleepNight; width: number }) {
  const a = Date.parse(night.start), b = Date.parse(night.end);
  const rows = ['awake', 'rem', 'light', 'deep'] as const;
  const rowOf = (st: string) => (st === 'out' ? 0 : st === 'asleep' ? 2 : rows.indexOf(st as (typeof rows)[number]));
  const gutter = 44, rh = 26, top = 4, plotW = width - gutter, h = top + rows.length * rh + 22;
  const x = (t: number) => gutter + ((t - a) / (b - a)) * plotW;
  const cy = (r: number) => top + r * rh + rh / 2;
  const segs = night.stages!.map((st) => ({ r: rowOf(st.stage), x1: x(Date.parse(st.start)), x2: x(Date.parse(st.end)) })).sort((p, q) => p.x1 - q.x1);
  // One continuous line through the night: across each stage, then up or down to the next.
  let d = '';
  segs.forEach((sg, i) => {
    d += i === 0 ? `M${sg.x1},${cy(sg.r)}` : `L${sg.x1},${cy(segs[i - 1].r)}L${sg.x1},${cy(sg.r)}`;
    d += `L${sg.x2},${cy(sg.r)}`;
  });
  const ticks: number[] = [];
  // Whole local hours, every 2 hours, kept clear of the bedtime and wake labels at the ends.
  const first = new Date(a); first.setMinutes(0, 0, 0); first.setHours(first.getHours() + 1);
  if (first.getHours() % 2) first.setHours(first.getHours() + 1);
  const room = ((b - a) / plotW) * 44; // about 44 px either side of the end labels
  for (let t = first.getTime(); t < b - room; t += 2 * 3600000) if (t - a > room) ticks.push(t);
  const fmtH = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(' ', '');
  return (
    <Svg width={width} height={h}>
      <Defs>
        {rows.map((r) => (
          <LinearGradient key={r} id={`hg-${r}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={STAGE_META[r].color} stopOpacity={1} />
            <Stop offset="1" stopColor={STAGE_META[r].color} stopOpacity={0.75} />
          </LinearGradient>
        ))}
      </Defs>
      {rows.map((r, i) => (
        <G key={r}>
          <Rect x={gutter} y={top + i * rh + 1} width={plotW} height={rh - 2} rx={6} fill="#ffffff" fillOpacity={i % 2 ? 0.025 : 0.05} />
          <SvgText x={0} y={cy(i) + 3.5} fontSize={10} fontFamily={F.bold} fill={STAGE_META[r].color}>{STAGE_META[r].label}</SvgText>
        </G>
      ))}
      {ticks.map((t) => <Line key={t} x1={x(t)} x2={x(t)} y1={top} y2={top + rows.length * rh} stroke="#ffffff" strokeOpacity={0.08} />)}
      <Path d={d} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} fill="none" strokeLinejoin="round" />
      {segs.map((sg, i) => (
        <Rect key={i} x={sg.x1} y={cy(sg.r) - 8} width={Math.max(2, sg.x2 - sg.x1)} height={16} rx={Math.min(5, (sg.x2 - sg.x1) / 2)} fill={`url(#hg-${rows[sg.r]})`} />
      ))}
      <SvgText x={gutter} y={h - 4} fontSize={10} fontFamily={F.bold} fill="#fff">{fmtH(a)}</SvgText>
      {ticks.map((t) => <SvgText fontFamily={F.semibold} key={t} x={x(t)} y={h - 4} fontSize={9.5} fill="#7D87B5" textAnchor="middle">{fmtH(t)}</SvgText>)}
      <SvgText x={width} y={h - 4} fontSize={10} fontFamily={F.bold} fill="#fff" textAnchor="end">{fmtH(b)}</SvgText>
    </Svg>
  );
}

/** Last 7 nights as bars of hours asleep, against a 7-hour line. Bars take the night's score colour. */
function WeekChart({ week, sel, nightsSorted, width, onPick }: {
  week: ReturnType<typeof lastNights>; sel?: string; nightsSorted: SleepNight[]; width: number; onPick: (w: ReturnType<typeof lastNights>[number]) => void;
}) {
  const plotH = 96, maxH = 10;
  const y = (hrs: number) => plotH - (Math.min(hrs, maxH) / maxH) * plotH;
  const goalY = y(7);
  return (
    <Card style={{ padding: 14, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>Last 7 nights</Label>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 14, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.muted }} />
          <T w="semibold" size={10} color={C.muted}>7 h</T>
        </View>
      </View>
      <View style={{ height: plotH + 34 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: goalY + 16, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.navIdle }} />
        <View style={{ flexDirection: 'row', flex: 1 }}>
          {week.map((w) => {
            const an = w.night ? analyze(w.night, nightsSorted.filter((n) => n.date <= w.key)) : null;
            const hrs = an ? an.asleep / 60 : 0;
            const on = sel === w.key;
            const col = an ? scoreColor(an.score) : C.track;
            return (
              <Pressable key={w.key} onPress={() => onPick(w)} accessibilityRole="button"
                accessibilityLabel={`${w.date.toLocaleDateString('en-IN', { weekday: 'long' })}: ${an ? `${hm(an.asleep)}, score ${an.score}` : 'no sleep recorded, tap to add'}`}
                style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ height: plotH + 16, width: '100%', alignItems: 'center', justifyContent: 'flex-end' }}>
                  {an ? (
                    <>
                      <T w="extrabold" size={10} color={on ? C.ink : C.muted} style={{ marginBottom: 3 }}>{hrs.toFixed(1)}</T>
                      <View style={{ width: Math.min(26, width / 7 - 14), height: plotH - y(hrs), borderRadius: 8, backgroundColor: col, opacity: on || !sel ? 1 : 0.55,
                        borderWidth: on ? 2 : 0, borderColor: C.ink }} />
                    </>
                  ) : (
                    <View style={{ width: Math.min(26, width / 7 - 14), height: 26, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.navIdle, alignItems: 'center', justifyContent: 'center' }}>
                      <T w="bold" size={12} color={C.navIdle}>+</T>
                    </View>
                  )}
                </View>
                <View style={{ marginTop: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: on ? C.inverse : 'transparent' }}>
                  <T w="bold" size={10} color={on ? '#fff' : C.muted}>{w.date.toLocaleDateString('en-IN', { weekday: 'narrow' })}</T>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Card>
  );
}

/** A plain in-bed bar for nights without stages. */
function Timeline({ night, width }: { night: SleepNight; width: number }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ width, height: 18, borderRadius: 9, backgroundColor: NIGHT_2, overflow: 'hidden' }}>
        <View style={{ flex: 1, margin: 3, borderRadius: 6, backgroundColor: night.source === 'phone' ? '#6E78A8' : '#8FC1F0' }} />
      </View>
      <T size={11} color="#AEB6D9">{night.source === 'phone' ? 'Estimated: your phone was still and unused for this whole time.' : 'No stage data for this night. Wear your band to bed to see deep, light and REM sleep.'}</T>
    </View>
  );
}

/** Set bedtime and wake time with 15-minute steps. */
function SleepEditor({ date, existing, onClose, onSave }: { date: string; existing?: SleepNight; onClose: () => void; onSave: (n: SleepNight) => void }) {
  const insets = useSafeAreaInsets();
  const morning = new Date(`${date}T07:00:00`);
  const [start, setStart] = useState(existing ? Date.parse(existing.start) : morning.getTime() - 8 * 3600000);
  const [end, setEnd] = useState(existing ? Date.parse(existing.end) : morning.getTime());
  const [rating, setRating] = useState(existing?.rating);
  const dur = (end - start) / 60000;
  const ok = dur >= 60 && dur <= 16 * 60;
  const step = (set: (f: (v: number) => number) => void, d: number) => { tick(); set((v) => v + d * 15 * 60000); };
  return (
    <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,16,18,0.55)', justifyContent: 'flex-end' }}>
      <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      <View style={{ backgroundColor: C.card, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 22, paddingBottom: insets.bottom + 18, gap: 16 }}>
        <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.track }} />
        <View>
          <T w="extrabold" size={22}>{existing ? 'Edit sleep' : 'Log sleep'}</T>
          <T size={12} color={C.muted}>Night ending {new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</T>
        </View>
        {[['moon', 'Went to bed', start, setStart], ['sun', 'Woke up', end, setEnd]].map(([e, l, v, set]) => (
          <View key={l as string} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderRadius: 18, padding: 12 }}>
            <GlyphTile name={e as GlyphName} size={38} tint={e === 'moon' ? '#ECE7FF' : '#FFF1C7'} ink={e === 'moon' ? '#4B3C99' : '#8A6200'} />
            <View style={{ flex: 1 }}>
              <T w="semibold" size={11} color={C.muted}>{l as string}</T>
              <T w="extrabold" size={20}>{new Date(v as number).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</T>
            </View>
            <IconButton name="minus" label={`${l} 15 minutes earlier`} size={40} onPress={() => step(set as (f: (v: number) => number) => void, -1)} />
            <IconButton name="plus" label={`${l} 15 minutes later`} size={40} tone="ink" onPress={() => step(set as (f: (v: number) => number) => void, 1)} />
          </View>
        ))}
        <T w="bold" size={13} color={ok ? C.ink : C.warn} style={{ textAlign: 'center' }}>{ok ? `${hm(dur)} in bed` : 'Check the times: between 1 and 16 hours.'}</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {FEEL.map((f, i) => (
            <PressScale key={f} onPress={() => setRating(i + 1)} accessibilityLabel={f} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: rating === i + 1 ? C.lime : C.bg }}>
              <Face level={i + 1} color={rating === i + 1 ? C.onLime : C.muted} />
            </PressScale>
          ))}
        </View>
        <PressScale disabled={!ok} onPress={() => {
          const same = existing && Date.parse(existing.start) === start && Date.parse(existing.end) === end;
          // Changed times make it your own entry; the band's stages no longer line up with it.
          onSave(same ? { ...existing, rating } : { date, start: new Date(start).toISOString(), end: new Date(end).toISOString(), source: 'manual', rating });
        }}
          style={{ height: 54, borderRadius: 27, backgroundColor: ok ? C.inverse : C.track, alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" size={15} color={ok ? C.lime : C.muted}>Save</T>
        </PressScale>
      </View>
    </View>
  );
}
