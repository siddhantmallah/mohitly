// First launch: four swipeable pages. One liquid drop sits behind the picture and changes colour and
// shape with every page, so the whole thing feels like a single moving scene.
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, useWindowDimensions, View, type ImageSourcePropType, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, {
  Easing, interpolate, interpolateColor, useAnimatedProps, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BmiGauge } from '@/components/BmiGauge';
import { CountUp } from '@/components/CountUp';
import { Glyph, type GlyphName } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { PressScale, tap, tick } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { T } from '@/components/ui';
import { SIGN_IN } from '@/config';
import { FOOD_PHOTOS } from '@/data/foodPhotos';
import { gooPath } from '@/lib/goo';
import { fmt } from '@/lib/nutrition';
import { LIGHT_C as C } from '@/theme/tokens';

const AnimatedPath = Animated.createAnimatedComponent(Path);
type Page = { title: string; body: string; bg: string; fg: string; sub: string; goo: string; art: (on: boolean) => React.ReactNode };

const PAGES: Page[] = [
  { title: 'Eat smart,\nthe Indian way', body: 'Calories, protein, sleep and heart in one place, built around dal, dosa and chai.', bg: C.lime, fg: C.ink, sub: '#3D4A12', goo: C.ink, art: (on) => <HelloArt on={on} /> },
  { title: 'Snap your plate', body: 'One photo names the dishes and counts them. It works on your phone, even without internet.', bg: C.ink, fg: '#FFFFFF', sub: '#B4B8BF', goo: C.lime, art: (on) => <SnapArt on={on} /> },
  { title: 'A plan that learns\nyour body', body: 'It starts from your age, height, work and workouts, then corrects itself from your weekly weigh-ins.', bg: C.sky, fg: C.ink, sub: C.skyInk, goo: '#FFFFFF', art: (on) => <BodyArt on={on} /> },
  { title: 'Bring your watch', body: 'Amazfit, Samsung, Fitbit, Garmin and more. Steps, sleep and heart rate arrive by themselves.', bg: '#FFD9C7', fg: C.ink, sub: '#6B3A22', goo: C.orange, art: (on) => <BandArt on={on} /> },
];
// Animations run on the UI thread and may only touch plain numbers and strings, never PAGES itself.
const BG = PAGES.map((p) => p.bg), FG = PAGES.map((p) => p.fg);
const BTN = [C.ink, C.lime, C.ink, C.ink];
/** Four drops per page as fractions of the picture area: x, y, r for each. */
const SHAPES = [
  [0.5, 0.5, 0.36, 0.2, 0.26, 0.1, 0.84, 0.34, 0.12, 0.74, 0.86, 0.09],
  [0.5, 0.52, 0.4, 0.24, 0.8, 0.13, 0.82, 0.24, 0.13, 0.16, 0.3, 0.07],
  [0.5, 0.44, 0.38, 0.22, 0.72, 0.16, 0.78, 0.74, 0.17, 0.9, 0.3, 0.07],
  [0.5, 0.5, 0.34, 0.18, 0.4, 0.13, 0.82, 0.6, 0.15, 0.3, 0.88, 0.08],
].flat();

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const x = useSharedValue(0);
  const list = useRef<Animated.ScrollView>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;
  const artH = Math.min(400, height * 0.48);

  const onScroll = useAnimatedScrollHandler((e) => { x.set(e.contentOffset.x); });
  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) { tick(); setPage(p); }
  };
  const finish = () => { tap(); router.push((SIGN_IN ? '/login' : '/setup') as Href); };
  const next = () => {
    if (last) return finish();
    tap();
    list.current?.scrollTo({ x: (page + 1) * width, animated: true });
    setPage(page + 1);
  };

  const inputs = PAGES.map((_, i) => i * width);
  const bg = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, inputs, BG) }));
  const fg = useAnimatedStyle(() => ({ color: interpolateColor(x.value, inputs, FG) }));
  const btn = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, inputs, BTN) }));

  return (
    <Animated.View style={[{ flex: 1 }, bg]}>
      <StatusBar style={page === 1 ? 'light' : 'dark'} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 44, height: artH }}>{PAGES.map((p, i) => <Liquid key={p.title} x={x} width={width} height={artH} index={i} color={p.goo} />)}</View>
      <Animated.ScrollView ref={list} horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} onMomentumScrollEnd={onSettle}>
        {PAGES.map((p, i) => <Slide key={p.title} page={p} index={i} x={x} width={width} artH={artH} top={insets.top + 44} on={page === i} />)}
      </Animated.ScrollView>

      {!last && (
        <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip the introduction" style={{ position: 'absolute', top: insets.top + 8, right: 18, padding: 8 }}>
          <Animated.Text style={[{ fontFamily: 'Manrope_700Bold', fontSize: 14 }, fg]}>Skip</Animated.Text>
        </Pressable>
      )}

      <View style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Dots x={x} width={width} color={page === 1 ? '#FFFFFF' : C.ink} />
        <PressScale scaleTo={0.9} onPress={next} accessibilityRole="button" accessibilityLabel={last ? 'Get started' : 'Next'}>
          <Animated.View style={[{ height: 62, minWidth: 62, borderRadius: 31, paddingHorizontal: last ? 26 : 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, btn]}>
            {last && <T w="extrabold" size={16} color="#fff">Get started</T>}
            <Icon name="arrow" size={22} color={page === 1 ? C.ink : C.lime} stroke={2.2} />
          </Animated.View>
        </PressScale>
      </View>
    </Animated.View>
  );
}

