# Mohitly

A calorie and health app for Indian food. Photograph your plate and get the calories, track sleep and vitals from your band,
and see where your habits are taking you. Works without an account, and your diary stays on your phone.

Website: https://siddhantmallah.github.io/mohitly/

<p align="center">
  <a href="https://github.com/siddhantmallah/mohitly/releases/latest/download/Mohitly.apk"><img src="docs/download-button.svg" alt="Download the app (APK)" width="320"></a>
</p>

<p align="center">
  <img src="docs/screenshots/today.webp" width="200" alt="Today">
  <img src="docs/screenshots/snap-diary.webp" width="200" alt="Food diary">
  <img src="docs/screenshots/records.webp" width="200" alt="Health records">
  <img src="docs/screenshots/today-dark.webp" width="200" alt="Today in dark mode">
</p>

## Download and install (Android)

**On your phone**, tap the **Download the app** button above, or scan this code with the phone's camera:

<img src="docs/download-qr.png" width="150" alt="QR code that downloads Mohitly.apk">

1. The file is called **Mohitly.apk** (about 170 MB). If the browser asks, tap **Download** (Chrome may warn that the file
   could be harmful, because it is not from the Play Store; tap **Download anyway**).
2. Open the downloaded file. Android will ask to allow installs from your browser: tap **Settings**, turn on
   **Allow from this source**, then go back and tap **Install**.
3. If Google Play Protect says the app is unknown, tap **More details** and then **Install anyway**.

**Updating from 1.2.2 or older?** Android will refuse to install 1.5.0 over it, because the app is now signed with a new key.
Uninstall the old Mohitly first, then install the new file. Uninstalling erases the diary kept on the phone, so note down
anything you want to keep. From 1.5.0 on, new versions install over the old one and your diary, records and settings are kept.

Needs Android 8 or later on a 64-bit phone (almost every phone from 2018 on). There is no iPhone version yet.

