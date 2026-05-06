import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { colors, radius, spacing } from '@adde/ui'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

const { width } = Dimensions.get('window')

import { registerForPushNotificationsAsync } from '@/lib/notifications'

export default function CourierDashboardScreen() {
  const profile = useAuthStore(state => state.profile)
  const [isOnline, setIsOnline] = useState(false)
  const [activeOrders, setActiveOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ deliveries: 124, rating: 4.9, earnings: 4500 })

  useEffect(() => {
    if (profile?.id) {
      registerForPushNotificationsAsync(profile.id)
    }
    fetchOrders()
    const subscription = supabase
      .channel('assigned_orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `assigned_courier_id=eq.${profile?.id}` }, fetchOrders)
      .subscribe()

    return () => { subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    let locationInterval: NodeJS.Timeout
    if (isOnline) {
      startTracking()
      locationInterval = setInterval(updateLocation, 30000) // Update every 30s
    } else {
      stopTracking()
    }
    return () => clearInterval(locationInterval)
  }, [isOnline])

  const fetchOrders = async () => {
    if (!profile) return
    const { data } = await supabase
      .from('orders')
      .select('*, store:store_id(name, is_pro), buyer:buyer_id(display_name)')
      .eq('assigned_courier_id', profile.id)
      .in('status', ['confirmed', 'shipped'])
    
    if (data) {
      // Sort manually: is_pro DESC, created_at DESC
      const sorted = [...data].sort((a, b) => {
        if (a.store?.is_pro && !b.store?.is_pro) return -1
        if (!a.store?.is_pro && b.store?.is_pro) return 1
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
      setActiveOrders(sorted)
    }
    setLoading(false)
  }

  const startTracking = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Location access is required to receive deliveries.')
      setIsOnline(false)
      return
    }
    await supabase.from('courier_profiles').update({ is_online: true }).eq('id', profile?.id)
  }

  const stopTracking = async () => {
    await supabase.from('courier_profiles').update({ is_online: false }).eq('id', profile?.id)
  }

  const updateLocation = async () => {
    const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
    const { latitude, longitude } = location.coords

    // Update profile for real-time map
    await supabase.from('courier_profiles')
      .update({ last_location_lat: latitude, last_location_lng: longitude })
      .eq('id', profile?.id)

    // Log for breadcrumbs
    await supabase.from('courier_location_logs').insert({
      courier_id: profile?.id,
      lat: latitude,
      lng: longitude
    })
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Courier Hub</Text>
          <Text style={styles.name}>{profile?.display_name}</Text>
        </View>
        <View style={styles.statusBox}>
          <Text style={[styles.statusText, { color: isOnline ? '#0CA678' : '#ADB5BD' }]}>
            {isOnline ? 'ONLINE' : 'OFFLINE'}
          </Text>
          <Switch 
            value={isOnline} 
            onValueChange={setIsOnline} 
            trackColor={{ false: '#F1F3F5', true: '#0CA678' }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Quick Stats */}
        <View style={styles.statsRow}>
           <StatCard label="Completed" value={stats.deliveries} icon="check-circle" color="#339AF0" />
           <StatCard label="Rating" value={stats.rating} icon="star" color="#F59F00" />
           <StatCard label="Earnings" value={`${stats.earnings} ETB`} icon="credit-card" color="#0CA678" />
        </View>

        {/* Active Tasks */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Assignments</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeOrders.length}</Text>
            </View>
          </View>

          {activeOrders.length > 0 ? (
            activeOrders.map((order, i) => (
              <Animated.View key={order.id} entering={FadeIn.delay(i * 100)}>
                <TouchableOpacity 
                  style={styles.orderCard}
                  onPress={() => router.push(`/courier/order/${order.id}`)}
                >
                  <View style={styles.orderHeader}>
                     <View style={[styles.hubIcon, order.store?.is_pro && { backgroundColor: colors.primary }]}>
                        <Feather name={order.store?.is_pro ? "zap" : "package"} size={20} color={order.store?.is_pro ? "#FFF" : colors.primary} />
                     </View>
                     <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.storeName}>{order.store?.name}</Text>
                          {order.store?.is_pro && (
                            <View style={styles.proBadge}>
                              <Text style={styles.proBadgeText}>PRO PRIORITY</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.orderId}>ID: {order.id.slice(0, 8).toUpperCase()}</Text>
                     </View>
                     <View style={[styles.statusBadge, { backgroundColor: order.status === 'confirmed' ? colors.primary + '10' : '#E7F5FF' }]}>
                        <Text style={[styles.statusBadgeText, { color: order.status === 'confirmed' ? colors.primary : '#228BE6' }]}>
                          {order.status === 'confirmed' ? 'TO PICKUP' : 'IN TRANSIT'}
                        </Text>
                     </View>
                  </View>
                  
                  <View style={styles.orderFooter}>
                     <View style={styles.locationRow}>
                        <Feather name="map-pin" size={14} color={colors.onSurfaceVariant} />
                        <Text style={styles.locationText} numberOfLines={1}>{order.delivery_address}</Text>
                     </View>
                     <Feather name="chevron-right" size={20} color="#ADB5BD" />
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))
          ) : (
            <View style={styles.emptyState}>
               <Feather name="box" size={48} color="#F1F3F5" />
               <Text style={styles.emptyText}>No active assignments. Go online to receive orders.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button for Map */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push('/courier/map')}
      >
        <Feather name="map" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  )
}

function StatCard({ label, value, icon, color }: any) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + '10' }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 24, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F1F3F5', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
  name: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  statusBox: { alignItems: 'flex-end', gap: 4 },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 10, letterSpacing: 1 },

  scrollContent: { padding: 20 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  statCard: { flex: 1, backgroundColor: '#FFF', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: '#F1F3F5', alignItems: 'center' },
  statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  statLabel: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant, textTransform: 'uppercase', marginTop: 2 },

  section: { marginBottom: 32 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  badge: { backgroundColor: colors.primary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { color: '#FFF', fontSize: 10, fontFamily: 'Inter-Bold' },

  orderCard: { backgroundColor: '#FFF', borderRadius: 28, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#F1F3F5', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 10, elevation: 2 },
  orderHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  hubIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  storeName: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface },
  proBadge: { backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  proBadgeText: { color: '#FFF', fontSize: 8, fontFamily: 'Inter-Black', letterSpacing: 0.5 },
  orderId: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusBadgeText: { fontFamily: 'Inter-Bold', fontSize: 9, letterSpacing: 0.5 },
  
  orderFooter: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F8F9FA', paddingTop: 16 },
  locationRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  locationText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, opacity: 0.5 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 16, maxWidth: 200 },

  fab: { position: 'absolute', bottom: 32, right: 32, width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 }
})
