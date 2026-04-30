import { 
  View, Text, StyleSheet, TouchableOpacity, Alert, 
  ActivityIndicator, Dimensions, Platform 
} from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@adde/supabase/client'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { 
  useSharedValue, useAnimatedStyle, withRepeat, 
  withTiming, Easing, FadeInDown 
} from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'

const { width, height } = Dimensions.get('window')

export default function QRLoginScreen() {
  const profile = useAuthStore(state => state.profile)
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Scanning animation line
  const scanLineY = useSharedValue(0)

  useEffect(() => {
    scanLineY.value = withRepeat(
      withTiming(260, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    )
  }, [])

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanLineY.value }]
  }))

  if (!permission) return <View style={styles.container} />

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.headerLight}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtnLight}>
            <Feather name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>
        </View>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.center}>
          <View style={styles.permissionIcon}>
            <Feather name="camera-off" size={40} color="#ADB5BD" />
          </View>
          <Text style={styles.permissionTitle}>Camera Access</Text>
          <Text style={styles.permissionDesc}>
            ADDE needs camera access to scan QR codes for secure desktop login.
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Enable Camera</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    )
  }

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || isProcessing) return
    setScanned(true)
    
    if (!data.startsWith('adde_auth_')) {
      Alert.alert("Invalid QR Code", "This is not a valid ADDE login QR code.", [
        { text: "Try Again", onPress: () => setScanned(false) }
      ])
      return
    }

    setIsProcessing(true)

    try {
      const desktopToken = data.replace('adde_auth_', '')
      
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session?.refresh_token) {
        throw new Error("No active session found to pass to desktop.")
      }

      const { error } = await supabase
        .from('desktop_sessions')
        .update({ 
          authenticated_user_id: profile?.id, 
          status: 'authenticated',
          refresh_token: session.refresh_token
        })
        .eq('session_token', desktopToken)

      if (error) throw error

      Alert.alert(
        "✅ Desktop Connected",
        "You have successfully logged in on your desktop device.",
        [{ text: "Great", onPress: () => router.back() }]
      )

    } catch (e: any) {
      Alert.alert("Authentication Failed", e.message, [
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
      />
      
      {/* Overlay mask */}
      <View style={styles.overlay}>
        <View style={styles.headerOverlay}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtnDark}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Web Login</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.scannerRow}>
          <View style={styles.maskSide} />
          <View style={styles.scannerBox}>
            {/* Animated Scan Line */}
            <Animated.View style={[styles.scanLine, scanLineStyle]}>
              <LinearGradient 
                colors={['transparent', colors.primary, 'transparent']} 
                start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                style={StyleSheet.absoluteFill} 
              />
            </Animated.View>

            {/* Corner Brackets */}
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <View style={styles.maskSide} />
        </View>

        <View style={styles.maskBottom}>
          <View style={styles.instructionBox}>
            <View style={styles.instructionIcon}>
              <Feather name="monitor" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.instructionTitle}>Scan to connect</Text>
              <Text style={styles.instructionSub}>Point your camera at the QR code on ADDE Web</Text>
            </View>
          </View>
        </View>
      </View>
      
      {/* Loading Overlay */}
      {isProcessing && (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.processingOverlay}>
          <View style={styles.processingCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.processingTitle}>Securing Connection...</Text>
            <Text style={styles.processingSub}>Approving login request</Text>
          </View>
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  
  // Permission State
  headerLight: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48 },
  backBtnLight: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  permissionIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  permissionTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurface, marginBottom: 12 },
  permissionDesc: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  permissionBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', width: '100%' },
  permissionBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  
  // Camera Overlay
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 1 },
  headerOverlay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 24, backgroundColor: 'rgba(0,0,0,0.65)' },
  backBtnDark: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  
  scannerRow: { flexDirection: 'row', height: 260 },
  maskSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  scannerBox: { width: 260, height: 260, backgroundColor: 'transparent', position: 'relative' },
  
  scanLine: { position: 'absolute', left: 0, right: 0, height: 3, top: 0, zIndex: 10, shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 10, elevation: 5 },
  
  corner: { position: 'absolute', width: 40, height: 40, borderColor: colors.primary, borderWidth: 4 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 24 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 24 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 24 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 24 },
  
  maskBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', paddingTop: 40 },
  instructionBox: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(255,255,255,0.15)', padding: 16, borderRadius: radius.xl, width: width - 64 },
  instructionIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  instructionTitle: { fontFamily: 'Manrope-Bold', fontSize: 15, color: '#FFF', marginBottom: 2 },
  instructionSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  
  // Processing State
  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  processingCard: { backgroundColor: '#FFF', padding: 32, borderRadius: radius.2xl, alignItems: 'center', width: width - 80 },
  processingTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginTop: 24, marginBottom: 6 },
  processingSub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD' },
})
