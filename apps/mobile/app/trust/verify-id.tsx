import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Platform, Dimensions
} from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@adde/supabase/client'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const DOC_TYPES = [
  { id: 'national_id', label: 'National ID', icon: 'credit-card' as const, desc: 'Ethiopian National ID card (front)' },
  { id: 'passport', label: 'Passport', icon: 'book' as const, desc: 'International passport (photo page)' },
  { id: 'driving_license', label: "Driver's License", icon: 'truck' as const, desc: 'Ethiopian driving license (front)' },
]

const STEPS = [
  { num: 1, label: 'Choose doc type' },
  { num: 2, label: 'Upload image' },
  { num: 3, label: 'Submit for review' },
]

export default function VerifyIdScreen() {
  const profile = useAuthStore(state => state.profile)
  const [docType, setDocType] = useState<string | null>(null)
  const [imageUri, setImageUri] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const currentStep = !docType ? 1 : !imageUri ? 2 : 3

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.85,
    })
    if (!result.canceled) setImageUri(result.assets[0].uri)
  }

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow camera access.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.85,
    })
    if (!result.canceled) setImageUri(result.assets[0].uri)
  }

  const submit = async () => {
    if (!imageUri || !profile || !docType) return
    setUploading(true)
    try {
      const ext = imageUri.split('.').pop() ?? 'jpg'
      const path = `${profile.id}/${docType}_${Date.now()}.${ext}`
      const resp = await fetch(imageUri)
      const blob = await resp.blob()

      const { error: uploadErr } = await supabase.storage
        .from('verification-docs')
        .upload(path, blob)
      if (uploadErr) throw uploadErr

      const { data: urlData } = supabase.storage.from('verification-docs').getPublicUrl(path)

      const { error: dbErr } = await supabase.from('trust_verifications').insert({
        user_id: profile.id,
        level: 2,
        document_url: urlData.publicUrl,
        document_type: docType,
        status: 'pending',
      })
      if (dbErr) throw dbErr

      setSubmitted(true)
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message)
    } finally {
      setUploading(false)
    }
  }

  if (submitted) {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        <Animated.View entering={FadeInDown.duration(400)} style={styles.successState}>
          <Animated.View entering={ZoomIn.delay(200)} style={styles.successRing}>
            <Feather name="check" size={52} color="#40C057" />
          </Animated.View>
          <Text style={styles.successTitle}>Submitted!</Text>
          <Text style={styles.successSub}>
            Your ID document is under review. We'll notify you within 24 hours. Your Trust Score will increase once verified.
          </Text>
          <View style={styles.successMeta}>
            <Feather name="clock" size={14} color="#ADB5BD" />
            <Text style={styles.successMetaText}>Typical review: 2–24 hours</Text>
          </View>
          <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
            <Text style={styles.doneBtnText}>Back to Trust Center</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ID Verification</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Step Bar */}
      <View style={styles.stepBar}>
        {STEPS.map((s, i) => (
          <View key={s.num} style={styles.stepItem}>
            <View style={[styles.stepCircle, s.num <= currentStep && styles.stepCircleActive]}>
              {s.num < currentStep
                ? <Feather name="check" size={12} color="#FFF" />
                : <Text style={[styles.stepNum, s.num <= currentStep && styles.stepNumActive]}>{s.num}</Text>
              }
            </View>
            <Text style={[styles.stepLabel, s.num <= currentStep && styles.stepLabelActive]}>{s.label}</Text>
            {i < STEPS.length - 1 && (
              <View style={[styles.stepLine, s.num < currentStep && styles.stepLineActive]} />
            )}
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Info Card */}
        <Animated.View entering={FadeInDown.delay(50)} style={styles.infoCard}>
          <View style={styles.infoIcon}><Feather name="shield" size={20} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>Level 2 Verification — +40 Trust Points</Text>
            <Text style={styles.infoSub}>Upload a clear photo of your ID. Encrypted storage. Only used for identity verification.</Text>
          </View>
        </Animated.View>

        {/* Step 1: Doc Type */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionTitle}>1. Document Type</Text>
          <View style={styles.docGrid}>
            {DOC_TYPES.map((d) => {
              const sel = docType === d.id
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.docCard, sel && { borderColor: colors.primary, borderWidth: 2 }]}
                  onPress={() => setDocType(d.id)}
                >
                  <View style={[styles.docIcon, sel && { backgroundColor: colors.primary + '15' }]}>
                    <Feather name={d.icon} size={20} color={sel ? colors.primary : '#ADB5BD'} />
                  </View>
                  <Text style={[styles.docLabel, sel && { color: colors.primary }]}>{d.label}</Text>
                  <Text style={styles.docDesc}>{d.desc}</Text>
                  {sel && (
                    <View style={styles.docCheck}>
                      <Feather name="check" size={10} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        </Animated.View>

        {/* Step 2: Upload */}
        {docType && (
          <Animated.View entering={FadeInUp.duration(280)}>
            <Text style={styles.sectionTitle}>2. Upload Document</Text>
            {imageUri ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
                <View style={styles.previewActions}>
                  <TouchableOpacity style={styles.previewBtn} onPress={pickImage}>
                    <Feather name="image" size={16} color={colors.primary} />
                    <Text style={styles.previewBtnText}>From Gallery</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.previewBtn} onPress={takePhoto}>
                    <Feather name="camera" size={16} color={colors.primary} />
                    <Text style={styles.previewBtnText}>Retake</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.uploadOptions}>
                <TouchableOpacity style={styles.uploadCard} onPress={takePhoto}>
                  <View style={[styles.uploadIcon, { backgroundColor: '#E7F5FF' }]}>
                    <Feather name="camera" size={26} color="#339AF0" />
                  </View>
                  <Text style={styles.uploadLabel}>Take Photo</Text>
                  <Text style={styles.uploadSub}>Use your camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.uploadCard} onPress={pickImage}>
                  <View style={[styles.uploadIcon, { backgroundColor: colors.primary + '10' }]}>
                    <Feather name="image" size={26} color={colors.primary} />
                  </View>
                  <Text style={styles.uploadLabel}>From Gallery</Text>
                  <Text style={styles.uploadSub}>JPG, PNG supported</Text>
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        )}

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>📸 Photo Tips</Text>
          {['Ensure the document is flat and fully visible', 'Good lighting — avoid shadows or glare', 'All 4 corners must be visible', 'Text must be clearly readable'].map(t => (
            <View key={t} style={styles.tipRow}>
              <Feather name="check-circle" size={13} color="#40C057" />
              <Text style={styles.tipText}>{t}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Submit CTA */}
      {imageUri && docType && (
        <Animated.View entering={FadeInUp.duration(280)} style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitBtn, uploading && { opacity: 0.6 }]}
            onPress={submit}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <LinearGradient
                colors={[colors.primary, '#1A4A35']}
                style={styles.submitGradient}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              >
                <Feather name="upload-cloud" size={20} color="#FFF" />
                <Text style={styles.submitText}>Submit for Review</Text>
              </LinearGradient>
            )}
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  stepBar: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#F8F9FA', position: 'relative' },
  stepItem: { flex: 1, alignItems: 'center', position: 'relative' },
  stepLine: { position: 'absolute', top: 14, left: '50%', right: '-50%', height: 2, backgroundColor: '#DEE2E6', zIndex: 0 },
  stepLineActive: { backgroundColor: colors.primary },
  stepCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#DEE2E6', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  stepCircleActive: { backgroundColor: colors.primary },
  stepNum: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#ADB5BD' },
  stepNumActive: { color: '#FFF' },
  stepLabel: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#ADB5BD', marginTop: 5, textAlign: 'center' },
  stepLabelActive: { color: colors.primary },

  content: { padding: 20, paddingBottom: 120 },

  infoCard: { flexDirection: 'row', gap: 14, backgroundColor: colors.primary + '08', borderRadius: radius.xl, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: colors.primary + '20' },
  infoIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.primary, marginBottom: 4 },
  infoSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', lineHeight: 17 },

  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 14 },

  docGrid: { gap: 10, marginBottom: 24 },
  docCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.glassBorder, position: 'relative' },
  docIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  docLabel: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  docDesc: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', flex: 1 },
  docCheck: { position: 'absolute', top: 12, right: 12, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },

  uploadOptions: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  uploadCard: { flex: 1, backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 20, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.glassBorder, borderStyle: 'dashed' },
  uploadIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  uploadLabel: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  uploadSub: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD' },

  previewWrap: { marginBottom: 24 },
  preview: { width: '100%', height: 200, borderRadius: radius.xl, backgroundColor: '#F1F3F5', marginBottom: 12 },
  previewActions: { flexDirection: 'row', gap: 10 },
  previewBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: radius.full, backgroundColor: colors.primary + '10', borderWidth: 1, borderColor: colors.primary + '30' },
  previewBtnText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  tipsCard: { backgroundColor: '#EBFBEE', borderRadius: radius.xl, padding: 16, gap: 8 },
  tipsTitle: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginBottom: 4 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tipText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#495057', flex: 1 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, paddingBottom: Platform.OS === 'ios' ? 44 : 24, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { height: 58, borderRadius: radius.full, overflow: 'hidden' },
  submitGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },

  successState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  successRing: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#EBFBEE', alignItems: 'center', justifyContent: 'center', marginBottom: 28, borderWidth: 2, borderColor: '#40C057' + '40' },
  successTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onSurface, marginBottom: 12 },
  successSub: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  successMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 40 },
  successMetaText: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#ADB5BD' },
  doneBtn: { backgroundColor: colors.primary, paddingHorizontal: 40, paddingVertical: 16, borderRadius: radius.full },
  doneBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
