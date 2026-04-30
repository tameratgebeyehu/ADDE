import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Share } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing } from '@adde/ui'
import QRCode from 'react-native-qrcode-svg'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

const { width } = Dimensions.get('window')

export default function OrderHandshakeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrder()
    
    // Listen for order completion (when courier scans)
    const channel = supabase
      .channel(`handshake-watch-${id}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'orders', 
        filter: `id=eq.${id}` 
      }, (payload) => {
        if (payload.new.status === 'delivered') {
          router.replace(`/orders/${id}/success`)
        }
      })
      .subscribe()

    return () => { channel.unsubscribe() }
  }, [id])

  const fetchOrder = async () => {
    const { data } = await supabase
      .from('orders')
      .select('id, handshake_secret, status')
      .eq('id', id)
      .single()
    setOrder(data)
    setLoading(false)
  }

  if (loading) return null

  const handshakePayload = JSON.stringify({
    type: 'ADDE_HANDSHAKE',
    orderId: id,
    secret: order?.handshake_secret
  })

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Secure Handover</Text>
        <TouchableOpacity onPress={() => Share.share({ message: `ADDE Handover ID: ${id}` })}>
          <Feather name="share-2" size={22} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Animated.View entering={FadeIn.delay(200)} style={styles.instructionBox}>
           <Text style={styles.title}>Confirm Delivery</Text>
           <Text style={styles.subtitle}>Present this QR code to the courier to release payment and finalize your order.</Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.duration(600)} style={styles.qrWrapper}>
           <View style={styles.qrContainer}>
              <QRCode
                value={handshakePayload}
                size={width * 0.65}
                color="#000"
                backgroundColor="#FFF"
                logo={require('@/assets/images/icon.png')}
                logoSize={50}
                logoBackgroundColor='transparent'
              />
           </View>
           <View style={styles.secretBadge}>
              <Text style={styles.secretText}>ADDE-{order?.handshake_secret?.toUpperCase()}</Text>
           </View>
        </Animated.View>

        <View style={styles.securityNote}>
           <Feather name="shield" size={16} color={colors.primary} />
           <Text style={styles.securityText}>Only share this code when you have physically received and inspected your items.</Text>
        </View>
      </View>

      <BlurView intensity={20} style={styles.bottomStatus}>
         <View style={styles.statusRow}>
            <View style={styles.pulseDot} />
            <Text style={styles.statusLabel}>WAITING FOR COURIER SCAN...</Text>
         </View>
      </BlurView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  content: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  instructionBox: { alignItems: 'center', marginBottom: 40 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface, textAlign: 'center' },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 15, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 12, lineHeight: 22 },

  qrWrapper: { alignItems: 'center' },
  qrContainer: { padding: 24, backgroundColor: '#FFF', borderRadius: 40, borderWidht: 2, borderColor: '#F1F3F5', shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.1, shadowRadius: 30, elevation: 15 },
  secretBadge: { marginTop: 24, backgroundColor: colors.primary + '10', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, borderWidht: 1, borderColor: colors.primary + '20' },
  secretText: { fontFamily: 'Inter-Black', fontSize: 14, color: colors.primary, letterSpacing: 2 },

  securityNote: { flexDirection: 'row', gap: 12, backgroundColor: '#F8F9FA', padding: 20, borderRadius: 20, marginTop: 40, borderWidht: 1, borderColor: '#F1F3F5' },
  securityText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant, lineHeight: 18 },

  bottomStatus: { position: 'absolute', bottom: 60, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.02)' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  statusLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: colors.primary, letterSpacing: 1 }
})
