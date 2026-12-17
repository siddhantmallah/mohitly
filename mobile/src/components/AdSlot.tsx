// One banner in a card, for the free version. Google gets no diary or health details with the request,
// and only ads that aren't chosen by profile are asked for.
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { AD_BANNER_UNIT, ADS, DEMO, SELLS_PRO } from '@/config';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';
import { T } from './ui';

type Lib = typeof import('react-native-google-mobile-ads');
let started: Promise<Lib | null> | null = null;

/** Asks for consent where the law requires it, then starts the ads library. Null means no ads. */
function startAds(): Promise<Lib | null> {
  started ??= (async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only when ads are used
    const lib = require('react-native-google-mobile-ads') as Lib;
    const consent = await lib.AdsConsent.gatherConsent().catch(() => lib.AdsConsent.getConsentInfo());
    if (!consent.canRequestAds && !DEMO) return null;
    await lib.default().setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.PG });
    await lib.default().initialize();
    return lib;
  })().catch(() => { started = null; return null; });
  return started;
}

/** Opens the form to change an earlier ad choice. Null where the law gives no such choice, or without ads. */
export function useAdChoices(): (() => void) | null {
  const { state } = useStore();
  const [lib, setLib] = useState<Lib | null>(null);
  const on = ADS && !DEMO && state.tourDone && !state.pro.active;
  useEffect(() => {
    if (!on) return;
    let gone = false;
    (async () => {
      await startAds();
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only when ads are used
      const l = require('react-native-google-mobile-ads') as Lib;
      const info = await l.AdsConsent.getConsentInfo();
      if (!gone && info.privacyOptionsRequirementStatus === l.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED) setLib(l);
    })().catch(() => {});
    return () => { gone = true; };
  }, [on]);
  return on && lib ? () => { lib.AdsConsent.showPrivacyOptionsForm().catch(() => {}); } : null;
}

export function AdSlot() {
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const [lib, setLib] = useState<Lib | null>(null);
  const [failed, setFailed] = useState(false);
  // Not during the first tour, so a newcomer's first minute isn't an ad.
  const show = ADS && state.onboarded && state.tourDone && !state.pro.active;
  useEffect(() => {
    if (!show) return;
    let gone = false;
    startAds().then((l) => { if (!gone) setLib(l); });
    return () => { gone = true; };
  }, [show]);
  if (!show || !lib || failed) return null;
  const { BannerAd, BannerAdSize, TestIds } = lib;
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 20, overflow: 'hidden', alignItems: 'center', paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 }}>
        <T w="semibold" size={11} color={C.muted}>Advertisement</T>
        {SELLS_PRO && <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/pro' as Href)}><T w="bold" size={11}>Remove ads</T></Pressable>}
      </View>
      <BannerAd unitId={DEMO ? TestIds.ADAPTIVE_BANNER : AD_BANNER_UNIT} size={BannerAdSize.INLINE_ADAPTIVE_BANNER} width={Math.min(width, 560) - 52} maxHeight={120}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
