import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Platform, Dimensions
} from 'react-native'
import { router } from 'expo-router'
import { useState } from 'react'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { i18n } from '@/lib/i18n'

const { width } = Dimensions.get('window')

const PLANS = [
  {
    id: 'free',
    name: 'Explorer',
    price: 0,
    color: '#ADB5BD',
    accentBg: '#F8F9FA',
    icon: 'user' as const,
    tag: null,
    features: [
      { text: 'Up to 10 active listings', ok: true },
      { text: 'Standard trust badge', ok: true },
      { text: 'Community support', ok: true },
      { text: '0% Transaction fee reduction', ok: true },
      { text: 'Analytics dashboard', ok: false },
      { text: 'Priority placement', ok: false },
      { text: 'Verified checkmark', ok: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro Merchant',
    price: 199,
    color: '#339AF0',
    accentBg: '#E7F5FF',
    icon: 'trending-up' as const,
    tag: 'MOST POPULAR',
    features: [
      { text: 'Up to 100 active listings', ok: true },
      { text: '20% Lower transaction fees', ok: true },
      { text: 'Pro Seller badge', ok: true },
      { text: 'Full analytics dashboard', ok: true },
      { text: 'Priority customer support', ok: true },
      { text: 'Priority search placement', ok: false },
      { text: 'Verified checkmark', ok: false },
    ],
  },
  {
    id: 'elite',
    name: 'Elite Business',
    price: 499,
    color: colors.primary,
    accentBg: colors.primary + '10',
    icon: 'award' as const,
    tag: 'BEST VALUE',
    features: [
      { text: 'Unlimited active listings', ok: true },
      { text: '50% Lower transaction fees', ok: true },
      { text: 'Elite Business badge', ok: true },
      { text: 'Featured shop placement', ok: true },
      { text: 'Dedicated account manager', ok: true },
      { text: 'Advanced analytics & exports', ok: true },
      { text: 'Verified checkmark', ok: true },
    ],
  },
]

export default function StoreSubscriptionScreen() {
  const [submitting, setSubmitting] = useState(false)
  const { profile, refreshProfile } = useAuthStore()
  const [selectedPlan, setSelectedPlan] = useState(profile?.subscription_tier || 'pro')
  const plan = PLANS.find(p => p.id === selectedPlan)!

  const handleSubscribe = async () => {
    if (selectedPlan === 'free') {
      Alert.alert('Explorer Plan', 'You are already on the Free tier. Select Pro or Elite to upgrade.')
      return
    }

    if (!profile) {
      Alert.alert('Authentication Required', 'Please sign in to upgrade your store.')
      return
    }

    setSubmitting(true)
    try {
      const { data, error } = await supabase.rpc('upgrade_subscription', {
        p_user_id: profile.id,
        p_tier_id: selectedPlan,
        p_amount: plan.price
      })

      if (error) throw error

      if (data?.success) {
        await refreshProfile()
        Alert.alert(
          'Upgrade Successful!',
          `Your store has been upgraded to ${plan.name}. Your new features are now active.`,
          [{ text: 'Let\'s Go!', onPress: () => router.back() }]
        )
      } else {
        Alert.alert('Upgrade Failed', data?.message || 'Something went wrong during payment.')
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to process subscription.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Gradient Header */}
      <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerLabel}>{i18n.t('profile.payments')}</Text>
            <Text style={styles.headerTitle}>{i18n.t('profile.wallet')}</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>
        <Text style={styles.headerSub}>
          Unlock tools to scale your Ethiopian marketplace business
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Plan Cards */}
        {PLANS.map((p, idx) => {
          const isActive = selectedPlan === p.id
          return (
            <Animated.View
              entering={FadeInDown.delay(80 + idx * 100)}
              key={p.id}
            >
              <TouchableOpacity
                style={[
                  styles.planCard,
                  isActive && { borderColor: p.color, borderWidth: 2, elevation: 6, shadowColor: p.color, shadowOpacity: 0.2, shadowRadius: 12 }
                ]}
                onPress={() => setSelectedPlan(p.id)}
                activeOpacity={0.85}
              >
                {/* Tag banner */}
                {p.tag && (
                  <View style={[styles.tagBanner, { backgroundColor: p.color }]}>
                    <Text style={styles.tagText}>{p.tag}</Text>
                  </View>
                )}

                {/* Plan Header */}
                <View style={styles.planHeader}>
                  <View style={[styles.planIconBox, { backgroundColor: p.accentBg }]}>
                    <Feather name={p.icon} size={22} color={p.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{p.name}</Text>
                    <View style={styles.priceRow}>
                      {p.price === 0 ? (
                        <Text style={[styles.priceFree, { color: p.color }]}>FREE</Text>
                      ) : (
                        <>
                          <Text style={[styles.priceAmount, { color: p.color }]}>ETB {p.price}</Text>
                          <Text style={styles.pricePeriod}>/ {i18n.t('common.month') || 'month'}</Text>
                        </>
                      )}
                    </View>
                  </View>
                  <View style={[
                    styles.selectRing,
                    isActive && { borderColor: p.color, backgroundColor: p.color }
                  ]}>
                    {isActive && <Feather name="check" size={14} color="#FFF" />}
                  </View>
                </View>

                {/* Features */}
                <View style={styles.featuresList}>
                  {p.features.map((f, fi) => (
                    <View key={fi} style={styles.featureRow}>
                      <Feather
                        name={f.ok ? 'check-circle' : 'x-circle'}
                        size={15}
                        color={f.ok ? p.color : '#DEE2E6'}
                      />
                      <Text style={[styles.featureText, !f.ok && styles.featureTextMuted]}>
                        {f.text}
                      </Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            </Animated.View>
          )
        })}

        {/* Comparison Note */}
        <View style={styles.compareNote}>
          <Feather name="info" size={14} color={colors.primary} />
          <Text style={styles.compareText}>
            All plans include ADDE Escrow protection and 24/7 marketplace infrastructure.
            Elite sellers receive a dedicated account manager.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Footer CTA */}
      <View style={styles.footer}>
        <View style={styles.footerSummary}>
          <Text style={styles.footerLabel}>Selected Plan</Text>
          <Text style={styles.footerPlan}>{plan.name} — {plan.price === 0 ? 'Free' : `ETB ${plan.price}/mo`}</Text>
        </View>
        <TouchableOpacity
          style={[styles.upgradeBtn, submitting && { opacity: 0.6 }, selectedPlan === 'free' && styles.upgradeBtnGrey]}
          onPress={handleSubscribe}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient
              colors={selectedPlan === 'free' ? ['#ADB5BD', '#868E96'] : [plan.color, plan.color + 'CC']}
              style={styles.upgradeBtnGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            >
              <Feather name={selectedPlan === profile?.subscription_tier ? "check-circle" : "arrow-up-circle"} size={20} color="#FFF" />
              <Text style={styles.upgradeBtnText}>
                {selectedPlan === profile?.subscription_tier 
                  ? i18n.t('store.currentPlan') 
                  : i18n.t('store.upgradeBtn', { plan: i18n.t(`store.${plan.id}`) })}
              </Text>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 28 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  headerLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5 },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: '#FFF', marginTop: 2 },
  headerSub: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 20 },

  scrollContent: { padding: 16, paddingBottom: 140 },

  planCard: {
    backgroundColor: '#FFF', borderRadius: radius['2xl'],
    borderWidth: 1, borderColor: colors.glassBorder,
    marginBottom: 16, overflow: 'hidden',
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 4,
  },
  tagBanner: { paddingVertical: 6, alignItems: 'center' },
  tagText: { fontFamily: 'Inter-Black', fontSize: 10, color: '#FFF', letterSpacing: 1 },

  planHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, paddingBottom: 14 },
  planIconBox: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  planName: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  priceFree: { fontFamily: 'Manrope-ExtraBold', fontSize: 20 },
  priceAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 22 },
  pricePeriod: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#ADB5BD' },
  selectRing: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#DEE2E6', alignItems: 'center', justifyContent: 'center' },

  featuresList: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurface, flex: 1 },
  featureTextMuted: { color: '#ADB5BD' },

  compareNote: { flexDirection: 'row', gap: 10, backgroundColor: colors.primary + '08', padding: 16, borderRadius: radius.xl },
  compareText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#495057', lineHeight: 18 },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#FFF', padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 44 : 24,
    borderTopWidth: 1, borderTopColor: colors.glassBorder,
    gap: 12,
  },
  footerSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#ADB5BD' },
  footerPlan: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },
  upgradeBtn: { height: 58, borderRadius: radius.full, overflow: 'hidden' },
  upgradeBtnGrey: { opacity: 0.5 },
  upgradeBtnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  upgradeBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
})
