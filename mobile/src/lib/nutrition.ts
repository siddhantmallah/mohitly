import type { Activity, FoodItem, MealEntry, MealType, Profile } from './types';

const ACTIVITY_FACTOR: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_DELTA = { lose: -500, maintain: 0, gain: 300 } as const;

export type Targets = { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };

/** Mifflin-St Jeor BMR x activity factor, adjusted for the goal. Macros: protein 1.2 g/kg,
 *  fat 25% of energy, carbs the remainder; fibre 14 g per 1,000 kcal. */
export function computeTargets(p: Profile): Targets {
  const floor = p.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenanceKcal(p) + GOAL_DELTA[safeGoal(p)]) / 10) * 10);
  const proteinG = Math.round(p.weightKg * 1.2);
  const fatG = Math.round((kcal * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { kcal, proteinG, carbsG, fatG, fiberG: Math.round((kcal / 1000) * 14) };
}

export type Totals = Omit<FoodItem, 'name' | 'grams'>;
export const emptyTotals = (): Totals => ({ kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 });

export function sumItems(items: FoodItem[]): Totals {
  return items.reduce(
    (t, i) => ({ kcal: t.kcal + i.kcal, proteinG: t.proteinG + i.proteinG, carbsG: t.carbsG + i.carbsG, fatG: t.fatG + i.fatG, fiberG: t.fiberG + i.fiberG }),
    emptyTotals(),
  );
}

export const sumMeals = (meals: MealEntry[]) => sumItems(meals.flatMap((m) => m.items));

/** Rescale an item to a new weight, keeping its per-gram nutrition. */
export function scaleItem(item: FoodItem, grams: number): FoodItem {
  const f = item.grams > 0 ? grams / item.grams : 0;
  const r = (n: number) => Math.round(n * 10) / 10;
  return { ...item, grams, kcal: Math.round(item.kcal * f), proteinG: r(item.proteinG * f), carbsG: r(item.carbsG * f), fatG: r(item.fatG * f), fiberG: r(item.fiberG * f) };
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function mealTypeForNow(d = new Date()) {
  const h = d.getHours();
  return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snacks' : 'Dinner';
}

const MEAL_TIME: Record<MealType, [number, number]> = { Breakfast: [9, 0], Lunch: [13, 30], Snacks: [17, 0], Dinner: [20, 30] };

/** When to file a meal: now for today, or the usual time for that meal on an earlier day. */
export function loggedAt(date: string, mealType: MealType) {
  if (date === todayKey()) return new Date().toISOString();
  const [h, m] = MEAL_TIME[mealType];
  const d = new Date(`${date}T12:00:00`);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Nutrition for `grams` of a food given its per-100 g values (from INDB). */
export function fromPer100g(p: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number }, grams: number) {
  const f = grams / 100;
  const r = (n: number) => Math.round(n * f * 10) / 10;
  return { grams, kcal: Math.round(p.kcal * f), proteinG: r(p.proteinG), carbsG: r(p.carbsG), fatG: r(p.fatG), fiberG: r(p.fiberG) };
}

export function bmrKcal(p: Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex'>) {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
}

/** Calories that keep weight steady: Mifflin-St Jeor BMR x activity factor, moved by what your own
 *  weigh-ins showed if you accepted that at a weekly check-in. No goal adjustment. */
export function maintenanceKcal(p: Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex' | 'activity' | 'learnedKcal'>) {
  return bmrKcal(p) * ACTIVITY_FACTOR[p.activity] + (p.learnedKcal ?? 0);
}

/** No calorie deficit for someone already under a healthy weight, whatever target is saved. */
export const safeGoal = (p: Pick<Profile, 'weightKg' | 'heightCm' | 'goal'>): Profile['goal'] =>
  p.goal === 'lose' && p.weightKg / (p.heightCm / 100) ** 2 < 18.5 ? 'maintain' : p.goal;

/** Exercise calories to add to the day. The target already includes normal movement for your
 *  activity level, so only what the band counted beyond that is extra: adding all of it would
 *  count the same walking twice. */
export function extraBurn(p: Profile, activeKcal = 0) {
  // About a tenth of the activity factor is digestion, which bands don't count as active calories.
  const included = bmrKcal(p) * (ACTIVITY_FACTOR[p.activity] - 1.1);
  return Math.max(0, Math.round((activeKcal - included) / 10) * 10);
}
