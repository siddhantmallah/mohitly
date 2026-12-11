import { NativeModules } from 'react-native';
import type { HealthKitPermissions, HealthInputOptions, HealthValue } from 'react-native-health';
import type { HealthSnapshot } from '../types';
import type { HealthPlatform } from './health';

type HK = typeof import('react-native-health').default;
let hkLib: HK | null | undefined;

/** react-native-health, or null when HealthKit's native module isn't in this build (e.g. Expo Go). */
function hk(): HK | null {
  if (hkLib === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    hkLib = NativeModules.AppleHealthKit ? (require('react-native-health').default as HK) : null;
  }
  return hkLib;
}
function need(): HK {
  const lib = hk();
  if (!lib) throw new Error('Apple Health needs the full app build, not Expo Go.');
  return lib;
}

const permissions = (): HealthKitPermissions => {
  const P = need().Constants.Permissions;
  return {
  permissions: {
    read: [P.StepCount, P.ActiveEnergyBurned, P.HeartRate, P.RestingHeartRate, P.SleepAnalysis, P.OxygenSaturation, P.BloodPressureSystolic, P.BloodPressureDiastolic],
    write: [],
  },
  };
};

// Wrap the callback API in promises; errors resolve to undefined so one missing type doesn't block the rest.
const call = <T,>(fn: (o: HealthInputOptions, cb: (e: string, r: T) => void) => void, o: HealthInputOptions) =>
  new Promise<T | undefined>((resolve) => fn(o, (e, r) => resolve(e ? undefined : r)));

const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };

export const healthPlatform: HealthPlatform = {
  id: 'apple-health',
  label: 'Apple Health',

  nativeModuleMissing: () => hk() === null,

  isAvailable: () => {
    const lib = hk();
    return lib ? new Promise((resolve) => lib.isAvailable((_e, ok) => resolve(!!ok))) : Promise.resolve(false);
  },

  connect: () => new Promise((resolve) => need().initHealthKit(permissions(), (e) => resolve(!e))),

  async readToday(): Promise<HealthSnapshot> {
    const AppleHealthKit = need();
    const today = { startDate: startOfDay(), endDate: new Date().toISOString() };
    const evening = new Date(); evening.setDate(evening.getDate() - 1); evening.setHours(18, 0, 0, 0);

    const [steps, energy, resting, hr, sleep, spo2, bp] = await Promise.all([
      // HealthKit statistics queries already de-duplicate iPhone + watch/band samples.
      call<HealthValue>(AppleHealthKit.getStepCount, { date: new Date().toISOString(), includeManuallyAdded: false }),
      call<HealthValue[]>(AppleHealthKit.getActiveEnergyBurned, today),
      call<HealthValue>(AppleHealthKit.getRestingHeartRate, today),
      call<HealthValue[]>(AppleHealthKit.getHeartRateSamples, today),
      call<HealthValue[]>(AppleHealthKit.getSleepSamples, { startDate: evening.toISOString(), endDate: new Date().toISOString() }),
      call<HealthValue[]>(AppleHealthKit.getOxygenSaturationSamples, { ...today, limit: 1, ascending: false }),
      call<{ bloodPressureSystolicValue: number; bloodPressureDiastolicValue: number; startDate: string }[]>(
        AppleHealthKit.getBloodPressureSamples,
        { startDate: new Date(Date.now() - 30 * 86400000).toISOString(), limit: 1, ascending: false },
      ),
    ]);

    // Sleep samples carry a stage string; count only time actually asleep.
    const asleepMs = (sleep ?? [])
      .filter((s) => !['INBED', 'AWAKE'].includes(String(s.value)))
      .reduce((ms, s) => ms + Date.parse(s.endDate) - Date.parse(s.startDate), 0);
    const spo2Raw = spo2?.[0]?.value;

    return {
      steps: steps ? Math.round(steps.value) : undefined,
      activeKcal: energy?.length ? Math.round(energy.reduce((t, s) => t + s.value, 0)) : undefined,
      restingHr: resting?.value ? Math.round(resting.value) : undefined,
      avgHr: hr?.length ? Math.round(hr.reduce((t, s) => t + s.value, 0) / hr.length) : undefined,
      sleepMinutes: asleepMs > 0 ? Math.round(asleepMs / 60000) : undefined,
      spo2: spo2Raw != null ? Math.round(spo2Raw <= 1 ? spo2Raw * 100 : spo2Raw) : undefined,
      bp: bp?.[0] ? { sys: Math.round(bp[0].bloodPressureSystolicValue), dia: Math.round(bp[0].bloodPressureDiastolicValue), at: bp[0].startDate } : undefined,
      sources: ['Apple Health'],
      syncedAt: new Date().toISOString(),
    };
  },
};
