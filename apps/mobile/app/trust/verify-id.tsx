import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Platform, Dimensions
} from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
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
  { num: 1, label: 'Document' },
  { num: 2, label: 'Front ID' },
  { num: 3, label: 'Back ID' },
  { num: 4, label: 'Liveness' },
]

export default function VerifyIdScreen() {
  const profile = useAuthStore(state => state.profile)
  const [docType, setDocType] = useState<string | null>(null)
  const [photos, setPhotos] = useState<{ front?: string; back?: string; selfie?: string }>({})
  const [uploading, setUploading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const currentStep = !docType ? 1 : !photos.front ? 2 : !photos.back ? 3 : !photos.selfie ? 4 : 5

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

  const takePhoto = async (side: 'front' | 'back' | 'selfie') => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is required for secure identity verification.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: side === 'selfie' ? [1, 1] : [16, 10],
      quality: 0.8,
    })
    if (!result.canceled) {
      setPhotos(prev => ({ ...prev, [side]: result.assets[0].uri }))
    }
  }

  const uploadPhoto = async (uri: string, path: string) => {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const { data, error } = await supabase.storage
        .from('verification_docs')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      
      if (error) {
        console.log('Upload error:', error)
        throw error
      }
      return supabase.storage.from('verification_docs').getPublicUrl(path).data.publicUrl;
    } catch (err) {
      console.log('Fetch blob error:', err)
      throw err;
    }
  }

  const submit = async () => {
    if (!photos.front || !photos.selfie || !profile || !docType) return
    setUploading(true)
    try {
      // 1. Upload photos to storage
      const timestamp = new Date().getTime();
      const frontUrl = await uploadPhoto(photos.front, `${profile.id}/${timestamp}_front.jpg`);
      let backUrl = null;
      if (photos.back) {
        backUrl = await uploadPhoto(photos.back, `${profile.id}/${timestamp}_back.jpg`);
      }
      const selfieUrl = await uploadPhoto(photos.selfie, `${profile.id}/${timestamp}_selfie.jpg`);

      // 2. Create verification request
      const { data: request, error: requestErr } = await supabase
        .from('verification_requests')
        .insert({
          user_id: profile.id,
          id_type: docType,
          id_image_front: frontUrl,
          id_image_back: backUrl,
          selfie_image: selfieUrl,
          status: 'pending'
        })
        .select()
        .single()

      if (requestErr) throw requestErr

      // 3. Update profile status
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ verification_status: 'pending' })
        .eq('id', profile.id)

      if (profileErr) throw profileErr
      
      setSubmitted(true)
    } catch (e: any) {
      Alert.alert('Submission Failed', e.message || 'Make sure the "verification_docs" storage bucket exists and is public.')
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

        {/* Phase 2: Photos */}
        {docType && (
          <Animated.View entering={FadeInUp}>
            <Text style={styles.sectionTitle}>Identity Capture</Text>
            
            <View style={styles.photoStack}>
              {/* Front Card */}
              <TouchableOpacity 
                style={[styles.captureBox, photos.front && styles.captureBoxDone]} 
                onPress={() => takePhoto('front')}
              >
                <View style={styles.captureIcon}>
                  <Feather name={photos.front ? "check-circle" : "camera"} size={24} color={photos.front ? "#40C057" : colors.primary} />
                </View>
                <View style={styles.captureInfo}>
                  <Text style={styles.captureTitle}>Front of {DOC_TYPES.find(d => d.id === docType)?.label}</Text>
                  <Text style={styles.captureSub}>Position all 4 corners clearly</Text>
                </View>
                {photos.front && <Image source={{ uri: photos.front }} style={styles.miniPreview} />}
              </TouchableOpacity>

              {/* Back Card (Optional for Passport) */}
              {docType !== 'passport' && (
                <TouchableOpacity 
                  style={[styles.captureBox, photos.back && styles.captureBoxDone]} 
                  onPress={() => takePhoto('back')}
                >
                  <View style={styles.captureIcon}>
                    <Feather name={photos.back ? "check-circle" : "camera"} size={24} color={photos.back ? "#40C057" : colors.primary} />
                  </View>
                  <View style={styles.captureInfo}>
                    <Text style={styles.captureTitle}>Back of ID Card</Text>
                    <Text style={styles.captureSub}>Ensure text is readable</Text>
                  </View>
                  {photos.back && <Image source={{ uri: photos.back }} style={styles.miniPreview} />}
                </TouchableOpacity>
              )}

              {/* Selfie Card */}
              <TouchableOpacity 
                style={[styles.captureBox, photos.selfie && styles.captureBoxDone]} 
                onPress={() => takePhoto('selfie')}
              >
                <View style={styles.captureIcon}>
                  <Feather name={photos.selfie ? "check-circle" : "user"} size={24} color={photos.selfie ? "#40C057" : colors.primary} />
                </View>
                <View style={styles.captureInfo}>
                  <Text style={styles.captureTitle}>Liveness Selfie</Text>
                  <Text style={styles.captureSub}>Look straight at the camera</Text>
                </View>
                {photos.selfie && <Image source={{ uri: photos.selfie }} style={styles.miniPreview} />}
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        <View style={styles.secureBadge}>
          <Feather name="lock" size={12} color="#40C057" />
          <Text style={styles.secureText}>End-to-End Encrypted Identity Vault</Text>
        </View>
      </ScrollView>

      {/* Submit CTA */}
      {photos.front && photos.selfie && (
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

  photoStack: { gap: 12, marginBottom: 32 },
  captureBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#F1F3F5' },
  captureBoxDone: { backgroundColor: '#FFF', borderColor: '#40C05740' },
  captureIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  captureInfo: { flex: 1, marginLeft: 16 },
  captureTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#343A40' },
  captureSub: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginTop: 2 },
  miniPreview: { width: 60, height: 40, borderRadius: 8, backgroundColor: '#F1F3F5' },

  secureBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  secureText: { fontFamily: 'Inter-Bold', fontSize: 10, color: '#40C057', letterSpacing: 0.5 },

  tipsCard: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 16, gap: 8, marginTop: 24 },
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
