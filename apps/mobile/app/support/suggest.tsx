import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useState } from 'react'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'

export default function SuggestionBoxScreen() {
  const profile = useAuthStore(state => state.profile)
  const [suggestion, setSuggestion] = useState('')
  const [loading, setLoading] = useState(false)

  const submitSuggestion = async () => {
    if (!suggestion.trim()) {
      Alert.alert('Message Required', 'Please share your thoughts or ideas with us.')
      return
    }

    setLoading(true)
    try {
      await supabase.from('app_feedback').insert({
        user_id: profile?.id,
        content: suggestion,
        type: 'suggestion',
        status: 'received'
      })

      Alert.alert(
        'Thank You!',
        'Your suggestion has been received. We value your feedback and use it to improve ADDE for everyone.',
        [{ text: 'Great', onPress: () => router.back() }]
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
        <Text style={styles.headerTitle}>Suggestion Box</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.delay(100)} style={styles.hero}>
          <View style={styles.iconBox}>
            <Feather name="lightbulb" size={32} color={colors.primary} />
          </View>
          <Text style={styles.heroTitle}>Help Us Shape ADDE</Text>
          <Text style={styles.heroSub}>
            Have an idea for a new feature? Or a way to make the app easier to use? We're listening.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <TextInput
            style={styles.textArea}
            placeholder="Share your ideas or feedback..."
            placeholderTextColor="#ADB5BD"
            multiline
            numberOfLines={8}
            value={suggestion}
            onChangeText={setSuggestion}
            autoFocus
          />
        </Animated.View>

        <View style={styles.communityInfo}>
          <Feather name="users" size={18} color="#6C757D" />
          <Text style={styles.communityText}>
            Every major update on ADDE starts with a suggestion from our community.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (!suggestion.trim() || loading) && styles.submitBtnDisabled]}
          onPress={submitSuggestion}
          disabled={!suggestion.trim() || loading}
        >
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Send Suggestion</Text>}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#343A40' },

  scrollContent: { padding: 24 },
  hero: { alignItems: 'center', marginBottom: 32 },
  iconBox: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  heroTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: '#343A40', textAlign: 'center' },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#6C757D', textAlign: 'center', marginTop: 12, lineHeight: 22 },

  textArea: { backgroundColor: '#F8F9FA', borderRadius: 24, padding: 20, fontFamily: 'Inter-Medium', fontSize: 16, color: '#343A40', borderWidth: 1, borderColor: '#F1F3F5', height: 200, textAlignVertical: 'top' },

  communityInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 32 },
  communityText: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#ADB5BD', textAlign: 'center', flex: 1 },

  footer: { padding: 24, paddingBottom: 40 },
  submitBtn: { height: 60, backgroundColor: colors.primary, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
})
