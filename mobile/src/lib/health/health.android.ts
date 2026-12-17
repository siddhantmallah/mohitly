import { TurboModuleRegistry } from 'react-native';
import type { HealthSnapshot, HealthSource, HealthTypeStatus, SleepNight, SleepStage } from '../types';
import { todayKey } from '../nutrition';
import type { HealthDetails, HealthPlatform } from './health';

type HC = typeof import('react-native-health-connect');
let hcLib: HC | null | undefined;

/** The Health Connect library, or null when the native module isn't in this build (e.g. Expo Go).
 *  Loaded lazily: importing it without the native module throws at startup. */
function hc(): HC | null {
  if (hcLib === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    hcLib = TurboModuleRegistry.get('HealthConnect') ? (require('react-native-health-connect') as HC) : null;
  }
  return hcLib;
}

function need(): HC {
  const lib = hc();
  if (!lib) throw new Error('Health Connect needs the full app build, not Expo Go.');
  return lib;
}

const READ = ['Steps', 'ActiveCaloriesBurned', 'HeartRate', 'RestingHeartRate', 'SleepSession', 'OxygenSaturation', 'BloodPressure'] as const;

// Health Connect sleep stage codes that are not actual sleep.
const AWAKE_STAGES = new Set([1, 3, 7]); // AWAKE, OUT_OF_BED, AWAKE_IN_BED
const STAGE: Record<number, SleepStage> = { 0: 'asleep', 1: 'awake', 2: 'asleep', 3: 'out', 4: 'light', 5: 'deep', 6: 'rem', 7: 'awake' };

let initialised = false;
async function ensureInit() {
  if (!initialised) initialised = await need().initialize();
  return initialised;
}

const dayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return { operator: 'between' as const, startTime: start.toISOString(), endTime: new Date().toISOString() };
};

export const healthPlatform: HealthPlatform = {
  id: 'health-connect',
  label: 'Health Connect',

  nativeModuleMissing: () => hc() === null,

  async isAvailable() {
    const lib = hc();
    if (!lib) return false;
    return (await lib.getSdkStatus()) === lib.SdkAvailabilityStatus.SDK_AVAILABLE;
  },

  async connect() {
    if (!(await ensureInit())) return false;
    const granted = await need().requestPermission(READ.map((recordType) => ({ accessType: 'read' as const, recordType })));
    return granted.some((p) => 'recordType' in p && p.recordType === 'Steps');
  },

  async readToday(): Promise<HealthSnapshot> {
    await ensureInit();
    const { aggregateRecord, readRecords } = need();
    const range = dayRange();
    const sources = new Set<string>();
    const snap: HealthSnapshot = { sources: [], syncedAt: new Date().toISOString() };

    // aggregateRecord de-duplicates overlapping data from several apps (phone + band),
    // so steps and calories are not double counted.
    await Promise.all([
      aggregateRecord({ recordType: 'Steps', timeRangeFilter: range }).then((r) => {
        snap.steps = r.COUNT_TOTAL; r.dataOrigins.forEach((o) => sources.add(o));
      }),
      aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter: range }).then((r) => {
        snap.activeKcal = Math.round(r.ACTIVE_CALORIES_TOTAL.inKilocalories); r.dataOrigins.forEach((o) => sources.add(o));
      }),
      aggregateRecord({ recordType: 'HeartRate', timeRangeFilter: range }).then((r) => {
        if (r.MEASUREMENTS_COUNT > 0) snap.avgHr = Math.round(r.BPM_AVG);
      }),
      aggregateRecord({ recordType: 'RestingHeartRate', timeRangeFilter: range }).then((r) => {
        if (r.BPM_AVG) snap.restingHr = Math.round(r.BPM_AVG);
      }),
      readRecords('OxygenSaturation', { timeRangeFilter: range, ascendingOrder: false, pageSize: 1 }).then(({ records }) => {
        if (records[0]) snap.spo2 = Math.round(records[0].percentage);
      }),
      readRecords('BloodPressure', { timeRangeFilter: { operator: 'after', startTime: daysAgo(30) }, ascendingOrder: false, pageSize: 1 }).then(({ records }) => {
        const r = records[0];
        if (r) snap.bp = { sys: Math.round(r.systolic.inMillimetersOfMercury), dia: Math.round(r.diastolic.inMillimetersOfMercury), at: r.time };
      }),
      readRecords('SleepSession', { timeRangeFilter: { operator: 'after', startTime: lastEvening() } }).then(({ records }) => {
        let ms = 0;
        for (const s of records) {
          ms += Date.parse(s.endTime) - Date.parse(s.startTime);
          for (const st of s.stages ?? []) if (AWAKE_STAGES.has(st.stage)) ms -= Date.parse(st.endTime) - Date.parse(st.startTime);
        }
        if (ms > 0) snap.sleepMinutes = Math.round(ms / 60000);
      }),
    ].map((p) => p.catch(() => undefined))); // a missing permission for one type should not hide the others

    snap.sources = [...sources];
    return snap;
  },

  readDetails,

  openSettings: () => need().openHealthConnectSettings(),
};

