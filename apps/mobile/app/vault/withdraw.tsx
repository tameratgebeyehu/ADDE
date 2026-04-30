import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform
} from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'

const WITHDRAWAL_METHODS = [
  { id: 'cbe', name: 'CBE Birr', icon: 'home' as const, color: '#1C7ED6', hint: 'Account number' },
  { id: 'telebirr', name: 'Telebirr', icon: 'smartphone' as const, color: '#005D9A', hint: 'Phone number (0912...)' },
  { id: 'chapa', name: 'Chapa / Other Banks', icon: 'credit-card' as const, color: '#16D28C', hint: 'Account number' },
]

const QUICK_AMOUNTS = ['500', '1000', '2500', '5000']

export default function WithdrawFundsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [amount, setAmount] = useState('')
  const [selectedMethod, setSelectedMethod] = useState(WITHDRAWAL_METHODS[0])
  const [accountNumber, setAccountNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [balance, setBalance] = useState(0)
  const [walletId, setWalletId] = useState<string | null>(null)

  useEffect(() => {
    async function fetchWallet() {
      if (!profile) return
      const { data } = await supabase.from('wallets').select('id, balance').eq('user_id', profile.id).single()
      if (data) {
        setBalance(data.balance)
        setWalletId(data.id)
      }
    }
    fetchWallet()
  }, [profile])

  const handleWithdraw = async () => {
    const num = parseFloat(amount)
    if (isNaN(num) || num <= 0) { Alert.alert('Invalid', 'Enter a valid withdrawal amount.'); return }
    if (num > balance) { Alert.alert('Insufficient Balance', `Your available balance is ETB ${balance.toLocaleString()}.`); return }
    if (num < 200) { Alert.alert('Minimum Amount', 'Minimum withdrawal is ETB 200.'); return }
    if (!accountNumber.trim()) { Alert.alert('Required', `Enter your ${selectedMethod.hint}.`); return }
    if (!walletId) { Alert.alert('Error', 'Wallet not found.'); return }

    setSubmitting(true)
    try {
      await supabase.from('transactions').insert({
        wallet_id: walletId,
        type: 'withdrawal',
        amount: -num,
        reference: `${selectedMethod.name} • ${accountNumber}`,
        status: 'pending',
      })
      await supabase.from('wallets').update({ balance: balance - num }).eq('id', walletId)

      Alert.alert(
        '✅ Request Submitted',
        `Your withdrawal of ETB ${num.toLocaleString()} via ${selectedMethod.name} has been submitted and will be processed within 1–2 business days.`,
        [{ text: 'Done', onPress: () => router.back() }]
      )
    } catch (e: any) {
      Alert.alert('Error', e.message)
    } finally {
      setSubmitting(false)
    }
  }

  const numAmount = parseFloat(amount) || 0

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      {/* Gradient header with balance */}
      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Withdraw Funds</Text>
          <View style={{ width: 44 }} />
        </View>
        <Text style={styles.balLabel}>AVAILABLE BALANCE</Text>
        <Text style={styles.balValue}>ETB {balance.toLocaleString()}</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Amount */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionLabel}>How much?</Text>
          <View style={styles.amountBox}>
            <Text style={styles.amountPrefix}>ETB</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              placeholderTextColor="#DEE2E6"
              keyboardType="numeric"
              autoFocus
            />
          </View>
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
          {numAmount > 0 && numAmount > balance && (
            <View style={styles.warningBadge}>
              <Feather name="alert-triangle" size={13} color="#F03E3E" />
              <Text style={styles.warningText}>Exceeds available balance</Text>
            </View>
          )}
        </Animated.View>

        {/* Method */}
        <Animated.View entering={FadeInDown.delay(160)}>
          <Text style={styles.sectionLabel}>Transfer to</Text>
          <View style={styles.methodList}>
            {WITHDRAWAL_METHODS.map(m => (
              <TouchableOpacity
                key={m.id}
                style={[styles.methodCard, selectedMethod.id === m.id && styles.methodCardActive]}
                onPress={() => { setSelectedMethod(m); setAccountNumber('') }}
              >
                <View style={[styles.methodIconBox, { backgroundColor: m.color + '15' }]}>
                  <Feather name={m.icon} size={20} color={m.color} />
                </View>
                <Text style={[styles.methodName, selectedMethod.id === m.id && styles.methodNameActive]}>
                  {m.name}
                </Text>
                <View style={[styles.radio, selectedMethod.id === m.id && styles.radioActive]}>
                  {selectedMethod.id === m.id && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Account Number */}
        <Animated.View entering={FadeInDown.delay(220)}>
          <Text style={styles.sectionLabel}>{selectedMethod.hint}</Text>
          <View style={styles.inputBox}>
            <Feather name={selectedMethod.icon} size={18} color={selectedMethod.color} style={{ marginRight: 12 }} />
            <TextInput
              style={styles.accountInput}
              value={accountNumber}
              onChangeText={setAccountNumber}
              placeholder={selectedMethod.hint}
              placeholderTextColor="#ADB5BD"
              keyboardType={selectedMethod.id === 'telebirr' ? 'phone-pad' : 'default'}
            />
          </View>
        </Animated.View>

        {/* Summary */}
        {numAmount > 0 && numAmount <= balance && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Withdrawal Amount</Text>
              <Text style={styles.summaryVal}>ETB {numAmount.toLocaleString()}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Processing Fee</Text>
              <Text style={[styles.summaryVal, { color: '#40C057' }]}>FREE</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { fontFamily: 'Manrope-Bold', color: colors.onSurface }]}>You receive</Text>
              <Text style={[styles.summaryVal, { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.primary }]}>
                ETB {numAmount.toLocaleString()}
              </Text>
            </View>
          </Animated.View>
        )}

        <View style={styles.infoNote}>
          <Feather name="clock" size={14} color="#6C757D" />
          <Text style={styles.infoText}>
            Withdrawals are processed within 1–2 business days. Minimum amount is ETB 200.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, (submitting || !amount || !accountNumber) && styles.submitBtnDisabled]}
          onPress={handleWithdraw}
          disabled={submitting || !amount || !accountNumber}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient
              colors={numAmount > balance || !amount ? ['#ADB5BD', '#868E96'] : [colors.primary, '#1A4A35']}
              style={styles.btnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Feather name="arrow-up-circle" size={20} color="#FFF" />
              <Text style={styles.submitText}>
                {amount ? `Withdraw ETB ${numAmount.toLocaleString()}` : 'Enter an amount'}
              </Text>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },
  balLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5, marginBottom: 8 },
  balValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 44, color: '#FFF' },

  scrollContent: { padding: 24, paddingBottom: 120 },
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 14, marginTop: 8 },

  amountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 20, marginBottom: 14 },
  amountPrefix: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.primary, marginRight: 8 },
  amountInput: { flex: 1, height: 72, fontFamily: 'Manrope-ExtraBold', fontSize: 36, color: colors.onSurface },

  quickAmounts: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  quickChip: { flex: 1, height: 40, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center' },
  quickChipActive: { backgroundColor: colors.primary + '10', borderColor: colors.primary },
  quickChipText: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#6C757D' },
  quickChipTextActive: { color: colors.primary },

  warningBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  warningText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#F03E3E' },

  methodList: { gap: 12, marginBottom: 8 },
  methodCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  methodCardActive: { backgroundColor: '#FFF', borderColor: colors.primary },
  methodIconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  methodName: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 15, color: '#6C757D' },
  methodNameActive: { color: colors.onSurface },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#DEE2E6', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },

  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: 16, height: 58, marginBottom: 24 },
  accountInput: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface },

  summaryCard: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: colors.glassBorder },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  summaryLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D' },
  summaryVal: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  summaryDivider: { height: 1, backgroundColor: '#DEE2E6', marginVertical: 6 },

  infoNote: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', lineHeight: 18 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  submitBtnDisabled: { opacity: 0.6 },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
})
