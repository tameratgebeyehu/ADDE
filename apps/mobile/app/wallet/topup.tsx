import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { LinearGradient } from 'expo-linear-gradient'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'

const PAYMENT_METHODS = [
  { id: 'telebirr', name: 'Telebirr', icon: 'smartphone' as const, color: '#005D9A', badge: 'POPULAR' },
  { id: 'chapa', name: 'Chapa / Card', icon: 'credit-card' as const, color: '#16D28C', badge: null },
  { id: 'cbe', name: 'CBE Birr', icon: 'briefcase' as const, color: '#E8A800', badge: null },
]

const QUICK_AMOUNTS = ['500', '1000', '2000', '5000']

export default function TopUpScreen() {
  const profile = useAuthStore(state => state.profile)
  const [amount, setAmount] = useState('1000')
  const [selectedMethod, setSelectedMethod] = useState(PAYMENT_METHODS[0].id)
  const [loading, setLoading] = useState(false)
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletId, setWalletId] = useState<string | null>(null)

  useEffect(() => {
    async function initWallet() {
      if (!profile) return
      let { data: wallet } = await supabase.from('wallets').select('id, balance').eq('user_id', profile.id).single()
      if (!wallet) {
        const { data: created } = await supabase.from('wallets').insert({ user_id: profile.id, balance: 0 }).select().single()
        wallet = created
      }
      if (wallet) {
        setWalletId(wallet.id)
        setWalletBalance(wallet.balance || 0)
      }
    }
    initWallet()
  }, [profile])

  const handleTopUp = async () => {
    const num = parseFloat(amount)
    if (isNaN(num) || num < 100) {
      Alert.alert('Invalid Amount', 'Minimum top-up is ETB 100.')
      return
    }
    if (!walletId) { Alert.alert('Error', 'Wallet not ready. Please try again.'); return }

    setLoading(true)

    // Simulate payment gateway — in production, redirect to Chapa/Telebirr
    setTimeout(async () => {
      try {
        await supabase.from('transactions').insert({
          wallet_id: walletId,
          type: 'topup',
          amount: num,
          reference: `${selectedMethod.toUpperCase()}-${Date.now()}`,
          status: 'completed',
        })

        const { data: current } = await supabase.from('wallets').select('balance').eq('id', walletId).single()
        if (current) {
          await supabase.from('wallets').update({ balance: current.balance + num }).eq('id', walletId)
        }

        Alert.alert('✅ Top-Up Successful!', `ETB ${num.toLocaleString()} added to your ADDE Wallet.`, [
          { text: 'Done', onPress: () => router.back() },
        ])
      } catch (e: any) {
        Alert.alert('Failed', e.message)
      } finally {
        setLoading(false)
      }
    }, 2500)
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />

      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.hero}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.heroLabel}>ADDE WALLET</Text>
        <Text style={styles.heroBalance}>ETB {walletBalance.toLocaleString()}</Text>
        <Text style={styles.heroSub}>Current Balance</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionLabel}>Select Amount (ETB)</Text>
          <View style={styles.quickAmounts}>
            {QUICK_AMOUNTS.map(q => (
              <TouchableOpacity
                key={q}
                style={[styles.quickChip, amount === q && styles.quickChipActive]}
                onPress={() => setAmount(q)}
              >
                <Text style={[styles.quickChipText, amount === q && styles.quickChipTextActive]}>
                  {parseInt(q).toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.customAmountBox}>
            <Text style={styles.currencyLabel}>ETB</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="Enter amount"
              placeholderTextColor="#ADB5BD"
            />
          </View>
          <Text style={styles.amountHint}>Minimum ETB 100 • Maximum ETB 50,000 per transaction</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={styles.sectionLabel}>Payment Method</Text>
          <View style={styles.methodList}>
            {PAYMENT_METHODS.map(method => (
              <TouchableOpacity
                key={method.id}
                style={[styles.methodCard, selectedMethod === method.id && styles.methodCardActive]}
                onPress={() => setSelectedMethod(method.id)}
              >
                <View style={[styles.methodIconBox, { backgroundColor: method.color + '15' }]}>
                  <Feather name={method.icon} size={22} color={method.color} />
                </View>
                <Text style={[styles.methodName, selectedMethod === method.id && styles.methodNameActive]}>
                  {method.name}
                </Text>
                {method.badge && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularBadgeText}>{method.badge}</Text>
                  </View>
                )}
                <View style={[styles.radio, selectedMethod === method.id && styles.radioActive]}>
                  {selectedMethod === method.id && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Amount</Text>
            <Text style={styles.summaryVal}>ETB {parseFloat(amount || '0').toLocaleString()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Fee</Text>
            <Text style={[styles.summaryVal, { color: '#40C057' }]}>FREE</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { fontFamily: 'Manrope-Bold', color: colors.onSurface }]}>Total</Text>
            <Text style={[styles.summaryVal, { fontFamily: 'Manrope-ExtraBold', color: colors.primary, fontSize: 18 }]}>
              ETB {parseFloat(amount || '0').toLocaleString()}
            </Text>
          </View>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.payBtn, loading && { opacity: 0.7 }]}
          onPress={handleTopUp}
          disabled={loading}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFF" />
              <Text style={styles.payBtnText}>Processing...</Text>
            </View>
          ) : (
            <Text style={styles.payBtnText}>
              Top Up ETB {parseFloat(amount || '0').toLocaleString()}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  hero: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 40 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  heroLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.6)', letterSpacing: 2 },
  heroBalance: { fontFamily: 'Manrope-ExtraBold', fontSize: 52, color: '#FFF', lineHeight: 60 },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 4 },

  scrollContent: { padding: 24, paddingBottom: 120 },
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16, marginTop: 8 },

  quickAmounts: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickChip: { flex: 1, height: 44, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center' },
  quickChipActive: { backgroundColor: colors.primary + '10', borderColor: colors.primary },
  quickChipText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#6C757D' },
  quickChipTextActive: { color: colors.primary },

  customAmountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 20, marginBottom: 8 },
  currencyLabel: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.primary, marginRight: 8 },
  amountInput: { flex: 1, height: 64, fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onSurface },
  amountHint: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginBottom: 32 },

  methodList: { gap: 12 },
  methodCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  methodCardActive: { backgroundColor: '#FFF', borderColor: colors.primary },
  methodIconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  methodName: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 15, color: '#6C757D' },
  methodNameActive: { color: colors.onSurface },
  popularBadge: { backgroundColor: '#339AF0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  popularBadgeText: { fontFamily: 'Inter-Black', fontSize: 9, color: '#FFF' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#DEE2E6', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },

  summaryCard: { marginTop: 32, backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.glassBorder },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  summaryLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D' },
  summaryVal: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  summaryDivider: { height: 1, backgroundColor: '#DEE2E6', marginVertical: 8 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  payBtn: { backgroundColor: colors.primary, height: 60, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10 },
  payBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
})