/** The drop behind the pictures. It flows from one page's shape to the next as the finger moves. There
 *  is one per page in that page's colour; the neighbours share a shape and trade places by fading. */
function Liquid({ x, width, height, index, color }: { x: SharedValue<number>; width: number; height: number; index: number; color: string }) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  const grow = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    t.set(withRepeat(withTiming(1, { duration: 7000, easing: Easing.linear }), -1));
    grow.set(withDelay(80, withSpring(1, { damping: 11, stiffness: 70 })));
  }, [t, grow, still]);
  const n = SHAPES.length / PAGES.length, pages = PAGES.length;
  const size = Math.min(width, height);
  const props = useAnimatedProps(() => {
    const p = Math.max(0, Math.min(pages - 1, x.value / width)), a = Math.floor(p), b = Math.min(pages - 1, a + 1), k = p - a;
    // The colour change happens in the middle of the move, while the drops are one.
    const fillOpacity = Math.max(0, Math.min(1, 0.5 + (0.5 - Math.abs(p - index)) * 5));
    if (!fillOpacity) return { d: 'M0 0', fillOpacity };
    const c: number[] = [];
    for (let i = 0; i < n; i += 3) {
      const v = (j: number) => SHAPES[a * n + i + j] * (1 - k) + SHAPES[b * n + i + j] * k;
      const w = t.value * Math.PI * 2 + i * 1.3;
      // Halfway between pages the small drops are pulled into the big one, then let go again.
      const pull = i ? Math.sin(k * Math.PI) * 0.55 : 0;
      const px = (v(0) * (1 - pull) + 0.5 * pull) * width, py = (v(1) * (1 - pull) + 0.5 * pull) * height;
      c.push(px + Math.cos(w) * (i ? 12 : 4), py + Math.sin(w) * (i ? 14 : 5), v(2) * size * grow.value);
    }
    return { d: gooPath(c, 1.45), fillOpacity };
  });
  return <Svg width={width} height={height} style={{ position: 'absolute' }}><AnimatedPath animatedProps={props} fill={color} /></Svg>;
}

function Slide({ page, index, x, width, artH, top, on }: { page: Page; index: number; x: SharedValue<number>; width: number; artH: number; top: number; on: boolean }) {
  // The picture moves slower than the page and the words arrive a little later: depth without tricks.
  const art = useAnimatedStyle(() => {
    const d = (x.value - index * width) / width;
    return { transform: [{ translateX: d * width * 0.5 }, { scale: interpolate(Math.abs(d), [0, 1], [1, 0.6]) }], opacity: interpolate(Math.abs(d), [0, 0.6], [1, 0], 'clamp') };
  });
  const text = useAnimatedStyle(() => {
    const d = (x.value - index * width) / width;
    return { opacity: interpolate(Math.abs(d), [0, 0.55], [1, 0], 'clamp'), transform: [{ translateX: -d * width * 0.25 }] };
  });
  return (
    <View style={{ width, paddingTop: top }}>
      <Animated.View style={[{ height: artH, alignItems: 'center', justifyContent: 'center' }, art]}>{page.art(on)}</Animated.View>
      <Animated.View style={[{ gap: 12, marginTop: 22, paddingHorizontal: 24 }, text]}>
        <T w="extrabold" size={36} color={page.fg} style={{ lineHeight: 41, letterSpacing: -1.2 }}>{page.title}</T>
        <T w="semibold" size={16} color={page.sub} style={{ lineHeight: 23 }}>{page.body}</T>
      </Animated.View>
    </View>
  );
}

