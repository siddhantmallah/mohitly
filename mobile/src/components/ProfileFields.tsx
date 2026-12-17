// The questions about a person, in groups. The first-time setup shows one group per step; the profile
// screen shows them all.
import { useState } from 'react';
import { View } from 'react-native';
import { bmi, BMI_BANDS, bmiBand, healthyRange, suggestedTarget, targetDate, weeksToTarget } from '@/lib/body';
import { computeTargets, expecting, fmt, maintenanceKcal, plannedPace } from '@/lib/nutrition';
import { clockLabel } from '@/lib/reminders';
import type { Draft } from '@/lib/useProfileDraft';
import type { Avoid, Condition, Diet, Stage, Work, WorkoutKind } from '@/lib/types';
import { C, isDark } from '@/theme/tokens';
import { BmiGauge } from './BmiGauge';
import { CountUp } from './CountUp';
import { Field, MultiChips, Segmented } from './Field';
import { Icon } from './Icon';
import { PressScale, tick } from './Motion';
import { RulerPicker } from './RulerPicker';
import { Card, Label, T } from './ui';

type P = { f: Draft };
const kg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;
const BAND_RANGES = ['< 18.5', '18.5–22.9', '23–24.9', '25+'];
export const feetInches = (cm: number) => { const i = Math.round(cm / 2.54); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
/** A text input value for a ruler shown in quarter hours. */
const quarter = (min: number) => Math.round(min / 15);

/** A clock time on a ruler, in 15-minute steps. */
export function TimeRuler({ label, value, onChange, hint }: { label: string; value: number; onChange: (min: number) => void; hint?: string }) {
  return <RulerPicker label={label} hint={hint} value={quarter(value)} min={0} max={95} unit="" majorEvery={8} format={(q) => clockLabel(q * 15)} onChange={(q) => onChange(q * 15)} />;
}

/** A measurement people may not know: a button that turns into a ruler. */
function Optional({ label, why, value, start, min, max, step, unit, hint, onChange }: {
  label: string; why: string; value?: number; start: number; min: number; max: number; step?: number; unit: string; hint?: string; onChange: (v: number | undefined) => void;
}) {
  const [open, setOpen] = useState(value != null);
  if (!open) {
    return (
      <PressScale accessibilityRole="button" accessibilityLabel={`Add ${label.toLowerCase()}`} onPress={() => { setOpen(true); onChange(start); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 16 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T w="extrabold" size={14}>{label}</T>
          <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{why}</T>
        </View>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={16} /></View>
      </PressScale>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <RulerPicker label={label} value={value ?? start} min={min} max={max} step={step} unit={unit} hint={hint} onChange={onChange} />
      <PressScale haptic={false} accessibilityRole="button" onPress={() => { setOpen(false); onChange(undefined); }} style={{ alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 4 }}>
        <T w="bold" size={12} color={C.muted}>I don’t know my {label.toLowerCase()}</T>
      </PressScale>
    </View>
  );
}

export function BasicsFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 14 }}>
      <Field label="Name" value={d.name} onChange={(name) => set({ name })} placeholder="Your first name" />
      <View style={{ gap: 6 }}>
        <T w="bold" size={12} color={C.muted}>Sex, for the calorie formula</T>
        <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup">
          {(['female', 'male'] as const).map((s) => {
            const on = s === d.sex;
            return (
              <PressScale key={s} scaleTo={0.93} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => set({ sex: s })}
                style={{ flex: 1, height: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (isDark() ? C.lime : C.inverse) : C.card }}>
                <T w="extrabold" size={15} color={on ? (isDark() ? C.onLime : '#fff') : C.ink}>{s === 'female' ? 'Female' : 'Male'}</T>
              </PressScale>
            );
          })}
        </View>
      </View>
      {d.sex === 'female' && d.age <= 55 && (
        <Segmented<Stage> label="Pregnant or breastfeeding?" value={d.stage ?? 'none'} onChange={(stage) => { tick(); set({ stage }); }} options={[
          { value: 'none', label: 'No' }, { value: 'preg1', label: 'Pregnant, months 1–3' }, { value: 'preg2', label: 'Pregnant, months 4–9' }, { value: 'feed1', label: 'Breastfeeding, first 6 months' }, { value: 'feed2', label: 'Breastfeeding, 7–12 months' },
        ]} />
      )}
      {expecting(d) && <T size={12} color={C.muted} style={{ lineHeight: 18 }}>Your plan then adds the extra energy and protein you need, and never aims for weight loss. Follow your doctor’s advice first.</T>}
    </View>
  );
}

