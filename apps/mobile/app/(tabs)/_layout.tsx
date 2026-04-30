import { Tabs, router } from 'expo-router'
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { useCartStore } from '@/store/cart.store'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { registerForPushNotificationsAsync } from '@/lib/notifications'


function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, { active: any; inactive: any }> = {
    index:        { active: 'home', inactive: 'home' },
    search:       { active: 'search', inactive: 'search' },
    cart:         { active: 'shopping-cart', inactive: 'shopping-cart' },
    orders:       { active: 'package', inactive: 'package' },
    messages:     { active: 'message-square', inactive: 'message-square' },
    vault:        { active: 'briefcase', inactive: 'briefcase' },
    profile:      { active: 'user', inactive: 'user' },
  }
  const iconName = icons[name] ? (focused ? icons[name].active : icons[name].inactive) : 'circle'
  return (
    <Feather 
      name={iconName} 
      size={24} 
      color={focused ? colors.secondary : colors.onSurfaceVariant} 
      style={{ opacity: focused ? 1 : 0.7 }}
    />
  )
}

export default function TabsLayout() {
  const itemCount = useCartStore(s => s.getItemCount())
  const { profile } = useAuthStore()

  useEffect(() => {
    if (profile?.id) {
      registerForPushNotificationsAsync().then(token => {
        if (token) {
          // Save the token to the user's profile
          supabase
            .from('profiles')
            .update({ push_token: token })
            .eq('id', profile.id)
            .then(({ error }) => {
              if (error) console.error('Error saving push token:', error)
            })
        }
      })
    }
  }, [profile?.id])

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: colors.secondary,
          tabBarInactiveTintColor: colors.onSurfaceVariant,
          tabBarLabelStyle: styles.tabLabel,
          tabBarItemStyle: styles.tabItem,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ focused }) => <TabIcon name="index" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            title: 'Search',
            tabBarIcon: ({ focused }) => <TabIcon name="search" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="cart"
          options={{
            title: 'Cart',
            tabBarIcon: ({ focused }) => (
              <View>
                <TabIcon name="cart" focused={focused} />
                {itemCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{itemCount > 9 ? '9+' : itemCount}</Text>
                  </View>
                )}
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="orders"
          options={{
            title: 'Orders',
            tabBarIcon: ({ focused }) => <TabIcon name="orders" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: 'Messages',
            tabBarIcon: ({ focused }) => <TabIcon name="messages" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="vault"
          options={{
            title: 'Vault',
            tabBarIcon: ({ focused }) => <TabIcon name="vault" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ focused }) => <TabIcon name="profile" focused={focused} />,
          }}
        />
      </Tabs>
      
      {/* Global AI Concierge FAB */}
      <TouchableOpacity 
        style={styles.aiFab}
        onPress={() => router.push('/ai-chat')}
        activeOpacity={0.8}
      >
        <Feather name="cpu" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surfaceContainer,
    borderTopWidth: 0,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: spacing[2],
    elevation: 0,
    shadowOpacity: 0,
    borderTopColor: colors.glassBorder,
    borderTopWidth: 1,
  },
  tabLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: fontSizes.labelSm,
    marginTop: 2,
  },
  tabItem: {
    paddingVertical: spacing[1],
  },
  badge: {
    position: 'absolute',
    top: -4, right: -8,
    backgroundColor: colors.error,
    borderRadius: radius.full,
    minWidth: 18, height: 18,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    color: colors.onError,
  },
  aiFab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 100 : 80,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    zIndex: 999,
  },
})
