import { Platform, Linking } from "react-native";
import Constants from "expo-constants";
import { apiClient } from "./api";

/**
 * Update gate — asks the backend whether this build is still allowed to run.
 *
 * The app only reports its own version; the *policy* (which versions are too
 * old) lives on the server, so it can change without shipping a new build.
 *
 * Fails OPEN on purpose: any error — offline, server down, cold start, garbage
 * response — resolves to "no update needed". A network blip must never lock a
 * paying player out of the game behind an un-dismissible popup.
 */

export interface UpdateVerdict {
  updateRequired: boolean;
  updateAvailable: boolean;
  latestVersion: string;
  storeUrl: string | null;
}

const NO_UPDATE: UpdateVerdict = {
  updateRequired: false,
  updateAvailable: false,
  latestVersion: "",
  storeUrl: null,
};

/** The version from app.json — what the store shows for this build. */
export function getCurrentAppVersion(): string {
  return Constants.expoConfig?.version ?? "0.0.0";
}

export async function checkForUpdate(): Promise<UpdateVerdict> {
  try {
    const { data } = await apiClient.get("/app/version", {
      params: { platform: Platform.OS, version: getCurrentAppVersion() },
      // Short timeout: this gate sits in front of the whole app, so it must not
      // add the global 30s cold-start budget to a launch. If it's slow we just
      // skip the check this time and ask again next launch.
      timeout: 8000,
    });
    const v = data?.data;
    if (!v || typeof v !== "object") return NO_UPDATE;
    return {
      updateRequired: !!v.updateRequired,
      updateAvailable: !!v.updateAvailable,
      latestVersion: String(v.latestVersion ?? ""),
      storeUrl: typeof v.storeUrl === "string" ? v.storeUrl : null,
    };
  } catch {
    return NO_UPDATE;
  }
}

/**
 * Open the store page for this app. Tries the native `market://` scheme first so
 * Android jumps straight into the Play app, then falls back to the https page
 * (which also covers devices without Play, and the browser).
 */
export async function openStorePage(storeUrl: string | null): Promise<void> {
  const httpsUrl =
    storeUrl ||
    "https://play.google.com/store/apps/details?id=com.doomedgamesstudio.mysterysyndicate";

  if (Platform.OS === "android") {
    const marketUrl = httpsUrl.replace(
      /^https:\/\/play\.google\.com\/store\/apps\/details/,
      "market://details",
    );
    try {
      if (await Linking.canOpenURL(marketUrl)) {
        await Linking.openURL(marketUrl);
        return;
      }
    } catch {
      /* fall through to the https link */
    }
  }

  try {
    await Linking.openURL(httpsUrl);
  } catch {
    /* nothing more we can do — the popup stays up so they can retry */
  }
}
