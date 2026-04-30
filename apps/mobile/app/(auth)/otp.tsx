import { useState, useRef, useEffect } from 'react'
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Dimensions
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, ZoomIn, useSharedValue, useAnimatedStyle, withSequence, withTiming } from 'react-native-reanimated'

const { width } = Dimensions.get('window')
const OTP_LENGTH = 6

export default function OTPScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>()
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [isLoading, setIsLoading] = useState(false)
  const [resendTimer, setResendTimer] = useState(60)
  const [verified, setVerified] = useState(false)
  const inputs = useRef<(TextInput | null)[]>([])
  const shakeValue = useSharedValue(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setResendTimer(t => (t > 0 ? t - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const triggerShake = () => {
    shakeValue.value = withSequence(
      withTiming(-10, { duration: 60 }),
      withTiming(10, { duration: 60 }),
      withTiming(-8, { duration: 60 }),
      withTiming(8, { duration: 60 }),
      withTiming(0, { duration: 60 })
    )
  }

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeValue.value }],
  }))

  const handleChange = (value: string, index: number) => {
    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    if (value && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus()
    if (newOtp.every(Boolean) && newOtp.length === OTP_LENGTH) {
      verify(newOtp.join(''))
    }
  }

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const verify = async (code: string) => {
    setIsLoading(true)
    const { error } = await supabase.auth.verifyOtp({
      phone: phone!,
      token: code,
      type: 'sms',
    })
    setIsLoading(false)

    if (error) {
      triggerShake()
      Alert.alert('Invalid Code', 'The code you entered is incorrect or has expired.')
      setOtp(Array(OTP_LENGTH).fill(''))
      inputs.current[0]?.focus()
      return
    }

    setVerified(true)
    setTimeout(() => router.replace('/(onboarding)/profile-setup'), 800)
  }

  const resend = async () => {
    if (resendTimer > 0) return
    await supabase.auth.signInWithOtp({ phone: phone! })
    setResendTimer(60)
    Alert.alert('Code Sent', 'A new verification code has been sent to ' + phone)
  }

  const filledCount = otp.filter(Boolean).length
  const progress = (filledCount / OTP_LENGTH) * 100

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </TouchableOpacity>

        <Animated.View entering={FadeInDown.delay(50)} style={styles.header}>
          <Text style={styles.title}>Verify your{'\n'}number</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to{'\n'}
            <Text style={styles.phoneHighlight}>{phone}</Text>
          </Text>
        </Animated.View>

        {/* OTP Input Row */}
        <Animated.View entering={FadeInDown.delay(150)} style={[styles.otpContainer, shakeStyle]}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={ref => { inputs.current[index] = ref }}
              style={[
                styles.otpBox,
                digit ? styles.otpBoxFilled : null,
                verified ? styles.otpBoxSuccess : null,
              ]}
              value={digit}
              onChangeText={v => handleChange(v, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectionColor={colors.primary}
              autoFocus={index === 0}
              editable={!isLoading && !verified}
            />
          ))}
        </Animated.View>

        {/* Progress bar */}
        <Animated.View entering={FadeInDown.delay(200)} style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: `${progress}%` }]} />
        </Animated.View>

        {/* Status text */}
        {isLoading && (
          <Animated.View entering={ZoomIn} style={styles.statusRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.statusText}>Verifying…</Text>
          </Animated.View>
        )}
        {verified && (
          <Animated.View entering={ZoomIn} style={styles.statusRow}>
            <View style={styles.successDot}>
              <Feather name="check" size={12} color="#FFF" />
            </View>
            <Text style={[styles.statusText, { color: '#40C057' }]}>Verified! Redirecting…</Text>
          </Animated.View>
        )}

        {/* Resend */}
        <Animated.View entering={FadeInDown.delay(250)} style={styles.resendArea}>
          <Text style={styles.resendLabel}>Didn't receive a code?</Text>
          <TouchableOpacity onPress={resend} disabled={resendTimer > 0}>
            <Text style={[styles.resendLink, resendTimer > 0 && styles.resendDisabled]}>
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        <View style={{ flex: 1 }} />

        {/* Verify CTA */}
        <Animated.View entering={FadeInDown.delay(300)}>
          <TouchableOpacity
            style={[styles.verifyBtn, (filledCount < OTP_LENGTH || isLoading || verified) && styles.verifyBtnDisabled]}
            onPress={() => verify(otp.join(''))}
            disabled={filledCount < OTP_LENGTH || isLoading || verified}
          >
            <LinearGradient
              colors={filledCount === OTP_LENGTH ? [colors.primary, '#1D4539'] : ['#ADB5BD', '#868E96']}
              style={styles.verifyGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.verifyText}>Verify Account</Text>
              <Feather name="arrow-right" size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', paddingHorizontal: 28, paddingTop: 64, paddingBottom: 32 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', marginBottom: 32 },

  header: { marginBottom: 40 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 36, color: colors.onSurface, lineHeight: 44, marginBottom: 12 },
  subtitle: { fontFamily: 'Inter-Regular', fontSize: 16, color: '#6C757D', lineHeight: 24 },
  phoneHighlight: { fontFamily: 'Manrope-Bold', color: colors.primary },

  otpContainer: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  otpBox: {
    flex: 1, height: 68, borderRadius: radius.xl,
    textAlign: 'center', fontFamily: 'Manrope-ExtraBold', fontSize: 28,
    color: colors.onSurface, backgroundColor: '#F8F9FA',
    borderWidth: 2, borderColor: '#F1F3F5',
  },
  otpBoxFilled: { borderColor: colors.primary, backgroundColor: '#FFF', elevation: 2, shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  otpBoxSuccess: { borderColor: '#40C057', backgroundColor: '#EBFBEE' },

  progressTrack: { height: 3, backgroundColor: '#F1F3F5', borderRadius: 2, marginBottom: 20, overflow: 'hidden' },
  progressFill: { height: 3, backgroundColor: colors.primary, borderRadius: 2 },

  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  statusText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.primary },
  successDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#40C057', alignItems: 'center', justifyContent: 'center' },

  resendArea: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resendLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD' },
  resendLink: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  resendDisabled: { color: '#ADB5BD' },

  verifyBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  verifyBtnDisabled: { opacity: 0.5 },
  verifyGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  verifyText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
