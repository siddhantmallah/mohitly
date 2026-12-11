import { useContext, useId, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { C, F, isDark, R, S } from '@/theme/tokens';
import { Fg } from './Fg';
import { Icon, type IconName } from './Icon';

type Weight = keyof typeof F;

export { OnLime, OnSurface, useFg } from './Fg';

export function T({ w = 'medium', size = 14, color, style, ...rest }: TextProps & { w?: Weight; size?: number; color?: string }) {
  const fg = useContext(Fg);
  color ??= fg ?? C.ink;
  return <Text {...rest} style={[{ fontFamily: F[w], fontSize: size, color, letterSpacing: size >= 24 ? -0.6 : 0 }, style]} />;
}

export function Card({ style, tone = 'white', children }: { style?: StyleProp<ViewStyle>; tone?: 'white' | 'lime' | 'ink' | 'sky'; children: ReactNode }) {
  const bg = { white: C.card, lime: C.lime, ink: C.inverse, sky: C.sky }[tone];
  const fg = tone === 'lime' ? C.onLime : tone === 'ink' ? '#FFFFFF' : null;
  const dark = isDark();
  const body = tone === 'ink' && dark ? (
    <View style={[styles.card, { backgroundColor: '#1D2129', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', overflow: 'hidden', zIndex: 0 }, style]}>
      <InkSheen />
      {children}
    </View>
  ) : (
    <View style={[styles.card, { backgroundColor: bg }, dark && tone === 'white' && styles.darkEdge, style]}>{children}</View>
  );
  return fg ? <Fg.Provider value={fg}>{body}</Fg.Provider> : body;
}

/** In dark mode a feature card is lit from the top so it lifts off the page instead of sinking into it. */
function InkSheen() {
  const id = useId().replace(/:/g, '');
  return (
    // zIndex -1 keeps the sheen under the card's content on every platform, charts included.
    <Svg pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: -1 }]} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
          <Stop offset="0" stopColor="#2C323D" />
          <Stop offset="1" stopColor="#15181E" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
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
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={name} size={20} color={fg} />
    </Pressable>
  );
}

export function Button({ title, onPress, tone = 'ink', disabled, icon, style }: { title: string; onPress?: PressableProps['onPress']; tone?: 'ink' | 'lime' | 'white'; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const bg = { ink: C.inverse, lime: C.lime, white: C.card }[tone];
  const fg = tone === 'ink' ? '#fff' : tone === 'lime' ? C.onLime : C.ink;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}>
      <T w="extrabold" size={15} color={fg}>{title}</T>
      {icon && (
        <View style={[styles.buttonIcon, { backgroundColor: C.lime }]}><Icon name={icon} size={16} color={C.onLime} /></View>
      )}
    </Pressable>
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
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress} hitSlop={10}
      style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: on ? C.inverse : '#DADDE1', justifyContent: 'center', paddingHorizontal: 3 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: on ? C.lime : '#fff', alignSelf: on ? 'flex-end' : 'flex-start' }} />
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
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: tone === 'ink' ? C.inverse : C.card, opacity: pressed ? 0.75 : 1, marginBottom: 4 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon}
        <T w="extrabold" size={12} color={tone === 'ink' ? C.lime : C.ink}>{title}</T>
      </View>
    </Pressable>
  );
}

/** Solid strip under the status bar so scrolled content doesn't run beneath the clock. */
export function StatusShield() {
  const top = useSafeAreaInsets().top;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: C.bg }} />;
}
