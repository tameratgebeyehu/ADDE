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
  { id: 'telebirr', name: 'Telebirr', icon: 'smartphone' as const, color: '#005D9A', badge: 'FAST', accountName: 'ADDE LOGISTICS', accountNo: '0900123456' },
  { id: 'cbe', name: 'CBE Birr', icon: 'home' as const, color: '#800080', badge: 'OFFICIAL', accountName: 'ADDE LOGISTICS PLC', accountNo: '1000123456789' },
]

const QUICK_AMOUNTS = ['500', '1000', '2000', '5000']

export default function TopUpScreen() {
  const profile = useAuthStore(state => state.profile)
  const [amount, setAmount] = useState('1000')
  const [selectedMethod, setSelectedMethod] = useState(PAYMENT_METHODS[0])
  const [transactionId, setTransactionId] = useState('')
  const [loading, setLoading] = useState(false)
  const [walletBalance, setWalletBalance] = useState(0)

  useEffect(() => {
    async function initWallet() {
      if (!profile) return
      const { data: wallet } = await supabase.from('wallets').select('available_balance').eq('user_id', profile.id).single()
      if (wallet) {
        setWalletBalance(wallet.available_balance || 0)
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
    if (!transactionId.trim()) {
      Alert.alert('Required', 'Please enter the Transaction ID / Reference Number from your transfer receipt.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.rpc('request_topup', {
        p_amount: num,
        p_reference_id: transactionId.trim(),
        p_receipt_image: null
      })

      if (error) throw error

      Alert.alert(
        'Request Submitted', 
        `Your top-up request for ETB ${num.toLocaleString()} is pending verification. Your balance will be updated once confirmed by an Admin.`, 
        [{ text: 'Done', onPress: () => router.back() }]
      )
    } catch (e: any) {
      Alert.alert('Failed', e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />

      <LinearGradient 
        colors={['#1a2e22', '#0d1f18']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.heroLabel}>ADDE BALANCE</Text>
        <Text style={styles.heroBalance}>ETB {walletBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        <Text style={styles.heroSub}>Available Balance</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionLabel}>1. Select Payment Method</Text>
          <View style={styles.methodList}>
            {PAYMENT_METHODS.map(method => (
              <TouchableOpacity
                key={method.id}
                style={[styles.methodCard, selectedMethod.id === method.id && styles.methodCardActive]}
                onPress={() => setSelectedMethod(method)}
              >
                <View style={[styles.methodIconBox, { backgroundColor: method.color + '15' }]}>
                  <Feather name={method.icon} size={22} color={method.color} />
                </View>
                <Text style={[styles.methodName, selectedMethod.id === method.id && styles.methodNameActive]}>
                  {method.name}
                </Text>
                {method.badge && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularBadgeText}>{method.badge}</Text>
                  </View>
                )}
                <View style={[styles.radio, selectedMethod.id === method.id && styles.radioActive]}>
                  {selectedMethod.id === method.id && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)} style={{ marginTop: 24 }}>
          <Text style={styles.sectionLabel}>2. Transfer Funds</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>Please send exactly the amount you wish to top up to our official {selectedMethod.name} account:</Text>
            <View style={styles.accountBox}>
              <Text style={styles.accountName}>{selectedMethod.accountName}</Text>
              <Text style={styles.accountNo}>{selectedMethod.accountNo}</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={{ marginTop: 24 }}>
          <Text style={styles.sectionLabel}>3. Amount & Verification</Text>
          <View style={styles.customAmountBox}>
            <Text style={styles.currencyLabel}>ETB</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#ADB5BD"
            />
          </View>

          <View style={styles.txBox}>
            <Feather name="hash" size={20} color="#ADB5BD" style={{ marginRight: 12 }} />
            <TextInput
              style={styles.txInput}
              value={transactionId}
              onChangeText={setTransactionId}
              placeholder="Enter Transaction ID from receipt"
              placeholderTextColor="#ADB5BD"
            />
          </View>
          <Text style={styles.amountHint}>Your balance will be updated once an admin verifies the transaction ID.</Text>
        </Animated.View>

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
              <Text style={styles.payBtnText}>Submitting...</Text>
            </View>
          ) : (
            <Text style={styles.payBtnText}>
              Submit ETB {parseFloat(amount || '0').toLocaleString()}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  hero: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 40, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  heroLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: 'rgba(255,255,255,0.6)', letterSpacing: 2 },
  heroBalance: { fontFamily: 'Manrope-ExtraBold', fontSize: 40, color: '#FFF', lineHeight: 50 },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 4 },

  scrollContent: { padding: 24, paddingBottom: 140 },
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#343A40', marginBottom: 16 },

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

  infoCard: { backgroundColor: '#E8F4F8', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#D0EBF2' },
  infoText: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#005D9A', marginBottom: 12 },
  accountBox: { backgroundColor: '#FFF', padding: 16, borderRadius: 12 },
  accountName: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#343A40', marginBottom: 4 },
  accountNo: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.primary, letterSpacing: 1 },

  customAmountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: 16, borderWidth: 1, borderColor: '#E9ECEF', paddingHorizontal: 20, marginBottom: 12 },
  currencyLabel: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: '#868E96', marginRight: 12 },
  amountInput: { flex: 1, height: 60, fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: '#343A40' },
  
  txBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: 16, borderWidth: 1, borderColor: '#E9ECEF', paddingHorizontal: 20, marginBottom: 8 },
  txInput: { flex: 1, height: 60, fontFamily: 'Inter-Medium', fontSize: 15, color: '#343A40' },
  amountHint: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#868E96', marginTop: 4, lineHeight: 18 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24, backgroundColor: '#FFF' },
  payBtn: { backgroundColor: colors.primary, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12 },
  payBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
})
