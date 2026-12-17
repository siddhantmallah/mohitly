export type Sex = 'female' | 'male';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active';
export type Goal = 'lose' | 'maintain' | 'gain';
export type MealType = 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';

export type Profile = {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** Where the user wants to get to; drives the goal (lose / maintain / gain). */
  targetWeightKg?: number;
  activity: Activity;
  goal: Goal;
  waterGoalMl: number;
  /** Daily calories learned from weigh-ins: how far real maintenance is from the formula. */
  learnedKcal?: number;
  /** False until the user has saved their own details; goals are generic until then. */
  isSet: boolean;
};

export type FoodItem = {
  name: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
};

export type MealEntry = {
  id: string;
  date: string; // YYYY-MM-DD, local
  at: string; // ISO time
  mealType: MealType;
  source: 'snap' | 'manual';
  items: FoodItem[];
  /** The snapped photo, kept in the app's own storage. */
  photoUri?: string;
};

export type VitalType = 'bp' | 'glucose' | 'weight' | 'spo2' | 'restingHr';

export type VitalEntry = {
  id: string;
  type: VitalType;
  value: number;
  value2?: number; // diastolic for BP
  at: string;
  source: string; // 'Manual' or a device/platform name
};

export type LabReport = { id: string; title: string; date: string; lab?: string; notes?: string };

export type DeviceId = 'health-connect' | 'apple-health' | 'huawei' | 'amazfit' | 'fitbit';

/** One app that writes into the phone's health store, with the devices its records name. */
export type HealthSource = {
  pkg: string;
  devices: { manufacturer?: string; model?: string; type?: number }[];
  types: string[];
  records: number;
  lastAt?: string;
};

/** How reading one kind of data went in the last sync. */
export type HealthTypeStatus = { type: string; status: 'ok' | 'empty' | 'error'; count: number; lastAt?: string; error?: string };

export type DeviceState = {
  connected: boolean;
  lastSync?: string;
  sources?: HealthSource[];
  types?: HealthTypeStatus[];
};

export type HealthSnapshot = {
  steps?: number;
  activeKcal?: number;
  restingHr?: number;
  avgHr?: number;
  sleepMinutes?: number;
  spo2?: number;
  bp?: { sys: number; dia: number; at: string };
  /** Heart rate through the day, sampled, for a chart. */
  hr?: { t: string; bpm: number }[];
  /** App or device names the numbers came from, e.g. 'com.huawei.health'. */
  sources: string[];
  syncedAt: string;
};

export type SleepStage = 'awake' | 'light' | 'deep' | 'rem' | 'asleep' | 'out';

/** One night of sleep, filed under the date of the morning it ended. */
export type SleepNight = {
  date: string;
  /** In bed, from and to. */
  start: string;
  end: string;
  /** band: from a wearable's sleep record. phone: estimated from movement and phone use. manual: typed in. */
  source: 'band' | 'phone' | 'manual';
  /** The app the record came from, e.g. com.huami.watch.hmwatchmanager. */
  sourcePkg?: string;
  stages?: { stage: SleepStage; start: string; end: string }[];
  minHr?: number;
  avgHr?: number;
  spo2?: number;
  /** How rested the user felt, 1 to 5. */
  rating?: number;
};
