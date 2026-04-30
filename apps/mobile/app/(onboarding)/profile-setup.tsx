import { useState } from 'react'
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'

const { width } = Dimensions.get('window')

export default function ProfileSetupScreen() {
  const { user, setProfile } = useAuthStore()
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [referralCode, setReferralCode] = useState('')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    })

    if (!result.canceled) {
      setAvatar(result.assets[0].uri)
    }
  }

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name Required', 'Please enter a display name to continue.')
      return
    }

    setIsLoading(true)

    try {
      // 1. Check referral code if provided
      let referrerId = null
      if (referralCode.trim()) {
        const { data: referrer, error: refError } = await supabase
          .from('profiles')
          .select('id')
          .eq('referral_code', referralCode.trim().toUpperCase())
          .single()
        
        if (refError || !referrer) {
          Alert.alert('Invalid Referral', 'The referral code you entered does not exist.')
          setIsLoading(false)
          return
        }
        referrerId = referrer.id
      }

      let avatarUrl = null
      if (avatar) {
        const fileExt = avatar.split('.').pop()
        const fileName = `${user!.id}_${Date.now()}.${fileExt}`
        const filePath = `avatars/${fileName}`

        const response = await fetch(avatar)
        const blob = await response.blob()

        const { error: uploadError } = await supabase.storage
          .from('profiles')
          .upload(filePath, blob, { upsert: true })

        if (uploadError) throw uploadError

        const { data: publicUrlData } = supabase.storage
          .from('profiles')
          .getPublicUrl(filePath)
        
        avatarUrl = publicUrlData.publicUrl
      }

      const updateData: any = { 
        display_name: name.trim(),
        bio: bio.trim()
      }
      if (avatarUrl) updateData.avatar_url = avatarUrl

      const { data, error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', user!.id)
        .select()
        .single()

      if (error) throw error

      // 2. Create referral record if applicable
      if (referrerId) {
        await supabase.from('referrals').insert({
          referrer_id: referrerId,
          referred_id: user!.id,
          reward_amount: 50,
          status: 'pending'
        })
      }

      setProfile(data)
      router.replace('/(tabs)')
    } catch (error: any) {
      Alert.alert('Setup Failed', error.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <LinearGradient colors={['#FFF', '#F8F9FA']} style={styles.gradientBg} />
      
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>STEP 2 OF 2</Text>
            </View>
            <Text style={styles.title}>Create your profile</Text>
            <Text style={styles.subtitle}>
              This is how other buyers and sellers will see you on the marketplace.
            </Text>
          </Animated.View>

          <Animated.View entering={ZoomIn.delay(300)} style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarWrapper} onPress={pickImage} activeOpacity={0.9}>
              {avatar ? (
                <Image source={{ uri: avatar }} style={styles.avatar} transition={200} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Feather name="user" size={48} color="#DEE2E6" />
                </View>
              )}
              <View style={styles.editIconBox}>
                <Feather name="camera" size={16} color="#FFF" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Tap to upload photo</Text>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(500)} style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name / Alias</Text>
              <View style={styles.inputWrapper}>
                <Feather name="user" size={20} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Dawit Haile"
                  placeholderTextColor="#ADB5BD"
                  value={name}
                  onChangeText={setName}
                  selectionColor={colors.primary}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Bio (Optional)</Text>
              <View style={[styles.inputWrapper, styles.textAreaWrapper]}>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Tell us what you're looking for or selling..."
                  placeholderTextColor="#ADB5BD"
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  selectionColor={colors.primary}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Referral Code (Optional)</Text>
              <View style={styles.inputWrapper}>
                <Feather name="gift" size={20} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. ADDE50"
                  placeholderTextColor="#ADB5BD"
                  value={referralCode}
                  onChangeText={setReferralCode}
                  autoCapitalize="characters"
                  selectionColor={colors.primary}
                />
              </View>
              <Text style={styles.inputHint}>Enter a friend's code to get ETB 50 off your first order!</Text>
            </View>
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.mainBtn, (!name.trim() || isLoading) && styles.btnDisabled]}
            onPress={handleSave}
            disabled={!name.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <LinearGradient 
                colors={[colors.primary, '#1D4539']} 
                style={styles.btnGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.btnText}>Enter Marketplace</Text>
                <Feather name="arrow-right" size={20} color="#FFF" />
              </LinearGradient>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  gradientBg: { ...StyleSheet.absoluteFillObject },
  scrollContent: { paddingHorizontal: 32, paddingTop: 80, paddingBottom: 40 },
  
  header: { marginBottom: 40 },
  badge: { backgroundColor: colors.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 16 },
  badgeText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, letterSpacing: 1 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onSurface, marginBottom: 12 },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', lineHeight: 22 },
  
  avatarSection: { alignItems: 'center', marginBottom: 40 },
  avatarWrapper: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#F8F9FA', borderWidth: 2, borderColor: '#FFF', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 12, position: 'relative' },
  avatar: { width: '100%', height: '100%', borderRadius: 70 },
  avatarPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  editIconBox: { position: 'absolute', bottom: 4, right: 4, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFF' },
  avatarHint: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary, marginTop: 16 },
  
  form: { gap: 24 },
  inputGroup: { gap: 10 },
  inputLabel: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: 16 },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, height: 60, fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurface },
  textAreaWrapper: { alignItems: 'flex-start', paddingVertical: 16 },
  textArea: { height: 100 },
  inputHint: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginLeft: 4, marginTop: -4 },
  
  footer: { padding: 32, paddingBottom: Platform.OS === 'ios' ? 48 : 32 },
  mainBtn: { height: 64, borderRadius: radius.full, overflow: 'hidden' },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
