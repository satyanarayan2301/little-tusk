// Local notifications for when a walk or break ends while the app is in the
// background. Android needs a channel; permission is asked on the first walk.

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL = "walks";
const supported = Platform.OS !== "web";
let ready: Promise<boolean> | null = null;

Notifications.setNotificationHandler({
  // While the app is open the calf reacts on screen, so stay quiet.
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: false, shouldShowList: true }),
});

/** Creates the Android channel and asks permission once. Resolves true if allowed. */
export function ensureNotifications(): Promise<boolean> {
  if (!supported) return Promise.resolve(false);
  ready ??= (async () => {
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: "Walks and breaks",
          // eslint-disable-next-line import/namespace -- re-exported via `export *`, lint can't see it
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 60, 40, 60],
          lightColor: "#f08a4b",
        });
      }
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return true;
      if (!current.canAskAgain) return false;
      return (await Notifications.requestPermissionsAsync()).granted;
    } catch (e) {
      console.warn("notifications unavailable", e);
      return false;
    }
  })();
  return ready;
}

/** Replaces any pending reminder with one at `when`. The app only ever has one. */
export async function scheduleReminder(when: number, title: string, body: string) {
  await cancelReminder();
  if (!(await ensureNotifications())) return;
  if (when <= Date.now()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(when), channelId: CHANNEL },
    });
  } catch (e) {
    console.warn("could not schedule reminder", e);
  }
}

export async function cancelReminder() {
  // Cancel everything (not by id) so reminders from before an app restart go too.
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
