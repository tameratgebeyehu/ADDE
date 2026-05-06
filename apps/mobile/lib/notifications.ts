import * as Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Robust Expo Go detection for SDK 55
const executionEnv = (Constants.default || Constants).executionEnvironment;
const appOwnership = (Constants.default || Constants).appOwnership;
export const isExpoGo = executionEnv === 'storeClient' || appOwnership === 'expo';

// Only set up the notification handler in non-Expo Go environments.
// expo-notifications throws at IMPORT TIME in Expo Go (SDK 53+), so we use
// dynamic require() to avoid loading the module at all in Expo Go.
if (!isExpoGo) {
  try {
    const Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (e) {
    console.warn('Notification handler setup failed:', e);
  }
}

export async function registerForPushNotificationsAsync(userId: string): Promise<string | null | undefined> {
  if (isExpoGo) {
    // Silently skip — no log needed, this is expected in Expo Go
    return null;
  }

  try {
    const Notifications = require('expo-notifications');

    const settings = await Notifications.getPermissionsAsync();
    let finalStatus = settings.status;

    if (finalStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted.');
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId: '8b512c10-eb52-47ba-89a0-9c2c6114b7e9',
    });

    if (token) {
      await supabase
        .from('profiles')
        .update({ push_token: token })
        .eq('id', userId);

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    }

    return token;
  } catch (error) {
    console.warn('Notification registration failed:', error);
    return null;
  }
}
