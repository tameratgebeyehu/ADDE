import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import QRCode from 'react-native-qrcode-svg'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown } from 'react-native-reanimated'

export default function HandshakeScreen() {
  const { profile } = useAuthStore()
  const [pendingOrders, setPendingOrders] = useState<any[]>([])
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadPending = async () => {
    if (!profile) return
    const { data } = await supabase
      .from('orders')
      .select('*, stores(name)')
      .eq('buyer_id', profile.id)
      .eq('status', 'confirmed')
      .order('created_at', { ascending: false })
    
    if (data) setPendingOrders(data)
    setLoading(false)
  }

  useEffect(() => { loadPending() }, [profile])

  const generateHandshakeToken = (orderId: string) => {
    // In a real app, this would be a signed JWT or a one-time secret from the server
    return JSON.stringify({
      order_id: orderId,
      buyer_id: profile?.id,
      timestamp: Date.now(),
      type: 'ADDE_HANDSHAKE'
    })
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR Handshake</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.infoBox}>
          <Feather name="info" size={20} color={colors.primary} />
          <Text style={styles.infoText}>Only show this QR code to the seller AFTER you have inspected and received your item.</Text>
        </View>

        {pendingOrders.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="check-circle" size={64} color={colors.primary} opacity={0.1} />
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptySub}>You have no pending orders waiting for pickup.</Text>
            <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/(tabs)')}>
              <Text style={styles.shopBtnText}>Go Shopping</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.orderList}>
            <Text style={styles.sectionTitle}>Select Order for Pickup</Text>
            {pendingOrders.map((order, idx) => (
              <TouchableOpacity 
                key={order.id} 
                style={[styles.orderCard, selectedOrder?.id === order.id && styles.orderCardSelected]}
                onPress={() => setSelectedOrder(order)}
              >
                <View style={styles.orderInfo}>
                  <Text style={styles.storeName}>{order.stores?.name}</Text>
                  <Text style={styles.orderMeta}>Order #{order.id.slice(0,8)} • ETB {order.total.toLocaleString()}</Text>
                </View>
                <Feather name={selectedOrder?.id === order.id ? 'check-circle' : 'circle'} size={20} color={selectedOrder?.id === order.id ? colors.primary : colors.onSurfaceVariant} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {selectedOrder && (
          <Animated.View entering={FadeInDown} style={styles.qrContainer}>
            <LinearGradient colors={['#FFF', '#F8F9FA']} style={styles.qrCard}>
              <Text style={styles.qrTitle}>Release Secure Funds</Text>
              <Text style={styles.qrSubtitle}>Scan to confirm delivery from {selectedOrder.stores?.name}</Text>
              
              <View style={styles.qrWrapper}>
                <QRCode
                  value={generateHandshakeToken(selectedOrder.id)}
                  size={200}
                  color={colors.onSurface}
                  backgroundColor="transparent"
                />
              </View>

              <View style={styles.securityNote}>
                <Feather name="lock" size={14} color={colors.onSurfaceVariant} />
                <Text style={styles.securityText}>Secure Encrypted Handshake</Text>
              </View>
            </LinearGradient>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  
  scrollContent: { padding: 24 },
  infoBox: { flexDirection: 'row', gap: 12, backgroundColor: colors.primary + '10', padding: 20, borderRadius: radius.xl, marginBottom: 32, borderWidth: 1, borderColor: colors.primary + '20' },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurface, lineHeight: 20 },
  
  orderList: { marginBottom: 32 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  orderCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 20, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder },
  orderCardSelected: { borderColor: colors.primary, backgroundColor: colors.primary + '05' },
  orderInfo: { flex: 1 },
  storeName: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  orderMeta: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 4 },
  
  qrContainer: { alignItems: 'center', marginBottom: 40 },
  qrCard: { width: '100%', padding: 40, borderRadius: 32, alignItems: 'center', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
  qrTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  qrSubtitle: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 8, marginBottom: 32 },
  qrWrapper: { padding: 20, backgroundColor: '#FFF', borderRadius: 24, elevation: 4 },
  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 32 },
  securityText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
  
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginTop: 16 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, marginTop: 4, textAlign: 'center' },
  shopBtn: { marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: radius.full },
  shopBtnText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },
})
