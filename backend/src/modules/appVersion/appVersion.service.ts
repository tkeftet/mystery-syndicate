/**
 * App version gate — lets the server tell an installed app that it is too old.
 *
 * The comparison lives HERE, not in the app, so the rollout policy can change by
 * editing env vars: a shipped client only asks "here is my version, what should
 * I do?". That matters because the one thing you cannot fix in an old build is
 * the old build itself.
 *
 * Fail-safe by design: both thresholds default to "0.0.0", so a deploy that
 * forgets to set them locks NOBODY out. A wrong value here would brick every
 * install at once, which is the most damaging possible mistake in this file.
 */

const ANDROID_PACKAGE = "com.doomedgamesstudio.mysterysyndicate";

export interface VersionVerdict {
  /** Client MUST update — show a blocking popup with no dismiss. */
  updateRequired: boolean;
  /** A newer version exists — show a dismissible nudge. */
  updateAvailable: boolean;
  latestVersion: string;
  minSupportedVersion: string;
  /** Store page to open. Null when unknown for that platform. */
  storeUrl: string | null;
}

/**
 * Compare two dotted numeric versions ("1.7.0" vs "1.10.2").
 * Returns <0 if a<b, 0 if equal, >0 if a>b. Missing/!numeric parts count as 0,
 * so a malformed version can never accidentally read as "newer" and lock a user
 * out — it degrades to 0.0.0, the lowest possible value.
 */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) =>
    String(v ?? "")
      .trim()
      .split(".")
      .map((p) => {
        const n = Number.parseInt(p, 10);
        return Number.isFinite(n) && n >= 0 ? n : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function storeUrlFor(platform: string): string | null {
  if (platform === "android") {
    return (
      process.env.ANDROID_STORE_URL ||
      `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`
    );
  }
  if (platform === "ios") return process.env.IOS_STORE_URL || null;
  return null;
}

export function getVersionVerdict(
  clientVersion: string | undefined,
  platform: string | undefined,
): VersionVerdict {
  const minSupportedVersion = process.env.MIN_SUPPORTED_APP_VERSION || "0.0.0";
  const latestVersion = process.env.LATEST_APP_VERSION || "0.0.0";
  const plat = (platform || "android").toLowerCase();

  // No/garbage version from the client → treat as up to date rather than
  // locking someone out over a value we failed to parse.
  //
  // The shape check matters: `compareVersions` degrades any unparseable part to
  // 0, so a junk string like "!!!" would otherwise read as 0.0.0 — i.e. older
  // than every threshold — and hard-lock that client out of the app. Only a
  // strictly dotted-numeric string is allowed to trigger the gate.
  const raw = typeof clientVersion === "string" ? clientVersion.trim() : "";
  const version = /^\d+(\.\d+)*$/.test(raw) ? raw : "";
  if (!version) {
    return {
      updateRequired: false,
      updateAvailable: false,
      latestVersion,
      minSupportedVersion,
      storeUrl: storeUrlFor(plat),
    };
  }

  return {
    updateRequired: compareVersions(version, minSupportedVersion) < 0,
    updateAvailable: compareVersions(version, latestVersion) < 0,
    latestVersion,
    minSupportedVersion,
    storeUrl: storeUrlFor(plat),
  };
}
