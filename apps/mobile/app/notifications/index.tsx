import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native'
import { router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { format } from 'date-fns'

type AppNotification = {
  id: string
  title: string
  body: string
  type: 'order' | 'wallet' | 'promotion' | 'system'
  is_read: boolean
  created_at: string
}

export default function NotificationsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchNotifications = async () => {
    if (!profile) return
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })

    if (data) setNotifications(data)
    setLoading(false)
    setRefreshing(false)
  }

  const markAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
    
    if (!error) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    }
  }

  const markAllAsRead = async () => {
    if (!profile) return
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', profile.id)
      .eq('is_read', false)
    
    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    }
  }

  useEffect(() => { fetchNotifications() }, [profile])

  const getIcon = (type: string) => {
    switch (type) {
      case 'order': return { name: 'shopping-bag', color: '#1C7ED6' }
      case 'wallet': return { name: 'credit-card', color: '#0CA678' }
      case 'promotion': return { name: 'tag', color: '#F59F00' }
      default: return { name: 'bell', color: '#495057' }
    }
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={markAllAsRead} style={styles.headerAction}>
          <Feather name="check-square" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(); }} />
        }
      >
        {notifications.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Feather name="bell-off" size={48} color="#DEE2E6" />
            </View>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptyText}>You don't have any notifications at the moment.</Text>
          </View>
        ) : (
          notifications.map((item, index) => {
            const icon = getIcon(item.type)
            return (
              <Animated.View 
                key={item.id} 
                entering={FadeInDown.delay(index * 50)}
              >
                <TouchableOpacity 
                  style={[styles.notificationCard, !item.is_read && styles.unreadCard]}
                  onPress={() => markAsRead(item.id)}
                >
                  <View style={[styles.iconContainer, { backgroundColor: icon.color + '10' }]}>
                    <Feather name={icon.name as any} size={20} color={icon.color} />
                  </View>
                  
                  <View style={styles.content}>
                    <View style={styles.cardHeader}>
                      <Text style={[styles.notifTitle, !item.is_read && styles.unreadText]}>{item.title}</Text>
                      <Text style={styles.time}>{format(new Date(item.created_at), 'MMM d, h:mm a')}</Text>
                    </View>
                    <Text style={styles.body} numberOfLines={2}>{item.body}</Text>
                  </View>

                  {!item.is_read && <View style={styles.unreadDot} />}
                </TouchableOpacity>
              </Animated.View>
            )
          })
        )}
      </ScrollView>

      <TouchableOpacity 
        style={styles.settingsFab} 
        onPress={() => router.push('/notifications/settings')}
      >
        <Feather name="settings" size={20} color="#FFF" />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  headerAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  scrollContent: { padding: 20, paddingBottom: 100 },
  
  notificationCard: { flexDirection: 'row', backgroundColor: '#FFF', padding: 16, borderRadius: radius.xl, marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder, gap: 16 },
  unreadCard: { backgroundColor: colors.primary + '03', borderColor: colors.primary + '20' },
  
  iconContainer: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  
  content: { flex: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  notifTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  unreadText: { color: colors.primary },
  time: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD' },
  body: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D', lineHeight: 18 },
  
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 8 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#ADB5BD', textAlign: 'center', paddingHorizontal: 40 },

  settingsFab: { position: 'absolute', bottom: 30, right: 30, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.onSurface, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
})
