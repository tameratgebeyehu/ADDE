import { Redirect } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { View, ActivityIndicator } from 'react-native'
import { colors } from '@adde/ui'

export default function Index() {
  const { isAuthenticated, isLoading, profile } = useAuthStore()

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    )
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/language-select" />
  }

  if (!profile?.display_name) {
    return <Redirect href="/(onboarding)/profile-setup" />
  }

  return <Redirect href="/(tabs)" />
}
