import React, { useEffect } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import { useFonts } from 'expo-font'
import { Asset } from 'expo-asset'
import { Image as ExpoImage } from 'expo-image'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { useWishlistStore } from '@/store/wishlist.store'
import { useNotificationStore } from '@/store/notification.store'
import { NotificationToast } from '@/components/NotificationToast'
import { colors } from '@adde/ui'
import SystemProvider from '@/components/SystemProvider'

SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
})

import { useNotifications } from '@/hooks/useNotifications'

import { 
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold
} from '@expo-google-fonts/manrope'

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold
} from '@expo-google-fonts/inter'

export default function RootLayout() {
  const setSession = useAuthStore(state => state.setSession)
  useNotifications()

  const [fontsLoaded] = useFonts({
    'Manrope-Regular': Manrope_400Regular,
    'Manrope-Medium': Manrope_500Medium,
    'Manrope-SemiBold': Manrope_600SemiBold,
    'Manrope-Bold': Manrope_700Bold,
    'Manrope-ExtraBold': Manrope_800ExtraBold,
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Sync Wishlist and Notifications when user is logged in
  const profile = useAuthStore(state => state.profile)
  const initializeWishlist = useWishlistStore(state => state.initialize)
  const initializeNotifications = useNotificationStore(state => state.initialize)

  useEffect(() => {
    if (profile?.id) {
      initializeWishlist(profile.id)
      initializeNotifications(profile.id)
    }
  }, [profile?.id])

  useEffect(() => {
    async function prepare() {
      try {
        // Preload icons and common assets
        await Asset.loadAsync([
          require('../assets/images/icon.png'),
          require('../assets/images/adaptive-icon.png'),
        ])
      } catch (e) {
        console.warn(e)
      }
    }

    prepare()
  }, [])

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded])

  if (!fontsLoaded) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SystemProvider>
          <StatusBar style="light" backgroundColor={colors.background} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)/index" />
            <Stack.Screen name="(onboarding)/profile-setup" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="product/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="store/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="order/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="checkout/index" options={{ presentation: 'modal' }} />
            <Stack.Screen name="checkout/addresses" options={{ presentation: 'card' }} />
          </Stack>
          <NotificationToast />
        </SystemProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
