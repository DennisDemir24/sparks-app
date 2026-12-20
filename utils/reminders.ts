import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

const key = 'sparks-daily'
export const supported = true
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

async function channel() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(key, {
      name: 'Sparks',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
    })
}
export async function allowReminders() {
  await channel()
  return (
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: false, allowBadge: false },
    })
  ).granted
}

export async function syncReminder(hour: number | undefined, body: string) {
  if (hour === undefined) {
    await Notifications.cancelScheduledNotificationAsync(key)
    return true
  }
  if (!(await Notifications.getPermissionsAsync()).granted) return false
  await channel()
  await Notifications.scheduleNotificationAsync({
    identifier: key,
    content: { title: 'Sparks', body, sound: false },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
      channelId: key,
    },
  })
  return true
}

export function listenForReminder(open: () => void) {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    if (response.notification.request.identifier === key) open()
  })
  return () => subscription.remove()
}
