import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { i18n } from '@/lib/i18n'

interface SettingsState {
  language: 'en' | 'am'
  setLanguage: (lang: 'en' | 'am') => void
  notificationsEnabled: boolean
  notificationToggles: {
    orders: boolean
    wallet: boolean
    priceAlerts: boolean
    marketing: boolean
  }
  hasOnboarded: boolean
  setHasOnboarded: (value: boolean) => void
  setNotificationsEnabled: (enabled: boolean) => void
  setNotificationToggle: (key: keyof SettingsState['notificationToggles'], value: boolean) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: (i18n.locale as 'en' | 'am') || 'en',
      setLanguage: (lang) => {
        i18n.locale = lang
        set({ language: lang })
      },
      notificationsEnabled: true,
      notificationToggles: {
        orders: true,
        wallet: true,
        priceAlerts: true,
        marketing: false,
      },
      hasOnboarded: false,
      setHasOnboarded: (value) => set({ hasOnboarded: value }),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      setNotificationToggle: (key, value) => set((state) => ({
        notificationToggles: { ...state.notificationToggles, [key]: value }
      })),
    }),
    {
      name: 'adde-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
