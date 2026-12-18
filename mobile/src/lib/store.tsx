import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';
import { StorageProblem } from '@/components/StorageProblem';
import { goalFor } from './body';
import { diaryOf, mergeDiaries, type Diary } from './merge';
import { DEFAULT_REMINDERS, type ReminderPrefs } from './reminders';
import { loadState, saveState, setAside } from './storage';
import { computeTargets, todayKey } from './nutrition';
import type { DeviceId, DeviceState, HealthSnapshot, LabReport, MealEntry, Profile, SleepNight, VitalEntry } from './types';

type State = {
  profile: Profile;
  meals: MealEntry[];
  waterMl: Record<string, number>; // by date
  vitals: VitalEntry[];
  labs: LabReport[];
  devices: Partial<Record<DeviceId, DeviceState>>;
  health: Record<string, HealthSnapshot>; // by date
  /** True once the first-launch welcome has been seen. */
  onboarded: boolean;
  /** Where and when data was last copied out of the app. */
  backup: { dirUri?: string; lastAt?: string; auto: boolean };
  /** Badges the user has already been shown, so each one is celebrated once. */
  badgesSeen: string[];
  /** The water and protein goals over time, so a past day is judged by the goal it had. Empty until a goal first changes. */
  goalLog: { from: string; waterGoalMl: number; proteinG: number }[];
  /** Colour picked from the rewards unlocked by levelling up. */
  accent: string;
  /** Nights of sleep by the date of the morning they ended. */
  sleep: Record<string, SleepNight>;
  /** When Mohitly was opened or left (last 2 weeks): helps estimate sleep from phone use. */
  appUse: string[];
  /** Light, dark, or follow the phone. */
  theme: 'auto' | 'light' | 'dark';
  /** Weekly calorie bank: one budget for the week, with big days planned ahead. */
  bank: { on: boolean; events: BankEvent[] };
  /** The fast the user is keeping, if any. */
  fast: FastState | null;
  /** Teaspoons of sugar in one cup of chai or coffee, for the sugar meter. */
  chaiSugarTsp: number;
  /** When the weekly check-in was last answered, so it doesn't ask again for a week. */
  checkinAt?: string;
  /** Whether the nav bar is pinned open instead of tucking away on scroll. */
  navPinned: boolean;
  /** What to remind about and when. */
  reminders: ReminderPrefs;
  /** The first-time tour of the app has been seen. */
  tourDone: boolean;
  /** Ids of deleted entries, so a copy from another phone doesn't bring them back. */
  gone: string[];
  /** Mohitly Pro, as last confirmed by the store. */
  pro: { active: boolean; sku?: string; checkedAt?: string };
  /** The signed-in Google account and its copy of the diary. */
  cloud: { account?: Account; rev?: string; lastAt?: string };
};

export type Account = { id: string; email: string; name: string; photo?: string };

export type BankEvent = { id: string; date: string; name: string; kind: 'wedding' | 'festival' | 'party' | 'trip' | 'other'; extraKcal: number };
export type FastMode = 'if16' | 'if14' | 'if18' | 'navratri' | 'ekadashi' | 'ramadan';
export type FastState = { mode: FastMode; since: string; until?: string };

export type AppState = State;

const initial: State = {
  profile: { name: '', sex: 'female', age: 30, heightCm: 165, weightKg: 65, activity: 'moderate', goal: 'maintain', waterGoalMl: 2500, isSet: false },
  meals: [],
  waterMl: {},
  vitals: [],
  labs: [],
  devices: {},
  health: {},
  onboarded: false,
  backup: { auto: true },
  badgesSeen: [],
  goalLog: [],
  accent: 'lime',
  sleep: {},
  appUse: [],
  theme: 'auto',
  bank: { on: false, events: [] },
  fast: null,
  chaiSugarTsp: 2,
  navPinned: false,
  reminders: DEFAULT_REMINDERS,
  tourDone: false,
  gone: [],
  pro: { active: false },
  cloud: {},
};

