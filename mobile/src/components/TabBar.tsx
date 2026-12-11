import { BlurView } from 'expo-blur';
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Platform, View } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navCollapse, setNavOpen } from '@/lib/navScroll';
import { C, isDark } from '@/theme/tokens';
import { Glyph, type GlyphName } from './Glyphs';
import { PressScale, tick } from './Motion';

const TABS: { path: string; icon: GlyphName; label: string }[] = [
  { path: '/', icon: 'today', label: 'Today' },
  { path: '/diary', icon: 'diary', label: 'Food' },
  { path: '/records', icon: 'vitals', label: 'Vitals' },
  { path: '/devices', icon: 'devices', label: 'Devices' },
];
const SLOTS = 5; // four tabs with the camera in the middle
const DOT = 46;
const H = 64;
const slotOf = (i: number) => (i < 2 ? i : i + 1);
const activeOf = (path: string) => Math.max(0, TABS.findIndex((t) => (t.path === '/' ? path === '/' : path.startsWith(t.path))));

/** Frosted glass behind the bar: real blur of the screen underneath where the phone supports it. */
function Glass({ target, radius }: { target?: RefObject<ComponentRef<typeof View> | null>; radius: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: radius, overflow: 'hidden' }}>
      <BlurView intensity={Platform.OS === 'android' ? 28 : 40} tint={isDark() ? 'dark' : 'light'} blurMethod="dimezisBlurViewSdk31Plus" blurTarget={target}
        style={{ position: 'absolute', inset: 0 }} />
      <View style={{ position: 'absolute', inset: 0, backgroundColor: C.glass }} />
      {/* A soft highlight along the top edge, like light catching glass. */}
      <Svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="glassSheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={isDark() ? 0.10 : 0.55} />
            <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glassSheen)" />
      </Svg>
      <View style={{ position: 'absolute', inset: 0, borderRadius: radius, borderWidth: 1, borderColor: C.glassEdge }} />
    </View>
  );
}

/** The Snap button: a slowly turning ring of colour around the camera, the "AI is here" glow. */
function SnapButton({ size = 52 }: { size?: number }) {
  const spin = useSharedValue(0);
  useEffect(() => { spin.set(withRepeat(withTiming(360, { duration: 6000, easing: Easing.linear }), -1, false)); }, [spin]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const r = size / 2;
  return (
    <PressScale scaleTo={0.9} accessibilityRole="button" accessibilityLabel="Snap and count a meal" onPress={() => router.push('/snap')}
      style={{ width: size + 8, height: size + 8, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: size + 8, height: size + 8 }, ring]}>
        <Svg width={size + 8} height={size + 8}>
          <Defs>
            <LinearGradient id="aiRing" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#D6F35B" />
              <Stop offset="0.35" stopColor="#5BE0C8" />
              <Stop offset="0.65" stopColor="#8FA2FF" />
              <Stop offset="1" stopColor="#FF8A65" />
            </LinearGradient>
          </Defs>
          <Circle cx={r + 4} cy={r + 4} r={r + 2} stroke="url(#aiRing)" strokeWidth={3} fill="none" />
        </Svg>
      </Animated.View>
      <View style={{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', backgroundColor: C.inverse }}>
        <Glyph name="lens" size={24} color="#FFFFFF" />
      </View>
    </PressScale>
  );
}

/** Floating glass tab bar with Snap & Count in the middle. It tucks into a small pill while you
 *  scroll down and opens again on the way up, or with a tap. */
export function TabBar({ blurTarget }: { blurTarget?: RefObject<ComponentRef<typeof View> | null> }) {
  const insets = useSafeAreaInsets();
  const active = activeOf(usePathname());
  const [barW, setBarW] = useState(0);
  const [tucked, setTucked] = useState(false);
  const slotW = barW / SLOTS;
  const x = useSharedValue(0);
  useEffect(() => {
    if (slotW) x.set(withTiming(slotOf(active) * slotW + (slotW - DOT) / 2, { duration: 280, easing: Easing.out(Easing.cubic) }));
  }, [active, slotW, x]);
  // Each tab opens with the bar out.
  useEffect(() => { setNavOpen(true); }, [active]);
  useAnimatedReaction(() => navCollapse.get() > 0.5, (now, before) => { if (now !== before) runOnJS(setTucked)(now); });

  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const full = useAnimatedStyle(() => {
    const c = navCollapse.get();
    return { opacity: 1 - c, transform: [{ translateY: c * 26 }, { scaleX: 1 - c * 0.35 }, { scaleY: 1 - c * 0.12 }] };
  });
  const mini = useAnimatedStyle(() => {
    const c = navCollapse.get();
    return { opacity: interpolate(c, [0.3, 1], [0, 1], 'clamp'), transform: [{ translateY: (1 - c) * 18 }, { scale: 0.86 + c * 0.14 }] };
  });

  const go = (i: number) => { if (i !== active) { tick(); router.navigate(TABS[i].path as Href); } };
  const tabs = TABS.map((t, i) => {
    const on = i === active;
    return (
      <PressScale key={t.path} haptic={false} scaleTo={0.9} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}
        onPress={() => go(i)} style={{ flex: 1, height: H, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={t.icon} size={23} color={on ? C.onLime : C.muted} active={on} />
      </PressScale>
    );
  });
  const items = [...tabs.slice(0, 2), <View key="snap" style={{ flex: 1, alignItems: 'center' }}><SnapButton /></View>, ...tabs.slice(2)];
  const bottom = Math.max(insets.bottom, 12);
  const shadow = { shadowColor: C.shadow, shadowOpacity: isDark() ? 0.5 : 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 14 };

  return (
    <>
      <Animated.View pointerEvents={tucked ? 'none' : 'box-none'} style={[{ position: 'absolute', left: 16, right: 16, bottom }, full]}>
        <View onLayout={(e) => setBarW(e.nativeEvent.layout.width - 12)} style={[{ height: H, borderRadius: H / 2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }, shadow]}>
          <Glass target={blurTarget} radius={H / 2} />
          {barW > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 6, top: (H - DOT) / 2, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.lime }, highlight]} />}
          {items}
        </View>
      </Animated.View>

      {/* Tucked away: the current tab and the camera in a small pill. Tap the tab to open the bar again. */}
      <Animated.View pointerEvents={tucked ? 'box-none' : 'none'} style={[{ position: 'absolute', alignSelf: 'center', bottom: bottom + 4 }, mini]}>
        <View style={[{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 5 }, shadow]}>
          <Glass target={blurTarget} radius={28} />
          <PressScale accessibilityRole="button" accessibilityLabel="Show all tabs" onPress={() => { tick(); setNavOpen(true); }}
            style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name={TABS[active].icon} size={22} color={C.onLime} active />
          </PressScale>
          <SnapButton size={44} />
        </View>
      </Animated.View>
    </>
  );
}

/** Bottom padding screens need so content clears the floating bar. */
export const TAB_BAR_SPACE = 96;
