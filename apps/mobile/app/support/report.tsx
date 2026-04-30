import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useState } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'
import * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'

const REASONS = [
  'Item not received',
  'Damaged product',
  'Payment/Refund error',
  'Account/Security issue',
  'App bug/Technical error',
  'Other'
]

export default function ReportIssueScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const pickImage = async () => {
    if (photos.length >= 3) return
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    })
    if (!result.canceled) setPhotos([...photos, result.assets[0].uri])
  }

  const submitReport = async () => {
    if (!reason || !description) {
      Alert.alert('Details Required', 'Please select a reason and describe your issue.')
      return
    }

    setLoading(true)
    try {
      const { data: ticket, error } = await supabase
        .from('support_tickets')
        .insert({
          user_id: profile?.id,
          order_id: orderId || null,
          category: reason,
          description: description,
          status: 'open',
          priority: reason.includes('Payment') ? 'high' : 'medium'
        })
        .select()
        .single()

      if (error) throw error

      Alert.alert(
        'Ticket Created #'+ticket.id.slice(0,6),
        'Our support team and AI moderator have received your report. We will notify you of any updates.',
        [{ text: 'Back to Hub', onPress: () => router.back() }]
      )
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#343A40" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Report a Problem</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionLabel}>What's the issue about?</Text>
          <View style={styles.reasonGrid}>
            {REASONS.map(r => (
              <TouchableOpacity 
                key={r}
                style={[styles.reasonChip, reason === r && styles.reasonChipActive]}
                onPress={() => setReason(r)}
              >
                <Text style={[styles.reasonText, reason === r && styles.reasonTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={styles.sectionLabel}>Describe what happened</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Help us understand the issue by providing as much detail as possible..."
            placeholderTextColor="#ADB5BD"
            multiline
            numberOfLines={6}
            value={description}
            onChangeText={setDescription}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)}>
          <Text style={styles.sectionLabel}>Attach Proof (Optional)</Text>
          <View style={styles.photoList}>
            {photos.map((uri, idx) => (
              <View key={idx} style={styles.photoWrap}>
                <Image source={{ uri }} style={styles.photo} />
                <TouchableOpacity style={styles.removePhoto} onPress={() => setPhotos(photos.filter((_, i) => i !== idx))}>
                  <Feather name="x" size={12} color="#FFF" />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < 3 && (
              <TouchableOpacity style={styles.addPhotoBtn} onPress={pickImage}>
                <Feather name="camera" size={24} color="#ADB5BD" />
                <Text style={styles.addPhotoText}>{photos.length}/3</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        <View style={styles.infoCard}>
          <Feather name="shield" size={18} color={colors.primary} />
          <Text style={styles.infoText}>
            Our team typically responds within 2 hours. High-priority payment issues are prioritized.
          </Text>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (!reason || !description || loading) && styles.submitBtnDisabled]}
          onPress={submitReport}
          disabled={!reason || !description || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Feather name="send" size={18} color="#FFF" />
              <Text style={styles.submitBtnText}>Submit Report</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#343A40' },

  scrollContent: { padding: 24, paddingBottom: 120 },
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#343A40', marginBottom: 16, marginTop: 12 },

  reasonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  reasonChip: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: '#F1F3F5' },
  reasonChipActive: { backgroundColor: colors.primary + '10', borderColor: colors.primary },
  reasonText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: '#495057' },
  reasonTextActive: { color: colors.primary },

  textArea: { backgroundColor: '#F8F9FA', borderRadius: 20, padding: 16, fontFamily: 'Inter-Medium', fontSize: 15, color: '#343A40', borderWidth: 1, borderColor: '#F1F3F5', height: 160, textAlignVertical: 'top', marginBottom: 24 },

  photoList: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  photoWrap: { position: 'relative' },
  photo: { width: 80, height: 80, borderRadius: 16, backgroundColor: '#F1F3F5' },
  removePhoto: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FA5252', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF' },
  addPhotoBtn: { width: 80, height: 80, borderRadius: 16, borderStyle: 'dashed', borderWidth: 2, borderColor: '#DEE2E6', alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontFamily: 'Inter-Bold', fontSize: 10, color: '#ADB5BD', marginTop: 4 },

  infoCard: { flexDirection: 'row', gap: 14, backgroundColor: colors.primary + '08', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.primary + '15' },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#495057', lineHeight: 18 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: 40, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#F1F3F5' },
  submitBtn: { height: 60, backgroundColor: '#FA5252', borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, elevation: 4 },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
})
