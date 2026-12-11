// "Your patterns": links in the user's own data between sleep, food, caffeine and activity.
// Each finding compares two groups of days and is only shown when both groups are big enough
// and the difference is large enough to matter. Correlation, not proof, and the screen says so.
import type { GlyphName } from '@/components/Glyphs';
import { sumMeals, todayKey } from './nutrition';
import { analyze, hm } from './sleep';
import type { AppState } from './store';
import type { MealEntry } from './types';

export type Pattern = {
  id: string;
  glyph: GlyphName;
  tone: 'good' | 'warn' | 'tip';
  title: string;
  body: string;
  /** e.g. "9 days vs 12 days" */
  evidence: string;
  /** Bars to draw: label and value for each group. */
  compare: { label: string; value: number; unit: string }[];
  /** How strong the difference is, for ordering (0–1). */
  strength: number;
};

const MIN_GROUP = 3;
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const shift = (key: string, days: number) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + days); return todayKey(d); };
const hourOf = (iso: string) => { const d = new Date(iso); return d.getHours() + d.getMinutes() / 60; };
const CAFFEINE = /\b(chai|tea|coffee|cola|espresso|cappuccino|latte|energy drink)\b/i;

function byDay(meals: MealEntry[]) {
  const m = new Map<string, MealEntry[]>();
  for (const x of meals) { const k = todayKey(new Date(x.at)); m.set(k, [...(m.get(k) ?? []), x]); }
  return m;
}

/** Days with at least two meals logged: a day with one entry is probably an incomplete log. */
function loggedDays(days: Map<string, MealEntry[]>) {
  return [...days.entries()].filter(([, ms]) => ms.length >= 2);
}

