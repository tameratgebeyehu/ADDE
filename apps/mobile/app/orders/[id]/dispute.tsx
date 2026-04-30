import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState } from 'react'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown } from 'react-native-reanimated'

const REASONS = [
  { id: 'wrong_item', label: 'Wrong Item', icon: 'package' },
  { id: 'damaged', label: 'Damaged or Defective', icon: 'frown' },
  { id: 'never_arrived', label: 'Never Arrived', icon: 'map-pin' },
  { id: 'counterfeit', label: 'Counterfeit / Fake', icon: 'shield-off' },
  { id: 'other', label: 'Other Issue', icon: 'help-circle' },
]

export default function DisputeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)
  const [reason, setReason] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [evidence, setEvidence] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') return
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    })

    if (!result.canceled) {
      setEvidence(prev => [...prev, ...result.assets.map(a => a.uri)])
    }
  }

  const removeImage = (uri: string) => {
    setEvidence(prev => prev.filter(u => u !== uri))
  }

  const submitDispute = async () => {
    if (!reason || !description.trim() || !profile) {
      Alert.alert('Incomplete', 'Please provide a reason and description.')
      return
    }

    setSubmitting(true)
    try {
      const evidenceUrls: string[] = []

      // 1. Upload evidence if any
      for (const uri of evidence) {
        const ext = uri.split('.').pop()
        const path = `disputes/${id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`
        const resp = await fetch(uri)
        const blob = await resp.blob()
        const { error: upErr } = await supabase.storage.from('payment-proofs').upload(path, blob)
        if (upErr) throw upErr
        const { data } = supabase.storage.from('payment-proofs').getPublicUrl(path)
        evidenceUrls.push(data.publicUrl)
      }

      // 2. Create Dispute via RPC
      const { data: disputeId, error: disputeErr } = await supabase.rpc('open_dispute', {
        p_order_id: id,
        p_reason: reason,
        p_description: description.trim(),
        p_evidence_urls: evidenceUrls
      })

      if (disputeErr) throw disputeErr;

      Alert.alert(
        'Dispute Filed',
        'Your dispute has been submitted. Our Trust team will review the evidence and contact you within 48 hours.',
        [{ text: 'OK', onPress: () => router.back() }]
      )
    } catch (e: any) {
      Alert.alert('Failed', e.message)
    } finally {
      setSubmitting(false)
    }
  }

  const [aiMessage, setAiMessage] = useState<string | null>(null)
  const [loadingAI, setLoadingAI] = useState(false)

  const askAI = async () => {
    setLoadingAI(true)
    try {
      const { data, error } = await supabase.functions.invoke('search-ai', {
        body: { order_id: id, query: 'I have a problem with this order' }
      })
      if (error) throw error
      setAiMessage(data.message)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingAI(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>File a Dispute</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* AI Mediation Section */}
        <Animated.View entering={FadeInDown.delay(50)} style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <View style={styles.aiAvatar}>
              <Feather name="cpu" size={14} color="#FFF" />
            </View>
            <Text style={styles.aiTitle}>ADDE AI Assistant</Text>
          </View>
          <Text style={styles.aiText}>
            {aiMessage || "Before filing a formal dispute, our AI can check your order status and offer quick solutions."}
          </Text>
          {aiMessage ? (
            <TouchableOpacity style={styles.aiSecondaryBtn} onPress={() => setAiMessage(null)}>
              <Text style={styles.aiSecondaryBtnText}>Still need to file a dispute? Continue below</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.aiBtn} onPress={askAI} disabled={loadingAI}>
              {loadingAI ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.aiBtnText}>Ask AI Concierge</Text>}
            </TouchableOpacity>
          )}
        </Animated.View>
        
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.sectionTitle}>What's wrong with this order?</Text>
          <View style={styles.reasonGrid}>
            {REASONS.map(r => {
              const sel = reason === r.id
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.reasonCard, sel && styles.reasonCardActive]}
                  onPress={() => setReason(r.id)}
                >
                  <View style={[styles.reasonIcon, sel && { backgroundColor: colors.primary + '20' }]}>
                    <Feather name={r.icon as any} size={20} color={sel ? colors.primary : '#ADB5BD'} />
                  </View>
                  <Text style={[styles.reasonLabel, sel && { color: colors.primary }]}>{r.label}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={styles.sectionTitle}>Describe the issue</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Provide as much detail as possible to help us resolve this faster..."
            placeholderTextColor="#ADB5BD"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)}>
          <Text style={styles.sectionTitle}>Upload Evidence</Text>
          <Text style={styles.sectionSub}>Photos of the package, item condition, or chat screenshots.</Text>
          
          <View style={styles.evidenceRow}>
            {evidence.map(uri => (
              <View key={uri} style={styles.evidenceBox}>
                <Image source={{ uri }} style={styles.evidenceImg} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeImage(uri)}>
                  <Feather name="x" size={12} color="#FFF" />
                </TouchableOpacity>
              </View>
            ))}
            {evidence.length < 5 && (
              <TouchableOpacity style={styles.addBtn} onPress={pickImages}>
                <Feather name="plus" size={24} color={colors.primary} />
                <Text style={styles.addBtnText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        <View style={styles.noticeBox}>
          <Feather name="info" size={18} color="#6C757D" />
          <Text style={styles.noticeText}>
            Filing a dispute will pause the payment release. ADDE Trust team will act as a mediator.
          </Text>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (submitting || !reason) && { opacity: 0.6 }]} 
          onPress={submitDispute}
          disabled={submitting || !reason}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient 
              colors={['#E03131', '#C92A2A']} 
              style={styles.submitGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            >
              <Feather name="alert-triangle" size={20} color="#FFF" />
              <Text style={styles.submitText}>Submit Dispute</Text>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  content: { padding: 24, paddingBottom: 120 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 12 },
  sectionSub: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D', marginBottom: 16 },

  reasonGrid: { gap: 10, marginBottom: 32 },
  reasonCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.xl, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  reasonCardActive: { borderColor: colors.primary, backgroundColor: colors.primary + '05' },
  reasonIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center' },
  reasonLabel: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#495057' },

  textArea: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, padding: 16, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, minHeight: 140, marginBottom: 32 },

  evidenceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 32 },
  evidenceBox: { width: 80, height: 80, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  evidenceImg: { width: '100%', height: '100%' },
  removeBtn: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  addBtn: { width: 80, height: 80, borderRadius: 12, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 4 },
  addBtnText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary },

  noticeBox: { flexDirection: 'row', gap: 12, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl },
  noticeText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D', lineHeight: 18 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { height: 58, borderRadius: radius.full, overflow: 'hidden' },
  submitGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
  aiCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    padding: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: colors.primary + '20',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  aiAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiTitle: {
    fontFamily: 'Manrope-Bold',
    fontSize: 14,
    color: colors.onSurface,
  },
  aiText: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    color: colors.onSurfaceVariant,
    lineHeight: 18,
    marginBottom: 12,
  },
  aiBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  aiBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 13,
    color: '#FFF',
  },
  aiSecondaryBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
  },
  aiSecondaryBtnText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: colors.primary,
  },
})
