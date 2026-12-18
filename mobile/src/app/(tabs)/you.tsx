import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Glyph } from '@/components/Glyphs';
import { GreenButton, Ground, ON_GREEN_SOFT } from '@/components/GreenHero';
import { Lu, type LuName } from '@/components/Lucide';
import { Appear, PressScale } from '@/components/Motion';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { T } from '@/components/ui';
import { badges, level, points, stats, type Badge } from '@/lib/achievements';
import { useNavScroll } from '@/lib/navScroll';
import { fmt } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { C, isDark } from '@/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// Earned medals share the app's lime, so colour means "done", not decoration.
const MEDALS = ['#D6F35B'];
const ON_MEDAL: Record<string, string> = { '#D6F35B': '#123B2D' };

export default function You() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const onScroll = useNavScroll();
  const st = stats(state);
  const list = badges(st);
  const pts = points(st, list);
  const lv = level(pts);
  const name = state.profile.name || 'You';
  const earned = list.filter((b) => b.earned);
  // Earned badges first, then the ones closest to being earned.
  const shown = [...earned, ...list.filter((b) => !b.earned).sort((a, b) => b.progress - a.progress)].slice(0, 9);
  // "New" only for a badge earned since the last celebration, not the last one in the list.
  const newest = earned.find((b) => !state.badgesSeen.includes(b.id))?.id;

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 26 }}>
          <Ground cy="18%" />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
            <GreenButton label="Your watch" onPress={() => router.navigate('/devices')}><Lu name="Watch" size={19} color="#FFFFFF" stroke={2.3} /></GreenButton>
            <GreenButton label="Profile and settings" onPress={() => router.push('/profile')}><Lu name="Settings2" size={19} color="#FFFFFF" stroke={2.3} /></GreenButton>
          </View>

          <PressScale scaleTo={0.97} onPress={() => router.push('/achievements' as Href)} accessibilityRole="button"
            accessibilityLabel={`Level ${lv.n}, ${lv.name}. ${fmt(pts)} XP`} style={{ alignItems: 'center', marginTop: -8 }}>
            <LevelRing progress={lv.progress} initial={name.charAt(0).toUpperCase()} level={lv.n} />
            <T w="extrabold" size={25} color="#FFFFFF" style={{ marginTop: 20, letterSpacing: -0.6 }}>{name}</T>
            <T w="semibold" size={14} color={ON_GREEN_SOFT} style={{ marginTop: 2 }}>
              {lv.next ? `${fmt(pts - lv.min)} / ${fmt(lv.next - lv.min)} XP to ${lv.nextName}` : `${lv.name} · ${fmt(pts)} XP`}
            </T>
          </PressScale>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            <StatTile icon={<Lu name="Flame" size={22} color={C.lime} />} value={st.streak} label="day streak" />
            <StatTile icon={<Lu name="Shield" size={22} color={C.lime} />} value={st.shields} label={st.shields === 1 ? 'streak shield' : 'streak shields'} />
            <StatTile icon={<Lu name="Star" size={22} color={C.lime} />} value={st.perfectDays} label={st.perfectDays === 1 ? 'perfect day' : 'perfect days'} />
          </View>
        </View>

        <View style={{ flexGrow: 1, backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 18, paddingBottom: TAB_BAR_SPACE + insets.bottom, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <T w="extrabold" size={19} style={{ letterSpacing: -0.4 }}>Badges</T>
            <PressScale haptic={false} onPress={() => router.push('/achievements' as Href)} accessibilityRole="button" hitSlop={8}>
              <T w="bold" size={13} color={C.muted}>{earned.length} of {list.length} · See all</T>
            </PressScale>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 }}>
            {shown.map((b, i) => <Medal key={b.id} b={b} color={MEDALS[i % MEDALS.length]} shine={b.id === newest} index={i} />)}
          </View>

          <Appear index={2} style={{ backgroundColor: C.card, borderRadius: 24, paddingVertical: 4, marginTop: 4 }}>
            <Row icon="HeartPulse" title="Health records" sub="Blood pressure, sugar, lab reports" onPress={() => router.navigate('/records')} />
            <Row icon="Watch" title="Your watch" sub="Steps, sleep and heart rate" onPress={() => router.navigate('/devices')} />
            <Row icon="Target" title="Profile and goals" sub="Weight, targets, reminders, backup" onPress={() => router.push('/profile')} last />
          </Appear>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