// ---- full sync: 7 days, with where each record came from --------------------------------------

const DAYS = 7;
const MAX_PAGES = 6;

type AnyRecord = { metadata?: { dataOrigin?: string; device?: { manufacturer?: string; model?: string; type?: number } }; time?: string; startTime?: string; endTime?: string } & Record<string, unknown>;

/** Every record of one type since `start`, following pages. */
async function readAll(type: (typeof READ)[number], start: string): Promise<AnyRecord[]> {
  const out: AnyRecord[] = [];
  let pageToken: string | undefined;
  for (let i = 0; i < MAX_PAGES; i++) {
    const res = await need().readRecords(type, { timeRangeFilter: { operator: 'after', startTime: start }, pageSize: 1000, pageToken });
    out.push(...(res.records as unknown as AnyRecord[]));
    pageToken = res.pageToken || undefined;
    if (!pageToken) break;
  }
  return out;
}

const whenOf = (r: AnyRecord) => r.time ?? r.endTime ?? r.startTime ?? '';
const dayOf = (iso: string) => todayKey(new Date(iso));

async function readDetails(ignored: string[] = []): Promise<HealthDetails> {
  await ensureInit();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (DAYS - 1));
  const since = start.toISOString();
  const now = new Date().toISOString();

  const days: Record<string, HealthSnapshot> = {};
  const day = (k: string) => (days[k] ??= { sources: [], syncedAt: now });
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    day(todayKey(d));
  }

  const sources = new Map<string, HealthSource>();
  const note = (r: AnyRecord, type: string) => {
    const pkg = r.metadata?.dataOrigin || 'unknown';
    const s = sources.get(pkg) ?? { pkg, devices: [], types: [], records: 0 };
    s.records++;
    if (!s.types.includes(type)) s.types.push(type);
    const dev = r.metadata?.device;
    const at = whenOf(r);
    if (dev && (dev.manufacturer || dev.model)) {
      let d = s.devices.find((x) => x.manufacturer === dev.manufacturer && x.model === dev.model);
      if (!d) { d = { ...dev }; s.devices.push(d); }
      if (at && (!d.lastAt || at > d.lastAt)) d.lastAt = at;
    }
    if (at && (!s.lastAt || at > s.lastAt)) s.lastAt = at;
    sources.set(pkg, s);
  };

  const types: HealthTypeStatus[] = [];
  // Raw data kept for the sleep analysis after all reads finish.
  const sleepRecs: AnyRecord[] = [];
  const hrSamples: { t: number; bpm: number }[] = [];
  const spo2Recs: { t: number; v: number }[] = [];
  const moves: [number, number][] = [];
  // Each type is read on its own, so one missing permission or bad record never hides the rest.
  const each = async (type: (typeof READ)[number], apply: (records: AnyRecord[]) => void) => {
    try {
      const all = await readAll(type, since);
      all.forEach((r) => note(r, type)); // switched-off watches still show up in the list of watches
      const records = ignored.length ? all.filter((r) => !ignored.includes(r.metadata?.dataOrigin ?? '')) : all;
      apply(records);
      const lastAt = records.map(whenOf).sort().at(-1);
      types.push({ type, status: records.length ? 'ok' : 'empty', count: records.length, lastAt });
    } catch (e) {
      types.push({ type, status: 'error', count: 0, error: e instanceof Error ? e.message : String(e) });
    }
  };

  const today = todayKey();
  await Promise.all([
    each('Steps', (rs) => {
      for (const r of rs) if ((r.count as number) > 0) moves.push([Date.parse(r.startTime ?? ''), Date.parse(r.endTime ?? '')]);
    }),
    each('ActiveCaloriesBurned', () => {}),
    each('HeartRate', (rs) => {
      const byDay: Record<string, number[]> = {};
      const points: { t: string; bpm: number }[] = [];
      for (const r of rs) {
        for (const smp of (r.samples as { time: string; beatsPerMinute: number }[] | undefined) ?? []) {
          hrSamples.push({ t: Date.parse(smp.time), bpm: smp.beatsPerMinute });
          const k = dayOf(smp.time);
          (byDay[k] ??= []).push(smp.beatsPerMinute);
          if (k === today) points.push({ t: smp.time, bpm: smp.beatsPerMinute });
        }
      }
      for (const [k, v] of Object.entries(byDay)) if (days[k]) day(k).avgHr = Math.round(v.reduce((a, b) => a + b, 0) / v.length);
      points.sort((a, b) => a.t.localeCompare(b.t));
      const step = Math.max(1, Math.floor(points.length / 96)); // about one point every 15 minutes
      day(today).hr = points.filter((_, i) => i % step === 0);
    }),
    each('RestingHeartRate', (rs) => {
      for (const r of rs) {
        const k = dayOf(whenOf(r));
        if (days[k]) day(k).restingHr = Math.round(r.beatsPerMinute as number);
      }
    }),
    each('SleepSession', (rs) => {
      sleepRecs.push(...rs);
      for (const r of rs) {
        let ms = Date.parse(r.endTime ?? '') - Date.parse(r.startTime ?? '');
        for (const st of (r.stages as { stage: number; startTime: string; endTime: string }[] | undefined) ?? []) {
          if (AWAKE_STAGES.has(st.stage)) ms -= Date.parse(st.endTime) - Date.parse(st.startTime);
        }
        const k = dayOf(r.endTime ?? ''); // a night counts for the morning it ends
        if (days[k] && ms > 0) day(k).sleepMinutes = (day(k).sleepMinutes ?? 0) + Math.round(ms / 60000);
      }
    }),
    each('OxygenSaturation', (rs) => {
      for (const r of rs) spo2Recs.push({ t: Date.parse(whenOf(r)), v: r.percentage as number });
      for (const r of [...rs].sort((a, b) => whenOf(a).localeCompare(whenOf(b)))) {
        const k = dayOf(whenOf(r));
        if (days[k]) day(k).spo2 = Math.round(r.percentage as number);
      }
    }),
    each('BloodPressure', (rs) => {
      for (const r of [...rs].sort((a, b) => whenOf(a).localeCompare(whenOf(b)))) {
        const k = dayOf(whenOf(r));
        const sys = (r.systolic as { inMillimetersOfMercury: number }).inMillimetersOfMercury;
        const dia = (r.diastolic as { inMillimetersOfMercury: number }).inMillimetersOfMercury;
        if (days[k]) day(k).bp = { sys: Math.round(sys), dia: Math.round(dia), at: whenOf(r) };
      }
    }),
  ]);

  // With a watch switched off, the totals count only the other apps.
  const used = [...sources.keys()].filter((k) => k !== 'unknown' && !ignored.includes(k));
  const dataOriginFilter = ignored.length ? used : undefined;

  // Steps and calories per day come from Health Connect's own totals, which count overlapping
  // phone and band data once.
  if (!dataOriginFilter || dataOriginFilter.length) await Promise.all(Object.keys(days).map(async (k) => {
    const from = new Date(`${k}T00:00:00`);
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    const range = { operator: 'between' as const, startTime: from.toISOString(), endTime: (to > new Date() ? new Date() : to).toISOString() };
    await Promise.all([
      need().aggregateRecord({ recordType: 'Steps', timeRangeFilter: range, dataOriginFilter }).then((r) => {
        day(k).steps = r.COUNT_TOTAL;
        day(k).sources = [...new Set([...day(k).sources, ...r.dataOrigins])];
      }),
      need().aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter: range, dataOriginFilter }).then((r) => {
        day(k).activeKcal = Math.round(r.ACTIVE_CALORIES_TOTAL.inKilocalories);
      }),
    ].map((p) => p.catch(() => undefined)));
  }));

  const order = READ as readonly string[];
  types.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  return {
    today: day(today),
    days,
    sources: [...sources.values()].sort((a, b) => b.records - a.records),
    types,
    nights: toNights(sleepRecs, hrSamples, spo2Recs),
    movement: mergeIntervals(moves),
  };
}

