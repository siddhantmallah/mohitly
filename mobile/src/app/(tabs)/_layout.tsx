import { Redirect, type Href } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { BlurTargetView } from 'expo-blur';
import { useEffect, useRef, type ComponentRef } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Celebration } from '@/components/Celebration';
import { TabBar } from '@/components/TabBar';
import { Tour } from '@/components/Tour';
import { useProCheck } from '@/lib/billing';
import { useCloudSync } from '@/lib/useAccount';
import { useAutoBackup } from '@/lib/useAutoBackup';
import { useReminderTaps } from '@/lib/useReminders';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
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
      <BlurTargetView ref={blurTarget} style={{ flex: 1, backgroundColor: C.bg }}>
        <Tabs screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: C.bg } }} tabBar={() => null}>
          <Tabs.Screen name="index" />
          <Tabs.Screen name="diary" />
          <Tabs.Screen name="records" />
          <Tabs.Screen name="devices" />
        </Tabs>
      </BlurTargetView>
      <TabBar blurTarget={blurTarget} />
      {/* Keeps scrolled content from running under the status bar. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: `${C.bg}F0` }} />
      <Celebration />
      <Tour target={blurTarget} />
    </View>
  );
}
