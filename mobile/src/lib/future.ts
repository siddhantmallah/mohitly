// Future you: where your weight is heading if you keep eating the way you actually have been,
// compared with your best week and with your plan. 7,700 kcal is about 1 kg of body weight.
import { computeTargets, maintenanceKcal, sumMeals, todayKey } from './nutrition';
import type { AppState } from './store';

export const KCAL_PER_KG = 7700;
export const WEEKS = 12;

export type Path = { label: string; kcal: number; points: number[] };
export type Future = {
  start: number;
  daysUsed: number;
  avgKcal: number;
  maintenance: number;
  current: Path;
  best: Path | null;
  plan: Path;
  /** Weekly change on the current pace, kg (negative = losing). */
  pace: number;
  /** Weeks until the target weight on the current pace, if heading that way. */
  weeksToTarget: number | null;
  underLogging: boolean;
  /** kg per week from the scale, when there are weigh-ins two weeks apart. */
  scalePace: number | null;
};

const dayKcal = (s: AppState, key: string) => {
  const ms = s.meals.filter((m) => m.date === key);
  return ms.length >= 2 ? sumMeals(ms).kcal : null; // one entry is usually a half-logged day
};

function simulate(s: AppState, kcal: number) {
  const pts = [s.profile.weightKg];
  let w = s.profile.weightKg;
  for (let d = 1; d <= WEEKS * 7; d++) {
    w += (kcal - maintenanceKcal({ ...s.profile, weightKg: w })) / KCAL_PER_KG;
    if (d % 7 === 0) pts.push(Math.round(w * 10) / 10);
  }
  return pts;
}

export function future(s: AppState): Future | null {
  const days: number[] = [];
  for (let i = 1; i <= 14; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = dayKcal(s, todayKey(d));
    if (k != null) days.push(k);
  }
  if (days.length < 4) return null;
  const avg = days.reduce((a, b) => a + b, 0) / days.length;
  const maintenance = maintenanceKcal(s.profile);
  const target = computeTargets(s.profile).kcal;

  // Best of the last four weeks: the one that moved you most toward your goal, without going under a safe floor.
  const floor = s.profile.sex === 'male' ? 1500 : 1200;
  const weeks: number[] = [];
  for (let w = 0; w < 4; w++) {
    const ks: number[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - (w * 7 + i));
      const k = dayKcal(s, todayKey(d));
      if (k != null) ks.push(k);
    }
    if (ks.length >= 3) weeks.push(ks.reduce((a, b) => a + b, 0) / ks.length);
  }
  const goal = s.profile.goal;
  const ok = weeks.filter((w) => w >= floor);
  const bestKcal = ok.length < 2 ? null : goal === 'lose' ? Math.min(...ok) : goal === 'gain' ? Math.max(...ok) : ok.reduce((a, b) => (Math.abs(b - maintenance) < Math.abs(a - maintenance) ? b : a));

  const current = { label: 'If you keep eating like the last 2 weeks', kcal: Math.round(avg), points: simulate(s, avg) };
  const pace = (current.points[1] - current.points[0]);
  const tw = s.profile.targetWeightKg;
  let weeksToTarget: number | null = null;
  if (tw && Math.abs(tw - s.profile.weightKg) > 0.3 && Math.sign(tw - s.profile.weightKg) === Math.sign(pace) && Math.abs(pace) > 0.02) {
    weeksToTarget = Math.ceil(Math.abs(tw - s.profile.weightKg) / Math.abs(pace));
  }

  const ws = s.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at));
  let scalePace: number | null = null;
  if (ws.length >= 2) {
    const a = ws[0], b = ws[ws.length - 1];
    const weeks = (Date.parse(b.at) - Date.parse(a.at)) / (7 * 86_400_000);
    if (weeks >= 2) scalePace = Math.round(((b.value - a.value) / weeks) * 100) / 100;
  }

  return {
    start: s.profile.weightKg, daysUsed: days.length, avgKcal: Math.round(avg), maintenance: Math.round(maintenance),
    current,
    best: bestKcal != null && Math.abs(bestKcal - avg) > 60 ? { label: 'If every week were your best week', kcal: Math.round(bestKcal), points: simulate(s, bestKcal) } : null,
    plan: { label: 'On your plan', kcal: target, points: simulate(s, target) },
    pace: Math.round(pace * 100) / 100,
    weeksToTarget,
    underLogging: avg < maintenance * 0.65,
    scalePace,
  };
}
