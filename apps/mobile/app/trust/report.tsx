import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInUp } from 'react-native-reanimated'

export default function ReportDisputeScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<any>(null)

  useEffect(() => {
    if (orderId) fetchOrder()
  }, [orderId])

  const fetchOrder = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, store:stores(name)')
      .eq('id', orderId)
      .single()
    if (data) setOrder(data)
  }

  const submitDispute = async () => {
    if (!reason || !description) {
      Alert.alert('Error', 'Please provide a reason and description.')
      return
    }

    setLoading(true)
    try {
      const { data: dispute, error } = await supabase
        .from('disputes')
        .insert({
          order_id: orderId,
          raised_by: profile?.id,
          reason: `${reason}: ${description}`,
          status: 'pending'
        })
        .select()
        .single()

      if (error) throw error

      // Trigger AI Analysis
      await supabase.rpc('analyze_dispute_with_ai', { p_dispute_id: dispute.id })

      Alert.alert(
        'Report Received',
        'Our AI Moderator is reviewing your case. Most disputes are analyzed within 5 minutes.',
        [{ text: 'View Status', onPress: () => router.push('/dashboard/disputes') }]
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
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Report Issue</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeInUp} style={styles.orderCard}>
          <View style={styles.orderIcon}>
            <Feather name="package" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.orderStore}>{order?.store?.name}</Text>
            <Text style={styles.orderId}>Order #{order?.id.substring(0, 8)}</Text>
          </View>
        </Animated.View>

        <Text style={styles.label}>What happened?</Text>
        <View style={styles.options}>
          {['Item not as described', 'Seller was unprofessional', 'Payment issue', 'Other'].map(opt => (
            <TouchableOpacity 
              key={opt}
              style={[styles.option, reason === opt && styles.optionSelected]}
              onPress={() => setReason(opt)}
            >
              <Text style={[styles.optionText, reason === opt && styles.optionTextSelected]}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Describe the issue</Text>
        <TextInput
          style={styles.input}
          placeholder="Provide as much detail as possible to help our AI moderator review your case..."
          placeholderTextColor="#ADB5BD"
          multiline
          numberOfLines={6}
          value={description}
          onChangeText={setDescription}
        />

        <View style={styles.infoBox}>
          <Feather name="info" size={16} color={colors.onSurfaceVariant} />
          <Text style={styles.infoText}>
            ADDE AI will analyze your chat history, previous trust scores, and transaction patterns to reach a preliminary verdict.
          </Text>
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, (!reason || !description || loading) && styles.submitBtnDisabled]}
          onPress={submitDispute}
          disabled={!reason || !description || loading}
        >
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Submit Report</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F9FA', borderRadius: 22 },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.onSurface },

  content: { padding: 24 },
  orderCard: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#F8F9FA', padding: 16, borderRadius: radius.xl, marginBottom: 32 },
  orderIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  orderStore: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  orderId: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },

  label: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  option: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: '#E9ECEF' },
  optionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: '#495057' },
  optionTextSelected: { color: '#FFF' },

  input: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 16, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, borderWidth: 1, borderColor: '#E9ECEF', height: 120, textAlignVertical: 'top', marginBottom: 24 },

  infoBox: { flexDirection: 'row', gap: 12, backgroundColor: '#F1F3F5', padding: 16, borderRadius: radius.lg, marginBottom: 32 },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#495057', lineHeight: 18 },

  submitBtn: { height: 56, backgroundColor: colors.error, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', shadowColor: colors.error, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' }
})
