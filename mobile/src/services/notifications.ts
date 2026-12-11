import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import i18n from "../i18n";
import { colors } from "../theme";

/**
 * Local daily reminder — scheduled on the device, no push server involved.
 * One repeating notification at 18:00 nudges the player toward today's case.
 * Everything fails soft (Expo Go, permission denied) so the game never depends
 * on it.
 */

const REMINDER_HOUR = 18;
const REMINDER_MINUTE = 0;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  // Android shows the channel name in Settings → Notifications, so it's localized.
  await Notifications.setNotificationChannelAsync("default", {
    name: i18n.t("notifications.channelDefault"),
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: colors.amber,
  });
}

export async function remindersEnabled(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") return false;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.length > 0;
  } catch {
    return false;
  }
}

/**
 * Ask for permission (if needed) and (re)schedule the daily reminder in the
 * current language. Returns whether reminders are now on.
 */
export async function enableReminders(): Promise<boolean> {
  try {
    await ensureChannel();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return false;
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: i18n.t("notifications.reminderTitle"),
        body: i18n.t("notifications.reminderBody"),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: REMINDER_HOUR,
        minute: REMINDER_MINUTE,
        channelId: "default",
      },
    });
    return true;
  } catch (err) {
    console.warn("Reminder scheduling failed:", err);
    return false;
  }
}

export async function disableReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}

/** At launch: if reminders are on, reschedule so the text follows the language. */
export async function refreshReminders(): Promise<void> {
  if (await remindersEnabled()) await enableReminders();
}
