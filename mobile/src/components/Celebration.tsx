// Pops up once for badges earned since the user last saw them.
import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Confetti, Medal } from './Art';
import { PressScale } from './Motion';
import { T } from './ui';
import { badges, stats } from '@/lib/achievements';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

export function Celebration() {
  const { state, dispatch } = useStore();
  const { width, height } = useWindowDimensions();
  const list = badges(stats(state));
  const fresh = list.filter((b) => b.earned && !state.badgesSeen.includes(b.id));
  const show = state.onboarded && fresh.length > 0;
  const top = fresh[fresh.length - 1];

  const pop = useSharedValue(0);
  const spin = useSharedValue(0);
  useEffect(() => {
    if (!show) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    pop.set(withSpring(1, { damping: 9, stiffness: 140 }));
    spin.set(withDelay(200, withSequence(withTiming(-10, { duration: 120 }), withTiming(10, { duration: 160 }), withSpring(0))));
  }, [show, pop, spin]);
  const medal = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }, { rotate: `${spin.value}deg` }] }));

  if (!show || !top) return null;
  const done = (go?: boolean) => {
    dispatch({ type: 'badgesSeen', ids: list.filter((b) => b.earned).map((b) => b.id) });
    if (go) router.push('/achievements' as Href);
  };
  const pts = fresh.reduce((a, b) => a + b.points, 0);

  return (
    <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={() => done()}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,16,18,0.7)', alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
        <Confetti width={width} height={height} />
        <View style={{ width: '100%', maxWidth: 360, backgroundColor: C.card, borderRadius: 32, padding: 24, alignItems: 'center', gap: 10 }}>
          <Animated.View style={medal}><Medal emoji={top.emoji} tier={top.tier} size={130} /></Animated.View>
          <T w="bold" size={12} color={C.muted}>{fresh.length > 1 ? `${fresh.length} NEW BADGES` : 'NEW BADGE'}</T>
          <T w="extrabold" size={26} style={{ textAlign: 'center' }}>{top.title}</T>
          <T size={13} color={C.muted} style={{ textAlign: 'center' }}>
            {fresh.length > 1 ? `${top.how}, plus ${fresh.slice(0, -1).map((b) => b.title).join(', ')}.` : `${top.how}.`}
          </T>
          <View style={{ backgroundColor: C.lime, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 }}>
            <T w="extrabold" size={15}>+{pts} points</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 6 }}>
            <PressScale onPress={() => done(true)} style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
              <T w="extrabold" size={14}>See all</T>
            </PressScale>
            <PressScale onPress={() => done()} style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
              <T w="extrabold" size={14} color={C.lime}>Nice!</T>
            </PressScale>
          </View>
        </View>
      </View>
    </Modal>
  );
}
