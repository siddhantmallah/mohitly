// Which reminders are due over the next few days. Pure logic: lib/notify.ts hands the result to the
// phone. The list is rebuilt whenever something is logged, so a meal already in the diary, a reached
// water goal or a done weigh-in is never nagged about. Texts stay neutral: they show on the lock screen.
import { fastDef, fastEnd } from './fasting';
import { todayKey } from './nutrition';
import type { AppState } from './store';
import type { MealType } from './types';

export type ReminderId = 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner' | 'water' | 'walk' | 'streak' | 'bed' | 'weigh' | 'vitals' | 'week' | 'fast' | 'backup' | 'comeback';
export type CustomReminder = { id: string; title: string; at: number; days: number[]; on: boolean };
export type ReminderPrefs = {
  /** The main switch. */
  on: boolean;
  off: ReminderId[];
  /** Minutes after midnight for the ones with a set time. */
  times: Partial<Record<ReminderId, number>>;
  /** Hours between water reminders. */
  waterEvery: number;
  /** Day for the weigh-in and weekly summary: 0 is Sunday. */
  weighDay: number;
  custom: CustomReminder[];
};

export const DEFAULT_TIMES: Partial<Record<ReminderId, number>> = {
  Breakfast: 9 * 60, Lunch: 13 * 60 + 30, Snacks: 17 * 60, Dinner: 20 * 60 + 30, walk: 18 * 60 + 30, streak: 21 * 60 + 30, weigh: 7 * 60 + 30, vitals: 8 * 60, week: 19 * 60,
};
export const DEFAULT_REMINDERS: ReminderPrefs = { on: false, off: ['Snacks', 'walk', 'vitals'], times: {}, waterEvery: 2, weighDay: 0, custom: [] };

export const REMINDERS: { id: ReminderId; group: 'Food' | 'Body' | 'Plan'; title: string; note: string; timed?: boolean }[] = [
  { id: 'Breakfast', group: 'Food', title: 'Breakfast', note: 'Skipped once it is logged', timed: true },
  { id: 'Lunch', group: 'Food', title: 'Lunch', note: 'Skipped once it is logged', timed: true },
  { id: 'Snacks', group: 'Food', title: 'Snacks', note: 'Skipped once they are logged', timed: true },
  { id: 'Dinner', group: 'Food', title: 'Dinner', note: 'Skipped once it is logged', timed: true },
  { id: 'water', group: 'Food', title: 'Water', note: 'Through your day, until you reach your goal' },
  { id: 'streak', group: 'Food', title: 'Nothing logged yet', note: 'An evening nudge that saves your streak', timed: true },
  { id: 'walk', group: 'Body', title: 'Evening walk', note: 'A short walk after food steadies blood sugar', timed: true },
  { id: 'bed', group: 'Body', title: 'Wind down', note: '30 minutes before your bed time' },
  { id: 'weigh', group: 'Body', title: 'Weekly weigh-in', note: 'Keeps your calorie plan accurate', timed: true },
  { id: 'vitals', group: 'Body', title: 'Health reading', note: 'For blood pressure or sugar you track', timed: true },
  { id: 'week', group: 'Plan', title: 'Weekly summary', note: 'When your week is ready to look at', timed: true },
  { id: 'fast', group: 'Plan', title: 'Fast complete', note: 'When a fast you started ends' },
  { id: 'backup', group: 'Plan', title: 'Backup', note: 'When your last copy is over a week old' },
  { id: 'comeback', group: 'Plan', title: 'Gentle restart', note: 'After 3 quiet days. Never more than twice' },
];

export type Channel = 'meals' | 'water' | 'health' | 'plan';
export type Planned = { key: string; at: Date; title: string; body: string; url: string; channel: Channel; action?: 'glass' };

const DAYS = 7;
/** iOS keeps at most 64 and Android 500; the nearest ones matter most. */
export const MAX_PLANNED = 60;

export const isOn = (p: ReminderPrefs, id: ReminderId) => p.on && !p.off.includes(id);
export const timeOf = (p: ReminderPrefs, id: ReminderId) => p.times[id] ?? DEFAULT_TIMES[id] ?? 9 * 60;

const MEAL_TEXT: Record<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner', [string, string]> = {
  Breakfast: ['Breakfast time', 'Snap your plate or pick a usual. It takes a few seconds.'],
  Lunch: ['Lunch time', 'Take a photo before the first bite.'],
  Snacks: ['Snack time', 'Chai, fruit or something fried? Add it while you remember.'],
  Dinner: ['Dinner time', 'Log it and your day is complete.'],
};

