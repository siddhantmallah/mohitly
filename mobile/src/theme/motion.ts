// Mohitly's motion tokens: the few curves, springs and timings every animation in the app picks from.
// Proposed home: src/theme/motion.ts. (The drop-in components inline the same numbers so each one
// stands alone; once this file is in the repo they can import from here instead.)
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { cancelAnimation, Easing, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** Timing curves. */
export const ease = {
  /** Data arriving: dial sweep, bars rising, a line drawing, numbers rolling, progress filling.
   *  Very fast start, long soft landing (close to ease-out-quint). */
  settle: Easing.bezier(0.22, 1, 0.36, 1),
  /** Things moving into place: cards entering, sheets, pills and indicators sliding. */
  glide: Easing.bezier(0.32, 0.72, 0, 1),
  /** Things leaving: speeds up as it goes, so exits never linger. */
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
  /** The only curve for brief ambient motion (a flame flicker, a wave): smooth back and forth. */
  sway: Easing.inOut(Easing.sin),
};

/** Springs, in Reanimated 4's duration form (the "duration" is perceptual; the spring settles in ~1.5x).
 *  Never pass only damping/stiffness: Reanimated 4 then uses mass 4, which is slow and very wobbly. */
export const spring = {
  /** A pressed thing coming back: one small give, no jelly. */
  press: { duration: 320, dampingRatio: 0.6 },
  /** Something earned appearing (tick, badge, quest done): a single clear overshoot. */
  pop: { duration: 420, dampingRatio: 0.5 },
  /** A level moving to a new value (water, fill bars after a change). */
  level: { duration: 700, dampingRatio: 0.72 },
  /** A marker moving between places (selected bar label, segmented control thumb). No visible bounce. */
  move: { duration: 380, dampingRatio: 0.85 },
} as const;

/** Durations in ms. */
export const dur = {
  /** Press-in, haptic-coupled feedback. */
  micro: 90,
  /** Toggles, chips, colour changes, exits. */
  small: 220,
  /** Moves and entrances. */
  medium: 420,
  /** Data: dial, bars, line draw, count-up. */
  data: 900,
} as const;

/** Delay for item i of a list entering: 40 ms apart, and the whole wave starts within 240 ms. */
export function staggerDelay(i: number, each = 40, cap = 240) {
  return Math.min(i * each, cap);
}

/** Brief ambient motion. Returns a value that sways 0 -> 1 -> 0 a few times when `trigger` changes
 *  (and each time the screen comes back into view), then rests at exactly 0. It stops when the screen
 *  loses focus and with Reduce Motion on. Use this instead of withRepeat(..., -1). */
export function useBriefly(trigger: unknown, { cycles = 2, period = 900 }: { cycles?: number; period?: number } = {}) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const v = useSharedValue(0);
  useEffect(() => {
    if (still || !focused) {
      cancelAnimation(v);
      v.set(withTiming(0, { duration: dur.small }));
      return;
    }
    // An even number of half-swings with reverse on ends back at 0, so it always comes to rest.
    v.set(withRepeat(withTiming(1, { duration: period / 2, easing: ease.sway }), cycles * 2, true));
    return () => cancelAnimation(v);
  }, [trigger, focused, still, cycles, period, v]);
  return v;
}
