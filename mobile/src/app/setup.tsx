// The first-time questions, one idea per page, ending with the finished plan. It can be left at any
// point; whatever is missing can be filled in later in the profile.
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInLeft, SlideInRight, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Confetti } from '@/components/Art';
import { Glyph, type GlyphName } from '@/components/Glyphs';
import { Appear, Fill, tap } from '@/components/Motion';
import { ActivityFields, BasicsFields, BmiCard, BodyFields, FoodFields, GoalFields, HealthFields, PlanCard, RoutineFields, ShapeFields } from '@/components/ProfileFields';
import { Button, Card, IconButton, T, Toggle } from '@/components/ui';
import { askPermission } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { useProfileDraft, type Draft } from '@/lib/useProfileDraft';
import { C } from '@/theme/tokens';

type Step = { glyph: GlyphName; title: string; why: string; body: (f: Draft) => React.ReactNode; optional?: boolean };
const STEPS: Step[] = [
  { glyph: 'pen', title: 'First, who are you?', why: 'So your plan is about you, not an average.', body: (f) => <BasicsFields f={f} /> },
  { glyph: 'scale', title: 'Your body', why: 'These decide how much energy you use at rest.', body: (f) => <><BodyFields f={f} /><BmiCard f={f} /></> },
  { glyph: 'target', title: 'Where do you want to be?', why: 'A small first goal works better than a big one.', body: (f) => <GoalFields f={f} /> },
  { glyph: 'run', title: 'How do you move?', why: 'This can change your calories by 500 a day or more.', body: (f) => <ActivityFields f={f} />, optional: true },
  { glyph: 'diary', title: 'What is on your plate?', why: 'Meal ideas will fit how you eat.', body: (f) => <FoodFields f={f} />, optional: true },
  { glyph: 'heart', title: 'Your health', why: 'For advice that suits you and a better body report.', body: (f) => <><HealthFields f={f} /><ShapeFields f={f} /></>, optional: true },
  { glyph: 'sunrise', title: 'Your day', why: 'So reminders come when you are awake.', body: (f) => <><RoutineFields f={f} /><RemindersCard /></>, optional: true },
];

export default function Setup() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const f = useProfileDraft();
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const done = step === STEPS.length;
  const s = STEPS[step];

  const go = (to: number) => { tap(); setBack(to < step); setStep(to); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const leave = () => {
    dispatch({ type: 'onboarded' });
    if (router.canGoBack() && state.onboarded) router.back(); else router.replace('/');
  };
  const finish = () => { f.save(); leave(); };

  // The phone's back button goes one question back.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step === 0) return false; setBack(true); setStep(step - 1); return true; });
    return () => sub.remove();
  }, [step]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 18, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 }}>
          {step > 0 && <IconButton name="back" label="Previous question" onPress={() => go(step - 1)} />}
          <View style={{ flex: 1 }}><Fill pct={(step + 1) / (STEPS.length + 1)} height={10} color={C.lime} track={C.track} /></View>
          {!done && <Pressable accessibilityRole="button" hitSlop={10} onPress={leave}><T w="bold" size={13} color={C.muted}>Later</T></Pressable>}
        </View>
      </View>

      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 24, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Animated.View key={step} entering={(back ? SlideInLeft : SlideInRight).springify().damping(19).stiffness(150)} exiting={FadeOut.duration(80)} style={{ gap: 20 }}>
          {done ? <Reveal f={f} /> : (
            <>
              <View style={{ gap: 10 }}>
                <Bounce><View style={{ width: 60, height: 60, borderRadius: 22, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Glyph name={s.glyph} size={32} color={C.onLime} /></View></Bounce>
                <T w="extrabold" size={28} style={{ lineHeight: 34 }}>{s.title}</T>
                <T size={14} color={C.muted} style={{ lineHeight: 20 }}>{s.why}</T>
              </View>
              <View style={{ gap: 12 }}>{s.body(f)}</View>
            </>
          )}
        </Animated.View>
      </ScrollView>

      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: insets.bottom + 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {done ? <Button title="Start my day" icon="arrow" onPress={finish} /> : <Button title={step === STEPS.length - 1 ? 'See my plan' : 'Continue'} icon="arrow" onPress={() => go(step + 1)} />}
      </View>
      {done && <Animated.View entering={FadeIn} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><Confetti width={width} height={height} count={22} /></Animated.View>}
    </KeyboardAvoidingView>
  );
}

