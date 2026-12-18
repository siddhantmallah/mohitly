// Sign in with Google, or carry on without an account. Someone coming back gets their diary at once.
// Up top, three pages of a diary float at an angle, each on its own solid slab; below, a plain white
// sheet holds the choice. No blur and nothing drawn every frame except a slow drift of those three cards.
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Slab } from '@/components/Depth';
import { Glyph, type GlyphName } from '@/components/Glyphs';
import { GoogleButton } from '@/components/GoogleButton';
import { Icon } from '@/components/Icon';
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
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { dispatch } = useStore();
  const { signIn, choose } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<SignedIn | null>(null);
  const [back, setBack] = useState<SignedIn | null>(null);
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
      {fromProfile && <View style={{ position: 'absolute', left: 18, top: insets.top + 10, zIndex: 2 }}><IconButton name="close" label="Close" onPress={() => closeModal()} /></View>}

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 24 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Pages />
      </View>

      <Animated.View entering={FadeInDown.springify().damping(18).stiffness(140).delay(120)}
        style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 22, paddingTop: 26, paddingBottom: insets.bottom + 18, gap: 16 }}>
        <View style={{ maxWidth: 520, width: '100%', alignSelf: 'center', gap: 16 }}>
          {back ? <Welcomed r={back} onDone={enter} /> : (
            <>
              <View style={{ gap: 8 }}>
                <T w="extrabold" size={30} color={INK} style={{ lineHeight: 36 }}>Your diary, safe on any phone</T>
                <T w="medium" size={15} color={L.muted} style={{ lineHeight: 22 }}>Sign in and Mohitly keeps a copy in your own Google Drive. Only you and Mohitly can open it.</T>
              </View>
              <GoogleButton busy={busy} onPress={go} />
              {error && <T w="bold" size={13} color={L.warn} style={{ lineHeight: 19 }}>{error}</T>}
              {!fromProfile && (
                <Slab color="#EEF0F2" lip="#D7DADF" radius={26} depth={4} accessibilityRole="button" onPress={() => router.replace('/setup' as Href)}
                  faceStyle={{ height: 50, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="extrabold" size={14} color={INK}>Continue without an account</T>
                </Slab>
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                <T w="semibold" size={12} color={L.muted}>For adults ·</T>
                <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/privacy')}><T w="bold" size={12} color={INK} style={{ textDecorationLine: 'underline' }}>Privacy policy</T></Pressable>
                {DEMO && <T w="semibold" size={12} color={L.muted}>· Test build: pretend account</T>}
              </View>
            </>
          )}
        </View>
      </Animated.View>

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
  useEffect(() => { v.set(withSpring(1, { mass: 1, damping: 8, stiffness: 130 })); }, [v]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
  const days = new Set(state.meals.map((m) => m.date)).size;
  return (
    <Animated.View entering={FadeIn} style={{ gap: 18 }}>
      <Animated.View style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }, pop]}><Icon name="check" size={30} color={L.lime} stroke={2.6} /></Animated.View>
      <View style={{ gap: 8 }}>
        <T w="extrabold" size={30} color={INK} style={{ lineHeight: 36 }}>Welcome back{(state.profile.name || r.account.name) ? `, ${(state.profile.name || r.account.name).split(' ')[0]}` : ''}</T>
        <T w="semibold" size={15} color={INK} style={{ lineHeight: 22 }}>{state.meals.length} meal{state.meals.length === 1 ? '' : 's'} over {days} day{days === 1 ? '' : 's'}, your readings and your goals are here. Photos follow in the background.</T>
      </View>
      <Slab color={INK} lip="#000000" radius={28} depth={5} accessibilityRole="button" onPress={onDone} faceStyle={{ height: 56, alignItems: 'center', justifyContent: 'center' }}><T w="extrabold" size={15} color="#fff">Open my diary</T></Slab>
    </Animated.View>
  );
}

type Page = { glyph: GlyphName; tint: string; label: string; value: string; unit: string; x: number; y: number; turn: number };
const PAGES: Page[] = [
  { glyph: 'rice', tint: '#FFD66B', label: 'Lunch · dal, rice, salad', value: '540', unit: 'kcal', x: -34, y: -96, turn: -7 },
  { glyph: 'heart', tint: '#FFB3C1', label: 'Resting heart rate', value: '62', unit: 'bpm', x: 30, y: 0, turn: 5 },
  { glyph: 'moon', tint: '#B9A5F5', label: 'Last night', value: '7 h 40', unit: 'min', x: -14, y: 96, turn: -3 },
];

/** Three pages of a diary, leaning back in space, that settle in one by one and then drift slowly. */
function Pages() {
  return (
    <View style={{ width: 300, height: 320, alignItems: 'center', justifyContent: 'center', transform: [{ perspective: 900 }, { rotateX: '16deg' }, { rotateZ: '-4deg' }] }}>
      {PAGES.map((p, i) => <PageCard key={p.label} p={p} i={i} />)}
      <View style={{ position: 'absolute', right: 0, top: -40, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: INK, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Icon name="check" size={14} color={L.lime} stroke={2.6} />
        <T w="extrabold" size={12} color="#FFFFFF">In your Google Drive</T>
      </View>
    </View>
  );
}

function PageCard({ p, i }: { p: Page; i: number }) {
  const still = useReducedMotion();
  const inn = useSharedValue(still ? 1 : 0), drift = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    inn.set(withDelay(180 + i * 140, withSpring(1, { mass: 1, damping: 13, stiffness: 90 })));
    drift.set(withDelay(1200 + i * 500, withRepeat(withTiming(1, { duration: 3200 + i * 400, easing: Easing.inOut(Easing.sin) }), 2, true)));
  }, [still, i, inn, drift]);
  const st = useAnimatedStyle(() => ({
    opacity: inn.value,
    transform: [
      { translateX: p.x }, { translateY: p.y + (1 - inn.value) * 160 + drift.value * 6 },
      { rotateZ: `${p.turn + (1 - inn.value) * 14 - drift.value * 1.2}deg` }, { scale: 0.9 + inn.value * 0.1 },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', width: 250, borderRadius: 22, backgroundColor: '#C9CDD2', paddingBottom: 6 }, st]}>
      <View style={{ borderRadius: 22, backgroundColor: '#FFFFFF', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: p.tint, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name={p.glyph} size={24} color={INK} />
        </View>
        <View style={{ flex: 1 }}>
          <T w="semibold" size={11} color={L.muted} numberOfLines={1}>{p.label}</T>
          <T w="extrabold" size={22} color={INK}>{p.value}<T w="bold" size={12} color={L.muted}> {p.unit}</T></T>
        </View>
      </View>
    </Animated.View>
  );
}
