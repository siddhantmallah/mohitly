// How to get each brand's data into Health Connect (Android) or Apple Health (iPhone). Checked against
// the makers' own help pages in December 2026 where they publish the steps; the others say what to look for.
export type Band = { id: string; name: string; devices: string; packages: string[]; android: string[]; ios: string[] };

const ALLOW = 'Turn on every type of data and tap Allow.';
export const BANDS: Band[] = [
  {
    id: 'amazfit', name: 'Amazfit', devices: 'Zepp app: T-Rex, GTR, GTS, Balance, Bip, Band',
    packages: ['com.huami.watch.hmwatchmanager', 'com.huami.midong'],
    android: ['Open Zepp and go to Profile, then 3rd-party accounts.', `Tap Health Connect. ${ALLOW}`, 'Pull down on Zepp’s home screen to sync the watch.'],
    ios: ['In Zepp: Profile, then 3rd-party accounts, then Apple Health. Allow all types.'],
  },
  {
    id: 'samsung', name: 'Samsung', devices: 'Samsung Health app: Galaxy Watch, Fit, Ring',
    packages: ['com.sec.android.app.shealth'],
    android: ['Open Samsung Health, then the menu, then Settings.', `Tap Health Connect. ${ALLOW}`],
    ios: ['Samsung Health for iPhone does not support current Galaxy watches.'],
  },
  {
    id: 'fitbit', name: 'Fitbit and Pixel Watch', devices: 'Google Health app (called Fitbit before)',
    packages: ['com.fitbit.FitbitMobile'],
    android: ['Open Google Health and go to Connections, then Partner apps.', `Choose “Sync your favorite health apps” and tap Set up. ${ALLOW}`],
    ios: ['Fitbit does not write to Apple Health by itself.'],
  },
  {
    id: 'xiaomi', name: 'Xiaomi and Redmi', devices: 'Mi Fitness app: Smart Band, Redmi Watch',
    packages: ['com.xiaomi.wearable'],
    android: ['Open Mi Fitness, go to Profile, then Settings.', `Tap Health Connect. ${ALLOW}`],
    ios: ['In Mi Fitness: Profile, then Settings, then Apple Health.'],
  },
  {
    id: 'garmin', name: 'Garmin', devices: 'Garmin Connect app: Forerunner, Venu, Fenix',
    packages: ['com.garmin.android.apps.connectmobile'],
    android: ['Open Garmin Connect, tap More, then Settings.', `Look for Health Connect. ${ALLOW}`],
    ios: ['In Garmin Connect: More, then Settings, then Connected apps, then Apple Health.'],
  },
  {
    id: 'oura', name: 'Oura, Polar and Withings', devices: 'Rings, watches and smart scales',
    packages: ['com.ouraring.oura', 'fi.polar.polarflow', 'com.withings.wiscale2'],
    android: ['Oura: Settings, then Data sharing, then Health Connect.', 'Polar Flow: General settings, then Health Connect.', 'Withings: Profile, then the gear, then Export health data to Health Connect. Newer accounts need a paid Withings plan.'],
    ios: ['Each app has an Apple Health switch in its settings.'],
  },
  {
    id: 'other', name: 'Noise, boAt, Fire-Boltt, OnePlus', devices: 'And any other brand',
    packages: ['com.noisefit', 'com.boat.crest', 'com.coveiot.android.boat', 'com.heytap.health.international'],
    android: ['Open the watch’s app and look for Health Connect in its profile or settings.', 'Then open Health Connect, App permissions, and check the app is listed.', 'If it is not there, that app does not share its data yet. You can still add readings yourself in Vitals.'],
    ios: ['Look for Apple Health in the watch app’s settings. If it is missing, that app does not share its data.'],
  },
  {
    id: 'huawei', name: 'Huawei', devices: 'Huawei Health app: Watch GT, Watch Fit, Band',
    packages: ['com.huawei.health', 'nl.appyhapps.healthsync'],
    android: [
      'Huawei Health sends little or nothing to Health Connect on most phones, so Mohitly may not see your watch even when it is paired.',
      'First look in Huawei Health under Me, then Settings, for Health Connect or Data sharing. If it is there, turn it on and allow every type.',
      'If it is not there, the Health Sync app from the Play Store can copy Huawei Health into Health Connect. It is made by another company and is paid after a free trial.',
      'An older Huawei Watch 2 runs Wear OS: its steps reach Health Connect through Google Fit.',
    ],
    ios: ['In Huawei Health: Me, then Privacy management, then Data sharing, then Apple Health.'],
  },
];
