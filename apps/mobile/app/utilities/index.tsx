import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, Dimensions
} from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const PROVIDERS = [
  { id: 'eeu', name: 'Ethiopian Electric Utility', short: 'EEU', icon: 'zap' as const, color: '#F59F00', bg: '#FFF9DB', placeholder: 'Meter number (e.g. 012345)' },
  { id: 'aa_water', name: 'AA Water & Sewerage', short: 'Water', icon: 'droplet' as const, color: '#339AF0', bg: '#E7F5FF', placeholder: 'Customer ID number' },
  { id: 'ethiotelecom', name: 'Ethio Telecom (Postpaid)', short: 'ETC', icon: 'phone' as const, color: '#F03E3E', bg: '#FFF5F5', placeholder: 'Phone number (0911...)' },
  { id: 'safaricom', name: 'Safaricom Ethiopia', short: 'Saf', icon: 'phone-call' as const, color: '#E4002B', bg: '#FFF5F5', placeholder: 'Phone number (0114...)' },
  { id: 'dstv', name: 'DStv Subscription', short: 'DStv', icon: 'tv' as const, color: '#0066CC', bg: '#E7F5FF', placeholder: 'Smart card number' },
  { id: 'internet', name: 'Ethio Telecom Fiber', short: 'Fiber', icon: 'wifi' as const, color: '#7950F2', bg: '#F3F0FF', placeholder: 'Account number' },
]

const QUICK_AMOUNTS = ['200', '500', '1000', '2000']

