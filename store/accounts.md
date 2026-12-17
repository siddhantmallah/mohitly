# Accounts Mohitly needs

Google sign-in, ads and Mohitly Pro are finished in the app but off. Each turns on when you create something with Google and
fill in one value. Firebase is **not** needed.

Do these yourself, signed in to your own Google account. None of the values below is a password, and all of them end up inside
the app, so they may be in this public repository. Never put a client **secret**, a service account file or a signing key here.

| Feature | What you create | Where it goes |
|---|---|---|
| Google sign-in | 3 OAuth clients in Google Cloud | `GOOGLE_WEB_CLIENT_ID` in `mobile/src/config.ts` |
| Ads | AdMob app and one banner unit | `AD_BANNER_UNIT` in `mobile/src/config.ts`, and the app ID in `mobile/app.json` |
| Mohitly Pro | 2 subscriptions in Play Console | `PRO_ON_SALE = true` in `mobile/src/config.ts` |

## 1. Google sign-in

1. Open https://console.cloud.google.com and create a project called Mohitly.
2. **APIs & Services, Library**: turn on **Google Drive API**.
3. **Google Auth Platform** (the consent screen): app name Mohitly, your support email, audience **External**. Under **Data
   access** add the scope `https://www.googleapis.com/auth/drive.appdata`. Link the privacy policy: https://siddhantmallah.github.io/mohitly/privacy.html
4. **Clients**: create
   - one of type **Web application** (no addresses needed). Copy its client ID into `GOOGLE_WEB_CLIENT_ID`. Leave the secret.
   - one of type **Android** for the GitHub version: package `com.mohitly.app`, and the SHA-1 of the Expo signing key
     (`npx eas-cli credentials -p android`, then look for SHA1 Fingerprint).
   - one of type **Android** for the Play version: same package, SHA-1 from Play Console, **App integrity, App signing key**.
     Not needed if both are signed with the same key.
5. While the project is in **Testing**, only the test users you list can sign in. Press **Publish app** before release.

"Developer error" or code 10 on the phone means the package name or SHA-1 does not match.

## 2. Ads

1. Open https://admob.google.com, add an Android app, then create one **Banner** ad unit.
2. Put the app ID (it has a `~`) in `mobile/app.json` under `react-native-google-mobile-ads`, in place of Google's sample ID
   `ca-app-pub-3940256099942544~3347511713`. **The app must not be released with the sample ID.**
3. Put the ad unit ID (it has a `/`) in `AD_BANNER_UNIT`.
4. **Privacy & messaging**: create the European consent message. The app already shows it where it is required.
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
