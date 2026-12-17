import type { Activity, FoodItem, MealEntry, MealType, Profile, Stage, Work, WorkoutKind } from './types';

const ACTIVITY_FACTOR: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_DELTA = { lose: -500, maintain: 0, gain: 300 } as const;

export type Targets = { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };

const KCAL_PER_KG = 7700;
const has = (p: Pick<Profile, 'conditions'>, ...c: NonNullable<Profile['conditions']>) => c.some((x) => p.conditions?.includes(x));

/** Calories above or below maintenance for the goal. With a chosen pace it follows that pace, but
 *  never cuts more than a quarter of what the body uses. */
export function goalDelta(p: Profile) {
  const goal = safeGoal(p);
  if (goal === 'maintain') return 0;
  if (!p.pace) return GOAL_DELTA[goal];
  const day = (p.pace * KCAL_PER_KG) / 7;
  return goal === 'lose' ? -Math.min(day, maintenanceKcal(p) * 0.25) : Math.min(day, 500);
}

/** Protein per day. Extra fat needs little protein, so above a healthy weight only a quarter of the
 *  excess counts. More when losing (keeps muscle), gaining or training; less with kidney disease. */
export function proteinTarget(p: Profile) {
  if (!p.work) return Math.round(p.weightKg * 1.2);
  const healthy = 22.9 * (p.heightCm / 100) ** 2;
  const ref = p.weightKg > healthy ? healthy + (p.weightKg - healthy) * 0.25 : p.weightKg;
  const perKg = has(p, 'kidney') ? 0.8 : safeGoal(p) !== 'maintain' ? 1.6 : (p.workouts ?? 0) >= 3 ? 1.4 : 1.2;
  return Math.round(ref * perKg + (has(p, 'kidney') ? 0 : STAGE_EXTRA[p.stage ?? 'none'].proteinG));
}

/** Daily calories and macros: what the body uses, moved by the goal. Fat is 25% of energy (30% where
 *  steadier blood sugar matters), carbs the remainder, fibre 14 g per 1,000 kcal. */
export function computeTargets(p: Profile): Targets {
  const floor = p.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenanceKcal(p) + goalDelta(p)) / 10) * 10);
  const proteinG = proteinTarget(p);
  const fatG = Math.round((kcal * (has(p, 'diabetes', 'prediabetes', 'pcos') ? 0.3 : 0.25)) / 9);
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

export function bmrKcal(p: Body) {
  // Muscle burns far more than fat, so a known body fat percentage gives a better estimate
  // (Katch-McArdle). Otherwise Mifflin-St Jeor, the most accurate of the height-and-weight formulas.
  if (p.bodyFatPct && p.bodyFatPct >= 5 && p.bodyFatPct <= 60) return 370 + 21.6 * p.weightKg * (1 - p.bodyFatPct / 100);
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
}

/** A normal day without workouts, as a multiple of BMR. */
const WORK_FACTOR: Record<Work, number> = { desk: 1.4, feet: 1.6, physical: 1.8 };
/** kcal per kg per hour above resting (MET minus 1): yoga or an easy walk, a brisk walk or gym, a run or sport. */
const NET_MET: Record<WorkoutKind, number> = { light: 2, moderate: 4, hard: 7 };
/** Extra a day, from ICMR-NIN (2020): months 4-9 of pregnancy, then breastfeeding up to 6 and 12 months. */
export const STAGE_EXTRA: Record<Stage, { kcal: number; proteinG: number }> = {
  none: { kcal: 0, proteinG: 0 }, preg1: { kcal: 0, proteinG: 0 }, preg2: { kcal: 350, proteinG: 22 }, feed1: { kcal: 600, proteinG: 17 }, feed2: { kcal: 520, proteinG: 13 },
};

type Body = Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex' | 'bodyFatPct'>;
type Mover = Body & Pick<Profile, 'activity' | 'work' | 'workouts' | 'workoutMin' | 'workoutKind'>;

/** Average calories a day from planned workouts. */
export const workoutKcal = (p: Mover) =>
  p.work ? (NET_MET[p.workoutKind ?? 'moderate'] * p.weightKg * (p.workouts ?? 0) * (p.workoutMin ?? 45)) / 60 / 7 : 0;

/** Everything above resting in a usual day: work, chores, digestion and workouts. Older profiles only
 *  have the four-step activity level. */
function movementKcal(p: Mover) {
  return p.work ? bmrKcal(p) * (WORK_FACTOR[p.work] - 1) + workoutKcal(p) : bmrKcal(p) * (ACTIVITY_FACTOR[p.activity] - 1);
}

/** Calories that keep weight steady, moved by what your own weigh-ins showed if you accepted that at
 *  a weekly check-in. No goal adjustment. */
export function maintenanceKcal(p: Mover & Pick<Profile, 'learnedKcal' | 'stage'>) {
  return bmrKcal(p) + movementKcal(p) + STAGE_EXTRA[p.stage ?? 'none'].kcal + (p.learnedKcal ?? 0);
}

export const expecting = (p: Pick<Profile, 'stage'>) => !!p.stage && p.stage !== 'none';

/** No calorie deficit under a healthy weight, in pregnancy or while breastfeeding, whatever is saved. */
export const safeGoal = (p: Pick<Profile, 'weightKg' | 'heightCm' | 'goal' | 'stage'>): Profile['goal'] =>
  p.goal === 'lose' && (expecting(p) || p.weightKg / (p.heightCm / 100) ** 2 < 18.5) ? 'maintain' : p.goal;

/** kg a week the plan really leads to, after its limits. Negative when losing. */
export const plannedPace = (p: Profile) => ((computeTargets(p).kcal - maintenanceKcal(p)) * 7) / KCAL_PER_KG;

/** Exercise calories to add to the day. The target already includes normal movement for your
 *  activity level, so only what the band counted beyond that is extra: adding all of it would
 *  count the same walking twice. */
export function extraBurn(p: Profile, activeKcal = 0) {
  // About a tenth of the activity factor is digestion, which bands don't count as active calories.
  const included = movementKcal(p) - bmrKcal(p) * 0.1;
  return Math.max(0, Math.round((activeKcal - included) / 10) * 10);
}