export default function UtilitiesScreen() {
  const profile = useAuthStore(state => state.profile)
  const [selected, setSelected] = useState<typeof PROVIDERS[0] | null>(null)
  const [customerNumber, setCustomerNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [balance, setBalance] = useState(0)
  const [walletId, setWalletId] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    async function loadWallet() {
      if (!profile) return
      const { data } = await supabase.from('wallets').select('id, balance').eq('user_id', profile.id).single()
      if (data) { setBalance(data.balance); setWalletId(data.id) }
    }
    loadWallet()
  }, [profile])

  const handlePay = async () => {
    if (!selected) { Alert.alert('Select Provider', 'Choose a utility provider first.'); return }
    if (!customerNumber.trim()) { Alert.alert('Required', 'Enter your customer/meter number.'); return }
    const num = parseFloat(amount)
    if (isNaN(num) || num <= 0) { Alert.alert('Invalid Amount', 'Enter a valid amount.'); return }
    if (num > balance) { Alert.alert('Insufficient Balance', `Your wallet balance is ETB ${balance.toLocaleString()}.`); return }
    if (!walletId) { Alert.alert('Wallet Error', 'Could not load wallet.'); return }

    setProcessing(true)
    try {
      await supabase.from('wallets').update({ balance: balance - num }).eq('id', walletId)
      const ref = `${selected.short.toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      await supabase.from('transactions').insert({
        wallet_id: walletId,
        type: 'utility_payment',
        amount: -num,
        reference: `${selected.name} · ${customerNumber} · ${ref}`,
        status: 'completed',
      })
      Alert.alert(
        'Payment Successful',
        `ETB ${num.toLocaleString()} paid to ${selected.name}.\n\nReference: ${ref}`,
        [{ text: 'Done', onPress: () => router.back() }]
      )
    } catch (e: any) {
      Alert.alert('Payment Failed', e.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />

      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerLabel}>ADDE WALLET</Text>
            <Text style={styles.headerTitle}>Utility Payments</Text>
          </View>
          <View style={styles.balChip}>
            <Text style={styles.balChipText}>ETB {balance.toLocaleString()}</Text>
          </View>
        </View>
        <Text style={styles.headerSub}>Pay bills directly from your ADDE Wallet — no middleman</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Provider Grid */}
        <Text style={styles.sectionTitle}>Select Provider</Text>
        <View style={styles.providerGrid}>
          {PROVIDERS.map((p, idx) => {
            const isSelected = selected?.id === p.id
            return (
              <Animated.View entering={FadeInDown.delay(idx * 50)} key={p.id}>
                <TouchableOpacity
                  style={[
                    styles.providerCard,
                    isSelected && { borderColor: p.color, borderWidth: 2, elevation: 4, shadowColor: p.color, shadowOpacity: 0.2 }
                  ]}
                  onPress={() => { setSelected(p); setCustomerNumber('') }}
                >
                  <View style={[styles.providerIconBox, { backgroundColor: p.bg }]}>
                    <Feather name={p.icon} size={22} color={p.color} />
                  </View>
                  <Text style={styles.providerShort}>{p.short}</Text>
                  {isSelected && (
                    <View style={[styles.selectedCheck, { backgroundColor: p.color }]}>
                      <Feather name="check" size={10} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              </Animated.View>
            )
          })}
        </View>

        {/* Payment Form */}
        {selected && (
          <Animated.View entering={FadeInUp.duration(300)} style={styles.formCard}>
            <View style={styles.formHeader}>
              <View style={[styles.formProviderIcon, { backgroundColor: selected.bg }]}>
                <Feather name={selected.icon} size={20} color={selected.color} />
              </View>
              <View>
                <Text style={styles.formProviderName}>{selected.name}</Text>
                <Text style={styles.formProviderSub}>Pay from ADDE Wallet</Text>
              </View>
            </View>

            <Text style={styles.inputLabel}>Customer / Meter Number</Text>
            <View style={styles.inputBox}>
              <Feather name="hash" size={16} color="#ADB5BD" />
              <TextInput
                style={styles.input}
                placeholder={selected.placeholder}
                placeholderTextColor="#ADB5BD"
                value={customerNumber}
                onChangeText={setCustomerNumber}
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.inputLabel}>Amount (ETB)</Text>
            <View style={styles.amountBox}>
              <Text style={styles.amountPrefix}>ETB</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor="#DEE2E6"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.quickAmounts}>
              {QUICK_AMOUNTS.map(q => (
                <TouchableOpacity
                  key={q}
                  style={[styles.quickChip, amount === q && { backgroundColor: selected.bg, borderColor: selected.color }]}
                  onPress={() => setAmount(q)}
                >
                  <Text style={[styles.quickChipText, amount === q && { color: selected.color }]}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {parseFloat(amount) > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Wallet after payment</Text>
                <Text style={[
                  styles.summaryVal,
                  { color: balance - parseFloat(amount) < 0 ? '#F03E3E' : '#40C057' }
                ]}>
                  ETB {Math.max(0, balance - (parseFloat(amount) || 0)).toLocaleString()}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.payBtn, processing && { opacity: 0.6 }]}
              onPress={handlePay}
              disabled={processing}
            >
              {processing ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <LinearGradient
                  colors={[selected.color, selected.color + 'BB']}
                  style={styles.payBtnGradient}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                >
                  <Feather name="send" size={18} color="#FFF" />
                  <Text style={styles.payBtnText}>Pay Now</Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Empty Prompt */}
        {!selected && (
          <View style={styles.emptyPrompt}>
            <Feather name="grid" size={32} color="#DEE2E6" />
            <Text style={styles.emptyText}>Select a provider above to get started</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 28 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  headerLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5 },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF', marginTop: 2 },
  balChip: { backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full },
  balChipText: { fontFamily: 'Manrope-Bold', fontSize: 13, color: '#FFF' },
  headerSub: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 18 },

  scrollContent: { padding: 16, paddingBottom: 80 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface, marginBottom: 14 },

  providerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  providerCard: {
    width: (width - 56) / 3, alignItems: 'center', backgroundColor: '#FFF',
    borderRadius: radius.xl, padding: 14, borderWidth: 1, borderColor: colors.glassBorder,
    position: 'relative',
  },
  providerIconBox: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  providerShort: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurface },
  selectedCheck: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },

  formCard: { backgroundColor: '#FFF', borderRadius: radius['2xl'], padding: 20, borderWidth: 1, borderColor: colors.glassBorder },
  formHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  formProviderIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  formProviderName: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  formProviderSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 2 },

  inputLabel: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginBottom: 8, marginTop: 12 },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: 16, height: 52, marginBottom: 4 },
  input: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface },

  amountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 16, marginBottom: 12 },
  amountPrefix: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.primary, marginRight: 8 },
  amountInput: { flex: 1, height: 60, fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface },

  quickAmounts: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  quickChip: { flex: 1, height: 36, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center' },
  quickChipText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#6C757D' },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8F9FA', padding: 12, borderRadius: radius.lg, marginBottom: 16 },
  summaryLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D' },
  summaryVal: { fontFamily: 'Manrope-Bold', fontSize: 15 },

  payBtn: { height: 56, borderRadius: radius.full, overflow: 'hidden', marginTop: 4 },
  payBtnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  payBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },

  emptyPrompt: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD' },
})
