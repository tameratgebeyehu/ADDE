import { useState } from 'react'
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Platform, Dimensions
} from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInRight, FadeOutLeft } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const STEPS = [
  { id: 1, title: 'Store Info', icon: 'home' },
  { id: 2, title: 'What You Sell', icon: 'package' },
  { id: 3, title: 'Verify ID', icon: 'shield' },
]

export default function BecomeSellerScreen() {
  const profile = useAuthStore(state => state.profile)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  // Step 1
  const [storeName, setStoreName] = useState('')
  const [city, setCity] = useState('')
  // Step 2
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  // Step 3
  const [idUri, setIdUri] = useState<string | null>(null)

  const pickId = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    })
    if (!result.canceled) setIdUri(result.assets[0].uri)
  }

  const handleNext = () => {
    if (step === 1 && (!storeName.trim() || !city.trim())) {
      Alert.alert('Required', 'Please fill in your store name and city.')
      return
    }
    if (step === 2 && !description.trim()) {
      Alert.alert('Required', 'Please describe what you plan to sell.')
      return
    }
    if (step < 3) setStep(step + 1)
    else handleSubmit()
  }

  const handleSubmit = async () => {
    if (!profile) return
    setLoading(true)
    try {
      let idUrl: string | null = null

      if (idUri) {
        const ext = idUri.split('.').pop()
        const filePath = `id-docs/${profile.id}_${Date.now()}.${ext}`
        const response = await fetch(idUri)
        const blob = await response.blob()
        const { error: uploadErr } = await supabase.storage.from('payment-proofs').upload(filePath, blob)
        if (uploadErr) throw uploadErr
        const { data: urlData } = supabase.storage.from('payment-proofs').getPublicUrl(filePath)
        idUrl = urlData.publicUrl
      }

      const { error: storeErr } = await supabase.from('stores').insert({
        owner_id: profile.id,
        name: storeName.trim(),
        description: description.trim(),
        city: city.trim(),
        category: category.trim(),
        is_verified: false,
        trust_level: 1,
        rating: 0,
        review_count: 0,
      })
      if (storeErr) throw storeErr

      if (idUrl) {
        await supabase.from('trust_verifications').insert({
          user_id: profile.id,
          level: 2,
          document_url: idUrl,
          status: 'pending',
        })
      }

      Alert.alert(
        '🎉 Application Submitted!',
        'Our team will review your application within 24-48 hours. You\'ll be notified once approved.',
        [{ text: 'Back to Profile', onPress: () => router.replace('/(tabs)/profile') }]
      )
    } catch (e: any) {
      Alert.alert('Submission Failed', e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (step > 1 ? setStep(step - 1) : router.back())}
        >
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Become a Seller</Text>
          <Text style={styles.headerSub}>Step {step} of {STEPS.length}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      {/* Step Progress */}
      <View style={styles.stepBar}>
        {STEPS.map((s, idx) => (
          <View key={s.id} style={styles.stepBarItem}>
            <View style={[styles.stepCircle, step >= s.id && styles.stepCircleActive]}>
              {step > s.id ? (
                <Feather name="check" size={14} color="#FFF" />
              ) : (
                <Text style={[styles.stepNum, step >= s.id && styles.stepNumActive]}>{s.id}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, step >= s.id && styles.stepLabelActive]}>{s.title}</Text>
            {idx < STEPS.length - 1 && (
              <View style={[styles.stepLine, step > s.id && styles.stepLineActive]} />
            )}
          </View>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            <Text style={styles.stepTitle}>Tell us about your store</Text>
            <Text style={styles.stepDesc}>This will be your public profile on the ADDE marketplace.</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Store Name</Text>
              <View style={styles.inputBox}>
                <Feather name="home" size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Abebe's Electronics"
                  placeholderTextColor="#ADB5BD"
                  value={storeName}
                  onChangeText={setStoreName}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>City / Subcity</Text>
              <View style={styles.inputBox}>
                <Feather name="map-pin" size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Addis Ababa, Bole"
                  placeholderTextColor="#ADB5BD"
                  value={city}
                  onChangeText={setCity}
                />
              </View>
            </View>

            <View style={styles.trustNote}>
              <Feather name="shield" size={20} color={colors.primary} />
              <Text style={styles.trustNoteText}>
                Every seller on ADDE is manually verified to maintain a trusted marketplace.
              </Text>
            </View>
          </Animated.View>
        )}

        {step === 2 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            <Text style={styles.stepTitle}>What will you sell?</Text>
            <Text style={styles.stepDesc}>Help buyers find you by describing your products and category.</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Primary Category</Text>
              <View style={styles.inputBox}>
                <Feather name="tag" size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Electronics, Fashion, Books"
                  placeholderTextColor="#ADB5BD"
                  value={category}
                  onChangeText={setCategory}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Store Description</Text>
              <TextInput
                style={styles.textArea}
                placeholder="Describe your products, experience, and what makes your store unique..."
                placeholderTextColor="#ADB5BD"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>
          </Animated.View>
        )}

        {step === 3 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            <Text style={styles.stepTitle}>Verify your identity</Text>
            <Text style={styles.stepDesc}>Upload a clear photo of your National ID or Kebele card for verification.</Text>

            {idUri ? (
              <View style={styles.idPreview}>
                <Image source={{ uri: idUri }} style={styles.idImg} contentFit="cover" />
                <TouchableOpacity style={styles.changeIdBtn} onPress={pickId}>
                  <Text style={styles.changeIdText}>Change Document</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadBox} onPress={pickId}>
                <View style={styles.uploadIconBox}>
                  <Feather name="credit-card" size={36} color={colors.primary} />
                </View>
                <Text style={styles.uploadTitle}>Upload National ID</Text>
                <Text style={styles.uploadSub}>Kebele ID, Passport, or Business License</Text>
              </TouchableOpacity>
            )}

            <View style={styles.privacyNote}>
              <Feather name="lock" size={16} color="#6C757D" />
              <Text style={styles.privacyText}>
                Your documents are encrypted and only viewed by ADDE's Trust team. They are never shared publicly.
              </Text>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextBtn, loading && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient
              colors={[colors.primary, '#1D4539']}
              style={styles.btnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.nextBtnText}>
                {step === 3 ? 'Submit Application' : 'Continue'}
              </Text>
              <Feather name={step === 3 ? 'check' : 'arrow-right'} size={20} color="#FFF" />
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: colors.glassBorder,
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, textAlign: 'center' },
  headerSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', textAlign: 'center', marginTop: 2 },

  stepBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20, paddingHorizontal: 24, gap: 0 },
  stepBarItem: { flexDirection: 'row', alignItems: 'center' },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#DEE2E6' },
  stepCircleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNum: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#ADB5BD' },
  stepNumActive: { color: '#FFF' },
  stepLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginLeft: 6, marginRight: 4 },
  stepLabelActive: { color: colors.primary, fontFamily: 'Inter-Bold' },
  stepLine: { width: 24, height: 2, backgroundColor: '#DEE2E6', marginHorizontal: 4 },
  stepLineActive: { backgroundColor: colors.primary },

  content: { padding: 24, paddingBottom: 120 },
  stepTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 26, color: colors.onSurface, marginBottom: 8 },
  stepDesc: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', lineHeight: 20, marginBottom: 32 },

  inputGroup: { marginBottom: 24 },
  label: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginBottom: 10 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: 16 },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, height: 56, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface },
  textArea: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, padding: 16, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, minHeight: 140 },

  trustNote: { flexDirection: 'row', gap: 12, backgroundColor: colors.primary + '08', padding: 16, borderRadius: radius.xl, marginTop: 8 },
  trustNoteText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#495057', lineHeight: 18 },

  uploadBox: { height: 180, backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 2, borderColor: colors.glassBorder, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  uploadIconBox: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  uploadTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  uploadSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 4 },

  idPreview: { marginBottom: 24 },
  idImg: { width: '100%', height: 200, borderRadius: radius.xl, marginBottom: 16 },
  changeIdBtn: { alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  changeIdText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },

  privacyNote: { flexDirection: 'row', gap: 10, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl },
  privacyText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', lineHeight: 18 },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#FFF', padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 24,
    borderTopWidth: 1, borderTopColor: colors.glassBorder,
  },
  nextBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  nextBtnDisabled: { opacity: 0.6 },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  nextBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
