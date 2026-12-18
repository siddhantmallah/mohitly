// The glass on the water card. The level rises or falls to its new value when a glass is added or
// taken back, then lies still. The water is an ordinary SVG path redrawn from plain state while the
// level moves (about forty small redraws), which draws reliably from the first frame; an animated
// SVG path did not draw on a cold start.
import { useEffect, useId, useRef, useState } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { Easing, useReducedMotion } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

const GLASS = 'M6 6h46l-6 82a6 6 0 0 1-6 5.5H18a6 6 0 0 1-6-5.5z';
const SETTLE = Easing.bezierFn(0.22, 1, 0.36, 1);
const MS = 700;

export function WaterGlass({ fill, width = 58, height = 96, color = '#FFFFFF', style }: { fill: number; width?: number; height?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const id = useId();
  const to = Math.max(0, Math.min(1, fill));
  const [level, setLevel] = useState(to);
  const at = useRef(to);
  useEffect(() => {
    const from = at.current;
    if (still || from === to) return;
    let raf = 0, t0 = -1;
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const k = Math.min(1, (now - t0) / MS);
      at.current = from + (to - from) * SETTLE(k);
      setLevel(at.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, still]);
  const shown = still ? to : level;
  // The inside of the glass runs from y 90 (bottom) up to y 12 (brim).
  const y = 90 - 78 * shown;
  const water = `M0 ${y} q14.5 -4 29 0 t29 0 V100 H0 Z`;
  return (
    <Svg width={width} height={height} viewBox="0 0 58 96" style={style}>
      <Defs><ClipPath id={id}><Path d={GLASS} /></ClipPath></Defs>
      <Path d={GLASS} fill="rgba(255,255,255,0.16)" />
      {shown > 0.005 && <G clipPath={`url(#${id})`}><Path d={water} fill={color} fillOpacity={0.92} /></G>}
      <Path d={GLASS} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}
