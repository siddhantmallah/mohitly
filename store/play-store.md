# Mohitly on Google Play

Everything for Play Console, checked against its forms on 17 December 2026. Images are in this folder.

This page describes the app as it is now: Google sign-in and ads **on**, Mohitly Pro **off** (see [accounts.md](accounts.md)).
When Pro is switched on, also use **When Pro goes on sale** at the end.

**Saved in Play Console, nothing sent for review (17 December 2026), all setup steps done:** Privacy policy, Ads, Sign in details,
Content rating, Target audience, Data safety, Advertising ID, Government apps, Financial features, Health apps, the category with contact
details, and the store listing. Before sending it for review: an answer on the account type, written permission for the food data,
and a closed test with 12 testers. Google sign-in is published.

**Decide first**

1. **Account type.** Google says "health apps, such as medical apps" need an organisation account. This account is personal. Ask
   Play support, and list the medical features below in the question.
2. **Health form.** Google says to declare every health feature in the app. Mohitly's medical ones are blood sugar and blood
   pressure readings with reference ranges, lab report notes, health conditions in the profile, a diabetes risk score, and
   reminders people can use for medicine. They are declared. If Play says a personal account is not enough,
   move to an organisation account, or take them out of the Play version and change the form.

## Store listing

**App name** (30 characters max)

Mohitly: Indian Calorie Diary

**Short description** (80 characters max)

Count calories in Indian food by photo. Sleep, vitals, goals and reminders.

**Full description** (4,000 characters max)

Mohitly counts calories the way India eats: katoris, rotis, plates and cups of chai, not cups of kale.

Photograph your plate and Mohitly suggests the dishes and their calories, protein, carbs and fat. Or search more than 1,100 Indian dishes and everyday foods. You check the dishes and set the portions, so the final count is yours.

EAT
• Snap & Count: recognises about 100 common Indian dishes, on the phone
• Your usual: log the meals you often have in one tap
• What to eat next: a plate that fits the calories and protein you have left
• Menu helper: photograph a restaurant menu and see which dishes fit today
• Portion guide: what a katori, a roti and a ladle hold
• Chai and sugar: added sugar and caffeine through the day

REACH YOUR GOAL
• A daily plan from your body, work and workouts, with BMI on the Indian ranges
• Body report: what your numbers say and what to change first
• Reminders for meals, water, weigh-ins and your own
• Weekly check-in: compares what you ate with your weigh-ins and corrects your plan
• Calorie bank: save a little each day for a wedding or festival
• Fasting timer: Navratri, Ekadashi, Ramadan, 16:8 and more

KNOW YOUR BODY
• Steps, heart rate, sleep, blood oxygen and blood pressure from your band, through Health Connect
• Sleep score and morning readiness
• A place for blood sugar, weight and lab reports
• Weekly, monthly and yearly reports

PRIVATE
• No account needed. Sign in with Google only if you want your diary back on a new phone
• That copy goes to your own Google Drive, never to us
• Your health data is never used for ads
• Make your own backup to a folder you choose, or erase everything in one tap

Mohitly is free, with a few ads. No ad is shown on a health screen.

Band data needs Health Connect and an app from your band that shares with it, such as Zepp for Amazfit, Samsung Health or Fitbit. What is shared depends on that app.

Calories are estimates. Recipes, oil and portions vary, so use them as a guide.

Mohitly is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is for adults. Please consult a healthcare professional before changing your diet, fasting or exercise, or for any medical advice, diagnosis or treatment.

**Category:** Health & Fitness
**Tags:** Calorie counter, Nutrition
**Contact email:** set in Play Console; Google shows it publicly. Website: https://siddhantmallah.github.io/mohitly/
**Privacy policy:** https://siddhantmallah.github.io/mohitly/privacy.html

## Images

| Play Console field | File |
|---|---|
| App icon, 512 × 512 | `icon-512.png` |
| Feature graphic, 1024 × 500 | `feature-1024x500.png` |
| Phone screenshots, 1080 × 1920 | `phone-1.png` to `phone-8.png` |

AI asset declaration: "Don't label assets". The graphics are plain shapes and real app screens drawn by code, the food photos are real,
and no image generator was used. Answer it again if that changes.

All screenshots use made-up data. Remade on 17 December 2026 from version 1.4.0.

## App content