export function BodyFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 10 }}>
      <RulerPicker label="Age" value={d.age} min={18} max={90} unit="yrs" onChange={(age) => set({ age })} />
      <RulerPicker label="Height" value={d.heightCm} min={120} max={220} unit="cm" onChange={(heightCm) => set({ heightCm })} hint={feetInches(d.heightCm)} />
      <RulerPicker label="Weight" value={d.weightKg} min={30} max={180} step={0.5} unit="kg" onChange={(weightKg) => set({ weightKg })} />
    </View>
  );
}

export function ShapeFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 10 }}>
      <Optional label="Waist" why="Measure at your navel after breathing out. The best single sign of heart and diabetes risk." value={d.waistCm} start={Math.round(d.heightCm * 0.5)} min={50} max={150} unit="cm"
        hint={d.waistCm ? `${Math.round(d.waistCm / 2.54)} inches` : undefined} onChange={(waistCm) => set({ waistCm })} />
      <Optional label="Body fat" why="From a body scan or smart scale. Makes your calorie target more accurate." value={d.bodyFatPct} start={d.sex === 'male' ? 22 : 32} min={5} max={60} unit="%" onChange={(bodyFatPct) => set({ bodyFatPct })} />
    </View>
  );
}

export function BmiCard({ f: { d } }: P) {
  const value = bmi(d.weightKg, d.heightCm), band = bmiBand(value), range = healthyRange(d.heightCm);
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 18, gap: 2 }}>
      <Label>Body mass index</Label>
      <BmiGauge value={value} width={240} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T w="extrabold" size={36}>{value.toFixed(1)}</T>
        <View style={{ backgroundColor: band.color, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
          <T w="extrabold" size={12} color="#fff">{band.label}</T>
        </View>
      </View>
      <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Healthy weight for {d.heightCm} cm: <T w="extrabold" size={12}>{kg(range.min)} – {kg(range.max)}</T></T>
      <View style={{ flexDirection: 'row', alignSelf: 'stretch', marginTop: 12 }}>
        {BMI_BANDS.map((b, i) => (
          <View key={b.label} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: b.color }} />
            <T w="bold" size={10}>{b.label}</T>
            <T size={10} color={C.muted}>{BAND_RANGES[i]}</T>
          </View>
        ))}
      </View>
      <T size={10} color={C.muted} style={{ marginTop: 8 }}>Asian BMI cut-offs (WHO), as used in India.</T>
    </Card>
  );
}

const PACES: Record<'lose' | 'gain', { value: string; label: string }[]> = {
  lose: [{ value: '0.25', label: 'Gentle · 0.25 kg' }, { value: '0.5', label: 'Steady · 0.5 kg' }, { value: '0.75', label: 'Fast · 0.75 kg' }],
  gain: [{ value: '0.25', label: 'Steady · 0.25 kg' }, { value: '0.5', label: 'Fast · 0.5 kg' }],
};

