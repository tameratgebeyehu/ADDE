import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert
} from 'react-native'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { colors } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'

type Tier = {
  id: string
  name: string
  price_etb: number
  fee_reduction_pct: number
  listing_limit: number
  analytics_access: boolean
  verified_badge: boolean
}

type MySub = {
  current_tier: string
  tier_name: string
  is_pro: boolean
  fee_reduction_pct: number
  listing_limit: number
  analytics_access: boolean
  verified_badge: boolean
  price_etb: number
  expires_at: string | null
}

const TIER_FEATURES: Record<string, string[]> = {
  free:  ['10 Active Listings', 'Basic Analytics', 'Standard Support'],
  pro:   ['100 Listings', '20% Fee Discount', 'Verified Pro Badge', 'Priority Dispatch', 'Market Analytics'],
  elite: ['Unlimited Listings', '50% Fee Discount', 'All Pro Features', 'API Access', 'Dedicated Manager'],
}

const TIER_COLORS: Record<string, { primary: string; secondary: string }> = {
  free:  { primary: colors.onSurfaceVariant, secondary: '#374151' },
  pro:   { primary: '#6366F1',               secondary: '#4338CA' },
  elite: { primary: '#F59E0B',               secondary: '#D97706' },
}

const TIER_ICONS: Record<string, string> = {
  free:  'package',
  pro:   'zap',
  elite: 'award',
}