/** One night per morning: the longest sleep record ending that day, with heart rate and oxygen during it. */
function toNights(recs: AnyRecord[], hr: { t: number; bpm: number }[], spo2: { t: number; v: number }[]): SleepNight[] {
  const best: Record<string, AnyRecord> = {};
  const len = (r: AnyRecord) => Date.parse(r.endTime ?? '') - Date.parse(r.startTime ?? '');
  for (const r of recs) {
    if (!r.startTime || !r.endTime || len(r) < 2 * 3600000) continue; // naps don't count as the night
    const k = dayOf(r.endTime);
    if (!best[k] || len(r) > len(best[k])) best[k] = r;
  }
  return Object.entries(best).map(([date, r]) => {
    const a = Date.parse(r.startTime!), b = Date.parse(r.endTime!);
    const during = hr.filter((x) => x.t >= a && x.t <= b).map((x) => x.bpm);
    const ox = spo2.filter((x) => x.t >= a && x.t <= b).map((x) => x.v);
    const stages = ((r.stages as { stage: number; startTime: string; endTime: string }[] | undefined) ?? [])
      .map((st) => ({ stage: STAGE[st.stage] ?? 'asleep', start: st.startTime, end: st.endTime }))
      .sort((x, y) => x.start.localeCompare(y.start));
    return {
      date, start: r.startTime!, end: r.endTime!, source: 'band' as const, sourcePkg: r.metadata?.dataOrigin,
      stages: stages.length ? stages : undefined,
      minHr: during.length ? Math.min(...during) : undefined,
      avgHr: during.length ? Math.round(during.reduce((x, y) => x + y, 0) / during.length) : undefined,
      spo2: ox.length ? Math.round(ox.reduce((x, y) => x + y, 0) / ox.length) : undefined,
    };
  });
}

/** Joins step intervals less than 10 minutes apart. */
function mergeIntervals(xs: [number, number][]): [string, string][] {
  const out: [number, number][] = [];
  for (const [a, b] of xs.filter(([a, b]) => a && b).sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a - last[1] < 600000) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out.map(([a, b]) => [new Date(a).toISOString(), new Date(b).toISOString()]);
}

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000).toISOString();
}
function lastEvening() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
}
