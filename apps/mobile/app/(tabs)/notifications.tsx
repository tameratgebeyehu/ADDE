import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Platform } from 'react-native'
import { useState, useCallback } from 'react'
import { useFocusEffect, router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { format, isToday, isYesterday } from 'date-fns'
import Animated, { FadeInRight } from 'react-native-reanimated'

export default function NotificationsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchNotifications = async () => {
    if (!profile) return
    const { data } = await supabase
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

  const markAsRead = async (id: string, link?: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    if (link) router.push(link as any)
  }

  const markAllRead = async () => {
    if (!profile) return
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const formatTime = (date: string) => {
    const d = new Date(date)
    if (isToday(d)) return `Today, ${format(d, 'HH:mm')}`
    if (isYesterday(d)) return `Yesterday, ${format(d, 'HH:mm')}`
    return format(d, 'MMM d, HH:mm')
  }

  const getIcon = (type: string) => {
    switch(type) {
      case 'order': return { name: 'package' as const, color: '#339AF0', bg: '#E7F5FF' }
      case 'message': return { name: 'message-circle' as const, color: '#51CF66', bg: '#EBFBEE' }
      case 'payment': return { name: 'credit-card' as const, color: '#FCC419', bg: '#FFF9DB' }
      default: return { name: 'bell' as const, color: colors.primary, bg: colors.primary + '15' }
    }
  }

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const icon = getIcon(item.type)
    return (
      <Animated.View entering={FadeInRight.delay(index * 50)}>
        <TouchableOpacity 
          style={[styles.notifCard, !item.is_read && styles.unreadCard]}
          onPress={() => markAsRead(item.id, item.link)}
        >
          <View style={[styles.iconBox, { backgroundColor: icon.bg }]}>
            <Feather name={icon.name} size={20} color={icon.color} />
          </View>
          <View style={styles.notifContent}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifTitle} numberOfLines={1}>{item.title}</Text>
              {!item.is_read && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
            <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    )
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
          <Feather name="check-square" size={20} color={colors.primary} />
          <Text style={styles.markAllText}>Read All</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Feather name="bell-off" size={48} color="#DEE2E6" />
            </View>
            <Text style={styles.emptyTitle}>Nothing new yet</Text>
            <Text style={styles.emptySubtitle}>We'll notify you when someone messages you or buys your product.</Text>
          </View>
        }
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  markAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  markAllText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },
  
  listContent: { padding: 16, paddingBottom: 100 },
  notifCard: { flexDirection: 'row', gap: 16, backgroundColor: '#FFF', padding: 16, borderRadius: radius.xl, marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder },
  unreadCard: { backgroundColor: '#F8F9FA', borderColor: colors.primary + '20' },
  
  iconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  notifContent: { flex: 1 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  notifBody: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D', lineHeight: 18 },
  notifTime: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 8 },
  
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 100 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 12 },
  emptySubtitle: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20 },
})
