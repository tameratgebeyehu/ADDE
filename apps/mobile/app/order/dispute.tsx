import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Dimensions } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, SlideInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const DISPUTE_REASONS = [
  "Item not as described",
  "Item damaged or defective",
  "Item never arrived",
  "Counterfeit or fake item",
  "Payment/Billing issue",
  "Other"
]

export default function DisputeOrderScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  
  const [selectedReason, setSelectedReason] = useState(DISPUTE_REASONS[0])
  const [description, setDescription] = useState('')
  const [evidenceUri, setEvidenceUri] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    })

    if (!result.canceled) {
      setEvidenceUri(result.assets[0].uri)
    }
  }

  const submitDispute = async () => {
    if (!description.trim() || !profile || !orderId) {
      Alert.alert("Required", "Please provide a description of the issue.")
      return
    }

    setIsSubmitting(true)

    try {
      let evidenceUrl = null

      if (evidenceUri) {
        const fileExt = evidenceUri.split('.').pop()
        const fileName = `dispute_${orderId}_${Date.now()}.${fileExt}`
        const filePath = `evidence/${fileName}`

        const response = await fetch(evidenceUri)
        const blob = await response.blob()

        const { error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(filePath, blob)

        if (uploadError) throw uploadError

        const { data: publicUrlData } = supabase.storage
          .from('payment-proofs')
          .getPublicUrl(filePath)
          
        evidenceUrl = publicUrlData.publicUrl
      }

      const { error: dbError } = await supabase
        .from('disputes')
        .insert({
          order_id: orderId,
          raised_by: profile.id,
          reason: selectedReason,
          description: description.trim(),
          evidence_urls: evidenceUrl ? [evidenceUrl] : [],
          status: 'open'
        })

      if (dbError) throw dbError

      await supabase.from('orders').update({ status: 'disputed' }).eq('id', orderId)

      Alert.alert(
        "Dispute Filed",
        "The ADDE trust team has been notified. We will review your case and message you within 24 hours.",
        [{ text: "Back to Order", onPress: () => router.back() }]
      )

    } catch (error: any) {
      Alert.alert("Error", error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Report an Issue</Text>
          <Text style={styles.headerSubtitle}>Order #{orderId?.substring(0, 8)}</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Animated.View entering={FadeInDown.delay(100)} style={styles.alertBox}>
          <View style={styles.alertIcon}>
            <Feather name="shield" size={24} color={colors.error} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>Buyer Protection Active</Text>
            <Text style={styles.alertText}>
              By filing this dispute, your funds remain in escrow. Our team will mediate between you and the seller.
            </Text>
          </View>
        </Animated.View>

        <Text style={styles.sectionLabel}>Why are you disputing?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.reasonScroll} contentContainerStyle={styles.reasonContent}>
          {DISPUTE_REASONS.map(reason => (
            <TouchableOpacity 
              key={reason} 
              style={[styles.reasonChip, selectedReason === reason && styles.reasonChipActive]}
              onPress={() => setSelectedReason(reason)}
            >
              <Text style={[styles.reasonChipText, selectedReason === reason && styles.reasonChipTextActive]}>
                {reason}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionLabel}>Tell us what happened</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Please provide details about the issue..."
          placeholderTextColor="#ADB5BD"
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.sectionLabel}>Add Evidence</Text>
        {evidenceUri ? (
          <View style={styles.previewCard}>
            <Image source={{ uri: evidenceUri }} style={styles.previewImg} />
            <TouchableOpacity style={styles.removeBtn} onPress={() => setEvidenceUri(null)}>
              <Feather name="trash-2" size={16} color={colors.error} />
              <Text style={styles.removeText}>Remove Image</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.uploadArea} onPress={pickImage}>
            <View style={styles.uploadIconBox}>
              <Feather name="camera" size={32} color={colors.primary} />
            </View>
            <Text style={styles.uploadTitle}>Upload Photo Evidence</Text>
            <Text style={styles.uploadSubtitle}>Items, receipts, or chat screenshots</Text>
          </TouchableOpacity>
        )}

        <View style={styles.infoFooter}>
          <Feather name="clock" size={16} color="#6C757D" />
          <Text style={styles.infoFooterText}>Estimated resolution time: 24-48 hours</Text>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (!description.trim() || isSubmitting) && styles.submitBtnDisabled]}
          onPress={submitDispute}
          disabled={!description.trim() || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Submit Dispute</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  headerSubtitle: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D' },
  
  scrollContent: { padding: 24 },
  
  alertBox: { flexDirection: 'row', gap: 16, backgroundColor: '#FFF5F5', padding: 20, borderRadius: radius.xl, borderWidth: 1, borderColor: '#FFE3E3', marginBottom: 32 },
  alertIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFE3E3', alignItems: 'center', justifyContent: 'center' },
  alertTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.error },
  alertText: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#664D4D', lineHeight: 18, marginTop: 4 },
  
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  
  reasonScroll: { marginBottom: 24 },
  reasonContent: { gap: 8, paddingRight: 24 },
  reasonChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  reasonChipActive: { backgroundColor: colors.error, borderColor: colors.error },
  reasonChipText: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#495057' },
  reasonChipTextActive: { color: '#FFF', fontFamily: 'Inter-Bold' },
  
  textArea: { backgroundColor: '#F8F9FA', padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassBorder, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, minHeight: 140, marginBottom: 24 },
  
  uploadArea: { height: 160, backgroundColor: '#F8F9FA', borderRadius: radius.lg, borderWidth: 2, borderColor: colors.glassBorder, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  uploadIconBox: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  uploadTitle: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface },
  uploadSubtitle: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 4 },
  
  previewCard: { marginBottom: 32 },
  previewImg: { width: '100%', height: 200, borderRadius: radius.lg, marginBottom: 12 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, alignSelf: 'center' },
  removeText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.error },
  
  infoFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 20 },
  infoFooterText: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D' },
  
  footer: { padding: 24, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { backgroundColor: colors.error, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', shadowColor: colors.error, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  submitBtnDisabled: { opacity: 0.5 },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
