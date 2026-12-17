import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { MadeBy } from '@/components/MadeBy';
import { BmiGauge } from '@/components/BmiGauge';
import { Icon, type IconName } from '@/components/Icon';
import { Field, Segmented } from '@/components/Field';
import { Appear, PressScale, tick } from '@/components/Motion';
import { RulerPicker } from '@/components/RulerPicker';
import { Button, Card, IconButton, Label, T, StatusShield, Toggle } from '@/components/ui';
import { bmi, BMI_BANDS, bmiBand, goalFor, healthyRange, PACE_KG_PER_WEEK, suggestedTarget, targetDate, weeksToTarget } from '@/lib/body';
import { closeModal } from '@/lib/nav';
import { computeTargets, fmt } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import type { Activity, Profile as P, Sex } from '@/lib/types';
import { C } from '@/theme/tokens';

const kg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;
const BAND_RANGES = ['< 18.5', '18.5–22.9', '23–24.9', '25+'];

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [sex, setSex] = useState<Sex>(p.sex);
  const [age, setAge] = useState(Math.max(18, p.age));
  const [height, setHeight] = useState(p.heightCm);
  const [weight, setWeight] = useState(p.weightKg);
  const [target, setTarget] = useState(p.targetWeightKg ?? suggestedTarget(p) ?? p.weightKg);
  const [targetKey, setTargetKey] = useState(0); // remounts the target ruler when a suggestion is applied
  const [activity, setActivity] = useState<Activity>(p.activity);
  const [water, setWater] = useState(p.waterGoalMl / 1000);

  // No plan goes below a healthy weight. What weigh-ins taught is kept unless the activity level changes.
  const lowest = Math.min(weight, healthyRange(height).min);
  const safeTarget = Math.max(target, lowest);
  const goal = goalFor(weight, safeTarget);
  const draft: P = { learnedKcal: activity === p.activity ? p.learnedKcal : undefined, name: name.trim(), sex, age, heightCm: height, weightKg: weight, targetWeightKg: safeTarget, activity, goal, waterGoalMl: Math.round(water * 1000), isSet: true };
  const t = computeTargets(draft);
  const value = bmi(weight, height);
  const band = bmiBand(value);
  const range = healthyRange(height);
  const suggestion = suggestedTarget(draft);
  const weeks = weeksToTarget(weight, safeTarget);

  const applyTarget = (v: number) => { tick(); setTarget(v); setTargetKey((k) => k + 1); };
  const save = () => { dispatch({ type: 'profile', profile: draft }); closeModal(); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop variant="profile" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="close" label="Close" onPress={() => closeModal()} />
          <View style={{ flex: 1 }}><Label>Profile</Label><T w="extrabold" size={26}>Body & goals</T></View>
        </View>

        <Appear index={0} style={{ gap: 12 }}>
          <Field label="Name" value={name} onChange={setName} placeholder="Your first name" />
          <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup" accessibilityLabel="Sex, for the calorie formula">
            {(['female', 'male'] as const).map((s) => {
              const on = s === sex;
              return (
                <PressScale key={s} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setSex(s)}
                  style={{ flex: 1, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.inverse : C.card }}>
                  <T w="extrabold" size={15} color={on ? C.lime : C.ink}>{s === 'female' ? 'Female' : 'Male'}</T>
                </PressScale>
              );
            })}
          </View>
        </Appear>

        <Appear index={1} style={{ gap: 10 }}>
          <RulerPicker label="Age" value={age} min={18} max={90} unit="yrs" onChange={setAge} />
          <RulerPicker label="Height" value={height} min={120} max={220} unit="cm" onChange={setHeight} hint={feetInches(height)} />
          <RulerPicker label="Weight" value={weight} min={30} max={180} step={0.5} unit="kg" onChange={setWeight} />
        </Appear>

        <Appear index={2}>
          <Card style={{ alignItems: 'center', paddingVertical: 18, gap: 2 }}>
            <Label>Body mass index</Label>
            <BmiGauge value={value} width={240} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T w="extrabold" size={36}>{value.toFixed(1)}</T>
              <View style={{ backgroundColor: band.color, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
                <T w="extrabold" size={12} color="#fff">{band.label}</T>
              </View>
            </View>
            <T size={12} color={C.muted} style={{ textAlign: 'center' }}>
              Healthy weight for {height} cm: <T w="extrabold" size={12}>{kg(range.min)} – {kg(range.max)}</T>
            </T>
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
        </Appear>

        <Appear index={3} style={{ gap: 10 }}>
          <T w="extrabold" size={15}>Target weight</T>
          <RulerPicker key={targetKey} label="I want to reach" value={target} min={30} max={180} step={0.5} unit="kg" onChange={setTarget} accent={C.orange} />
          {suggestion != null && Math.abs(suggestion - target) >= 0.5 && (
            <PressScale onPress={() => applyTarget(suggestion)} accessibilityRole="button" accessibilityLabel={`Use the suggested target of ${kg(suggestion)}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.sky, borderRadius: 16, padding: 14 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T w="extrabold" size={13} color={C.skyInk}>Suggested first goal: {kg(suggestion)}</T>
                <T size={11} color={C.skyInk}>{weight > range.max ? 'At most 10% of your weight, towards the healthy range.' : 'A step up into the healthy range.'}</T>
              </View>
              <View style={{ backgroundColor: C.skyInk, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}><T w="extrabold" size={12} color={C.sky}>Use</T></View>
            </PressScale>
          )}
          {target < lowest && (
            <T w="semibold" size={12} color={C.warn} style={{ lineHeight: 18 }}>{kg(target)} is under a healthy weight for your height, so your plan stops at {kg(lowest)}.</T>
          )}
          <Card tone={goal === 'maintain' ? 'white' : 'lime'} style={{ gap: 4 }}>
            {goal === 'maintain' ? (
              <>
                <T w="extrabold" size={16}>Maintain {kg(weight)}</T>
                <T size={12} color={C.muted}>{band.label === 'Healthy' ? 'You are in the healthy range. Keep it steady.' : 'Set a target above to get a plan.'}</T>
              </>
            ) : (
              <>
                <T w="extrabold" size={16}>{goal === 'lose' ? 'Lose' : 'Gain'} {kg(Math.round(Math.abs(weight - safeTarget) * 10) / 10)}</T>
                <T w="semibold" size={12}>At {PACE_KG_PER_WEEK[goal]} kg a week: about {weeks} weeks, around {targetDate(weeks ?? 0)}.</T>
              </>
            )}
          </Card>
        </Appear>

        <Appear index={4} style={{ gap: 12 }}>
          <Segmented label="How active are you?" value={activity} onChange={(v) => { tick(); setActivity(v); }} options={[
            { value: 'sedentary', label: 'Desk job' }, { value: 'light', label: 'Light' }, { value: 'moderate', label: 'Moderate' }, { value: 'active', label: 'Very active' },
          ]} />
          <RulerPicker label="Daily water goal" value={water} min={1} max={5} step={0.1} unit="L" onChange={setWater} accent={C.skyInk} />
        </Appear>

        <Appear index={5}>
          <Card tone="ink" style={{ gap: 10, padding: 18 }}>
            <Label color="#A9AEB6">Your daily plan</Label>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <T w="extrabold" size={36} color={C.lime}>{fmt(t.kcal)}</T>
              <T w="bold" size={13} color="#fff">kcal a day</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[{ l: 'Protein', v: t.proteinG }, { l: 'Carbs', v: t.carbsG }, { l: 'Fat', v: t.fatG }, { l: 'Fibre', v: t.fiberG }].map((m) => (
                <View key={m.l} style={{ flex: 1, backgroundColor: '#22252A', borderRadius: 12, paddingVertical: 8, alignItems: 'center' }}>
                  <T w="extrabold" size={15} color="#fff">{m.v} g</T>
                  <T w="semibold" size={10} color="#A9AEB6">{m.l}</T>
                </View>
              ))}
            </View>
            <T size={11} color="#A9AEB6" style={{ lineHeight: 16 }}>
              Mifflin-St Jeor estimate for your activity{goal === 'lose' ? ', minus 500 kcal a day' : goal === 'gain' ? ', plus 300 kcal a day' : ''}{draft.learnedKcal ? ', corrected by your check-in' : ''}. Protein 1.2 g per kg of body weight.
            </T>
          </Card>
        </Appear>

        <Button title="Save" icon="check" onPress={save} />
        <T size={11} color={C.muted} style={{ lineHeight: 16 }}>For healthy adults. Ask a doctor before following a calorie plan if you are pregnant or breastfeeding, have a health condition, or have had an eating disorder.</T>

        <Appear index={6} style={{ gap: 10, marginTop: 8 }}>
          <T w="extrabold" size={15}>Appearance</T>
          <Card style={{ gap: 14 }}>
            <Segmented label="Theme" value={state.theme} onChange={(v) => { tick(); dispatch({ type: 'theme', theme: v }); }} options={[
              { value: 'auto', label: 'Match phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' },
            ]} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T w="bold" size={13}>Keep the tab bar open</T>
                <T size={11} color={C.muted}>Off: it tucks into a small pill while you scroll down.</T>
              </View>
              <Toggle on={state.navPinned} label="Keep the tab bar open" onPress={() => { tick(); dispatch({ type: 'navPinned', on: !state.navPinned }); }} />
            </View>
          </Card>
        </Appear>

        <Appear index={7} style={{ gap: 10, marginTop: 8 }}>
          <T w="extrabold" size={15}>Plan & insights</T>
          <LinkRow icon="spark" title="Your patterns" note="What your own data says about your sleep, food and energy" href="/insights" />
          <LinkRow icon="scale" title="Weekly check-in" note={p.learnedKcal ? 'Your plan is tuned to your own weigh-ins' : 'Tune your calories to what your body really uses'} href="/checkin" />
          <LinkRow icon="calendar" title="Weekly calorie bank" note={state.bank.on ? `On · ${state.bank.events.length} big day${state.bank.events.length === 1 ? '' : 's'} planned` : 'Save up for weddings and festivals'} href="/bank" />
          <LinkRow icon="clock" title="Fasting" note={state.fast ? 'A fast is running' : 'Navratri, Ekadashi, Ramadan or 16:8'} href="/fasting" />
          <LinkRow icon="image" title="Food memories" note="Your week in plate photos" href="/memories" />
          <LinkRow icon="chart" title="Future you" note="Your weight in 12 weeks, from what you really eat" href="/future" />
          <LinkRow icon="search" title="Menu helper" note="Photograph a restaurant menu for the best picks" href="/menu" />
          <LinkRow icon="drop" title="Chai & sugar" note={`Hidden sugar and caffeine · ${state.chaiSugarTsp} tsp a cup`} href="/sugar" />
          <LinkRow icon="target" title="Portion sizes" note="What a katori, roti and ladle look like" href="/portions" />
        </Appear>

        <Appear index={8} style={{ gap: 10, marginTop: 8 }}>
          <T w="extrabold" size={15}>More</T>
          <LinkRow icon="folder" title="Backup & restore" note={state.backup.lastAt ? `Last backup ${new Date(state.backup.lastAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'Keep a copy before you uninstall or change phones'} href="/backup" />
          <LinkRow icon="trophy" title="Achievements" note="Badges, points and rewards" href="/achievements" />
          <LinkRow icon="chart" title="Reports" note="Weekly, monthly and yearly summaries" href="/reports" />
          <LinkRow icon="shield" title="Privacy" note="What is stored, and how to erase it" href="/privacy" />
          <LinkRow icon="heart" title="About Mohitly" note="Version, photo credits and the maker" href="/about" />
        </Appear>

        <MadeBy />
      </ScrollView>
      <StatusShield />
    </KeyboardAvoidingView>
  );
}

function LinkRow({ icon, title, note, href }: { icon: IconName; title: string; note: string; href: string }) {
  return (
    <PressScale onPress={() => router.push(href as Href)} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, padding: 14 }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.inverse, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={C.lime} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="extrabold" size={14}>{title}</T>
        <T size={11} color={C.muted}>{note}</T>
      </View>
      <Icon name="chevron" size={16} color={C.navIdle} />
    </PressScale>
  );
}

function feetInches(cm: number) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
}
