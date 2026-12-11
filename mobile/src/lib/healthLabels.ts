import { useEffect, useState } from 'react';
import type { HealthSource } from './types';

/** Apps that write to Health Connect / Apple Health, by Android package id. */
export const APPS: Record<string, { app: string; brand: string; kind: 'watch' | 'phone' | 'scale' }> = {
  'com.huami.watch.hmwatchmanager': { app: 'Zepp', brand: 'Amazfit', kind: 'watch' },
  'com.huami.midong': { app: 'Zepp Life', brand: 'Amazfit / Mi Band', kind: 'watch' },
  'com.xiaomi.wearable': { app: 'Mi Fitness', brand: 'Xiaomi', kind: 'watch' },
  'com.huawei.health': { app: 'Huawei Health', brand: 'Huawei', kind: 'watch' },
  'com.sec.android.app.shealth': { app: 'Samsung Health', brand: 'Samsung Galaxy', kind: 'watch' },
  'com.google.android.apps.fitness': { app: 'Google Fit', brand: 'Google', kind: 'phone' },
  'com.fitbit.FitbitMobile': { app: 'Fitbit', brand: 'Fitbit', kind: 'watch' },
  'com.garmin.android.apps.connectmobile': { app: 'Garmin Connect', brand: 'Garmin', kind: 'watch' },
  'com.noisefit': { app: 'NoiseFit', brand: 'Noise', kind: 'watch' },
  'com.boat.crest': { app: 'boAt Crest', brand: 'boAt', kind: 'watch' },
  'com.google.android.apps.healthdata': { app: 'Health Connect', brand: 'This phone', kind: 'phone' },
  android: { app: 'Android', brand: 'This phone', kind: 'phone' },
};

export const appName = (pkg: string) => APPS[pkg]?.app ?? pkg.split('.').slice(-1)[0];

/** Health Connect device type codes. */
export const DEVICE_TYPE: Record<number, string> = {
  1: 'Smartwatch', 2: 'Phone', 3: 'Scale', 4: 'Smart ring', 5: 'Headset', 6: 'Fitness band', 7: 'Chest strap', 8: 'Smart display',
};

export const TYPE_LABEL: Record<string, string> = {
  Steps: 'Steps',
  ActiveCaloriesBurned: 'Active calories',
  HeartRate: 'Heart rate',
  RestingHeartRate: 'Resting heart rate',
  SleepSession: 'Sleep',
  OxygenSaturation: 'Blood oxygen (SpO₂)',
  BloodPressure: 'Blood pressure',
};

/** The wearable among the sources: the app that is a watch/band app, or that names a non-phone device. */
export function wearableSource(sources: HealthSource[] = []) {
  return sources.find((s) => APPS[s.pkg]?.kind === 'watch' || s.devices.some((d) => d.type && d.type !== 2)) ?? null;
}

/** "Amazfit T-Rex Pro", from the records' device details when the app provides them. */
export function deviceTitle(s: HealthSource) {
  const d = s.devices.find((x) => x.type !== 2 && (x.model || x.manufacturer)) ?? s.devices[0];
  if (d?.model) {
    const maker = d.manufacturer && !d.model.toLowerCase().includes(d.manufacturer.toLowerCase()) ? `${d.manufacturer} ` : '';
    return `${maker}${d.model}`;
  }
  return `${APPS[s.pkg]?.brand ?? appName(s.pkg)} ${APPS[s.pkg]?.kind === 'watch' ? 'watch' : 'device'}`;
}

export const timeAgo = (iso?: string) => {
  if (!iso) return 'never';
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return d === 1 ? 'yesterday' : `${d} days ago`;
};

export const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** The time the screen first rendered: a stable "now" for render-time comparisons. */
export function useNow() {
  const [now] = useState(Date.now);
  return now;
}

/** "Now" that moves on every `ms`, for live countdowns. */
export function useTicker(ms = 30_000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
