import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, Dimensions, Platform } from 'react-native'
import { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { i18n } from '@/lib/i18n'
import { colors, radius, spacing, fontSizes } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { BlurView } from 'expo-blur'
import Animated, { FadeInUp, FadeInDown, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function WalletScreen() {
  const profile = useAuthStore(state => state.profile)
  const [wallet, setWallet] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Holographic shimmer animation
  const shimmerX = useSharedValue(-width)
  useEffect(() => {
    shimmerX.value = withRepeat(
      withTiming(width * 2, { duration: 3000 }),
      -1,
      false
    )
  }, [])

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }))

  useEffect(() => {
    fetchWallet()
    
    const sub = supabase
      .channel('wallet_changes')
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'wallets', 
        filter: `user_id=eq.${profile?.id}` 
      }, () => {
        fetchWallet()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(sub)
    }
  }, [profile])

  const fetchWallet = async () => {
    if (!profile) return
    const { data: walletData } = await supabase.from('wallets').select('*').eq('user_id', profile.id).single()
    if (walletData) {
      setWallet(walletData)
      const { data: txData } = await supabase.from('financial_requests')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(10)
      if (txData) setTransactions(txData)
    }
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Dynamic Background Blobs */}
      <View style={styles.bgBlobContainer}>
        <View style={[styles.blob, { top: -50, left: -50, backgroundColor: colors.primary, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { bottom: 100, right: -100, backgroundColor: colors.secondary, width: 300, height: 300, opacity: 0.1 }]} />
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchWallet} tintColor={colors.secondary} />}
      >
        {/* Transparent Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ADDE PAY</Text>
          <TouchableOpacity onPress={() => router.push('/wallet/settings')} style={styles.iconBtn}>
            <Feather name="settings" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Platinum Card */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.cardContainer}>
          <LinearGradient 
            colors={['#1a2e22', '#0d1f18']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            {/* Shimmer Effect */}
            <Animated.View style={[styles.shimmer, shimmerStyle]}>
              <LinearGradient 
                colors={['transparent', 'rgba(255,255,255,0.03)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <View style={styles.cardTop}>
              <View>
                <Text style={styles.cardType}>PLATINUM PREFERRED</Text>
                <Text style={styles.cardName}>{profile?.display_name?.toUpperCase() || 'VALUED MEMBER'}</Text>
              </View>
              <View style={styles.chip} />
            </View>

            <View style={styles.balanceSection}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <View style={styles.balanceRow}>
                <Text style={styles.currency}>ETB</Text>
                <Text style={styles.balanceValue}>{wallet?.available_balance?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '0.00'}</Text>
              </View>
              {wallet?.locked_balance > 0 && (
                <View style={styles.lockedBox}>
                  <Feather name="lock" size={10} color="rgba(255,255,255,0.6)" />
                  <Text style={styles.lockedText}>Locked in Escrow: ETB {wallet.locked_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
                </View>
              )}
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.cardNumber}>••••  ••••  ••••  {profile?.id?.slice(-4)}</Text>
              <View style={styles.brand}>
                <Text style={styles.brandText}>ADDE</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Quick Actions - Floating Glass */}
        <View style={styles.actionGrid}>
          <ActionItem icon="plus" label={i18n.t('wallet.topUp')} color={colors.secondary} onPress={() => router.push('/wallet/topup')} />
          <ActionItem icon="arrow-up-right" label={i18n.t('common.send') || 'Send'} color={colors.info} onPress={() => router.push('/wallet/scan')} />
          <ActionItem icon="download" label={i18n.t('wallet.withdraw')} color={colors.warning} onPress={() => router.push('/wallet/withdraw')} />
          <ActionItem icon="grid" label={i18n.t('common.utilities') || 'Utilities'} color={colors.primaryFixed} onPress={() => router.push('/wallet/utility')} />
        </View>

        {/* Transaction History Section */}
        <View style={styles.historySection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{i18n.t('wallet.transactionHistory')}</Text>
            <TouchableOpacity onPress={() => router.push('/wallet/history')}>
              <Text style={styles.seeAll}>{i18n.t('common.seeAll') || 'See All'}</Text>
            </TouchableOpacity>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={40} color="rgba(255,255,255,0.1)" />
              <Text style={styles.emptyText}>No recent activity</Text>
            </View>
          ) : (
            transactions.map((tx, idx) => (
              <Animated.View key={tx.id} entering={FadeInDown.delay(idx * 100)}>
                <TransactionRow tx={tx} />
              </Animated.View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  )
}

function ActionItem({ icon, label, color, onPress }: any) {
  return (
    <TouchableOpacity style={styles.actionItem} onPress={onPress}>
      <BlurView intensity={20} tint="light" style={styles.actionBlur}>
        <View style={[styles.actionIcon, { backgroundColor: color + '20' }]}>
          <Feather name={icon} size={22} color={color} />
        </View>
      </BlurView>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

function TransactionRow({ tx }: { tx: any }) {
  const isCredit = tx.amount > 0
  const typeIcon = tx.type === 'topup' ? 'plus-circle' : tx.type === 'purchase' ? 'shopping-bag' : 'refresh-cw'
  
  return (
    <BlurView intensity={10} tint="dark" style={styles.txBlur}>
      <View style={styles.txRow}>
        <View style={styles.txIconContainer}>
          <Feather name={typeIcon} size={18} color="#FFF" opacity={0.6} />
        </View>
        <View style={styles.txInfo}>
          <Text style={styles.txTitle}>{tx.type?.toUpperCase()}</Text>
          <Text style={styles.txDate}>{new Date(tx.created_at).toLocaleDateString()}</Text>
        </View>
        <View style={styles.txAmountContainer}>
          <Text style={[styles.txAmount, { color: isCredit ? colors.secondary : '#FFF' }]}>
            {isCredit ? '+' : '-'}{Math.abs(tx.amount).toLocaleString()}
          </Text>
          <Text style={styles.txStatus}>SUCCESS</Text>
        </View>
      </View>
    </BlurView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  bgBlobContainer: { ...StyleSheet.absoluteFillObject },
  blob: { position: 'absolute', borderRadius: 200 },
  
  scrollContent: { paddingBottom: 40 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingTop: 60, 
    paddingHorizontal: 20,
    marginBottom: 20 
  },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF', letterSpacing: 2 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  
  cardContainer: { paddingHorizontal: 20 },
  card: { 
    height: 220, 
    borderRadius: 32, 
    padding: 24, 
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden'
  },
  shimmer: { ...StyleSheet.absoluteFillObject, opacity: 0.5 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardType: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5 },
  cardName: { fontFamily: 'Manrope-Bold', fontSize: 14, color: '#FFF', marginTop: 4 },
  chip: { width: 40, height: 30, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  
  balanceSection: { marginVertical: 10 },
  balanceLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  currency: { fontFamily: 'Manrope-Bold', fontSize: 20, color: 'rgba(255,255,255,0.4)' },
  balanceValue: { fontFamily: 'Manrope-Bold', fontSize: 38, color: '#FFF' },
  
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardNumber: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.4)', letterSpacing: 2 },
  brand: { opacity: 0.8 },
  brandText: { fontFamily: 'Manrope-Bold', fontSize: 22, color: '#FFF' },
  
  lockedBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  lockedText: { fontFamily: 'Inter-Medium', fontSize: 10, color: 'rgba(255,255,255,0.6)' },
  
  actionGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginVertical: 32 },
  actionItem: { alignItems: 'center', width: (width - 40) / 4 },
  actionBlur: { borderRadius: 20, overflow: 'hidden', marginBottom: 8 },
  actionIcon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' },
  
  historySection: { paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  seeAll: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.secondary },
  
  txBlur: { borderRadius: 20, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  txRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  txIconContainer: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txInfo: { flex: 1 },
  txTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },
  txDate: { fontFamily: 'Inter-Medium', fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  txAmountContainer: { alignItems: 'flex-end' },
  txAmount: { fontFamily: 'Manrope-Bold', fontSize: 16 },
  txStatus: { fontFamily: 'Inter-Black', fontSize: 8, color: colors.secondary, letterSpacing: 1, marginTop: 4 },
  
  emptyState: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.2)', marginTop: 12 }
})

