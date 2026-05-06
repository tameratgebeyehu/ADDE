import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { useState, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'

const { width } = Dimensions.get('window')
const SCORE_RADIUS = 56

const VERIFICATION_LEVELS = [
  {
    id: 1,
    icon: 'phone',
    title: 'Phone Verified',
    desc: 'Confirmed via OTP during sign up',
    points: 20,
    alwaysDone: true,
  },
  {
    id: 2,
    icon: 'user-check',
    title: 'Identity Verified',
    desc: 'Upload National ID or Passport',
    points: 40,
    route: '/trust/verify-id',
  },
  {
    id: 3,
    icon: 'home',
    title: 'Address Verified',
    desc: 'Physical location confirmed by ADDE',
    points: 40,
    route: null, // Admin-initiated
  },
]

const PERKS = [
  { icon: 'award', text: 'Exclusive "Verified" badge on your profile', color: '#339AF0' },
  { icon: 'trending-up', text: 'Priority placement in search results', color: '#40C057' },
  { icon: 'dollar-sign', text: 'Reduced 2% commission fee for sellers', color: '#FCC419' },
  { icon: 'shield', text: 'Access to ADDE Escrow — higher trust limits', color: colors.primary },
]

export default function TrustCenterScreen() {
  const profile = useAuthStore(state => state.profile)
  const [loading, setLoading] = useState(true)
  const [verifications, setVerifications] = useState<any[]>([])

  const fetchVerifications = async () => {
    if (!profile) return
    const { data } = await supabase.from('verification_requests').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1)
    if (data) setVerifications(data)
    setLoading(false)
  }

  useFocusEffect(useCallback(() => { fetchVerifications() }, [profile]))

  const getLevelStatus = (levelId: number) => {
    if (levelId === 1) return 'verified' // Phone always done
    if (levelId === 2) {
      if (profile?.is_verified) return 'verified'
      return (profile as any)?.verification_status || 'not_started'
    }
    return 'not_started'
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'verified': return { color: '#40C057', bg: '#EBFBEE', icon: 'check-circle' as const, label: 'Verified' }
      case 'pending': return { color: '#F59F00', bg: '#FFF9DB', icon: 'clock' as const, label: 'Under Review' }
      case 'rejected': return { color: colors.error, bg: '#FFF5F5', icon: 'x-circle' as const, label: 'Rejected' }
      default: return { color: '#ADB5BD', bg: '#F8F9FA', icon: 'circle' as const, label: 'Not Started' }
    }
  }

  const trustScore = profile?.trust_score || 0
  const scorePercent = Math.min(trustScore / 100, 1)

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trust Center</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Score Hero Card */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.scoreCard}>
            <View style={styles.scoreLeft}>
              <Text style={styles.scoreSuperLabel}>YOUR TRUST SCORE</Text>
              <Text style={styles.scoreValue}>{trustScore}</Text>
              <Text style={styles.scoreOutOf}>/100</Text>
              <View style={styles.scoreBarBg}>
                <View style={[styles.scoreBarFill, { width: `${scorePercent * 100}%` }]} />
              </View>
              <Text style={styles.scoreTier}>
                {trustScore >= 80 ? 'Trusted Member' : trustScore >= 50 ? 'Growing Member' : 'New Member'}
              </Text>
            </View>
            <View style={styles.scoreRight}>
              <Feather name="shield" size={64} color="rgba(255,255,255,0.15)" />
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Verification Levels */}
        <Text style={styles.sectionTitle}>Verification Progress</Text>

        {VERIFICATION_LEVELS.map((level, idx) => {
          const status = getLevelStatus(level.id)
          const cfg = getStatusConfig(status)
          const isActionable = status === 'not_started' || status === 'rejected'

          return (
            <Animated.View entering={FadeInDown.delay(200 + idx * 80)} key={level.id}>
              <TouchableOpacity
                style={styles.levelCard}
                onPress={() => isActionable && level.route ? router.push(level.route as any) : null}
                disabled={!isActionable || !level.route}
                activeOpacity={isActionable ? 0.7 : 1}
              >
                <View style={[styles.levelIconBox, { backgroundColor: cfg.bg }]}>
                  <Feather name={level.icon as any} size={22} color={cfg.color} />
                </View>

                <View style={styles.levelInfo}>
                  <View style={styles.levelTitleRow}>
                    <Text style={styles.levelTitle}>{level.title}</Text>
                    <Text style={styles.levelPoints}>+{level.points} pts</Text>
                  </View>
                  <Text style={styles.levelDesc}>{level.desc}</Text>
                </View>

                <View style={[styles.statusChip, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={13} color={cfg.color} />
                  <Text style={[styles.statusChipText, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          )
        })}

        {/* Perks Section */}
        <Animated.View entering={FadeInUp.delay(500)} style={styles.perksCard}>
          <Text style={styles.perksTitle}>Why Get Verified?</Text>
          {PERKS.map((perk, idx) => (
            <View key={idx} style={styles.perkRow}>
              <View style={[styles.perkIconBox, { backgroundColor: perk.color + '15' }]}>
                <Feather name={perk.icon as any} size={16} color={perk.color} />
              </View>
              <Text style={styles.perkText}>{perk.text}</Text>
            </View>
          ))}
        </Animated.View>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: colors.glassBorder,
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },

  scrollContent: { padding: 24, paddingBottom: 60 },

  scoreCard: {
    borderRadius: radius['2xl'], padding: 28, marginBottom: 32,
    flexDirection: 'row', alignItems: 'center',
    elevation: 8, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16,
  },
  scoreLeft: { flex: 1 },
  scoreSuperLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.6)', letterSpacing: 1.5, marginBottom: 8 },
  scoreValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 64, color: '#FFF', lineHeight: 72 },
  scoreOutOf: { fontFamily: 'Inter-Medium', fontSize: 16, color: 'rgba(255,255,255,0.5)', marginTop: -8, marginBottom: 16 },
  scoreBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, marginBottom: 12 },
  scoreBarFill: { height: 6, backgroundColor: '#FFF', borderRadius: 3 },
  scoreTier: { fontFamily: 'Inter-Bold', fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  scoreRight: { opacity: 0.4 },

  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 16 },

  levelCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#FFF', padding: 18, borderRadius: radius.xl,
    marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder,
  },
  levelIconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  levelInfo: { flex: 1 },
  levelTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  levelTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  levelPoints: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.primary },
  levelDesc: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusChipText: { fontFamily: 'Inter-Bold', fontSize: 10 },

  perksCard: {
    backgroundColor: '#F8F9FA', borderRadius: radius['2xl'], padding: 24,
    marginTop: 8, borderWidth: 1, borderColor: colors.glassBorder,
  },
  perksTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 20 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  perkIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  perkText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: '#495057', lineHeight: 18 },
})