type Action =
  | { type: 'hydrate'; state: State }
  | { type: 'profile'; profile: Profile }
  | { type: 'addMeal'; meal: MealEntry }
  | { type: 'updateMeal'; meal: MealEntry }
  | { type: 'removeMeal'; id: string }
  | { type: 'water'; date: string; deltaMl: number }
  | { type: 'addVital'; vital: VitalEntry }
  | { type: 'removeVital'; id: string }
  | { type: 'addLab'; lab: LabReport }
  | { type: 'removeLab'; id: string }
  | { type: 'device'; id: DeviceId; patch: DeviceState }
  | { type: 'health'; date: string; snapshot: HealthSnapshot }
  | { type: 'onboarded' }
  | { type: 'backup'; patch: Partial<State['backup']> }
  | { type: 'badgesSeen'; ids: string[] }
  | { type: 'accent'; id: string }
  | { type: 'restore'; state: State }
  | { type: 'erase' }
  | { type: 'sleepSync'; nights: SleepNight[] }
  | { type: 'sleepSet'; night: SleepNight }
  | { type: 'sleepRemove'; date: string }
  | { type: 'appUse'; at: string }
  | { type: 'theme'; theme: State['theme'] }
  | { type: 'bank'; on: boolean }
  | { type: 'bankEvent'; event: BankEvent }
  | { type: 'bankEventRemove'; id: string }
  | { type: 'fast'; fast: FastState | null }
  | { type: 'chaiSugar'; tsp: number }
  | { type: 'checkin'; at: string; learnedKcal?: number }
  | { type: 'navPinned'; on: boolean }
  | { type: 'reminders'; patch: Partial<ReminderPrefs> }
  | { type: 'tourDone'; done: boolean }
  | { type: 'pro'; pro: State['pro'] }
  | { type: 'cloud'; patch: Partial<State['cloud']> }
  | { type: 'merge'; diary: Partial<Diary> }
  | { type: 'signedOut' }
  | { type: 'mealPhoto'; id: string; uri: string }
  | { type: 'bandChanged'; id: DeviceId; ignored: string[]; preferred?: string }
  | { type: 'bandDisconnected'; id: DeviceId; forget: boolean };

/** Days older than this keep their totals but not the minute-by-minute heart rate, to keep the diary small. */
const HR_DETAIL_DAYS = 14;

/** A new reading of a day on top of the old one. Band apps sometimes answer with nothing while they
 *  sync, so a missing or zero value never wipes out one that was already read. */
function mergeDay(old: HealthSnapshot | undefined, next: HealthSnapshot): HealthSnapshot {
  if (!old) return next;
  const kept = Object.fromEntries(Object.entries(next).filter(([, v]) => v != null && v !== 0 && !(Array.isArray(v) && v.length === 0)));
  return { ...old, ...kept, sources: next.sources.length ? next.sources : old.sources };
}

