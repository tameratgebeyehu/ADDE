import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp } from 'react-native-reanimated'
import ProIntelligencePulse from '@/components/seller/ProIntelligencePulse'

export default function SellerDashboard() {
  const { profile } = useAuthStore()
  const [store, setStore] = useState<any>(null)
  const [stats, setStats] = useState({ sales: 0, orders: 0, products: 0 })
  const [activeOrders, setActiveOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadDashboard = async () => {
    if (!profile) return
    
    // 1. Get Store
    const { data: storeData } = await supabase.from('stores').select('*').eq('owner_id', profile.id).single()
    if (!storeData) {
      setLoading(false)
      return
    }
    setStore(storeData)

    // 2. Get Stats
    const { data: orders } = await supabase.from('orders').select('total').eq('store_id', storeData.id).eq('status', 'delivered')
    const { data: pendingOrders } = await supabase.from('orders').select('id').eq('store_id', storeData.id).eq('status', 'confirmed')
    const { data: lowStock } = await supabase.from('products').select('id').eq('store_id', storeData.id).lt('stock_quantity', 5)

    setStats({
      sales: orders?.reduce((sum, o) => sum + Number(o.total), 0) || 0,
      orders: pendingOrders?.length || 0,
      products: lowStock?.length || 0
    })

    // 3. Active Orders
    const { data: active } = await supabase
      .from('orders')
      .select('*, profiles:buyer_id(display_name, avatar_url)')
      .eq('store_id', storeData.id)
      .in('status', ['confirmed', 'shipped'])
      .order('created_at', { ascending: false })
    
    if (active) setActiveOrders(active)

    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => { loadDashboard() }, [profile])

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  if (!store) {
    return (
      <View style={styles.noStoreContainer}>
        <Feather name="shopping-bag" size={64} color={colors.primary} opacity={0.2} />
        <Text style={styles.noStoreTitle}>No Store Found</Text>
        <Text style={styles.noStoreText}>You haven't created a store yet. Start selling on ADDE today!</Text>
        <TouchableOpacity style={styles.createBtn} onPress={() => router.push('/seller/setup')}>
          <Text style={styles.createBtnText}>Create My Store</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDashboard(); }} />}
      >
        <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.welcomeText}>Business Console</Text>
              <View style={styles.storeRow}>
                <Text style={styles.storeName}>{store.name}</Text>
                {profile?.is_verified && (
                  <View style={styles.verifiedBadge}>
                    <Feather name="check" size={10} color={colors.primary} />
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity style={styles.settingsBtn} onPress={() => router.push('/seller/settings')}>
              <Feather name="settings" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Revenue</Text>
              <Text style={styles.statValue}>ETB {stats.sales.toLocaleString()}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>To Ship</Text>
              <Text style={styles.statValue}>{stats.orders}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Trust Score</Text>
              <Text style={[styles.statValue, { color: '#FFD43B' }]}>{profile?.trust_score || 0}</Text>
            </View>
          </View>
        </LinearGradient>

        {!profile?.is_verified && (
          <TouchableOpacity style={styles.verificationBanner} onPress={() => router.push('/seller/verification')}>
            <View style={styles.vBannerIcon}>
              <Feather name="shield" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.vBannerTitle}>Complete Verification</Text>
              <Text style={styles.vBannerText}>Get your verified badge and increase limits.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.primary} />
          </TouchableOpacity>
        )}

        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/product/new')}>
            <View style={[styles.actionIcon, { backgroundColor: '#E7F5FF' }]}>
              <Feather name="plus-circle" size={24} color="#228BE6" />
            </View>
            <Text style={styles.actionText}>Add Product</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/seller/inventory')}>
            <View style={[styles.actionIcon, { backgroundColor: '#FFF4E6' }]}>
              <Feather name="package" size={24} color="#FD7E14" />
              {stats.products > 0 && <View style={styles.badgeDot} />}
            </View>
            <Text style={styles.actionText}>Inventory</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/wallet')}>
            <View style={[styles.actionIcon, { backgroundColor: '#EBFBEE' }]}>
              <Feather name="dollar-sign" size={24} color="#40C057" />
            </View>
            <Text style={styles.actionText}>Withdraw</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          {profile?.is_pro ? (
            <ProIntelligencePulse storeId={store.id} />
          ) : (
            <>
              <Text style={styles.sectionTitle}>Performance Analytics</Text>
              <View style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <Text style={styles.chartTitle}>Daily Revenue</Text>
                  <Text style={styles.chartTrend}>+12% this week</Text>
                </View>
                <View style={styles.chartRow}>
                  {[40, 70, 45, 90, 65, 80, 100].map((h, i) => (
                    <View key={i} style={styles.chartCol}>
                      <View style={[styles.chartBar, { height: h }]} />
                      <Text style={styles.chartDay}>{['M','T','W','T','F','S','S'][i]}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Orders</Text>
            <TouchableOpacity onPress={() => router.push('/seller/orders')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {activeOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No active orders to process</Text>
            </View>
          ) : (
            activeOrders.map((order, idx) => (
              <Animated.View key={order.id} entering={FadeInUp.delay(idx * 100)} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: order.status === 'confirmed' ? '#E7F5FF' : '#FFF4E6' }]}>
                    <Text style={[styles.statusText, { color: order.status === 'confirmed' ? '#228BE6' : '#FD7E14' }]}>{order.status.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={styles.orderBuyer}>
                  <Text style={styles.buyerLabel}>Buyer:</Text>
                  <Text style={styles.buyerName}>{order.profiles?.display_name || 'Guest User'}</Text>
                </View>
                <View style={styles.orderFooter}>
                  <Text style={styles.orderTotal}>ETB {order.total.toLocaleString()}</Text>
                  <TouchableOpacity style={styles.detailBtn} onPress={() => router.push(`/seller/order/${order.id}`)}>
                    <Text style={styles.detailBtnText}>Manage Order</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ))
          )}
        </View>

        <TouchableOpacity style={styles.proBanner} onPress={() => router.push('/seller/upgrade')}>
          <LinearGradient colors={['#FFD43B', '#FAB005']} style={styles.proGradient}>
            <Feather name="zap" size={24} color="#FFF" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.proTitle}>Upgrade to ADDE Pro</Text>
              <Text style={styles.proText}>Unlock 12 photo uploads, lower fees, and premium search placement.</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 40 },
  
  header: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  welcomeText: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  storeName: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: '#FFF' },
  settingsBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  
  statsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 20 },
  statCard: { flex: 1, alignItems: 'center' },
  statLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  statValue: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)' },
  
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, marginTop: -20 },
  actionBtn: { width: (spacing.width - 72) / 3, backgroundColor: '#FFF', padding: 16, borderRadius: 20, alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  actionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  actionText: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.onSurface, textAlign: 'center' },
  
  section: { paddingHorizontal: 24, marginTop: 32 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  seeAll: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },
  
  orderCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  orderId: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurfaceVariant },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 10 },
  orderBuyer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  buyerLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  buyerName: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface },
  orderFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F3F5', paddingTop: 12 },
  orderTotal: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  detailBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  detailBtnText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#FFF' },
  
  emptyCard: { padding: 40, alignItems: 'center', backgroundColor: '#FFF', borderRadius: 20, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.glassBorder },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  
  proBanner: { marginHorizontal: 24, marginTop: 24, borderRadius: 24, overflow: 'hidden' },
  proGradient: { padding: 20, flexDirection: 'row', alignItems: 'center' },
  proTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  proText: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  
  noStoreContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  noStoreTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginTop: 20 },
  noStoreText: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 12, marginBottom: 32 },
  createBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 16, borderRadius: radius.full },
  createBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },

  badgeDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error, borderWidth: 2, borderColor: '#FFF' },

  chartCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginTop: 12, borderWidth: 1, borderColor: colors.glassBorder },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  chartTitle: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#6C757D' },
  chartTrend: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#40C057' },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 120, paddingHorizontal: 10 },
  chartCol: { alignItems: 'center', gap: 8 },
  chartBar: { width: 14, backgroundColor: colors.primary, borderRadius: 4, opacity: 0.8 },
  chartDay: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#ADB5BD' },

  storeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifiedBadge: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  
  verificationBanner: { margin: 24, marginBottom: 0, padding: 16, backgroundColor: colors.primary + '10', borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.primary + '20' },
  vBannerIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  vBannerTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  vBannerText: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 1 },
})
