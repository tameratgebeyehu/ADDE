import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState, useEffect } from 'react'
import QRCode from 'react-native-qrcode-svg'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function GenerateHandshakeScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    async function initHandshake() {
      if (!profile || !orderId) return
      
      try {
        const { data: order, error: orderErr } = await supabase
          .from('orders')
          .select('store_id, stores(owner_id)')
          .eq('id', orderId)
          .single()
          
        if (orderErr) throw orderErr

        const sellerId = (order as any).stores.owner_id
        const newToken = `adde_hs_${orderId}_${Math.random().toString(36).substring(2, 15)}`
        const expiresAt = new Date()
        expiresAt.setHours(expiresAt.getHours() + 1)

        const { error: insertErr } = await supabase
          .from('handshakes')
          .upsert({
            order_id: orderId,
            buyer_id: profile.id,
            seller_id: sellerId,
            qr_token: newToken,
            expires_at: expiresAt.toISOString(),
            status: 'pending'
          }, { onConflict: 'order_id' })
          
        if (insertErr) throw insertErr
        setToken(newToken)

        // Real-time listener for completion
        const channel = supabase
          .channel(`handshake-${orderId}`)
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'handshakes', filter: `order_id=eq.${orderId}` },
            (payload) => {
              if (payload.new.status === 'completed') {
                setCompleted(true)
                setTimeout(() => {
                  router.replace(`/order/${orderId}`)
                }, 2000)
              }
            }
          )
          .subscribe()

        return () => {
          supabase.removeChannel(channel)
        }
      } catch (e: any) {
        setError(e.message)
      } finally {
        setIsLoading(false)
      }
    }
    
    initHandshake()
  }, [orderId, profile])

  if (completed) {
    return (
      <View style={styles.successContainer}>
        <StatusBar style="light" />
        <Animated.View entering={ZoomIn} style={styles.successIcon}>
          <Feather name="check" size={60} color="#FFF" />
        </Animated.View>
        <Text style={styles.successTitle}>Handshake Complete!</Text>
        <Text style={styles.successText}>The funds have been released to the seller.</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <LinearGradient colors={['#F8F9FA', '#FFF']} style={styles.bgGradient} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Confirm Delivery</Text>
          <Text style={styles.subtitle}>Secure Escrow Handshake</Text>
        </View>
      </View>

      <Animated.ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <Animated.View entering={FadeInUp.delay(200)} style={styles.instructionCard}>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
            <Text style={styles.stepText}>Meet the seller in person</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
            <Text style={styles.stepText}>Inspect your item carefully</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
            <Text style={styles.stepText}>Let the seller scan this QR code</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400)} style={styles.qrSection}>
          <View style={styles.qrContainer}>
            {isLoading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : error ? (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={40} color={colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : token ? (
              <Animated.View entering={ZoomIn} style={styles.qrWrapper}>
                <QRCode
                  value={token}
                  size={width * 0.55}
                  color={colors.primary}
                  backgroundColor="#FFF"
                />
              </Animated.View>
            ) : null}
          </View>
          <View style={styles.safetyBadge}>
            <Feather name="shield" size={16} color={colors.primary} />
            <Text style={styles.safetyText}>Escrow Protection Active</Text>
          </View>
        </Animated.View>

        <View style={styles.warningBox}>
          <Feather name="info" size={20} color={colors.onSurfaceVariant} />
          <Text style={styles.warningText}>
            Do not share this code until you have the item in your hands. Scanning releases funds instantly.
          </Text>
        </View>

      </Animated.ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  bgGradient: { ...StyleSheet.absoluteFillObject },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  title: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.onSurface },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  
  content: { padding: 24, alignItems: 'center' },
  
  instructionCard: { width: '100%', backgroundColor: '#FFF', padding: 20, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, marginBottom: 32 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#FFF', fontFamily: 'Inter-Bold', fontSize: 12 },
  stepText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  stepLine: { width: 2, height: 16, backgroundColor: colors.glassBorder, marginLeft: 11, marginVertical: 4 },
  
  qrSection: { alignItems: 'center', marginBottom: 32 },
  qrContainer: { width: width * 0.75, height: width * 0.75, backgroundColor: '#FFF', borderRadius: radius['2xl'], alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 8, borderWidth: 1, borderColor: colors.glassBorder },
  qrWrapper: { padding: 20, backgroundColor: '#FFF', borderRadius: radius.lg },
  safetyBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20, backgroundColor: colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  safetyText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary, letterSpacing: 0.5, textTransform: 'uppercase' },
  
  warningBox: { flexDirection: 'row', gap: 12, padding: 20, backgroundColor: '#F8F9FA', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassBorder },
  warningText: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 13, color: colors.onSurfaceVariant, lineHeight: 20 },
  
  errorBox: { alignItems: 'center', padding: 20 },
  errorText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.error, textAlign: 'center', marginTop: 12 },
  
  successContainer: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', padding: 40 },
  successIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { fontFamily: 'Manrope-Bold', fontSize: 28, color: '#FFF', marginBottom: 12 },
  successText: { fontFamily: 'Inter-Medium', fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 24 },
})
