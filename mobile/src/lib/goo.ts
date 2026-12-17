// Gooey shapes: circles that stretch towards each other and join like drops of liquid. Drawn as one
// vector path (no blur filters), so they are cheap to animate on any phone. The connector between two
// circles follows Paper.js's well-known "metaball" construction.

export function circle(x: number, y: number, r: number) {
  'worklet';
  return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`;
}

/** The bridge between two circles, or '' when they are too far apart (or one is inside the other).
 *  `reach` is how far they stretch before they let go, as a multiple of the radii. */
export function bridge(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, reach = 1.6) {
  'worklet';
  const dx = x2 - x1, dy = y2 - y1;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (r1 <= 0 || r2 <= 0 || d > (r1 + r2) * reach || d <= Math.abs(r1 - r2) + 0.5) return '';
  const half = Math.PI / 2;
  let u1 = 0, u2 = 0;
  if (d < r1 + r2) {
    u1 = Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d));
    u2 = Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d));
  }
  const between = Math.atan2(dy, dx);
  const spread = Math.acos((r1 - r2) / d);
  // The neck thins as they move apart.
  const v = 0.5 * (1 - Math.max(0, (d - r1 - r2) / ((r1 + r2) * (reach - 1))) * 0.75);
  const a1 = between + u1 + (spread - u1) * v, b1 = between - u1 - (spread - u1) * v;
  const a2 = between + Math.PI - u2 - (Math.PI - u2 - spread) * v, b2 = between - Math.PI + u2 + (Math.PI - u2 - spread) * v;
  const p = (x: number, y: number, a: number, r: number) => [x + r * Math.cos(a), y + r * Math.sin(a)];
  const [ax, ay] = p(x1, y1, a1, r1), [bx, by] = p(x1, y1, b1, r1), [cx, cy] = p(x2, y2, a2, r2), [ex, ey] = p(x2, y2, b2, r2);
  const total = r1 + r2;
  const gap = Math.sqrt((ax - cx) ** 2 + (ay - cy) ** 2);
  const k = Math.min(v * 1.8, gap / total) * Math.min(1, (d * 2) / total);
  const h1 = r1 * k, h2 = r2 * k;
  const [h1x, h1y] = p(ax, ay, a1 - half, h1), [h2x, h2y] = p(cx, cy, a2 + half, h2);
  const [h3x, h3y] = p(ex, ey, b2 - half, h2), [h4x, h4y] = p(bx, by, b1 + half, h1);
  const n = (z: number) => z.toFixed(1);
  return `M${n(ax)} ${n(ay)}C${n(h1x)} ${n(h1y)} ${n(h2x)} ${n(h2y)} ${n(cx)} ${n(cy)}L${n(ex)} ${n(ey)}C${n(h3x)} ${n(h3y)} ${n(h4x)} ${n(h4y)} ${n(bx)} ${n(by)}z`;
}

/** Several circles as one liquid shape. `c` is a flat list: x, y, r, x, y, r... */
export function gooPath(c: number[], reach = 1.6) {
  'worklet';
  let d = '';
  for (let i = 0; i < c.length; i += 3) {
    d += circle(c[i], c[i + 1], c[i + 2]);
    for (let j = i + 3; j < c.length; j += 3) d += bridge(c[i], c[i + 1], c[i + 2], c[j], c[j + 1], c[j + 2], reach);
  }
  return d;
}
