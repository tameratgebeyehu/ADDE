import { View, Text, StyleSheet, TouchableOpacity, Alert, Dimensions, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function ScanHandshakeScreen() {
  const profile = useAuthStore(state => state.profile)
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [success, setSuccess] = useState(false)

  if (!permission) return <View style={styles.container} />

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.center]}>
        <Feather name="camera-off" size={64} color={colors.onSurfaceVariant} />
        <Text style={styles.infoText}>Camera access is required to scan the buyer's handshake code.</Text>
        <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
          <Text style={styles.grantBtnText}>Grant Camera Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || isProcessing) return
    setScanned(true)
    
    if (!data.startsWith('adde_hs_')) {
      Alert.alert("Invalid QR Code", "This is not a recognized ADDE handshake code.", [
        { text: "Try Again", onPress: () => setScanned(false) }
      ])
      return
    }

    setIsProcessing(true)

    try {
      const { data: handshake, error: fetchErr } = await supabase
        .from('handshakes')
        .select('*, orders(*)')
        .eq('qr_token', data)
        .single()

      if (fetchErr || !handshake) throw new Error("Handshake session not found.")
      if (handshake.seller_id !== profile?.id) throw new Error("Unauthorized. This order does not belong to your store.")
      if (handshake.status !== 'pending') throw new Error(`Handshake already ${handshake.status}.`)
      
      const expiresAt = new Date(handshake.expires_at)
      if (expiresAt < new Date()) throw new Error("This handshake code has expired.")

      // Atomic updates
      const { error: updateHsErr } = await supabase
        .from('handshakes')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', handshake.id)

      if (updateHsErr) throw updateHsErr

      const { error: updateOrderErr } = await supabase
        .from('orders')
        .update({ status: 'delivered' })
        .eq('id', handshake.order_id)

      if (updateOrderErr) throw updateOrderErr

      // Release Funds
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id, balance')
        .eq('user_id', profile?.id)
        .single()

      if (wallet) {
        const orderTotal = (handshake as any).orders.total
        await supabase
          .from('wallets')
          .update({ balance: (wallet.balance || 0) + orderTotal })
          .eq('id', wallet.id)

        await supabase.from('transactions').insert({
          wallet_id: wallet.id,
          type: 'sale_payout',
          amount: orderTotal,
          reference: `Order #${handshake.order_id.substring(0,8)} Handshake`,
          status: 'completed'
        })
      }

      setSuccess(true)
      setTimeout(() => {
        router.back()
      }, 2500)

    } catch (e: any) {
      Alert.alert("Handshake Failed", e.message, [
        { text: "Try Again", onPress: () => setScanned(false) }
      ])
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <CameraView 
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      />
      
      {/* HUD Overlay */}
      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Handshake</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.scannerWrapper}>
          <View style={styles.frame}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
            {isProcessing && (
              <Animated.View entering={FadeIn} style={styles.processingBox}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={styles.processingText}>Verifying...</Text>
              </Animated.View>
            )}
            {success && (
              <Animated.View entering={ZoomIn} style={styles.successBox}>
                <Feather name="check-circle" size={64} color="#FFF" />
                <Text style={styles.successText}>Funds Released!</Text>
              </Animated.View>
            )}
          </View>
        </View>

        <View style={styles.bottomInstruction}>
          <View style={styles.instructionCard}>
            <Feather name="info" size={18} color={colors.primary} />
            <Text style={styles.instructionText}>
              Align the buyer's QR code within the frame to confirm delivery and release funds.
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 40 },
  infoText: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 24, lineHeight: 24 },
  grantBtn: { backgroundColor: colors.primary, height: 56, borderRadius: radius.full, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', marginTop: 32 },
  grantBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  
  scannerWrapper: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: width * 0.7, height: width * 0.7, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: colors.primary, borderWidth: 4 },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 24 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 24 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 24 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 24 },
  
  processingBox: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 12 },
  processingText: { fontFamily: 'Inter-Bold', fontSize: 16, color: colors.onSurface },
  
  successBox: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.primary, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 16 },
  successText: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },
  
  bottomInstruction: { padding: 32, paddingBottom: 60 },
  instructionCard: { flexDirection: 'row', gap: 12, backgroundColor: 'rgba(255,255,255,0.95)', padding: 16, borderRadius: radius.lg, alignItems: 'center' },
  instructionText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurface, lineHeight: 18 },
})
