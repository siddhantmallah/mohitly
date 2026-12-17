// What Mohitly Pro adds. The diary, food search, Snap & Count, reminders, health records, deleting,
// backup and anything about safety stay free.
import { SELLS_PRO } from '@/config';
import type { GlyphName } from '@/components/Glyphs';
import type { AppState } from './store';

export type ProFeature = 'patterns' | 'future' | 'menu' | 'bank' | 'reports';
export const PRO_FEATURES: { id: ProFeature; glyph: GlyphName; title: string; note: string }[] = [
  { id: 'patterns', glyph: 'brain', title: 'Your patterns', note: 'How sleep, chai and dinner times affect each other, from your own data' },
  { id: 'future', glyph: 'trend', title: 'Future you', note: 'Your weight in 12 weeks, going by what you really eat' },
  { id: 'menu', glyph: 'lens', title: 'Menu helper', note: 'Photograph a restaurant menu and see what fits your day' },
  { id: 'bank', glyph: 'piggy', title: 'Weekly calorie bank', note: 'Save up for weddings and festivals without losing your week' },
  { id: 'reports', glyph: 'bars', title: 'Monthly and yearly reports', note: 'The long view of your food, weight, steps and sleep' },
];

/** Pro features are locked only while Pro is for sale and this person doesn't have it. */
export const locked = (s: Pick<AppState, 'pro'>) => SELLS_PRO && !s.pro.active;
