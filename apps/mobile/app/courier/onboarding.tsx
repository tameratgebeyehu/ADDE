import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { colors, radius, spacing } from '@adde/ui'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import Animated, { FadeIn, FadeOut, SlideInRight, SlideOutLeft } from 'react-native-reanimated'
import { Image } from 'expo-image'
import { BlurView } from 'expo-blur'

const { width } = Dimensions.get('window')

const VEHICLE_TYPES = [
  { id: 'bicycle', label: 'Bicycle', icon: 'activity' },
  { id: 'motorcycle', label: 'Motorcycle', icon: 'zap' },
  { id: 'car', label: 'Car', icon: 'navigation' },
  { id: 'truck', label: 'Delivery Truck', icon: 'truck' },
]

export default function CourierOnboardingScreen() {
  const profile = useAuthStore(state => state.profile)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  // Form State
  const [vehicleType, setVehicleType] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [idCardImage, setIdCardImage] = useState<string | null>(null)
  const [licenseImage, setLicenseImage] = useState<string | null>(null)

  const pickImage = async (setter: (uri: string) => void) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    })

    if (!result.canceled) {
      setter(result.assets[0].uri)
    }
  }

  const uploadImage = async (uri: string, path: string) => {
    const response = await fetch(uri)
    const blob = await response.blob()
    const fileExt = uri.split('.').pop()
    const fileName = `${profile?.id}_${path}_${Date.now()}.${fileExt}`
    const filePath = `courier_docs/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('courier-verification')
      .upload(filePath, blob)

    if (uploadError) throw uploadError

    const { data: publicUrl } = supabase.storage
      .from('courier-verification')
      .getPublicUrl(filePath)

    return publicUrl.publicUrl
  }

  const handleSubmit = async () => {
    if (!profile) return
    setLoading(true)

    try {
      const [idUrl, licUrl] = await Promise.all([
        uploadImage(idCardImage!, 'id_card'),
        uploadImage(licenseImage!, 'license')
      ])

      const { error } = await supabase.from('courier_profiles').insert({
        id: profile.id,
        vehicle_type: vehicleType,
        license_number: licenseNumber,
        id_card_url: idUrl,
        license_image_url: licUrl,
        status: 'pending'
      })

      if (error) throw error

      setStep(4) // Success Step
    } catch (error: any) {
      Alert.alert('Submission Failed', error.message)
    } finally {
      setLoading(false)
    }
  }

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Animated.View entering={SlideInRight} exiting={SlideOutLeft} style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Select your transport</Text>
            <Text style={styles.stepSub}>How will you be delivering parcels?</Text>
            
            <View style={styles.vehicleGrid}>
              {VEHICLE_TYPES.map(v => (
                <TouchableOpacity 
                  key={v.id} 
                  style={[styles.vehicleCard, vehicleType === v.id && styles.vehicleCardActive]}
                  onPress={() => setVehicleType(v.id)}
                >
                  <View style={[styles.vehicleIcon, vehicleType === v.id && styles.vehicleIconActive]}>
                    <Feather name={v.icon as any} size={24} color={vehicleType === v.id ? '#FFF' : colors.primary} />
                  </View>
                  <Text style={[styles.vehicleLabel, vehicleType === v.id && styles.vehicleLabelActive]}>{v.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity 
              style={[styles.nextBtn, !vehicleType && styles.btnDisabled]} 
              disabled={!vehicleType}
              onPress={() => setStep(2)}
            >
              <Text style={styles.nextBtnText}>Continue</Text>
            </TouchableOpacity>
          </Animated.View>
        )
      case 2:
        return (
          <Animated.View entering={SlideInRight} exiting={SlideOutLeft} style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Verification Details</Text>
            <Text style={styles.stepSub}>We need your official document details.</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Driving License Number</Text>
              <TextInput 
                style={styles.input} 
                placeholder="e.g. AA-1234567"
                placeholderTextColor={colors.onSurfaceVariant + '40'}
                value={licenseNumber}
                onChangeText={setLicenseNumber}
              />
            </View>

            <View style={styles.docRow}>
               <TouchableOpacity style={styles.docPicker} onPress={() => pickImage(setIdCardImage)}>
                  {idCardImage ? (
                    <Image source={{ uri: idCardImage }} style={styles.docImage} />
                  ) : (
                    <View style={styles.docPlaceholder}>
                       <Feather name="user" size={24} color={colors.primary} />
                       <Text style={styles.docText}>ID Card Photo</Text>
                    </View>
                  )}
               </TouchableOpacity>
               <TouchableOpacity style={styles.docPicker} onPress={() => pickImage(setLicenseImage)}>
                  {licenseImage ? (
                    <Image source={{ uri: licenseImage }} style={styles.docImage} />
                  ) : (
                    <View style={styles.docPlaceholder}>
                       <Feather name="file-text" size={24} color={colors.primary} />
                       <Text style={styles.docText}>License Photo</Text>
                    </View>
                  )}
               </TouchableOpacity>
            </View>

            <View style={styles.actions}>
               <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
                  <Text style={styles.backBtnText}>Back</Text>
               </TouchableOpacity>
               <TouchableOpacity 
                style={[styles.nextBtn, (!licenseNumber || !idCardImage || !licenseImage) && styles.btnDisabled]} 
                disabled={!licenseNumber || !idCardImage || !licenseImage}
                onPress={() => setStep(3)}
               >
                  <Text style={styles.nextBtnText}>Review</Text>
               </TouchableOpacity>
            </View>
          </Animated.View>
        )
      case 3:
        return (
          <Animated.View entering={SlideInRight} style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Review Application</Text>
            <Text style={styles.stepSub}>Almost there! Confirm your details.</Text>

            <View style={styles.reviewCard}>
               <View style={styles.reviewItem}>
                  <Text style={styles.reviewLabel}>Vehicle Type</Text>
                  <Text style={styles.reviewValue}>{vehicleType.toUpperCase()}</Text>
               </View>
               <View style={styles.reviewItem}>
                  <Text style={styles.reviewLabel}>License Number</Text>
                  <Text style={styles.reviewValue}>{licenseNumber}</Text>
               </View>
               <View style={styles.reviewItem}>
                  <Text style={styles.reviewLabel}>Documents</Text>
                  <Text style={styles.reviewValue}>2 Photos Uploaded</Text>
               </View>
            </View>

            <View style={styles.disclaimer}>
               <Feather name="info" size={16} color={colors.primary} />
               <Text style={styles.disclaimerText}>By submitting, you agree to ADDE's Courier Terms of Service and Background Check protocols.</Text>
            </View>

            <View style={styles.actions}>
               <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
                  <Text style={styles.backBtnText}>Edit</Text>
               </TouchableOpacity>
               <TouchableOpacity 
                style={styles.submitBtn} 
                onPress={handleSubmit}
                disabled={loading}
               >
                  {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Submit Application</Text>}
               </TouchableOpacity>
            </View>
          </Animated.View>
        )
      case 4:
        return (
          <Animated.View entering={FadeIn} style={styles.successContainer}>
            <View style={styles.successIcon}>
               <Feather name="check" size={48} color="#FFF" />
            </View>
            <Text style={styles.successTitle}>Application Received!</Text>
            <Text style={styles.successSub}>Our logistics team will review your documents within 24-48 hours. You'll be notified once approved.</Text>
            
            <TouchableOpacity style={styles.finishBtn} onPress={() => router.replace('/(tabs)/profile')}>
               <Text style={styles.finishBtnText}>Return to Profile</Text>
            </TouchableOpacity>
          </Animated.View>
        )
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View style={styles.progressOuter}>
           <Animated.View style={[styles.progressInner, { width: `${(step / 4) * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {renderStep()}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 20 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  progressOuter: { flex: 1, height: 4, backgroundColor: '#F1F3F5', borderRadius: 2, overflow: 'hidden' },
  progressInner: { height: '100%', backgroundColor: colors.primary },
  
  scrollContent: { padding: 24, paddingBottom: 60 },
  stepContainer: { flex: 1 },
  
  stepTitle: { fontFamily: 'Manrope-Bold', fontSize: 28, color: colors.onSurface, marginBottom: 8 },
  stepSub: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurfaceVariant, marginBottom: 40 },

  vehicleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 40 },
  vehicleCard: { width: (width - 64) / 2, padding: 24, borderRadius: 24, backgroundColor: '#F8F9FA', borderWidth: 2, borderColor: '#F1F3F5', alignItems: 'center', gap: 12 },
  vehicleCardActive: { borderColor: colors.primary, backgroundColor: colors.primary + '05' },
  vehicleIcon: { width: 56, height: 56, borderRadius: 20, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  vehicleIconActive: { backgroundColor: colors.primary },
  vehicleLabel: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurfaceVariant },
  vehicleLabelActive: { color: colors.primary },

  inputGroup: { marginBottom: 24 },
  label: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurfaceVariant, marginBottom: 8 },
  input: { height: 56, backgroundColor: '#F8F9FA', borderRadius: 16, paddingHorizontal: 16, fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurface, borderWidth: 1, borderColor: '#F1F3F5' },

  docRow: { flexDirection: 'row', gap: 16, marginBottom: 40 },
  docPicker: { flex: 1, height: 140, borderRadius: 24, backgroundColor: '#F8F9FA', borderStyle: 'dashed', borderWidth: 2, borderColor: '#E9ECEF', overflow: 'hidden' },
  docPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  docText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary },
  docImage: { width: '100%', height: '100%' },

  reviewCard: { backgroundColor: '#F8F9FA', padding: 24, borderRadius: 24, gap: 16, marginBottom: 24 },
  reviewItem: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  reviewValue: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },

  disclaimer: { flexDirection: 'row', gap: 12, backgroundColor: colors.primary + '05', padding: 16, borderRadius: 16, marginBottom: 40 },
  disclaimerText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 18 },

  actions: { flexDirection: 'row', gap: 16 },
  backBtn: { flex: 1, height: 56, borderRadius: radius.full, borderWidht: 1, borderColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center' },
  backBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: colors.onSurfaceVariant },
  nextBtn: { flex: 2, height: 56, backgroundColor: colors.primary, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  nextBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },
  submitBtn: { flex: 2, height: 56, backgroundColor: colors.primary, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },
  btnDisabled: { opacity: 0.5 },

  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  successIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  successTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginBottom: 12 },
  successSub: { fontFamily: 'Inter-Medium', fontSize: 15, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22, marginBottom: 40 },
  finishBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 16, borderRadius: radius.full },
  finishBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' },
})
