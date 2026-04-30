import { useState } from 'react'
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert
} from 'react-native'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { colors, fonts, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'


const COUNTRY_CODE = '+251' // Ethiopia

export default function LoginScreen() {
  const [phone, setPhone] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const formatPhone = (raw: string) => {
    // Strip non-digits
    const digits = raw.replace(/\D/g, '')
    // Remove leading 0 if present
    return digits.startsWith('0') ? digits.slice(1) : digits
  }

  const handleSendOTP = async () => {
    const cleaned = formatPhone(phone)
    if (cleaned.length < 9) {
      Alert.alert('Invalid number', 'Please enter a valid Ethiopian phone number.')
      return
    }

    const fullPhone = `${COUNTRY_CODE}${cleaned}`
    setIsLoading(true)

    const { error } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
    })

    setIsLoading(false)

    if (error) {
      Alert.alert('Error', error.message)
      return
    }

    router.push({ pathname: '/(auth)/otp', params: { phone: fullPhone } })
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Enter your{'\n'}phone number</Text>
          <Text style={styles.subtitle}>
            We'll send a verification code to confirm your identity.
          </Text>
        </View>

        {/* Phone input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>ET {COUNTRY_CODE}</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="9XX XXX XXXX"
              placeholderTextColor={colors.onSurfaceVariant}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={12}
              selectionColor={colors.secondary}
              autoFocus
            />
          </View>
        </View>

        <Text style={styles.hint}>
          Standard SMS rates may apply. Ethiopian numbers only.
        </Text>

        {/* CTA */}
        <TouchableOpacity
          style={[styles.btn, (!phone || isLoading) && styles.btnDisabled]}
          onPress={handleSendOTP}
          disabled={!phone || isLoading}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>
            {isLoading ? 'Sending...' : 'Send Code'}
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[14],
    paddingBottom: spacing[8],
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
  },
  backIcon: {
    fontSize: 22,
    color: colors.onSurface,
  },
  header: {
    marginBottom: spacing[10],
  },
  title: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: fontSizes.headlineMd,
    color: colors.onSurface,
    lineHeight: fontSizes.headlineMd * 1.2,
    marginBottom: spacing[3],
  },
  subtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodyMd,
    color: colors.onSurfaceVariant,
    lineHeight: fontSizes.bodyMd * 1.6,
  },
  inputGroup: {
    marginBottom: spacing[3],
  },
  label: {
    fontFamily: 'Inter-Medium',
    fontSize: fontSizes.labelMd,
    color: colors.onSurfaceVariant,
    marginBottom: spacing[2],
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: spacing[3],
    alignItems: 'center',
  },
  countryCode: {
    backgroundColor: colors.surfaceContainer,
    height: 56,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  countryCodeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: fontSizes.bodyMd,
    color: colors.onSurface,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceContainer,
    height: 56,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodyLg,
    color: colors.onSurface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  hint: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.labelSm,
    color: colors.onSurfaceVariant,
    marginBottom: spacing[10],
  },
  btn: {
    backgroundColor: colors.secondary,
    height: 56,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: fontSizes.titleSm,
    color: colors.onSecondary,
  },
})
