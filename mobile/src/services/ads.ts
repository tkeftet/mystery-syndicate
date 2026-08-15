import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { track, AnalyticsEvent } from "./analytics";

/**
 * react-native-google-mobile-ads is a native module absent from Expo Go. Under
 * the new architecture, even `require()`-ing it evaluates a TurboModule spec
 * that throws an uncatchable "RNGoogleMobileAdsModule could not be found"
 * invariant. So in Expo Go we skip loading it entirely (ads simply no-op).
 */
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Best-effort placement label parsed from customData ({type:"..."}). */
function adPlacement(customData?: string): string {
  if (!customData) return "unknown";
  try {
    return JSON.parse(customData)?.type ?? "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Rewarded-ad helper (Google AdMob via react-native-google-mobile-ads).
 *
 * Only opt-in rewarded ads are used — no banners/interstitials. Requires a
 * development/production build that includes the native module; in Expo Go or a
 * build made before this package was added, the helpers no-op (resolve false)
 * instead of crashing, thanks to the lazy require below.
 *
 * Uses Google TEST ad units in dev. For production, set the real AdMob rewarded
 * ad unit IDs in REWARDED_AD_UNIT_ID and the app IDs in app.json.
 */

declare const __DEV__: boolean;

function loadAdsModule(): any | null {
  if (isExpoGo) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("react-native-google-mobile-ads");
  } catch {
    return null;
  }
}

// Real AdMob ad unit IDs (used only in production builds; dev always uses
// Google's TestIds below). iOS not set up yet → falls back to a test ad.
const REWARDED_AD_UNIT_ID: string | undefined = Platform.select({
  android: "ca-app-pub-4852018051700634/9595557050",
  ios: undefined,
});

// Real AdMob ad units (publisher ca-app-pub-4852018051700634). __DEV__ builds
// always use Google TestIds regardless; these are used only in production.
// iOS not set up yet → falls back to a test ad.
const BANNER_AD_UNIT_ID: string | undefined = Platform.select({
  android: "ca-app-pub-4852018051700634/2294076094",
  ios: undefined,
});
const INTERSTITIAL_AD_UNIT_ID: string | undefined = Platform.select({
  android: "ca-app-pub-4852018051700634/2401887306",
  ios: undefined,
});

let initialized = false;

/**
 * Google UMP (User Messaging Platform) consent — GDPR/EEA requirement.
 *
 * Requests the latest consent info and shows the consent form only when required
 * (EEA users with a form configured in the AdMob "Privacy & messaging" console).
 * Best-effort: any failure is swallowed so the app never blocks on it. Returns
 * whether ads may be requested (true outside the EEA / after consent).
 */
async function gatherConsent(ads: any): Promise<boolean> {
  try {
    const { AdsConsent } = ads;
    if (!AdsConsent?.requestInfoUpdate) return true;
    await AdsConsent.requestInfoUpdate();
    // Shows the form if required; resolves immediately otherwise.
    await AdsConsent.loadAndShowConsentFormIfRequired?.();
    const info = await AdsConsent.getConsentInfo?.();
    // `canRequestAds` is undefined on older lib versions → default to allowed.
    return info?.canRequestAds ?? true;
  } catch (err) {
    console.warn("UMP consent flow failed:", err);
    return true; // never block ads/app on a consent error
  }
}

export async function initializeAds(): Promise<void> {
  if (initialized) return;
  const ads = loadAdsModule();
  if (!ads) return;
  try {
    // 1) Gather GDPR consent BEFORE initializing the SDK.
    await gatherConsent(ads);
    // 2) Initialize the Mobile Ads SDK (serves personalized or non-personalized
    //    ads per the consent the user gave).
    await ads.default().initialize();
    initialized = true;
    // 3) Warm up the first interstitial so it can show instantly at a break.
    preloadInterstitial();
  } catch (err) {
    console.warn("Ads init failed:", err);
  }
}

/**
 * Re-open the consent / privacy options form so users can change their choice.
 * Wire this to a "Manage ad privacy" button in Settings — Google requires an
 * always-available way to revisit consent for EEA users.
 */
export async function showAdPrivacyOptions(): Promise<void> {
  const ads = loadAdsModule();
  if (!ads) return;
  try {
    await ads.AdsConsent?.showPrivacyOptionsForm?.();
  } catch (err) {
    console.warn("Privacy options form failed:", err);
  }
}

export interface RewardedAdOptions {
  /** App user id, forwarded to the AdMob SSV callback as `user_id`. */
  userId?: string;
  /** Arbitrary string (we send JSON), forwarded to SSV as `custom_data`. */
  customData?: string;
}

/**
 * Loads and shows a rewarded ad. Resolves `true` only if the user watched it
 * through and earned the reward, `false` otherwise (closed early, error, or no
 * native module).
 *
 * The actual in-game reward is NOT granted here — it is granted server-side when
 * AdMob calls our SSV endpoint (verified). `userId`/`customData` are attached so
 * the backend knows who to reward and for what. The caller should, on `true`,
 * reconcile state from the server (the reward arrives asynchronously).
 */
export function showRewardedAd(
  options: RewardedAdOptions = {},
): Promise<boolean> {
  const ads = loadAdsModule();
  if (!ads) {
    console.warn(
      "Ads unavailable — rebuild the dev client to include the ads module.",
    );
    return Promise.resolve(false);
  }

  const { RewardedAd, RewardedAdEventType, AdEventType, TestIds } = ads;
  const unitId = __DEV__
    ? TestIds.REWARDED
    : REWARDED_AD_UNIT_ID ?? TestIds.REWARDED;

  const placement = adPlacement(options.customData);
  track(AnalyticsEvent.AD_REQUESTED, { placement });

  return new Promise((resolve) => {
    const rewarded = RewardedAd.createForAdRequest(unitId, {
      // Personalization is governed by the UMP consent gathered at init — the
      // SDK auto-serves non-personalized ads when the user hasn't consented.
      serverSideVerificationOptions: {
        userId: options.userId,
        customData: options.customData,
      },
    });

    let earned = false;
    const subs: Array<() => void> = [];
    const cleanup = () => subs.forEach((unsub) => unsub());

    subs.push(
      rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
        rewarded.show().catch(() => {
          cleanup();
          resolve(false);
        });
      }),
    );
    subs.push(
      rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
    );
    subs.push(
      rewarded.addAdEventListener(AdEventType.CLOSED, () => {
        track(
          earned ? AnalyticsEvent.AD_COMPLETED : AnalyticsEvent.AD_FAILED,
          { placement, reason: earned ? undefined : "closed_early" },
        );
        cleanup();
        resolve(earned);
      }),
    );
    subs.push(
      rewarded.addAdEventListener(AdEventType.ERROR, (err: unknown) => {
        console.warn("Rewarded ad error:", err);
        track(AnalyticsEvent.AD_FAILED, { placement, reason: "error" });
        cleanup();
        resolve(false);
      }),
    );

    rewarded.load();
  });
}