export function findPatterns(s: AppState): { patterns: Pattern[]; daysLogged: number; nights: number } {
  const days = byDay(s.meals);
  const full = loggedDays(days);
  const nights = Object.values(s.sleep).sort((a, b) => a.date.localeCompare(b.date));
  const scoreOf = new Map(nights.map((n, i) => [n.date, analyze(n, nights.slice(0, i + 1))]));
  const out: Pattern[] = [];
  const kcalOf = (k: string) => sumMeals(days.get(k) ?? []).kcal;

  // 1. Short nights and the next day's eating.
  {
    const short: number[] = [], good: number[] = [];
    for (const [k] of full) {
      const a = scoreOf.get(k); // the night that ended on the morning of day k
      if (!a) continue;
      if (a.asleep < 360) short.push(kcalOf(k)); else if (a.asleep >= 420) good.push(kcalOf(k));
    }
    if (short.length >= MIN_GROUP && good.length >= MIN_GROUP) {
      const d = Math.round(avg(short) - avg(good));
      if (Math.abs(d) >= 150) out.push({
        id: 'sleep-food', glyph: 'moon', tone: d > 0 ? 'warn' : 'tip',
        title: d > 0 ? `After short nights you eat about ${d} kcal more` : `After short nights you eat about ${-d} kcal less`,
        body: d > 0 ? 'Too little sleep raises hunger hormones and cravings for sweet and fried food. On a short-sleep day, plan a protein-rich breakfast and keep snacks out of reach.' : 'Short nights seem to dull your appetite. Make sure you still get enough protein on those days.',
        evidence: `${short.length} days after under 6 h vs ${good.length} days after 7 h+`,
        compare: [{ label: 'After under 6 h', value: avg(short), unit: 'kcal' }, { label: 'After 7 h+', value: avg(good), unit: 'kcal' }],
        strength: Math.min(1, Math.abs(d) / 500),
      });
    }
  }

  // 2. Caffeine after 4 pm and that night's sleep.
  {
    const late: number[] = [], none: number[] = [];
    for (const [k, ms] of full) {
      const a = scoreOf.get(shift(k, 1));
      if (!a) continue;
      const hadLate = ms.some((m) => hourOf(m.at) >= 16 && m.items.some((i) => CAFFEINE.test(i.name)));
      (hadLate ? late : none).push(a.score);
    }
    if (late.length >= MIN_GROUP && none.length >= MIN_GROUP) {
      const d = Math.round(avg(none) - avg(late));
      if (d >= 5) out.push({
        id: 'caffeine-sleep', glyph: 'cup', tone: 'warn',
        title: `Late chai or coffee costs you ${d} sleep points`,
        body: 'Caffeine stays in the body for 5 to 6 hours. On days you had it after 4 pm, your sleep score that night was lower. Try your last cup before 3 pm.',
        evidence: `${late.length} nights after late caffeine vs ${none.length} without`,
        compare: [{ label: 'Caffeine after 4 pm', value: avg(late), unit: 'score' }, { label: 'None after 4 pm', value: avg(none), unit: 'score' }],
        strength: Math.min(1, d / 20),
      });
    }
  }

  // 3. Late dinners and sleep.
  {
    const late: number[] = [], early: number[] = [];
    for (const [k, ms] of full) {
      const a = scoreOf.get(shift(k, 1));
      if (!a) continue;
      const lastHour = Math.max(...ms.map((m) => hourOf(m.at)));
      if (lastHour >= 21.5) late.push(a.score); else if (lastHour <= 20.5) early.push(a.score);
    }
    if (late.length >= MIN_GROUP && early.length >= MIN_GROUP) {
      const d = Math.round(avg(early) - avg(late));
      if (d >= 5) out.push({
        id: 'dinner-sleep', glyph: 'diary', tone: 'warn',
        title: `Eating after 9:30 pm lowers your sleep score by ${d}`,
        body: 'Digestion raises heart rate and body temperature, which keeps sleep lighter. Finishing dinner 2 to 3 hours before bed helps.',
        evidence: `${late.length} late dinners vs ${early.length} by 8:30 pm`,
        compare: [{ label: 'Dinner after 9:30', value: avg(late), unit: 'score' }, { label: 'Dinner by 8:30', value: avg(early), unit: 'score' }],
        strength: Math.min(1, d / 20),
      });
    }
  }

  // 4. Active days and sleep that night.
  {
    const active: number[] = [], quiet: number[] = [];
    for (const n of nights) {
      const steps = s.health[shift(n.date, -1)]?.steps;
      if (steps == null) continue;
      const a = scoreOf.get(n.date)!;
      if (steps >= 8000) active.push(a.asleep); else if (steps < 5000) quiet.push(a.asleep);
    }
    if (active.length >= MIN_GROUP && quiet.length >= MIN_GROUP) {
      const d = Math.round(avg(active) - avg(quiet));
      if (Math.abs(d) >= 20) out.push({
        id: 'steps-sleep', glyph: 'steps', tone: d > 0 ? 'good' : 'tip',
        title: d > 0 ? `You sleep ${hm(d)} longer after active days` : `You sleep ${hm(-d)} less after active days`,
        body: d > 0 ? 'Days with 8,000+ steps are followed by longer nights. A walk after dinner is an easy way to get there.' : 'Busy days are followed by shorter nights. Wind down for 30 minutes before bed on those days.',
        evidence: `${active.length} days with 8k+ steps vs ${quiet.length} under 5k`,
        compare: [{ label: '8,000+ steps', value: avg(active), unit: 'min' }, { label: 'Under 5,000', value: avg(quiet), unit: 'min' }],
        strength: Math.min(1, Math.abs(d) / 60),
      });
    }
  }

  // 5. Weekends.
  {
    const we: number[] = [], wd: number[] = [];
    for (const [k] of full) { const dow = new Date(`${k}T12:00:00`).getDay(); (dow === 0 || dow === 6 ? we : wd).push(kcalOf(k)); }
    if (we.length >= 2 && wd.length >= MIN_GROUP) {
      const d = Math.round(avg(we) - avg(wd));
      if (d >= 200) out.push({
        id: 'weekend', glyph: 'calendar', tone: 'tip',
        title: `Weekends add about ${d} kcal a day`,
        body: `That is roughly ${Math.round((d * 2) / 7700 * 52 * 10) / 10} kg a year if nothing else changes. The weekly calorie bank can plan for it: eat a little lighter on weekdays and enjoy the weekend.`,
        evidence: `${we.length} weekend days vs ${wd.length} weekdays`,
        compare: [{ label: 'Weekend', value: avg(we), unit: 'kcal' }, { label: 'Weekday', value: avg(wd), unit: 'kcal' }],
        strength: Math.min(1, d / 600),
      });
    }
  }

  // 6. Skipping breakfast and the evening.
  {
    const skip: number[] = [], ate: number[] = [];
    for (const [, ms] of full) {
      const breakfast = ms.some((m) => m.mealType === 'Breakfast' || hourOf(m.at) < 11);
      const evening = sumMeals(ms.filter((m) => hourOf(m.at) >= 16)).kcal;
      (breakfast ? ate : skip).push(evening);
    }
    if (skip.length >= MIN_GROUP && ate.length >= MIN_GROUP) {
      const d = Math.round(avg(skip) - avg(ate));
      if (d >= 150) out.push({
        id: 'breakfast', glyph: 'sunrise', tone: 'warn',
        title: `Skipping breakfast adds ${d} kcal to your evenings`,
        body: 'On days without breakfast you make up for it after 4 pm, usually with snacks. A simple breakfast like poha, eggs or curd with fruit keeps evenings calmer.',
        evidence: `${skip.length} days without breakfast vs ${ate.length} with`,
        compare: [{ label: 'No breakfast', value: avg(skip), unit: 'kcal' }, { label: 'Had breakfast', value: avg(ate), unit: 'kcal' }],
        strength: Math.min(1, d / 500),
      });
    }
  }

  return { patterns: out.sort((a, b) => b.strength - a.strength), daysLogged: full.length, nights: nights.length };
}
