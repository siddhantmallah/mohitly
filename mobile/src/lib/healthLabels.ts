import { useEffect, useState } from 'react';
import { BANDS } from '@/data/bands';
import type { DeviceState, HealthSource } from './types';

/** Apps that write to Health Connect / Apple Health, by Android package id. */
export const APPS: Record<string, { app: string; brand: string; kind: 'watch' | 'phone' | 'scale' }> = {
  'com.huami.watch.hmwatchmanager': { app: 'Zepp', brand: 'Amazfit', kind: 'watch' },
  'com.huami.midong': { app: 'Zepp Life', brand: 'Amazfit / Mi Band', kind: 'watch' },
  'com.xiaomi.wearable': { app: 'Mi Fitness', brand: 'Xiaomi', kind: 'watch' },
  'com.huawei.health': { app: 'Huawei Health', brand: 'Huawei', kind: 'watch' },
  // Copies Huawei Health (and others) into Health Connect, for watches whose own app doesn't.
  'nl.appyhapps.healthsync': { app: 'Health Sync', brand: 'Huawei', kind: 'watch' },
  'com.sec.android.app.shealth': { app: 'Samsung Health', brand: 'Samsung Galaxy', kind: 'watch' },
  'com.google.android.apps.fitness': { app: 'Google Fit', brand: 'Google', kind: 'phone' },
  'com.fitbit.FitbitMobile': { app: 'Google Health', brand: 'Fitbit / Pixel Watch', kind: 'watch' },
  'com.garmin.android.apps.connectmobile': { app: 'Garmin Connect', brand: 'Garmin', kind: 'watch' },
  'com.noisefit': { app: 'NoiseFit', brand: 'Noise', kind: 'watch' },
  'com.boat.crest': { app: 'boAt Crest', brand: 'boAt', kind: 'watch' },
  'com.coveiot.android.boat': { app: 'boAt', brand: 'boAt', kind: 'watch' },
  'com.heytap.health.international': { app: 'OHealth', brand: 'OnePlus', kind: 'watch' },
  'com.ouraring.oura': { app: 'Oura', brand: 'Oura', kind: 'watch' },
  'fi.polar.polarflow': { app: 'Polar Flow', brand: 'Polar', kind: 'watch' },
  'com.withings.wiscale2': { app: 'Withings', brand: 'Withings', kind: 'watch' },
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

const newest = <X extends { lastAt?: string }>(xs: X[]) => [...xs].sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''));

/** Apps that stand for a watch or band: known watch apps, or ones whose records name a non-phone device. */
export const isWearable = (s: HealthSource) => APPS[s.pkg]?.kind === 'watch' || s.devices.some((d) => d.type && d.type !== 2);

/** The watch in use: the brand the person chose if its app has sent data, otherwise of those not
 *  switched off, the one that sent data last. */
export function wearableSource(d?: Pick<DeviceState, 'sources' | 'ignored' | 'preferred'>) {
  const on = newest((d?.sources ?? []).filter((s) => isWearable(s) && !d?.ignored?.includes(s.pkg)));
  const brand = bandById(d?.preferred);
  return (brand && on.find((s) => brand.packages.includes(s.pkg))) || on[0] || null;
}

export const bandById = (id?: string) => BANDS.find((b) => b.id === id);

/** The brand a watch app belongs to, if we know it. */
export const bandOf = (pkg: string) => BANDS.find((b) => b.packages.includes(pkg));

/** The device behind a source. A new watch paired in the same app takes over as soon as it sends data. */
export const deviceOf = (s: HealthSource) => newest(s.devices.filter((d) => d.type !== 2))[0] ?? s.devices[0];

/** "Amazfit T-Rex Pro", from the records' device details when the app provides them. */
export function deviceTitle(s: HealthSource) {
  const d = deviceOf(s);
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
