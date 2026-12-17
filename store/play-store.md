# Mohitly on Google Play

Everything to paste into Play Console. Images are in this folder.

## Store listing

**App name** (30 characters max)

Mohitly: Indian Calorie Diary

**Short description** (80 characters max)

Count calories in Indian food by photo. Sleep, vitals and goals. No account.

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
• A daily plan from your age, height, weight and activity, with BMI on the Indian ranges
• Weekly check-in: compares what you ate with your weigh-ins and corrects your plan
• Calorie bank: save a little each day for a wedding or festival
• Fasting timer: Navratri, Ekadashi, Ramadan, 16:8 and more

KNOW YOUR BODY
• Steps, heart rate, sleep, blood oxygen and blood pressure from your band, through Health Connect
• Sleep score and morning readiness
• A place for blood sugar, weight and lab reports
• Weekly, monthly and yearly reports

PRIVATE
• No account and no ads
• Your diary, photos and health data stay on your phone
• Make your own backup to a folder you choose, or erase everything in one tap

Band data needs Health Connect and an app from your band that shares with it, such as Zepp for Amazfit, Samsung Health or Fitbit. What is shared depends on that app.

Calories are estimates. Recipes, oil and portions vary, so use them as a guide.

Mohitly is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It is for adults. Please consult a healthcare professional before changing your diet, fasting or exercise, or for any medical advice, diagnosis or treatment.

**Category:** Health & Fitness
**Tags:** Calorie counter, Nutrition
**Contact email:** yours to choose; Google shows it publicly
**Privacy policy:** https://siddhantmallah.github.io/mohitly/privacy.html

## Images

| Play Console field | File |
|---|---|
| App icon, 512 × 512 | `icon-512.png` |
| Feature graphic, 1024 × 500 | `feature-1024x500.png` |
| Phone screenshots, 1080 × 1920 | `phone-1.png` to `phone-8.png` |

All screenshots use made-up data.

## App content

| Question | Answer |
|---|---|
| Ads | No |
| App access | All of the app works without signing in |
| Target age | 18 and over |
| Content rating | Health/utility app; no violence, sexual content, gambling, or contact between users |
| News app, government app, financial features | No |

## Data safety

The diary, photos and health data never leave the phone, so they are not "collected" in Play's sense. The menu reader
uses Google ML Kit, which does send Google some technical data
([Google's list](https://developers.google.com/ml-kit/android-data-disclosure)), and Play asks apps to declare that too.

| Question | Answer |
|---|---|
| Does the app collect or share any of the required data types? | Yes (ML Kit only) |
| Encrypted in transit? | Yes |
| Can users ask for their data to be deleted? | Read the question with care: everything in the app can be erased in Profile, Privacy, but the ML Kit figures are Google's and the app cannot delete them. "No" is the cautious answer |
| App info and performance: Diagnostics (and Other app performance data) | Collected, not shared. Purpose: Analytics |
| Device or other IDs | Collected, not shared. Purpose: Analytics (a random ID for each install) |
| Health and fitness, Photos, Personal info | Not collected |

## Health apps declaration

Tick: **Nutrition and weight management**, **Activity and fitness**, **Sleep management**. Not a medical device, not a research study.
The names in the form may differ slightly.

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
written to Health Connect, and no health data leaves the phone.

## Permissions in the app

| Permission | Why |
|---|---|
| Camera | Photograph a meal or a menu |
| Health Connect (7 read permissions) | Listed above |
| Internet | Opening links, and ML Kit's technical data |
| Vibrate | Small taps when buttons are pressed |
| Storage (Android 12 and older only) | Saving the menu photo before reading it |

## Steps in Play Console

1. Create the developer account. Google asks for a one-time fee and identity checks.
   - Choose the type with care. Google says health apps "such as medical apps and human subjects research apps" need an
     organisation account, which needs a D-U-N-S number. It does not say whether a calorie and fitness app counts, so ask
     Play support before paying: https://support.google.com/googleplay/android-developer/answer/13634885
   - A personal account must first run a closed test with at least 12 people who stay opted in for 14 days in a row:
     https://support.google.com/googleplay/android-developer/answer/14151465
2. Create the app, then fill in the store listing and app content from this page.
3. App signing: the GitHub version is signed with the key in the Expo account. If Google makes a new key, people who
   installed from GitHub must uninstall before they can use the Play version, and would need a backup first. To avoid that,
   pick "Use a different key" and upload the existing one. This can't be changed easily after the first release.
4. Upload the `.aab` file to a closed test, add testers, and start.
5. After 14 days, apply for production.

## Before production

- **Food data licence.** Most dishes come from the Indian Nutrient Databank (INDB). Its repository has no licence, so ask
  the authors for written permission to use it in an app. The USDA foods are public domain.
