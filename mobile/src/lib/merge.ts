// Copies of the diary that leave the phone (backup folder, Google Drive), and joining two of them.
import type { AppState } from './store';

/** What belongs to this phone only: never part of a copy, never replaced by one. */
type PhoneOnly = 'backup' | 'cloud' | 'pro' | 'tourDone';
export type Diary = Omit<AppState, PhoneOnly>;

export function diaryOf(s: AppState): Diary {
  const { backup: _b, cloud: _c, pro: _p, tourDone: _t, ...rest } = s;
  void _b; void _c; void _p; void _t;
  return rest;
}

export const isEmpty = (s: Pick<AppState, 'meals' | 'vitals' | 'labs' | 'profile' | 'sleep'>) =>
  !s.profile?.isSet && !s.meals?.length && !s.vitals?.length && !s.labs?.length && !Object.values(s.sleep ?? {}).some((n) => n.source === 'manual');

/** Both diaries together. Entries are matched by id; the same entry on both sides keeps this phone's
 *  version, and anything deleted on either side stays deleted. */
/** This phone's connections stay its own, but which watch the person wears comes along from the copy
 *  when this phone hasn't been told yet (after reinstalling, say). */
function watchChoices(mine: AppState['devices'], other: Partial<Diary>['devices']): AppState['devices'] {
  const out = { ...mine };
  for (const [id, o] of Object.entries(other ?? {}) as [keyof AppState['devices'], AppState['devices'][keyof AppState['devices']]][]) {
    const m = out[id];
    if (!o || m?.ignored || m?.preferred || (!o.ignored?.length && !o.preferred)) continue;
    out[id] = { ...(m ?? { connected: false }), ignored: o.ignored, preferred: o.preferred };
  }
  return out;
}

export function mergeDiaries(mine: AppState, other: Partial<Diary>): AppState {
  const gone = [...new Set([...(other.gone ?? []), ...mine.gone])].slice(-3000);
  const dead = new Set(gone);
  const byId = <T extends { id: string }>(a: T[], b: T[] = []) => {
    const m = new Map(b.map((x) => [x.id, x]));
    for (const x of a) m.set(x.id, x);
    return [...m.values()].filter((x) => !dead.has(x.id));
  };
  const water: Record<string, number> = { ...(other.waterMl ?? {}) };
  for (const [k, v] of Object.entries(mine.waterMl)) water[k] = Math.max(v, water[k] ?? 0);
  const sleep = { ...(other.sleep ?? {}) };
  // A night the user typed in beats one from a band or an estimate.
  for (const [k, n] of Object.entries(mine.sleep)) if (!(sleep[k]?.source === 'manual' && n.source !== 'manual')) sleep[k] = n;
  const useOther = !mine.profile.isSet && !!other.profile?.isSet;
  return {
    ...mine,
    ...(useOther ? { profile: { ...mine.profile, ...other.profile }, theme: other.theme ?? mine.theme, accent: other.accent ?? mine.accent, chaiSugarTsp: other.chaiSugarTsp ?? mine.chaiSugarTsp,
      reminders: other.reminders ? { ...mine.reminders, ...other.reminders } : mine.reminders, checkinAt: other.checkinAt } : null),
    meals: byId(mine.meals, other.meals).sort((a, b) => a.at.localeCompare(b.at)),
    vitals: byId(mine.vitals, other.vitals),
    labs: byId(mine.labs, other.labs),
    waterMl: water, sleep, gone,
    health: { ...(other.health ?? {}), ...mine.health },
    bank: { on: mine.bank.on || !!other.bank?.on, events: byId(mine.bank.events, other.bank?.events).sort((a, b) => a.date.localeCompare(b.date)) },
    fast: mine.fast ?? other.fast ?? null,
    badgesSeen: [...new Set([...(other.badgesSeen ?? []), ...mine.badgesSeen])],
    goalLog: mine.goalLog?.length ? mine.goalLog : other.goalLog ?? [],
    onboarded: mine.onboarded || !!other.onboarded,
    devices: watchChoices(mine.devices, other.devices),
  };
}
