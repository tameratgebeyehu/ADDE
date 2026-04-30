import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { router } from 'expo-router'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated'

export default function CourierScanner() {
  const [permission, requestPermission] = useCameraPermissions()
  const profile = useAuthStore(state => state.profile)
  const [scanned, setScanned] = useState(false)
  const [processing, setProcessing] = useState(false)

  if (!permission) {
    return <View style={styles.container}><ActivityIndicator color={colors.primary} /></View>
  }

  if (!permission.granted) {
    return (
      <View style={styles.containerCenter}>
        <Feather name="camera-off" size={64} color={colors.onSurfaceVariant} style={{ marginBottom: 20 }} />
        <Text style={styles.message}>We need your permission to show the camera.</Text>
        <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
          <Text style={styles.grantBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned || processing) return
    setScanned(true)
    setProcessing(true)

    try {
      // The QR code contains the escrow_id
      const escrowId = data

      // Verify it's a valid UUID
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(escrowId)) {
        throw new Error('Invalid QR Code. Please scan a valid ADDE delivery code.')
      }

      // Call the secure RPC
      const { error } = await supabase.rpc('release_escrow', {
        p_escrow_id: escrowId,
        p_courier_id: profile?.id
      })

      if (error) {
        throw error
      }

      Alert.alert('Delivery Confirmed!', 'Funds have been released to the seller and your delivery fee has been credited to your wallet.', [
        { text: 'Awesome', onPress: () => router.back() }
      ])
    } catch (error: any) {
      Alert.alert('Scan Failed', error.message, [
        { text: 'Try Again', onPress: () => { setScanned(false); setProcessing(false) } }
      ])
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
      />

      <Animated.View entering={FadeIn} style={styles.overlay}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Delivery QR</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Scanner Target */}
        <View style={styles.scannerTarget}>
          <View style={styles.targetCornerTL} />
          <View style={styles.targetCornerTR} />
          <View style={styles.targetCornerBL} />
          <View style={styles.targetCornerBR} />
          
          {processing && (
            <View style={styles.processingBox}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.processingText}>Verifying Delivery...</Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <Animated.View entering={SlideInDown} style={styles.footer}>
          <Feather name="info" size={16} color="#FFF" />
          <Text style={styles.footerText}>
            Ask the buyer to open their order details and show the QR code. Scanning it will release the escrow funds.
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const CORNER_SIZE = 40
const CORNER_THICKNESS = 4

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  containerCenter: { flex: 1, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurface, textAlign: 'center', marginBottom: 24 },
  grantBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: radius.full },
  grantBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'space-between' },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },

  scannerTarget: { 
    width: 280, 
    height: 280, 
    alignSelf: 'center', 
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center'
  },
  
  targetCornerTL: { position: 'absolute', top: 0, left: 0, width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#FFF', borderTopWidth: CORNER_THICKNESS, borderLeftWidth: CORNER_THICKNESS, borderTopLeftRadius: 20 },
  targetCornerTR: { position: 'absolute', top: 0, right: 0, width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#FFF', borderTopWidth: CORNER_THICKNESS, borderRightWidth: CORNER_THICKNESS, borderTopRightRadius: 20 },
  targetCornerBL: { position: 'absolute', bottom: 0, left: 0, width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#FFF', borderBottomWidth: CORNER_THICKNESS, borderLeftWidth: CORNER_THICKNESS, borderBottomLeftRadius: 20 },
  targetCornerBR: { position: 'absolute', bottom: 0, right: 0, width: CORNER_SIZE, height: CORNER_SIZE, borderColor: '#FFF', borderBottomWidth: CORNER_THICKNESS, borderRightWidth: CORNER_THICKNESS, borderBottomRightRadius: 20 },

  processingBox: { backgroundColor: 'rgba(255,255,255,0.9)', padding: 20, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', gap: 12 },
  processingText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },

  footer: { backgroundColor: 'rgba(0,0,0,0.8)', padding: 30, paddingBottom: 50, flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  footerText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#FFF', lineHeight: 20 }
})
