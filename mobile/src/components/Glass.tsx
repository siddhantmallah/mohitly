// Liquid glass for things that float: the tab bar, the tour. iOS 26 has the real material; older iPhones
// get a live blur of what is behind, a thin tint and a lit rim. Android gets a solid frosted pane with the
// same rim: a live blur there redraws the whole screen behind it on every frame, which made scrolling
// stutter. Everything that doesn't float stays a plain card.
import { BlurTargetView, BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useState, type ComponentRef, type RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { C, isDark } from '@/theme/tokens';

export type GlassTarget = RefObject<ComponentRef<typeof View> | null>;

/** What glass blurs. Only iPhones blur, so on Android this is a plain view and costs nothing. */
export const GlassStage = Platform.OS === 'ios' ? BlurTargetView : View;

const frosted = (dark: boolean) => (dark ? 'rgba(36,38,44,0.96)' : 'rgba(255,255,255,0.95)');

/** Fills its parent. On Android the screen behind must sit in a BlurTargetView given as `target`. */
export function Glass({ target, radius, dark = isDark(), tint }: { target?: GlassTarget; radius: number; dark?: boolean; tint?: string }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return <GlassView glassEffectStyle="regular" colorScheme={dark ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />;
  }
  const edge = dark ? [0.34, 0.05, 0.16] : [0.95, 0.35, 0.7];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {Platform.OS === 'ios' && <BlurView intensity={46} tint={dark ? 'dark' : 'light'} blurTarget={target} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'ios' ? tint ?? (dark === isDark() ? C.glass : dark ? 'rgba(20,21,24,0.55)' : 'rgba(255,255,255,0.6)') : frosted(dark) }]} />
      {/* Light catches the rim top left and again bottom right, as on a thick pane of glass. */}
      {size.w > 0 && (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#fff" stopOpacity={edge[0]} />
              <Stop offset="0.45" stopColor="#fff" stopOpacity={edge[1]} />
              <Stop offset="1" stopColor="#fff" stopOpacity={edge[2]} />
            </LinearGradient>
          </Defs>
          <Rect x={0.75} y={0.75} width={size.w - 1.5} height={size.h - 1.5} rx={radius - 0.75} fill="none" stroke="url(#rim)" strokeWidth={1.5} />
        </Svg>
      )}
    </View>
  );
}
