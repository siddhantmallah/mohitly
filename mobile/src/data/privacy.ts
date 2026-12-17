// The privacy policy, shown in the app and published at docs/privacy.html
// (scripts/privacy-page.mjs builds the page from this file, so the two never differ).
export const PRIVACY_UPDATED = '17 December 2026';
export const PRIVACY_URL = 'https://siddhantmallah.github.io/mohitly/privacy.html';
export const SUPPORT_URL = 'https://github.com/siddhantmallah/mohitly/issues';

export const PRIVACY_SUMMARY =
  'Mohitly keeps your diary, photos and health data on your phone. There is no account and no Mohitly server, so the developer never receives them.';

export const PRIVACY: { title: string; body: string[] }[] = [
  {
    title: 'What Mohitly stores',
    body: [
      'What you enter: name, sex, age, height, weight, goals, meals, water, sleep, health readings and lab notes.',
      'Meal photos you take or choose in Snap & Count.',
      'If you connect Health Connect: steps, active calories, heart rate, resting heart rate, sleep, blood oxygen and blood pressure.',
      'The times you opened the app, used only to estimate sleep on nights without a band.',
      'All of it is saved in the app’s private storage on your phone.',
    ],
  },
  {
    title: 'How it is used',
    body: [
      'Only to show you your own diary, charts, scores, suggestions and reports. All of this is worked out on your phone, including recognising dishes in photos.',
      'It is not sold, not used for advertising, and not used to make decisions about you such as credit, insurance or employment.',
    ],
  },
  {
    title: 'Health Connect',
    body: [
      'Mohitly asks to read the seven types listed above and never writes to Health Connect. Each is used for something you see: steps and active calories for your day and calorie budget; heart rate, resting heart rate, blood oxygen and blood pressure for Vitals and readiness; sleep for your sleep score.',
      'Connecting is optional. You can turn off any type, or all of them, in Health Connect settings at any time. The rest of the app keeps working.',
      'Mohitly’s use of information received from Health Connect follows the Health Connect Permissions policy, including its Limited Use requirements.',
    ],
  },
  {
    title: 'Sharing',
    body: [
      'The developer does not receive or share your data.',
      'The menu reader uses Google ML Kit, which reads the text on your phone. Google says ML Kit sends it technical details for diagnostics: the phone’s model and Android version, the app’s version, a random ID for this install, and speed and error measurements. The photo and its text are not on Google’s list of what is sent.',
    ],
  },
  {
    title: 'Backups',
    body: [
      'Mohitly turns off Android’s automatic cloud backup. A backup is made only if you pick a folder in Backup & restore. That file is not encrypted: anyone who can open the folder can read it, and if the folder belongs to a cloud drive, that service stores it under its own policy.',
    ],
  },
  {
    title: 'Keeping and deleting',
    body: [
      'Data stays until you delete it. You can remove single meals, readings and reports, or erase everything in Profile, Privacy. Uninstalling also erases everything in the app. Backup files you made stay in your folder until you delete them.',
    ],
  },
  {
    title: 'Age',
    body: ['Mohitly’s calorie and health formulas are for adults. It is not meant for anyone under 18.'],
  },
  {
    title: 'Changes and contact',
    body: [
      'If this policy changes, the date at the top changes and the new version appears here and on the web page.',
      `Questions or requests: ${SUPPORT_URL}. That page is public, so please do not post health details there.`,
    ],
  },
];

export const MEDICAL_NOTE =
  'Mohitly is not a medical device and does not diagnose, treat, cure or prevent any medical condition. Talk to a doctor before changing your diet, fasting or exercise, above all if you are pregnant or breastfeeding, have a health condition, take medicine, or have had an eating disorder.';
