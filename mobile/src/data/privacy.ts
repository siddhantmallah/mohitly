// The privacy policy, shown in the app and published at docs/privacy.html
// (scripts/privacy-page.mjs builds the page from this file, so the two never differ).
export const PRIVACY_UPDATED = '17 December 2026';
export const PRIVACY_URL = 'https://siddhantmallah.github.io/mohitly/privacy.html';
export const SUPPORT_URL = 'https://github.com/siddhantmallah/mohitly/issues';

export const PRIVACY_SUMMARY =
  'Mohitly keeps your diary, photos and health data on your phone. If you choose to sign in with Google, a copy also goes to your own Google Drive. There is no Mohitly server, so the developer never receives them.';

export const PRIVACY: { title: string; body: string[] }[] = [
  {
    title: 'What Mohitly stores',
    body: [
      'What you enter: name, sex, age, height, weight, waist and body fat, pregnancy or breastfeeding, goals, work and exercise, diet, health conditions, family diabetes, smoking, meals, water, sleep, health readings, lab notes and reminders. Almost all of it is optional.',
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
      'Your diary and health data are not sold, not used for advertising, and not used to make decisions about you such as credit, insurance or employment.',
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
    title: 'Signing in with Google',
    body: [
      'Signing in is optional. If you do, Mohitly receives your name, email address and profile picture from Google and shows them in the app. They are kept on your phone, not sent to the developer.',
      'Your profile, diary, meal photos, readings, sleep, goals and reminders are then copied to a hidden Mohitly folder in your own Google Drive, over an encrypted connection, so they come back when you sign in on another phone. Mohitly can open only that folder and nothing else in your Drive. Google stores it under its own privacy policy.',
      'Signing out removes the diary from the phone and leaves the copy. To delete the copy, use Profile, Account, Delete account and saved copy. Without the app, open Google Drive on the web, Settings, Manage apps, and delete Mohitly’s hidden app data.',
    ],
  },
  {
    title: 'Advertising',
    body: [
      'Versions of Mohitly that show ads use Google AdMob. Ads appear only on the food diary, Today and the weekly report, not on health screens, and Mohitly Pro removes them.',
      'Mohitly asks Google only for ads that are not based on a profile of you, and does not use the phone’s advertising ID. No meal, health or profile detail is passed on. To show ads, count them and prevent fraud, Google’s library itself collects the phone’s IP address (which gives a rough location), taps and views, technical diagnostics and an ID for the app on this phone.',
      'In the European Economic Area, the UK and Switzerland, a message asks for your agreement before any ad is shown. You can change your answer later under Profile, Ad choices.',
    ],
  },
  {
    title: 'Buying Pro',
    body: [
      'Google Play takes the payment. Mohitly learns only whether Pro is active, never your card or bank details. Cancelling is done in Google Play and is separate from deleting your account.',
    ],
  },
  {
    title: 'Reminders',
    body: [
      'Reminders are scheduled on the phone itself and work without a server. They stay off until you turn them on. A reminder you write shows its own words on the lock screen.',
    ],
  },
  {
    title: 'Sharing',
    body: [
      'The developer does not receive, share or sell your data. What Google receives is described above and here.',
      'The menu reader uses Google ML Kit, which reads the text on your phone. Google says ML Kit sends it technical details for diagnostics: the phone’s model and Android version, the app’s version, a random ID for this install, and speed and error measurements. The photo and its text are not on Google’s list of what is sent.',
    ],
  },
  {
    title: 'Backups',
    body: [
      'Mohitly turns off Android’s automatic cloud backup. A backup is made only if you pick a folder in Backup & restore. The backup file in that folder is not encrypted: anyone who can open the folder can read it, and if the folder belongs to a cloud drive, that service stores it under its own policy.',
    ],
  },
  {
    title: 'Keeping and deleting',
    body: [
      'Data stays until you delete it. You can remove single meals, readings and reports, or erase everything in Profile, Privacy, which also deletes the copy in your Google Drive if you are signed in. Uninstalling erases everything in the app, but not that copy. Backup files you made stay in your folder until you delete them.',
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
