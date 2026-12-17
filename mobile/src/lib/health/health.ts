import type { HealthSnapshot, HealthSource, HealthTypeStatus, SleepNight } from '../types';

/** A full sync: today, the last few days, and where the data came from. */
export type HealthDetails = {
  today: HealthSnapshot; days: Record<string, HealthSnapshot>; sources: HealthSource[]; types: HealthTypeStatus[];
  /** Sleep records from wearables or sleep apps, one per night. */
  nights: SleepNight[];
  /** Times the phone or band counted steps, merged into intervals: used to estimate sleep when no band record exists. */
  movement: [string, string][];
};

/** One health platform the phone exposes. Wearable brands (Huawei, Amazfit/Zepp, Fitbit,
 *  Samsung, Garmin...) write into it from their own apps; we read the merged, de-duplicated data.
 *  Platform files: health.android.ts (Health Connect), health.ios.ts (Apple HealthKit). */
export type HealthPlatform = {
  id: 'health-connect' | 'apple-health' | 'none';
  label: string;
  /** True when this build lacks the native health module (Expo Go). */
  nativeModuleMissing(): boolean;
  isAvailable(): Promise<boolean>;
  /** Asks for read permission. Resolves true when at least steps can be read. */
  connect(): Promise<boolean>;
  /** `ignored`: apps whose data is left out, e.g. the one for a watch no longer worn. */
  readToday(ignored?: string[]): Promise<HealthSnapshot>;
  /** Last 7 days with per-source and per-type detail, where the platform supports it. */
  readDetails?(ignored?: string[]): Promise<HealthDetails>;
  openSettings?(): void;
};

// Web and other platforms: no on-device health store.
export const healthPlatform: HealthPlatform = {
  id: 'none',
  label: 'Not available on this device',
  nativeModuleMissing: () => false,
  isAvailable: async () => false,
  connect: async () => false,
  readToday: async () => ({ sources: [], syncedAt: new Date().toISOString() }),
};
