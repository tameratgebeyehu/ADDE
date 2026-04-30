import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, ActivityIndicator, RefreshControl, Platform
} from 'react-native'
import { router } from 'expo-router'
import { useState, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

// --- Mini bar chart component (pure RN, no 3rd party) ---
function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <View style={chartStyles.container}>
      {data.map((item, idx) => (
        <View key={idx} style={chartStyles.barCol}>
          <View style={chartStyles.barTrack}>
            <Animated.View
              entering={FadeInRight.delay(idx * 60).duration(400)}
              style={[chartStyles.barFill, { height: `${(item.value / max) * 100}%` }]}
            />
          </View>
          <Text style={chartStyles.barLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  )
}

const chartStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 8, paddingTop: 8 },
  barCol: { flex: 1, alignItems: 'center', gap: 8 },
  barTrack: { flex: 1, width: '100%', backgroundColor: '#F1F3F5', borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: 6 },
  barLabel: { fontFamily: 'Inter-Medium', fontSize: 9, color: '#ADB5BD' },
})

// --- Stat metric card ---
function MetricCard({ label, value, sub, icon, iconColor, iconBg, delay = 0 }: any) {
  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={metricStyles.card}>
      <View style={[metricStyles.iconBox, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <Text style={metricStyles.value}>{value}</Text>
      <Text style={metricStyles.label}>{label}</Text>
      {sub && <Text style={metricStyles.sub}>{sub}</Text>}
    </Animated.View>
  )
}

const metricStyles = StyleSheet.create({
  card: { flex: 1, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.glassBorder, gap: 6 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  value: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: colors.onSurface },
  label: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#6C757D' },
  sub: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.primary },
})

