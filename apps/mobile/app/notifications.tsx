import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import Moti, { MotiView } from 'moti'

const { width, height } = Dimensions.get('window')

export default function NotificationsScreen() {
  const { profile } = useAuthStore()
  const { notifications, loading, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore()
  const [broadcasts, setBroadcasts] = useState<any[]>([])

  useEffect(() => {
    fetchBroadcasts()
  }, [])

  const fetchBroadcasts = async () => {
    const { data } = await supabase
      .from('broadcasts')
      .select('*')
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    
    if (data) setBroadcasts(data)
  }

  const onRefresh = () => {
    if (profile?.id) {
      fetchNotifications(profile.id)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'order_update': return 'package'
      case 'message': return 'message-circle'
      case 'payment': return 'credit-card'
      case 'trust': return 'shield'
      case 'price_alert': return 'trending-down'
      default: return 'bell'
    }
  }

  const getIconColor = (type: string) => {
    switch (type) {
      case 'order_update': return '#FFD700' // Gold
      case 'message': return '#00BFFF'      // Deep Sky Blue
      case 'payment': return '#32CD32'      // Lime Green
      case 'trust': return '#FF4500'        // Orange Red
      case 'price_alert': return '#BA55D3'  // Medium Orchid
      default: return '#FFFFFF'
    }
  }

  if (loading && notifications.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Background Blobs */}
      <MotiView
        from={{ translateX: -100, translateY: -100, scale: 0.8 }}
        animate={{ translateX: 100, translateY: 100, scale: 1.2 }}
        transition={{ loop: true, type: 'timing', duration: 15000 }}
        style={[styles.blob, { left: -50, top: 100, backgroundColor: 'rgba(255, 215, 0, 0.05)' }]}
      />
      <MotiView
        from={{ translateX: 100, translateY: 400, scale: 1 }}
        animate={{ translateX: -100, translateY: 200, scale: 1.5 }}
        transition={{ loop: true, type: 'timing', duration: 20000 }}
        style={[styles.blob, { right: -50, bottom: 200, backgroundColor: 'rgba(0, 191, 255, 0.05)' }]}
      />

      <BlurView intensity={20} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Feather name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.title}>Notifications</Text>
          <TouchableOpacity onPress={() => profile?.id && markAllAsRead(profile.id)} style={styles.iconBtn}>
            <Feather name="check-square" size={20} color={colors.secondary} />
          </TouchableOpacity>
        </View>
      </BlurView>

      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={onRefresh} 
            tintColor={colors.secondary} 
            progressBackgroundColor={colors.surfaceContainerHigh}
          />
        }
      >
        {/* System Announcements Section */}
        {broadcasts.length > 0 && (
          <View style={styles.broadcastSection}>
            <View style={styles.sectionHeader}>
              <Feather name="megaphone" size={14} color={colors.secondary} />
              <Text style={styles.sectionTitle}>System Announcements</Text>
            </View>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              contentContainerStyle={styles.broadcastScroll}
            >
              {broadcasts.map((b, i) => (
                <MotiView
                  key={b.id}
                  from={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 100 }}
                  style={[
                    styles.broadcastCard,
                    { borderColor: b.level === 'critical' ? colors.error + '40' : 'rgba(255,255,255,0.1)' }
                  ]}
                >
                  <View style={styles.broadcastHeader}>
                    <Text style={[styles.broadcastTitle, b.level === 'critical' && { color: colors.error }]}>
                      {b.title}
                    </Text>
                    {b.level === 'critical' && <Feather name="alert-triangle" size={12} color={colors.error} />}
                  </View>
                  <Text style={styles.broadcastMessage} numberOfLines={2}>{b.message}</Text>
                  <Text style={styles.broadcastTime}>
                    Expires {new Date(b.expires_at).toLocaleDateString()}
                  </Text>
                </MotiView>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Feather name="bell" size={14} color={colors.onSurfaceVariant} />
          <Text style={styles.sectionTitle}>Your Activity</Text>
        </View>

        {notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <MotiView
              from={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring' }}
            >
              <View style={styles.emptyIconContainer}>
                <Feather name="bell-off" size={48} color={colors.onSurfaceVariant} />
              </View>
            </MotiView>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptyText}>You don't have any new notifications at the moment.</Text>
          </View>
        ) : (
          notifications.map((item, index) => (
            <MotiView
              key={item.id}
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: index * 100 }}
            >
              <TouchableOpacity 
                style={[
                  styles.notificationCard, 
                  !item.is_read && styles.unreadCard
                ]}
                onPress={() => {
                  markAsRead(item.id)
                  // Navigate based on type
                  if (item.type === 'order_update' && item.data?.order_id) {
                    router.push(`/order/${item.data.order_id}`)
                  } else if (item.type === 'message' && item.data?.conversation_id) {
                    router.push(`/chat/${item.data.conversation_id}`)
                  } else if (item.type === 'payment') {
                    router.push('/wallet')
                  } else if (item.type === 'trust') {
                    router.push('/trust')
                  } else if (item.type === 'price_alert' && item.data?.product_id) {
                    router.push(`/product/${item.data.product_id}`)
                  }
                }}
              >
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
                  <Feather 
                    name={getIcon(item.type)} 
                    size={20} 
                    color={getIconColor(item.type)} 
                  />
                </View>
                <View style={styles.info}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.notifTitle, !item.is_read && styles.unreadTitle]}>
                      {item.title}
                    </Text>
                    {!item.is_read && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.notifBody}>{item.body}</Text>
                  <Text style={styles.notifTime}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </TouchableOpacity>
            </MotiView>
          ))
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  
  blob: { position: 'absolute', width: 300, height: 300, borderRadius: 150, zIndex: -1 },
  
  header: { paddingTop: spacing[14], paddingBottom: spacing[4], borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.05)' },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5] },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.03)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  
  notificationCard: { 
    flexDirection: 'row', 
    backgroundColor: 'rgba(255, 255, 255, 0.03)', 
    padding: spacing[4], 
    borderRadius: radius.xxl, 
    marginBottom: spacing[3], 
    borderWidth: 1, 
    borderColor: 'rgba(255, 255, 255, 0.05)', 
    alignItems: 'flex-start' 
  },
  unreadCard: { 
    backgroundColor: 'rgba(255, 215, 0, 0.05)', 
    borderColor: 'rgba(255, 215, 0, 0.2)' 
  },
  
  iconContainer: { 
    width: 48, 
    height: 48, 
    borderRadius: radius.lg, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: spacing[4],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  info: { flex: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { fontFamily: 'Inter-SemiBold', fontSize: fontSizes.bodyMd, color: colors.onSurface },
  unreadTitle: { color: '#FFD700' },
  notifBody: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodySm, color: colors.onSurfaceVariant, lineHeight: 20 },
  notifTime: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant, marginTop: 8, opacity: 0.6 },
  
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFD700' },
  
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: height * 0.15, paddingHorizontal: spacing[10] },
  emptyIconContainer: { 
    width: 100, 
    height: 100, 
    borderRadius: 50, 
    backgroundColor: 'rgba(255, 255, 255, 0.02)', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: spacing[6],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface, marginBottom: spacing[2] },
  emptyText: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 24, opacity: 0.7 },

  broadcastSection: { marginBottom: spacing[6] },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing[4], paddingHorizontal: spacing[2] },
  sectionTitle: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
  broadcastScroll: { gap: 12, paddingRight: 20 },
  broadcastCard: { 
    width: width * 0.75, 
    backgroundColor: 'rgba(255,255,255,0.03)', 
    borderRadius: radius.xl, 
    padding: spacing[4], 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,0.05)' 
  },
  broadcastHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  broadcastTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.secondary },
  broadcastMessage: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurface, lineHeight: 18, opacity: 0.8 },
  broadcastTime: { fontFamily: 'Inter-Medium', fontSize: 9, color: colors.onSurfaceVariant, marginTop: 8, opacity: 0.4 },
})
