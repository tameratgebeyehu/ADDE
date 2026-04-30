import { Redirect } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { View, ActivityIndicator } from 'react-native'
import { colors } from '@adde/ui'

import { useSettingsStore } from '@/store/settings.store'

export default function Index() {
  const { isAuthenticated, isLoading, profile } = useAuthStore()
  const { hasOnboarded } = useSettingsStore()

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    )
  }

  if (!hasOnboarded) {
    return <Redirect href="/(onboarding)" />
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/language-select" />
  }

  if (!profile?.display_name) {
    return <Redirect href="/(onboarding)/profile-setup" />
  }

  return <Redirect href="/(tabs)" />
}
