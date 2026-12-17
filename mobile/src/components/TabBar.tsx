import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gooPath } from '@/lib/goo';
import { navCollapse, setNavOpen } from '@/lib/navScroll';
import { C, isDark } from '@/theme/tokens';
import { Glass, type GlassTarget } from './Glass';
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
export const TAB_BAR_H = 64;
const H = TAB_BAR_H;
const slotOf = (i: number) => (i < 2 ? i : i + 1);
const activeOf = (path: string) => Math.max(0, TABS.findIndex((t) => (t.path === '/' ? path === '/' : path.startsWith(t.path))));
const AnimatedPath = Animated.createAnimatedComponent(Path);

function SnapButton({ size = 52 }: { size?: number }) {
  return (
    <PressScale scaleTo={0.9} accessibilityRole="button" accessibilityLabel="Snap and count a meal" onPress={() => router.push('/snap')}
      style={{ width: size + 8, height: size + 8, borderRadius: size, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: isDark() ? C.lime : C.limeEdge }}>
      <View style={{ width: size - 2, height: size - 2, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: isDark() ? C.lime : C.inverse }}>
        <Glyph name="lens" size={24} color={isDark() ? C.onLime : '#FFFFFF'} />
      </View>
    </PressScale>
  );
}

/** The lime drop behind the current tab. A quick drop leads, a slower one follows, and the two stay
 *  joined, so moving between tabs looks like pulling honey. */
function Marker({ slot, slotW }: { slot: number; slotW: number }) {
  const still = useReducedMotion();
  const at = slot * slotW + slotW / 2;
  const lead = useSharedValue(at), tail = useSharedValue(at);
  useEffect(() => {
    if (still) { lead.set(at); tail.set(at); return; }
    lead.set(withSpring(at, { damping: 15, stiffness: 190, mass: 0.7 }));
    tail.set(withSpring(at, { damping: 17, stiffness: 85, mass: 0.8 }));
  }, [at, lead, tail, still]);
  const props = useAnimatedProps(() => {
    const gap = Math.min(1, Math.abs(lead.value - tail.value) / (DOT * 2));
    // Liquid moving out of one drop into the other: the one behind shrinks as they part.
    return { d: gooPath([lead.value, H / 2, DOT / 2 - gap * 3, tail.value, H / 2, (DOT / 2) * (1 - gap * 0.55)], 2.3) };
  });
  return (
    <Svg pointerEvents="none" width={slotW * SLOTS} height={H} style={{ position: 'absolute', left: 6, top: 0 }}>
      <AnimatedPath fill={C.lime} animatedProps={props} />
    </Svg>
  );
}

/** Floating glass tab bar with Snap & Count in the middle. It tucks into a small pill while you
 *  scroll down and opens again on the way up, or with a tap. */
export function TabBar({ blurTarget }: { blurTarget?: GlassTarget }) {
  const insets = useSafeAreaInsets();
  const active = activeOf(usePathname());
  const [barW, setBarW] = useState(0);
  const [tucked, setTucked] = useState(false);
  // Each tab opens with the bar out.
  useEffect(() => { setNavOpen(true); }, [active]);
  useAnimatedReaction(() => navCollapse.get() > 0.5, (now, before) => { if (now !== before) runOnJS(setTucked)(now); });

  const full = useAnimatedStyle(() => {
    const c = navCollapse.get();
    return { opacity: interpolate(c, [0, 0.7], [1, 0], 'clamp'), transform: [{ translateY: c * 22 }, { scaleX: 1 - c * 0.5 }, { scaleY: 1 - c * 0.12 }] };
  });
  const mini = useAnimatedStyle(() => {
    const c = navCollapse.get();
    return { opacity: interpolate(c, [0.3, 0.9], [0, 1], 'clamp'), transform: [{ translateY: (1 - c) * 18 }, { scaleX: 1.5 - c * 0.5 }, { scaleY: 0.86 + c * 0.14 }] };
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
  const shadow = { shadowColor: C.shadow, shadowOpacity: isDark() ? 0.5 : 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } };

  return (
    <>
      <Animated.View pointerEvents={tucked ? 'none' : 'box-none'} style={[{ position: 'absolute', left: 16, right: 16, bottom }, full]}>
        <View onLayout={(e) => setBarW(e.nativeEvent.layout.width - 12)} style={[{ height: H, borderRadius: H / 2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }, shadow]}>
          <Glass target={blurTarget} radius={H / 2} />
          {barW > 0 && <Marker slot={slotOf(active)} slotW={barW / SLOTS} />}
          {items}
        </View>
      </Animated.View>

      {/* Tucked away: the current tab and the camera in a small pill. Tap the tab to open the bar again. */}
      <Animated.View pointerEvents={tucked ? 'box-none' : 'none'} style={[{ position: 'absolute', alignSelf: 'center', bottom: bottom + 4 }, mini]}>
        <View style={[{ height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 }, shadow]}>
          <Glass target={blurTarget} radius={30} />
          <PressScale accessibilityRole="button" accessibilityLabel="Show all tabs" onPress={() => { tick(); setNavOpen(true); }}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name={TABS[active].icon} size={22} color={C.onLime} active />
          </PressScale>
          <SnapButton size={42} />
        </View>
      </Animated.View>
    </>
  );
}

/** Bottom padding screens need so content clears the floating bar. */
export const TAB_BAR_SPACE = 96;
