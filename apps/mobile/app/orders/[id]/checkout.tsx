import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing } from '@adde/ui'
import PaymentSelection, { PaymentProvider } from '@/components/order/PaymentSelection'
import Animated, { FadeIn, SlideInBottom } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

export default function OrderCheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [order, setOrder] = useState<any>(null)
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>('telebirr')
  const [processing, setProcessing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrder()
  }, [id])

  const fetchOrder = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, store:stores(name)')
      .eq('id', id)
      .single()
    setOrder(data)
    setLoading(false)
  }

  const handlePayment = async () => {
    setProcessing(true)
    
    try {
      // 1. Create a pending payment record
      const { data: payment, error: pError } = await supabase
        .from('payments')
        .insert({
          order_id: id,
          user_id: order.buyer_id,
          amount: order.total,
          provider: selectedProvider,
          status: 'pending',
          provider_ref: `MOCK-${Date.now()}`
        })
        .select()
        .single()

      if (pError) throw pError

      // 2. Simulate Payment Provider Interaction
      // In a real app, this would open a browser or call the SDK
      await new Promise(resolve => setTimeout(resolve, 2000))

      // 3. Mark payment as completed (MOCK callback)
      const { error: uError } = await supabase
        .from('payments')
        .update({ status: 'completed' })
        .eq('id', payment.id)

      if (uError) throw uError

      // 4. Success state
      router.replace(`/orders/${id}/success`)
      
    } catch (err: any) {
      Alert.alert('Payment Failed', err.message)
    } finally {
      setProcessing(false)
    }
  }

  if (loading) return null

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeIn} style={styles.summaryCard}>
           <Text style={styles.summaryLabel}>PAYABLE AMOUNT</Text>
           <Text style={styles.amount}>ETB {order?.total?.toLocaleString()}</Text>
           <View style={styles.divider} />
           <View style={styles.storeInfo}>
              <Feather name="shopping-bag" size={14} color={colors.primary} />
              <Text style={styles.storeName}>{order?.store?.name}</Text>
           </View>
        </Animated.View>

        <PaymentSelection 
          selected={selectedProvider}
          onSelect={setSelectedProvider}
        />

        <View style={styles.securityNote}>
           <Feather name="lock" size={16} color={colors.onSurfaceVariant} />
           <Text style={styles.securityText}>
              Your payment is secured with bank-grade encryption. Funds are held in escrow until you confirm receipt.
           </Text>
        </View>
      </ScrollView>

      <BlurView intensity={30} style={styles.footer}>
         <TouchableOpacity 
            onPress={handlePayment}
            disabled={processing}
            style={[styles.payBtn, processing && styles.disabledBtn]}
         >
            {processing ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Text style={styles.payBtnText}>Pay with {selectedProvider.toUpperCase()}</Text>
                <Feather name="arrow-right" size={20} color="#FFF" />
              </>
            )}
         </TouchableOpacity>
      </BlurView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  content: { paddingBottom: 140 },
  summaryCard: { margin: 24, padding: 32, backgroundColor: colors.onSurface, borderRadius: 32, alignItems: 'center' },
  summaryLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: 1 },
  amount: { fontFamily: 'Manrope-ExtraBold', fontSize: 40, color: '#FFF', marginTop: 8 },
  divider: { width: '100%', height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 24 },
  storeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  storeName: { fontFamily: 'Inter-Bold', fontSize: 14, color: 'rgba(255,255,255,0.8)' },

  securityNote: { flexDirection: 'row', gap: 12, paddingHorizontal: 32, opacity: 0.5 },
  securityText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 18 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: 48 },
  payBtn: { backgroundColor: colors.primary, height: 64, borderRadius: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, shadowColor: colors.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
  disabledBtn: { opacity: 0.7 },
  payBtnText: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: '#FFF', textTransform: 'uppercase', letterSpacing: 1 }
})
