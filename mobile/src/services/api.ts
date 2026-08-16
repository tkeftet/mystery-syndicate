import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { queryClient } from "./queryClient";
import { getCurrentLanguage } from "../i18n";

// `EXPO_PUBLIC_API_URL` is inlined at build time (from mobile/.env locally, or
// eas.json `build.<profile>.env` for EAS builds). The fallback is the PRODUCTION
// host on purpose: it used to be a dev LAN IP, so a release built without the
// env var would have shipped pointing at someone's laptop — broken everywhere,
// with nothing in the UI to explain why.
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  "https://mysterysyndicate.doomedgamesstudio.com/api/v1";

export const apiClient = axios.create({
  baseURL: API_URL,
  // The API host suspends idle instances and can take 30s+ to wake, and mobile
  // networks are slow to begin with. A 10s timeout turned every first request
  // after an idle period into a failure, which surfaced as a permanently empty
  // Home screen. Queries retry with backoff on top of this (see queryClient).
  timeout: 30_000,
  headers: {
    "Content-Type": "application/json",
    // Bypass ngrok's free-tier HTML interstitial so responses stay JSON.
    // Harmless on non-ngrok hosts (they ignore the unknown header).
    "ngrok-skip-browser-warning": "true",
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("dc_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Tell the API which language to localize case content into. Read per-request
  // so it reflects the user's current choice without recreating the client.
  config.headers["Accept-Language"] = getCurrentLanguage();
  return config;
});

/**
 * Single-flight refresh: if several requests 401 at once (the app fires a few
 * queries on each screen), they all wait on the same refresh call instead of
 * each kicking off their own.
 */
let refreshPromise: Promise<string> | null = null;

/**
 * Marks a refresh failure the session can actually recover from (the server
 * never got to answer). Thrown so the caller can tell "your token is bad, log
 * out" apart from "the network/server hiccuped, keep the session".
 */
class RefreshUnavailableError extends Error {}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = await AsyncStorage.getItem("dc_refresh_token");
  if (!refreshToken) throw new Error("No refresh token");

  // Use the resolved API_URL (not the bare env var, which may be undefined) and
  // a bare axios instance so this call never loops back through this interceptor.
  let data: any;
  try {
    ({ data } = await axios.post(
      `${API_URL}/auth/refresh`,
      { refreshToken },
      { timeout: 30_000, headers: { "ngrok-skip-browser-warning": "true" } },
    ));
  } catch (err) {
    // Only a real rejection from the server (4xx) means the refresh token is
    // dead. A timeout / DNS failure / 5xx from a still-booting server says
    // nothing about the token — logging out there would sign people out just
    // for opening the app on a bad connection.
    const status = (err as AxiosError).response?.status;
    if (typeof status === "number" && status >= 400 && status < 500) throw err;
    throw new RefreshUnavailableError("Refresh unreachable");
  }

  const newAccessToken: string = data.data.accessToken;
  const newRefreshToken: string = data.data.refreshToken;

  await AsyncStorage.setItem("dc_access_token", newAccessToken);
  await AsyncStorage.setItem("dc_refresh_token", newRefreshToken);
  return newAccessToken;
}

let loggingOut = false;

async function forceLogout() {
  // Guard against several failing requests all triggering logout at once.
  if (loggingOut) return;
  loggingOut = true;
  try {
    await AsyncStorage.multiRemove([
      "dc_access_token",
      "dc_refresh_token",
      "dc_user",
    ]);
    // Flag read by the login screen to explain why the user landed there.
    await AsyncStorage.setItem("dc_session_expired", "1");
    queryClient.clear();
    // Imported lazily to avoid a circular import at module load.
    const { useAuthStore } = await import("../features/auth/auth.store");
    await useAuthStore.getState().clearAuth();
  } finally {
    loggingOut = false;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const isAuthError = error.response?.status === 401;

    // Network errors / timeouts have no `response` — they are NOT auth problems,
    // so don't touch the session, just surface the error.
    if (!isAuthError || !original) {
      return Promise.reject(error);
    }

    // We already refreshed once for this request and the server STILL rejects it
    // → the session is unrecoverable. Log out directly.
    if (original._retry) {
      await forceLogout();
      return Promise.reject(error);
    }

    // First 401 for this request: try exactly one refresh.
    original._retry = true;
    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newAccessToken = await refreshPromise;
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(original);
    } catch (refreshError) {
      // The server was unreachable, so we still don't know whether the session
      // is valid. Keep the user signed in and just fail this request — React
      // Query retries it, and the next attempt refreshes again.
      if (refreshError instanceof RefreshUnavailableError) {
        return Promise.reject(error);
      }
      // Refresh token is missing / expired / rejected → can't recover, log out.
      await forceLogout();
      return Promise.reject(error);
    }
  },
);
