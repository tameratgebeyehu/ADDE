import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInUp } from 'react-native-reanimated'

export default function WithdrawScreen() {
  const profile = useAuthStore(state => state.profile)
  const [amount, setAmount] = useState('')
  const [methods, setMethods] = useState<any[]>([])
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null)
  const [wallet, setWallet] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [profile])

  const fetchData = async () => {
    if (!profile) return
    
    // Get Wallet
    const { data: walletData } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', profile.id)
      .single()
    if (walletData) setWallet(walletData)

    // Get Payout Methods
    const { data: methodsData } = await supabase
      .from('payout_methods')
      .select('*')
      .eq('user_id', profile.id)
    if (methodsData) {
      setMethods(methodsData)
      const def = methodsData.find(m => m.is_default) || methodsData[0]
      if (def) setSelectedMethod(def.id)
    }
    setLoading(false)
  }

  const handleWithdraw = async () => {
    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to withdraw.')
      return
    }

    if (numAmount > (wallet?.available_balance || 0)) {
      Alert.alert('Insufficient Balance', 'You cannot withdraw more than your available balance.')
      return
    }

    if (!selectedMethod) {
      Alert.alert('Method Required', 'Please select or add a payout method.')
      return
    }

    setSubmitting(true)
    try {
      const method = methods.find(m => m.id === selectedMethod)
      const destination = method ? `${method.provider} - ${method.account_number}` : 'Unknown'
      
      const { data, error } = await supabase.rpc('request_withdrawal', {
        p_amount: numAmount,
        p_destination: destination
      })

      if (error) throw error

      Alert.alert(
        'Withdrawal Requested',
        `Your request for ETB ${numAmount.toLocaleString()} has been submitted and is pending review.`,
        [{ text: 'View History', onPress: () => router.push('/wallet') }]
      )
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Withdraw Funds</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.balanceSummary}>
          <Text style={styles.balanceLabel}>Available for Withdrawal</Text>
          <Text style={styles.balanceValue}>ETB {wallet?.available_balance?.toLocaleString() || '0.00'}</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Amount to Withdraw</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.currencyPrefix}>ETB</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor="#ADB5BD"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.label}>Withdraw to</Text>
          <TouchableOpacity onPress={() => router.push('/wallet/payout-methods')}>
            <Text style={styles.addBtn}>+ Add New</Text>
          </TouchableOpacity>
        </View>

        {methods.length === 0 ? (
          <TouchableOpacity 
            style={styles.emptyMethod} 
            onPress={() => router.push('/wallet/payout-methods')}
          >
            <Feather name="plus-circle" size={24} color={colors.primary} />
            <Text style={styles.emptyMethodText}>Link a bank account or mobile money</Text>
          </TouchableOpacity>
        ) : (
          methods.map(m => (
            <TouchableOpacity 
              key={m.id} 
              style={[styles.methodItem, selectedMethod === m.id && styles.methodSelected]}
              onPress={() => setSelectedMethod(m.id)}
            >
              <View style={styles.methodIcon}>
                <Feather name="home" size={20} color={selectedMethod === m.id ? colors.primary : '#ADB5BD'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.methodName}>{m.provider}</Text>
                <Text style={styles.methodAccount}>•••• {m.account_number.slice(-4)}</Text>
              </View>
              {selectedMethod === m.id && (
                <Feather name="check-circle" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))
        )}

        <View style={styles.infoBox}>
          <Feather name="clock" size={16} color="#6C757D" />
          <Text style={styles.infoText}>Withdrawals are typically processed within 24-48 business hours after manual security review.</Text>
        </View>

        <TouchableOpacity 
          style={[styles.withdrawBtn, (submitting || !amount) && styles.btnDisabled]} 
          onPress={handleWithdraw}
          disabled={submitting || !amount}
        >
          {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.withdrawBtnText}>Confirm Withdrawal</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  content: { padding: 24 },
  balanceSummary: { backgroundColor: colors.primary + '08', padding: 20, borderRadius: radius.xl, alignItems: 'center', marginBottom: 32 },
  balanceLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant, marginBottom: 8 },
  balanceValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.primary },

  inputGroup: { marginBottom: 32 },
  label: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 12 },
  amountInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, paddingHorizontal: 20, height: 64, borderWidth: 1, borderColor: '#E9ECEF' },
  currencyPrefix: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurfaceVariant, marginRight: 12 },
  amountInput: { flex: 1, fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  addBtn: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },

  emptyMethod: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20, borderRadius: radius.xl, borderStyle: 'dashed', borderWidth: 2, borderColor: colors.primary + '30', marginBottom: 32 },
  emptyMethodText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.primary },

  methodItem: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: '#E9ECEF', marginBottom: 12 },
  methodSelected: { borderColor: colors.primary, backgroundColor: colors.primary + '05' },
  methodIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  methodName: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface },
  methodAccount: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },

  infoBox: { flexDirection: 'row', gap: 12, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.lg, marginTop: 12, marginBottom: 40 },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', lineHeight: 18 },

  withdrawBtn: { height: 60, backgroundColor: colors.primary, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  btnDisabled: { opacity: 0.5 },
  withdrawBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
