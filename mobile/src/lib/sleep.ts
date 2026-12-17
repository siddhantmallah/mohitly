// Sleep: estimating a night from phone activity, and scoring and explaining each night.
// General guidance for healthy adults, not medical advice.
import { todayKey } from './nutrition';
import type { MealEntry, SleepNight, SleepStage } from './types';

export const SLEEP_GOAL_MIN = 8 * 60;
const MIN = 60000;
const mins = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / MIN;

// ---- estimating from the phone ----------------------------------------------------------------

/**
 * The longest stretch with no steps counted and no use of Mohitly, between 8 pm and noon. The phone
 * (or band) counts steps whenever you move with it, so a long still, unused stretch at night is
 * almost always sleep. It can't tell lying awake from sleeping, so it is labelled an estimate.
 */
export function estimateNight(date: string, movement: [string, string][], appUse: string[]): SleepNight | null {
  const noon = new Date(`${date}T12:00:00`).getTime();
  const from = noon - 16 * 3600000; // 8 pm the evening before
  const busy: [number, number][] = [
    ...movement.map(([a, b]) => [Date.parse(a), Date.parse(b)] as [number, number]),
    ...appUse.map((t) => { const x = Date.parse(t); return [x - 2 * MIN, x + 2 * MIN] as [number, number]; }),
  ].filter(([a, b]) => b > from && a < noon).sort((p, q) => p[0] - q[0]);
  // Need activity on both sides of the night to bound it.
  if (!busy.some(([, b]) => b < from + 6 * 3600000) || !busy.some(([a]) => a > from + 8 * 3600000)) return null;

  let best: [number, number] | null = null;
  let cursor = busy[0][1];
  for (const [a, b] of busy.slice(1)) {
    if (a > cursor && (!best || a - cursor > best[1] - best[0])) best = [cursor, a];
    cursor = Math.max(cursor, b);
  }
  if (!best || best[1] - best[0] < 3 * 3600000 || best[1] - best[0] > 14 * 3600000) return null;
  return { date, start: new Date(best[0]).toISOString(), end: new Date(best[1]).toISOString(), source: 'phone' };
}

// ---- analysis -----------------------------------------------------------------------------------

export type Analysis = ReturnType<typeof analyze>;

export function analyze(n: SleepNight, recent: SleepNight[]) {
  const inBed = mins(n.start, n.end);
  const stageMin: Record<SleepStage, number> = { awake: 0, light: 0, deep: 0, rem: 0, asleep: 0, out: 0 };
  let wakeUps = 0;
  for (const s of n.stages ?? []) {
    const m = mins(s.start, s.end);
    stageMin[s.stage] += m;
    if ((s.stage === 'awake' || s.stage === 'out') && m >= 2) wakeUps++;
  }
  const awake = stageMin.awake + stageMin.out;
  const asleep = n.stages?.length ? Math.max(0, inBed - awake) : inBed;
  const efficiency = n.stages?.length ? asleep / inBed : null;
  const detailed = stageMin.deep + stageMin.rem + stageMin.light > 0;
  const pct = (m: number) => (asleep ? m / asleep : 0);

  // Bed and wake times as minutes from midnight (bedtime can be negative: 11 pm = -60).
  const clockMin = (iso: string, bed: boolean) => {
    const d = new Date(iso);
    let m = d.getHours() * 60 + d.getMinutes();
    if (bed && m > 12 * 60) m -= 24 * 60;
    return m;
  };
  const sd = (xs: number[]) => {
    if (xs.length < 3) return null;
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  };
  const week = recent.slice(-7);
  const bedSd = sd(week.map((x) => clockMin(x.start, true)));
  const wakeSd = sd(week.map((x) => clockMin(x.end, false)));
  const consistency = bedSd == null || wakeSd == null ? null : (bedSd + wakeSd) / 2;

  // Score out of 100 from the parts we have, each weighted.
  const parts: [number, number][] = [];
  const hours = asleep / 60;
  // Hours matter most: full marks for 7 to 9, falling fast below 7 (5 hours scores nothing).
  parts.push([hours >= 7 && hours <= 9 ? 1 : hours < 7 ? Math.max(0, (hours - 5) / 2) ** 1.3 : Math.max(0, 1 - (hours - 9) / 3), 50]);
  if (efficiency != null) parts.push([clamp((efficiency - 0.7) / 0.2), 15]);
  if (detailed) parts.push([(clamp(pct(stageMin.deep) / 0.15) + clamp(pct(stageMin.rem) / 0.2)) / 2, 20]);
  if (n.stages?.length) parts.push([clamp(1 - (wakeUps - 1) / 6), 10]);
  if (consistency != null) parts.push([clamp(1 - (consistency - 30) / 60), 10]);
  const total = parts.reduce((a, [, w]) => a + w, 0);
  // Good stages can't make up for too little sleep: short nights have a ceiling.
  const cap = hours < 5 ? 45 : hours < 6 ? 62 : hours < 7 ? 78 : 100;
  const score = Math.min(cap, Math.round((parts.reduce((a, [v, w]) => a + v * w, 0) / total) * 100));

  return {
    inBed, asleep, efficiency, wakeUps, stageMin, detailed, score,
    label: score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 55 ? 'Fair' : 'Poor',
    deepPct: pct(stageMin.deep), remPct: pct(stageMin.rem), lightPct: pct(stageMin.light + stageMin.asleep),
    bedMin: clockMin(n.start, true), wakeMin: clockMin(n.end, false), consistency,
  };
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));

