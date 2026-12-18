// The first-time tour: a soft spotlight flows from one part of Today to the next, with a glass note
// beside it. Screens register the parts with `tourSpot`.
import { usePathname } from 'expo-router';
import { useEffect, useState, type ComponentRef } from 'react';
import { BackHandler, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pageScroll, setNavOpen } from '@/lib/navScroll';
import { useStore } from '@/lib/store';
import { C, isDark } from '@/theme/tokens';
import { Glass, type GlassTarget } from './Glass';
import { PressScale, tap } from './Motion';
import { TAB_BAR_H } from './TabBar';
import { T } from './ui';

type Part = ComponentRef<typeof View> | null;
type Spot = 'profile' | 'hero' | 'next';
type Box = { x: number; y: number; w: number; h: number; r: number };
const spots: Partial<Record<Spot, Part>> = {};
let scroller: ((y: number) => void) | null = null;
/** Give this as the `ref` of the part, on a View with `collapsable={false}`. */
const setters = {
  profile: (v: Part) => { spots.profile = v; },
  hero: (v: Part) => { spots.hero = v; },
  next: (v: Part) => { spots.next = v; },
};
export const tourSpot = (id: Spot) => setters[id];
/** Today tells the tour how to scroll itself, so a part further down can be brought into view. */
export const onTourStart = (fn: ((y: number) => void) | null) => { scroller = fn; };

const STEPS: { at: Spot | 'snap' | 'bar'; title: string; text: string }[] = [
  { at: 'hero', title: 'What you have left', text: 'The big number is the calories left for today. It moves with every meal, and with your watch once it is connected.' },
  { at: 'next', title: 'Your next meal', text: 'An idea that fits what is left and how you eat. Once Mohitly knows your usuals, one tap logs them.' },
  { at: 'snap', title: 'Snap your plate', text: 'Take a photo and the dishes are named and counted. You can fix a dish or its portion before saving.' },
  { at: 'bar', title: 'Four places to know', text: 'Today, your food diary, your trends, and You: your level, badges, health records and watch. The bar tucks away while you scroll.' },
  { at: 'profile', title: 'Everything about you', text: 'Your goal, body report, reminders and settings live behind your initial.' },
];
const AnimatedPath = Animated.createAnimatedComponent(Path);
const SPRING = { damping: 17, stiffness: 120, mass: 0.9 };

export function Tour({ target }: { target?: GlassTarget }) {
  const { state } = useStore();
  const path = usePathname();
  if (!state.onboarded || state.tourDone || path !== '/') return null;
  return <Run target={target} />;
}

