import { AppState, type AppStateStatus } from "react-native";
import { QueryClient, focusManager } from "@tanstack/react-query";

/**
 * React Query's "window focus" refetching is a WEB concept — it listens for
 * `visibilitychange`/`focus` on `document`, which does not exist in React
 * Native. Without this bridge `refetchOnWindowFocus` silently never fires, so a
 * query that failed at launch (cold backend, flaky network, expired token) stays
 * in its error state forever and the screen keeps showing an empty/loading UI
 * until the user pull-to-refreshes by hand.
 *
 * Bridging it to `AppState` makes "app returned to the foreground" the focus
 * event, which is the closest native equivalent and re-runs every stale query —
 * including the failed ones.
 */
focusManager.setEventListener((handleFocus) => {
  const subscription = AppState.addEventListener(
    "change",
    (status: AppStateStatus) => {
      handleFocus(status === "active");
    },
  );
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      /**
       * Retry only what retrying can actually fix.
       *
       * - 4xx (401/403/404/422…) are deterministic answers: the interceptor in
       *   `api.ts` handles auth refresh/logout, and retrying the rest just makes
       *   the screen hang on a result that will not change.
       * - Everything else (network error, timeout, 5xx, cold-start 502/503) is
       *   transient. The backend is on a host that can take tens of seconds to
       *   wake from idle, so the first request after a long pause routinely
       *   times out — a couple of backed-off retries turn that into a slow load
       *   instead of a permanently empty screen.
       *
       * Capped at 3 attempts on purpose: with a 30s request timeout that is
       * already ~60s of patience, which covers a cold start. Going higher would
       * just hold the loading spinner up for minutes when the backend is
       * genuinely unreachable, instead of showing the retry UI.
       */
      retry: (failureCount, error: any) => {
        const status = error?.response?.status;
        if (typeof status === "number" && status >= 400 && status < 500) {
          return false;
        }
        return failureCount < 2;
      },
      // 1s → 2s → 4s. Spreads the retries across a cold start instead of firing
      // them all into a server that is still booting.
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
    },
    mutations: {
      retry: 0,
    },
  },
});
