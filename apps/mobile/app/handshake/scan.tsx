import React, { useState, useEffect } from 'react'
import { Text, View, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'

import { useAuthStore } from '@/store/auth.store'

export default function HandshakeScanScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const profile = useAuthStore(state => state.profile)
  const [scanned, setScanned] = useState(false)
  const [processing, setProcessing] = useState(false)

  if (!permission) {
    return <View style={styles.container} />
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Feather name="camera" size={64} color={colors.primary} />
        <Text style={styles.permissionTitle}>Camera Access Required</Text>
        <Text style={styles.permissionText}>To complete the secure handshake, we need permission to scan the buyer's QR code.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || processing) return
    setScanned(true)
    setProcessing(true)

    try {
      if (!data.startsWith('adde:handshake:')) {
        throw new Error('Invalid ADDE Handshake Code')
      }

      const token = data.replace('adde:handshake:', '')

      // Call the Secure Handshake RPC
      const { data: result, error } = await supabase.rpc('execute_handshake', {
        p_token: token,
        p_seller_id: profile?.id
      })

      if (error) throw error
      if (!result || result.length === 0 || !result[0].success) {
        throw new Error('Verification Failed: Token might be expired or already used.')
      }

      const handshakeResult = result[0]

      // Success UI Redirection
      router.replace({
        pathname: '/handshake/success',
        params: { 
          orderId: handshakeResult.order_id, 
          amount: handshakeResult.amount,
          storeName: handshakeResult.store_name,
          buyerId: '' // We don't need buyerId here as the scanner is always the seller
        }
      })

    } catch (err: any) {
      Alert.alert('Scan Failed', err.message || 'Could not process handshake.')
      setScanned(false)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <CameraView
        style={StyleSheet.absoluteFillObject}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      />

      <View style={styles.overlay}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Buyer's QR</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.scannerBoxContainer}>
          <View style={styles.scannerBox}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            
            {processing && (
              <Animated.View entering={FadeIn} style={styles.processingOverlay}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={styles.processingText}>Validating Handshake...</Text>
              </Animated.View>
            )}
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.infoBox}>
            <Feather name="shield" size={18} color="#FFF" />
            <Text style={styles.infoText}>Position the QR code within the frame to confirm delivery and receive payment.</Text>
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permissionContainer: { flex: 1, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', padding: 40 },
  permissionTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginTop: 24 },
  permissionText: { fontFamily: 'Inter-Medium', fontSize: 15, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 12, lineHeight: 24 },
  permissionBtn: { marginTop: 32, backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: radius.full },
  permissionBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'space-between' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },

  scannerBoxContainer: { alignItems: 'center', justifyContent: 'center' },
  scannerBox: { width: 260, height: 260, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: colors.primary, borderWidth: 4 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 24 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 24 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 24 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 24 },

  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  processingText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface, marginTop: 16 },

  footer: { padding: 40, alignItems: 'center' },
  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(0,0,0,0.6)', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#FFF', lineHeight: 20 },
})
