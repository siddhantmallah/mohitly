/** Mohitly design tokens, in a light and a dark version: a deep green ground with lime, white sheets
 *  and chunky Plus Jakarta Sans numbers.
 *
 * `C` holds the colours of the theme in use. The root layout calls `applyTheme` and remounts the
 * screens when the theme changes, so components can read `C` directly while rendering. */
const LIGHT = {
  bg: '#F6F8F4',
  card: '#FFFFFF',
  /** Main text and foreground marks. */
  ink: '#10231C',
  muted: '#6B7A74',
  line: '#E6EBE6',
  track: '#E3E9E4',
  /** Strong surfaces (selected chips, main buttons); text on them is white or lime. */
  inverse: '#0F6A53',
  /** Text and icons on lime. */
  onLime: '#123B2D',
  lime: '#D6F35B',
  limeEdge: '#9DB52A',
  orange: '#FF7A2F',
  sky: '#E2F0FF',
  skyInk: '#1F64C2',
  navIdle: '#7C8A84',
  good: '#1F7A4D',
  warn: '#B4470A',
  /** Frosted glass for floating bars. */
  glass: 'rgba(255,255,255,0.96)',
  glassEdge: 'rgba(255,255,255,1)',
  shadow: '#002A1E',
  /** The green ground behind the top of the main screens, from its lit middle to its deep edge. */
  ground: '#0F6A53',
  groundHi: '#17876A',
  groundDeep: '#0B5542',
  /** Cards that sit on the green ground, quiet text and soft buttons on it. */
  groundCard: '#1B7A60',
  onGroundSoft: '#B9D7CC',
  groundButton: '#1F7F65',
  /** One neutral tile behind icons, everywhere. */
  tile: '#EEF3EF',
  tileInk: '#0F6A53',
  carbs: '#FF7A2F',
  protein: '#6C5CF5',
  fat: '#2F8CFF',
  water: '#4FC3F7',
};

const DARK: typeof LIGHT = {
  bg: '#0B1411',
  card: '#15221D',
  ink: '#EEF4F0',
  muted: '#9DB0A7',
  line: '#22332C',
  track: '#2A3B34',
  inverse: '#1C7A61',
  onLime: '#123B2D',
  lime: '#D6F35B',
  limeEdge: '#B5CF3E',
  orange: '#FF8A45',
  sky: '#14283D',
  skyInk: '#B4D4F2',
  navIdle: '#86978F',
  good: '#55C98F',
  warn: '#FF9257',
  glass: 'rgba(21,34,29,0.97)',
  glassEdge: 'rgba(255,255,255,0.08)',
  shadow: '#000000',
  ground: '#0C4F3E',
  groundHi: '#12664F',
  groundDeep: '#083A2E',
  groundCard: '#15664F',
  onGroundSoft: '#A9C8BD',
  groundButton: '#18684F',
  tile: '#1E2D27',
  tileInk: '#D6F35B',
  carbs: '#FF8A45',
  protein: '#8B7DFF',
  fat: '#4E9EFF',
  water: '#4FC3F7',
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

export const R = { sm: 12, card: 20, pill: 999, tile: 12, sheet: 28 } as const;

export const F = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const S = { screenX: 20, gap: 12 } as const;