| Form | Answer |
|---|---|
| Privacy policy | https://siddhantmallah.github.io/mohitly/privacy.html |
| Ads | Yes, the app contains ads |
| Sign in details | **No**, nothing is restricted: no account is required and nothing is paid. If a reviewer asks about the optional Google sign-in, send the text below |
| Content rating | Type: an app that is not a game, social app or browser. Medicine, alcohol and tobacco: mentioned, rarely (health tips, the smoking question, medicine reminders). No violence, sexual content, strong language, illegal drugs, gambling, contact between users, location sharing or digital purchases. Result: Everyone in North America ("Alcohol and Tobacco Reference"), PEGI 3, all ages or 3+ elsewhere. Redo it if any of this changes |
| Target audience | 18 and over only, with "Restrict users that Google has determined to be minors" on |
| Advertising ID | No. The app removes that permission |
| Government app | No |
| Financial features | My app doesn't provide any financial features |
| Health apps | See below |

Text for reviewers:

> No account is needed. On the sign-in screen tap "Continue without an account"; everything works that way except the
> optional backup: signing in with Google only keeps a copy of the diary in the person's own Google Drive. Nothing in the app is
> paid. Steps, sleep and heart data appear only if Health Connect on the phone has data.

Google sign-in has been open to everyone since 17 December 2026.

## Data safety

