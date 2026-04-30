import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp } from 'react-native-reanimated'

export default function CourierEarningsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFinancials()
  }, [])

  const fetchFinancials = async () => {
    if (!profile) return
    
    const [profileRes, transRes] = await Promise.all([
      supabase.from('courier_profiles').select('balance').eq('id', profile.id).single(),
      supabase.from('courier_transactions').select('*').eq('courier_id', profile.id).order('created_at', { ascending: false })
    ])

    if (profileRes.data) setBalance(profileRes.data.balance)
    if (transRes.data) setTransactions(transRes.data)
    setLoading(false)
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Financial Overview</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Wallet Card */}
        <Animated.View entering={FadeInUp} style={styles.walletCard}>
           <LinearGradient colors={['#222', '#000']} style={styles.walletGradient}>
              <View style={styles.walletHeader}>
                 <Text style={styles.walletLabel}>CURRENT BALANCE</Text>
                 <Feather name="shield" size={16} color="rgba(255,255,255,0.4)" />
              </View>
              <View style={styles.balanceRow}>
                 <Text style={styles.currencySymbol}>ETB</Text>
                 <Text style={styles.balanceAmount}>{balance.toLocaleString()}</Text>
              </View>
              <TouchableOpacity style={styles.payoutBtn}>
                 <Text style={styles.payoutText}>Request Payout</Text>
                 <Feather name="arrow-up-right" size={18} color="#000" />
              </TouchableOpacity>
           </LinearGradient>
        </Animated.View>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
           <View style={styles.statBox}>
              <Text style={styles.statLabel}>THIS WEEK</Text>
              <Text style={styles.statValue}>+2,450</Text>
           </View>
           <View style={styles.statBox}>
              <Text style={styles.statLabel}>COMPLETED</Text>
              <Text style={styles.statValue}>18</Text>
           </View>
        </View>

        {/* Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {transactions.length > 0 ? (
            transactions.map((tx, i) => (
              <Animated.View key={tx.id} entering={FadeInUp.delay(i * 50)} style={styles.txRow}>
                <View style={styles.txIconBg}>
                  <Feather 
                    name={tx.type === 'payout' ? 'arrow-up-right' : 'package'} 
                    size={18} 
                    color={tx.type === 'payout' ? '#E03131' : '#0CA678'} 
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>{tx.type.replace('_', ' ').toUpperCase()}</Text>
                  <Text style={styles.txDate}>{new Date(tx.created_at).toLocaleDateString()}</Text>
                </View>
                <Text style={[styles.txAmount, { color: tx.type === 'payout' ? '#E03131' : '#0CA678' }]}>
                  {tx.type === 'payout' ? '-' : '+'}{tx.amount}
                </Text>
              </Animated.View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Feather name="list" size={48} color="#F1F3F5" />
              <Text style={styles.emptyText}>No transactions yet.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#000', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },

  scrollContent: { padding: 20 },
  walletCard: { borderRadius: 32, overflow: 'hidden', marginBottom: 24, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20 },
  walletGradient: { padding: 32 },
  walletHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  walletLabel: { fontFamily: 'Inter-Black', fontSize: 11, color: 'rgba(255,255,255,0.4)', letterSpacing: 1 },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 32 },
  currencySymbol: { fontFamily: 'Manrope-Bold', fontSize: 24, color: 'rgba(255,255,255,0.4)' },
  balanceAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 48, color: '#FFF' },
  payoutBtn: { backgroundColor: colors.primary, height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  payoutText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#000' },

  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  statBox: { flex: 1, backgroundColor: '#F8F9FA', padding: 20, borderRadius: 24, borderWidht: 1, borderColor: '#F1F3F5' },
  statLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: '#ADB5BD', letterSpacing: 1, marginBottom: 8 },
  statValue: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },

  section: { marginBottom: 32 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 20 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#F8F9FA' },
  txIconBg: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface },
  txDate: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  txAmount: { fontFamily: 'Manrope-Bold', fontSize: 16 },

  emptyState: { alignItems: 'center', marginTop: 40, opacity: 0.3 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, marginTop: 12 }
})
