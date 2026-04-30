import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native'
import { useState, useCallback } from 'react'
import { useFocusEffect, router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'

export default function NotificationsScreen() {
  const { profile } = useAuthStore()
  const [notifications, setNotifications] = useState<any[]>([])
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

  useFocusEffect(
    useCallback(() => {
      fetchNotifications()
    }, [profile])
  )

  const onRefresh = () => {
    setRefreshing(true)
    fetchNotifications()
  }

  const markAsRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={() => {}} style={styles.checkBtn}>
          <Feather name="check-square" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.secondary} />}
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="bell-off" size={48} color={colors.onSurfaceVariant} style={{ marginBottom: spacing[4] }} />
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptyText}>You don't have any new notifications at the moment.</Text>
          </View>
        ) : (
          notifications.map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={[styles.notificationCard, !item.is_read && styles.unreadCard]}
              onPress={() => markAsRead(item.id)}
            >
              <View style={[styles.iconContainer, { backgroundColor: item.type === 'order' ? colors.secondaryContainer : colors.primaryContainer }]}>
                <Feather 
                  name={item.type === 'order' ? 'package' : item.type === 'message' ? 'message-circle' : 'info'} 
                  size={18} 
                  color={item.type === 'order' ? colors.onSecondaryContainer : colors.onPrimaryContainer} 
                />
              </View>
              <View style={styles.info}>
                <Text style={styles.notifTitle}>{item.title}</Text>
                <Text style={styles.notifBody}>{item.body}</Text>
                <Text style={styles.notifTime}>{new Date(item.created_at).toLocaleDateString()}</Text>
              </View>
              {!item.is_read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  checkBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  
  content: { padding: spacing[4] },
  
  notificationCard: { flexDirection: 'row', backgroundColor: colors.surfaceContainer, padding: spacing[4], borderRadius: radius.xl, marginBottom: spacing[2], borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center' },
  unreadCard: { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.secondary },
  
  iconContainer: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', marginRight: spacing[4] },
  info: { flex: 1 },
  notifTitle: { fontFamily: 'Inter-Bold', fontSize: fontSizes.bodyMd, color: colors.onSurface, marginBottom: 2 },
  notifBody: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodySm, color: colors.onSurfaceVariant, lineHeight: 18 },
  notifTime: { fontFamily: 'Inter-Medium', fontSize: fontSizes.labelSm, color: colors.onSurfaceVariant, marginTop: 4 },
  
  unreadDot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.secondary, marginLeft: spacing[2] },
  
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100, paddingHorizontal: spacing[10] },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleMd, color: colors.onSurface, marginBottom: spacing[2] },
  emptyText: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22 },
})
