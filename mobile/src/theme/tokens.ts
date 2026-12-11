/** Bento Lime design tokens, in a light and a dark version.
 *
 * `C` holds the colours of the theme in use. The root layout calls `applyTheme` and remounts the
 * screens when the theme changes, so components can read `C` directly while rendering. */
const LIGHT = {
  bg: '#F2F3F5',
  card: '#FFFFFF',
  /** Main text and foreground marks. */
  ink: '#0F1012',
  muted: '#5E636B',
  line: '#EDEEF0',
  track: '#E7E9EC',
  /** Dark, high-contrast surfaces (selected chips, main buttons); text on them is white or lime. */
  inverse: '#0F1012',
  /** Text and icons on lime. */
  onLime: '#0F1012',
  lime: '#D6F35B',
  limeEdge: '#9DB52A',
  orange: '#FF5B1F',
  sky: '#DCEBFA',
  skyInk: '#2C4A66',
  navIdle: '#A9AEB6',
  good: '#1F7A4D',
  warn: '#B4470A',
  /** Frosted glass for floating bars. */
  glass: 'rgba(255,255,255,0.72)',
  glassEdge: 'rgba(255,255,255,0.9)',
  shadow: '#0F1012',
};

const DARK: typeof LIGHT = {
  bg: '#0D0E11',
  card: '#191B20',
  ink: '#F1F2F4',
  muted: '#9AA0A9',
  line: '#24272D',
  track: '#2A2D34',
  inverse: '#2D3139',
  onLime: '#0F1012',
  lime: '#D6F35B',
  limeEdge: '#B5CF3E',
  orange: '#FF7A45',
  sky: '#1B2836',
  skyInk: '#A9CBEB',
  navIdle: '#7D838D',
  good: '#55C98F',
  warn: '#FF9257',
  glass: 'rgba(30,32,38,0.72)',
  glassEdge: 'rgba(255,255,255,0.10)',
  shadow: '#000000',
};

export type ThemeName = 'light' | 'dark';
export const C: typeof LIGHT = { ...LIGHT };
/** The light palette, for places that always stay light (the welcome pages). */
export const LIGHT_C = LIGHT;
let current: ThemeName = 'light';

export function applyTheme(t: ThemeName) {
  if (t === current) return;
  Object.assign(C, t === 'dark' ? DARK : LIGHT);
  current = t;
}
export const isDark = () => current === 'dark';

/** A pastel chip: in light mode the pastel `tint` behind dark `ink`; in dark mode a deep wash of
 *  `ink` behind the pastel, so it glows instead of glaring. */
export function pair(tint: string, ink: string): { bg: string; fg: string } {
  return current === 'dark' ? { bg: `${ink.slice(0, 7)}40`, fg: tint } : { bg: tint, fg: ink };
}

export const R = { card: 20, pill: 999, tile: 12, sheet: 28 } as const;

export const F = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const S = { screenX: 18, gap: 12 } as const;
