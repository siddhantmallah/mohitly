// First-launch welcome: five swipeable pages that show what the app does, then profile setup.
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, {
  Easing, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BmiGauge } from '@/components/BmiGauge';
import { Icon, type IconName } from '@/components/Icon';
import { PressScale, tap, tick } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { LIGHT_C as C } from '@/theme/tokens';

type Page = { kicker: string; title: string; body: string; bg: string; fg: string; sub: string; art: () => React.ReactNode };

const PAGES: Page[] = [
  {
    kicker: 'Welcome to Mohitly', title: 'Eat smart,\nthe Indian way.',
    body: 'Count calories, track your body and link your band. Everything stays on your phone: no sign-in, no internet needed.',
    bg: C.ink, fg: '#FFFFFF', sub: '#A9AEB6', art: () => <HelloArt />,
  },
  {
    kicker: 'Snap & Count', title: 'Point. Shoot.\nKnow your plate.',
    body: 'Tap the camera, frame your thali and Mohitly names each dish with its calories, protein, carbs and fat in seconds.',
    bg: C.lime, fg: C.ink, sub: '#3D4A12', art: () => <SnapArt />,
  },
  {
    kicker: '1,100+ foods', title: 'Dal, dosa, paneer,\nall in here.',
    body: 'Search Indian dishes and proteins, then pick a portion: a katori, a roti, a plate. No typing grams.',
    bg: '#F2F3F5', fg: C.ink, sub: C.muted, art: () => <FoodArt />,
  },
  {
    kicker: 'Your body', title: 'Your BMI and a goal\nthat fits you.',
    body: 'Slide to set age, height and weight. Mohitly works out your BMI on Indian ranges, a healthy target and a daily plan.',
    bg: C.sky, fg: C.ink, sub: C.skyInk, art: () => <BodyArt />,
  },
  {
    kicker: 'Your band', title: 'Steps, sleep and heart,\nin one place.',
    body: 'Link Amazfit (Zepp), Samsung, Fitbit or Google Fit through Health Connect. Health records keep your readings and lab reports.',
    bg: '#1B1D21', fg: '#FFFFFF', sub: '#A9AEB6', art: () => <BandArt />,
  },
];

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { dispatch } = useStore();
  const x = useSharedValue(0);
  const list = useRef<Animated.ScrollView>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;

  const onScroll = useAnimatedScrollHandler((e) => { x.set(e.contentOffset.x); });
  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) { tick(); setPage(p); }
  };

  const finish = (setUp: boolean) => {
    tap();
    dispatch({ type: 'onboarded' });
    router.replace('/');
    if (setUp) setTimeout(() => router.push('/profile'), 450);
  };
  const next = () => {
    if (last) return finish(true);
    tap();
    list.current?.scrollTo({ x: (page + 1) * width, animated: true });
    setPage(page + 1);
  };

  // Animations run on the UI thread and may only touch plain numbers and strings, never PAGES
  // itself (it holds the drawing functions).
  const inputs = PAGES.map((_, i) => i * width);
  const bg = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, inputs, PAGE_BG) }));
  const fgText = useAnimatedStyle(() => ({ color: interpolateColor(x.value, inputs, PAGE_FG) }));
  const button = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, inputs, BUTTON_BG) }));
  const buttonIcon = PAGES[page].bg === C.lime ? C.lime : C.ink;
  const artH = Math.min(380, height * 0.44);

  return (
    <Animated.View style={[{ flex: 1 }, bg]}>
      <StatusBar style={PAGES[page].fg === '#FFFFFF' ? 'light' : 'dark'} />
      <Animated.ScrollView
        ref={list}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onSettle}
      >
        {PAGES.map((p, i) => (
          <Slide key={p.kicker} page={p} index={i} x={x} width={width} artH={artH} top={insets.top} />
        ))}
      </Animated.ScrollView>

      <View style={{ position: 'absolute', top: insets.top + 8, right: 16 }}>
        {!last && (
          <Pressable onPress={() => finish(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip the tour"
            style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            <Animated.Text style={[{ fontFamily: 'Manrope_700Bold', fontSize: 14 }, fgText]}>Skip</Animated.Text>
          </Pressable>
        )}
      </View>

      {last && (
        <Pressable onPress={() => router.push('/privacy')} hitSlop={8} accessibilityRole="link" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 100 }}>
          <T w="medium" size={12} color="#A9AEB6" style={{ lineHeight: 18 }}>For adults, and not medical advice. <T w="bold" size={12} color="#FFFFFF" style={{ textDecorationLine: 'underline' }}>Privacy policy</T></T>
        </Pressable>
      )}

      <View style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {PAGES.map((p, i) => <Dot key={p.kicker} i={i} x={x} width={width} />)}
        </View>
        <PressScale onPress={next} accessibilityRole="button" accessibilityLabel={last ? 'Set up my profile' : 'Next page'}>
          <Animated.View style={[{ height: 60, minWidth: 60, borderRadius: 30, paddingHorizontal: last ? 24 : 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, button]}>
            {last && <T w="extrabold" size={15} color={buttonIcon}>Set up my profile</T>}
            <Icon name="arrow" size={22} color={buttonIcon} stroke={2.2} />
          </Animated.View>
        </PressScale>
      </View>
    </Animated.View>
  );
}

