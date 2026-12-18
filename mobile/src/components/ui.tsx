import { useContext, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, isDark, R, S } from '@/theme/tokens';
import { shade, Slab } from './Depth';
import { Fg } from './Fg';
import { Icon, type IconName } from './Icon';
import { Fill, PressScale } from './Motion';

type Weight = keyof typeof F;

export { OnLime, OnSurface, useFg } from './Fg';

/** The type scale. Screens ask for the sizes they always have; small text is drawn larger than asked so
 *  it holds its own next to icons, and the step shrinks as text grows, so headings stay as they were. */
export function typeSize(size: number) {
  if (size <= 9) return 11;
  if (size < 18) return Math.max(12, size + 1.5 - (size - 10) * 0.14);
  return size * 1.03;
}

export function T({ w = 'medium', size = 14, color, style, ...rest }: TextProps & { w?: Weight; size?: number; color?: string }) {
  const fg = useContext(Fg);
  color ??= fg ?? C.ink;
  const px = typeSize(size);
  // A fixed line height set for the old size grows with the text, so lines don't crowd.
  const lh = (StyleSheet.flatten(style) as TextStyle | undefined)?.lineHeight;
  return <Text {...rest} style={[{ fontFamily: F[w], fontSize: px, color, letterSpacing: size >= 24 ? -0.7 : size >= 18 ? -0.3 : 0 }, style, lh != null && { lineHeight: lh * (px / size) }]} />;
}

export function Card({ style, tone = 'white', children }: { style?: StyleProp<ViewStyle>; tone?: 'white' | 'lime' | 'ink' | 'sky'; children: ReactNode }) {
  const bg = { white: C.card, lime: C.lime, ink: C.inverse, sky: C.sky }[tone];
  const fg = tone === 'lime' ? C.onLime : tone === 'ink' ? '#FFFFFF' : null;
  const dark = isDark();
  const body = <View style={[styles.card, { backgroundColor: tone === 'ink' && dark ? '#20242B' : bg }, dark && (tone === 'white' || tone === 'ink') && styles.darkEdge, style]}>{children}</View>;
  return fg ? <Fg.Provider value={fg}>{body}</Fg.Provider> : body;
}

export function Label({ children, color = C.muted, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return <T w="bold" size={11} color={color} style={style}>{children}</T>;
}

export function Screen({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: C.bg }}>{children}</View>;
}

export function IconButton({ name, label, onPress, tone = 'white', size = 44 }: { name: IconName; label: string; onPress?: () => void; tone?: 'white' | 'ink' | 'lime' | 'soft'; size?: number }) {
  const bg = { white: C.card, ink: C.inverse, lime: C.lime, soft: C.bg }[tone];
  const fg = tone === 'ink' ? C.lime : tone === 'lime' ? C.onLime : C.ink;
  return (
    <PressScale haptic={false} scaleTo={0.9} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={20} color={fg} />
    </PressScale>
  );
}

export function Button({ title, onPress, tone = 'ink', disabled, icon, style }: { title: string; onPress?: PressableProps['onPress']; tone?: 'ink' | 'lime' | 'white'; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const bg = { ink: C.inverse, lime: C.lime, white: C.card }[tone];
  const fg = tone === 'ink' ? '#fff' : tone === 'lime' ? C.onLime : C.ink;
  // A white button on a white card only needs a faint edge; dark ones a deeper one.
  const lip = tone === 'white' ? shade(bg, isDark() ? -0.45 : -0.13) : shade(bg, isDark() && tone === 'ink' ? -0.45 : -0.3);
  return (
    <Slab color={bg} lip={lip} radius={26} depth={5} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={[{ opacity: disabled ? 0.4 : 1 }, style]} faceStyle={styles.button}>
      <T w="extrabold" size={15} color={fg}>{title}</T>
      {icon && (
        <View style={[styles.buttonIcon, { backgroundColor: C.lime }]}><Icon name={icon} size={16} color={C.onLime} /></View>
      )}
    </Slab>
  );
}

export function Chip({ children, tone = 'white' }: { children: ReactNode; tone?: 'white' | 'lime' }) {
  return (
    <View style={{ backgroundColor: tone === 'lime' ? C.lime : C.card, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10 }}>
      <T w="extrabold" size={11} color={tone === 'lime' ? C.onLime : C.ink}>{children}</T>
    </View>
  );
}

export function Bar({ value, max, color = C.ink, track = C.track, height = 8 }: { value: number; max: number; color?: string; track?: string; height?: number }) {
  return <Fill pct={max > 0 ? value / max : 0} color={color} track={track} height={height} />;
}

export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => { v.set(withSpring(on ? 1 : 0, { damping: 14, stiffness: 220, mass: 0.6 })); }, [on, v]);
  const off = isDark() ? '#4A505B' : '#CFD3D8', bg = isDark() ? C.lime : C.inverse, knobOn = isDark() ? C.onLime : C.lime;
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(v.value, [0, 1], [off, bg]) }));
  // The knob stretches like a drop while it slides.
  const knob = useAnimatedStyle(() => {
    const stretch = 1 - Math.abs(Math.min(1, Math.max(0, v.value)) - 0.5) * 2;
    return { width: 20 + stretch * 10, height: 20 - stretch * 3, transform: [{ translateX: v.value * 18 - stretch * 5 }], backgroundColor: interpolateColor(v.value, [0, 1], ['#FFFFFF', knobOn]) };
  });
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress} hitSlop={10}>
      <Animated.View style={[{ width: 44, height: 26, borderRadius: 13, justifyContent: 'center', paddingHorizontal: 3 }, track]}>
        <Animated.View style={[{ borderRadius: 10 }, knob]} />
      </Animated.View>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
      <T w="extrabold" size={15}>{title}</T>
      {action && <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}><T w="extrabold" size={12}>{action}</T></Pressable>}
    </View>
  );
}

export function Row({ children, last, style }: { children: ReactNode; last?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: R.card, padding: 14 },
  darkEdge: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  button: { height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  buttonIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
});

export const screenPad = { paddingHorizontal: S.screenX, gap: S.gap } as const;

/** Same title block on every tab, so headings line up from screen to screen. */
export function ScreenTitle({ kicker, title, right }: { kicker: string; title: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, minHeight: 56 }}>
      <View style={{ flex: 1 }}>
        <Label>{kicker}</Label>
        <T w="extrabold" size={30} numberOfLines={1}>{title}</T>
      </View>
      {right}
    </View>
  );
}

/** Small pill button used in screen headers ("+ Add reading"). */
export function PillButton({ title, onPress, tone = 'white', icon }: { title: string; onPress: () => void; tone?: 'white' | 'ink'; icon?: ReactNode }) {
  return (
    <PressScale haptic={false} scaleTo={0.92} accessibilityRole="button" onPress={onPress} hitSlop={6}
      style={{ height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: tone === 'ink' ? C.inverse : C.card, marginBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon}
        <T w="extrabold" size={12} color={tone === 'ink' ? C.lime : C.ink}>{title}</T>
      </View>
    </PressScale>
  );
}

/** Solid strip under the status bar so scrolled content doesn't run beneath the clock. */
export function StatusShield() {
  const top = useSafeAreaInsets().top;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: C.bg }} />;
}
