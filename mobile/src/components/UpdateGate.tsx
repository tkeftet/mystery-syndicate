import React from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useTranslation } from "react-i18next";
import { AppPopup } from "./ui/AppPopup";
import {
  checkForUpdate,
  openStorePage,
  type UpdateVerdict,
} from "../services/appUpdate";

/**
 * Blocking update prompt.
 *
 * Wraps the app: when the backend says this build is below the minimum
 * supported version, a popup covers everything and the ONLY action is "Update".
 * There is no dismiss button, and `onClose` is a no-op so the Android back
 * button can't get past it either.
 *
 * A softer "update available" nudge uses the same popup but stays dismissible.
 *
 * The check re-runs when the app returns to the foreground, so a player who
 * taps Update, installs from the Play Store and comes back is re-evaluated and
 * the gate lifts on its own.
 */
export function UpdateGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [verdict, setVerdict] = React.useState<UpdateVerdict | null>(null);
  const [dismissed, setDismissed] = React.useState(false);

  const run = React.useCallback(() => {
    checkForUpdate().then(setVerdict);
  }, []);

  React.useEffect(() => {
    run();
    const sub = AppState.addEventListener("change", (s: AppStateStatus) => {
      if (s === "active") run();
    });
    return () => sub.remove();
  }, [run]);

  const required = !!verdict?.updateRequired;
  // The optional nudge can be dismissed for this session; the forced one cannot.
  const optional = !!verdict?.updateAvailable && !required && !dismissed;

  return (
    <>
      {children}
      <AppPopup
        visible={required || optional}
        variant={required ? "warning" : "info"}
        icon="bolt"
        title={required ? t("update.requiredTitle") : t("update.availableTitle")}
        message={
          required
            ? t("update.requiredMessage")
            : t("update.availableMessage", { version: verdict?.latestVersion })
        }
        buttons={
          required
            ? [
                {
                  label: t("update.updateNow"),
                  variant: "primary",
                  onPress: () => openStorePage(verdict?.storeUrl ?? null),
                },
              ]
            : [
                {
                  label: t("update.later"),
                  variant: "secondary",
                  onPress: () => setDismissed(true),
                },
                {
                  label: t("update.updateNow"),
                  variant: "primary",
                  onPress: () => openStorePage(verdict?.storeUrl ?? null),
                },
              ]
        }
        // Forced: swallow backdrop/back-button closes so there is no way around it.
        onClose={() => {
          if (!required) setDismissed(true);
        }}
      />
    </>
  );
}
