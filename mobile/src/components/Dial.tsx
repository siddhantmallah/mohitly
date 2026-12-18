// The calorie dial on Today: a fan of 49 ticks that light up to how much of today's budget is eaten.
// It is alive and it does things:
//   - each time Today comes into view the ticks sweep right across and settle back on the day's
//     value, like a gauge waking up, while the number rolls;
//   - the lit ticks run lime, then amber, then orange as the day's budget is used;
//   - tap the dial, or one of the three chips under it, to switch the big number between calories
//     left, eaten and burned.
// It is cheap to draw: one still path for the dim ticks and one path per colour, redrawn only when
// another tick lights. Nothing runs when the dial is at rest.
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Easing, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { C } from '@/theme/tokens';
import { CountUp } from './CountUp';
import { PressScale, tick } from './Motion';
import { T } from './ui';

const TICKS = 49;
const FROM_DEG = -162, TO_DEG = -18;
const OVER = '#FF7A2F';
const ON_GREEN_SOFT = '#B9D7CC';
const DIM = 0.24;
/** The colour of the lit ticks as the budget is used: plenty left, getting close, nearly gone. */
const ZONES = [{ to: 29, color: '#D6F35B' }, { to: 40, color: '#FFC83D' }, { to: TICKS, color: '#FF7A2F' }];
const UP = Easing.bezierFn(0.65, 0, 0.35, 1), DOWN = Easing.bezierFn(0.22, 1, 0.36, 1);
const SWEEP_MS = 800, FIRST_DELAY = 250;

/** A round-capped line from radius r1 to r2 at angle a, as a filled outline of width w. */
function capsule(cx: number, cy: number, a: number, r1: number, r2: number, w: number) {
  const ux = Math.cos(a), uy = Math.sin(a);
  const nx = uy * (w / 2), ny = -ux * (w / 2); // the outline's offset to one side
  const x1 = cx + r1 * ux, y1 = cy + r1 * uy, x2 = cx + r2 * ux, y2 = cy + r2 * uy;
  const h = (w / 2).toFixed(2);
  const p = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  return `M${p(x1 + nx, y1 + ny)}L${p(x2 + nx, y2 + ny)}A${h} ${h} 0 0 1 ${p(x2 - nx, y2 - ny)}L${p(x1 - nx, y1 - ny)}A${h} ${h} 0 0 1 ${p(x1 + nx, y1 + ny)}Z`;
}

type Mode = 'left' | 'eaten' | 'burned';