/** Keeps the profile's weight at the newest weigh-in, so the plan follows the scale. */
function followScale(s: State): State {
  const last = s.vitals.filter((v) => v.type === 'weight').sort((x, y) => x.at.localeCompare(y.at)).at(-1);
  if (!last || !s.profile.isSet || last.value === s.profile.weightKg) return s;
  return { ...s, profile: { ...s.profile, weightKg: last.value, goal: goalFor(last.value, s.profile.targetWeightKg) } };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    // People who used Mohitly before the tour existed don't need it.
    case 'hydrate': return { ...initial, ...filled(a.state), tourDone: a.state.tourDone ?? !!a.state.onboarded };
    case 'profile': {
      // A changed weight also goes into the weight history, so the trend chart has data.
      const changed = a.profile.isSet && a.profile.weightKg !== s.profile.weightKg;
      const vitals = changed
        ? [...s.vitals, { id: newId(), type: 'weight' as const, value: a.profile.weightKg, at: new Date().toISOString(), source: 'Profile' }]
        : s.vitals;
      // When the water or protein goal changes, note the old goal for the days before today and the
      // new one from today on, so quests and badges for past days don't change after the fact.
      const was = { waterGoalMl: s.profile.waterGoalMl, proteinG: computeTargets(s.profile).proteinG };
      const now = { waterGoalMl: a.profile.waterGoalMl, proteinG: computeTargets(a.profile).proteinG };
      const moved = was.waterGoalMl !== now.waterGoalMl || Math.round(was.proteinG) !== Math.round(now.proteinG);
      const log = s.goalLog ?? [];
      const goalLog = !moved ? log : [...(log.length ? log : [{ from: '', ...was }]).filter((g) => g.from !== todayKey()), { from: todayKey(), ...now }];
      return { ...s, profile: a.profile, vitals, goalLog };
    }
    case 'addMeal': return { ...s, meals: [...s.meals, a.meal] };
    case 'updateMeal': return { ...s, meals: s.meals.map((m) => (m.id === a.meal.id ? a.meal : m)) };
    case 'removeMeal': return { ...s, gone: [...s.gone, a.id], meals: s.meals.filter((m) => m.id !== a.id) };
    case 'water': return { ...s, waterMl: { ...s.waterMl, [a.date]: Math.max(0, (s.waterMl[a.date] ?? 0) + a.deltaMl) } };
    case 'addVital': return followScale({ ...s, vitals: [...s.vitals, a.vital] });
    case 'removeVital': return followScale({ ...s, gone: [...s.gone, a.id], vitals: s.vitals.filter((v) => v.id !== a.id) });
    case 'addLab': return { ...s, labs: [...s.labs, a.lab] };
    case 'removeLab': return { ...s, gone: [...s.gone, a.id], labs: s.labs.filter((l) => l.id !== a.id) };
    case 'device': return { ...s, devices: { ...s.devices, [a.id]: { ...s.devices[a.id], ...a.patch } } };
    case 'health': {
      const health = { ...s.health, [a.date]: mergeDay(s.health[a.date], a.snapshot) };
      const old = dayKeyAgo(HR_DETAIL_DAYS);
      for (const [k, h] of Object.entries(health)) if (k < old && h.hr) health[k] = { ...h, hr: undefined };
      return { ...s, health };
    }
    case 'onboarded': return { ...s, onboarded: true };
    case 'backup': return { ...s, backup: { ...s.backup, ...a.patch } };
    case 'badgesSeen': return { ...s, badgesSeen: [...new Set([...s.badgesSeen, ...a.ids])] };
    case 'accent': return { ...s, accent: a.id };
    case 'theme': return { ...s, theme: a.theme };
    case 'bank': return { ...s, bank: { ...s.bank, on: a.on } };
    case 'bankEvent': return { ...s, bank: { ...s.bank, events: [...s.bank.events.filter((e) => e.id !== a.event.id), a.event].sort((x, y) => x.date.localeCompare(y.date)) } };
    case 'bankEventRemove': return { ...s, gone: [...s.gone, a.id], bank: { ...s.bank, events: s.bank.events.filter((e) => e.id !== a.id) } };
    case 'fast': return { ...s, fast: a.fast };
    case 'chaiSugar': return { ...s, chaiSugarTsp: Math.max(0, Math.min(5, a.tsp)) };
    case 'checkin': return { ...s, checkinAt: a.at, profile: a.learnedKcal === undefined ? s.profile : { ...s.profile, learnedKcal: a.learnedKcal } };
    case 'navPinned': return { ...s, navPinned: a.on };
    case 'reminders': return { ...s, reminders: { ...s.reminders, ...a.patch } };
    case 'tourDone': return { ...s, tourDone: a.done };
    case 'pro': return { ...s, pro: a.pro };
    case 'cloud': return { ...s, cloud: { ...s.cloud, ...a.patch } };
    case 'merge': return followScale(mergeDiaries(s, a.diary));
    case 'mealPhoto': return { ...s, meals: s.meals.map((m) => (m.id === a.id ? { ...m, photoUri: a.uri, photoName: undefined } : m)) };
    case 'signedOut': return { ...initial, pro: s.pro, theme: s.theme };
    case 'bandChanged': {
      // The last week is read again without the old watch, so its numbers don't linger.
      const from = dayKeyAgo(6);
      const health = Object.fromEntries(Object.entries(s.health).filter(([k]) => k < from));
      const sleep = Object.fromEntries(Object.entries(s.sleep).filter(([k, n]) => k < from || n.source !== 'band'));
      return { ...s, health, sleep, devices: { ...s.devices, [a.id]: { ...s.devices[a.id], connected: true, ignored: a.ignored, preferred: a.preferred } } };
    }
    case 'bandDisconnected': {
      // Which watch the user wears is kept, so connecting again doesn't bring back the old one.
      const was = s.devices[a.id];
      const devices = { ...s.devices, [a.id]: { connected: false, ignored: was?.ignored, preferred: was?.preferred } };
      if (!a.forget) return { ...s, devices };
      return { ...s, devices, health: {}, sleep: Object.fromEntries(Object.entries(s.sleep).filter(([, n]) => n.source === 'manual')) };
    }
    case 'sleepSync': {
      // Band records replace estimates; nights the user typed or corrected are kept. The rating stays.
      const sleep = { ...s.sleep };
      for (const n of a.nights) {
        const old = sleep[n.date];
        if (old?.source === 'manual' || (n.source === 'phone' && old?.source === 'band')) continue;
        sleep[n.date] = { ...n, rating: old?.rating ?? n.rating };
      }
      return { ...s, sleep };
    }
    case 'sleepSet': return { ...s, sleep: { ...s.sleep, [a.night.date]: a.night } };
    case 'sleepRemove': { const sleep = { ...s.sleep }; delete sleep[a.date]; return { ...s, sleep }; }
    case 'appUse': {
      const cutoff = new Date(Date.now() - 14 * 86400000).toISOString();
      return { ...s, appUse: [...s.appUse.filter((t) => t > cutoff), a.at].slice(-400) };
    }
    // A restored backup replaces everything except what belongs to this phone.
    case 'erase': return initial;
    case 'restore': return { ...initial, ...filled(a.state), onboarded: true, tourDone: true, backup: s.backup, pro: s.pro, cloud: s.cloud };
  }
}