export default function SubscriptionScreen() {
  const [tiers, setTiers]       = useState<Tier[]>([])
  const [mySub, setMySub]       = useState<MySub | null>(null)
  const [wallet, setWallet]     = useState<number | null>(null)
  const [storeId, setStoreId]   = useState<string | null>(null)
  const [loading, setLoading]   = useState(true)
  const [upgrading, setUpgrading] = useState<string | null>(null)

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    setLoading(true)
    const [tiersRes, subRes, walletRes, userRes] = await Promise.all([
      supabase.from('subscription_tiers').select('*').order('price_etb'),
      supabase.rpc('get_my_subscription'),
      supabase.from('wallets').select('available_balance').single(),
      supabase.auth.getUser(),
    ])
    if (tiersRes.data)  setTiers(tiersRes.data)
    if (subRes.data)    setMySub(subRes.data as any)
    if (walletRes.data) setWallet(Number(walletRes.data.available_balance))

    if (userRes.data?.user) {
      const { data: store } = await supabase
        .from('stores').select('id').eq('owner_id', userRes.data.user.id).single()
      if (store) setStoreId(store.id)
    }
    setLoading(false)
  }

  const handleUpgrade = async (tier: Tier) => {
    if (mySub?.current_tier === tier.id) return

    if (tier.price_etb > 0 && wallet !== null && wallet < tier.price_etb) {
      Alert.alert(
        'Insufficient Balance',
        `You need ETB ${tier.price_etb} but only have ETB ${wallet?.toFixed(2)}. Please top up your wallet first.`,
        [
          { text: 'Top Up Wallet', onPress: () => router.push('/wallet' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      )
      return
    }

    const tierName = tier.name
    Alert.alert(
      tier.price_etb === 0 ? 'Downgrade to Free?' : `Upgrade to ${tierName}?`,
      tier.price_etb > 0
        ? `ETB ${tier.price_etb} will be deducted from your ADDE wallet for 30-day access.`
        : 'Your Pro features will be removed at the end of this cycle.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setUpgrading(tier.id)
            const { data, error } = await supabase.rpc('process_subscription_payment', {
              p_tier_id: tier.id,
              p_store_id: storeId,
            } as any)
            setUpgrading(null)
            if (error) {
              Alert.alert('Error', error.message)
            } else {
              const result = data as any
              Alert.alert(
                '🎉 Success!',
                result.charged > 0
                  ? `You are now on ${tierName}. ETB ${result.charged} deducted from your wallet.`
                  : 'Switched to Free plan.'
              )
              loadAll()
            }
          },
        },
      ]
    )
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading Plans...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(500)} style={styles.header}>
        <Text style={styles.eyebrow}>SUBSCRIPTION</Text>
        <Text style={styles.title}>Choose Your Plan</Text>
        <Text style={styles.subtitle}>
          Upgrade using your ADDE wallet. Cancel anytime.
        </Text>
      </Animated.View>

      {/* Current Plan Banner */}
      {mySub && (
        <Animated.View entering={FadeInUp.delay(100)} style={styles.currentBanner}>
          <View style={styles.currentBannerLeft}>
            <Feather name="check-circle" size={16} color={colors.primary} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.currentLabel}>CURRENT PLAN</Text>
              <Text style={styles.currentName}>{mySub.tier_name}</Text>
            </View>
          </View>
          {mySub.expires_at && (
            <Text style={styles.currentExpiry}>
              Renews {new Date(mySub.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
          )}
        </Animated.View>
      )}

      {/* Wallet Balance */}
      {wallet !== null && (
        <Animated.View entering={FadeInUp.delay(150)} style={styles.walletRow}>
          <Feather name="credit-card" size={14} color={colors.onSurfaceVariant} />
          <Text style={styles.walletText}>Wallet Balance: </Text>
          <Text style={[styles.walletText, { color: colors.primary, fontFamily: 'Manrope-Bold' }]}>
            ETB {wallet.toLocaleString()}
          </Text>
          <TouchableOpacity onPress={() => router.push('/wallet' as any)} style={styles.topUpBtn}>
            <Text style={styles.topUpText}>Top Up</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Tier Cards */}
      <View style={styles.tiersContainer}>
        {tiers.map((tier, index) => {
          const isCurrent   = mySub?.current_tier === tier.id
          const isUpgrading = upgrading === tier.id
          const tc          = TIER_COLORS[tier.id] || TIER_COLORS.free
          const features    = TIER_FEATURES[tier.id] || []
          const canAfford   = tier.price_etb === 0 || (wallet !== null && wallet >= tier.price_etb)

          return (
            <Animated.View
              key={tier.id}
              entering={FadeInUp.delay(200 + index * 100)}
              style={[styles.tierCard, isCurrent && styles.tierCardCurrent]}
            >
              {isCurrent && (
                <View style={[styles.activePill, { backgroundColor: tc.primary + '20', borderColor: tc.primary + '40' }]}>
                  <Text style={[styles.activePillText, { color: tc.primary }]}>✓ Active Plan</Text>
                </View>
              )}

              {/* Card Header */}
              <LinearGradient
                colors={[tc.primary + '18', 'transparent']}
                style={styles.tierHeader}
              >
                <View style={[styles.tierIconWrap, { backgroundColor: tc.primary + '20' }]}>
                  <Feather name={TIER_ICONS[tier.id] as any} size={20} color={tc.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tierName}>{tier.name}</Text>
                  <View style={styles.priceRow}>
                    <Text style={[styles.tierPrice, { color: tc.primary }]}>
                      {tier.price_etb === 0 ? 'Free' : `ETB ${tier.price_etb.toLocaleString()}`}
                    </Text>
                    {tier.price_etb > 0 && (
                      <Text style={styles.tierPricePeriod}>/month</Text>
                    )}
                  </View>
                </View>
                {tier.fee_reduction_pct > 0 && (
                  <View style={[styles.discountBadge, { backgroundColor: tc.primary + '15' }]}>
                    <Text style={[styles.discountText, { color: tc.primary }]}>
                      -{tier.fee_reduction_pct}% fee
                    </Text>
                  </View>
                )}
              </LinearGradient>

              {/* Features */}
              <View style={styles.featuresList}>
                {features.map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Feather name="check" size={14} color={tc.primary} />
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>

              {/* CTA */}
              <TouchableOpacity
                onPress={() => handleUpgrade(tier)}
                disabled={isCurrent || isUpgrading || (!canAfford && tier.price_etb > 0)}
                style={[
                  styles.ctaBtn,
                  isCurrent
                    ? [styles.ctaCurrent, { borderColor: tc.primary + '40' }]
                    : !canAfford && tier.price_etb > 0
                      ? styles.ctaDisabled
                      : { backgroundColor: tc.primary },
                ]}
                activeOpacity={0.8}
              >
                {isUpgrading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={[
                    styles.ctaText,
                    isCurrent ? { color: tc.primary } : !canAfford ? { color: colors.onSurfaceVariant } : { color: '#fff' }
                  ]}>
                    {isCurrent
                      ? 'Current Plan'
                      : !canAfford && tier.price_etb > 0
                        ? 'Insufficient Balance'
                        : tier.id === 'free'
                          ? 'Downgrade to Free'
                          : `Upgrade to ${tier.name}`}
                  </Text>
                )}
              </TouchableOpacity>
            </Animated.View>
          )
        })}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', gap: 16 },
  loadingText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurfaceVariant, letterSpacing: 1 },

  header: { paddingHorizontal: 24, paddingTop: 48, paddingBottom: 24 },
  eyebrow: { fontFamily: 'Inter-Black', fontSize: 10, letterSpacing: 2, color: colors.primary, marginBottom: 8 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onSurface, lineHeight: 38, marginBottom: 8 },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, lineHeight: 20 },

  currentBanner: {
    marginHorizontal: 24, marginBottom: 12, padding: 16,
    backgroundColor: colors.primary + '10', borderRadius: 16,
    borderWidth: 1, borderColor: colors.primary + '25',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  currentBannerLeft: { flexDirection: 'row', alignItems: 'center' },
  currentLabel: { fontFamily: 'Inter-Black', fontSize: 9, color: colors.primary, letterSpacing: 1.5, textTransform: 'uppercase' },
  currentName: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface, marginTop: 2 },
  currentExpiry: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },

  walletRow: {
    marginHorizontal: 24, marginBottom: 24, flexDirection: 'row',
    alignItems: 'center', gap: 6,
    padding: 12, backgroundColor: colors.surfaceVariant + '40',
    borderRadius: 12, borderWidth: 1, borderColor: colors.glassBorder
  },
  walletText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  topUpBtn: { marginLeft: 'auto', paddingHorizontal: 12, paddingVertical: 4, backgroundColor: colors.primary + '15', borderRadius: 8 },
  topUpText: { fontFamily: 'Inter-Black', fontSize: 11, color: colors.primary, letterSpacing: 0.5 },

  tiersContainer: { paddingHorizontal: 16, gap: 16 },
  tierCard: {
    borderRadius: 24, borderWidth: 1, borderColor: colors.glassBorder,
    backgroundColor: colors.surfaceContainer, overflow: 'hidden'
  },
  tierCardCurrent: { borderColor: colors.primary + '50' },

  activePill: {
    alignSelf: 'flex-start', marginTop: 16, marginLeft: 16,
    paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1,
  },
  activePillText: { fontFamily: 'Inter-Black', fontSize: 9, letterSpacing: 1.5, textTransform: 'uppercase' },

  tierHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 },
  tierIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tierName: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.onSurface },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2, marginTop: 2 },
  tierPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: 22 },
  tierPricePeriod: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },
  discountBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  discountText: { fontFamily: 'Inter-Black', fontSize: 11, letterSpacing: 0.5 },

  featuresList: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },

  ctaBtn: { marginHorizontal: 20, marginBottom: 20, paddingVertical: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  ctaCurrent: { backgroundColor: 'transparent', borderWidth: 1.5 },
  ctaDisabled: { backgroundColor: colors.surfaceVariant },
  ctaText: { fontFamily: 'Manrope-ExtraBold', fontSize: 14, letterSpacing: 0.5 },
})