/** Page dots with one liquid drop that stretches from dot to dot. */
function Dots({ x, width, color }: { x: SharedValue<number>; width: number; color: string }) {
  const drop = useAnimatedProps(() => {
    const p = x.value / width, a = Math.floor(p), k = p - a;
    const lead = Math.min(1, k * 1.8), tail = Math.max(0, k * 1.8 - 0.8);
    return { d: gooPath([8 + (a + lead) * 20, 8, 6.5 - Math.sin(k * Math.PI), 8 + (a + tail) * 20, 8, 6.5 - Math.sin(k * Math.PI) * 2], 2.2) };
  });
  return (
    <Svg width={16 + (PAGES.length - 1) * 20} height={16}>
      <Path d={PAGES_D} fill={color} opacity={0.28} />
      <AnimatedPath animatedProps={drop} fill={color} />
    </Svg>
  );
}
const PAGES_D = PAGES.map((_, i) => `M${4.5 + i * 20} 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0z`).join('');

// ---- pictures ------------------------------------------------------------------------------------

/** Springs in when its page is shown, and again each time it comes back. */
function Pop({ on, delay = 0, style, from = 0.2, children }: { on: boolean; delay?: number; style?: object; from?: number; children: React.ReactNode }) {
  const v = useSharedValue(0);
  useEffect(() => { v.set(on ? withDelay(delay, withSpring(1, { damping: 10, stiffness: 120, mass: 0.8 })) : withTiming(0, { duration: 160 })); }, [on, delay, v]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.6), transform: [{ scale: from + v.value * (1 - from) }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** Endless gentle bobbing. */
function Bob({ delay = 0, range = 7, children }: { delay?: number; range?: number; children: React.ReactNode }) {
  const still = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => { if (!still) v.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2300, easing: Easing.inOut(Easing.sin) }), -1, true))); }, [v, delay, still]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: (v.value - 0.5) * range * 2 }, { rotate: `${(v.value - 0.5) * 4}deg` }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

const Plate = ({ src, size }: { src: ImageSourcePropType; size: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: '#fff', overflow: 'hidden', backgroundColor: '#fff' }}><Image source={src} style={{ width: '100%', height: '100%' }} /></View>
);
const photo = (k: string) => FOOD_PHOTOS[k] ?? Object.values(FOOD_PHOTOS)[0];

function HelloArt({ on }: { on: boolean }) {
  return (
    <View style={{ width: 320, height: 330, alignItems: 'center', justifyContent: 'center' }}>
      <Pop on={on} delay={120} style={{ alignItems: 'center' }}>
        <T w="extrabold" size={88} color={C.lime} style={{ letterSpacing: -4, lineHeight: 92 }}>M</T>
        <T w="extrabold" size={18} color="#fff">Mohitly</T>
      </Pop>
      {([['masala dosa', 92, 8, 10, 260], ['dal makhani', 80, 226, 24, 360], ['samosa', 66, 18, 236, 460], ['idli', 88, 206, 226, 560]] as const).map(([k, s, l, t, d]) => (
        <Pop key={k} on={on} delay={d} from={0} style={{ position: 'absolute', left: l, top: t }}><Bob delay={d}><Plate src={photo(k)} size={s} /></Bob></Pop>
      ))}
    </View>
  );
}

function Tag({ label, dark }: { label: string; dark?: boolean }) {
  return <View style={{ backgroundColor: dark ? C.ink : '#fff', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 }}><T w="extrabold" size={13} color={dark ? '#fff' : C.ink}>{label}</T></View>;
}

