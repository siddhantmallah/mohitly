// Daily quests: three small goals a day, worked out from the diary alone, so past days can be scored
// the same way and nothing extra has to be saved. Finishing all three is a perfect day, which also earns
// a streak shield: a shield covers one missed day so a long streak survives a busy one.
import type { GlyphName } from '@/components/Glyphs';
import { computeTargets, sumMeals, todayKey } from './nutrition';
import type { AppState } from './store';
import type { MealEntry } from './types';

export type Quest = { id: string; title: string; glyph: GlyphName; xp: number; value: number; goal: number; unit: string; done: boolean };

const STEPS = 8000;
const MAX_SHIELDS = 2;
export const PERFECT_XP = 30;

/** Meals by date, built once per diary. */
const byDayCache = new WeakMap<MealEntry[], Map<string, MealEntry[]>>();
function mealsByDay(meals: MealEntry[]) {
  let m = byDayCache.get(meals);
  if (!m) {
    m = new Map();
    for (const x of meals) { const a = m.get(x.date); if (a) a.push(x); else m.set(x.date, [x]); }
    byDayCache.set(meals, m);
  }
  return m;
}

/** A steady number for a date, so the same day always gets the same quests. */
const seed = (k: string) => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

type QuestData = Pick<AppState, 'meals' | 'waterMl' | 'health' | 'profile' | 'devices'> & Partial<Pick<AppState, 'goalLog'>>;

/** The water and protein goals a day had: the last noted goal that started on or before it, or
 *  today's goals when none has ever changed. */
export function goalsOn(s: Pick<AppState, 'profile'> & Partial<Pick<AppState, 'goalLog'>>, date: string) {
  let hit: { waterGoalMl: number; proteinG: number } | undefined;
  for (const g of s.goalLog ?? []) if (g.from <= date) hit = g;
  return hit ?? { waterGoalMl: s.profile.waterGoalMl, proteinG: computeTargets(s.profile).proteinG };
}

export function questsFor(s: QuestData, date = todayKey()): Quest[] {
  const meals = mealsByDay(s.meals).get(date) ?? [];
  const t = goalsOn(s, date);
  const eaten = sumMeals(meals);
  const water = s.waterMl[date] ?? 0;
  const steps = s.health[date]?.steps;
  // A watch connected now only changes today's quests; past days keep the ones they had.
  const band = steps != null || (date === todayKey() && Object.values(s.devices).some((d) => d?.connected));
  const n = seed(date);
  const q = (id: string, title: string, glyph: GlyphName, xp: number, value: number, goal: number, unit: string): Quest =>
    ({ id, title, glyph, xp, value: Math.min(value, goal), goal, unit, done: value >= goal });

  // 1. The habit everything else rests on.
  // Meals, not foods: three foods added to lunch are still one meal.
  const one = q('log3', 'Log 3 meals', 'diary', 10, new Set(meals.map((m) => m.mealType)).size, 3, 'meals');
  // 2. Something about what's on the plate, taking turns by day.
  const food = [
    q('protein', `Eat ${Math.round(t.proteinG)} g protein`, 'dumbbell', 15, Math.round(eaten.proteinG), Math.round(t.proteinG), 'g'),
    q('breakfast', 'Log breakfast', 'sunrise', 10, meals.some((m) => m.mealType === 'Breakfast') ? 1 : 0, 1, ''),
    q('snap', 'Snap a meal', 'lens', 10, meals.filter((m) => m.source === 'snap').length, 1, ''),
  ][n % 3];
  // 3. Water, or steps on days with a watch.
  const body = band && (n >> 2) % 2
    ? q('steps', `Walk ${STEPS.toLocaleString('en-IN')} steps`, 'steps', 15, steps ?? 0, STEPS, 'steps')
    : q('water', `Drink ${(t.waterGoalMl / 1000).toString().replace(/\.0$/, '')} L water`, 'drop', 10, water, t.waterGoalMl, 'ml');
  return [one, food, body];
}

export const isPerfect = (qs: Quest[]) => qs.every((x) => x.done);

/** XP earned that day: each finished quest, plus a bonus for all three. */
export function dayXp(qs: Quest[]) {
  return qs.reduce((a, x) => a + (x.done ? x.xp : 0), 0) + (isPerfect(qs) ? PERFECT_XP : 0);
}

const next = (k: string) => { const d = new Date(`${k}T12:00:00`); d.setDate(d.getDate() + 1); return todayKey(d); };

export type Progress = { xp: number; perfectDays: number; streak: number; shields: number; shieldUsed: boolean };

const progressCache = new WeakMap<object, Progress>();
const lastDay = new WeakMap<Progress, string>();
const NO_LOG: object = [];

/** Every day from the first meal to today, scored once per diary. A missed day uses a shield if there
 *  is one; today never breaks the streak, since the day isn't over. */
export function progress(s: QuestData, today = todayKey()): Progress {
  const keys = [s.meals, s.waterMl, s.health, s.profile, s.devices, s.goalLog ?? NO_LOG] as object[];
  const hit = progressCache.get(s.meals);
  if (hit && keys.every((k) => progressCache.get(k) === hit) && lastDay.get(hit) === today) return hit;
  const days = mealsByDay(s.meals);
  const first = [...days.keys()].sort()[0];
  let xp = 0, perfectDays = 0, streak = 0, shields = 0, shieldUsed = false;
  for (let k = first; k && k <= today; k = next(k)) {
    const qs = questsFor(s, k);
    xp += dayXp(qs);
    if (days.has(k)) {
      streak++;
      shieldUsed = false;
      if (isPerfect(qs)) { perfectDays++; shields = Math.min(MAX_SHIELDS, shields + 1); }
    } else if (k !== today) {
      if (shields > 0) { shields--; shieldUsed = true; } else streak = 0;
    }
  }
  const out = { xp, perfectDays, streak, shields, shieldUsed };
  for (const k of keys) progressCache.set(k, out);
  lastDay.set(out, today);
  return out;
}
