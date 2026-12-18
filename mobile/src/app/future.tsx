import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { smoothPath } from '@/components/Charts';
import { Glyph } from '@/components/Glyphs';
import { Appear } from '@/components/Motion';
import { ProGate } from '@/components/ProGate';
import { Card, IconButton, Label, T } from '@/components/ui';
import { bmi, bmiBand } from '@/lib/body';
import { fmt } from '@/lib/nutrition';
import { future, WEEKS, type Future } from '@/lib/future';
import { useStore } from '@/lib/store';
import { C, F } from '@/theme/tokens';

const COLORS = { current: '#FF8A4C', best: '#55C98F', plan: '#8FA2FF' };
const kg = (n: number) => `${n.toFixed(1)} kg`;
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)} kg`;

export default function FutureYouScreen() {
  return <ProGate feature="future"><FutureYou /></ProGate>;
}

function FutureYou() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const f = future(state);
  const p = state.profile;
  const inner = Math.min(width, 560) - 36;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>12 weeks from now</Label><T w="extrabold" size={26}>Future you</T></View>
        </View>

        {!p.isSet ? (
          <Card style={{ gap: 8 }}>
            <T w="extrabold" size={15}>Set up your body and goal first</T>
            <T size={12} color={C.muted}>Future you needs your weight, height and activity.</T>
          </Card>
        ) : !f ? (
          <Card tone="ink" style={{ gap: 10, padding: 20 }}>
            <Glyph name="trend" size={32} color={C.lime} />
            <T w="extrabold" size={18} color="#fff">Log 4 full days to see your future</T>
            <T size={13} color="#C9CDD2" style={{ lineHeight: 19 }}>
              Future you is worked out from what you actually eat, not from your plan. Log breakfast, lunch and dinner for a few days and it appears here.
            </T>
          </Card>
        ) : (
          <>
            <Appear index={0}>
              <Card tone="ink" style={{ padding: 18, gap: 14 }}>
                <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, paddingVertical: 10 }}>
                  {[['Today', f.start], ['In 4 weeks', f.current.points[4]], [`In ${WEEKS} weeks`, f.current.points[WEEKS]]].map(([l, v], i) => (
                    <View key={l as string} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
                      <T w="semibold" size={11} color="#A9AEB6">{l as string}</T>
                      <T w="extrabold" size={i === 2 ? 26 : 22} color={i === 2 ? COLORS.current : '#fff'}>{(v as number).toFixed(1)}</T>
                      <T w="semibold" size={10} color="#A9AEB6">kg</T>
                    </View>
                  ))}
                </View>
                <T size={13} color="#E3E5E8" style={{ lineHeight: 19 }}>
                  You have averaged <T w="extrabold" size={13} color="#fff">{fmt(f.avgKcal)} kcal</T> a day over {f.daysUsed} logged days, against about {fmt(f.maintenance)} to stay the same.
                  {' '}{Math.abs(f.pace) < 0.05 ? 'At this pace your weight holds steady.' : `That is ${signed(f.pace)} a week.`}
                  {f.weeksToTarget ? ` You would reach ${p.targetWeightKg} kg in about ${f.weeksToTarget} weeks.` : ''}
                </T>
              </Card>
            </Appear>

            <Appear index={1}>
              <Card style={{ gap: 10 }}>
                <T w="extrabold" size={15}>Three futures</T>
                <FutureChart f={f} width={inner - 32} />
                {(['current', 'best', 'plan'] as const).map((k) => {
                  const path = f[k];
                  if (!path) return null;
                  const end = path.points[WEEKS];
                  const b = bmi(end, p.heightCm);
                  return (
                    <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
                      <View style={{ width: 12, height: 4, borderRadius: 2, backgroundColor: COLORS[k] }} />
                      <View style={{ flex: 1 }}>
                        <T w="bold" size={12}>{path.label}</T>
                        <T size={11} color={C.muted}>{fmt(path.kcal)} kcal a day · BMI {b.toFixed(1)}, {bmiBand(b).label.toLowerCase()}</T>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <T w="extrabold" size={15}>{kg(end)}</T>
                        <T w="semibold" size={10} color={C.muted}>{signed(end - f.start)}</T>
                      </View>
                    </View>
                  );
                })}
              </Card>
            </Appear>

            {f.best && (
              <Appear index={2}>
                <Card tone="lime" style={{ gap: 6 }}>
                  <T w="extrabold" size={15}>Your best week is the plan</T>
                  <T size={13} style={{ lineHeight: 19 }}>
                    One of your recent weeks averaged {fmt(f.best.kcal)} kcal a day. Repeating it puts you at {kg(f.best.points[WEEKS])} in {WEEKS} weeks,
                    {' '}{Math.abs(f.best.points[WEEKS] - f.current.points[WEEKS]).toFixed(1)} kg {f.best.points[WEEKS] < f.current.points[WEEKS] ? 'lighter' : 'heavier'} than your current pace.
                  </T>
                </Card>
              </Appear>
            )}

            {f.scalePace != null && (
              <Card style={{ gap: 4 }}>
                <T w="extrabold" size={14}>What your scale says</T>
                <T size={12} color={C.muted} style={{ lineHeight: 17 }}>
                  Your weigh-ins move {signed(f.scalePace)} a week{Math.abs(f.scalePace - f.pace) > 0.25 ? ', which is different from what your food log predicts. Some foods may be missing from the log, or portions may be bigger than logged.' : ', close to what your food log predicts.'}
                </T>
              </Card>
            )}
            {f.underLogging && (
              <Card style={{ gap: 4, borderWidth: 1.5, borderColor: C.warn }}>
                <T w="extrabold" size={14}>Some meals may be missing</T>
                <T size={12} color={C.muted} style={{ lineHeight: 17 }}>Your logged days are well below what your body uses, so the drop shown may be faster than real life. Log snacks, chai and oil too.</T>
              </Card>
            )}
            <T size={11} color={C.muted} style={{ lineHeight: 16, paddingHorizontal: 4 }}>
              A projection from your own log, using about 7,700 kcal per kg. Real weight also moves with water, salt and muscle, so expect a wobble of a kilo either way.
            </T>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function FutureChart({ f, width }: { f: Future; width: number }) {
  const height = 170, left = 34, right = 10, top = 12, bottom = 22;
  const pw = width - left - right, ph = height - top - bottom;
  const all = [f.current, f.best, f.plan].filter((x): x is NonNullable<typeof x> => !!x).flatMap((x) => x.points);
  const lo = Math.floor(Math.min(...all) - 0.5), hi = Math.ceil(Math.max(...all) + 0.5);
  const X = (w: number) => left + (w / WEEKS) * pw;
  const Y = (v: number) => top + (1 - (v - lo) / (hi - lo || 1)) * ph;
  const grid = [lo, (lo + hi) / 2, hi];
  return (
    <Svg width={width} height={height}>
      {grid.map((g) => (
        <G key={g}>
          <Line x1={left} x2={left + pw} y1={Y(g)} y2={Y(g)} stroke={C.ink} strokeOpacity={0.08} />
          <SvgText x={left - 6} y={Y(g) + 3.5} fontSize={10.5} fontFamily={F.semibold} fill={C.muted} textAnchor="end">{Number.isInteger(g) ? g : g.toFixed(1)}</SvgText>
        </G>
      ))}
      {[0, 4, 8, 12].map((w) => (
        <SvgText key={w} x={X(w)} y={height - 5} fontSize={10.5} fontFamily={F.semibold} fill={C.muted} textAnchor="middle">{w === 0 ? 'Now' : `${w} wk`}</SvgText>
      ))}
      {(['plan', 'best', 'current'] as const).map((k) => {
        const path = f[k];
        if (!path) return null;
        const pts = path.points.map((v, i) => ({ x: X(i), y: Y(v) }));
        const end = pts[pts.length - 1];
        return (
          <G key={k}>
            <Path d={smoothPath(pts)} stroke={COLORS[k]} strokeWidth={k === 'current' ? 3 : 2} strokeDasharray={k === 'plan' ? [5, 4] : undefined} fill="none" strokeLinecap="round" />
            <Circle cx={end.x} cy={end.y} r={k === 'current' ? 4.5 : 3.5} fill={COLORS[k]} stroke={C.card} strokeWidth={2} />
          </G>
        );
      })}
      <Circle cx={X(0)} cy={Y(f.start)} r={4.5} fill={C.ink} stroke={C.card} strokeWidth={2} />
    </Svg>
  );
}
