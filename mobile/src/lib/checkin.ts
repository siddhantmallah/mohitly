// Weekly check-in: compares what was eaten with what the scale did, works out how many calories
// this body really uses in a day, and offers to move the plan to match. Formulas are often 200 kcal
// or more out for one person; two or three weeks of their own data is better.
import { bmrKcal, expecting, maintenanceKcal, sumMeals, todayKey } from './nutrition';
import type { AppState } from './store';

const KCAL_PER_KG = 7700;
const WINDOW = 28;
export const NEED = { weighIns: 3, spanDays: 14, loggedDays: 10 };
const DAY = 86_400_000;

export type Checkin = {
  weighIns: number; spanDays: number; loggedDays: number;
  lastWeighIn?: string;
  ready: boolean;
  /** Filled once ready. */
  result?: {
    avgKcal: number; kgPerWeek: number; trendFrom: number; trendTo: number;
    planMaintenance: number; realMaintenance: number;
    /** New `learnedKcal` for the profile, or null when the plan already fits. */
    learned: number | null;
    /** Too little logged for the weight change to make sense: meals are probably missing. */
    missingMeals: boolean;
  };
};

export function checkin(s: AppState, now = new Date()): Checkin {
  const from = now.getTime() - WINDOW * DAY;
  const allWeights = s.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at));
  const ws = allWeights.filter((v) => Date.parse(v.at) >= from);
  const first = ws[0], last = ws.at(-1);
  const spanDays = first && last ? Math.round((Date.parse(last.at) - Date.parse(first.at)) / DAY) : 0;

  // Whole days between the first and last weigh-in with at least two entries; today isn't over yet.
  const days = new Map<string, typeof s.meals>();
  if (first && last) {
    const a = todayKey(new Date(first.at)), b = todayKey(new Date(last.at)), today = todayKey(now);
    for (const m of s.meals) if (m.date >= a && m.date <= b && m.date !== today) days.set(m.date, [...(days.get(m.date) ?? []), m]);
  }
  const kcals = [...days.values()].filter((ms) => ms.reduce((n, m) => n + m.items.length, 0) >= 2 && new Set(ms.map((m) => m.mealType)).size >= 2).map((ms) => sumMeals(ms).kcal);
  const base = { weighIns: ws.length, spanDays, loggedDays: kcals.length, lastWeighIn: allWeights.at(-1)?.at };
  // Weight changes for other reasons in pregnancy and after birth.
  const ready = s.profile.isSet && !expecting(s.profile) && ws.length >= NEED.weighIns && spanDays >= NEED.spanDays && kcals.length >= NEED.loggedDays;
  if (!ready) return { ...base, ready };

  // Straight-line fit through the weigh-ins, so one salty dinner doesn't decide the answer.
  const t0 = Date.parse(first.at);
  const xs = ws.map((v) => (Date.parse(v.at) - t0) / DAY), ys = ws.map((v) => v.value);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const avgKcal = kcals.reduce((a, b) => a + b, 0) / kcals.length;

  const formula = maintenanceKcal({ ...s.profile, learnedKcal: 0 });
  const plan = maintenanceKcal(s.profile);
  const raw = avgKcal - slope * KCAL_PER_KG;
  const missingMeals = raw < bmrKcal(s.profile) * 1.1; // nobody up and about burns this little
  // Never move further than a quarter from the formula on a few weeks of data.
  const real = Math.round(Math.max(formula * 0.75, Math.min(formula * 1.25, raw)) / 10) * 10;
  return {
    ...base, ready,
    result: {
      avgKcal: Math.round(avgKcal), kgPerWeek: Math.round(slope * 7 * 100) / 100,
      trendFrom: Math.round((my - slope * mx) * 10) / 10, trendTo: Math.round((my + slope * (xs.at(-1)! - mx)) * 10) / 10,
      planMaintenance: Math.round(plan / 10) * 10, realMaintenance: real,
      learned: missingMeals || Math.abs(real - plan) < 100 ? null : Math.round(real - formula),
      missingMeals,
    },
  };
}
