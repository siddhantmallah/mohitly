// Weekly, monthly and yearly summaries of the diary and band data.
import type { AppState } from './store';
import { computeTargets, sumMeals, todayKey } from './nutrition';
import { analyze } from './sleep';
import type { MealEntry, MealType } from './types';

export type Period = 'week' | 'month' | 'year';

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const short = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** The period `offset` steps back from now: weeks start on Monday. */
export function periodRange(period: Period, offset: number) {
  const now = new Date();
  let start: Date, end: Date, label: string;
  if (period === 'week') {
    const monday = addDays(now, -((now.getDay() + 6) % 7) - offset * 7);
    start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate());
    end = addDays(start, 7);
    label = `${short(start)} – ${short(addDays(end, -1))}`;
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    label = start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  } else {
    start = new Date(now.getFullYear() - offset, 0, 1);
    end = new Date(start.getFullYear() + 1, 0, 1);
    label = String(start.getFullYear());
  }
  const days: string[] = [];
  for (let d = new Date(start); d < end; d = addDays(d, 1)) days.push(todayKey(d));
  return { start, end, label, days, current: offset === 0 };
}

export type DayLog = { key: string; date: Date; kcal: number; proteinG: number; meals: MealEntry[]; steps?: number; waterMl: number; sleepMin?: number; future: boolean };
export type Bucket = { key: string; label: string; value: number; highlight?: boolean; future?: boolean };

export function summarize(s: AppState, period: Period, offset: number) {
  const r = periodRange(period, offset);
  const t = computeTargets(s.profile);
  const today = todayKey();
  const inRange = new Set(r.days);
  const meals = s.meals.filter((m) => inRange.has(m.date));

  const logs: DayLog[] = r.days.map((key) => {
    const ms = meals.filter((m) => m.date === key).sort((a, b) => a.at.localeCompare(b.at));
    const tot = sumMeals(ms);
    const h = s.health[key];
    return { key, date: new Date(`${key}T12:00:00`), kcal: tot.kcal, proteinG: tot.proteinG, meals: ms, steps: h?.steps, waterMl: s.waterMl[key] ?? 0, sleepMin: s.sleep[key] ? analyze(s.sleep[key], []).asleep : h?.sleepMinutes, future: key > today };
  });
  const elapsed = logs.filter((l) => !l.future);
  const logged = elapsed.filter((l) => l.meals.length);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const totals = sumMeals(meals);
  const n = logged.length || 1;

  let buckets: Bucket[];
  if (period === 'year') {
    buckets = Array.from({ length: 12 }, (_, i) => {
      const ls = logged.filter((l) => l.date.getMonth() === i);
      const m = new Date(r.start.getFullYear(), i, 1);
      return { key: String(i), label: m.toLocaleDateString('en-IN', { month: 'narrow' }), value: avg(ls.map((l) => l.kcal)), highlight: r.current && i === new Date().getMonth(), future: m > new Date() };
    });
  } else {
    buckets = logs.map((l, i) => ({
      key: l.key,
      label: period === 'week' ? l.date.toLocaleDateString('en-IN', { weekday: 'narrow' }) : (i === 0 || (i + 1) % 7 === 1 || i === logs.length - 1 ? String(l.date.getDate()) : ''),
      value: l.kcal, highlight: l.key === today, future: l.future,
    }));
  }

  const counts = new Map<string, { name: string; n: number; kcal: number }>();
  for (const m of meals) for (const it of m.items) {
    const k = it.name.toLowerCase();
    const c = counts.get(k) ?? { name: it.name, n: 0, kcal: 0 };
    c.n++; c.kcal += it.kcal; counts.set(k, c);
  }
  const split: Record<MealType, number> = { Breakfast: 0, Lunch: 0, Snacks: 0, Dinner: 0 };
  for (const m of meals) split[m.mealType] += sumMeals([m]).kcal;

  const weights = s.vitals.filter((v) => v.type === 'weight' && inRange.has(todayKey(new Date(v.at)))).sort((a, b) => a.at.localeCompare(b.at));
  const stepDays = elapsed.filter((l) => l.steps != null);
  const sleepDays = elapsed.filter((l) => l.sleepMin);
  const waterDays = elapsed.filter((l) => l.waterMl > 0);
  const top = logged.reduce<DayLog | null>((a, b) => (!a || b.kcal > a.kcal ? b : a), null);

  // Year logs are months; week and month logs are days, newest first.
  const months = period === 'year' ? buckets.map((b, i) => {
    const ls = logged.filter((l) => l.date.getMonth() === i);
    return { key: b.key, label: new Date(r.start.getFullYear(), i, 1).toLocaleDateString('en-IN', { month: 'long' }), days: ls.length, kcal: avg(ls.map((l) => l.kcal)), meals: ls.reduce((a, l) => a + l.meals.length, 0) };
  }).filter((m) => m.days).reverse() : [];

  return {
    ...r, target: t, buckets, logs: [...elapsed].reverse(), months,
    daysLogged: logged.length, daysElapsed: elapsed.length,
    avgKcal: totals.kcal / n, avgProtein: totals.proteinG / n, avgCarbs: totals.carbsG / n, avgFat: totals.fatG / n, avgFiber: totals.fiberG / n,
    onTarget: logged.filter((l) => l.kcal >= t.kcal * 0.85 && l.kcal <= t.kcal * 1.1).length,
    entries: meals.length, snaps: meals.filter((m) => m.source === 'snap').length,
    topFoods: [...counts.values()].sort((a, b) => b.n - a.n || b.kcal - a.kcal).slice(0, 5),
    split,
    steps: { avg: avg(stepDays.map((l) => l.steps!)), total: stepDays.reduce((a, l) => a + l.steps!, 0), best: Math.max(0, ...stepDays.map((l) => l.steps!)) },
    sleepAvg: avg(sleepDays.map((l) => l.sleepMin!)),
    waterAvg: avg(waterDays.map((l) => l.waterMl)),
    weight: weights.length ? { first: weights[0].value, last: weights[weights.length - 1].value, change: weights[weights.length - 1].value - weights[0].value } : null,
    topDay: top,
  };
}
export type Summary = ReturnType<typeof summarize>;