const PAGE_BG = PAGES.map((p) => p.bg);
const PAGE_FG = PAGES.map((p) => p.fg);
const BUTTON_BG = PAGES.map((p) => (p.bg === C.lime ? C.ink : C.lime));
const DOT_BG = PAGES.map((p) => (p.bg === C.lime ? C.ink : p.fg));

function Slide({ page, index, x, width, artH, top }: { page: Page; index: number; x: SharedValue<number>; width: number; artH: number; top: number }) {
  // The picture moves slower than the page and the text fades and rises in: a layered, parallax feel.
  const art = useAnimatedStyle(() => {
    const d = (x.value - index * width) / width; // -1 .. 0 .. 1
    return {
      transform: [{ translateX: d * width * 0.45 }, { scale: interpolate(Math.abs(d), [0, 1], [1, 0.82]) }],
      opacity: interpolate(Math.abs(d), [0, 0.8], [1, 0]),
    };
  });
  const text = useAnimatedStyle(() => {
    const d = Math.abs((x.value - index * width) / width);
    return { opacity: interpolate(d, [0, 0.5], [1, 0], 'clamp'), transform: [{ translateY: interpolate(d, [0, 1], [0, 30]) }] };
  });
  return (
    <View style={{ width, paddingTop: top + 56, paddingHorizontal: 24 }}>
      <Animated.View style={[{ height: artH, alignItems: 'center', justifyContent: 'center' }, art]}>
        {page.art()}
      </Animated.View>
      <Animated.View style={[{ gap: 10, marginTop: 8 }, text]}>
        <T w="extrabold" size={12} color={page.sub}>{page.kicker}</T>
        <T w="extrabold" size={30} color={page.fg} style={{ lineHeight: 36 }}>{page.title}</T>
        <T w="medium" size={15} color={page.sub} style={{ lineHeight: 22 }}>{page.body}</T>
      </Animated.View>
    </View>
  );
}

function Dot({ i, x, width }: { i: number; x: SharedValue<number>; width: number }) {
  const inputs = PAGES.map((_, k) => k * width);
  const style = useAnimatedStyle(() => {
    const d = Math.abs(x.value / width - i);
    return {
      width: interpolate(d, [0, 1], [26, 8], 'clamp'),
      opacity: interpolate(d, [0, 1], [1, 0.35], 'clamp'),
      backgroundColor: interpolateColor(x.value, inputs, DOT_BG),
    };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4 }, style]} />;
}

// ---- illustrations --------------------------------------------------------------------------

/** Gentle endless bobbing, each item out of step with the next. */
function useFloat(delay: number, range = 8) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [v, delay]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: (v.value - 0.5) * range * 2 }] }));
}

/** Pops in with a spring the first time it mounts. */
function usePop(delay: number) {
  const v = useSharedValue(0);
  useEffect(() => { v.set(withDelay(delay, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }))); }, [v, delay]);
  return useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.6 + v.value * 0.4 }] }));
}

function Chip({ label, icon, bg, fg, delay, style }: { label: string; icon?: IconName; bg: string; fg: string; delay: number; style: object }) {
  const float = useFloat(delay);
  const pop = usePop(300 + delay / 2);
  return (
    <Animated.View style={[{ position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: bg, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 }, style, float, pop]}>
      {icon && <Icon name={icon} size={15} color={fg} stroke={2} />}
      <T w="bold" size={13} color={fg}>{label}</T>
    </Animated.View>
  );
}

function HelloArt() {
  const spin = useSharedValue(0);
  useEffect(() => { spin.set(withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1)); }, [spin]);
  const orbit = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  return (
    <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 280, height: 280, borderRadius: 140, borderWidth: 1.5, borderColor: '#2A2D33', borderStyle: 'dashed' }, orbit]} />
      <Ring size={190} stroke={16} progress={0.72} color={C.lime} track="#2A2D33" delay={250}>
        <T w="extrabold" size={44} color={C.lime}>M</T>
        <T w="bold" size={12} color="#A9AEB6">mohitly</T>
      </Ring>
      <Chip label="Offline" icon="check" bg={C.lime} fg={C.ink} delay={0} style={{ top: 18, left: 6 }} />
      <Chip label="No sign-in" icon="user" bg="#FFFFFF" fg={C.ink} delay={500} style={{ top: 60, right: -6 }} />
      <Chip label="Indian foods" icon="food" bg={C.orange} fg="#FFFFFF" delay={900} style={{ bottom: 26, left: 20 }} />
    </View>
  );
}

