import { useEffect } from 'react'
import { Platform } from 'react-native'
import { router } from 'expo-router'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import api from './api'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

async function pushToken() {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Мэдэгдэл', importance: Notifications.AndroidImportance.HIGH })
    const { granted } = await Notifications.requestPermissionsAsync()
    if (!granted) return null
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId })
    return data
  } catch {
    return null
  }
}

export function usePush(user) {
  useEffect(() => {
    if (!user) return
    pushToken().then((token) => token && api.post('/push', { token }).catch(() => {}))
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url
      if (url) router.push(url)
    })
    return () => sub.remove()
  }, [user?.id, user?.role])
}

export async function unregisterPush() {
  const token = await pushToken()
  if (token) await api.delete('/push', { token }).catch(() => {})
}