export function GoalFields({ f: { d, set, final } }: P) {
  const [seed, setSeed] = useState(0); // remounts the ruler when a suggestion is applied
  if (expecting(d)) {
    return <Card style={{ gap: 4 }}><T w="extrabold" size={15}>No weight goal for now</T><T size={13} color={C.muted} style={{ lineHeight: 19 }}>Your plan covers what you and your baby need. Set a goal here later, when your doctor says it is fine.</T></Card>;
  }
  const target = d.targetWeightKg ?? d.weightKg;
  const lowest = Math.min(d.weightKg, healthyRange(d.heightCm).min);
  const suggestion = suggestedTarget(d);
  const { goal } = final;
  const pace = plannedPace(final);
  const weeks = weeksToTarget(d.weightKg, final.targetWeightKg, pace);
  const wanted = d.pace ?? (goal === 'gain' ? 0.25 : 0.5);
  const slower = goal !== 'maintain' && Math.abs(pace) < wanted - 0.07;
  return (
    <View style={{ gap: 12 }}>
      <RulerPicker key={seed} label="I want to reach" value={target} min={30} max={180} step={0.5} unit="kg" onChange={(targetWeightKg) => set({ targetWeightKg })} accent={C.orange} />
      {suggestion != null && Math.abs(suggestion - target) >= 0.5 && (
        <PressScale onPress={() => { tick(); set({ targetWeightKg: suggestion }); setSeed((k) => k + 1); }} accessibilityRole="button" accessibilityLabel={`Use the suggested target of ${kg(suggestion)}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.sky, borderRadius: 18, padding: 14 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T w="extrabold" size={13} color={C.skyInk}>Suggested first goal: {kg(suggestion)}</T>
            <T size={11} color={C.skyInk}>{d.weightKg > healthyRange(d.heightCm).max ? 'At most 10% of your weight, towards the healthy range.' : 'A step up into the healthy range.'}</T>
          </View>
          <View style={{ backgroundColor: C.skyInk, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}><T w="extrabold" size={12} color={C.sky}>Use</T></View>
        </PressScale>
      )}
      {target < lowest && <T w="semibold" size={12} color={C.warn} style={{ lineHeight: 18 }}>{kg(target)} is under a healthy weight for your height, so your plan stops at {kg(lowest)}.</T>}
      {goal !== 'maintain' && <Segmented label="How fast, each week?" value={String(wanted)} onChange={(v) => { tick(); set({ pace: Number(v) }); }} options={PACES[goal]} />}
      <Card style={{ gap: 4 }}>
        {goal === 'maintain' ? (
          <>
            <T w="extrabold" size={16}>Stay at {kg(d.weightKg)}</T>
            <T size={12} color={C.muted}>Move the ruler if you want to lose or gain.</T>
          </>
        ) : (
          <>
            <T w="extrabold" size={16}>{goal === 'lose' ? 'Lose' : 'Gain'} {kg(Math.round(Math.abs(d.weightKg - final.targetWeightKg!) * 10) / 10)}{weeks ? ` by ${targetDate(weeks)}` : ''}</T>
            <T size={12} color={C.muted} style={{ lineHeight: 18 }}>
              {weeks ? `About ${weeks} weeks at ${Math.abs(pace).toFixed(2).replace(/0$/, '')} kg a week.` : 'Your safe minimum of calories leaves little room to lose. Adding movement helps more than eating less.'}
              {weeks && slower ? ' That is slower than you chose, because eating less than your plan would not be safe.' : ''}
            </T>
          </>
        )}
      </Card>
    </View>
  );
}

export function ActivityFields({ f: { d, set } }: P) {
  const n = d.workouts;
  return (
    <View style={{ gap: 16 }}>
      <Segmented<Work> label="A usual day, apart from exercise" value={d.work} onChange={(work) => { tick(); set({ work, workouts: d.workouts ?? 0 }); }} options={[
        { value: 'desk', label: 'Mostly sitting' }, { value: 'feet', label: 'On my feet a lot' }, { value: 'physical', label: 'Hard physical work' },
      ]} />
      <Segmented label="Workouts or brisk walks a week" value={n == null ? undefined : String(n >= 7 ? 7 : n)} onChange={(v) => { tick(); set({ workouts: Number(v), work: d.work ?? 'desk' }); }}
        options={['0', '1', '2', '3', '4', '5', '6', '7'].map((v) => ({ value: v, label: v === '0' ? 'None' : v }))} />
      {!!n && (
        <>
          <Segmented label="Minutes each time" value={String(d.workoutMin ?? 45)} onChange={(v) => { tick(); set({ workoutMin: Number(v) }); }} options={['20', '30', '45', '60', '90'].map((v) => ({ value: v, label: v }))} />
          <Segmented<WorkoutKind> label="How hard?" value={d.workoutKind ?? 'moderate'} onChange={(workoutKind) => { tick(); set({ workoutKind }); }} options={[
            { value: 'light', label: 'Yoga, easy walk' }, { value: 'moderate', label: 'Brisk walk, gym' }, { value: 'hard', label: 'Run, HIIT, sport' },
          ]} />
        </>
      )}
    </View>
  );
}

export function FoodFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 16 }}>
      <Segmented<Diet> label="What do you eat?" value={d.diet} onChange={(diet) => { tick(); set({ diet }); }} options={[
        { value: 'veg', label: 'Vegetarian' }, { value: 'egg', label: 'Veg with eggs' }, { value: 'nonveg', label: 'Non-veg' }, { value: 'vegan', label: 'Vegan' }, { value: 'jain', label: 'Jain' },
      ]} />
      <MultiChips<Avoid> label="Anything you avoid?" none="Nothing" value={d.avoid} onChange={(avoid) => set({ avoid })} options={[
        { value: 'dairy', label: 'Milk and dairy' }, { value: 'gluten', label: 'Gluten' }, { value: 'nuts', label: 'Nuts' }, { value: 'soy', label: 'Soya' },
      ]} />
      <T size={12} color={C.muted} style={{ lineHeight: 18 }}>Used for meal ideas. Always check labels yourself if you have an allergy.</T>
    </View>
  );
}

export function HealthFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 16 }}>
      <MultiChips<Condition> label="Has a doctor told you that you have…" none="None of these" value={d.conditions} onChange={(conditions) => set({ conditions })} options={[
        { value: 'diabetes', label: 'Diabetes' }, { value: 'prediabetes', label: 'Prediabetes' }, { value: 'bp', label: 'High blood pressure' }, { value: 'cholesterol', label: 'High cholesterol' },
        { value: 'heart', label: 'Heart disease' }, { value: 'thyroid', label: 'Thyroid' }, ...(d.sex === 'female' ? [{ value: 'pcos' as const, label: 'PCOS' }] : []), { value: 'kidney', label: 'Kidney disease' },
      ]} />
      <Segmented label="Parents with diabetes" value={d.familyDiabetes == null ? undefined : String(d.familyDiabetes)} onChange={(v) => { tick(); set({ familyDiabetes: Number(v) as 0 | 1 | 2 }); }} options={[
        { value: '0', label: 'None' }, { value: '1', label: 'One' }, { value: '2', label: 'Both' },
      ]} />
      <Segmented label="Smoking or tobacco" value={d.smokes == null ? undefined : d.smokes ? 'yes' : 'no'} onChange={(v) => { tick(); set({ smokes: v === 'yes' }); }} options={[{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} />
      <T size={12} color={C.muted} style={{ lineHeight: 18 }}>All optional. It changes your advice, for example less salt with high blood pressure, and is never used for ads.</T>
    </View>
  );
}

export function RoutineFields({ f: { d, set } }: P) {
  return (
    <View style={{ gap: 10 }}>
      <TimeRuler label="I usually wake up at" value={d.wakeMin ?? 7 * 60} onChange={(wakeMin) => set({ wakeMin })} />
      <TimeRuler label="I usually go to bed at" value={d.bedMin ?? 23 * 60} onChange={(bedMin) => set({ bedMin })} />
      <RulerPicker label="Daily water goal" value={d.waterGoalMl / 1000} min={1} max={5} step={0.1} unit="L" onChange={(l) => set({ waterGoalMl: Math.round(l * 1000) })} accent={C.skyInk} />
    </View>
  );
}

/** The result: calories and macros, with how they were worked out. */
export function PlanCard({ f: { final } }: P) {
  const t = computeTargets(final);
  const m = maintenanceKcal(final);
  const diff = t.kcal - m;
  return (
    <Card tone="ink" style={{ gap: 12, padding: 18 }}>
      <T w="bold" size={13} color="#A9AEB6">Your daily plan</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <CountUp w="extrabold" size={44} color={C.lime} value={t.kcal} format={fmt} style={{ letterSpacing: -1.5 }} />
        <T w="bold" size={14} color="#fff">kcal a day</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[{ l: 'Protein', v: t.proteinG }, { l: 'Carbs', v: t.carbsG }, { l: 'Fat', v: t.fatG }, { l: 'Fibre', v: t.fiberG }].map((x) => (
          <View key={x.l} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, paddingVertical: 10, alignItems: 'center' }}>
            <T w="extrabold" size={15} color="#fff">{x.v} g</T>
            <T w="semibold" size={11} color="#A9AEB6">{x.l}</T>
          </View>
        ))}
      </View>
      <T size={12} color="#A9AEB6" style={{ lineHeight: 18 }}>
        Your body uses about {fmt(Math.round(m / 10) * 10)} kcal a day{final.learnedKcal ? ', corrected by your own weigh-ins' : ''}. {Math.abs(diff) < 30 ? 'Your plan keeps you there.' : `Your plan is ${fmt(Math.abs(diff))} ${diff < 0 ? 'below' : 'above'} that.`}
      </T>
    </Card>
  );
}
