import React, { useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  Animated, Dimensions, Platform, Pressable
} from 'react-native'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import { colors, radius, spacing, fontSizes } from '@adde/ui'
import { LinearGradient } from 'expo-linear-gradient'

const { height: SCREEN_HEIGHT } = Dimensions.get('window')
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.62

interface AuthPromptSheetProps {
  visible: boolean
  onClose: () => void
  /** If provided, user is redirected here after login */
  returnTo?: string
  /** Action description e.g. "place an order" */
  action?: string
}

const BENEFITS = [
  { icon: 'package', text: 'Track your orders in real-time' },
  { icon: 'shield', text: 'Secure escrow payment protection' },
  { icon: 'message-circle', text: 'Chat directly with sellers' },
  { icon: 'star', text: 'Save favourites to your Wishlist' },
]

export default function AuthPromptSheet({
  visible,
  onClose,
  returnTo,
  action = 'continue',
}: AuthPromptSheetProps) {
  const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current
  const backdropOpacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          stiffness: 180,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: SHEET_HEIGHT,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [visible])

  const handleSignIn = () => {
    onClose()
    setTimeout(() => {
      router.push(returnTo ? `/(auth)/login?returnTo=${encodeURIComponent(returnTo)}` : '/(auth)/login')
    }, 300)
  }

  const handleSignUp = () => {
    onClose()
    setTimeout(() => {
      router.push(returnTo ? `/(auth)/register?returnTo=${encodeURIComponent(returnTo)}` : '/(auth)/register')
    }, 300)
  }

  if (!visible) return null

  return (
    <Modal transparent animationType="none" visible={visible} onRequestClose={onClose}>
      {/* Backdrop */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)' }]} />
        </Animated.View>
      </Pressable>

      {/* Sheet */}
      <Animated.View
        style={[styles.sheet, { transform: [{ translateY }] }]}
        pointerEvents="box-none"
      >
        {/* Handle */}
        <View style={styles.handle} />

        {/* Top section with gradient icon */}
        <View style={styles.heroSection}>
          <LinearGradient
            colors={[colors.secondary, '#1b4332']}
            style={styles.logoGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Feather name="shopping-bag" size={32} color="#FFF" />
          </LinearGradient>

          <Text style={styles.title}>Sign in to {action}</Text>
          <Text style={styles.subtitle}>
            Join ADDE — Ethiopia's most trusted marketplace
          </Text>
        </View>

        {/* Benefits */}
        <View style={styles.benefits}>
          {BENEFITS.map((b, i) => (
            <View key={i} style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <Feather name={b.icon as any} size={16} color={colors.secondary} />
              </View>
              <Text style={styles.benefitText}>{b.text}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSignIn} activeOpacity={0.85}>
            <LinearGradient
              colors={[colors.secondary, '#1b4332']}
              style={styles.primaryBtnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.primaryBtnText}>Sign In</Text>
              <Feather name="arrow-right" size={18} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={handleSignUp} activeOpacity={0.85}>
            <Text style={styles.secondaryBtnText}>Create Account — It's free</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dismissBtn} onPress={onClose}>
            <Text style={styles.dismissText}>Continue Browsing</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SHEET_HEIGHT,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 28,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
    borderTopWidth: 1,
    borderColor: colors.glassBorder,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.outlineVariant,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  logoGradient: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: fontSizes.headlineSm,
    color: colors.onSurface,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  benefits: {
    gap: 12,
    marginBottom: 24,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  benefitIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.secondary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    fontFamily: 'Inter-Medium',
    fontSize: fontSizes.bodyMd,
    color: colors.onSurface,
    flex: 1,
  },
  actions: {
    gap: 12,
  },
  primaryBtn: {
    height: 58,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  primaryBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryBtnText: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: fontSizes.titleSm,
    color: '#FFF',
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    height: 54,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondary + '08',
  },
  secondaryBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: fontSizes.bodyMd,
    color: colors.secondary,
  },
  dismissBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dismissText: {
    fontFamily: 'Inter-Medium',
    fontSize: fontSizes.bodySm,
    color: colors.onSurfaceVariant,
    textDecorationLine: 'underline',
  },
})
