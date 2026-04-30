import { useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native'
import { router } from 'expo-router'
import * as LocalAuthentication from 'expo-local-authentication'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, ZoomIn, useSharedValue, useAnimatedStyle, withSequence, withTiming, withSpring } from 'react-native-reanimated'

const BENEFITS = [
  { icon: 'zap', label: 'Instant login — no password', color: '#F59F00', bg: '#FFF9DB' },
  { icon: 'shield', label: 'Added layer of account security', color: '#40C057', bg: '#EBFBEE' },
  { icon: 'lock', label: 'Required to confirm payments', color: '#339AF0', bg: '#E7F5FF' },
]

export default function BiometricSetupScreen() {
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const scaleValue = useSharedValue(1)

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleValue.value }],
  }))

  const enableBiometric = async () => {
    scaleValue.value = withSequence(
      withSpring(0.92),
      withSpring(1.05),
      withSpring(1)
    )

    setIsLoading(true)
    const compatible = await LocalAuthentication.hasHardwareAsync()
    const enrolled = await LocalAuthentication.isEnrolledAsync()

    if (!compatible || !enrolled) {
      setIsLoading(false)
      router.replace('/(onboarding)/profile-setup')
      return
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Enable biometric login for ADDE',
      fallbackLabel: 'Use passcode',
    })

    setIsLoading(false)

    if (result.success) {
      setSuccess(true)
      setTimeout(() => router.replace('/(onboarding)/profile-setup'), 900)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Gradient background top section */}
      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.topSection}>
        <Animated.View entering={ZoomIn.delay(100).duration(500)} style={[styles.shieldRing, pulseStyle]}>
          <View style={styles.shieldInner}>
            {success ? (
              <Animated.View entering={ZoomIn.duration(300)}>
                <Feather name="check" size={52} color="#40C057" />
              </Animated.View>
            ) : (
              <Feather name="shield" size={52} color={colors.primary} />
            )}
          </View>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(200)} style={styles.heroTitle}>
          {success ? 'Secured!' : 'Secure your account'}
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(280)} style={styles.heroSub}>
          {success
            ? 'Biometric login enabled. Welcome to ADDE!'
            : 'Enable fingerprint or Face ID for quick, safe access to your marketplace.'}
        </Animated.Text>
      </LinearGradient>

      {/* Benefits */}
      <Animated.View entering={FadeInUp.delay(200)} style={styles.bottomSection}>
        <View style={styles.benefits}>
          {BENEFITS.map((b, i) => (
            <Animated.View
              entering={FadeInDown.delay(300 + i * 80)}
              key={b.label}
              style={styles.benefitRow}
            >
              <View style={[styles.benefitIcon, { backgroundColor: b.bg }]}>
                <Feather name={b.icon as any} size={18} color={b.color} />
              </View>
              <Text style={styles.benefitText}>{b.label}</Text>
              <Feather name="check" size={16} color="#40C057" />
            </Animated.View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryBtn, isLoading && { opacity: 0.7 }]}
            onPress={enableBiometric}
            disabled={isLoading || success}
          >
            <LinearGradient
              colors={[colors.primary, '#1A4A35']}
              style={styles.primaryBtnGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            >
              <Feather name="shield" size={20} color="#FFF" />
              <Text style={styles.primaryBtnText}>
                {isLoading ? 'Authenticating…' : 'Enable Biometric Login'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipBtn}
            onPress={() => router.replace('/(onboarding)/profile-setup')}
          >
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },

  topSection: {
    flex: 0.55, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 40,
  },
  shieldRing: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 28, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
  },
  shieldInner: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
  },
  heroTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: '#FFF', textAlign: 'center', marginBottom: 12 },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 15, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 22 },

  bottomSection: { flex: 0.45, backgroundColor: '#FFF', paddingHorizontal: 24, paddingTop: 32, justifyContent: 'space-between', paddingBottom: Platform.OS === 'ios' ? 44 : 28 },

  benefits: { gap: 12 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F8F9FA', padding: 14, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  benefitIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },

  actions: { gap: 12 },
  primaryBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  primaryBtnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  primaryBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
  skipBtn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#ADB5BD' },
})
