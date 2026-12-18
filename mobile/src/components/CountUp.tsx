// A number that rolls to its new value instead of jumping.
//
// What changed from the old CountUp:
//  - the curve is "settle" (a long soft landing, like the dial and the charts) instead of a plain cubic;
//  - digits are tabular, so "1,111" and "8,888" are the same width and the number never jitters sideways;
//  - the text is only re-rendered when the printed string changes, and at most ~60 times a second,
//    so a 120 Hz phone does half the React work it did before;
//  - `from` says where the very first count starts (default 0, as before); after that it always rolls
//    from whatever is on screen, so an interrupted count carries on smoothly;
//  - `delay` holds the first count only (to land in step with a dial or bars that start late);
//  - `paused` holds the number still (e.g. while the screen is not focused) and plays the change
//    when it is unpaused, so you see the dial drop when you come back from logging a meal;
//  - with Reduce Motion on, the number just changes;
//  - screen readers get the final value, not a value from the middle of the roll.
import { useEffect, useRef, useState } from 'react';
import { Easing, useReducedMotion } from 'react-native-reanimated';
import { T } from './ui';

type Props = Omit<React.ComponentProps<typeof T>, 'children'> & {
  value: number;
  format?: (n: number) => string;
  /** Milliseconds. Leave it out and big jumps take a little longer than small ones. */
  duration?: number;
  /** Where the first count starts. Default 0. Pass `value` to show the number without a first roll. */
  from?: number;
  /** Milliseconds to wait before the first count only. */
  delay?: number;
  /** Hold the number where it is until this turns false. */
  paused?: boolean;
};

/** motion.md "settle": strong deceleration, most of the change happens early, then a long soft landing. */
const settle = Easing.bezierFn(0.22, 1, 0.36, 1);
const round = (n: number) => String(Math.round(n));

/** Small changes roll quickly, big ones take up to 1.1 s. */
export function countDuration(delta: number) {
  return Math.min(1100, 450 + 160 * Math.log10(1 + Math.abs(delta)));
}

export function CountUp({ value, format = round, duration, from = 0, delay = 0, paused = false, style, accessibilityLabel, ...text }: Props) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(() => format(still ? value : from));
  // The number currently on screen (null until the first count) and the latest format function.
  // Both are refs so a parent passing a new inline `format` every render does not restart the roll.
  const current = useRef<number | null>(null);
  const fmt = useRef(format);
  useEffect(() => { fmt.current = format; });

  useEffect(() => {
    if (paused) return;
    const first = current.current == null;
    const start = current.current ?? (still ? value : from);
    if (still || start === value) {
      current.current = value;
      setShown(fmt.current(value));
      return;
    }
    const ms = duration ?? countDuration(value - start);
    const wait = first ? delay : 0;
    let raf = 0, t0 = -1, lastAt = -1, last = '';
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const k = Math.min(1, Math.max(0, (now - t0 - wait) / ms));
      const v = start + (value - start) * settle(k);
      current.current = v;
      // Skip frames closer than ~16 ms apart (120 Hz screens) and frames that print the same text.
      if (k === 1 || now - lastAt >= 15) {
        const s = fmt.current(v);
        if (s !== last) { last = s; lastAt = now; setShown(s); }
      }
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, paused, still, duration, delay, from]);

  return (
    <T {...text} accessibilityLabel={accessibilityLabel ?? format(value)} style={[{ fontVariant: ['tabular-nums'] }, style]}>
      {shown}
    </T>
  );
}
