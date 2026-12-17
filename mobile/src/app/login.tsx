// Sign in with Google, or carry on without an account. Someone coming back gets their diary at once.
import { BlurTargetView } from 'expo-blur';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Glass } from '@/components/Glass';
import { GoogleButton } from '@/components/GoogleButton';
import { Goo } from '@/components/Goo';
import { Icon } from '@/components/Icon';
import { PressScale } from '@/components/Motion';
import { IconButton, T } from '@/components/ui';
import { DEMO } from '@/config';
import { CloudError } from '@/lib/cloudStore';
import { closeModal } from '@/lib/nav';
import { useStore } from '@/lib/store';
import { useAccount, type SignedIn } from '@/lib/useAccount';
import { LIGHT_C as L } from '@/theme/tokens';

const INK = L.ink;

export default function Login() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { dispatch } = useStore();
  const { signIn, choose } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<SignedIn | null>(null);
  const [back, setBack] = useState<SignedIn | null>(null);
  const target = useRef<ComponentRef<typeof View>>(null);
  const fromProfile = from === 'profile';

  const go = async () => {
    setBusy(true); setError(null);
    try {
      const r = await signIn();
      if (!r) return;
      if (r.result === 'ask') setAsk(r);
      else if (r.result === 'restored') setBack(r);
      else if (fromProfile) closeModal();
      else router.replace('/setup' as Href);
    } catch (e) {
      setError(e instanceof CloudError ? e.message : 'Google sign-in did not work. Please try again.');
    } finally { setBusy(false); }
  };
  // The returning person skips the questions and the tour.
  const enter = () => {
    dispatch({ type: 'tourDone', done: true });
    dispatch({ type: 'onboarded' });
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };
  const settle = (how: 'both' | 'saved') => { if (ask) { choose(ask, how); setBack(ask); } };

  return (
    <View style={{ flex: 1, backgroundColor: L.lime }}>
      <StatusBar style="dark" />
      <BlurTargetView ref={target} style={{ position: 'absolute', inset: 0, backgroundColor: L.lime }}>
        <Goo width={width} height={height} color={INK} cycle={22000} drops={[
          { x: width * 0.26, y: height * 0.2, r: 64, dx: 26, dy: 30 }, { x: width * 0.66, y: height * 0.3, r: 88, dx: 34, dy: 22, phase: 0.4, turns: -1 },
          { x: width * 0.44, y: height * 0.44, r: 46, dx: 70, dy: 34, phase: 0.1, turns: 2 }, { x: width * 0.14, y: height * 0.62, r: 58, dx: 30, dy: 40, phase: 0.7, turns: -1 }, { x: width * 0.86, y: height * 0.72, r: 74, dx: 26, dy: 34, phase: 0.2 },
        ]} />
        <Goo width={width} height={height} color="#FFFFFF" cycle={18000} drops={[
          { x: width * 0.84, y: height * 0.12, r: 34, dx: 18, dy: 20 }, { x: width * 0.72, y: height * 0.16, r: 20, dx: 30, dy: 26, phase: 0.5, turns: -1 },
          { x: width * 0.36, y: height * 0.8, r: 40, dx: 40, dy: 22, phase: 0.3 }, { x: width * 0.52, y: height * 0.86, r: 24, dx: 34, dy: 30, phase: 0.8, turns: -1 },
        ]} />
      </BlurTargetView>

      {fromProfile && <View style={{ position: 'absolute', left: 18, top: insets.top + 10 }}><IconButton name="close" label="Close" onPress={() => closeModal()} /></View>}

      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: insets.bottom + 20 }}>
        <Animated.View entering={FadeInDown.springify().damping(16).stiffness(110).delay(150)} style={{ borderRadius: 36, padding: 24, gap: 18, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
          <Glass target={target} radius={36} dark={false} tint="rgba(255,255,255,0.66)" />
          {back ? <Welcomed r={back} onDone={enter} /> : (
            <>
              <View style={{ gap: 8 }}>
                <T w="extrabold" size={32} color={INK} style={{ lineHeight: 38 }}>Keep your diary safe</T>
                <T w="semibold" size={15} color={INK} style={{ lineHeight: 22 }}>Sign in and your meals, readings and goals come back on any phone. They go to your own Google Drive, where only you and Mohitly can open them.</T>
              </View>
              <GoogleButton busy={busy} onPress={go} />
              {error && <T w="bold" size={13} color={L.warn} style={{ lineHeight: 19 }}>{error}</T>}
              {!fromProfile && (
                <PressScale accessibilityRole="button" onPress={() => router.replace('/setup' as Href)} style={{ height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,16,18,0.08)' }}>
                  <T w="extrabold" size={14} color={INK}>Continue without an account</T>
                </PressScale>
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                <T w="semibold" size={12} color={INK}>For adults.</T>
                <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/privacy')}><T w="bold" size={12} color={INK} style={{ textDecorationLine: 'underline' }}>Privacy policy</T></Pressable>
                {DEMO && <T w="semibold" size={12} color={INK}>· Test build: pretend account</T>}
              </View>
            </>
          )}
        </Animated.View>
      </View>

      <ConfirmSheet visible={!!ask} danger={false} title="You already have a diary" subtitle={`${ask?.account.email ?? ''} has a saved diary, and so does this phone.`} heading="Choose one"
        art={<View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: L.lime, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}><Icon name="folder" size={30} color={INK} /></View>}
        impacts={[
          { icon: 'plus', text: `Put together: keeps both, ${ask?.remote?.diary.meals.length ?? 0} saved meals and everything on this phone.` },
          { icon: 'refresh', tone: 'warn', text: 'Use saved: what is only on this phone is deleted.' },
        ]}
        cancel="Use saved" onCancel={() => settle('saved')} confirm="Put together" confirmIcon="plus" onConfirm={() => settle('both')} onClose={() => setAsk(null)} />
    </View>
  );
}

function Welcomed({ r, onDone }: { r: SignedIn; onDone: () => void }) {
  const { state } = useStore();
  const v = useSharedValue(0);
  useEffect(() => { v.set(withSpring(1, { damping: 8, stiffness: 130 })); }, [v]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
  const days = new Set(state.meals.map((m) => m.date)).size;
  return (
    <Animated.View entering={FadeIn} style={{ gap: 18 }}>
      <Animated.View style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }, pop]}><Icon name="check" size={30} color={L.lime} stroke={2.6} /></Animated.View>
      <View style={{ gap: 8 }}>
        <T w="extrabold" size={30} color={INK} style={{ lineHeight: 36 }}>Welcome back{(state.profile.name || r.account.name) ? `, ${(state.profile.name || r.account.name).split(' ')[0]}` : ''}</T>
        <T w="semibold" size={15} color={INK} style={{ lineHeight: 22 }}>{state.meals.length} meal{state.meals.length === 1 ? '' : 's'} over {days} day{days === 1 ? '' : 's'}, your readings and your goals are here. Photos follow in the background.</T>
      </View>
      <PressScale scaleTo={0.94} accessibilityRole="button" onPress={onDone} style={{ height: 56, borderRadius: 28, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}><T w="extrabold" size={15} color="#fff">Open my diary</T></PressScale>
    </Animated.View>
  );
}