export function planReminders(s: AppState, now = new Date()): Planned[] {
  const p = s.reminders;
  if (!p.on) return [];
  const out: Planned[] = [];
  const today = todayKey(now);
  const at = (day: number, min: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, Math.floor(min / 60), min % 60);
  const add = (x: Planned) => { if (x.at.getTime() > now.getTime() + 30_000) out.push(x); };
  const meals = s.meals.filter((m) => m.date === today);
  const fasting = (d: Date) => !!s.fast && d < fastEnd(s.fast) && s.fast.mode !== 'navratri';

  const wake = s.profile.wakeMin ?? 7 * 60, rawBed = s.profile.bedMin ?? 23 * 60;
  const bed = rawBed <= wake ? rawBed + 1440 : rawBed; // a bed time after midnight

  for (let d = 0; d < DAYS; d++) {
    const key = todayKey(at(d, 720));
    for (const m of ['Breakfast', 'Lunch', 'Snacks', 'Dinner'] as const) {
      const t = at(d, timeOf(p, m));
      if (!isOn(p, m) || fasting(t) || (d === 0 && meals.some((x) => x.mealType === (m as MealType)))) continue;
      add({ key: `${m}-${key}`, at: t, title: MEAL_TEXT[m][0], body: MEAL_TEXT[m][1], url: `/add-food?mealType=${m}`, channel: 'meals' });
    }
    if (isOn(p, 'water') && !(d === 0 && (s.waterMl[today] ?? 0) >= s.profile.waterGoalMl)) {
      for (let t = wake + 60, i = 0; t <= bed - 60; t += p.waterEvery * 60, i++) {
        // Beyond tomorrow only a few are kept, so they don't push out everything else.
        if (d > 1 && i % 3) continue;
        if (s.fast?.mode === 'ramadan' && fasting(at(d, t))) continue;
        add({ key: `water-${key}-${t}`, at: at(d, t), title: 'Time for some water', body: 'One glass now keeps you on track.', url: '/', channel: 'water', action: 'glass' });
      }
    }
    if (isOn(p, 'streak') && !(d === 0 && meals.length)) add({ key: `streak-${key}`, at: at(d, timeOf(p, 'streak')), title: 'Nothing logged today', body: 'Add one meal to keep your streak going.', url: '/diary', channel: 'meals' });
    if (isOn(p, 'walk')) add({ key: `walk-${key}`, at: at(d, timeOf(p, 'walk')), title: 'Fancy a short walk?', body: 'Ten minutes is enough to count.', url: '/', channel: 'health' });
    if (isOn(p, 'bed')) add({ key: `bed-${key}`, at: at(d, bed - 30), title: 'Time to wind down', body: 'Dim the lights and put the phone away soon.', url: '/sleep', channel: 'health' });
    if (isOn(p, 'vitals') && !(d === 0 && s.vitals.some((v) => v.source === 'Manual' && todayKey(new Date(v.at)) === today))) {
      add({ key: `vitals-${key}`, at: at(d, timeOf(p, 'vitals')), title: 'Time for your reading', body: 'Add it to see the trend.', url: '/add-record', channel: 'health' });
    }
    const dow = at(d, 720).getDay();
    if (dow === p.weighDay) {
      const recent = s.vitals.some((v) => v.type === 'weight' && at(d, 720).getTime() - Date.parse(v.at) < 3 * 86400000);
      if (isOn(p, 'weigh') && !recent) add({ key: `weigh-${key}`, at: at(d, timeOf(p, 'weigh')), title: 'Weekly weigh-in', body: 'Before breakfast gives the most reliable number.', url: '/add-record?kind=weight', channel: 'plan' });
      if (isOn(p, 'week')) add({ key: `week-${key}`, at: at(d, timeOf(p, 'week')), title: 'Your week is ready', body: 'See how it went and what to try next.', url: '/reports', channel: 'plan' });
    }
  }

  if (s.fast && isOn(p, 'fast')) add({ key: 'fast', at: fastEnd(s.fast), title: 'Fast complete', body: `${fastDef(s.fast.mode).name}: well done. Break it gently with water first.`, url: '/fasting', channel: 'plan' });
  // Only someone who already keeps copies in a folder is reminded; a signed-in diary copies itself.
  if (isOn(p, 'backup') && s.backup.lastAt && !s.cloud.account) {
    const due = new Date(Math.max(Date.parse(s.backup.lastAt) + 8 * 86400000, at(1, 660).getTime()));
    due.setHours(11, 0, 0, 0);
    add({ key: 'backup', at: due, title: 'Back up your diary', body: 'Your last copy is over a week old.', url: '/backup', channel: 'plan' });
  }
  if (isOn(p, 'comeback')) {
    for (const d of [3, 6]) add({ key: `comeback-${d}`, at: at(d, 11 * 60 + 15), title: 'A fresh start?', body: 'One meal is enough to get going again.', url: '/', channel: 'plan' });
  }
  const sorted = out.sort((a, b) => a.at.getTime() - b.at.getTime());
  // Someone who stays away gets fewer and fewer: after two quiet days only the gentle restart and the
  // weekly ones remain.
  const quietFrom = at(2, 1439).getTime();
  return sorted.filter((x) => x.at.getTime() <= quietFrom || /^(weigh|week|comeback|backup|fast|vitals)/.test(x.key)).slice(0, MAX_PLANNED);
}

/** Reminders people write themselves (medicine, supplements...) repeat on their own in the phone's
 *  alarm list, so they keep coming even if Mohitly isn't opened for weeks. Weekday 1 is Sunday. */
export type Repeating = { key: string; title: string; hour: number; minute: number; weekday?: number };
export function repeatingReminders(p: ReminderPrefs): Repeating[] {
  if (!p.on) return [];
  return p.custom.filter((c) => c.on && c.days.length).flatMap((c) => {
    const base = { title: c.title, hour: Math.floor(c.at / 60), minute: c.at % 60 };
    return c.days.length === 7 ? [{ ...base, key: `custom-${c.id}` }] : c.days.map((d) => ({ ...base, key: `custom-${c.id}-${d}`, weekday: d + 1 }));
  });
}

export const clockLabel = (min: number) => new Date(2000, 0, 1, 0, min).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
