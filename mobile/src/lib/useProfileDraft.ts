import { useState } from 'react';
import { goalFor, healthyRange, suggestedTarget } from './body';
import { expecting } from './nutrition';
import { useStore } from './store';
import type { Activity, Profile } from './types';

/** What people type, turned into a profile that is safe to plan with. */
export function finishProfile(d: Profile, old: Profile): Profile {
  // No plan goes below a healthy weight.
  const lowest = Math.min(d.weightKg, healthyRange(d.heightCm).min);
  const target = expecting(d) ? d.weightKg : Math.max(d.targetWeightKg ?? d.weightKg, lowest);
  const goal = goalFor(d.weightKg, target);
  const stage = d.sex === 'female' && d.age <= 55 ? d.stage : undefined;
  // What weigh-ins taught is measured against the formula, so it only stays while the formula's
  // movement and body fat answers are the same.
  const same = (['work', 'workouts', 'workoutMin', 'workoutKind', 'bodyFatPct', 'activity'] as const).every((k) => d[k] === old[k]);
  return { ...d, name: d.name.trim(), stage, targetWeightKg: expecting(d) ? d.targetWeightKg : target, goal, activity: d.work ? activityOf(d) : d.activity, learnedKcal: same ? d.learnedKcal : undefined, isSet: true };
}

/** The older four-step level, for anything that still reads it. */
function activityOf(p: Profile): Activity {
  const n = (p.work === 'physical' ? 2 : p.work === 'feet' ? 1 : 0) + ((p.workouts ?? 0) >= 5 ? 2 : (p.workouts ?? 0) >= 2 ? 1 : 0);
  return (['sedentary', 'light', 'moderate', 'active', 'active'] as const)[n];
}

export type Draft = { d: Profile; set: (patch: Partial<Profile>) => void; final: Profile };

/** An editable copy of the profile. Nothing is saved until `save`. */
export function useProfileDraft(): Draft & { save: () => void } {
  const { state, dispatch } = useStore();
  const p = state.profile;
  const [d, setD] = useState<Profile>(() => ({ ...p, name: p.name || (p.isSet ? '' : state.cloud.account?.name?.split(' ')[0] ?? ''), age: Math.max(18, p.age), targetWeightKg: p.targetWeightKg ?? suggestedTarget(p) ?? p.weightKg }));
  const final = finishProfile(d, p);
  return { d, set: (patch) => setD((x) => ({ ...x, ...patch })), final, save: () => dispatch({ type: 'profile', profile: final }) };
}