export const scoreColor = (s: number) => (s >= 85 ? '#5BE39A' : s >= 70 ? '#D6F35B' : s >= 55 ? '#F5C542' : '#FF8A65');
export const hm = (min: number) => { const m = Math.round(min); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
export const clockOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** The week: averages and how much sleep is owed against the 8-hour goal. */
export function weekSummary(nights: SleepNight[]) {
  const list = nights.slice(-7);
  const all = list.map((n, i) => analyze(n, list.slice(0, i + 1)));
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const fmtClock = (m: number) => {
    const x = ((Math.round(m) % 1440) + 1440) % 1440;
    return new Date(2000, 0, 1, Math.floor(x / 60), x % 60).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  };
  return {
    nights: list.length,
    avgAsleep: avg(all.map((a) => a.asleep)),
    avgScore: Math.round(avg(all.map((a) => a.score))),
    debt: Math.max(0, all.reduce((a, x) => a + (SLEEP_GOAL_MIN - x.asleep), 0)),
    bedtime: list.length ? fmtClock(avg(all.map((a) => a.bedMin))) : '—',
    wake: list.length ? fmtClock(avg(all.map((a) => a.wakeMin))) : '—',
    consistency: all.at(-1)?.consistency ?? null,
    avgMinHr: avg(list.map((n) => n.minHr).filter((x): x is number => !!x)),
  };
}

export type SleepTip = { tone: 'good' | 'tip' | 'warn'; title: string; body: string };

/** Plain-language findings for one night, using the week and what was eaten the day before. */
export function sleepTips(n: SleepNight, a: Analysis, recent: SleepNight[], meals: MealEntry[]): SleepTip[] {
  const out: SleepTip[] = [];
  const h = a.asleep / 60;
  if (h < 6) out.push({ tone: 'warn', title: 'Short night', body: `${hm(a.asleep)} is well under the 7 to 9 hours adults need. One short night is fine; several in a row affect mood, hunger and focus. Try to get to bed 30 minutes earlier tonight.` });
  else if (h < 7) out.push({ tone: 'tip', title: 'A little short', body: `${hm(a.asleep)} of sleep. Aim for at least 7 hours: going to bed 20 to 30 minutes earlier closes the gap.` });
  else if (h <= 9) out.push({ tone: 'good', title: 'Right amount', body: `${hm(a.asleep)} is in the healthy 7 to 9 hour range.` });
  else out.push({ tone: 'tip', title: 'Long night', body: 'More than 9 hours now and then is normal after short nights or illness. If it happens often and you still feel tired, mention it to a doctor.' });

  if (a.bedMin > 30) out.push({ tone: 'tip', title: 'Late bedtime', body: `You went to bed at ${clockOf(n.start)}. Late nights usually mean less deep sleep, which comes mostly in the first half of the night. A fixed lights-out before midnight helps.` });
  if (a.detailed && a.deepPct < 0.1) out.push({ tone: 'tip', title: 'Little deep sleep', body: `Deep sleep was ${Math.round(a.deepPct * 100)}% (13 to 23% is typical). Exercise earlier in the day, a cool dark room and no alcohol or heavy food late tend to increase it.` });
  if (a.detailed && a.remPct < 0.15) out.push({ tone: 'tip', title: 'Little REM sleep', body: `REM was ${Math.round(a.remPct * 100)}% (20 to 25% is typical). REM is mostly in the last hours of sleep, so cutting the morning short trims it most.` });
  if (a.wakeUps >= 4) out.push({ tone: 'tip', title: `Woke ${a.wakeUps} times`, body: 'Frequent waking can come from noise, light, a warm room, a full bladder or caffeine. Keep the phone away from the bed and the room around 18 to 22 °C.' });
  if (a.consistency != null && a.consistency > 60) out.push({ tone: 'warn', title: 'Irregular schedule', body: `Your bed and wake times varied by about ${Math.round(a.consistency)} minutes this week. A steady schedule, weekends included, is one of the best ways to sleep better.` });
  if (n.spo2 && n.spo2 < 93) out.push({ tone: 'warn', title: 'Low oxygen overnight', body: `Your band read an average of ${n.spo2}% blood oxygen while asleep. Wrist readings can be off, but if it is often below 92% or you snore loudly, talk to a doctor.` });
  const hrs = recent.slice(-7).map((x) => x.minHr).filter((x): x is number => !!x);
  if (n.minHr && hrs.length >= 3) {
    const base = hrs.reduce((p, q) => p + q, 0) / hrs.length;
    if (n.minHr > base + 6) out.push({ tone: 'tip', title: 'Heart rate higher than usual', body: `Your lowest heart rate was ${n.minHr} bpm against your usual ${Math.round(base)}. A late meal, alcohol, stress, a hard workout or getting ill can all do this.` });
  }

  // What happened the evening before.
  const bed = Date.parse(n.start);
  const evening = meals.filter((m) => { const t = Date.parse(m.at); return t < bed && t > bed - 10 * 3600000; });
  const lateCaffeine = evening.find((m) => Date.parse(m.at) > bed - 6 * 3600000 && m.items.some((i) => /\b(chai|tea|coffee)\b/i.test(i.name) && !/green|herbal|tulsi/i.test(i.name)));
  if (lateCaffeine) out.push({ tone: 'warn', title: 'Caffeine late in the day', body: `You had ${lateCaffeine.items.map((i) => i.name.toLowerCase()).join(', ')} at ${clockOf(lateCaffeine.at)}, less than 6 hours before bed. Caffeine can keep you up and cut deep sleep. Keep chai and coffee before 4 pm.` });
  const lastMeal = evening.filter((m) => m.items.some((i) => i.kcal > 150)).at(-1);
  if (lastMeal && bed - Date.parse(lastMeal.at) < 2 * 3600000) out.push({ tone: 'tip', title: 'Ate close to bedtime', body: `Your last meal was at ${clockOf(lastMeal.at)}, under 2 hours before bed. Finishing dinner 2 to 3 hours earlier helps digestion and sleep.` });

  if (n.source === 'phone') out.push({ tone: 'tip', title: 'This night is an estimate', body: 'No band recorded this night, so Mohitly estimated it from when your phone stopped counting steps and wasn’t used. Wear your band to bed for stages, heart rate and oxygen.' });
  return out;
}

export const STAGE_META: Record<'awake' | 'rem' | 'light' | 'deep', { label: string; color: string; typical: string }> = {
  awake: { label: 'Awake', color: '#FF8A65', typical: 'under 10%' },
  rem: { label: 'REM', color: '#B9A5F5', typical: '20–25%' },
  light: { label: 'Light', color: '#8FC1F0', typical: '50–60%' },
  deep: { label: 'Deep', color: '#3E6AE1', typical: '13–23%' },
};

/** Nights for the last `days` mornings, oldest first. */
export function lastNights(all: Record<string, SleepNight>, days = 7) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i));
    return { key: todayKey(d), date: d, night: all[todayKey(d)] };
  });
}
