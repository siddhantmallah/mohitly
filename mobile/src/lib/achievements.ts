import type { GlyphName } from '@/components/Glyphs';
// Badges, points, levels and the rewards they unlock, all worked out from the saved diary.
import type { AppState } from './store';
import { analyze } from './sleep';
import { computeTargets, sumMeals, todayKey } from './nutrition';
import { goalsOn, progress } from './quests';
import type { MealEntry } from './types';

const dayBefore = (k: string) => { const d = new Date(`${k}T12:00:00`); d.setDate(d.getDate() - 1); return todayKey(d); };

/** Days in a row with at least one meal logged, counting back from today (or yesterday, if today is still empty). */
export function streak(meals: MealEntry[], today = todayKey()) {
  const days = new Set(meals.map((m) => m.date));
  let k = days.has(today) ? today : dayBefore(today);
  let n = 0;
  while (days.has(k)) { n++; k = dayBefore(k); }
  return n;
}

function bestStreak(meals: MealEntry[]) {
  const days = [...new Set(meals.map((m) => m.date))].sort();
  let best = 0, run = 0, prev = '';
  for (const d of days) {
    run = prev && dayBefore(d) === prev ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

const statsCache = new WeakMap<AppState, ReturnType<typeof work>>();

/** Worked out once per version of the diary, however many cards ask. */
export function stats(s: AppState) {
  let v = statsCache.get(s);
  if (!v) { v = work(s); statsCache.set(s, v); }
  return v;
}

function work(s: AppState) {
  const pr = progress(s);
  const t = computeTargets(s.profile);
  const byDay: Record<string, MealEntry[]> = {};
  for (const m of s.meals) (byDay[m.date] ??= []).push(m);
  const dayTotals = Object.entries(byDay).map(([date, ms]) => ({ date, ...sumMeals(ms) }));
  const health = Object.values(s.health);
  const weights = s.vitals.filter((v) => v.type === 'weight').sort((a, b) => a.at.localeCompare(b.at));
  const towardGoal = s.profile.goal === 'maintain' || weights.length < 2 ? 0
    : s.profile.goal === 'lose' ? weights[0].value - weights[weights.length - 1].value : weights[weights.length - 1].value - weights[0].value;
  return {
    meals: s.meals.length,
    snaps: s.meals.filter((m) => m.source === 'snap').length,
    daysLogged: dayTotals.length,
    streak: pr.streak,
    shields: pr.shields,
    questXp: pr.xp,
    perfectDays: pr.perfectDays,
    bestStreak: bestStreak(s.meals),
    onTarget: dayTotals.filter((d) => d.kcal >= t.kcal * 0.85 && d.kcal <= t.kcal * 1.1).length,
    proteinDays: dayTotals.filter((d) => d.proteinG >= goalsOn(s, d.date).proteinG).length,
    waterDays: Object.entries(s.waterMl).filter(([date, ml]) => ml >= goalsOn(s, date).waterGoalMl).length,
    stepDays8k: health.filter((h) => (h.steps ?? 0) >= 8000).length,
    stepDays10k: health.filter((h) => (h.steps ?? 0) >= 10000).length,
    sleepNights: Object.values(s.sleep).filter((n) => analyze(n, []).asleep >= 420).length,
    breakfasts: Object.values(byDay).filter((ms) => ms.some((m) => m.mealType === 'Breakfast')).length,
    foods: new Set(s.meals.flatMap((m) => m.items.map((i) => i.name.toLowerCase()))).size,
    weighIns: weights.length,
    labs: s.labs.length,
    band: Object.values(s.devices).some((d) => d?.connected) ? 1 : 0,
    backups: s.backup.lastAt ? 1 : 0,
    towardGoal: Math.max(0, Math.round(towardGoal * 10) / 10),
  };
}
export type Stats = ReturnType<typeof work>;

export type Tier = 'bronze' | 'silver' | 'gold' | 'lime';
type Def = { id: string; title: string; how: string; glyph: GlyphName; tier: Tier; points: number; goal: number; stat: keyof Stats; group: string };

const DEFS: Def[] = [
  { id: 'first_bite', title: 'First bite', how: 'Log your first meal', glyph: 'diary', tier: 'bronze', points: 20, goal: 1, stat: 'meals', group: 'Getting started' },
  { id: 'band_linked', title: 'Plugged in', how: 'Connect your band', glyph: 'devices', tier: 'bronze', points: 40, goal: 1, stat: 'band', group: 'Getting started' },
  { id: 'safe_keeper', title: 'Safe keeper', how: 'Make your first backup', glyph: 'shield', tier: 'bronze', points: 40, goal: 1, stat: 'backups', group: 'Getting started' },
  { id: 'health_file', title: 'Health file', how: 'Add a lab report', glyph: 'flask', tier: 'bronze', points: 30, goal: 1, stat: 'labs', group: 'Getting started' },

  { id: 'streak_3', title: 'On a roll', how: 'Log meals 3 days in a row', glyph: 'flame', tier: 'bronze', points: 30, goal: 3, stat: 'bestStreak', group: 'Streaks' },
  { id: 'streak_7', title: 'Week warrior', how: 'Log meals 7 days in a row', glyph: 'flame', tier: 'silver', points: 70, goal: 7, stat: 'bestStreak', group: 'Streaks' },
  { id: 'streak_30', title: 'Habit formed', how: 'Log meals 30 days in a row', glyph: 'flame', tier: 'gold', points: 250, goal: 30, stat: 'bestStreak', group: 'Streaks' },

  { id: 'snapper', title: 'Snapper', how: 'Snap 10 meals', glyph: 'lens', tier: 'silver', points: 50, goal: 10, stat: 'snaps', group: 'Food' },
  { id: 'snap_pro', title: 'Food photographer', how: 'Snap 50 meals', glyph: 'lens', tier: 'gold', points: 120, goal: 50, stat: 'snaps', group: 'Food' },
  { id: 'early_bird', title: 'Early bird', how: 'Log breakfast on 7 days', glyph: 'sunrise', tier: 'silver', points: 60, goal: 7, stat: 'breakfasts', group: 'Food' },
  { id: 'explorer', title: 'Explorer', how: 'Log 20 different foods', glyph: 'compass', tier: 'silver', points: 70, goal: 20, stat: 'foods', group: 'Food' },
  { id: 'on_target_5', title: 'Bullseye', how: 'Stay on your calorie target 5 days', glyph: 'target', tier: 'silver', points: 80, goal: 5, stat: 'onTarget', group: 'Food' },
  { id: 'on_target_20', title: 'Sharpshooter', how: 'Stay on your calorie target 20 days', glyph: 'target', tier: 'gold', points: 200, goal: 20, stat: 'onTarget', group: 'Food' },
  { id: 'protein_7', title: 'Protein power', how: 'Reach your protein goal on 7 days', glyph: 'dumbbell', tier: 'silver', points: 80, goal: 7, stat: 'proteinDays', group: 'Food' },
  { id: 'hydrated_5', title: 'Hydrated', how: 'Reach your water goal on 5 days', glyph: 'drop', tier: 'bronze', points: 50, goal: 5, stat: 'waterDays', group: 'Food' },

  { id: 'steps_8k', title: 'Stepping up', how: 'Walk 8,000 steps in a day', glyph: 'steps', tier: 'bronze', points: 30, goal: 1, stat: 'stepDays8k', group: 'Body' },
  { id: 'steps_10k_7', title: 'Ten-thousander', how: 'Walk 10,000 steps on 7 days', glyph: 'run', tier: 'gold', points: 150, goal: 7, stat: 'stepDays10k', group: 'Body' },
  { id: 'sleep_5', title: 'Well rested', how: 'Sleep 7+ hours on 5 nights', glyph: 'moon', tier: 'silver', points: 60, goal: 5, stat: 'sleepNights', group: 'Body' },
  { id: 'weigh_in', title: 'Check-in', how: 'Log your weight 4 times', glyph: 'scale', tier: 'bronze', points: 40, goal: 4, stat: 'weighIns', group: 'Body' },
  { id: 'goal_2kg', title: 'Moving the needle', how: 'Move 2 kg towards your target weight', glyph: 'trophy', tier: 'gold', points: 200, goal: 2, stat: 'towardGoal', group: 'Body' },
];

export type Badge = Def & { value: number; earned: boolean; progress: number };

export function badges(st: Stats): Badge[] {
  return DEFS.map((d) => {
    const value = st[d.stat];
    return { ...d, value, earned: value >= d.goal, progress: Math.min(1, value / d.goal) };
  });
}

/** Points: earned badges plus a little for every healthy day. */
export function points(st: Stats, list = badges(st)) {
  return list.filter((b) => b.earned).reduce((a, b) => a + b.points, 0)
    + st.meals * 2 + st.onTarget * 10 + st.questXp;
}

const LEVELS = [
  { min: 0, name: 'Sprout' }, { min: 150, name: 'Seedling' }, { min: 400, name: 'Sapling' }, { min: 800, name: 'Explorer' },
  { min: 1400, name: 'Achiever' }, { min: 2200, name: 'Pro' }, { min: 3200, name: 'Champion' }, { min: 4500, name: 'Legend' },
  { min: 6500, name: 'Hero' }, { min: 9000, name: 'Master' }, { min: 12000, name: 'Grandmaster' }, { min: 16000, name: 'Mythic' },
];

export function level(pts: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && pts >= LEVELS[i + 1].min) i++;
  const next = LEVELS[i + 1];
  return {
    n: i + 1, name: LEVELS[i].name, min: LEVELS[i].min,
    next: next?.min ?? null, nextName: next?.name ?? null,
    progress: next ? (pts - LEVELS[i].min) / (next.min - LEVELS[i].min) : 1,
  };
}

/** Colours for the main card on Today, unlocked by level. */
export const REWARDS = [
  { id: 'lime', name: 'Lime', color: '#D6F35B', level: 1 },
  { id: 'sky', name: 'Sky', color: '#8FC1F0', level: 2 },
  { id: 'coral', name: 'Coral', color: '#FF8A65', level: 3 },
  { id: 'violet', name: 'Violet', color: '#B9A5F5', level: 4 },
  { id: 'gold', name: 'Gold', color: '#F5C542', level: 5 },
  { id: 'mint', name: 'Mint', color: '#5BE3B0', level: 6 },
] as const;

export const accentColor = (id: string) => REWARDS.find((r) => r.id === id)?.color ?? REWARDS[0].color;
