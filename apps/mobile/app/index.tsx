import { Redirect } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { View, ActivityIndicator } from 'react-native'
import { colors } from '@adde/ui'
import { useSettingsStore } from '@/store/settings.store'

/**
 * Entry point — Guest-first browsing.
 *
 * Flow:
 *  1. First-ever launch → Onboarding (language select)
 *  2. Returning guest or logged-in user → Marketplace (tabs) directly
 *  3. If logged in + no display name → profile setup
 *
 * Auth is NOT required to enter the app. It is only required
 * when the user attempts a protected action (order, message, etc.)
 */
export default function Index() {
  const { isLoading, isAuthenticated, profile } = useAuthStore()
  const { hasOnboarded } = useSettingsStore()

  // Wait for auth state to resolve (brief, ~200ms)
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    )
  }

  // First-ever launch: show the language selection / welcome onboarding
  if (!hasOnboarded) {
    return <Redirect href="/(onboarding)" />
  }

  // Logged-in user who hasn't set their display name yet
  if (isAuthenticated && !profile?.display_name) {
    return <Redirect href="/(onboarding)/profile-setup" />
  }

  // Everyone else (guest OR authenticated) → go straight to the marketplace
  return <Redirect href="/(tabs)" />
}
