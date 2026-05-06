import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator, Platform } from 'react-native'
import { useState, useCallback } from 'react'
import { useFocusEffect, router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp, SlideInRight } from 'react-native-reanimated'
import { StatusBar } from 'expo-status-bar'

export default function VaultScreen() {
  const profile = useAuthStore(state => state.profile)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [transactions, setTransactions] = useState<any[]>([])
  
  const [metrics, setMetrics] = useState({
    availableBalance: 0,
    pendingFunds: 0,
    totalEarned: 0
  })

  const loadVaultData = async () => {
    if (!profile || profile.role !== 'seller') {
      setLoading(false)
      return
    }

    try {
      const { data: store } = await supabase.from('stores').select('id').eq('owner_id', profile.id).single()
      if (!store) return

      const { data: orders, error } = await supabase
        .from('orders')
        .select('*')
        .eq('store_id', store.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      let pending = 0
      let earned = 0
      
      orders.forEach(order => {
        if (order.status === 'delivered' || order.status === 'completed') {
          earned += order.total
        } else if (['confirmed', 'shipped', 'payment_submitted'].includes(order.status)) {
          pending += order.total
        }
      })

      setMetrics({
        availableBalance: earned, // Simple logic: delivered funds are available
        pendingFunds: pending,
        totalEarned: earned
      })
      setTransactions(orders)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadVaultData()
    }, [profile])
  )

  const onRefresh = () => {
    setRefreshing(true)
    loadVaultData()
  }

  if (profile?.role !== 'seller') {
    return (
      <View style={styles.emptyContainer}>
        <StatusBar style="dark" />
        <View style={styles.emptyIconBox}>
          <Feather name="shield" size={48} color={colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>The Vault</Text>
        <Text style={styles.emptyDesc}>Exclusive earnings dashboard for verified ADDE sellers. Start selling to unlock your financial hub.</Text>
        <TouchableOpacity style={styles.becomeSellerBtn} onPress={() => router.push('/become-seller')}>
          <Text style={styles.becomeSellerText}>Apply to Sell</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ADDE Vault</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.circleIconBtn} onPress={() => router.push('/store/analytics')}>
            <Feather name="bar-chart-2" size={20} color={colors.onSurface} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleIconBtn} onPress={() => router.push('/vault/withdraw')}>
            <Feather name="arrow-up-circle" size={20} color={colors.onSurface} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <Animated.View entering={FadeInUp} style={styles.balanceCard}>
          <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.balanceGradient}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Feather name="info" size={16} color="rgba(255,255,255,0.6)" />
            </View>
            <Text style={styles.balanceAmount}>
              <Text style={styles.currencySymbol}>ETB</Text> {metrics.availableBalance.toLocaleString()}
            </Text>
            <TouchableOpacity 
              style={styles.withdrawAction}
              onPress={() => router.push('/vault/withdraw')}
            >
              <Text style={styles.withdrawText}>Withdraw Funds</Text>
              <Feather name="arrow-right" size={18} color={colors.primary} />
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconBox, { backgroundColor: '#FFF9DB' }]}>
              <Feather name="clock" size={20} color="#F59F00" />
            </View>
            <Text style={styles.metricVal}>ETB {metrics.pendingFunds.toLocaleString()}</Text>
            <Text style={styles.metricLab}>Pending Escrow</Text>
          </View>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconBox, { backgroundColor: '#E7F5FF' }]}>
              <Feather name="trending-up" size={20} color="#1C7ED6" />
            </View>
            <Text style={styles.metricVal}>ETB {metrics.totalEarned.toLocaleString()}</Text>
            <Text style={styles.metricLab}>Total Earnings</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Financial Actions</Text>
        <View style={styles.actionsList}>
          <TouchableOpacity style={styles.actionItem} onPress={() => router.push('/vault/payouts')}>
            <View style={[styles.actionIcon, { backgroundColor: '#F3F0FF' }]}>
              <Feather name="calendar" size={20} color="#7950F2" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>Payout History</Text>
              <Text style={styles.actionSub}>View past bank transfers</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#ADB5BD" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem} onPress={() => router.push('/vault/tax')}>
            <View style={[styles.actionIcon, { backgroundColor: '#EBFBEE' }]}>
              <Feather name="file-text" size={20} color="#40C057" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitle}>Tax Documents</Text>
              <Text style={styles.actionSub}>Annual earnings report</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#ADB5BD" />
          </TouchableOpacity>
        </View>

        <View style={styles.txHeader}>
          <Text style={styles.sectionLabel}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => router.push('/vault/transactions')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {transactions.length === 0 ? (
          <View style={styles.emptyTx}>
            <Text style={styles.emptyTxText}>No transactions yet</Text>
          </View>
        ) : (
          transactions.slice(0, 5).map(tx => (
            <Animated.View entering={SlideInRight} key={tx.id} style={styles.txCard}>
              <View style={[styles.txIconBox, { backgroundColor: tx.status === 'delivered' ? '#EBFBEE' : '#FFF5F5' }]}>
                <Feather 
                  name={tx.status === 'delivered' ? "arrow-down-left" : "clock"} 
                  size={18} 
                  color={tx.status === 'delivered' ? "#40C057" : "#6C757D"} 
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.txTitle}>Order #{tx.id.substring(0, 8)}</Text>
                <Text style={styles.txMeta}>{new Date(tx.created_at).toLocaleDateString()} • {tx.status}</Text>
              </View>
              <Text style={[styles.txPrice, { color: tx.status === 'delivered' ? '#40C057' : '#6C757D' }]}>
                +ETB {tx.total.toLocaleString()}
              </Text>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20 },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  headerRight: { flexDirection: 'row', gap: 12 },
  circleIconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassBorder },
  
  scrollContent: { padding: 24, paddingBottom: 100 },
  
  balanceCard: { borderRadius: radius['2xl'], overflow: 'hidden', elevation: 8, shadowColor: colors.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 15 },
  balanceGradient: { padding: 32 },
  balanceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  balanceLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 1 },
  balanceAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 42, color: '#FFF' },
  currencySymbol: { fontSize: 24, color: 'rgba(255,255,255,0.5)' },
  withdrawAction: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', alignSelf: 'flex-start', paddingHorizontal: 20, paddingVertical: 12, borderRadius: radius.full, marginTop: 24 },
  withdrawText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.primary },
  
  metricsGrid: { flexDirection: 'row', gap: 16, marginTop: 24, marginBottom: 32 },
  metricCard: { flex: 1, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.glassBorder },
  metricIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  metricVal: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  metricLab: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 4 },
  
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 16 },
  actionsList: { gap: 12, marginBottom: 32 },
  actionItem: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  actionSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  
  txHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  seeAll: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  txCard: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  txIconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  txMeta: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 2 },
  txPrice: { fontFamily: 'Manrope-Bold', fontSize: 15 },
  
  emptyTx: { alignItems: 'center', paddingVertical: 40 },
  emptyTxText: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD' },
  
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: '#FFF' },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginBottom: 12 },
  emptyDesc: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  becomeSellerBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 16, borderRadius: radius.full },
  becomeSellerText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
