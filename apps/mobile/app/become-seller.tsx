import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Platform } from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated'

export default function BecomeSellerScreen() {
  const { profile, setProfile } = useAuthStore()
  const [storeName, setStoreName] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleRegister = async () => {
    if (!storeName.trim() || !description.trim()) {
      Alert.alert('Incomplete Info', 'Please provide a store name and description.')
      return
    }
    setIsSubmitting(true)
    try {
      const { data: store, error: storeErr } = await supabase
        .from('stores')
        .insert({
          name: storeName.trim(),
          description: description.trim(),
          owner_id: profile?.id,
          is_verified: false,
          rating: 5.0,
          trust_level: 1
        })
        .select().single()

      if (storeErr) throw storeErr

      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ role: 'seller' })
        .eq('id', profile?.id)

      if (profileErr) throw profileErr
      if (profile) setProfile({ ...profile, role: 'seller' })

      Alert.alert('Welcome, Merchant!', 'Your store is ready. Start adding your first product.', [
        { text: 'Add Product', onPress: () => router.push('/product/new') }
      ])
    } catch (error: any) {
      Alert.alert('Registration Failed', error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Animated.View entering={FadeInUp} style={styles.heroContent}>
            <View style={styles.iconCircle}>
              <Feather name="shopping-bag" size={32} color={colors.primary} />
            </View>
            <Text style={styles.heroTitle}>Grow with ADDE</Text>
            <Text style={styles.heroSub}>Open your store in 60 seconds and reach thousands of verified buyers.</Text>
          </Animated.View>
        </LinearGradient>

        <Animated.View entering={FadeInDown.delay(200)} style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Business / Store Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Merkato Electronics"
              value={storeName}
              onChangeText={setStoreName}
              selectionColor={colors.primary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>What do you sell?</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe your specialty, brands, and service..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              selectionColor={colors.primary}
            />
          </View>

          <Text style={styles.sectionTitle}>Merchant Benefits</Text>
          <View style={styles.benefitGrid}>
            <BenefitCard icon="shield" title="Escrow Safe" desc="Get paid only when buyer confirms" />
            <BenefitCard icon="trending-up" title="High Growth" desc="Reach 10k+ active users" />
            <BenefitCard icon="truck" title="Easy Shipping" desc="Print labels from the app" />
            <BenefitCard icon="headphones" title="24/7 Support" desc="Priority merchant help" />
          </View>

          <TouchableOpacity 
            style={[styles.submitBtn, isSubmitting && styles.btnDisabled]} 
            onPress={handleRegister}
            disabled={isSubmitting}
          >
            {isSubmitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Launch My Store</Text>}
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>
    </View>
  )
}

function BenefitCard({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <View style={styles.benefitCard}>
      <View style={styles.benefitIcon}>
        <Feather name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.benefitTitle}>{title}</Text>
      <Text style={styles.benefitDesc}>{desc}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  scrollContent: { paddingBottom: 60 },
  
  hero: { paddingTop: 60, paddingBottom: 40, paddingHorizontal: 24, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  heroContent: { alignItems: 'center', marginTop: 20 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  heroTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: '#FFF', marginBottom: 8 },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 24 },

  formContainer: { padding: 24, marginTop: 10 },
  inputGroup: { marginBottom: 24 },
  label: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: '#F8F9FA', borderRadius: 16, padding: 16, borderWeight: 1, borderColor: colors.glassBorder, fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurface },
  textArea: { minHeight: 120 },
  
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 16, marginTop: 10 },
  benefitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 32 },
  benefitCard: { width: (width - 60) / 2, backgroundColor: '#F8F9FA', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.glassBorder },
  benefitIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  benefitTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  benefitDesc: { fontFamily: 'Inter-Regular', fontSize: 11, color: colors.onSurfaceVariant, marginTop: 4, lineHeight: 16 },

  submitBtn: { backgroundColor: colors.primary, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  btnDisabled: { opacity: 0.6 },
})