/** The avatar inside a lime ring that fills to the next level. */
function LevelRing({ progress, initial, level: n }: { progress: number; initial: string; level: number }) {
  const still = useReducedMotion();
  const r = 53, len = 2 * Math.PI * r;
  const p = useSharedValue(still ? progress : 0);
  useEffect(() => { if (!still) p.set(withDelay(250, withTiming(progress, { duration: 1100, easing: Easing.out(Easing.cubic) }))); }, [p, progress, still]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  return (
    <View style={{ width: 116, height: 116 }}>
      <Svg width={116} height={116}>
        <Circle cx={58} cy={58} r={r} stroke="rgba(255,255,255,0.18)" strokeWidth={7} fill="none" />
        <AnimatedCircle cx={58} cy={58} r={r} stroke={C.lime} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${len} ${len}`}
          animatedProps={props} transform="rotate(-90 58 58)" />
      </Svg>
      <View style={{ position: 'absolute', left: 14, top: 14, right: 14, bottom: 14, borderRadius: 44, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
        <T w="extrabold" size={34} color={C.onLime}>{initial}</T>
      </View>
      <View style={{ position: 'absolute', alignSelf: 'center', bottom: -10, height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: '#FFFFFF', justifyContent: 'center' }}>
        <T w="extrabold" size={12} color={C.ground}>Level {n}</T>
      </View>
    </View>
  );
}

function StatTile({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 12, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.13)' }}>
      {icon}
      <T w="extrabold" size={21} color="#FFFFFF" style={{ marginTop: 2 }}>{value}</T>
      <T w="semibold" size={11} color={ON_GREEN_SOFT}>{label}</T>
    </View>
  );
}

/** A badge as a round medal. A light sweeps once across the newest one. */
function Medal({ b, color, shine, index }: { b: Badge; color: string; shine: boolean; index: number }) {
  const still = useReducedMotion();
  const x = useSharedValue(-40);
  useEffect(() => {
    if (shine && !still) x.set(withDelay(900, withTiming(110, { duration: 900, easing: Easing.inOut(Easing.quad) })));
  }, [shine, still, x]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: '20deg' }] }));
  const dark = isDark();
  const on = b.earned;
  // Earned: a solid medal. Not yet: an outline, so locked badges read as "to come", not as broken.
  const bg = on ? color : 'transparent';
  const fg = on ? ON_MEDAL[color] ?? '#FFFFFF' : dark ? C.muted : '#A7B3AD';
  return (
    <Appear index={Math.min(index, 5)} style={{ width: '33.33%', alignItems: 'center', gap: 8 }}>
      <View accessible accessibilityLabel={`${b.title}. ${on ? 'Earned' : `${Math.floor(b.value)} of ${fmt(b.goal)}`}`}>
        <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          borderWidth: on ? 0 : 2, borderColor: dark ? C.line : '#DCE3DE', borderStyle: 'dashed' }}>
          {shine && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -20, bottom: -20, left: 0, width: 24, backgroundColor: 'rgba(255,255,255,0.5)' }, sweep]} />}
          <Glyph name={b.glyph} size={30} color={fg} />
        </View>
      </View>
      <View style={{ alignItems: 'center', paddingHorizontal: 4 }}>
        <T w="extrabold" size={13} numberOfLines={1}>{b.title}</T>
        <T w="semibold" size={12} color={C.muted} numberOfLines={1}>{on ? (shine ? 'New' : 'Earned') : `${Math.floor(b.value)} of ${fmt(b.goal)}`}</T>
      </View>
    </Appear>
  );
}

function Row({ icon, title, sub, onPress, last }: { icon: LuName; title: string; sub: string; onPress: () => void; last?: boolean }) {
  return (
    <PressScale scaleTo={0.98} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isDark() ? C.track : '#E2F7D9', alignItems: 'center', justifyContent: 'center' }}>
        <Lu name={icon} size={19} color={isDark() ? C.lime : C.inverse} stroke={2.3} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="bold" size={15}>{title}</T>
        <T w="semibold" size={12} color={C.muted}>{sub}</T>
      </View>
      <Lu name="ChevronRight" size={18} color={C.navIdle} />
    </PressScale>
  );
}
