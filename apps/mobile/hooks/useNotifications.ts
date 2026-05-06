import { useEffect, useRef } from 'react'
import * as Device from 'expo-device'
import * as Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth.store';
import { registerForPushNotificationsAsync, isExpoGo } from '@/lib/notifications';

export function useNotifications() {
  const profile = useAuthStore(state => state.profile)
  const notificationListener = useRef<any>(null)
  const responseListener = useRef<any>(null)

  useEffect(() => {
    if (!profile?.id) return

    // registerForPushNotificationsAsync is guarded internally — safe to call always
    registerForPushNotificationsAsync(profile.id).then(token => {
      if (token) {
        saveTokenToDatabase(token)
      }
    })

    // Only add notification listeners in dev builds (not Expo Go)
    if (!isExpoGo) {
      try {
        // Dynamic require to avoid module-load-time crash in Expo Go
        const Notifications = require('expo-notifications');
        notificationListener.current = Notifications.addNotificationReceivedListener((notification: any) => {
          console.log('Notification received:', notification)
        })

        responseListener.current = Notifications.addNotificationResponseReceivedListener((response: any) => {
          console.log('Notification response:', response)
        })
      } catch (e) {
        console.warn('Failed to add notification listeners:', e);
      }
    }

    return () => {
      if (notificationListener.current) notificationListener.current.remove()
      if (responseListener.current) responseListener.current.remove()
    }
  }, [profile?.id])

  const saveTokenToDatabase = async (token: string) => {
    if (!profile?.id) return
    const { error } = await supabase
      .from('push_tokens')
      .upsert({
        user_id: profile.id,
        token: token,
        device_info: {
          os: Platform.OS,
          model: Device.modelName,
          brand: Device.brand
        }
      }, { onConflict: 'user_id, token' })

    if (error) console.error('Error saving push token:', error)
  }
}
