// Weekly calorie bank: save a little on ordinary days so a wedding, festival or party fits the week.
// The saving is real, not just planned: days already logged count what you actually left unspent.
import { computeTargets, sumMeals, todayKey } from './nutrition';
import { locked } from './pro';
import type { AppState, BankEvent } from './store';

export const BANK_WINDOW = 6; // days before an event that share its extra calories
const MAX_CUT = 0.2; // never ask for more than 20% off a day's target

const at = (key: string) => new Date(`${key}T12:00:00`);
const shift = (key: string, n: number) => { const d = at(key); d.setDate(d.getDate() + n); return todayKey(d); };
const between = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 86_400_000);

export type EventPlan = {
  event: BankEvent;
  daysAway: number;
  banked: number;
  stillNeeded: number;
  perDay: number;
  /** Calories that won't fit in the window even with the full daily cut. */
  shortBy: number;
};

export type BankDay = { base: number; target: number; cut: number; treat: number; plans: EventPlan[]; today?: BankEvent };

export function planEvent(s: AppState, e: BankEvent, today = todayKey()): EventPlan {
  const base = computeTargets(s.profile).kcal;
  const start = shift(e.date, -BANK_WINDOW);
  // Only finished days count as saved. For a future day the plan is the one made today,
  // so every day before the event shows the same, steady cut.
  const from = today < todayKey() ? today : todayKey();
  let banked = 0;
  for (let k = start; k < from && k < e.date; k = shift(k, 1)) {
    const meals = s.meals.filter((m) => todayKey(new Date(m.at)) === k);
    if (meals.length >= 2) banked += Math.max(0, Math.min(base * MAX_CUT * 1.5, base - sumMeals(meals).kcal));
  }
  banked = Math.min(e.extraKcal, Math.round(banked));
  const stillNeeded = e.extraKcal - banked;
  const daysLeft = Math.max(0, Math.min(BANK_WINDOW, between(from, e.date)));
  const cap = base * MAX_CUT;
  const perDay = daysLeft ? Math.min(cap, stillNeeded / daysLeft) : 0;
  return { event: e, daysAway: between(today, e.date), banked, stillNeeded, perDay: Math.round(perDay), shortBy: Math.max(0, Math.round(stillNeeded - perDay * daysLeft)) };
}

/** Today's calorie target with the bank applied. */
export function bankDay(s: AppState, date = todayKey()): BankDay {
  const base = computeTargets(s.profile).kcal;
  if (!s.bank.on || locked(s)) return { base, target: base, cut: 0, treat: 0, plans: [] };
  const upcoming = s.bank.events.filter((e) => e.date > date && between(date, e.date) <= BANK_WINDOW);
  const plans = upcoming.map((e) => planEvent(s, e, date));
  const cut = Math.min(Math.round(base * MAX_CUT), plans.reduce((a, p) => a + p.perDay, 0));
  const today = s.bank.events.find((e) => e.date === date);
  const treat = today?.extraKcal ?? 0;
  return { base, target: base - cut + treat, cut, treat, plans, today };
}

export const EVENT_KINDS: { value: BankEvent['kind']; label: string; kcal: number }[] = [
  { value: 'wedding', label: 'Wedding', kcal: 1200 },
  { value: 'festival', label: 'Festival', kcal: 800 },
  { value: 'party', label: 'Party', kcal: 700 },
  { value: 'trip', label: 'Trip', kcal: 600 },
  { value: 'other', label: 'Other', kcal: 500 },
];