function Bounce({ children }: { children: React.ReactNode }) {
  const v = useSharedValue(0);
  useEffect(() => { v.set(withDelay(120, withSpring(1, { mass: 1, damping: 8, stiffness: 140 }))); }, [v]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 0.5 + v.value * 0.5 }, { rotate: `${(1 - v.value) * -14}deg` }] }));
  return <Animated.View style={[{ alignSelf: 'flex-start' }, a]}>{children}</Animated.View>;
}

function RemindersCard() {
  const { state, dispatch } = useStore();
  const [refused, setRefused] = useState(false);
  const on = state.reminders.on;
  const flip = async () => {
    if (on) return dispatch({ type: 'reminders', patch: { on: false } });
    const ok = await askPermission();
    setRefused(!ok);
    if (ok) dispatch({ type: 'reminders', patch: { on: true } });
  };
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <T w="extrabold" size={14}>Gentle reminders</T>
        <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{refused ? 'Notifications are off for Mohitly in your phone’s settings.' : 'Meals, water and your weekly weigh-in. Skipped when already done.'}</T>
      </View>
      <Toggle on={on} label="Gentle reminders" onPress={flip} />
    </Card>
  );
}

/** A short "working it out" moment, then the plan. */
function Reveal({ f }: { f: Draft }) {
  const [ready, setReady] = useState(false);
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }));
    const id = setTimeout(() => setReady(true), 950);
    return () => clearTimeout(id);
  }, [v]);
  const drop = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + Math.sin(v.value * Math.PI * 4) * 0.12 }, { scaleY: 1 - Math.sin(v.value * Math.PI * 4) * 0.12 }] }));
  if (!ready) {
    return (
      <View style={{ alignItems: 'center', gap: 18, paddingTop: 120 }}>
        <Animated.View style={[{ width: 92, height: 92, borderRadius: 46, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }, drop]}><Glyph name="target" size={44} color={C.onLime} /></Animated.View>
        <T w="extrabold" size={18}>Working out your plan</T>
      </View>
    );
  }
  const name = f.final.name.split(' ')[0];
  return (
    <View style={{ gap: 14 }}>
      <Appear index={0} style={{ gap: 6 }}>
        <T w="extrabold" size={30} style={{ lineHeight: 36 }}>{name ? `${name}, this is your plan` : 'This is your plan'}</T>
        <T size={14} color={C.muted} style={{ lineHeight: 20 }}>It gets more accurate as you log meals and weigh in once a week.</T>
        {!f.d.work && <T w="semibold" size={13} color={C.warn} style={{ lineHeight: 19 }}>You skipped how you move, so this assumes a moderately active day. Go back and answer it for a truer number.</T>}
      </Appear>
      <Appear index={2}><PlanCard f={f} /></Appear>
      <Appear index={4}><GoalNote f={f} /></Appear>
      <T size={12} color={C.muted} style={{ lineHeight: 18 }}>For adults, and not medical advice. Ask a doctor first if you are pregnant or breastfeeding, have a health condition, or have had an eating disorder.</T>
    </View>
  );
}

function GoalNote({ f: { final, d } }: { f: Draft }) {
  const items: [GlyphName, string][] = [
    ['drop', `${(final.waterGoalMl / 1000).toFixed(1)} litres of water a day`],
    ['target', final.goal === 'maintain' ? `Stay around ${d.weightKg} kg` : `${final.goal === 'lose' ? 'Down' : 'Up'} from ${d.weightKg} to ${final.targetWeightKg} kg`],
    ['calendar', 'One weigh-in a week to keep the plan right'],
  ];
  return (
    <Card style={{ gap: 14, padding: 18 }}>
      {items.map(([g, t]) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Glyph name={g} size={22} color={C.ink} /><T w="bold" size={14} style={{ flex: 1 }}>{t}</T>
        </View>
      ))}
    </Card>
  );
}
