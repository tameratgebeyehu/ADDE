import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { useState, useRef } from 'react'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius, PRODUCT_CATEGORIES } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function NewProductScreen() {
  const { profile } = useAuthStore()
  const [step, setStep] = useState(1)
  
  // Form State
  const [images, setImages] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const pickImage = async () => {
    const isPremium = profile?.subscription_tier && profile.subscription_tier !== 'free'
    const maxImages = isPremium ? 12 : 6
    
    if (images.length >= maxImages) {
      Alert.alert(
        'Limit Reached', 
        isPremium 
          ? `Premium sellers can upload up to ${maxImages} photos.`
          : 'Standard sellers can upload up to 6 photos. Upgrade to ADDE Pro for up to 12!'
      )
      return
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    })

    if (!result.canceled) {
      const asset = result.assets[0]
      // Size check (8MB = 8 * 1024 * 1024 bytes)
      if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Each photo must be under 8MB to ensure fast loading for buyers.')
        return
      }
      setImages([...images, asset.uri])
    }
  }

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index))
  }

  const nextStep = () => {
    if (step === 1 && images.length === 0) {
      Alert.alert('Required', 'Please add at least one photo of your product.')
      return
    }
    if (step === 2 && (!title.trim() || !description.trim())) {
      Alert.alert('Required', 'Title and description are required.')
      return
    }
    setStep(step + 1)
  }

  const handleCreate = async () => {
    if (!price) {
      Alert.alert('Required', 'Please set a price.')
      return
    }

    setIsSubmitting(true)

    try {
      const { data: store } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', profile?.id)
        .single()
      if (!profile?.id) throw new Error('Auth session missing.')

      if (!store) throw new Error('You must have a store to list products.')

      // Upload Images
      const uploadedUrls = []
      for (const uri of images) {
        const fileExt = uri.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `products/${fileName}`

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

      const { error: dbError } = await supabase
        .from('products')
        .insert({
          store_id: store.id,
          title: title.trim(),
          price: parseFloat(price),
          category,
          description: description.trim(),
          images: uploadedUrls,
          is_active: true
        })

      if (dbError) throw dbError

      Alert.alert('Listed!', 'Your product is now live on ADDE.', [
        { text: 'View Dashboard', onPress: () => router.replace('/(tabs)/profile') }
      ])

    } catch (error: any) {
      Alert.alert('Error', error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : router.back()} style={styles.backBtn}>
          <Feather name={step > 1 ? "arrow-left" : "x"} size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View style={styles.stepIndicator}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 3 && styles.stepDotActive]} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepView}>
            <Text style={styles.stepTitle}>Showcase your product</Text>
            <Text style={styles.stepSubtitle}>
              {profile?.subscription_tier === 'free' 
                ? "Add up to 6 clear photos. Good lighting helps sell faster."
                : "Premium Listing: Add up to 12 high-resolution photos."
              }
            </Text>
            
            <View style={styles.imageGrid}>
              {images.map((uri, i) => (
                <View key={i} style={styles.imageWrapper}>
                  <Image source={{ uri }} style={styles.imageThumb} />
                  <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(i)}>
                    <Feather name="x" size={14} color="#FFF" />
                  </TouchableOpacity>
                </View>
              ))}
              {((profile?.subscription_tier === 'free' && images.length < 6) || 
                (profile?.subscription_tier !== 'free' && images.length < 12)) && (
                <TouchableOpacity style={styles.addPhotoBtn} onPress={pickImage}>
                  <Feather name="camera" size={32} color={colors.primary} />
                  <Text style={styles.addPhotoText}>Add Photo</Text>
                  <Text style={styles.limitText}>Max 8MB</Text>
                </TouchableOpacity>
              )}
            </View>

            {profile?.subscription_tier === 'free' && images.length >= 4 && (
              <TouchableOpacity style={styles.premiumNudge}>
                <Feather name="zap" size={16} color={colors.primary} />
                <Text style={styles.premiumNudgeText}>Want more than 6 photos? Get ADDE Pro</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {step === 2 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepView}>
            <Text style={styles.stepTitle}>Tell us more</Text>
            <Text style={styles.stepSubtitle}>Be descriptive and honest about the condition.</Text>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="What are you selling?"
                value={title}
                onChangeText={setTitle}
                maxLength={80}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow}>
                {PRODUCT_CATEGORIES.map(cat => (
                  <TouchableOpacity 
                    key={cat} 
                    style={[styles.catChip, category === cat && styles.catChipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Features, condition, age, etc..."
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>
          </Animated.View>
        )}

        {step === 3 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepView}>
            <Text style={styles.stepTitle}>Set your price</Text>
            <Text style={styles.stepSubtitle}>Pricing it right ensures a quick and happy sale.</Text>

            <View style={styles.priceContainer}>
              <Text style={styles.currencyPrefix}>ETB</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="0.00"
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.safetyBox}>
              <Feather name="shield" size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.safetyTitle}>ADDE Escrow Protected</Text>
                <Text style={styles.safetyText}>
                  Your payment is secured until the buyer confirms delivery via Handshake QR.
                </Text>
              </View>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Listing Preview</Text>
              <View style={styles.summaryRow}>
                <Image source={{ uri: images[0] }} style={styles.summaryImage} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryTitle} numberOfLines={1}>{title}</Text>
                  <Text style={styles.summaryCategory}>{category}</Text>
                  <Text style={styles.summaryPrice}>ETB {parseFloat(price || '0').toLocaleString()}</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.mainBtn, (isSubmitting) && styles.btnDisabled]} 
          onPress={step < 3 ? nextStep : handleCreate}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Text style={styles.btnText}>{step < 3 ? "Continue" : "List Item Now"}</Text>
              <Feather name={step < 3 ? "arrow-right" : "check"} size={20} color="#FFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[6], paddingTop: spacing[16], paddingBottom: spacing[4], backgroundColor: '#FFF' },
  backBtn: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.surfaceContainerHigh },
  stepDotActive: { backgroundColor: colors.primary, width: 20 },
  stepLine: { width: 20, height: 2, backgroundColor: colors.surfaceContainerHigh },
  stepLineActive: { backgroundColor: colors.primary },
  
  content: { padding: spacing[8] },
  stepView: { flex: 1 },
  stepTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface, marginBottom: spacing[2] },
  stepSubtitle: { fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurfaceVariant, lineHeight: 22, marginBottom: spacing[8] },
  
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  imageWrapper: { width: (width - 64 - 24) / 3, height: (width - 64 - 24) / 3, borderRadius: radius.lg, overflow: 'hidden', position: 'relative' },
  imageThumb: { width: '100%', height: '100%' },
  removeBtn: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  addPhotoBtn: { width: (width - 64 - 24) / 3, height: (width - 64 - 24) / 3, borderRadius: radius.lg, borderStyle: 'dashed', borderWidth: 2, borderColor: colors.primary + '40', backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, marginTop: 4 },
  limitText: { fontFamily: 'Inter-Medium', fontSize: 8, color: colors.onSurfaceVariant, marginTop: 2, opacity: 0.6 },
  
  premiumNudge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary + '10', padding: 12, borderRadius: radius.lg, marginTop: 20, borderStyle: 'dashed', borderWidth: 1, borderColor: colors.primary + '30' },
  premiumNudgeText: { fontFamily: 'Inter-SemiBold', fontSize: 12, color: colors.primary },

  formGroup: { marginBottom: spacing[8] },
  label: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginBottom: spacing[3], textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: colors.surfaceContainerLow, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassBorder, fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurface },
  catRow: { flexDirection: 'row', gap: 8 },
  catChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.full, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.glassBorder, marginRight: 8 },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  catTextActive: { color: '#FFF' },
  textArea: { minHeight: 120 },
  
  priceContainer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing[10] },
  currencyPrefix: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurfaceVariant },
  priceInput: { flex: 1, fontFamily: 'Manrope-Bold', fontSize: 48, color: colors.onSurface },
  
  safetyBox: { flexDirection: 'row', gap: 16, backgroundColor: colors.primary + '10', padding: 20, borderRadius: radius.xl, marginBottom: spacing[8] },
  safetyTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  safetyText: { fontFamily: 'Inter-Regular', fontSize: 13, color: colors.onSurfaceVariant, lineHeight: 18, marginTop: 2 },
  
  summaryCard: { padding: 16, backgroundColor: '#FFF', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  summaryLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.onSurfaceVariant, marginBottom: 12, textTransform: 'uppercase' },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryImage: { width: 64, height: 64, borderRadius: radius.md },
  summaryTitle: { fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.onSurface },
  summaryCategory: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant },
  summaryPrice: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.primary, marginTop: 4 },
  
  footer: { padding: spacing[6], paddingBottom: spacing[10], backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  mainBtn: { backgroundColor: colors.primary, height: 64, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