function SnapArt({ on }: { on: boolean }) {
  const scan = useSharedValue(0);
  useEffect(() => { scan.set(on ? withDelay(350, withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })), -1)) : 0); }, [scan, on]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: scan.value * 206 }] }));
  const corner = { position: 'absolute' as const, width: 34, height: 34, borderColor: '#fff' };
  return (
    <View style={{ width: 330, height: 330, alignItems: 'center', justifyContent: 'center' }}>
      <Pop on={on} delay={60} from={0.7}>
        <View style={{ width: 236, height: 236, borderRadius: 44, overflow: 'hidden', backgroundColor: C.ink }}>
          <Image source={photo('dal makhani')} style={{ width: '100%', height: '100%' }} />
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 13, height: 4, backgroundColor: C.lime }, line]} />
          <View style={[corner, { left: 14, top: 14, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 16 }]} />
          <View style={[corner, { right: 14, top: 14, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 16 }]} />
          <View style={[corner, { left: 14, bottom: 14, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 16 }]} />
          <View style={[corner, { right: 14, bottom: 14, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 16 }]} />
        </View>
      </Pop>
      {([['Cucumber', 600, { left: 4, top: 52 }], ['Rice', 850, { right: 18, top: 96 }], ['Dal makhani', 1100, { left: 26, bottom: 30 }]] as const).map(([l, d, s]) => (
        <Pop key={l} on={on} delay={d} style={{ position: 'absolute', ...s }}><Bob delay={d} range={5}><Tag label={l} /></Bob></Pop>
      ))}
    </View>
  );
}

function BodyArt({ on }: { on: boolean }) {
  return (
    <View style={{ width: 330, height: 330, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Pop on={on} delay={100} from={0.6} style={{ alignItems: 'center' }}>
        <BmiGauge value={on ? 22.4 : 16} width={210} />
        {on ? <CountUp w="extrabold" size={46} value={1860} format={fmt} style={{ letterSpacing: -1.6 }} /> : <T w="extrabold" size={46}>0</T>}
        <T w="bold" size={13} color={C.muted}>kcal a day, made for you</T>
      </Pop>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['72 g protein', '2.5 L water', '−0.5 kg a week'].map((l, i) => <Pop key={l} on={on} delay={450 + i * 140}><Tag label={l} dark /></Pop>)}
      </View>
    </View>
  );
}

function BandArt({ on }: { on: boolean }) {
  return (
    <View style={{ width: 330, height: 330, alignItems: 'center', justifyContent: 'center' }}>
      <Pop on={on} delay={80} from={0.5}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 92, height: 46, backgroundColor: C.ink, borderTopLeftRadius: 16, borderTopRightRadius: 16, marginBottom: -12 }} />
          <View style={{ width: 168, height: 190, borderRadius: 52, backgroundColor: C.ink, borderWidth: 6, borderColor: '#33363C', alignItems: 'center', justifyContent: 'center' }}>
            <Ring size={122} stroke={12} progress={on ? 0.78 : 0} color={C.lime} track="#2A2D33" delay={400}>
              {on ? <CountUp w="extrabold" size={24} color="#fff" value={6240} format={fmt} /> : <T w="extrabold" size={24} color="#fff">0</T>}
              <T w="bold" size={11} color="#A9AEB6">steps</T>
            </Ring>
          </View>
          <View style={{ width: 92, height: 46, backgroundColor: C.ink, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, marginTop: -12, zIndex: -1 }} />
        </View>
      </Pop>
      {([['heart', '72 bpm', 500, { left: 4, top: 54 }], ['moon', '7 h 20 m', 700, { right: 0, top: 112 }], ['flame', '310 kcal', 900, { left: 14, bottom: 48 }]] as [GlyphName, string, number, object][]).map(([g, l, d, s]) => (
        <Pop key={l} on={on} delay={d} style={{ position: 'absolute', ...s }}>
          <Bob delay={d} range={6}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9 }}><Glyph name={g} size={18} color={C.ink} /><T w="extrabold" size={13} color={C.ink}>{l}</T></View></Bob>
        </Pop>
      ))}
    </View>
  );
}
