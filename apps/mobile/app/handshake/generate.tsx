import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import QRCode from 'react-native-qrcode-svg'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'

export default function GenerateQRScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState<string | null>(null)
  const [order, setOrder] = useState<any>(null)

  useEffect(() => {
    if (orderId) {
      fetchOrderAndGenerateToken()
    } else {
      // Logic for generic payment or selecting from active orders
      fetchActiveOrders()
    }
  }, [orderId])

  const fetchOrderAndGenerateToken = async () => {
    // 1. Fetch Order Details
    const { data: orderData } = await supabase
      .from('orders')
      .select('*, store:stores(name)')
      .eq('id', orderId)
      .single()
    
    if (orderData) {
      setOrder(orderData)
      
      // 2. Generate or Fetch Handshake Token
      const newToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
      
      const { data: handshake, error } = await supabase
        .from('qr_handshakes')
        .upsert({
          order_id: orderId,
          buyer_id: profile?.id,
          token: newToken,
          expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          is_used: false
        }, { onConflict: 'order_id' })
        .select()
        .single()

      if (handshake) {
        setToken(handshake.token)
        subscribeToHandshake(handshake.id)
      }
    }
    setLoading(false)
  }

  const subscribeToHandshake = (handshakeId: string) => {
    const channel = supabase
      .channel(`handshake:${handshakeId}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'qr_handshakes', 
        filter: `id=eq.${handshakeId}` 
      }, (payload) => {
        if (payload.new.is_used) {
          router.replace({
            pathname: '/handshake/success',
            params: { 
              orderId: order?.id, 
              amount: order?.total, 
              storeName: order?.store?.name,
              buyerId: profile?.id
            }
          })
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }

  const fetchActiveOrders = async () => {
    // Logic to show a list of unpaid/confirmed orders
    setLoading(false)
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment QR</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeIn} style={styles.orderSummary}>
          <Text style={styles.storeName}>{order?.store?.name}</Text>
          <Text style={styles.orderId}>Order #{order?.id.substring(0, 8)}</Text>
          <Text style={styles.amount}>ETB {order?.total?.toLocaleString()}</Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.delay(200)} style={styles.qrContainer}>
          {token ? (
            <QRCode
              value={`adde:handshake:${token}`}
              size={220}
              color={colors.onSurface}
              backgroundColor="#FFF"
            />
          ) : (
            <Text>Failed to generate token</Text>
          )}
          
          <View style={styles.timerRow}>
            <Feather name="clock" size={14} color={colors.onSurfaceVariant} />
            <Text style={styles.timerText}>Expires in 15:00</Text>
          </View>
        </Animated.View>

        <View style={styles.instructions}>
          <Text style={styles.instrTitle}>HOW IT WORKS</Text>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Feather name="maximize" size={12} color={colors.primary} /></View>
            <Text style={styles.stepText}>Present this code to the ADDE Verified Seller</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Feather name="shield" size={12} color={colors.primary} /></View>
            <Text style={styles.stepText}>Wait for the secure handshake validation</Text>
          </View>
          <View style={styles.step}>
            <View style={styles.stepNumber}><Feather name="check" size={12} color={colors.primary} /></View>
            <Text style={styles.stepText}>Funds will be released from your secure vault</Text>
          </View>
        </View>

        <View style={styles.securityNote}>
          <Feather name="shield" size={16} color={colors.success} />
          <Text style={styles.securityText}>Secure Peer-to-Peer Payment</Text>
        </View>
      </ScrollView>
    </View>
  )
}

// Add ScrollView import
import { ScrollView } from 'react-native'

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F9FA', borderRadius: 22 },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.onSurface },

  content: { padding: 24, alignItems: 'center', paddingBottom: 60 },
  orderSummary: { alignItems: 'center', marginBottom: 32 },
  storeName: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: '#343A40', marginBottom: 4 },
  orderId: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#ADB5BD', marginBottom: 16, letterSpacing: 1 },
  amount: { fontFamily: 'Manrope-ExtraBold', fontSize: 36, color: colors.primary },

  qrContainer: { padding: 32, backgroundColor: '#FFF', borderRadius: 32, borderWidth: 1, borderColor: '#F1F3F5', alignItems: 'center', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, backgroundColor: '#F8F9FA', paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full },
  timerText: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#495057' },

  instructions: { alignSelf: 'stretch', marginTop: 40, gap: 16, backgroundColor: '#F8F9FA', padding: 24, borderRadius: 24, borderWidth: 1, borderColor: '#F1F3F5' },
  instrTitle: { fontFamily: 'Inter-Black', fontSize: 10, color: '#ADB5BD', letterSpacing: 2, marginBottom: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  stepText: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: '#495057', flex: 1, lineHeight: 18 },

  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 40 },
  securityText: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#ADB5BD', letterSpacing: 0.5 }
})
