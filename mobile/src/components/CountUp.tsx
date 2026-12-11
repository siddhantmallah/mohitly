import { useEffect, useRef, useState } from 'react';
import { T } from './ui';

type Props = Omit<React.ComponentProps<typeof T>, 'children'> & { value: number; format?: (n: number) => string; duration?: number };

/** A number that rolls to its new value (ease-out) instead of jumping. */
export function CountUp({ value, format = (n) => String(Math.round(n)), duration = 900, ...text }: Props) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = from.current;
    const t0 = Date.now();
    let frame = 0;
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / duration);
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setShown(v);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return <T {...text}>{format(shown)}</T>;
}
