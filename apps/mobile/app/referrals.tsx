import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Share, Alert, Clipboard, ActivityIndicator, Platform } from 'react-native'
import { router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function ReferralsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [stats, setStats] = useState({ invites: 0, earned: 0 })
  const [loading, setLoading] = useState(true)

  const referralCode = profile?.referral_code || 'ADDE2026'

  useEffect(() => {
    async function fetchReferralStats() {
      if (!profile) return
      
      const { data, error } = await supabase
        .from('referrals')
        .select('reward_amount, status')
        .eq('referrer_id', profile.id)

      if (data) {
        const invites = data.length
        const earned = data
          .filter(r => r.status === 'completed')
          .reduce((sum, r) => sum + (r.reward_amount || 0), 0)
        
        setStats({ invites, earned })
      }
      setLoading(false)
    }

    fetchReferralStats()
  }, [profile])

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join me on ADDE Marketplace! Use my referral code ${referralCode} to get ETB 50 off your first order. Download now: https://adde.et/app`,
      })
    } catch (error: any) {
      Alert.alert('Error', error.message)
    }
  }

  const copyToClipboard = () => {
    Clipboard.setString(referralCode)
    Alert.alert('Copied!', 'Referral code copied to clipboard.')
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invite & Earn</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Animated.View entering={FadeInDown.delay(100)} style={styles.heroSection}>
          <LinearGradient colors={['#F1FBF7', '#E8F3EF']} style={styles.heroGradient}>
            <Animated.View entering={ZoomIn.delay(300)} style={styles.iconCircle}>
              <Feather name="gift" size={40} color={colors.primary} />
            </Animated.View>
            <Text style={styles.heroTitle}>Give 50, Get 50</Text>
            <Text style={styles.heroSubtitle}>
              Invite your friends to ADDE. They get ETB 50 off their first order, and you earn ETB 50 after their first purchase.
            </Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)} style={styles.codeSection}>
          <Text style={styles.sectionLabel}>Your Unique Code</Text>
          <TouchableOpacity style={styles.codeBox} onPress={copyToClipboard}>
            <Text style={styles.codeText}>{referralCode}</Text>
            <Feather name="copy" size={20} color={colors.primary} />
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            {loading ? <ActivityIndicator size="small" color={colors.primary} /> : (
              <>
                <Text style={styles.statVal}>{stats.invites}</Text>
                <Text style={styles.statLab}>Successful Invites</Text>
              </>
            )}
          </View>
          <View style={styles.statCard}>
            {loading ? <ActivityIndicator size="small" color={colors.primary} /> : (
              <>
                <Text style={[styles.statVal, { color: colors.primary }]}>ETB {stats.earned}</Text>
                <Text style={styles.statLab}>Total Earned</Text>
              </>
            )}
          </View>
        </View>

        <Text style={styles.sectionLabel}>How it works</Text>
        <View style={styles.stepsBox}>
          {[
            { id: '1', text: 'Share your code with friends via Social Media or SMS' },
            { id: '2', text: 'Your friends get ETB 50 discount on their first purchase' },
            { id: '3', text: 'You get ETB 50 credit once their order is completed' }
          ].map((step, idx) => (
            <Animated.View entering={FadeInUp.delay(300 + idx * 100)} key={step.id} style={styles.stepItem}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNum}>{step.id}</Text>
              </View>
              <Text style={styles.stepText}>{step.text}</Text>
            </Animated.View>
          ))}
        </View>

        <View style={styles.infoNote}>
          <Feather name="info" size={14} color="#6C757D" />
          <Text style={styles.infoNoteText}>Credits are automatically added to your ADDE Wallet.</Text>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <LinearGradient 
            colors={[colors.primary, '#1D4539']} 
            style={styles.btnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Feather name="share-2" size={20} color="#FFF" />
            <Text style={styles.shareText}>Invite Friends Now</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  
  scrollContent: { padding: 24, paddingBottom: 100 },
  
  heroSection: { borderRadius: radius['2xl'], overflow: 'hidden', marginBottom: 32 },
  heroGradient: { padding: 32, alignItems: 'center' },
  iconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', marginBottom: 20, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
  heroTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface, textAlign: 'center', marginBottom: 12 },
  heroSubtitle: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#495057', textAlign: 'center', lineHeight: 22 },
  
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  codeSection: { marginBottom: 32 },
  codeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8F9FA', paddingHorizontal: 24, paddingVertical: 20, borderRadius: radius.xl, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary },
  codeText: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface, letterSpacing: 4 },
  
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 32 },
  statCard: { flex: 1, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center' },
  statVal: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.onSurface },
  statLab: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 4, textAlign: 'center' },
  
  stepsBox: { gap: 20, marginBottom: 32 },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  stepText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface, lineHeight: 20 },
  
  infoNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 20 },
  infoNoteText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },
  
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  shareBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  shareText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
