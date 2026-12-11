# Mohitly

Calorie, nutrition, sleep and health-records app with photo-based calorie counting and wearable sync. UI direction: **Bento Lime**.

## Download (Android)

**[Download the latest APK](https://github.com/siddhantmallah/mohitly/releases/latest)** from the Releases page, open it on your
phone and allow installing from your browser or file manager when Android asks. Android 8 or later, 64-bit phones.

No account, no internet: everything stays on your phone.

## What it does

- **Snap & Count**: photograph a plate; the dishes are recognised on the phone and counted from the Indian Nutrient Databank.
- **Food diary**: 1,100+ Indian foods and proteins, meal targets, a detail page per meal with time-of-day advice.
- **Sleep**: nights from your band (stages, heart rate, oxygen) or, without a band, estimated from when your phone
  goes still; a sleep score, stage chart, weekly averages, sleep owed and plain-language notes.
- **Vitals and lab reports**: blood pressure, heart rate, oxygen, sugar, weight and BMI, with trends.
- **Wearables**: Amazfit (Zepp), Samsung, Fitbit/Pixel, Huawei and others through Health Connect.
- **Reports**: week, month and year summaries with day-by-day logs.
- **Achievements**: badges, points, levels and unlockable colours.
- **Backup**: copies your diary and photos to a folder you pick, which survives uninstalling; restore after reinstalling.

```
mobile/      Expo (SDK 58) app: Today, Food diary, Snap & Count, Health records, Devices
ai-server/   Python tools that build the app's food list and its on-phone food model
```

The app works fully offline: no account, no server, no internet. Everything is stored on the phone.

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

It prints an install link to share. Building on this PC fails on Windows' 260-character path limit.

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

Everything is stored on the device (AsyncStorage). Backup & restore writes `mohitly-backup.json` and a
`mohitly-photos` folder to a folder the user picks. Before a public launch, add consent screens for health
data (DPDP Act in India).

`ai-server/data/INDB.xlsx` and the USDA CSVs are not in the repository; download them from their publishers
to rebuild the food list.
