import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useState } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'
import { StatusBar } from 'expo-status-bar'

export default function AddReviewScreen() {
  const { productId } = useLocalSearchParams<{ productId: string }>()
  const { profile } = useAuthStore()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 4,
      quality: 0.8,
    })

    if (!result.canceled) {
      const newImages = [...images]
      for (const asset of result.assets) {
        if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) {
          Alert.alert('File Too Large', `${asset.fileName || 'One of the photos'} is over 8MB. Please use smaller files.`)
          continue
        }
        if (newImages.length < 4) newImages.push(asset.uri)
      }
      setImages(newImages)
    }
  }

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Required', 'Please give a star rating.')
      return
    }

    if (!profile) return

    setSubmitting(true)
    try {
      const uploadedUrls = []
      
      // Upload Review Images
      for (const uri of images) {
        const fileExt = uri.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `reviews/${fileName}`

        const response = await fetch(uri)
        const blob = await response.blob()

        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(filePath, blob)

        if (uploadError) throw uploadError

        const { data: publicUrlData } = supabase.storage
          .from('products')
          .getPublicUrl(filePath)
        
        uploadedUrls.push(publicUrlData.publicUrl)
      }

      const { error } = await supabase
        .from('reviews')
        .insert({
          product_id: productId,
          user_id: profile.id,
          rating,
          comment: comment.trim(),
          image_urls: uploadedUrls
        })

      if (error) throw error

      Alert.alert('Review Submitted!', 'Thank you for helping the ADDE community with your feedback.', [
        { text: 'Back to Product', onPress: () => router.back() }
      ])
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Write Review</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Rate your experience</Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((s) => (
            <TouchableOpacity key={s} onPress={() => setRating(s)}>
              <Feather 
                name="star" 
                size={48} 
                color={s <= rating ? colors.accent : colors.onSurfaceVariant + '20'} 
                fill={s <= rating ? colors.accent : 'transparent'}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Tell us more (Optional)</Text>
        <TextInput
          style={styles.textArea}
          placeholder="What did you like or dislike? How was the delivery?"
          placeholderTextColor={colors.onSurfaceVariant + '60'}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          value={comment}
          onChangeText={setComment}
        />

        <Text style={styles.label}>Add Photos (Max 4)</Text>
        <View style={styles.imageGrid}>
          {images.map((uri, i) => (
            <View key={i} style={styles.imageWrapper}>
              <Image source={{ uri }} style={styles.imageThumb} />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(i)}>
                <Feather name="x" size={12} color="#FFF" />
              </TouchableOpacity>
            </View>
          ))}
          {images.length < 4 && (
            <TouchableOpacity style={styles.addBtn} onPress={pickImages}>
              <Feather name="camera" size={28} color={colors.primary} />
              <Text style={styles.addBtnText}>Add Photos</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.sizeHint}>Each photo must be under 8MB.</Text>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (submitting || rating === 0) && styles.btnDisabled]} 
          onPress={handleSubmit}
          disabled={submitting || rating === 0}
        >
          {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Post Review</Text>}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  content: { padding: 24 },
  label: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginTop: 24, marginBottom: 12 },
  starRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 12 },
  
  textArea: { backgroundColor: colors.surfaceContainer, borderRadius: radius.xl, padding: 20, minHeight: 160, fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurface, borderWidth: 1, borderColor: colors.glassBorder },
  
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  imageWrapper: { width: 80, height: 80, borderRadius: radius.lg, overflow: 'hidden', position: 'relative' },
  imageThumb: { width: '100%', height: '100%' },
  removeBtn: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  addBtn: { width: 80, height: 80, borderRadius: radius.lg, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.primary + '40', backgroundColor: colors.primary + '05', alignItems: 'center', justifyContent: 'center' },
  addBtnText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, marginTop: 4 },
  sizeHint: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 12, opacity: 0.6 },

  footer: { padding: 24, paddingBottom: 40, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { height: 60, backgroundColor: colors.primary, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.5 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