// --- Main Screen ---
export default function SellerAnalyticsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    avgOrderValue: 0,
    conversionOrders: 0,
    totalProducts: 0,
  })

  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [topProducts, setTopProducts] = useState<any[]>([])
  const [monthlyData, setMonthlyData] = useState<{ label: string; value: number }[]>([])

  const loadAnalytics = async () => {
    if (!profile) return
    try {
      // Get store
      const { data: store } = await supabase
        .from('stores')
        .select('id, name, rating, review_count, is_verified')
        .eq('owner_id', profile.id)
        .single()

      if (!store) { setLoading(false); setRefreshing(false); return }

      // Orders
      const { data: orders } = await supabase
        .from('orders')
        .select('*, order_items(id, quantity, unit_price, products(title))')
        .eq('store_id', store.id)
        .order('created_at', { ascending: false })

      if (orders) {
        const completed = orders.filter(o => ['delivered', 'completed'].includes(o.status))
        const pending = orders.filter(o => ['pending', 'confirmed', 'shipped'].includes(o.status))
        const totalRev = completed.reduce((s, o) => s + (o.total || 0), 0)

        setStats({
          totalRevenue: totalRev,
          totalOrders: orders.length,
          pendingOrders: pending.length,
          completedOrders: completed.length,
          avgOrderValue: completed.length > 0 ? Math.round(totalRev / completed.length) : 0,
          conversionOrders: orders.length > 0 ? Math.round((completed.length / orders.length) * 100) : 0,
          totalProducts: 0,
        })

        setRecentOrders(orders.slice(0, 5))

        // Build monthly chart (last 6 months)
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        const now = new Date()
        const monthly = Array.from({ length: 6 }).map((_, i) => {
          const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
          const label = months[d.getMonth()]
          const value = completed
            .filter(o => {
              const od = new Date(o.created_at)
              return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear()
            })
            .reduce((s, o) => s + (o.total || 0), 0)
          return { label, value }
        })
        setMonthlyData(monthly)

        // Top products by revenue
        const productMap: Record<string, { title: string; revenue: number; qty: number }> = {}
        orders.forEach(order => {
          order.order_items?.forEach((item: any) => {
            const key = item.products?.title || 'Unknown'
            if (!productMap[key]) productMap[key] = { title: key, revenue: 0, qty: 0 }
            productMap[key].revenue += item.unit_price * item.quantity
            productMap[key].qty += item.quantity
          })
        })
        setTopProducts(Object.values(productMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5))
      }

      // Products count
      const { count } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', store.id)

      setStats(prev => ({ ...prev, totalProducts: count || 0 }))
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(useCallback(() => { loadAnalytics() }, [profile]))

  const onRefresh = () => { setRefreshing(true); loadAnalytics() }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'completed': case 'delivered': return { color: '#40C057', bg: '#EBFBEE', label: 'Completed' }
      case 'pending': return { color: '#F59F00', bg: '#FFF9DB', label: 'Pending' }
      case 'confirmed': return { color: '#339AF0', bg: '#E7F5FF', label: 'Confirmed' }
      case 'shipped': return { color: '#7950F2', bg: '#F3F0FF', label: 'Shipped' }
      default: return { color: '#ADB5BD', bg: '#F8F9FA', label: status }
    }
  }

  if (loading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Gradient Header */}
      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerLabel}>SELLER ANALYTICS</Text>
            <Text style={styles.headerTitle}>Store Performance</Text>
          </View>
          <TouchableOpacity
            style={styles.payoutBtn}
            onPress={() => router.push('/vault/payouts')}
          >
            <Feather name="calendar" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Revenue Hero */}
        <View style={styles.heroRevenue}>
          <Text style={styles.heroLabel}>TOTAL REVENUE</Text>
          <Text style={styles.heroValue}>ETB {stats.totalRevenue.toLocaleString()}</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatVal}>{stats.totalOrders}</Text>
              <Text style={styles.heroStatLab}>Orders</Text>
            </View>
            <View style={styles.heroStatSep} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatVal}>{stats.conversionOrders}%</Text>
              <Text style={styles.heroStatLab}>Completion</Text>
            </View>
            <View style={styles.heroStatSep} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatVal}>ETB {stats.avgOrderValue.toLocaleString()}</Text>
              <Text style={styles.heroStatLab}>Avg Order</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Metric Cards */}
        <Text style={styles.sectionTitle}>Overview</Text>
        <View style={styles.metricRow}>
          <MetricCard
            label="Completed"
            value={stats.completedOrders}
            sub="orders fulfilled"
            icon="check-circle"
            iconColor="#40C057"
            iconBg="#EBFBEE"
            delay={100}
          />
          <MetricCard
            label="Pending"
            value={stats.pendingOrders}
            sub="awaiting action"
            icon="clock"
            iconColor="#F59F00"
            iconBg="#FFF9DB"
            delay={150}
          />
          <MetricCard
            label="Products"
            value={stats.totalProducts}
            sub="active listings"
            icon="package"
            iconColor="#339AF0"
            iconBg="#E7F5FF"
            delay={200}
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/vault/withdraw')}>
            <View style={[styles.actionIcon, { backgroundColor: colors.primary + '10' }]}>
              <Feather name="arrow-up-circle" size={22} color={colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Withdraw</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/vault/payouts')}>
            <View style={[styles.actionIcon, { backgroundColor: '#339AF0' + '10' }]}>
              <Feather name="calendar" size={22} color="#339AF0" />
            </View>
            <Text style={styles.actionLabel}>Payouts</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/vault/tax')}>
            <View style={[styles.actionIcon, { backgroundColor: '#7950F2' + '10' }]}>
              <Feather name="file-text" size={22} color="#7950F2" />
            </View>
            <Text style={styles.actionLabel}>Tax Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/product/new')}>
            <View style={[styles.actionIcon, { backgroundColor: '#40C057' + '10' }]}>
              <Feather name="plus-circle" size={22} color="#40C057" />
            </View>
            <Text style={styles.actionLabel}>Add Product</Text>
          </TouchableOpacity>
        </View>

        {/* Revenue Chart */}
        {monthlyData.length > 0 && (
          <Animated.View entering={FadeInDown.delay(250)} style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Revenue (6 months)</Text>
              <Text style={styles.chartTotal}>ETB {stats.totalRevenue.toLocaleString()}</Text>
            </View>
            <BarChart data={monthlyData} />
          </Animated.View>
        )}

        {/* Top Products */}
        {topProducts.length > 0 && (
          <Animated.View entering={FadeInDown.delay(300)}>
            <Text style={styles.sectionTitle}>Top Products by Revenue</Text>
            <View style={styles.card}>
              {topProducts.map((product, idx) => {
                const pct = topProducts[0].revenue > 0
                  ? Math.round((product.revenue / topProducts[0].revenue) * 100)
                  : 0
                return (
                  <View key={idx} style={[styles.productRow, idx < topProducts.length - 1 && styles.productRowBorder]}>
                    <View style={styles.productRank}>
                      <Text style={styles.productRankNum}>#{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.productNameRow}>
                        <Text style={styles.productName} numberOfLines={1}>{product.title}</Text>
                        <Text style={styles.productRevenue}>ETB {product.revenue.toLocaleString()}</Text>
                      </View>
                      <View style={styles.productBarBg}>
                        <View style={[styles.productBarFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={styles.productQty}>{product.qty} units sold</Text>
                    </View>
                  </View>
                )
              })}
            </View>
          </Animated.View>
        )}

        {/* Recent Orders */}
        {recentOrders.length > 0 && (
          <Animated.View entering={FadeInDown.delay(350)}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Recent Orders</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/orders')}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.card}>
              {recentOrders.map((order, idx) => {
                const cfg = getStatusConfig(order.status)
                return (
                  <View key={order.id} style={[styles.orderRow, idx < recentOrders.length - 1 && styles.orderRowBorder]}>
                    <View style={styles.orderLeft}>
                      <Text style={styles.orderId} numberOfLines={1}>Order #{order.id.slice(-6).toUpperCase()}</Text>
                      <Text style={styles.orderDate}>
                        {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
                      <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                    <Text style={styles.orderTotal}>ETB {order.total?.toLocaleString()}</Text>
                  </View>
                )
              })}
            </View>
          </Animated.View>
        )}

        {/* Empty State */}
        {stats.totalOrders === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Feather name="bar-chart-2" size={48} color="#DEE2E6" />
            </View>
            <Text style={styles.emptyTitle}>No data yet</Text>
            <Text style={styles.emptySub}>Your analytics will appear here once you receive your first order.</Text>
            <TouchableOpacity style={styles.addProductBtn} onPress={() => router.push('/product/new')}>
              <Feather name="plus" size={16} color="#FFF" />
              <Text style={styles.addProductText}>Add Your First Product</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5, textAlign: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF', textAlign: 'center', marginTop: 2 },
  payoutBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  heroRevenue: {},
  heroLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5, marginBottom: 8 },
  heroValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 48, color: '#FFF', lineHeight: 56, marginBottom: 24 },
  heroStats: { flexDirection: 'row', gap: 0 },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatVal: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  heroStatLab: { fontFamily: 'Inter-Medium', fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  heroStatSep: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.15)' },

  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 80 },

  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface, marginBottom: 14, marginTop: 8 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 8 },
  seeAllText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  metricRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },

  actionRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionCard: { flex: 1, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 14, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.glassBorder },
  actionIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.onSurface, textAlign: 'center' },

  chartCard: { backgroundColor: '#FFF', borderRadius: radius.xl, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: colors.glassBorder },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  chartTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  chartTotal: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  card: { backgroundColor: '#FFF', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, overflow: 'hidden', marginBottom: 24 },

  productRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  productRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  productRank: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  productRankNum: { fontFamily: 'Inter-Black', fontSize: 11, color: '#ADB5BD' },
  productNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  productName: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface, flex: 1, marginRight: 8 },
  productRevenue: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.primary },
  productBarBg: { height: 4, backgroundColor: '#F1F3F5', borderRadius: 2, marginBottom: 4, overflow: 'hidden' },
  productBarFill: { height: 4, backgroundColor: colors.primary + '60', borderRadius: 2 },
  productQty: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD' },

  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  orderRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  orderLeft: { flex: 1 },
  orderId: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  orderDate: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 11 },
  orderTotal: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },

  emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 1, borderColor: colors.glassBorder },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 10 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20, marginBottom: 28 },
  addProductBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: radius.full },
  addProductText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },
})