> On the [Releases page](https://github.com/siddhantmallah/mohitly/releases/latest), download only **Mohitly.apk**.
> The "Source code" files there are for developers and will not install on a phone.

## Screenshots

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/today.webp" width="190"><br>Today | <img src="docs/screenshots/snap-diary.webp" width="190"><br>Food diary | <img src="docs/screenshots/records.webp" width="190"><br>Health records | <img src="docs/screenshots/sleep.webp" width="190"><br>Sleep |
| <img src="docs/screenshots/future.webp" width="190"><br>Future you | <img src="docs/screenshots/menu.webp" width="190"><br>Menu helper | <img src="docs/screenshots/sugar.webp" width="190"><br>Chai & sugar | <img src="docs/screenshots/portions.webp" width="190"><br>Portion sizes |
| <img src="docs/screenshots/readiness.webp" width="190"><br>Morning readiness | <img src="docs/screenshots/fasting.webp" width="190"><br>Fasting | <img src="docs/screenshots/today-dark.webp" width="190"><br>Dark mode | <img src="docs/screenshots/records-dark.webp" width="190"><br>Dark mode |

## What it does

- **Snap & Count**: photograph a plate; the dishes are recognised on the phone and counted from the Indian Nutrient Databank.
- **Food diary**: 1,100+ Indian foods and proteins, meal targets, a detail page per meal with time-of-day advice.
- **Sleep**: nights from your band (stages, heart rate, oxygen) or, without a band, estimated from when your phone
  goes still; a sleep score, stage chart, weekly averages, sleep owed and plain-language notes.
- **Vitals and lab reports**: blood pressure, heart rate, oxygen, sugar, weight and BMI, with trends.
- **Wearables**: Amazfit (Zepp), Samsung, Fitbit/Pixel, Huawei and others through Health Connect.
- **Reports**: week, month and year summaries with day-by-day logs.
- **Achievements**: badges, points, levels and unlockable colours.
- **Body report** (from 1.4): your energy needs, risks and the first things worth changing, with the limits each one is checked against.
- **Reminders** (from 1.4): meals, water, weigh-ins, bed time and your own (medicine, for example). They skip what is already done.
- **Switch watches** (from 1.4): disconnect one and link another without mixing their numbers.
- **Morning readiness**: a score each morning from last night's sleep and resting heart rate, with what to do about it.
- **Your patterns**: what your own log shows, like the days you overeat and the meals you skip.
- **Weekly calorie bank**: save calories on weekdays for a wedding, party or weekend.
- **Fasting**: 16:8, 18:6 and other plans with a live timer and what is happening in your body.
- **Katori guide**: after a snap, set each dish to ½, 1 or 2 katori; a page shows what a katori, roti and ladle hold.
- **Menu helper**: photograph a restaurant menu and see which dishes fit the calories and protein you have left today.
- **Future you**: your weight in 4 and 12 weeks if you keep eating the way you actually do.
- **Chai & sugar meter**: added sugar against the WHO limit, cups of chai and coffee, and caffeine.
- **Dark mode**, a food memories page, and photos of each dish.
- **Backup**: copies your diary and photos to a folder you pick, which survives uninstalling; restore after reinstalling.

```
mobile/      Expo (SDK 58) app: Today, Food diary, Snap & Count, Health records, Devices
ai-server/   Python tools that build the app's food list and its on-phone food model
```

The app works fully offline, with no server of its own. Everything is stored on the phone.

Google sign-in (the diary is copied to the person's own Google Drive) and ads are switched on in the code and arrive with the
next release; sign-in is still limited to test users. Mohitly Pro is built in but switched off, so everything is free. Details:
[store/accounts.md](store/accounts.md). To try them with a pretend account, pretend purchases and
Google's sample ads, build with `npx eas-cli build -p android --profile demo`, or set `EXPO_PUBLIC_DEMO=1`.

## Run it (development)

```powershell
cd mobile
npx expo start
```

Everything except Snap & Count works in Expo Go. Snap & Count runs ONNX Runtime, a native module, so test it in the APK.

Band sync (Health Connect on Android, Apple Health on iOS) needs the full app build, not Expo Go:
connect the phone by USB with USB debugging on, then `npx expo run:android`.

## How Snap & Count works (on the phone)

1. The photo is shrunk to 1280 px and cut into the whole photo plus 9 overlapping tiles.
2. **SigLIP** (`google/siglip-base-patch16-224`, image half only, 8-bit, 99 MB, bundled in
   `mobile/assets/models/`) turns each tile into an embedding with ONNX Runtime.
3. Each embedding is compared with the ~100 dish names in `ai-server/data/dishes.json`, whose text
   embeddings were computed once on a computer and ship in `mobile/src/data/dishModel.json`.
4. Nutrition comes from the **Indian Nutrient Databank (INDB)**. The model never produces calorie
   numbers. Each dish starts at INDB's standard serving; the user adjusts portions or swaps a dish.

To change the dish list, edit `ai-server/data/dishes.json`, then rebuild the phone files:

```powershell
cd ai-server
.venv\Scripts\python scripts\export_phone_model.py
```

`ai-server/app` still holds the older computer version (OWLv2 + SigLIP over HTTP), kept for testing.

## Food list (offline)

Add food searches a list bundled into the app (`mobile/src/data/foods.json`, ~1,150 foods), so it
works without a server: about 1,000 cooked Indian dishes from INDB plus ~130 proteins and basics
(eggs, chicken, fish, paneer, whey, dals, milk and curd, fruit, nuts, grains) from USDA FoodData
Central. Rebuild it with `python ai-server/scripts/build_app_foods.py` after unzipping the USDA SR
Legacy CSVs into `ai-server/data/usda/`.

## Android APK

Built on Expo's servers (EAS), signed with a private key kept in the Expo account:

```powershell
cd mobile
npx eas-cli build -p android --profile preview
```

It prints an install link to share. To build on Windows instead, copy `mobile` to a very short path such as `E:\m` first:
the C++ build fails when paths pass 260 characters.

Everything for Google Play (listing text, images, form answers, steps) is in [store/play-store.md](store/play-store.md).

## Wearables

Bands sync through the phone's health platform. The app reads the merged, de-duplicated totals.

| Brand | Android | iPhone |
|---|---|---|
| Amazfit (Zepp app) | Health Connect | Apple Health |
| Google Pixel Watch / Fitbit | Health Connect | not supported by Fitbit |
| Samsung Galaxy Watch | Health Connect | n/a |
| Huawei | Health Connect where the Huawei Health app offers it | Apple Health |

A direct Huawei Health Kit link (cloud REST API) needs Huawei developer approval. It would be added as a server-side connection.

## Data

The diary is one JSON file in the app's private storage, written to a second file first and then swapped in
(`mobile/src/lib/storage.ts`). Android's automatic cloud backup is off. Backup & restore writes `mohitly-backup.json` and a
`mohitly-photos` folder to a folder the user picks. Privacy policy: [web page](https://siddhantmallah.github.io/mohitly/privacy.html) (docs/privacy.html), built from
`mobile/src/data/privacy.ts` with `node scripts/privacy-page.mjs`.

INDB counts all the frying oil in some recipes as eaten (one samosa came out at 814 kcal). `build_app_foods.py` replaces it
with the oil that kind of food typically soaks up. These are estimates.

`ai-server/data/INDB.xlsx` and the USDA CSVs are not in the repository; download them from their publishers
to rebuild the food list.
