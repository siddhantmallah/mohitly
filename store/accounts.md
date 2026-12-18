# Accounts Mohitly needs

**Status, 17 December 2026**

| Feature | State |
|---|---|
| Google sign-in | Works in the copy from Play, as reported by the owner. Status **In production** since 17 December 2026: anyone with a Google account can sign in. Google needs no check of the data access. The name is not shown at sign-in until the branding is verified |
| Ads | App, banner and European consent message made, and switched on in the code. AdMob limits ads until the app is in a store and reviewed |
| Play Console | Private draft of Mohitly exists. Store forms saved and a signed build made. Uploaded to a private internal test. 12 testers for 14 days still to do |
| Mohitly Pro | Not set up. Every Pro feature stays free |

Nobody has these changes until the next release is built. Firebase is **not** needed. The steps below are kept for reference.

None of the values below is a password, and all of them end up inside
the app, so they may be in this public repository. Never put a client **secret**, a service account file or a signing key here.

| Feature | What you create | Where it goes |
|---|---|---|
| Google sign-in | 3 OAuth clients in Google Cloud | `GOOGLE_WEB_CLIENT_ID` in `mobile/src/config.ts` |
| Ads | AdMob app and one banner unit | `AD_BANNER_UNIT` in `mobile/src/config.ts`, and the app ID in `mobile/app.json` |
| Mohitly Pro | 2 subscriptions in Play Console | `PRO_ON_SALE = true` in `mobile/src/config.ts` |

## 1. Google sign-in

Menu names are from Google's guides, read on 17 December 2026.

1. https://console.cloud.google.com : create a project called Mohitly and select it.
2. **APIs & Services, Library, Google Drive API, Enable**.
3. **Google Auth Platform, Branding, Get started**: app name Mohitly, your support email, audience **External**, your contact
   email, accept the policy, **Create**.
4. **Data Access, Add or remove scopes**: add `https://www.googleapis.com/auth/drive.appdata`, then **Save**. Google lists it as
   non-sensitive.
5. **Audience, Test users**: add your own Google address.
6. **Clients, Create client**, once for each row:

   | Type | Name | Values |
   |---|---|---|
   | Web application | Mohitly web | No addresses. Its client ID goes into `GOOGLE_WEB_CLIENT_ID`. Leave the secret |
   | Android | Mohitly release | Package `com.mohitly.app`, SHA-1 `E2:E1:81:E8:33:E0:A3:52:9D:94:3A:76:4B:EA:31:5C:75:91:2D:43` |
   | Android | Mohitly test | Package `com.mohitly.app`, SHA-1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
   | Android | Mohitly GitHub APK | Package `com.mohitly.app`, SHA-1 `63:9D:22:FC:BB:EF:DC:66:E8:87:1B:6C:68:9B:AF:10:B6:93:CF:97` |
   | Android | Mohitly test copy | Package `com.mohitly.app.dev`, SHA-1 `63:9D:22:FC:BB:EF:DC:66:E8:87:1B:6C:68:9B:AF:10:B6:93:CF:97` |

   The release SHA-1 is read from the published Mohitly.apk. The test one is the public debug key that local test builds use:
   **delete that client before launch**.
   "Mohitly GitHub APK" (added 18 Dec 2026) is for the Mohitly.apk on GitHub from 1.5.0 on, which is built on this PC and signed
   with the upload key. "Mohitly release" is the Expo key that signed the GitHub APK up to 1.2.2: keep it while people still use those.
   "Mohitly test copy" (added 18 Dec 2026) is for the "Mohitly Test" app built on this PC with `dev.sh`: it has its own
   package name and is signed with the upload key, so neither of the other two Android clients matches it.

Before launch:

- Play Store version: Play signs new apps with its own set of keys, so add one Android client for each (**Protected with Play, App
  signing** in Play Console). All three added on 17 December 2026 as "Mohitly Play (...)":
  - Android 17 and up, classical key: `F2:E4:88:9A:CA:DB:91:BB:95:E1:D4:CB:8E:94:5D:49:98:5C:2E:39`
  - Android 17 and up, post-quantum key: `1A:72:CD:9A:56:A3:33:2B:DB:F4:7D:C3:CD:3B:B5:89:1C:A5:12:74`
  - The third key, which Google's help page says is for Android 16 and below: `80:30:57:C7:CD:AA:4D:27:BB:BD:D5:51:C4:89:DB:67:21:7B:5F:D1`
- Done on 17 December 2026: **Audience, Publish app**. Before that, only listed test users could sign in, for 7 days at a time.
- Under **Branding**, Google requires these for a published app:
  - Home page: https://siddhantmallah.github.io/mohitly/
  - Privacy policy: https://siddhantmallah.github.io/mohitly/privacy.html

  Showing the app's name at sign-in also needs **Branding, Verify branding**, and Google to know the site is yours. Not done yet.
  Adding a logo starts a longer check, so leave it out for now.

"Developer error" or code 10 on the phone means the package name or SHA-1 does not match.

## 2. Ads

1. Open https://admob.google.com, add an Android app, then create one **Banner** ad unit.
2. Put the app ID (it has a `~`) in `mobile/app.json` under `react-native-google-mobile-ads`, in place of Google's sample ID
   `ca-app-pub-3940256099942544~3347511713`. **The app must not be released with the sample ID.**
3. Put the ad unit ID (it has a `/`) in `AD_BANNER_UNIT`.
4. **Privacy & messaging**: create and publish the European consent message for Mohitly, with **Do not consent** on for every
   country. The app shows it where it is required, and then offers **Profile, Ad choices** to change the answer.
5. Never tap your own ads. To check them, use the demo build, which shows Google's sample ads.

## 3. Mohitly Pro

1. In Play Console, set up a payments profile, then **Monetise, Subscriptions**.
2. Create `mohitly_pro_yearly` and `mohitly_pro_monthly`, each with one auto-renewing base plan and your price. The app shows
   the price from Play, so nothing needs changing in the code.
3. Add yourself under **Settings, Licence testing** and buy it once from a test track. Testers are not charged.
4. When both work, set `PRO_ON_SALE = true`. Until then every Pro feature is free for everyone.

Purchases are checked on the phone, not on a server. That is simple and private, but someone determined could bypass it.

## Trying it without any account

`npx eas-cli build -p android --profile demo` makes a test app with a pretend account, pretend purchases and Google's sample ads.
Do not publish that build.
