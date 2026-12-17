// Google Play subscriptions for Mohitly Pro. Play is the only judge of who has Pro: the app asks at
// every start and remembers the last answer for when there is no connection.
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { DEMO, PRO_SKUS, SELLS_PRO } from '@/config';
import { useStore } from './store';

export type Plan = { id: 'year' | 'month'; price: string; /** A number, for working out the saving. */ amount?: number; offerToken?: string };

type Iap = typeof import('expo-iap');
let lib: Iap | null = null;
function iap(): Iap {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily on purpose
  lib ??= require('expo-iap') as Iap;
  return lib;
}
const SKUS: string[] = Object.values(PRO_SKUS);
let connection: Promise<unknown> | null = null;
function connect() {
  connection ??= iap().initConnection().catch((e) => { connection = null; throw e; });
  return connection;
}
const proOf = (sku: string | null) => ({ active: !!sku, sku: sku ?? undefined, checkedAt: new Date().toISOString() });

/** The subscription this person has now, or null. Throws when Play can't say. */
async function owned(): Promise<string | null> {
  await connect();
  let sku: string | null = null;
  for (const p of (await iap().getAvailablePurchases()) ?? []) {
    if (!SKUS.includes(p.productId) || p.purchaseState !== 'purchased') continue;
    if ('isSuspendedAndroid' in p && p.isSuspendedAndroid) continue; // the renewal payment failed
    // Play refunds a purchase the app doesn't confirm within three days.
    if ('isAcknowledgedAndroid' in p && p.isAcknowledgedAndroid === false) await iap().finishTransaction({ purchase: p, isConsumable: false });
    sku = p.productId;
  }
  return sku;
}

/** Checks with the store when the app starts. */
export function useProCheck() {
  const { dispatch } = useStore();
  useEffect(() => {
    if (!SELLS_PRO || DEMO) return;
    owned().then((sku) => dispatch({ type: 'pro', pro: proOf(sku) })).catch(() => {});
  }, [dispatch]);
}

const DEMO_PLANS: Plan[] = [{ id: 'year', price: '₹999', amount: 999 }, { id: 'month', price: '₹129', amount: 129 }];

export function useBilling() {
  const { state, dispatch } = useStore();
  const [plans, setPlans] = useState<Plan[] | null>(DEMO ? DEMO_PLANS : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const grant = useCallback((sku: string | null) => dispatch({ type: 'pro', pro: proOf(sku) }), [dispatch]);

  useEffect(() => {
    if (DEMO || !SELLS_PRO) return;
    let gone = false;
    (async () => {
      try {
        await connect();
        const found = ((await iap().fetchProducts({ skus: SKUS, type: 'subs' })) ?? []) as import('expo-iap').ProductSubscription[];
        const list = (['year', 'month'] as const).flatMap((id): Plan[] => {
          const p = found.find((x) => x.id === PRO_SKUS[id]);
          if (!p) return [];
          // The plain plan without an introductory offer, so the price shown is the price that renews.
          const offers = ('subscriptionOffers' in p ? p.subscriptionOffers : null) ?? [];
          const base = offers.find((o) => !o.id || o.id === o.basePlanIdAndroid) ?? offers[0];
          return [{ id, price: base?.displayPrice ?? p.displayPrice, amount: p.price ?? undefined, offerToken: base?.offerTokenAndroid ?? undefined }];
        });
        if (gone) return;
        setPlans(list);
        if (!list.length) setMessage('The plans are not available right now. Please try again later.');
      } catch {
        if (gone) return;
        setPlans([]);
        setMessage('Could not reach Google Play. Check your connection and try again.');
      }
    })();
    const ok = iap().purchaseUpdatedListener((p) => {
      if (!SKUS.includes(p.productId)) return;
      if (p.purchaseState !== 'purchased') { setBusy(false); setMessage('Your payment is pending. Pro switches on when it goes through.'); return; }
      // If confirming fails now, the check at the next start does it again.
      iap().finishTransaction({ purchase: p, isConsumable: false }).catch(() => {}).finally(() => { setBusy(false); grant(p.productId); });
    });
    const bad = iap().purchaseErrorListener((e) => {
      setBusy(false);
      if (e.code !== iap().ErrorCode.UserCancelled) setMessage('The purchase did not go through.');
    });
    return () => { gone = true; ok.remove(); bad.remove(); };
  }, [grant]);

  const buy = useCallback(async (plan: Plan) => {
    setMessage(null);
    setBusy(true);
    const sku = PRO_SKUS[plan.id];
    if (DEMO) { setTimeout(() => { setBusy(false); grant(sku); }, 900); return; }
    try {
      await iap().requestPurchase({ type: 'subs', request: { google: { skus: [sku], subscriptionOffers: plan.offerToken ? [{ sku, offerToken: plan.offerToken }] : undefined }, apple: { sku } } });
    } catch {
      setBusy(false); // the listener above explains what went wrong
    }
  }, [grant]);

  const mine = state.pro.sku;
  const restore = useCallback(async () => {
    setMessage(null);
    setBusy(true);
    try {
      const sku = DEMO ? (mine ?? null) : await owned();
      grant(sku);
      setMessage(sku ? 'Welcome back. Pro is on.' : 'No Pro subscription was found on this Google account.');
    } catch {
      setMessage('Could not reach Google Play. Check your connection and try again.');
    }
    setBusy(false);
  }, [grant, mine]);

  const manage = useCallback(() => {
    if (DEMO) { grant(null); return; } // lets testers go back to free
    Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${mine ?? ''}&package=com.mohitly.app`);
  }, [grant, mine]);

  return { plans, busy, message, buy, restore, manage };
}
