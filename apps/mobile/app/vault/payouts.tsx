import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform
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
import Animated, { FadeInDown } from 'react-native-reanimated'

// Mock upcoming payout data (in a real app, this comes from a payouts table)
const UPCOMING_PAYOUTS = [
  { date: 'Tuesday, May 5', amount: 4500, daysLeft: 5 },
]

const PAYOUT_HISTORY = [
  { date: 'Apr 28, 2026', amount: 12400, method: 'CBE Birr', ref: 'PAY-001' },
  { date: 'Apr 14, 2026', amount: 8700, method: 'Telebirr', ref: 'PAY-002' },
  { date: 'Mar 31, 2026', amount: 15600, method: 'CBE Birr', ref: 'PAY-003' },
  { date: 'Mar 17, 2026', amount: 9200, method: 'CBE Birr', ref: 'PAY-004' },
]

export default function PayoutScheduleScreen() {
  const profile = useAuthStore(state => state.profile)
  const [loading, setLoading] = useState(false)
  const [balance, setBalance] = useState(0)

  useFocusEffect(useCallback(() => {
    async function fetchBalance() {
      if (!profile) return
      const { data } = await supabase.from('wallets').select('balance').eq('user_id', profile.id).single()
      if (data) setBalance(data.balance)
    }
    fetchBalance()
  }, [profile]))

  const totalPaidOut = PAYOUT_HISTORY.reduce((s, p) => s + p.amount, 0)

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Payout Schedule</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Balance Card */}
        <View style={styles.balanceRow}>
          <View style={styles.balanceStat}>
            <Text style={styles.balStatLabel}>VAULT BALANCE</Text>
            <Text style={styles.balStatVal}>ETB {balance.toLocaleString()}</Text>
          </View>
          <View style={styles.balSep} />
          <View style={styles.balanceStat}>
            <Text style={styles.balStatLabel}>TOTAL PAID OUT</Text>
            <Text style={styles.balStatVal}>ETB {totalPaidOut.toLocaleString()}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Next Payout */}
        {UPCOMING_PAYOUTS.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100)}>
            <Text style={styles.sectionLabel}>Next Payout</Text>
            {UPCOMING_PAYOUTS.map((payout, idx) => (
              <View key={idx} style={styles.nextPayoutCard}>
                <View style={styles.nextPayoutLeft}>
                  <View style={styles.calIconBox}>
                    <Feather name="calendar" size={22} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.nextPayoutDate}>{payout.date}</Text>
                    <Text style={styles.nextPayoutDays}>in {payout.daysLeft} days</Text>
                  </View>
                </View>
                <View style={styles.nextPayoutRight}>
                  <Text style={styles.nextPayoutAmount}>ETB {payout.amount.toLocaleString()}</Text>
                  <Text style={styles.nextPayoutLabel}>Estimated</Text>
                </View>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Payout Bank */}
        <Animated.View entering={FadeInDown.delay(150)} style={styles.bankCard}>
          <View style={styles.bankLeft}>
            <View style={styles.bankIconBox}>
              <Feather name="credit-card" size={20} color="#339AF0" />
            </View>
            <View>
              <Text style={styles.bankName}>Commercial Bank of Ethiopia</Text>
              <Text style={styles.bankAccount}>Account ending in •••• 4215</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.changeBtn}>
            <Text style={styles.changeBtnText}>Change</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* History */}
        <Text style={styles.sectionLabel}>Payout History</Text>
        <View style={styles.historyCard}>
          {PAYOUT_HISTORY.map((payout, idx) => (
            <Animated.View
              entering={FadeInDown.delay(200 + idx * 60)}
              key={payout.ref}
              style={[styles.historyRow, idx < PAYOUT_HISTORY.length - 1 && styles.historyRowBorder]}
            >
              <View style={styles.historyLeft}>
                <View style={styles.historyCheck}>
                  <Feather name="check" size={13} color="#40C057" />
                </View>
                <View>
                  <Text style={styles.historyRef}>{payout.ref}</Text>
                  <Text style={styles.historyDate}>{payout.date} · {payout.method}</Text>
                </View>
              </View>
              <Text style={styles.historyAmt}>ETB {payout.amount.toLocaleString()}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Schedule Info */}
        <View style={styles.infoCard}>
          <Feather name="info" size={16} color={colors.primary} />
          <Text style={styles.infoText}>
            ADDE processes payouts every 2 weeks. Funds are transferred to your registered bank account. Processing takes 1–2 business days.
          </Text>
        </View>

        {/* Withdraw CTA */}
        <TouchableOpacity
          style={styles.withdrawBtn}
          onPress={() => router.push('/vault/withdraw')}
        >
          <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.withdrawGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Feather name="arrow-up-circle" size={20} color="#FFF" />
            <Text style={styles.withdrawText}>Request Early Withdrawal</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },

  balanceRow: { flexDirection: 'row', alignItems: 'center' },
  balanceStat: { flex: 1, alignItems: 'center' },
  balStatLabel: { fontFamily: 'Inter-Bold', fontSize: 9, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5, marginBottom: 8 },
  balStatVal: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: '#FFF' },
  balSep: { width: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.15)' },

  scrollContent: { padding: 20, paddingBottom: 80 },

  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface, marginBottom: 14, marginTop: 8 },

  nextPayoutCard: { backgroundColor: '#FFF', borderRadius: radius.xl, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, borderWidth: 1, borderColor: colors.glassBorder },
  nextPayoutLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  calIconBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  nextPayoutDate: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  nextPayoutDays: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  nextPayoutRight: { alignItems: 'flex-end' },
  nextPayoutAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: colors.primary },
  nextPayoutLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 2 },

  bankCard: { backgroundColor: '#FFF', borderRadius: radius.xl, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, borderWidth: 1, borderColor: colors.glassBorder },
  bankLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  bankIconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#E7F5FF', alignItems: 'center', justifyContent: 'center' },
  bankName: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  bankAccount: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  changeBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassBorder },
  changeBtnText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary },

  historyCard: { backgroundColor: '#FFF', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, overflow: 'hidden', marginBottom: 20 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  historyRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  historyLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyCheck: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#EBFBEE', alignItems: 'center', justifyContent: 'center' },
  historyRef: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  historyDate: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 2 },
  historyAmt: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },

  infoCard: { flexDirection: 'row', gap: 10, backgroundColor: colors.primary + '08', padding: 16, borderRadius: radius.xl, marginBottom: 24 },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#495057', lineHeight: 18 },

  withdrawBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden', marginBottom: 20 },
  withdrawGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  withdrawText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
})
