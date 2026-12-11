// Fasting modes: time-boxed intermittent fasts and the fasts people actually keep in India.
import type { GlyphName } from '@/components/Glyphs';
import type { FastMode, FastState } from './store';

export type FastDef = {
  mode: FastMode;
  name: string;
  short: string;
  glyph: GlyphName;
  /** Hours for a clock fast; undefined for a day fast that ends at a time you set. */
  hours?: number;
  /** Default end time for a day fast, as hours after midnight (may pass 24 for the next morning). */
  endsAt?: number;
  about: string;
  eat: string[];
  avoid: string[];
  tips: string[];
  /** Foods this fast traditionally excludes, matched against food names in the diary. */
  breaks?: RegExp;
};

const GRAINS = /\b(rice|roti|chapati|paratha|naan|poori|puri|bread|wheat|atta|maida|rava|suji|semolina|dosa|idli|upma|poha|biryani|pulao|khichdi|dal|rajma|chole|chana|besan|pasta|noodles|pizza|oats|corn|maize|bajra|jowar)\b/i;
const ONION_GARLIC = /\b(onion|garlic|pyaz|lehsun)\b/i;
const MEAT = /\b(chicken|mutton|fish|egg|omelette|keema|prawn|meat|lamb)\b/i;

export const FASTS: FastDef[] = [
  {
    mode: 'if16', name: '16:8', short: '16 h fast, 8 h eating', glyph: 'hourglass', hours: 16,
    about: 'Eat within an 8-hour window, for example noon to 8 pm. The most studied pattern and the easiest to keep.',
    eat: ['Water, black coffee, plain tea without sugar during the fast', 'Protein first when you break it: eggs, paneer, dal, curd'],
    avoid: ['Chai with milk and sugar during the fast: it breaks it', 'A very large first meal'],
    tips: ['Stop eating 3 hours before bed', 'Skip it on hard training days if you feel weak'],
  },
  {
    mode: 'if14', name: '14:10', short: '14 h fast, 10 h eating', glyph: 'hourglass', hours: 14,
    about: 'A gentle start: dinner by 8 pm and breakfast at 10 am. Good for the first two weeks.',
    eat: ['Water and unsweetened drinks while fasting', 'A normal, balanced breakfast'],
    avoid: ['Late-night snacking'],
    tips: ['Move to 16:8 once 14 hours feels easy'],
  },
  {
    mode: 'if18', name: '18:6', short: '18 h fast, 6 h eating', glyph: 'hourglass', hours: 18,
    about: 'A longer fast for people already used to 16:8. Fit two proper meals into the 6 hours.',
    eat: ['Plenty of water, with a pinch of salt if you feel light-headed', 'Two protein-rich meals in the window'],
    avoid: ['Not for pregnancy, diabetes on medication, or a history of eating disorders'],
    tips: ['Hitting your protein target is harder in 6 hours: plan it'],
  },
  {
    mode: 'navratri', name: 'Navratri vrat', short: 'Phalahar until evening', glyph: 'sparkle', endsAt: 19,
    about: 'Grains, pulses, onion, garlic and regular salt are left out. Vrat foods are often fried, so the calories add up quickly.',
    eat: ['Fruit, milk, curd, paneer', 'Sabudana, kuttu, singhara, rajgira, samak rice', 'Potato, sweet potato, arbi, pumpkin', 'Makhana, nuts, sendha namak'],
    avoid: ['Rice, wheat, dal, besan', 'Onion and garlic', 'Too many fried pakoras and puris'],
    tips: ['Roast makhana instead of frying', 'Sabudana khichdi has about 450 kcal a bowl: add peanuts for protein, go easy on ghee', 'Drink water and chaas through the day'],
    breaks: new RegExp(`${GRAINS.source}|${ONION_GARLIC.source}|${MEAT.source}`, 'i'),
  },
  {
    mode: 'ekadashi', name: 'Ekadashi', short: 'No grains or beans, sunrise to sunrise', glyph: 'moon', endsAt: 30,
    about: 'Grains and beans are skipped from sunrise to the next morning’s parana. Many keep a fruit and milk fast.',
    eat: ['Fruit, milk, curd, nuts', 'Sabudana, potato, sweet potato', 'Coconut water'],
    avoid: ['Rice above all, and wheat, dal and beans'],
    tips: ['Break the fast the next morning with something light: fruit, then a normal meal'],
    breaks: new RegExp(`${GRAINS.source}|${MEAT.source}`, 'i'),
  },
  {
    mode: 'ramadan', name: 'Roza', short: 'Sehri to iftar', glyph: 'sunrise', endsAt: 18.75,
    about: 'No food or water from sehri before dawn until iftar at sunset. Set iftar to today’s time where you live.',
    eat: ['Sehri: oats, eggs, curd, roti with dal: slow food that lasts', 'Iftar: dates and water first, then a proper meal'],
    avoid: ['Salty and very sweet food at sehri: it makes you thirsty', 'Filling up on fried pakoras and samosas at iftar'],
    tips: ['Drink 8 glasses between iftar and sehri', 'Walk after taraweeh rather than a hard workout while fasting'],
  },
];

export const fastDef = (m: FastMode) => FASTS.find((f) => f.mode === m)!;

/** When the fast ends. */
export function fastEnd(f: FastState): Date {
  if (f.until) return new Date(f.until);
  const def = fastDef(f.mode);
  const since = new Date(f.since);
  if (def.hours) return new Date(since.getTime() + def.hours * 3_600_000);
  const d = new Date(since); d.setHours(0, 0, 0, 0);
  return new Date(d.getTime() + (def.endsAt ?? 19) * 3_600_000);
}

/** Body stages people find motivating, by hours fasted. General guidance, not exact for everyone. */
export const STAGES: { h: number; title: string; body: string }[] = [
  { h: 0, title: 'Digesting', body: 'Your body is using the energy from your last meal.' },
  { h: 4, title: 'Blood sugar settling', body: 'Insulin falls back to its resting level.' },
  { h: 12, title: 'Switching fuel', body: 'Stored sugar runs low and the body turns more to fat.' },
  { h: 16, title: 'Burning fat', body: 'Fat is now a main source of energy.' },
  { h: 18, title: 'Deeper fast', body: 'Keep drinking water; stop if you feel unwell.' },
];
