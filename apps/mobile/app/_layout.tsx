import { useEffect } from 'react'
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

export default function RootLayout() {
  const setSession = useAuthStore(state => state.setSession)
  useNotifications()

  const [fontsLoaded] = useFonts({
    'Manrope-Regular':   require('../assets/fonts/Manrope-Regular.ttf'),
    'Manrope-Medium':    require('../assets/fonts/Manrope-Medium.ttf'),
    'Manrope-SemiBold':  require('../assets/fonts/Manrope-SemiBold.ttf'),
    'Manrope-Bold':      require('../assets/fonts/Manrope-Bold.ttf'),
    'Manrope-ExtraBold': require('../assets/fonts/Manrope-ExtraBold.ttf'),
    'Inter-Regular':     require('../assets/fonts/Inter-Regular.ttf'),
    'Inter-Medium':      require('../assets/fonts/Inter-Medium.ttf'),
    'Inter-SemiBold':    require('../assets/fonts/Inter-SemiBold.ttf'),
    'Inter-Bold':        require('../assets/fonts/Inter-Bold.ttf'),
  })

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    // Listen for auth state changes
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
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="product/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="store/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="order/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="checkout" options={{ presentation: 'modal' }} />
          </Stack>
          <NotificationToast />
        </SystemProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
