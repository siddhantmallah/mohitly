import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { HeartChart, Sparkline } from '@/components/Charts';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { CountUp } from '@/components/CountUp';
import { Icon } from '@/components/Icon';
import { GlyphTile, type GlyphName } from '@/components/Glyphs';
import { Appear, PressScale } from '@/components/Motion';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Card, IconButton, Label, PillButton, Row, screenPad, ScreenTitle, SectionHeader, T } from '@/components/ui';
import { bmi, bmiBand } from '@/lib/body';
import { analyze, hm } from '@/lib/sleep';
import { appName, clock, deviceTitle, timeAgo, wearableSource } from '@/lib/healthLabels';
import { fmt, todayKey } from '@/lib/nutrition';
import { useNavScroll } from '@/lib/navScroll';
import { useStore } from '@/lib/store';
import type { HealthSnapshot, VitalEntry, VitalType } from '@/lib/types';
import { C, isDark } from '@/theme/tokens';

type Status = { word: string; color: string; bg: string };
// Getters, so the colours follow the theme in use when a status is shown.
const OK: Status = { word: 'Normal', get color() { return C.good; }, get bg() { return isDark() ? `${C.good}26` : '#E3F5EA'; } };
const MID: Status = { word: '', get color() { return isDark() ? '#E8B64A' : '#9A6B00'; }, get bg() { return isDark() ? '#E8B64A26' : '#FFF1C7'; } };
const BAD: Status = { word: '', get color() { return C.warn; }, get bg() { return isDark() ? `${C.warn}26` : '#FDE7DC'; } };
const NONE: Status = { word: 'No reading', get color() { return C.muted; }, get bg() { return C.bg; } };
const s = (base: Status, word: string): Status => ({ word, color: base.color, bg: base.bg });

/** Adult reference ranges for a quick status word; not a diagnosis. */
const status = {
  bp: (sys: number, dia: number) => (sys >= 140 || dia >= 90 ? s(BAD, 'High') : sys >= 120 || dia >= 80 ? s(MID, 'Elevated') : sys < 90 || dia < 60 ? s(MID, 'Low') : OK),
  restingHr: (v: number) => (v > 100 ? s(BAD, 'High') : v > 90 ? s(MID, 'A bit high') : v < 45 ? s(MID, 'Low') : OK),
  spo2: (v: number) => (v < 90 ? s(BAD, 'Low') : v < 95 ? s(MID, 'Slightly low') : OK),
  glucose: (v: number) => (v >= 200 ? s(BAD, 'High') : v >= 140 ? s(MID, 'Above normal') : v < 70 ? s(BAD, 'Low') : OK),
  sleep: (m: number) => (m >= 420 ? s(OK, 'Well rested') : m >= 360 ? s(MID, 'A little short') : s(BAD, 'Short night')),
  steps: (n: number) => (n >= 8000 ? s(OK, 'Goal reached') : n >= 4000 ? s(MID, 'On the way') : s(BAD, 'Low so far')),
};