function Run({ target }: { target?: GlassTarget }) {
  const { dispatch } = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [step, setStep] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const s = STEPS[step];
  const x = useSharedValue(width / 2), y = useSharedValue(height / 3), w = useSharedValue(0), h = useSharedValue(0), r = useSharedValue(30);

  // Measured a moment after the step starts, once cards have settled.
  useEffect(() => {
    const bar: Box = { x: 12, y: height - Math.max(insets.bottom, 12) - TAB_BAR_H - 4, w: width - 24, h: TAB_BAR_H + 8, r: (TAB_BAR_H + 8) / 2 };
    const go = (b: Box) => {
      setBox(b);
      for (const [v, to] of [[x, b.x], [y, b.y], [w, b.w], [h, b.h], [r, b.r]] as const) v.set(still ? to : withSpring(to, SPRING));
    };
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(setTimeout(fn, ms)); };
    const skip = () => setStep((n) => Math.min(STEPS.length - 1, n + 1));
    // Measure the part; if it is off screen, scroll it into view first and measure again.
    const measure = (tries: number) => {
      const v = s.at === 'snap' || s.at === 'bar' ? null : spots[s.at];
      if (!v) return skip();
      v.measureInWindow((vx, vy, vw, vh) => {
        if (!vw) return skip();
        const off = vy < insets.top || vy + vh > height - 150;
        if (off && tries > 0 && scroller) {
          scroller(Math.max(0, pageScroll.get() + vy - height * 0.28));
          return later(() => { setNavOpen(true); measure(tries - 1); }, 450);
        }
        const pad = s.at === 'profile' ? 6 : 8;
        const b = Math.min(vy + vh + pad, height - 110);
        go({ x: vx - pad, y: vy - pad, w: vw + pad * 2, h: b - vy + pad, r: s.at === 'profile' ? (vw + pad * 2) / 2 : 34 });
      });
    };
    const back = s.at === 'snap' || s.at === 'bar' || step === 0;
    if (back) { scroller?.(0); setNavOpen(true); }
    later(() => {
      if (s.at === 'bar') return go(bar);
      if (s.at === 'snap') return go({ x: width / 2 - 38, y: bar.y - 2, w: 76, h: 76, r: 38 });
      measure(1);
    }, step === 0 ? 900 : back ? 450 : 20);
    return () => timers.forEach(clearTimeout);
  }, [step, s.at, width, height, insets.bottom, insets.top, still, x, y, w, h, r]);

  const end = () => { tap(); dispatch({ type: 'tourDone', done: true }); };
  const next = () => { if (step === STEPS.length - 1) end(); else { tap(); setStep(step + 1); } };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step) setStep(step - 1); else dispatch({ type: 'tourDone', done: true }); return true; });
    return () => sub.remove();
  }, [step, dispatch]);

  const hole = useAnimatedProps(() => {
    const a = x.value, b = y.value, ww = Math.max(0, w.value), hh = Math.max(0, h.value), q = Math.max(0, Math.min(r.value, ww / 2, hh / 2));
    return { d: `M0 0H${width}V${height + 80}H0Z M${a + q} ${b}H${a + ww - q}A${q} ${q} 0 0 1 ${a + ww} ${b + q}V${b + hh - q}A${q} ${q} 0 0 1 ${a + ww - q} ${b + hh}H${a + q}A${q} ${q} 0 0 1 ${a} ${b + hh - q}V${b + q}A${q} ${q} 0 0 1 ${a + q} ${b}Z` };
  });
  const below = box ? box.y + box.h < height * 0.58 : true;
  const note = useAnimatedStyle(() => ({ transform: [{ translateY: below ? y.value + h.value + 16 : 0 }] }), [below]);

  return (
    <Animated.View entering={FadeIn.duration(250)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityViewIsModal>
      <Pressable accessibilityLabel="Next tip" onPress={next} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Svg width={width} height={height + 80}><AnimatedPath animatedProps={hole} fill={isDark() ? '#000' : C.ink} fillOpacity={isDark() ? 0.74 : 0.62} fillRule="evenodd" /></Svg>
      </Pressable>
      {box && (
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 18, right: 18, alignItems: 'center' }, below ? { top: 0 } : { bottom: height - box.y + 16 }, note]}>
          <Animated.View key={step} entering={FadeInDown.springify().damping(15).stiffness(150)} style={{ width: '100%', maxWidth: 460, borderRadius: 30, padding: 20, gap: 14 }}>
            <Glass target={target} radius={30} tint={isDark() ? 'rgba(34,36,41,0.82)' : 'rgba(255,255,255,0.84)'} />
            <View style={{ gap: 6 }}>
              <T w="extrabold" size={20}>{s.title}</T>
              <T w="semibold" size={14} style={{ lineHeight: 21 }}>{s.text}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {STEPS.map((q, i) => <View key={q.at} style={{ width: i === step ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? C.limeEdge : C.navIdle, opacity: i === step ? 1 : 0.5 }} />)}
              <View style={{ flex: 1 }} />
              {step < STEPS.length - 1 && <Pressable accessibilityRole="button" onPress={end} hitSlop={10} style={{ paddingHorizontal: 12, paddingVertical: 10 }}><T w="bold" size={13}>Skip</T></Pressable>}
              <PressScale accessibilityRole="button" onPress={next} style={{ height: 44, borderRadius: 22, backgroundColor: C.lime, paddingHorizontal: 20, justifyContent: 'center' }}>
                <T w="extrabold" size={14} color={C.onLime}>{step === STEPS.length - 1 ? 'Got it' : 'Next'}</T>
              </PressScale>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </Animated.View>
  );
}
