import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navCollapse, setNavOpen } from '@/lib/navScroll';
import { C, isDark, pair } from '@/theme/tokens';
import { type GlassTarget } from './Glass';
import { Lu, type LuName } from './Lucide';
import { PressScale, tick } from './Motion';
import { T } from './ui';

// Each tab has its own colour: the icon wears it always, and the lit tab sits on a soft wash of it.
const TABS: { path: string; icon: LuName; label: string; tint: string; ink: string; also?: string[] }[] = [
  { path: '/', icon: 'House', label: 'Today', tint: '#E2F7D9', ink: '#12936B' },
  { path: '/diary', icon: 'NotebookPen', label: 'Diary', tint: '#FFEBDD', ink: '#F26B1D' },
  { path: '/trends', icon: 'ChartNoAxesColumn', label: 'Trends', tint: '#ECEAFF', ink: '#6C5CF5' },
  // Health records and the watch page open from You, so You stays lit there.
  { path: '/you', icon: 'Trophy', label: 'You', tint: '#FFF1D6', ink: '#E59A00', also: ['/records', '/devices'] },
];
export const TAB_BAR_H = 72;
const H = TAB_BAR_H;
const activeOf = (path: string) =>
  Math.max(0, TABS.findIndex((t) => (t.path === '/' ? path === '/' : [t.path, ...(t.also ?? [])].some((p) => path.startsWith(p)))));

/** The green camera in the middle. Its lens gives one shutter click when the app opens. */
function SnapButton({ size = 58 }: { size?: number }) {
  const still = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    const id = setTimeout(() => s.set(withSequence(withTiming(0.84, { duration: 110 }), withSpring(1, { mass: 1, damping: 12, stiffness: 260 }))), 1400);
    return () => clearTimeout(id);
  }, [s, still]);
  const lens = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <PressScale scaleTo={0.9} accessibilityRole="button" accessibilityLabel="Snap and count a meal" onPress={() => router.push('/snap')}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: C.inverse,
        shadowColor: C.inverse, shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
      <Animated.View style={lens}><Lu name="Camera" size={size * 0.45} color={C.lime} stroke={2.2} /></Animated.View>
    </PressScale>
  );
}

function Tab({ icon, label, on, tint, ink, onPress }: { icon: LuName; label: string; on: boolean; tint: string; ink: string; onPress: () => void }) {
  const c = pair(tint, ink);
  return (
    <PressScale haptic={false} scaleTo={0.88} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }}
      onPress={onPress} style={{ flex: 1, height: H, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <View style={{ width: 52, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        {/* The wash is always there and only its opacity changes: switching its colour on and off
            made Android drop the rounded corners and draw a square. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 52, height: 32, borderRadius: 16, overflow: 'hidden', backgroundColor: c.bg, opacity: on ? 1 : 0 }} />
        <Lu name={icon} size={24} color={isDark() ? c.fg : ink} stroke={on ? 2.4 : 2} />
      </View>
      <T w="bold" size={10.5} color={on ? (isDark() ? c.fg : ink) : C.navIdle}>{label}</T>
    </PressScale>
  );
}

/** The floating white tab bar with Snap & Count in the middle. It tucks into a small pill while you
 *  scroll down and opens again on the way up, or with a tap. */
export function TabBar(_: { blurTarget?: GlassTarget }) {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const active = activeOf(path);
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

  // Compare the address, not the lit tab: You stays lit on Health records and Your watch, and tapping it there goes back to You.
  const go = (i: number) => { if (path !== TABS[i].path) { tick(); router.navigate(TABS[i].path as Href); } };
  const tabs = TABS.map((t, i) => <Tab key={t.path} icon={t.icon} label={t.label} tint={t.tint} ink={t.ink} on={i === active} onPress={() => go(i)} />);
  const bottom = Math.max(insets.bottom, 12);
  const bar = {
    backgroundColor: C.card, borderWidth: isDark() ? 1 : 0, borderColor: C.line,
    shadowColor: C.shadow, shadowOpacity: isDark() ? 0.5 : 0.22, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  };

  return (
    <>
      <Animated.View pointerEvents={tucked ? 'none' : 'box-none'} style={[{ position: 'absolute', left: 14, right: 14, bottom }, full]}>
        <View style={[{ height: H, borderRadius: H / 2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }, bar]}>
          {tabs.slice(0, 2)}
          <View style={{ paddingHorizontal: 6 }}><SnapButton /></View>
          {tabs.slice(2)}
        </View>
      </Animated.View>

      {/* Tucked away: the current tab and the camera in a small pill. Tap the tab to open the bar again. */}
      <Animated.View pointerEvents={tucked ? 'box-none' : 'none'} style={[{ position: 'absolute', alignSelf: 'center', bottom: bottom + 4 }, mini]}>
        <View style={[{ height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 }, bar]}>
          <PressScale accessibilityRole="button" accessibilityLabel="Show all tabs" onPress={() => { tick(); setNavOpen(true); }}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Lu name={TABS[active].icon} size={22} color={C.onLime} stroke={2.4} />
          </PressScale>
          <SnapButton size={46} />
        </View>
      </Animated.View>
    </>
  );
}

/** Bottom padding screens need so content clears the floating bar. */
export const TAB_BAR_SPACE = 104;