function SnapArt() {
  const scan = useSharedValue(0);
  useEffect(() => {
    scan.set(withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })), -1));
  }, [scan]);
  const line = useAnimatedStyle(() => ({ top: 24 + scan.value * 212 }));
  const bowls = [
    { c: '#E9B44C', x: 58, y: 64, s: 62 }, // dal
    { c: '#F4F1E8', x: 150, y: 52, s: 70 }, // rice
    { c: '#E2723D', x: 66, y: 146, s: 58 }, // paneer
    { c: '#C98B4F', x: 150, y: 146, s: 64 }, // roti
  ];
  return (
    <View style={{ width: 290, height: 300, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 260, height: 260, borderRadius: 34, backgroundColor: C.ink, padding: 16, overflow: 'hidden' }}>
        <View style={{ width: 228, height: 228, borderRadius: 114, backgroundColor: '#C9CDD2', borderWidth: 6, borderColor: '#E4E6E9' }}>
          {bowls.map((b) => (
            <View key={b.c} style={{ position: 'absolute', left: b.x - b.s / 2 + 8, top: b.y - b.s / 2 + 8, width: b.s, height: b.s, borderRadius: b.s / 2, backgroundColor: b.c, borderWidth: 4, borderColor: '#EEF0F2' }} />
          ))}
        </View>
        <Animated.View style={[{ position: 'absolute', left: 14, right: 14, height: 3, borderRadius: 2, backgroundColor: C.lime, shadowColor: C.lime, shadowOpacity: 1, shadowRadius: 10, elevation: 8 }, line]} />
      </View>
      <Chip label="Dal makhani · 261" bg="#FFFFFF" fg={C.ink} delay={0} style={{ top: 4, left: -8 }} />
      <Chip label="Jeera rice · 366" bg={C.ink} fg={C.lime} delay={600} style={{ top: 96, right: -14 }} />
      <Chip label="2 roti · 146" bg="#FFFFFF" fg={C.ink} delay={1100} style={{ bottom: 6, left: 10 }} />
    </View>
  );
}

function FoodRowCard({ name, portion, kcal, protein, delay }: { name: string; portion: string; kcal: number; protein: number; delay: number }) {
  const pop = usePop(delay);
  const float = useFloat(delay * 2, 4);
  return (
    <Animated.View style={[{ width: 300, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }, pop, float]}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="food" size={18} color={C.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="extrabold" size={15}>{name}</T>
        <T w="semibold" size={12} color={C.muted}>{portion}</T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T w="extrabold" size={15}>{kcal} kcal</T>
        <T w="bold" size={11} color={C.good}>{protein} g protein</T>
      </View>
    </Animated.View>
  );
}

function FoodArt() {
  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View style={{ width: 300, height: 48, borderRadius: 24, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
        <Icon name="search" size={18} color={C.lime} />
        <T w="semibold" size={14} color="#A9AEB6">Search paneer, idli, chicken…</T>
      </View>
      <FoodRowCard name="Dal makhani" portion="1 katori · 150 g" kcal={261} protein={9} delay={150} />
      <FoodRowCard name="Paneer tikka" portion="6 pieces · 120 g" kcal={312} protein={19} delay={300} />
      <FoodRowCard name="Masala dosa" portion="1 dosa · 160 g" kcal={287} protein={6} delay={450} />
      <FoodRowCard name="Boiled egg" portion="2 eggs · 100 g" kcal={155} protein={13} delay={600} />
    </View>
  );
}

function BodyArt() {
  const float = useFloat(0, 5);
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Animated.View style={[{ backgroundColor: '#FFFFFF', borderRadius: 28, padding: 18, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, elevation: 3 }, float]}>
        <BmiGauge value={22.4} width={250} />
        <T w="extrabold" size={28}>22.4</T>
        <T w="bold" size={12} color={C.good}>Healthy for Indian adults</T>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[['Age', '29'], ['Height', '168 cm'], ['Weight', '63 kg']].map(([k, v]) => (
          <View key={k} style={{ backgroundColor: C.ink, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' }}>
            <T w="semibold" size={11} color="#A9AEB6">{k}</T>
            <T w="extrabold" size={15} color={C.lime}>{v}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

function BandArt() {
  const pulse = useSharedValue(0);
  useEffect(() => { pulse.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1)); }, [pulse]);
  const wave = useAnimatedStyle(() => ({ opacity: 1 - pulse.value, transform: [{ scale: 1 + pulse.value * 0.5 }] }));
  return (
    <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 2, borderColor: C.lime }, wave]} />
      <View style={{ width: 170, height: 200, borderRadius: 48, backgroundColor: C.ink, borderWidth: 6, borderColor: '#2A2D33', alignItems: 'center', justifyContent: 'center' }}>
        <Ring size={120} stroke={11} progress={0.78} color={C.lime} track="#2A2D33" delay={300}>
          <T w="extrabold" size={24} color="#FFFFFF">6,240</T>
          <T w="bold" size={11} color="#A9AEB6">steps</T>
        </Ring>
      </View>
      <Chip label="72 bpm" icon="flame" bg={C.orange} fg="#FFFFFF" delay={0} style={{ top: 14, left: 0 }} />
      <Chip label="7h 20m sleep" bg="#FFFFFF" fg={C.ink} delay={600} style={{ top: 70, right: -10 }} />
      <Chip label="Health Connect" icon="refresh" bg={C.lime} fg={C.ink} delay={1100} style={{ bottom: 10, left: 26 }} />
    </View>
  );
}