// ── Interstitial ads ─────────────────────────────────────────────────────────
//
// Shown at natural breaks (e.g. leaving a mystery). Interstitials must be loaded
// before they can be shown, so we keep ONE preloaded ahead of time and show it
// instantly when asked; if none is ready we don't block the user — we just skip
// it and warm up the next one. Every shown ad is followed by a fresh preload.
//
// Frequency cap: to stay AdMob-friendly and not annoy players, an interstitial
// shows at most once per MIN_INTERSTITIAL_INTERVAL_MS — so quick back-to-back
// mysteries don't each trigger an ad. `lastInterstitialAt` starts at app launch
// so the very first mystery of a session is also within the grace window and
// won't be interrupted.
const MIN_INTERSTITIAL_INTERVAL_MS = 4 * 60 * 1000; // 4 minutes
let lastInterstitialAt = Date.now();

let interstitial: any = null;
let interstitialReady = false;
let interstitialSubs: Array<() => void> = [];

function clearInterstitialSubs() {
  interstitialSubs.forEach((unsub) => unsub());
  interstitialSubs = [];
}

/** Create + load the next interstitial (no-op if one is already ready/loading). */
export function preloadInterstitial(): void {
  const ads = loadAdsModule();
  if (!ads) return;
  if (interstitial) return; // one already loaded or in flight
  const { InterstitialAd, AdEventType, TestIds } = ads;
  const unitId = __DEV__
    ? TestIds.INTERSTITIAL
    : INTERSTITIAL_AD_UNIT_ID ?? TestIds.INTERSTITIAL;

  const ad = InterstitialAd.createForAdRequest(unitId);
  interstitial = ad;
  interstitialReady = false;
  interstitialSubs.push(
    ad.addAdEventListener(AdEventType.LOADED, () => {
      interstitialReady = true;
    }),
  );
  interstitialSubs.push(
    ad.addAdEventListener(AdEventType.ERROR, (err: unknown) => {
      console.warn("Interstitial load error:", err);
      clearInterstitialSubs();
      interstitial = null;
      interstitialReady = false;
    }),
  );
  ad.load();
}

/**
 * Show the preloaded interstitial if one is ready. Resolves `true` if an ad was
 * shown (closed), `false` otherwise (none ready / error). Never blocks: if no ad
 * is ready it resolves immediately and preloads one for next time. A fresh
 * interstitial is always preloaded after a show.
 */
export function showInterstitialAd(placement = "interstitial"): Promise<boolean> {
  const ads = loadAdsModule();
  if (!ads) return Promise.resolve(false);
  const { AdEventType } = ads;

  // Frequency cap — skip if we showed one too recently (keep the preloaded ad).
  if (Date.now() - lastInterstitialAt < MIN_INTERSTITIAL_INTERVAL_MS) {
    return Promise.resolve(false);
  }

  if (!interstitial || !interstitialReady) {
    // Not ready yet — don't make the user wait; warm one up for next time.
    preloadInterstitial();
    return Promise.resolve(false);
  }

  lastInterstitialAt = Date.now();
  track(AnalyticsEvent.AD_REQUESTED, { placement });

  return new Promise((resolve) => {
    const ad = interstitial;
    let settled = false;
    const done = (shown: boolean) => {
      if (settled) return;
      settled = true;
      clearInterstitialSubs();
      interstitial = null;
      interstitialReady = false;
      preloadInterstitial(); // ready the next one
      track(shown ? AnalyticsEvent.AD_COMPLETED : AnalyticsEvent.AD_FAILED, {
        placement,
      });
      resolve(shown);
    };
    interstitialSubs.push(
      ad.addAdEventListener(AdEventType.CLOSED, () => done(true)),
    );
    interstitialSubs.push(
      ad.addAdEventListener(AdEventType.ERROR, () => done(false)),
    );
    ad.show().catch(() => done(false));
  });
}

// ── Banner ads ───────────────────────────────────────────────────────────────

/** The ads native module (or null in Expo Go / non-ads builds). For the banner. */
export function getAdsModule(): any | null {
  return loadAdsModule();
}

/** Banner ad unit id for the current build (real id in prod, TestIds in dev). */
export function getBannerAdUnitId(): string | undefined {
  const ads = loadAdsModule();
  if (!ads) return undefined;
  return __DEV__ ? ads.TestIds.BANNER : BANNER_AD_UNIT_ID ?? ads.TestIds.BANNER;
}
