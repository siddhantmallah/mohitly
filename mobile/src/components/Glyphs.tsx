// Icons for navigation, meals, reports and vitals, all from Lucide so the app has one consistent set.
import { View } from 'react-native';
import { C, pair } from '@/theme/tokens';
import { useFg } from './Fg';
import { Lu, type LuName } from './Lucide';

export type GlyphName =
  | 'today' | 'diary' | 'vitals' | 'devices' | 'lens'
  | 'steps' | 'moon' | 'drop' | 'heart' | 'pulse' | 'lungs' | 'sugar' | 'scale' | 'flame' | 'bp' | 'bars' | 'calendar' | 'trend'
  | 'shield' | 'flask' | 'sunrise' | 'compass' | 'target' | 'dumbbell' | 'trophy' | 'run' | 'cup' | 'apple' | 'cake' | 'drumstick'
  | 'roti' | 'egg' | 'fish' | 'rice' | 'snack' | 'sun' | 'medal' | 'bolt' | 'brain' | 'hourglass' | 'piggy' | 'sparkle' | 'phone' | 'pen' | 'battery';

const LUCIDE: Record<GlyphName, LuName> = {
  today: 'House', diary: 'NotebookPen', vitals: 'HeartPulse', devices: 'Watch', lens: 'Camera',
  steps: 'Footprints', moon: 'Moon', drop: 'Droplet', heart: 'Heart', pulse: 'Activity', lungs: 'Wind', sugar: 'Candy', scale: 'Scale',
  flame: 'Flame', bp: 'Gauge', bars: 'ChartNoAxesColumn', calendar: 'CalendarDays', trend: 'TrendingUp',
  shield: 'ShieldCheck', flask: 'FlaskConical', sunrise: 'Sunrise', compass: 'Compass', target: 'Target', dumbbell: 'Dumbbell',
  trophy: 'Trophy', run: 'Footprints', cup: 'Coffee', apple: 'Apple', cake: 'CakeSlice', drumstick: 'Drumstick',
  roti: 'Wheat', egg: 'Egg', fish: 'Fish', rice: 'Soup', snack: 'Cookie', sun: 'Sun', medal: 'Medal', bolt: 'Zap', brain: 'Brain',
  hourglass: 'Hourglass', piggy: 'PiggyBank', sparkle: 'Heart', phone: 'Smartphone', pen: 'Pen', battery: 'BatteryMedium',
};

/** One icon. `active` draws it a little bolder (the selected tab). `fill` is kept for older callers. */
export function Glyph({ name, size = 24, color: colorProp, active }: { name: GlyphName; size?: number; color?: string; fill?: string; active?: boolean }) {
  const fallback = useFg();
  return <Lu name={LUCIDE[name]} size={size} color={colorProp ?? fallback} stroke={active ? 2.4 : 2} />;
}

/** A glyph on a tinted circle. */
/** An icon in a round tile, in the caller's colour pair or a quiet default. */
export function GlyphTile({ name, size = 40, tint, ink }: { name: GlyphName; size?: number; tint?: string; ink?: string }) {
  const c = tint && ink ? pair(tint, ink) : { bg: C.tile, fg: C.tileInk };
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={name} size={Math.round(size * 0.5)} color={c.fg} />
    </View>
  );
}

// ---- meals ---------------------------------------------------------------------------------------

export const MEAL_STYLE = {
  Breakfast: { tint: '#FFF1D6', ink: '#B86F00', window: '7 – 10 am', icon: 'sunrise' },
  Lunch: { tint: '#E2F7D9', ink: '#2E8B47', window: '12 – 3 pm', icon: 'sun' },
  Snacks: { tint: '#FFEBDD', ink: '#C9541A', window: '4 – 6 pm', icon: 'cup' },
  Dinner: { tint: '#ECEAFF', ink: '#5B4BE0', window: '7 – 9 pm', icon: 'moon' },
} as const;
export type MealKind = keyof typeof MEAL_STYLE;

/** Each meal's icon on its own tinted circle: sunrise, sun, chai, moon. */
export function MealIcon({ meal, size = 48 }: { meal: MealKind; size?: number }) {
  return <GlyphTile name={MEAL_STYLE[meal].icon} size={size} tint={MEAL_STYLE[meal].tint} ink={MEAL_STYLE[meal].ink} />;
}
