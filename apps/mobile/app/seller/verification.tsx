import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'

export default function SellerVerificationDashboard() {
  const { profile } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [verification, setVerification] = useState<any>(null)
  const [store, setStore] = useState<any>(null)

  useEffect(() => {
    fetchVerificationStatus()
  }, [])

  const fetchVerificationStatus = async () => {
    if (!profile) return

    // 1. Get ID Verification
    const { data: vReq } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    // 2. Get Store Status
    const { data: storeData } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', profile.id)
      .single()

    setVerification(vReq)
    setStore(storeData)
    setLoading(false)
  }

  const getStatusConfig = () => {
    if (!verification) return { label: 'Not Started', color: '#ADB5BD', icon: 'shield-off' }
    switch (verification.status) {
      case 'approved': return { label: 'Verified Merchant', color: '#40C057', icon: 'shield' }
      case 'pending': return { label: 'Under Review', color: '#FAB005', icon: 'clock' }
      case 'rejected': return { label: 'Action Required', color: '#FA5252', icon: 'alert-circle' }
      default: return { label: 'Unknown', color: '#ADB5BD', icon: 'help-circle' }
    }
  }

  const status = getStatusConfig()

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Merchant Verification</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown} style={styles.statusCard}>
          <View style={[styles.statusIconBg, { backgroundColor: status.color + '20' }]}>
            <Feather name={status.icon as any} size={32} color={status.color} />
          </View>
          <Text style={styles.statusLabel}>{status.label}</Text>
          <Text style={styles.statusDesc}>
            {verification?.status === 'approved' 
              ? 'Your account is fully verified. You have maximum selling limits and the Verified Badge.'
              : verification?.status === 'pending'
              ? 'Our team is currently reviewing your documents. This usually takes 24-48 hours.'
              : 'Complete the steps below to verify your merchant identity and start receiving payouts.'}
          </Text>
        </Animated.View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Verification Checklist</Text>
          
          {/* Step 1: Identity */}
          <TouchableOpacity 
            style={styles.stepItem} 
            onPress={() => router.push('/trust/verify-id')}
            disabled={verification?.status === 'approved' || verification?.status === 'pending'}
          >
            <View style={[styles.stepCheck, { backgroundColor: verification?.status === 'approved' ? '#40C057' : '#F1F3F5' }]}>
              {verification?.status === 'approved' ? (
                <Feather name="check" size={14} color="#FFF" />
              ) : (
                <Text style={styles.stepNumber}>1</Text>
              )}
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Identity Verification</Text>
              <Text style={styles.stepText}>Submit your National ID or Passport for AI verification.</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#ADB5BD" />
          </TouchableOpacity>

          {/* Step 2: Store Profile */}
          <TouchableOpacity 
            style={styles.stepItem}
            onPress={() => router.push('/seller/setup')}
          >
            <View style={[styles.stepCheck, { backgroundColor: store ? '#40C057' : '#F1F3F5' }]}>
              {store ? (
                <Feather name="check" size={14} color="#FFF" />
              ) : (
                <Text style={styles.stepNumber}>2</Text>
              )}
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Store Setup</Text>
              <Text style={styles.stepText}>Complete your store profile, logo, and description.</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#ADB5BD" />
          </TouchableOpacity>

          {/* Step 3: Bank Details */}
          <TouchableOpacity style={styles.stepItem} onPress={() => router.push('/wallet/payout-methods')}>
            <View style={styles.stepCheck}>
              <Text style={styles.stepNumber}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Payout Method</Text>
              <Text style={styles.stepText}>Link your bank account or mobile wallet for earnings.</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#ADB5BD" />
          </TouchableOpacity>
        </View>

        <View style={styles.perksSection}>
          <Text style={styles.perksTitle}>Verified Merchant Perks</Text>
          <View style={styles.perkCard}>
            <View style={styles.perkRow}>
              <Feather name="check-circle" size={16} color={colors.primary} />
              <Text style={styles.perkText}>Verified Merchant Badge on all listings</Text>
            </View>
            <View style={styles.perkRow}>
              <Feather name="check-circle" size={16} color={colors.primary} />
              <Text style={styles.perkText}>Higher search placement visibility</Text>
            </View>
            <View style={styles.perkRow}>
              <Feather name="check-circle" size={16} color={colors.primary} />
              <Text style={styles.perkText}>Increased daily withdrawal limits</Text>
            </View>
            <View style={styles.perkRow}>
              <Feather name="check-circle" size={16} color={colors.primary} />
              <Text style={styles.perkText}>Priority support and dispute resolution</Text>
            </View>
          </View>
        </View>

        {verification?.status === 'rejected' && (
          <View style={styles.rejectionBox}>
            <View style={styles.rejectionHeader}>
              <Feather name="info" size={18} color="#FA5252" />
              <Text style={styles.rejectionTitle}>Verification Rejected</Text>
            </View>
            <Text style={styles.rejectionText}>{verification.rejection_reason || 'Please re-upload your document as the previous scan was unclear.'}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => router.push('/trust/verify-id')}>
              <Text style={styles.retryText}>Retry Verification</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F9FA', borderRadius: 22 },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.onSurface },
  
  scrollContent: { padding: 24, paddingBottom: 60 },
  statusCard: { alignItems: 'center', padding: 32, backgroundColor: '#F8F9FA', borderRadius: 32, borderWidth: 1, borderColor: '#F1F3F5', marginBottom: 32 },
  statusIconBg: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  statusLabel: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: colors.onSurface, marginBottom: 8 },
  statusDesc: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 22 },
  
  section: { gap: 12 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 8 },
  stepItem: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#F1F3F5' },
  stepCheck: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  stepNumber: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#ADB5BD' },
  stepContent: { flex: 1, marginLeft: 16 },
  stepTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  stepText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  
  perksSection: { marginTop: 40 },
  perksTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  perkCard: { backgroundColor: colors.primary + '08', padding: 20, borderRadius: 24, gap: 12, borderWidth: 1, borderColor: colors.primary + '20' },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perkText: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.onSurfaceVariant },
  
  rejectionBox: { marginTop: 32, padding: 20, backgroundColor: '#FFF5F5', borderRadius: 24, borderWidth: 1, borderColor: '#FFE3E3' },
  rejectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  rejectionTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: '#FA5252' },
  rejectionText: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#E03131', lineHeight: 20 },
  retryBtn: { marginTop: 16, backgroundColor: '#FA5252', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  retryText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' }
})
