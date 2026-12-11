// Morning readiness: one score from last night's sleep, resting heart rate against your own normal,
// the week's sleep debt and how hard yesterday was. Everything is relative to the user's own history.
import type { GlyphName } from '@/components/Glyphs';
import { computeTargets, sumMeals, todayKey } from './nutrition';
import { analyze, hm, weekSummary } from './sleep';
import type { AppState } from './store';

export type Factor = { glyph: GlyphName; title: string; detail: string; tone: 'good' | 'ok' | 'bad'; weight: number; value: number };
export type Readiness = {
  score: number;
  verdict: 'push' | 'normal' | 'easy';
  title: string;
  advice: string;
  factors: Factor[];
  bedtime?: string;
};

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const dayKey = (offset: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() - offset); return todayKey(d); };

/** Readiness for `date` (default today), or null when there is too little to go on. */
export function readiness(s: AppState, date = new Date()): Readiness | null {
  const today = todayKey(date);
  const factors: Factor[] = [];
  const nights = Object.values(s.sleep).filter((n) => n.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  const night = s.sleep[today];

  // 1. Last night's sleep.
  if (night) {
    const a = analyze(night, nights);
    const v = clamp(a.score / 100);
    factors.push({ glyph: 'moon', title: `Slept ${hm(a.asleep)}`, detail: `Sleep score ${a.score}, ${a.label.toLowerCase()}.`, tone: a.score >= 75 ? 'good' : a.score >= 55 ? 'ok' : 'bad', weight: 40, value: v });
  }

  // 2. Resting heart rate against the last two weeks. A raised resting rate often means poor
  //    recovery, stress, a late heavy meal, alcohol or a coming cold.
  const rhrToday = s.health[today]?.restingHr ?? night?.minHr;
  const base = median(Array.from({ length: 14 }, (_, i) => s.health[dayKey(i + 1, date)]?.restingHr).filter((x): x is number => !!x));
  if (rhrToday && base) {
    const d = rhrToday - base;
    const v = clamp(1 - d / 8);
    factors.push({
      glyph: 'heart', title: `Resting heart rate ${rhrToday}`,
      detail: Math.abs(d) < 2 ? `Right at your usual ${base}.` : d > 0 ? `${d} above your usual ${base}: your body is still recovering.` : `${-d} below your usual ${base}: well recovered.`,
      tone: d <= 1 ? 'good' : d <= 4 ? 'ok' : 'bad', weight: 25, value: v,
    });
  }

  // 3. Sleep owed over the week.
  const week = nights.slice(-7);
  if (week.length >= 3) {
    const w = weekSummary(week);
    const v = clamp(1 - (w.debt - 60) / 540);
    factors.push({ glyph: 'hourglass', title: w.debt > 60 ? `${hm(w.debt)} of sleep owed` : 'No sleep owed', detail: w.debt > 60 ? 'Over the last week, against 8 hours a night.' : 'You have kept up with sleep this week.', tone: w.debt <= 120 ? 'good' : w.debt <= 300 ? 'ok' : 'bad', weight: 15, value: v });
  }

  // 4. Yesterday's activity against your normal.
  const ySteps = s.health[dayKey(1, date)]?.steps;
  const usualSteps = median(Array.from({ length: 14 }, (_, i) => s.health[dayKey(i + 2, date)]?.steps).filter((x): x is number => x != null && x > 0));
  if (ySteps != null && usualSteps) {
    const r = ySteps / usualSteps;
    const v = clamp(r <= 1.5 ? 1 : 1 - (r - 1.5) / 1.2);
    factors.push({ glyph: 'steps', title: `${ySteps.toLocaleString('en-IN')} steps yesterday`, detail: r > 1.5 ? `${r.toFixed(1)}× your usual: give your legs a lighter day.` : r < 0.5 ? 'A quiet day: you have energy to spend.' : 'About your usual.', tone: r > 1.8 ? 'bad' : r > 1.5 ? 'ok' : 'good', weight: 10, value: v });
  }

  // 5. Yesterday's food: far under target leaves you low on fuel, far over leaves you sluggish.
  const yMeals = s.meals.filter((m) => todayKey(new Date(m.at)) === dayKey(1, date));
  if (yMeals.length >= 2) {
    const t = computeTargets(s.profile).kcal;
    const r = sumMeals(yMeals).kcal / t;
    const v = clamp(r < 0.6 ? r / 0.6 : r > 1.3 ? 1 - (r - 1.3) / 0.5 : 1);
    factors.push({ glyph: 'diary', title: `Ate ${Math.round(r * 100)}% of your target`, detail: r < 0.6 ? 'Under-fuelled yesterday: eat a proper breakfast before training.' : r > 1.3 ? 'A heavy day: an easier session and more water today.' : 'Well fuelled.', tone: r >= 0.75 && r <= 1.2 ? 'good' : 'ok', weight: 10, value: v });
  }

  if (!factors.some((f) => f.glyph === 'moon' || f.glyph === 'heart')) return null;
  const wsum = factors.reduce((a, f) => a + f.weight, 0);
  let score = Math.round((factors.reduce((a, f) => a + f.weight * f.value, 0) / wsum) * 100);
  // A clearly raised resting heart rate caps the day, however well you slept.
  if (factors.some((f) => f.glyph === 'heart' && f.tone === 'bad')) score = Math.min(score, 60);

  const verdict = score >= 75 ? 'push' : score >= 55 ? 'normal' : 'easy';
  const wake = week.length ? weekSummary(week).wake : undefined;
  const bed = wake && wake !== '—' ? bedtimeFor(week) : undefined;
  return {
    score, verdict, factors,
    title: verdict === 'push' ? 'Push day' : verdict === 'normal' ? 'Normal day' : 'Go easy',
    advice: verdict === 'push'
      ? 'You have recovered well. A good day for your hardest workout, a long walk or a new personal best.'
      : verdict === 'normal'
        ? 'Train as usual at a moderate effort. Keep meals regular and drink water through the day.'
        : 'Your body is asking for rest. Choose a light walk, stretching or yoga, skip late caffeine and get to bed early.',
    bedtime: bed,
  };
}

/** The bedtime that gives 8 hours before your usual wake-up. */
function bedtimeFor(week: AppState['sleep'][string][]) {
  const wakes = week.map((n) => { const d = new Date(n.end); return d.getHours() * 60 + d.getMinutes(); });
  const wake = wakes.reduce((a, b) => a + b, 0) / wakes.length;
  const m = ((Math.round(wake - 8 * 60 - 15) % 1440) + 1440) % 1440;
  return new Date(2000, 0, 1, Math.floor(m / 60), m % 60).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export const VERDICT_COLOR = { push: '#55C98F', normal: '#D6F35B', easy: '#FF9257' } as const;
