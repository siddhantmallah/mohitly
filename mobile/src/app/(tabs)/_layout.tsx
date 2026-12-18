import { Redirect, useIsFocused, usePathname, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useRef, type ComponentRef } from 'react';
import { AppState, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Celebration } from '@/components/Celebration';
import { GlassStage } from '@/components/Glass';
import { TabBar } from '@/components/TabBar';
import { Tour } from '@/components/Tour';
import { useProCheck } from '@/lib/billing';
import { pageScroll } from '@/lib/navScroll';
import { useCloudSync } from '@/lib/useAccount';
import { useAutoBackup } from '@/lib/useAutoBackup';
import { useReminderTaps } from '@/lib/useReminders';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const path = usePathname();
  // Today, Diary, Trends and You start on the green ground; the records and watch pages do not.
  const green = !path.startsWith('/records') && !path.startsWith('/devices');
  useAutoBackup();
  useReminderTaps();
  useCloudSync();
  useProCheck();
  // Note when the app is opened and left: you're awake then, which bounds the sleep estimate.
  useEffect(() => {
    dispatch({ type: 'appUse', at: new Date().toISOString() });
    const sub = AppState.addEventListener('change', () => dispatch({ type: 'appUse', at: new Date().toISOString() }));
    return () => sub.remove();
  }, [dispatch]);
  if (!state.onboarded) return <Redirect href={'/welcome' as Href} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* The screens are the blur source for the glass tab bar, which sits outside them. */}
      <GlassStage ref={blurTarget} style={{ flex: 1, backgroundColor: C.bg }}>
        {/* Hidden tabs are frozen: a change on one screen no longer redraws all four. */}
        <Tabs backBehavior="history" screenOptions={{ headerShown: false, animation: 'shift', freezeOnBlur: true, sceneStyle: { backgroundColor: C.bg } }} tabBar={() => null}>
          <Tabs.Screen name="index" />
          <Tabs.Screen name="diary" />
          <Tabs.Screen name="trends" />
          <Tabs.Screen name="you" />
          <Tabs.Screen name="records" />
          <Tabs.Screen name="devices" />
        </Tabs>
      </GlassStage>
      <TabBar blurTarget={blurTarget} />
      {/* Keeps scrolled content from running under the status bar. */}
      <TopStrip height={insets.top} green={green} />
      {focused && green && <StatusBar style="light" />}
      <Celebration />
      <Tour target={blurTarget} />
    </View>
  );
}

/** The strip behind the status bar. On the green screens it only fades in once the page scrolls,
 *  so at the top the green ground runs up behind the clock without a seam. */
function TopStrip({ height, green }: { height: number; green: boolean }) {
  const st = useAnimatedStyle(() => ({ opacity: green ? interpolate(pageScroll.get(), [0, 40], [0, 1], Extrapolation.CLAMP) : 1 }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height, backgroundColor: green ? C.ground : `${C.bg}F0` }, st]} />;
}
