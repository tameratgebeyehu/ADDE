import React, { useState, useEffect } from 'react'
import { Text, View, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeIn, useAnimatedStyle, withRepeat, withTiming, useSharedValue } from 'react-native-reanimated'

export default function ScanToPayScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const linePos = useSharedValue(0)

  useEffect(() => {
    linePos.value = withRepeat(withTiming(260, { duration: 2000 }), -1, true)
  }, [])

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: linePos.value }]
  }))

  if (!permission) return <View style={styles.container} />

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Feather name="camera" size={64} color="#B38728" />
        <Text style={styles.permissionTitle}>Payment Security</Text>
        <Text style={styles.permissionText}>We need camera access to scan ADDE Pay merchant codes and complete your transaction securely.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Enable Camera</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (scanned) return
    setScanned(true)

    try {
      const payload = JSON.parse(data)
      
      if (payload.type === 'ADDE_PAY_MERCHANT' || payload.type === 'ADDE_PAY_USER') {
        router.push({
          pathname: '/wallet/pay-confirm',
          params: { payload: data }
        })
      } else {
        throw new Error('Unsupported ADDE QR Code')
      }

    } catch (err: any) {
      Alert.alert('Invalid Code', 'This is not a valid ADDE Pay merchant or user code.', [
        { text: 'Try Again', onPress: () => setScanned(false) }
      ])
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
          <Text style={styles.headerTitle}>Scan to Pay</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.scannerBoxContainer}>
          <View style={styles.scannerBox}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            
            <Animated.View style={[styles.scanLine, lineStyle]} />
          </View>
          <Text style={styles.hint}>Point at a Merchant or Friend's QR</Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.myQrBtn} onPress={() => router.push('/handshake/generate')}>
            <Feather name="qr-code" size={20} color="#FFF" />
            <Text style={styles.myQrText}>Show My QR</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permissionContainer: { flex: 1, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', padding: 40 },
  permissionTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: '#343A40', marginTop: 24 },
  permissionText: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', textAlign: 'center', marginTop: 12, lineHeight: 24 },
  permissionBtn: { marginTop: 32, backgroundColor: '#B38728', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 20 },
  permissionBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'space-between' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },

  scannerBoxContainer: { alignItems: 'center', justifyContent: 'center' },
  scannerBox: { width: 260, height: 260, position: 'relative', overflow: 'hidden' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: '#B38728', borderWidth: 4 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 24 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 24 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 24 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 24 },
  
  scanLine: { position: 'absolute', top: 0, left: 10, right: 10, height: 3, backgroundColor: '#B38728', elevation: 10, shadowColor: '#B38728', shadowRadius: 10, shadowOpacity: 0.8 },
  hint: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF', marginTop: 32, opacity: 0.8 },

  footer: { padding: 40, alignItems: 'center' },
  myQrBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  myQrText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },
})
