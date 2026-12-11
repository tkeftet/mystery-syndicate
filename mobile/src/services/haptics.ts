import * as Haptics from "expo-haptics";

/**
 * Thin wrappers so a missing vibrator (emulators, some tablets) or a disabled
 * system setting never throws into game code.
 */
const safe = (fn: () => Promise<void>) => {
  fn().catch(() => {});
};

export const haptics = {
  tap: () => safe(() => Haptics.selectionAsync()),
  impact: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
