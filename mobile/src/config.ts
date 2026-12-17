// Switches for the parts that need an account of yours with Google. Each one stays off, and leaves no
// dead buttons in the app, until its value is filled in. store/accounts.md explains where to get them.

/** Test builds only (EXPO_PUBLIC_DEMO=1): a pretend Google account, pretend purchases and Google's
 *  sample ads, so every flow can be tried without real accounts. Never set it for a release. */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';

/** OAuth client ID of type "Web application" from Google Cloud. Turns on Google sign-in. */
export const GOOGLE_WEB_CLIENT_ID: string = '251737152757-i4a62uo33r2u7c1ac13k8gtvb0nahu2d.apps.googleusercontent.com';

/** AdMob banner unit ID (ca-app-pub-.../...). Turns on ads. The app ID goes in app.json. */
export const AD_BANNER_UNIT: string = 'ca-app-pub-2309671102557521/5090417719';

/** Turns on Mohitly Pro: locks the Pro features and sells the subscriptions below. Only switch it on
 *  when both exist in Play Console, or people would meet locks they cannot open. */
export const PRO_ON_SALE = false;
export const PRO_SKUS = { year: 'mohitly_pro_yearly', month: 'mohitly_pro_monthly' } as const;

export const SIGN_IN = DEMO || GOOGLE_WEB_CLIENT_ID !== '';
export const ADS = DEMO || AD_BANNER_UNIT !== '';
export const SELLS_PRO = DEMO || PRO_ON_SALE;
