# Mohitly on Google Play

Everything to paste into Play Console. Images are in this folder.

This page describes the app **with** Google sign-in, ads and Pro switched on (see [accounts.md](accounts.md)). If one of them is
still off at release, remove its lines.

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
• Menu helper (Pro): photograph a restaurant menu and see which dishes fit today
• Portion guide: what a katori, a roti and a ladle hold
• Chai and sugar: added sugar and caffeine through the day

REACH YOUR GOAL
• A daily plan from your body, work and workouts, with BMI on the Indian ranges
• Body report: what your numbers say and what to change first
• Reminders for meals, water, weigh-ins and your own
• Weekly check-in: compares what you ate with your weigh-ins and corrects your plan
• Calorie bank (Pro): save a little each day for a wedding or festival
• Fasting timer: Navratri, Ekadashi, Ramadan, 16:8 and more

KNOW YOUR BODY
• Steps, heart rate, sleep, blood oxygen and blood pressure from your band, through Health Connect
• Sleep score and morning readiness
• A place for blood sugar, weight and lab reports
• Weekly reports, and monthly and yearly ones with Pro

PRIVATE
• No account needed. Sign in with Google only if you want your diary back on a new phone
• That copy goes to your own Google Drive, never to us
• Your health data is never used for ads
• Make your own backup to a folder you choose, or erase everything in one tap

FREE AND PRO
Mohitly is free with a few ads. Mohitly Pro is an optional subscription, monthly or yearly, that removes ads and adds Your patterns, Future you, Menu helper, Calorie bank, and monthly and yearly reports. It renews until you cancel in Google Play.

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
| Ads | Yes |
| App access | All free features work without signing in. For Pro, give reviewers a licence tester account or a promo code |
| Target age | 18 and over |
| Content rating | Health/utility app; no violence, sexual content, gambling, or contact between users |
| News app, government app, financial features | No |

## Data safety

Play counts data as collected when it leaves the phone, whoever receives it. With sign-in on, the diary is copied to the person's
own Google Drive, so the cautious answer is to declare it. Google's libraries are declared too:
[ads](https://developers.google.com/admob/android/privacy/play-data-disclosure) and
[ML Kit](https://developers.google.com/ml-kit/android-data-disclosure). Read both pages again before submitting; they change.

| Question | Answer |
|---|---|
| Does the app collect or share any of the required data types? | Yes |
| Encrypted in transit? | Yes |
| Account creation | The app lets people sign in with Google. Deletion: in the app under Profile, Account. Web link for deletion: the privacy policy page, which explains how to delete the Drive copy without the app |
| Can users ask for their data to be deleted? | Yes for the diary and its copy (Profile, Account and Profile, Privacy). The figures Google's libraries collect are Google's and the app cannot delete them |
| Personal info: Name, Email address, User IDs | Collected, not shared, optional. Purpose: App functionality, Account management |
| Health and fitness: Health info, Fitness info | Collected, not shared, optional. Purpose: App functionality (the copy in the person's Drive). **Never** tick Advertising |
| Photos | Collected, not shared, optional. Purpose: App functionality (same copy) |
| Financial info: Purchase history | Check with Play's help: Google Play takes the payment and the app only reads whether Pro is active |
| Location: Approximate location | Collected and shared (ads, from the IP address). Purpose: Advertising, Analytics, Fraud prevention |
| App activity: App interactions | Collected and shared (ads). Same purposes |
| App info and performance: Crash logs, Diagnostics | Collected and shared (ads), collected (ML Kit). Same purposes |
| Device or other IDs | Collected and shared (ads: app set ID), collected (ML Kit: a random ID for each install). Same purposes |

The app blocks the advertising ID permission, so in **App content, Advertising ID** answer **No**.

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