Play counts data as collected when it leaves the phone, whoever receives it. With sign-in on, the diary is copied to the person's
own Google Drive. Google's help page may exempt uploads to a person's own cloud account, but Mohitly itself makes and reads that copy,
so the cautious answer is to declare it. Google's libraries are declared too:
[ads](https://developers.google.com/admob/android/privacy/play-data-disclosure) and
[ML Kit](https://developers.google.com/ml-kit/android-data-disclosure). Read both pages again before submitting; they change.

| Question | Answer |
|---|---|
| Does the app collect or share any of the required data types? | Yes |
| Encrypted in transit? | Yes |
| Account creation | The app lets people sign in with Google. Deletion: in the app under Profile, Account. Method: **OAuth**. Delete account URL: https://siddhantmallah.github.io/mohitly/delete.html |
| Can users ask for their data to be deleted? | Yes, URL https://siddhantmallah.github.io/mohitly/delete.html#data . It covers the diary and its copy. The figures Google's libraries collect are Google's and the app cannot delete them |
| Personal info: Name, Email address, User IDs | Collected, not shared, optional. Purpose: App functionality, Account management |
| Personal info: Other info (age, sex) | Collected, not shared, optional. Purpose: App functionality (the copy in the person's Drive) |
| Health and fitness: Health info, Fitness info | Collected, not shared, optional. Purpose: App functionality (the copy in the person's Drive). **Never** tick Advertising |
| Photos | Collected, not shared, optional. Purpose: App functionality (same copy) |
| App activity: Other user-generated content (meals, goals, own reminders, notes) | Collected, not shared, optional. Purpose: App functionality (same copy) |
| Location: Approximate location | Collected and shared (ads, from the IP address). Purpose: Advertising, Analytics, Fraud prevention |
| App activity: App interactions | Collected and shared (ads). Same purposes |
| App info and performance: Crash logs, Diagnostics | Collected and shared (ads), collected (ML Kit). Same purposes |
| Device or other IDs | Collected and shared (ads: app set ID), collected (ML Kit: a random ID for each install). Same purposes |

The app blocks the advertising ID permission, so in **App content, Advertising ID** answer **No**.

## Health apps declaration

Google's rule is to declare all health features, not only the main purpose
([help page](https://support.google.com/googleplay/android-developer/answer/14738291)).

| Box in the form | Tick | Because |
|---|---|---|
| Activity and fitness | Yes | Steps, active calories, heart rate, weight |
| Nutrition and weight management | Yes | The food diary and the calorie plan |
| Sleep management | Yes | Sleep stages and score |
| Diseases and conditions management | Yes | Blood sugar, blood pressure, lab reports, conditions in the profile, diabetes risk score |
| Medication and treatment management | Yes, to be safe | Own reminders, which the app suggests for medicine. Google's wording includes medication reminders |
| Medical device apps | No | Not a regulated medical device |
| Clinical decision support, research, the rest | No | Not for professionals and not a study |

The two medical boxes may bring the organisation-account rule into play. Leaving them out while the features are in the app would be
an untrue declaration.

Reason for each Health Connect type (all read-only):

| Type | What the user sees |
|---|---|
| Steps | The day's steps and weekly step chart on Today and Devices |
| Active calories burned | Burned calories on Today; calories beyond the person's activity level are added to that day's food budget |
| Heart rate | The heart-rate chart for the day in Vitals, and the average during sleep |
| Resting heart rate | The resting heart rate tile and the morning readiness score |
| Sleep | Sleep stages, sleep score and morning readiness |
| Oxygen saturation | The blood oxygen tile in Vitals, and oxygen during the night in Sleep |
| Blood pressure | The blood pressure tile and its reference-range word in Vitals |

Data is read only after the person taps Connect, sees what is read and why, and allows it in Health Connect. Nothing is
written to Health Connect. Health data leaves the phone only if the person signs in, and then only to their own Google Drive. It is
never used for ads, and no ad is shown on a health screen.

## Permissions in the app

| Permission | Why |
|---|---|
| Camera | Photograph a meal or a menu |
| Health Connect (7 read permissions) | Listed above |
| Internet | Google sign-in and the Drive copy, ads, purchases, opening links, ML Kit's technical data |
| Notifications | Reminders, asked for only when the person turns them on |
| Alarms and reminders (exact alarms) | Optional. Shows reminders on the minute, for example for medicine. Off until the person allows it in the phone's settings |
| Run at startup | Puts reminders back after the phone restarts |
| Billing | Mohitly Pro |
| Vibrate | Small taps when buttons are pressed |
| Storage (Android 12 and older only) | Saving the menu photo before reading it |

## Steps in Play Console

1. The developer account exists (personal) and so does a private draft of Mohitly. Open questions:
   - Account type: see **Decide first**. The rule:
     https://support.google.com/googleplay/android-developer/answer/13634885
   - A personal account must first run a closed test with at least 12 people who stay opted in for 14 days in a row:
     https://support.google.com/googleplay/android-developer/answer/14151465
2. Fill in the store listing and app content from this page.
3. App signing: the GitHub version is signed with the key in the Expo account. If Google makes a new key, people who
   installed from GitHub must uninstall before they can use the Play version, and would need a backup first. To avoid that,
   pick "Use a different key" and upload the existing one. This can't be changed easily after the first release.
4. Upload the `.aab` file to a closed test, add testers, and start.
5. After 14 days, apply for production.

## Before production

- **Food data licence.** Most dishes come from the Indian Nutrient Databank (INDB). Its repository has no licence, so ask
  the authors for written permission to use it in an app. The USDA foods are public domain.
  - For us: the [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC11277795/) (CC BY 4.0) says the databank "can be used by researchers,
    the government, and the private and third sectors". It does not give the data file a licence or mention apps.
  - Still open: the figures are calculated from ICMR-NIN's Indian Food Composition Tables, which must be requested from NIN. Ask the
    authors whether NIN's permission is needed too. Some ingredients come from the UK's CoFID tables: check what credit those need.
  - Write to the corresponding author (Aswathy Vijayakumar, address in the paper), copying Lindsay Jaacks. Two other apps asked on
    GitHub in August and November 2026 and had no reply there by 17 December 2026.

### Health data permissions (asked after the upload, saved 17 December 2026)

One answer for each reading Mohitly takes from Health Connect. Read only; connecting is optional.

**READ_ACTIVE_CALORIES_BURNED**

Shows calories burned today next to calories eaten. If someone burns clearly more than their daily plan already assumes, Mohitly raises that day's calorie budget to match. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_STEPS**

Shows today's steps against a daily goal, the week's steps, and averages in weekly, monthly and yearly reports. Steps also feed the body report and the morning readiness score. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_SLEEP**

Shows last night's sleep, its stages and a sleep score, with the week's nights side by side. Sleep is also part of the morning readiness score. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_BLOOD_PRESSURE**

Shows the latest blood pressure reading and where it falls against standard ranges, so people don't have to type it in. The body report shows the average of recent readings. Mohitly does not diagnose and tells people to show a doctor high readings. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_HEART_RATE**

Shows today's heart rate and its average, and the lowest and average heart rate during sleep. If there is no resting heart rate, the lowest rate during sleep is used in the morning readiness score. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_OXYGEN_SATURATION**

Shows the latest blood oxygen reading, and the overnight average in the sleep details, with a note when it is low. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

**READ_RESTING_HEART_RATE**

Shows resting heart rate and compares it with the person's own usual level. A clear rise lowers the morning readiness score and suggests an easier day. The data stays on the phone, plus the person's own Google Drive if they choose to sign in, or a backup they save to a folder they pick. It is never used for ads, sold or sent to the developer.

## The signed version for Play

`release/mohitly-1.4.0-10400.aab`, built on this PC on 17 December 2026 (not in git). Version 1.4.0, version code 10400; every upload
needs a higher code. Download about 127 MB, 64-bit ARM phones only, Android 8 and up.

- Signed with a new **upload key** made for Play, kept outside the repository. SHA-1
  `63:9D:22:FC:BB:EF:DC:66:E8:87:1B:6C:68:9B:AF:10:B6:93:CF:97`. Expo has a different key, so Play will refuse a build from Expo
  unless Expo is given this one.
- Uploaded on 17 December 2026 to **internal testing**, with the owner as the only tester. Join link, for listed testers only:
  https://play.google.com/apps/internaltest/4700922550170783566
- Version 1.5.0 (code 10500, `release/mohitly-1.5.0-10500.aab`) replaced it on **internal testing** on 18 December 2026: the new
  look, the speed fixes, the live dial and the new icon. Still the owner as the only tester.
- The **GitHub download** (`Mohitly.apk`, release v1.5.0, 18 December 2026) is now also built on this PC and signed with the upload
  key, 64-bit ARM only. Up to 1.2.2 it was built and signed by Expo, so 1.2.2 can't be updated in place: it must be uninstalled first.
  Keep signing the GitHub APK with the upload key from now on, or the same break happens again.
- Google made the app signing keys. Each SHA-1 needs its own Android client in Google Cloud ([accounts.md](accounts.md)), or sign-in
  fails in the copy from Play. Added on 17 December 2026; the owner reports that sign-in works in the Play copy.
- The upload added a page to the health form, answered above.

## Question for Play support

> I have a personal developer account and want to publish Mohitly (com.mohitly.app), a calorie counter and food diary for adults.
> It also reads steps, heart rate, sleep, blood oxygen and blood pressure from Health Connect (read only), and lets people note
> blood sugar, blood pressure, lab results and health conditions, see a diabetes risk score from a published questionnaire, and set
> their own reminders, for example for medicine. It is not a medical device, does not diagnose or treat, and is not for
> healthcare professionals. Does this app need an organisation account, or can I publish it from my personal account?

**Sent on 17 December 2026** through Play Console, Help. Google says it answers by email within 2 business days, sometimes longer.

Google's AI assistant answered first, with a warning that it can make mistakes: an app that is only health and fitness may stay on a
personal account, but condition management, the risk score and lab tracking need an organisation account.

What Google's help pages say, read the same day:

- "Health apps, such as Medical apps and Human Subjects Research apps" must be published by an organisation
  ([requirements](https://support.google.com/googleplay/android-developer/answer/10788890)).
- The form lists "Diseases and Conditions Management" and "Medication and Treatment Management", both ticked for Mohitly, under
  Medical ([form help](https://support.google.com/googleplay/android-developer/answer/14738291)).
- An organisation account needs a D-U-N-S number, and a phone number and website for the organisation
  ([details](https://support.google.com/googleplay/android-developer/answer/13628312)).
- An app can move to another account with its users and ratings, but test groups do not move
  ([transfer](https://support.google.com/googleplay/android-developer/answer/6230247)). So settle this before the 12-tester test.

Two ways forward if support agrees: an organisation account, or a Play version without the medical features (the form must then be
changed to match).

## When Pro goes on sale

- Description: mark Menu helper and Calorie bank "(Pro)", change the reports line to "Weekly reports, and monthly and yearly ones with
  Pro", and replace the "Mohitly is free" line with:

  > Mohitly is free with a few ads. Mohitly Pro is an optional subscription, monthly or yearly, that removes ads and adds Your
  > patterns, Future you, Menu helper, Calorie bank, and monthly and yearly reports. It renews until you cancel in Google Play.
- Sign in details: give reviewers a licence tester account or a promo code for Pro.
- Content rating: answer Yes to digital purchases.
- Data safety, Purchase history: check Play's help. Google Play takes the payment and the app only reads whether Pro is active.