/** A saved state with the parts older versions didn't have. */
const filled = (x: Partial<State>): Partial<State> & Pick<State, 'profile' | 'bank' | 'reminders'> => ({
  ...x, profile: { ...initial.profile, ...x.profile }, bank: { ...initial.bank, ...x.bank }, reminders: { ...initial.reminders, ...x.reminders },
});

const dayKeyAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); };

const SAVE_AFTER_MS = 400;
const Ctx = createContext<{ state: State; dispatch: React.Dispatch<Action>; ready: boolean } | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [saveFailed, setSaveFailed] = useState(false);
  const unsaved = useRef<State | null>(null);
  const ready = status === 'ready';

  const load = useCallback(() => {
    loadState()
      .then((saved) => { if (saved) dispatch({ type: 'hydrate', state: saved as State }); setStatus('ready'); })
      .catch(() => setStatus('failed')); // never carry on with an empty diary: that would save over the real one
  }, []);
  useEffect(load, [load]);

  const flush = useCallback(() => {
    const s = unsaved.current;
    if (!s) return;
    unsaved.current = null;
    saveState(JSON.stringify(s)).then(() => setSaveFailed(false)).catch(() => { unsaved.current ??= s; setSaveFailed(true); });
  }, []);

  // Save shortly after the last change, and at once when the app goes to the background.
  useEffect(() => {
    if (!ready) return;
    unsaved.current = state;
    const t = setTimeout(flush, SAVE_AFTER_MS);
    return () => clearTimeout(t);
  }, [state, ready, flush]);
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (x) => { if (x !== 'active') flush(); });
    return () => sub.remove();
  }, [flush]);

  const value = useMemo(() => ({ state, dispatch, ready }), [state, ready]);
  if (status === 'loading') return null;
  if (status === 'failed') {
    return <StorageProblem onRetry={() => { setStatus('loading'); load(); }} onStartFresh={() => { setAside().finally(() => setStatus('ready')); }} />;
  }
  return <Ctx.Provider value={value}>{saveFailed && <StorageProblem.Banner />}{children}</Ctx.Provider>;
}

export { diaryOf, initial as initialState };

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
