import type { Activity, FoodItem, MealEntry, Profile } from './types';

const ACTIVITY_FACTOR: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_DELTA = { lose: -500, maintain: 0, gain: 300 } as const;

export type Targets = { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };

/** Mifflin-St Jeor BMR x activity factor, adjusted for the goal. Macros: protein 1.2 g/kg,
 *  fat 25% of energy, carbs the remainder; fibre 14 g per 1,000 kcal. */
export function computeTargets(p: Profile): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const floor = p.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((bmr * ACTIVITY_FACTOR[p.activity] + GOAL_DELTA[p.goal]) / 10) * 10);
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

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Nutrition for `grams` of a food given its per-100 g values (from INDB). */
export function fromPer100g(p: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number }, grams: number) {
  const f = grams / 100;
  const r = (n: number) => Math.round(n * f * 10) / 10;
  return { grams, kcal: Math.round(p.kcal * f), proteinG: r(p.proteinG), carbsG: r(p.carbsG), fatG: r(p.fatG), fiberG: r(p.fiberG) };
}

/** Calories that keep weight steady: Mifflin-St Jeor BMR x activity factor, no goal adjustment. */
export function maintenanceKcal(p: Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex' | 'activity'>) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  return bmr * ACTIVITY_FACTOR[p.activity];
}
