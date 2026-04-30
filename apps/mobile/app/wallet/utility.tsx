import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'

const UTILITIES = [
  { id: 'electricity', name: 'Electricity', icon: 'zap', color: '#FFD700' },
  { id: 'water', name: 'Water & Sewerage', icon: 'droplet', color: '#00BFFF' },
  { id: 'telecom', name: 'Ethio Telecom', icon: 'smartphone', color: '#32CD32' },
  { id: 'dstv', name: 'DSTV / Canal+', icon: 'tv', color: '#FF4500' },
]

export default function UtilityBillScreen() {
  const { profile } = useAuthStore()
  const [selectedUtility, setSelectedUtility] = useState(UTILITIES[0])
  const [customerId, setCustomerId] = useState('')
  const [amount, setAmount] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [balance, setBalance] = useState(0)

  useState(() => {
    async function fetchBalance() {
      if (!profile) return
      const { data } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', profile.id)
        .single()
      if (data) setBalance(data.balance)
    }
    fetchBalance()
  })

  const handlePayment = async () => {
    const numAmount = parseFloat(amount)
    if (!customerId || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid Customer ID and Amount.')
      return
    }

    if (numAmount > balance) {
      Alert.alert('Insufficient Balance', 'Please top up your ADDE Pay wallet.')
      return
    }

    setIsSubmitting(true)
    
    try {
      // 1. Process payment (mocked)
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', profile?.id)
        .single()

      if (!wallet) throw new Error('Wallet not found')

      // Create transaction
      const { error: txError } = await supabase
        .from('transactions')
        .insert({
          wallet_id: wallet.id,
          type: 'bill_payment',
          amount: -numAmount,
          reference: `${selectedUtility.name}: ${customerId}`,
          status: 'completed'
        })

      if (txError) throw txError

      // Update balance
      const { error: updateError } = await supabase
        .from('wallets')
        .update({ balance: balance - numAmount })
        .eq('id', wallet.id)

      if (updateError) throw updateError

      Alert.alert(
        'Payment Successful',
        `ETB ${numAmount.toLocaleString()} paid to ${selectedUtility.name}. Transaction ID: ${Math.random().toString(36).substring(7).toUpperCase()}`,
        [{ text: 'Done', onPress: () => router.back() }]
      )

    } catch (e: any) {
      Alert.alert('Payment Failed', e.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Bill Payments</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>ADDE Pay Balance</Text>
          <Text style={styles.balanceValue}>ETB {balance.toLocaleString()}</Text>
        </View>

        <Text style={styles.sectionLabel}>Select Utility</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.utilityRow}>
          {UTILITIES.map((util) => (
            <TouchableOpacity
              key={util.id}
              style={[
                styles.utilityCard,
                selectedUtility.id === util.id && { borderColor: util.color, borderWidth: 2 }
              ]}
              onPress={() => setSelectedUtility(util)}
            >
              <View style={[styles.iconBox, { backgroundColor: util.color + '20' }]}>
                <Feather name={util.icon as any} size={24} color={util.color} />
              </View>
              <Text style={styles.utilityName}>{util.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer ID / Meter Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter ID here..."
              placeholderTextColor={colors.onSurfaceVariant}
              value={customerId}
              onChangeText={setCustomerId}
              selectionColor={colors.secondary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Amount to Pay</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencyPrefix}>ETB</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0.00"
                placeholderTextColor={colors.onSurfaceVariant}
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
                selectionColor={colors.secondary}
              />
            </View>
          </View>
        </View>

        <View style={styles.notice}>
          <Feather name="info" size={16} color={colors.onSurfaceVariant} style={{ marginRight: spacing[3] }} />
          <Text style={styles.noticeText}>
            Payments are processed instantly. Please double-check your Customer ID before proceeding.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.payBtn, (!amount || isSubmitting) && styles.payBtnDisabled]}
          onPress={handlePayment}
          disabled={!amount || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.payBtnText}>Confirm Payment</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  
  content: { padding: spacing[6] },
  
  balanceCard: { backgroundColor: colors.surfaceContainer, padding: spacing[5], borderRadius: radius.xl, marginBottom: spacing[8], borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center' },
  balanceLabel: { fontFamily: 'Inter-Medium', fontSize: fontSizes.labelMd, color: colors.onSurfaceVariant, marginBottom: 4 },
  balanceValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.secondaryFixed },
  
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.onSurface, marginBottom: spacing[4] },
  utilityRow: { gap: spacing[3], paddingBottom: spacing[4] },
  utilityCard: { width: 110, backgroundColor: colors.surfaceContainer, padding: spacing[4], borderRadius: radius.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.glassBorder },
  iconBox: { width: 48, height: 48, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing[3] },
  utilityName: { fontFamily: 'Inter-SemiBold', fontSize: fontSizes.labelMd, color: colors.onSurface, textAlign: 'center' },
  
  form: { marginTop: spacing[4] },
  inputGroup: { marginBottom: spacing[6] },
  label: { fontFamily: 'Inter-Medium', fontSize: fontSizes.labelMd, color: colors.onSurfaceVariant, marginBottom: spacing[2] },
  input: { backgroundColor: colors.surfaceContainer, borderRadius: radius.md, paddingHorizontal: spacing[4], height: 56, fontFamily: 'Inter-Medium', fontSize: fontSizes.bodyLg, color: colors.onSurface, borderWidth: 1, borderColor: colors.glassBorder },
  
  amountInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, borderRadius: radius.md, paddingHorizontal: spacing[4], height: 64, borderWidth: 1, borderColor: colors.glassBorder },
  currencyPrefix: { fontFamily: 'Inter-Bold', fontSize: fontSizes.titleMd, color: colors.onSurfaceVariant, marginRight: spacing[3] },
  amountInput: { flex: 1, fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  
  notice: { flexDirection: 'row', backgroundColor: colors.surfaceContainerLow, padding: spacing[4], borderRadius: radius.lg, marginBottom: spacing[8] },
  noticeText: { flex: 1, fontFamily: 'Inter-Regular', fontSize: fontSizes.bodySm, color: colors.onSurfaceVariant, lineHeight: 18 },
  
  footer: { padding: spacing[5], backgroundColor: colors.surfaceContainerLow, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  payBtn: { backgroundColor: colors.primary, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  payBtnDisabled: { opacity: 0.5 },
  payBtnText: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.bodyLg, color: colors.onPrimary },
})
