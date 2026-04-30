import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

export default function ScanHandshakeScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!permission) requestPermission()
  }, [])

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || processing) return
    setScanned(true)
    setProcessing(true)

    try {
      const payload = JSON.parse(data)
      if (payload.type !== 'ADDE_HANDSHAKE' || !payload.orderId || !payload.secret) {
        throw new Error('Invalid ADDE Handshake Code')
      }

      // Verify handshake via RPC function
      const { data: success, error } = await supabase.rpc('verify_order_handshake', {
        p_order_id: payload.orderId,
        p_secret: payload.secret
      })

      if (error) throw error

      if (success) {
        Alert.alert('Handshake Verified', 'Delivery completed successfully.', [
          { text: 'Great', onPress: () => router.back() }
        ])
      } else {
        throw new Error('Verification failed. Secret mismatch.')
      }
    } catch (err: any) {
      Alert.alert('Scan Error', err.message)
      setScanned(false)
    } finally {
      setProcessing(false)
    }
  }

  if (!permission) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.noPermissionText}>Camera access is required for secure handshakes.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Access</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      />

      {/* Overlay UI */}
      <View style={styles.overlay}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Handshake QR</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.scannerFrameContainer}>
           <View style={styles.scannerFrame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
           </View>
           <Text style={styles.hintText}>Align the buyer's QR code within the frame</Text>
        </View>

        <Animated.View entering={SlideInDown} style={styles.footer}>
           <BlurView intensity={20} tint="dark" style={styles.footerContent}>
              <View style={styles.infoRow}>
                 <View style={styles.infoIconBg}>
                    <Feather name="shield" size={20} color={colors.primary} />
                 </View>
                 <View style={{ flex: 1 }}>
                    <Text style={styles.infoTitle}>Secure Protocol</Text>
                    <Text style={styles.infoSubtitle}>This verifies the physical handover of goods to the buyer.</Text>
                 </View>
              </View>
           </BlurView>
        </Animated.View>
      </View>

      {processing && (
        <BlurView intensity={80} tint="dark" style={styles.processingOverlay}>
           <ActivityIndicator size="large" color={colors.primary} />
           <Text style={styles.processingText}>Verifying Handshake...</Text>
        </BlurView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  
  header: { paddingTop: 60, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },

  scannerFrameContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scannerFrame: { width: 260, height: 260, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: colors.primary, borderWidht: 4 },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 20 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 20 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 20 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 20 },
  hintText: { marginTop: 40, fontFamily: 'Inter-Medium', fontSize: 14, color: '#FFF', opacity: 0.8 },

  footer: { position: 'absolute', bottom: 40, left: 24, right: 24 },
  footerContent: { padding: 24, borderRadius: 24, borderWidht: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  infoIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  infoSubtitle: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 },

  noPermissionText: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 24 },
  permissionBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  permissionBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },

  processingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 16 },
  processingText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' }
})