export function Dial({ left, budget, eaten, burned = 0 }: { left: number; budget: number; eaten: number; burned?: number }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [mode, setMode] = useState<Mode>('left');
  const s = Math.min(1, (width - 20) / 360);
  const over = left < 0;
  const pct = budget ? Math.min(1, Math.max(0, eaten / budget)) : 0;
  // How many ticks are lit; -1 is none.
  const k = eaten > 0 ? Math.max(0, Math.round(pct * (TICKS - 1))) : -1;
  const h = 180 * s, cx = width / 2, cy = 170 * s;

  // Every tick's outline, worked out once per screen width.
  const { dim, parts } = useMemo(() => {
    const all: string[] = [];
    for (let i = 0; i < TICKS; i++) {
      const a = ((FROM_DEG + ((TO_DEG - FROM_DEG) * i) / (TICKS - 1)) * Math.PI) / 180;
      const major = i % 6 === 0;
      all.push(capsule(cx, cy, a, (major ? 130 : 140) * s, 156 * s, major ? 3 : 2.2));
    }
    return { dim: all.join(''), parts: all };
  }, [cx, cy, s]);

  // How many ticks are lit right now. Each time the screen comes into view the count runs to the far
  // end and settles back on today's value. It is plain state that changes only when another tick
  // lights (about fifty small redraws per sweep), which draws reliably from the very first frame;
  // an animated SVG path did not draw on a cold start.
  const [lit, setLit] = useState(still ? k : -1);
  const at = useRef(-1);
  useEffect(() => {
    if (!focused) return;
    if (still) return; // with Reduce Motion on, the value is shown as it is (below)
    const from = at.current, far = TICKS - 1;
    let raf = 0, t0 = -1, shown = Math.floor(from);
    const step = (now: number) => {
      if (t0 < 0) t0 = now + FIRST_DELAY;
      const t = now - t0;
      const v = t <= 0 ? from
        : t < SWEEP_MS ? from + (far - from) * UP(t / SWEEP_MS)
        : far + (k - far) * DOWN(Math.min(1, (t - SWEEP_MS) / SWEEP_MS));
      at.current = v;
      const n = Math.floor(v + 1e-4);
      if (n !== shown) { shown = n; setLit(n); }
      if (t < SWEEP_MS * 2) raf = requestAnimationFrame(step);
      else { at.current = k; setLit(k); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [k, focused, still]);
  const zone = (from: number, to: number) => parts.slice(from, Math.max(from, Math.min(to, (still ? k : lit) + 1))).join('') || 'M0 0';

  const fmtN = (n: number) => Math.round(n).toLocaleString('en-IN');
  const amount = fmtN(budget);
  const shown = { left: Math.abs(left), eaten, burned }[mode];
  const caption = {
    left: over ? `over today's ${amount}` : `left of ${amount} today`,
    eaten: `eaten of ${amount} today`,
    burned: 'burned by moving today',
  }[mode];
  const pick = (m: Mode) => { if (m !== mode) { tick(); setMode(m); } };
  const next = () => pick(mode === 'left' ? 'eaten' : mode === 'eaten' ? 'burned' : 'left');
  const chips: { m: Mode; label: string; v: number; dot: string }[] = [
    { m: 'left', label: over ? 'Over' : 'Left', v: Math.abs(left), dot: over ? OVER : '#D6F35B' },
    { m: 'eaten', label: 'Eaten', v: eaten, dot: '#FFC83D' },
    { m: 'burned', label: 'Burned', v: burned, dot: '#FF7A2F' },
  ];
  return (
    <View>
      <PressScale scaleTo={0.98} haptic={false} onPress={next} style={{ height: h, alignItems: 'center' }} accessibilityRole="button"
        accessibilityLabel={`${fmtN(shown)} kilocalories ${caption}. Tap to switch between left, eaten and burned.`}>
        <Svg width={width} height={h} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Path d={dim} fill="#FFFFFF" fillOpacity={DIM} />
          <Path d={zone(0, ZONES[0].to)} fill={ZONES[0].color} />
          <Path d={zone(ZONES[0].to, ZONES[1].to)} fill={ZONES[1].color} />
          <Path d={zone(ZONES[1].to, ZONES[2].to)} fill={ZONES[2].color} />
        </Svg>
        <View style={{ position: 'absolute', top: 70 * s, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            {/* The first time, the number starts at the whole budget and rolls down with the ticks. */}
            <CountUp w="extrabold" size={66} color={mode === 'left' && over ? OVER : '#FFFFFF'} value={shown} from={Math.round(budget)}
              delay={FIRST_DELAY} paused={!focused}
              format={fmtN} style={{ letterSpacing: -3, lineHeight: 76 }} />
            <T w="bold" size={17} color={ON_GREEN_SOFT} style={{ marginLeft: 4 }}>kcal</T>
          </View>
          <T w="semibold" size={15} color={ON_GREEN_SOFT}>{caption}</T>
        </View>
      </PressScale>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 14 }}>
        {chips.map((c) => {
          const on = c.m === mode;
          return (
            <PressScale key={c.m} scaleTo={0.95} haptic={false} onPress={() => pick(c.m)} accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`${c.label} ${fmtN(c.v)} kilocalories`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: on ? '#FFFFFF' : C.groundCard }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.dot }} />
              <T w="semibold" size={13} color={on ? C.onLime : ON_GREEN_SOFT}>{c.label}</T>
              <T w="extrabold" size={13} color={on ? C.onLime : '#FFFFFF'}>{fmtN(c.v)}</T>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
