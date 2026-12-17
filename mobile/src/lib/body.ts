import type { Goal, Profile } from './types';

/** BMI bands for Asian adults (WHO expert consultation, 2004), which India's guidelines follow:
 *  health risk rises at a lower BMI than the international 25/30 cut-offs. */
export const BMI_BANDS = [
  { max: 18.5, label: 'Underweight', color: '#5AA9E6' },
  { max: 23, label: 'Healthy', color: '#3BB273' },
  { max: 25, label: 'Overweight', color: '#F4B400' },
  { max: Infinity, label: 'Obese', color: '#FF5B1F' },
] as const;

export const BMI_HEALTHY = { min: 18.5, max: 22.9 };

export function bmi(weightKg: number, heightCm: number) {
  const m = heightCm / 100;
  return m > 0 ? weightKg / (m * m) : 0;
}

export function bmiBand(value: number) {
  return BMI_BANDS.find((b) => value < b.max) ?? BMI_BANDS[BMI_BANDS.length - 1];
}

/** Weight range (kg) that keeps BMI in the healthy band for this height. */
export function healthyRange(heightCm: number) {
  const m2 = (heightCm / 100) ** 2;
  return { min: Math.ceil(BMI_HEALTHY.min * m2 * 2) / 2, max: Math.floor(BMI_HEALTHY.max * m2 * 2) / 2 };
}

/** Safe pace: about 0.5 kg a week to lose (a 500 kcal daily deficit), 0.25 kg a week to gain. */
export const PACE_KG_PER_WEEK = { lose: 0.5, gain: 0.25 } as const;

/** A sensible target weight: the nearest edge of the healthy range, but never more than 10 % of
 *  body weight in one go (a realistic first milestone). Returns null when already in range. */
export function suggestedTarget(p: Pick<Profile, 'heightCm' | 'weightKg'>) {
  const r = healthyRange(p.heightCm);
  const round = (n: number) => Math.round(n * 2) / 2;
  if (p.weightKg > r.max) return round(Math.max(r.max, p.weightKg * 0.9));
  if (p.weightKg < r.min) return round(Math.min(r.min, p.weightKg * 1.1));
  return null;
}

export function goalFor(weightKg: number, targetKg: number | undefined): Goal {
  if (!targetKg || Math.abs(targetKg - weightKg) < 0.5) return 'maintain';
  return targetKg < weightKg ? 'lose' : 'gain';
}

/** Weeks to reach the target at `pace` kg a week (or the usual safe pace), or null when there is
 *  nothing to change or the plan doesn't lead there. */
export function weeksToTarget(weightKg: number, targetKg: number | undefined, pace?: number) {
  if (!targetKg) return null;
  const diff = targetKg - weightKg;
  if (Math.abs(diff) < 0.5) return null;
  const p = pace ?? (diff < 0 ? -PACE_KG_PER_WEEK.lose : PACE_KG_PER_WEEK.gain);
  return Math.sign(p) === Math.sign(diff) && Math.abs(p) >= 0.05 ? Math.ceil(Math.abs(diff) / Math.abs(p)) : null;
}

/** The Indian Diabetes Risk Score (Mohan et al., 2005): age, waist, exercise and family, out of 100.
 *  Null until all four are known. `change` is the part that can be changed. */
export function idrs(p: Profile): { score: number; change: number } | null {
  if (!p.waistCm || !p.work || p.workouts == null || p.familyDiabetes == null) return null;
  const age = p.age >= 50 ? 30 : p.age >= 35 ? 20 : 0;
  const [low, high] = p.sex === 'male' ? [90, 100] : [80, 90];
  const waist = p.waistCm >= high ? 20 : p.waistCm >= low ? 10 : 0;
  const move = 30 - (p.workouts >= 3 ? 15 : 0) - (p.work === 'physical' ? 15 : 0);
  // The score gives 0 for both, 20 for one of the two and 30 for neither.
  const exercise = move === 15 ? 20 : move;
  return { score: age + waist + exercise + p.familyDiabetes * 10, change: waist + exercise };
}

export function targetDate(weeks: number) {
  const d = new Date();
  d.setDate(d.getDate() + weeks * 7);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
