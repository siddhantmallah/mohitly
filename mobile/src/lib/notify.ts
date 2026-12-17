// Hands reminders to the phone. They are all local: nothing is sent from a server.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Channel, Planned, Repeating } from './reminders';

const CHANNELS: Record<Channel, string> = { meals: 'Meals', water: 'Water', health: 'Health and sleep', plan: 'Weekly plan' };

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

let ready: Promise<void> | null = null;
function setUp() {
  ready ??= (async () => {
    if (Platform.OS === 'android') {
      for (const [id, name] of Object.entries(CHANNELS)) {
        // eslint-disable-next-line import/namespace -- it is exported; the lint rule misses re-exported enums
        await Notifications.setNotificationChannelAsync(id, { name, importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#D6F35B' });
      }
    }
    await Notifications.setNotificationCategoryAsync('water', [{ identifier: 'glass', buttonTitle: 'Add a glass', options: { opensAppToForeground: true } }]);
  })();
  return ready;
}

export async function allowed() {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Shows the system question the first time. After a "no", only the phone's settings can change it. */
export async function askPermission() {
  await setUp();
  if (await allowed()) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Android may hold an alarm back by up to an hour unless the person allows exact ones.
 *  Null where there is nothing to allow. */
export async function onTime(): Promise<boolean | null> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 31) return null;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}
export async function askOnTime() {
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

let queue: Promise<void> = Promise.resolve();

/** Replaces everything scheduled with this list. */
export function schedule(list: Planned[], repeating: Repeating[]) {
  queue = queue.catch(() => {}).then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(list.length || repeating.length) || !(await allowed())) return;
    await setUp();
    for (const n of list) {
      await Notifications.scheduleNotificationAsync({
        identifier: n.key,
        content: { title: n.title, body: n.body, data: { url: n.url }, categoryIdentifier: n.action === 'glass' ? 'water' : undefined },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: n.channel },
      });
    }
    for (const r of repeating) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.key,
        content: { title: r.title, body: 'Your reminder', data: { url: '/' } },
        trigger: r.weekday
          ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.weekday, hour: r.hour, minute: r.minute, channelId: 'health' }
          : { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: 'health' },
      });
    }
  });
  return queue;
}

/** Shows one now, so people can see what to expect. */
export async function sendTest() {
  await setUp();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Reminders are on', body: 'This is how Mohitly will nudge you.', data: { url: '/' } },
    trigger: Platform.OS === 'android' ? { channelId: 'plan' } : null,
  });
}

/** Calls back with the reminder that was tapped, including the one that opened the app. */
export function onTap(handle: (url: string, action: string) => void) {
  const open = (r: Notifications.NotificationResponse | null) => {
    if (!r) return;
    const url = r.notification.request.content.data?.url;
    handle(typeof url === 'string' ? url : '/', r.actionIdentifier);
    Notifications.clearLastNotificationResponse();
    Notifications.dismissNotificationAsync(r.notification.request.identifier).catch(() => {});
  };
  open(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
