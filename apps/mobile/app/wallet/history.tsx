import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Platform, RefreshControl
} from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect, useCallback } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { format, isToday, isYesterday, parseISO } from 'date-fns'

const PAGE_SIZE = 15

export default function TransactionHistoryScreen() {
  const profile = useAuthStore(state => state.profile)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(0)

  const fetchTransactions = async (pageNumber: number, isRefresh = false) => {
    if (!profile) return

    try {
      // 1. Get wallet
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', profile.id)
        .single()

      if (!wallet) {
        if (isRefresh) setRefreshing(false)
        else setLoading(false)
        return
      }

      // 2. Get transactions
      const from = pageNumber * PAGE_SIZE
      const to = from + PAGE_SIZE - 1

      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('wallet_id', wallet.id)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      const newTx = data || []
      
      if (isRefresh) {
        setTransactions(newTx)
      } else {
        setTransactions(prev => [...prev, ...newTx])
      }

      setHasMore(newTx.length === PAGE_SIZE)
      setPage(pageNumber)

    } catch (e: any) {
      console.log('Error fetching history', e.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    fetchTransactions(0)
  }, [profile])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchTransactions(0, true)
  }, [profile])

  const loadMore = () => {
    if (loadingMore || !hasMore || loading) return
    setLoadingMore(true)
    fetchTransactions(page + 1)
  }

  const getTxDetails = (tx: any) => {
    const isPositive = tx.amount > 0
    let icon = 'dollar-sign'
    let iconColor = isPositive ? '#40C057' : colors.onSurface
    let iconBg = isPositive ? '#EBFBEE' : '#F1F3F5'
    let title = 'Transaction'

    switch (tx.type) {
      case 'topup':
        title = 'Wallet Top-Up'
        icon = 'arrow-down-left'
        break
      case 'withdrawal':
        title = 'Withdrawal'
        icon = 'arrow-up-right'
        iconColor = '#F03E3E'
        iconBg = '#FFF5F5'
        break
      case 'utility_payment':
        title = 'Utility Bill'
        icon = 'zap'
        iconColor = '#F59F00'
        iconBg = '#FFF9DB'
        break
      case 'payout':
        title = 'Store Payout'
        icon = 'briefcase'
        iconColor = colors.primary
        iconBg = colors.primary + '15'
        break
      case 'order_payment':
        title = 'Order Payment'
        icon = 'shopping-bag'
        break
      case 'escrow_release':
        title = 'Escrow Release'
        icon = 'shield'
        iconColor = '#339AF0'
        iconBg = '#E7F5FF'
        break
    }

    return { title, icon, iconColor, iconBg, isPositive }
  }

  const groupTransactions = () => {
    const grouped: { [key: string]: any[] } = {}
    transactions.forEach(tx => {
      const date = tx.created_at ? parseISO(tx.created_at) : new Date()
      let key = format(date, 'MMMM yyyy')
      
      if (isToday(date)) key = 'Today'
      else if (isYesterday(date)) key = 'Yesterday'
      
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(tx)
    })
    
    return Object.keys(grouped).map(title => ({ title, data: grouped[title] }))
  }

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const { title, icon, iconColor, iconBg, isPositive } = getTxDetails(item)
    const date = item.created_at ? parseISO(item.created_at) : new Date()

    return (
      <Animated.View entering={FadeInDown.delay(index * 40)} style={styles.txCard}>
        <View style={[styles.txIconBox, { backgroundColor: iconBg }]}>
          <Feather name={icon as any} size={20} color={iconColor} />
        </View>
        <View style={styles.txBody}>
          <Text style={styles.txTitle} numberOfLines={1}>{title}</Text>
          <Text style={styles.txRef} numberOfLines={1}>{item.reference || 'N/A'}</Text>
        </View>
        <View style={styles.txRight}>
          <Text style={[styles.txAmount, { color: isPositive ? '#40C057' : colors.onSurface }]}>
            {isPositive ? '+' : ''}ETB {Math.abs(item.amount).toLocaleString()}
          </Text>
          <Text style={styles.txTime}>{format(date, 'h:mm a')}</Text>
        </View>
      </Animated.View>
    )
  }

  if (loading && transactions.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const sections = groupTransactions()

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <TouchableOpacity style={styles.filterBtn}>
          <Feather name="filter" size={20} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      {/* List */}
      <FlatList
        data={sections}
        keyExtractor={item => item.title}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Feather name="file-text" size={32} color="#ADB5BD" />
            </View>
            <Text style={styles.emptyTitle}>No Transactions Yet</Text>
            <Text style={styles.emptyDesc}>Your wallet activity will appear here once you start transacting.</Text>
          </View>
        }
        renderItem={({ item: section }) => (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.data.map((tx, idx) => (
              <View key={tx.id || idx}>
                {renderItem({ item: tx, index: idx })}
              </View>
            ))}
          </View>
        )}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : null
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 24 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  filterBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  listContent: { padding: 20, paddingBottom: 40 },
  
  section: { marginBottom: 24 },
  sectionTitle: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#ADB5BD', letterSpacing: 1, marginBottom: 12, textTransform: 'uppercase' },

  txCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: radius.xl, marginBottom: 10, borderWidth: 1, borderColor: colors.glassBorder },
  txIconBox: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  txBody: { flex: 1, marginRight: 10 },
  txTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface, marginBottom: 4 },
  txRef: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD' },
  
  txRight: { alignItems: 'flex-end' },
  txAmount: { fontFamily: 'Manrope-Bold', fontSize: 16, marginBottom: 4 },
  txTime: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD' },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, paddingHorizontal: 40 },
  emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 8 },
  emptyDesc: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#868E96', textAlign: 'center', lineHeight: 22 },

  footerLoader: { paddingVertical: 20, alignItems: 'center' }
})
