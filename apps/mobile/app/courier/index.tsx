import { useState, useEffect, useCallback } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, ORDER_STATUS_CONFIG } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'

export default function CourierDashboard() {
  const profile = useAuthStore(state => state.profile)
  const [deliveries, setDeliveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDeliveries = async () => {
    // For MVP: couriers see orders that are confirmed or shipped to deliver them
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        buyer:buyer_id(display_name, phone),
        stores(name, address)
      `)
      .in('status', ['confirmed', 'shipped', 'out_for_delivery'])
      .order('created_at', { ascending: false })
    
    if (data) setDeliveries(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchDeliveries()
  }, [])

  const handleScan = () => {
    router.push('/courier/scan')
  }

  const renderItem = useCallback(({ item, index }: any) => {
    const statusConfig = ORDER_STATUS_CONFIG[item.status as keyof typeof ORDER_STATUS_CONFIG]

    return (
      <Animated.View entering={FadeInDown.delay(index * 50)} style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.orderId}>Order #{item.id.split('-')[0].toUpperCase()}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '15' }]}>
            <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
          </View>
        </View>

        <View style={styles.locations}>
          <View style={styles.locRow}>
            <View style={styles.iconBoxStore}>
              <Feather name="box" size={14} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locLabel}>Pickup from Store</Text>
              <Text style={styles.locText} numberOfLines={1}>{item.stores.name}</Text>
              <Text style={styles.locSubText} numberOfLines={1}>{item.stores.address}</Text>
            </View>
          </View>

          <View style={styles.locLine} />

          <View style={styles.locRow}>
            <View style={styles.iconBoxBuyer}>
              <Feather name="map-pin" size={14} color="#E67700" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locLabel}>Deliver to Buyer</Text>
              <Text style={styles.locText} numberOfLines={1}>{item.buyer.display_name}</Text>
              <Text style={styles.locSubText} numberOfLines={2}>{item.delivery_address}</Text>
              <Text style={styles.locSubText}>{item.buyer.phone}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.feeLabel}>Delivery Fee</Text>
            <Text style={styles.feeAmount}>ETB {item.shipping_fee.toLocaleString()}</Text>
          </View>
          <TouchableOpacity style={styles.mapBtn}>
            <Feather name="navigation" size={16} color="#FFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    )
  }, [])

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <LinearGradient colors={['#102A22', colors.primary]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Courier Hub</Text>
          <View style={{ width: 44 }} />
        </View>
        
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{deliveries.length}</Text>
            <Text style={styles.statLabel}>Active Tasks</Text>
          </View>
          <View style={styles.statDivider} />
          <TouchableOpacity style={styles.scanBtn} onPress={handleScan} activeOpacity={0.8}>
            <Feather name="maximize" size={20} color={colors.primary} />
            <Text style={styles.scanBtnText}>Scan Delivery QR</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <FlatList
        data={deliveries}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyBox}>
            <Feather name="check-circle" size={48} color={colors.primary + '40'} />
            <Text style={styles.emptyText}>No pending deliveries!</Text>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingTop: 60, paddingBottom: 30, paddingHorizontal: 24, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 30 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: '#FFF' },
  
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statBox: { flex: 1 },
  statVal: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: '#FFF' },
  statLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  statDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 20 },
  
  scanBtn: { flex: 1.5, backgroundColor: '#FFF', borderRadius: radius.xl, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 5 },
  scanBtnText: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.primary },

  list: { padding: 24, paddingBottom: 100 },
  
  card: { backgroundColor: '#FFF', borderRadius: radius['2xl'], padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2, borderWidth: 1, borderColor: colors.glassBorder },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  orderId: { fontFamily: 'Inter-Black', fontSize: 13, color: '#ADB5BD' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' },

  locations: { position: 'relative', paddingLeft: 10, marginBottom: 20 },
  locLine: { position: 'absolute', left: 23, top: 24, bottom: 24, width: 2, backgroundColor: '#F1F3F5', borderStyle: 'dashed' },
  locRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start', marginVertical: 8 },
  iconBoxStore: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  iconBoxBuyer: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E6770015', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  locLabel: { fontFamily: 'Inter-SemiBold', fontSize: 11, color: '#ADB5BD', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  locText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface, marginBottom: 2 },
  locSubText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F8F9FA' },
  feeLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },
  feeAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: '#40C057' },
  mapBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },

  emptyBox: { alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 40 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 16, color: '#ADB5BD', marginTop: 16 }
})
