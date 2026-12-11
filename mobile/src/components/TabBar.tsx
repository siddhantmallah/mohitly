import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/theme/tokens';
import { Glyph, type GlyphName } from './Glyphs';
import { PressScale, tick } from './Motion';

const ICONS: Record<string, { icon: GlyphName; label: string }> = {
  index: { icon: 'today', label: 'Today' },
  diary: { icon: 'diary', label: 'Food' },
  records: { icon: 'vitals', label: 'Vitals' },
  devices: { icon: 'devices', label: 'Devices' },
};

const SLOTS = 5; // four tabs with the camera in the middle
const DOT = 46;
const slotOf = (tabIndex: number) => (tabIndex < 2 ? tabIndex : tabIndex + 1);

/** Floating black pill tab bar with the Snap & Count camera in the middle. The lime highlight
 *  slides to the chosen tab with a spring. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [barW, setBarW] = useState(0);
  const slotW = barW / SLOTS;
  const x = useSharedValue(0);
  useEffect(() => {
    if (slotW) x.set(withTiming(slotOf(state.index) * slotW + (slotW - DOT) / 2, { duration: 280, easing: Easing.out(Easing.cubic) }));
  }, [state.index, slotW, x]);
  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const tabs = state.routes.map((route, index) => {
    const meta = ICONS[route.name];
    if (!meta) return null;
    const focused = state.index === index;
    return (
      <PressScale key={route.key} haptic={false} scaleTo={0.86} accessibilityRole="tab" accessibilityLabel={meta.label} accessibilityState={{ selected: focused }}
        onPress={() => { if (!focused) { tick(); navigateToTab(route.key); } }}
        style={{ flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={meta.icon} size={23} color={focused ? C.ink : C.navIdle} active={focused} />
      </PressScale>
    );
  });
  const camera = (
    <PressScale key="snap" scaleTo={0.88} accessibilityRole="button" accessibilityLabel="Snap and count a meal" onPress={() => router.push('/snap')}
      style={{ flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <Glyph name="lens" size={24} color={C.ink} />
      </View>
    </PressScale>
  );
  const items = [...tabs.slice(0, 2), camera, ...tabs.slice(2)];

  const bottom = Math.max(insets.bottom, 12);
  const fade = bottom + 64 + 28;
  return (
    <>
      {/* Content fades out under the bar instead of showing through below it. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fade }}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="tabfade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.bg} stopOpacity={0} />
              <Stop offset="0.45" stopColor={C.bg} stopOpacity={0.95} />
              <Stop offset="1" stopColor={C.bg} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#tabfade)" />
        </Svg>
      </View>
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom }}>
      <View onLayout={(e) => setBarW(e.nativeEvent.layout.width - 12)}
        style={{ height: 64, borderRadius: 32, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6,
          shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}>
        {barW > 0 && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 6, top: 9, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.lime }, highlight]} />
        )}
        {items}
      </View>
    </View>
    </>
  );
}

/** Bottom padding screens need so content clears the floating bar. */
export const TAB_BAR_SPACE = 96;