export default function Records() {
  const insets = useSafeAreaInsets();
  const navScroll = useNavScroll();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const [showAll, setShowAll] = useState(false);
  const [doomed, setDoomed] = useState<{ kind: 'lab' | 'vital'; id: string; title: string; weight?: boolean } | null>(null);
  const removeDoomed = () => { if (doomed) dispatch({ type: doomed.kind === 'lab' ? 'removeLab' : 'removeVital', id: doomed.id }); };
  const tileW = (width - 18 * 2 - 12) / 2;

  // Band data for the last 7 days, oldest first.
  const days: HealthSnapshot[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return state.health[todayKey(d)];
  }).filter(Boolean);
  const series = (pick: (h: HealthSnapshot) => number | undefined) => days.map(pick).filter((v): v is number => v != null && v > 0);
  const lastOf = (pick: (h: HealthSnapshot) => number | undefined) => series(pick).at(-1);
  const today = state.health[todayKey()];
  const band = wearableSource(state.devices['health-connect']?.sources);

  const manual = (type: VitalType) => state.vitals.filter((v) => v.type === type).sort((a, b) => a.at.localeCompare(b.at));
  const latest = (type: VitalType): VitalEntry | undefined => manual(type).at(-1);

  const bandBp = [...days].reverse().find((h) => h.bp)?.bp;
  const manBp = latest('bp');
  const bp = bandBp && (!manBp || bandBp.at > manBp.at) ? { sys: bandBp.sys, dia: bandBp.dia, at: bandBp.at, src: band ? appName(band.pkg) : 'Band' }
    : manBp ? { sys: manBp.value, dia: manBp.value2 ?? 0, at: manBp.at, src: manBp.source } : null;
  const rhr = lastOf((h) => h.restingHr) ?? latest('restingHr')?.value;
  const spo2 = lastOf((h) => h.spo2) ?? latest('spo2')?.value;
  const nights = Object.values(state.sleep).sort((a, b) => a.date.localeCompare(b.date));
  const lastNight = nights.at(-1);
  const sleepA = lastNight ? analyze(lastNight, nights) : null;
  const sleep = sleepA?.asleep;
  const glucose = latest('glucose');
  const bandSrc = band ? `${appName(band.pkg)} · ${timeAgo(band.lastAt)}` : 'From your band';

  const hr = today?.hr ?? [];
  const add = (kind: string) => router.push({ pathname: '/add-record', params: { kind } });
  const devices = () => router.push('/devices' as Href);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="vitals" width={width} />
      <Animated.ScrollView onScroll={navScroll} scrollEventThrottle={16} style={{ flex: 1 }} contentContainerStyle={[screenPad, { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }]}>
      <ScreenTitle kicker="Health records" title="Vitals" right={<PillButton title="+ Add reading" tone="ink" onPress={() => add('bp')} />} />

      {/* Heart rate through today, straight from the band. */}
      <Appear index={0}>
        <Card tone="ink" style={{ gap: 12, padding: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <GlyphTile name="heart" size={40} tint="#3A1E26" ink="#FF6B81" />
            <View style={{ flex: 1 }}>
              <Label color="#A9AEB6">Heart rate today</Label>
              <T w="semibold" size={11} color="#A9AEB6">{band ? deviceTitle(band) : 'Connect a band to see this'}</T>
            </View>
            {hr.length > 0 && <T w="bold" size={11} color="#A9AEB6">last {clock(hr[hr.length - 1].t)}</T>}
          </View>
          {hr.length > 1 ? (
            <>
              {/* Three equal columns with hairline dividers, so the numbers line up across the card. */}
              <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, paddingVertical: 10 }}>
                {([['now', hr[hr.length - 1].bpm, '#fff'], ['average', today?.avgHr, C.lime], ['resting', today?.restingHr ?? rhr, '#8FC1F0']] as const).map(([l, v, c], i) => (
                  <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
                    {i === 0 && typeof v === 'number'
                      ? <CountUp w="extrabold" size={30} color={c} value={v} />
                      : <T w="extrabold" size={30} color={c}>{v ?? '—'}</T>}
                    <T w="semibold" size={11} color="#A9AEB6">{l === 'now' ? 'bpm now' : l}</T>
                  </View>
                ))}
              </View>
              <HeartChart samples={hr} resting={today?.restingHr ?? rhr} width={width - 18 * 2 - 36} height={160} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {[['#FF6B4A', 'Above 100'], ['#8FC1F0', 'Below 60'], ['#fff', 'Now']].map(([c, l]) => (
                  <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c, opacity: l === 'Now' ? 1 : 0.6 }} />
                    <T w="semibold" size={10} color="#8A8F98">{l}</T>
                  </View>
                ))}
                <T w="semibold" size={10} color="#8A8F98" style={{ flex: 1, textAlign: 'right' }}>{Math.min(...hr.map((p) => p.bpm))}–{Math.max(...hr.map((p) => p.bpm))} bpm</T>
              </View>
            </>
          ) : (
            <PressScale onPress={devices} style={{ backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="watch" color={C.lime} />
              <T w="semibold" size={12} color="#fff" style={{ flex: 1 }}>No heart rate yet today. Wear your band and sync it in the Devices tab.</T>
              <Icon name="chevron" size={16} color="#A9AEB6" />
            </PressScale>
          )}
        </Card>
      </Appear>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Tile i={1} w={tileW} glyph="bp" title="Blood pressure" value={bp ? `${bp.sys}/${bp.dia}` : '—'} unit="mmHg"
          st={bp ? status.bp(bp.sys, bp.dia) : NONE} source={bp ? `${bp.src} · ${timeAgo(bp.at)}` : 'Tap to add'} onPress={() => add('bp')}
          trend={manual('bp').map((v) => v.value)} />
        <Tile i={2} w={tileW} glyph="heart" title="Resting heart rate" value={rhr != null ? `${rhr}` : '—'} unit="bpm"
          st={rhr != null ? status.restingHr(rhr) : NONE} source={lastOf((h) => h.restingHr) != null ? bandSrc : rhr != null ? 'Manual' : 'From your band'}
          onPress={band ? devices : () => add('restingHr')} trend={series((h) => h.restingHr)} />
        <Tile i={3} w={tileW} glyph="lungs" title="Blood oxygen" value={spo2 != null ? `${spo2}` : '—'} unit="%"
          st={spo2 != null ? status.spo2(spo2) : NONE} source={lastOf((h) => h.spo2) != null ? bandSrc : spo2 != null ? 'Manual' : 'From your band'}
          onPress={band ? devices : () => add('spo2')} trend={series((h) => h.spo2)} />
        <Tile i={4} w={tileW} glyph="moon" title="Sleep" value={sleep ? hm(sleep) : '—'} unit=""
          st={sleepA ? { ...status.sleep(sleepA.asleep), word: `Score ${sleepA.score}` } : NONE}
          source={lastNight ? `${lastNight.source === 'band' ? 'Band' : lastNight.source === 'phone' ? 'Phone estimate' : 'Logged'} · ${new Date(`${lastNight.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}` : 'Tap to see sleep'}
          onPress={() => router.push('/sleep' as Href)} trend={nights.slice(-7).map((n) => analyze(n, nights).asleep)} />
        <Tile i={5} w={tileW} glyph="sugar" title="Blood sugar" value={glucose ? `${glucose.value}` : '—'} unit="mg/dL"
          st={glucose ? status.glucose(glucose.value) : NONE} source={glucose ? `${glucose.source} · ${timeAgo(glucose.at)}` : 'Tap to add'} onPress={() => add('glucose')}
          trend={manual('glucose').map((v) => v.value)} />
        <Tile i={6} w={tileW} glyph="steps" title="Steps" value={today?.steps != null ? fmt(today.steps) : '—'} unit=""
          st={today?.steps != null ? status.steps(today.steps) : NONE} source={today?.steps != null ? bandSrc : 'From your band'} onPress={devices}
          trend={series((h) => h.steps)} />
      </View>

      <Appear index={7}><WeightTrend /></Appear>

      <SectionHeader title="Lab reports" action="+ Add" onAction={() => add('lab')} />
      <Card style={{ paddingVertical: 2 }}>
        {state.labs.length === 0 && (
          <Row last style={{ paddingVertical: 10 }}>
            <GlyphTile name="flask" size={44} tint="#E7E2FB" ink="#4B3C99" />
            <T size={12} color={C.muted} style={{ flex: 1, lineHeight: 17 }}>Keep blood tests, prescriptions and scans in one place, with the date and lab.</T>
          </Row>
        )}
        {[...state.labs].sort((a, b) => b.date.localeCompare(a.date)).map((l, i, arr) => (
          <Row key={l.id} last={i === arr.length - 1}>
            <GlyphTile name="flask" size={40} tint="#E7E2FB" ink="#4B3C99" />
            <View style={{ flex: 1 }}>
              <T w="extrabold" size={13}>{l.title}</T>
              <T size={11} color={C.muted}>{[new Date(l.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), l.lab].filter(Boolean).join(' · ')}</T>
              {l.notes ? <T size={11} color={C.muted}>{l.notes}</T> : null}
            </View>
            <IconButton name="trash" label={`Delete ${l.title}`} size={34} tone="soft" onPress={() => setDoomed({ kind: 'lab', id: l.id, title: l.title })} />
          </Row>
        ))}
      </Card>

      <SectionHeader title="Recent readings" />
      <Card style={{ paddingVertical: 2 }}>
        {state.vitals.length === 0 ? (
          <Row last><T size={12} color={C.muted}>Readings you add appear here. Band data is on the tiles above.</T></Row>
        ) : (
          [...state.vitals].sort((a, b) => b.at.localeCompare(a.at)).slice(0, showAll ? undefined : 8).map((v, i, arr) => (
            <Row key={v.id} last={i === arr.length - 1}>
              <GlyphTile name={EMOJI[v.type]} size={34} tint={GLYPH_TINT[EMOJI[v.type]][0]} ink={GLYPH_TINT[EMOJI[v.type]][1]} />
              <View style={{ flex: 1 }}>
                <T w="bold" size={13}>{LABEL[v.type]}</T>
                <T size={11} color={C.muted}>{v.source} · {timeAgo(v.at)}</T>
              </View>
              <T w="extrabold" size={14}>{v.type === 'bp' ? `${v.value}/${v.value2}` : v.value} <T w="semibold" size={11} color={C.muted}>{UNIT[v.type]}</T></T>
              <IconButton name="trash" label={`Delete this ${LABEL[v.type].toLowerCase()} reading`} size={34} tone="soft" onPress={() => setDoomed({ kind: 'vital', id: v.id, title: `${LABEL[v.type]} ${v.type === 'bp' ? `${v.value}/${v.value2}` : v.value} ${UNIT[v.type]}`, weight: v.type === 'weight' })} />
            </Row>
          ))
        )}
      </Card>
      {state.vitals.length > 8 && <PillButton title={showAll ? 'Show fewer' : `Show all ${state.vitals.length}`} onPress={() => setShowAll((x) => !x)} />}
      <T size={11} color={C.muted} style={{ textAlign: 'center', lineHeight: 16 }}>Status words use common adult reference ranges and are not a diagnosis.</T>
    </Animated.ScrollView>
      <ConfirmSheet visible={!!doomed} title={doomed?.kind === 'lab' ? 'Delete this report?' : 'Delete this reading?'} subtitle={doomed?.title}
        impacts={[
          { icon: 'chart', text: doomed?.weight ? 'Your weight trend, BMI and calorie goal go back to the reading before it.' : 'It disappears from your records and trends.' },
          { icon: 'close', tone: 'warn', text: 'This cannot be undone.' },
        ]}
        confirm="Delete" onClose={() => setDoomed(null)} onConfirm={removeDoomed} />
    </View>
  );
}

const LABEL: Record<VitalType, string> = { bp: 'Blood pressure', glucose: 'Blood sugar', weight: 'Weight', spo2: 'Blood oxygen', restingHr: 'Resting heart rate' };
const UNIT: Record<VitalType, string> = { bp: 'mmHg', glucose: 'mg/dL', weight: 'kg', spo2: '%', restingHr: 'bpm' };
const EMOJI: Record<VitalType, GlyphName> = { bp: 'bp', glucose: 'sugar', weight: 'scale', spo2: 'lungs', restingHr: 'heart' };
const GLYPH_TINT: Record<string, [string, string]> = { bp: ['#FFE1DC', '#B23A2A'], heart: ['#FFE0E6', '#C2264B'], lungs: ['#DFF1FB', '#1F6E9C'], moon: ['#ECE7FF', '#4B3C99'], sugar: ['#FFF0CC', '#8A5A00'], steps: ['#E5F5A6', '#4D5C0E'], scale: ['#E9EDF2', '#3C4652'] };

function Tile({ i, w, glyph, title, value, unit, st, source, trend, onPress }: {
  i: number; w: number; glyph: GlyphName; title: string; value: string; unit: string; st: Status; source: string; trend: number[]; onPress: () => void;
}) {
  return (
    <Appear index={i} style={{ width: w }}>
      <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title} ${value} ${unit}, ${st.word}`}
        style={{ backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 6, minHeight: 168 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <GlyphTile name={glyph} size={36} tint={GLYPH_TINT[glyph][0]} ink={GLYPH_TINT[glyph][1]} />
          <View style={{ backgroundColor: st.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
            <T w="extrabold" size={10} color={st.color}>{st.word}</T>
          </View>
        </View>
        <T w="bold" size={12} color={C.muted}>{title}</T>
        <T w="extrabold" size={24} numberOfLines={1} adjustsFontSizeToFit>{value}<T w="bold" size={11} color={C.muted}>{value !== '—' && unit ? ` ${unit}` : ''}</T></T>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          {trend.length >= 2 ? <Sparkline values={trend.slice(-7)} width={w - 28} height={34} color={st === NONE ? C.navIdle : st.color} /> : <View style={{ height: 34 }} />}
        </View>
        <T w="semibold" size={10} color={C.muted} numberOfLines={1}>{source}</T>
      </PressScale>
    </Appear>
  );
}

function WeightTrend() {
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const p = state.profile;
  if (!p.isSet && !state.vitals.some((v) => v.type === 'weight')) {
    return (
      <PressScale onPress={() => router.push('/profile')} accessibilityRole="button"
        style={{ backgroundColor: C.card, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <GlyphTile name="scale" size={40} tint={GLYPH_TINT.scale[0]} ink={GLYPH_TINT.scale[1]} />
        <T size={13} style={{ flex: 1, lineHeight: 19 }}>Add your height and weight to see your BMI and weight trend here.</T>
        <Icon name="chevron" size={16} color={C.navIdle} />
      </PressScale>
    );
  }
  const list = state.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at));
  const values = list.map((v) => v.value);
  const now = values.at(-1) ?? p.weightKg;
  const change = values.length >= 2 ? now - values[0] : 0;
  const b = bmi(now, p.heightCm);
  const band = bmiBand(b);
  return (
    <PressScale onPress={() => router.push({ pathname: '/add-record', params: { kind: 'weight' } })} style={{ backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <GlyphTile name="scale" size={30} tint={GLYPH_TINT.scale[0]} ink={GLYPH_TINT.scale[1]} />
          <Label>Weight</Label>
        </View>
        <View style={{ backgroundColor: band.color, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
          <T w="extrabold" size={11} color="#fff">BMI {b.toFixed(1)} · {band.label}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <View style={{ gap: 2 }}>
          <T w="extrabold" size={30}>{now}<T w="bold" size={13}> kg</T></T>
          <T w="semibold" size={11} color={change < 0 ? C.good : change > 0 ? C.warn : C.muted}>
            {values.length >= 2 ? `${change > 0 ? '+' : ''}${change.toFixed(1)} kg since ${new Date(list[0].at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'Tap to add a weigh-in'}
          </T>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Sparkline values={values.slice(-20)} width={Math.min(170, width - 200)} height={60} />
        </View>
      </View>
    </PressScale>
  );
}
