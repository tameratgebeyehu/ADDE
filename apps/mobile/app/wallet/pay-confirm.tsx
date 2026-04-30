import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated'

export default function PayConfirmScreen() {
  const { payload } = useLocalSearchParams()
  const profile = useAuthStore(state => state.profile)
  const [recipient, setRecipient] = useState<any>(null)
  const [amount, setAmount] = useState('')
  const [isFixed, setIsFixed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    async function parsePayload() {
      try {
        const data = JSON.parse(payload as string)
        if (data.amount) {
          setAmount(data.amount.toString())
          setIsFixed(true)
        }
        
        // Fetch Recipient Info (Merchant or User)
        const table = data.type === 'ADDE_PAY_MERCHANT' ? 'stores' : 'profiles'
        const idKey = data.type === 'ADDE_PAY_MERCHANT' ? 'owner_id' : 'id'
        
        const { data: recData } = await supabase
          .from(table)
          .select('*')
          .eq(idKey, data.recipient_id)
          .single()
          
        setRecipient({ ...recData, type: data.type })
      } catch (err) {
        Alert.alert('Error', 'Invalid payment details')
        router.back()
      } finally {
        setLoading(false)
      }
    }
    parsePayload()
  }, [payload])

  const handlePayment = async () => {
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to pay.')
      return
    }

    setPaying(true)
    
    // 1. Check Balance
    const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', profile?.id).single()
    if (!wallet || wallet.balance < numAmount) {
      Alert.alert('Insufficient Balance', 'Your ADDE Pay balance is too low.')
      setPaying(false)
      return
    }

    // 2. Atomic Transaction (Simplified for Demo)
    setTimeout(async () => {
      try {
        // Debit Buyer
        await supabase.rpc('execute_payment_transfer', {
          p_from_wallet: wallet.id,
          p_to_user: recipient.owner_id || recipient.id,
          p_amount: numAmount,
          p_type: recipient.type === 'ADDE_PAY_MERCHANT' ? 'purchase' : 'transfer'
        })

        router.replace({
          pathname: '/wallet/success',
          params: { amount: numAmount, recipient: recipient.name || recipient.display_name }
        })
      } catch (err: any) {
        Alert.alert('Payment Failed', err.message)
        setPaying(false)
      }
    }, 2000)
  }

  if (loading) return (
    <View style={styles.centered}>
      <ActivityIndicator color="#B38728" size="large" />
    </View>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#343A40" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Payment</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <Animated.View entering={ZoomIn.delay(200)} style={styles.recipientCard}>
          <View style={styles.avatarBox}>
            <Feather name={recipient.type === 'ADDE_PAY_MERCHANT' ? "shopping-bag" : "user"} size={32} color="#B38728" />
          </View>
          <Text style={styles.payTo}>PAYING TO</Text>
          <Text style={styles.recipientName}>{recipient.name || recipient.display_name}</Text>
          <Text style={styles.recipientId}>ID: ADDE-{recipient.id.slice(0, 8).toUpperCase()}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400)} style={styles.amountSection}>
          <Text style={styles.amountLabel}>AMOUNT TO PAY</Text>
          <View style={[styles.amountBox, isFixed && styles.amountBoxLocked]}>
            <Text style={styles.currency}>ETB</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              editable={!isFixed}
              autoFocus={!isFixed}
            />
          </View>
          <Text style={styles.balanceHint}>Balance: ETB {profile?.wallet_balance?.toLocaleString() || '0.00'}</Text>
        </Animated.View>

        <View style={styles.paymentSource}>
          <Text style={styles.sourceLabel}>PAYMENT SOURCE</Text>
          <LinearGradient 
            colors={['#BF953F', '#B38728']} 
            style={styles.sourceCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Feather name="shield" size={18} color="rgba(255,255,255,0.7)" />
            <Text style={styles.sourceText}>ADDE Pay Gold Card</Text>
            <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.7)" />
          </LinearGradient>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.payBtn, paying && styles.payBtnDisabled]} 
          onPress={handlePayment}
          disabled={paying}
        >
          {paying ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Feather name="lock" size={20} color="#FFF" />
              <Text style={styles.payBtnText}>Pay ETB {parseFloat(amount || '0').toLocaleString()}</Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.securityText}>Payment secured by 256-bit encryption</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#343A40' },

  content: { flex: 1, padding: 24 },
  recipientCard: { alignItems: 'center', backgroundColor: '#F8F9FA', padding: 24, borderRadius: 32, borderWidth: 1, borderColor: '#F1F3F5', marginBottom: 32 },
  avatarBox: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#B3872815', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  payTo: { fontFamily: 'Inter-Black', fontSize: 10, color: '#ADB5BD', letterSpacing: 2, marginBottom: 8 },
  recipientName: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: '#343A40', textAlign: 'center' },
  recipientId: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 4 },

  amountSection: { marginBottom: 32 },
  amountLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: '#ADB5BD', letterSpacing: 1.5, marginBottom: 12 },
  amountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderBottomWidth: 3, borderBottomColor: '#B38728', paddingBottom: 8 },
  amountBoxLocked: { borderBottomColor: '#DEE2E6', opacity: 0.7 },
  currency: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: '#B38728', marginRight: 12 },
  amountInput: { flex: 1, fontFamily: 'Manrope-ExtraBold', fontSize: 48, color: '#343A40' },
  balanceHint: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 12 },

  paymentSource: { marginTop: 8 },
  sourceLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: '#ADB5BD', letterSpacing: 1.5, marginBottom: 12 },
  sourceCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, gap: 12 },
  sourceText: { flex: 1, fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },

  footer: { padding: 24, paddingBottom: 40 },
  payBtn: { backgroundColor: '#343A40', height: 64, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10 },
  payBtnDisabled: { opacity: 0.7 },
  payBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  securityText: { textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 16 },
})
