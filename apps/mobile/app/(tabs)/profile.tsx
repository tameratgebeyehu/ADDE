import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions, Platform } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useAuthStore } from '@/store/auth.store'
import { useWishlistStore } from '@/store/wishlist.store'
import { useSettingsStore } from '@/store/settings.store'
import { i18n } from '@/lib/i18n'
import { colors, radius, spacing, fontSizes } from '@adde/ui'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, SlideInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const GUEST_PERKS = [
  { icon: 'shield', color: '#00E5FF', title: 'Escrow Protection', desc: 'Your money stays safe until you confirm delivery' },
  { icon: 'package', color: '#FFD600', title: 'Order Tracking', desc: 'Real-time updates on every shipment' },
  { icon: 'message-circle', color: '#FF4081', title: 'Direct Messaging', desc: 'Chat with sellers before you buy' },
  { icon: 'star', color: '#FF9F43', title: 'Wishlist & Alerts', desc: 'Save items and get price drop notifications' },
]

/** Guest profile screen — shown when no user is logged in */
function GuestProfileScreen() {
  return (
    <View style={guestStyles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#0a1a13', '#050a08']}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={guestStyles.scroll}>
        {/* Hero */}
        <Animated.View entering={FadeInDown.duration(600)} style={guestStyles.hero}>
          <LinearGradient
            colors={[colors.secondary, '#1b4332']}
            style={guestStyles.logoGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Feather name="shopping-bag" size={44} color="#FFF" />
          </LinearGradient>
          <Text style={guestStyles.heroTitle}>Join ADDE</Text>
          <Text style={guestStyles.heroSubtitle}>
            Ethiopia's most trusted marketplace.{'\n'}Shop, sell, and earn — all in one place.
          </Text>
        </Animated.View>

        {/* Perks */}
        <Animated.View entering={FadeInUp.delay(200).duration(600)} style={guestStyles.perks}>
          {GUEST_PERKS.map((perk, i) => (
            <View key={i} style={guestStyles.perkRow}>
              <View style={[guestStyles.perkIcon, { backgroundColor: perk.color + '18' }]}>
                <Feather name={perk.icon as any} size={22} color={perk.color} />
              </View>
              <View style={guestStyles.perkText}>
                <Text style={guestStyles.perkTitle}>{perk.title}</Text>
                <Text style={guestStyles.perkDesc}>{perk.desc}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        {/* CTA Buttons */}
        <Animated.View entering={FadeInUp.delay(400).duration(600)} style={guestStyles.actions}>
          <TouchableOpacity
            style={guestStyles.primaryBtn}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={[colors.secondary, '#1b4332']}
              style={guestStyles.primaryBtnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={guestStyles.primaryBtnText}>Sign In</Text>
              <Feather name="arrow-right" size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={guestStyles.secondaryBtn}
            onPress={() => router.push('/(auth)/register')}
            activeOpacity={0.88}
          >
            <Text style={guestStyles.secondaryBtnText}>Create Account — It's free</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Language / Settings accessible to guests */}
        <Animated.View entering={FadeInUp.delay(500).duration(600)} style={guestStyles.guestMenu}>
          <Text style={guestStyles.guestMenuLabel}>SETTINGS</Text>
          <View style={guestStyles.menuGroup}>
            <TouchableOpacity style={guestStyles.menuRow} onPress={() => router.push('/(auth)/language-select')}>
              <View style={[guestStyles.menuIcon, { backgroundColor: '#0CA67815' }]}>
                <Feather name="globe" size={18} color="#0CA678" />
              </View>
              <Text style={guestStyles.menuTitle}>Language</Text>
              <Feather name="chevron-right" size={16} color="#ADB5BD" />
            </TouchableOpacity>
            <TouchableOpacity style={[guestStyles.menuRow, { borderTopWidth: 1, borderTopColor: '#F1F3F5' }]} onPress={() => router.push('/support')}>
              <View style={[guestStyles.menuIcon, { backgroundColor: '#49505715' }]}>
                <Feather name="help-circle" size={18} color="#495057" />
              </View>
              <Text style={guestStyles.menuTitle}>Help Center</Text>
              <Feather name="chevron-right" size={16} color="#ADB5BD" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Text style={guestStyles.version}>v1.0.8 • Built with love in Ethiopia 🇪🇹</Text>
      </ScrollView>
    </View>
  )
}

export default function ProfileScreen() {
  // All hooks must be at the top — before any conditional return
  const { profile, signOut, isAuthenticated } = useAuthStore()
  const { wishlistIds } = useWishlistStore()
  const language = useSettingsStore(state => state.language)
  const [counts, setCounts] = useState({ pending: 0, processing: 0, shipped: 0, completed: 0, disputed: 0 })
  const [courierStatus, setCourierStatus] = useState<string | null>(null)

  const isSeller = profile?.role === 'seller'

  const loadCounts = async () => {
    if (!profile) return
    const [p, s, r, c, d] = await Promise.all([
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('buyer_id', profile.id).eq('status', 'pending'),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('buyer_id', profile.id).eq('status', 'processing'),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('buyer_id', profile.id).eq('status', 'shipped'),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('buyer_id', profile.id).eq('status', 'completed'),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('buyer_id', profile.id).eq('status', 'disputed'),
    ])
    setCounts({
      pending: p.count || 0,
      processing: s.count || 0,
      shipped: r.count || 0,
      completed: c.count || 0,
      disputed: d.count || 0
    })
    const { data: courier } = await supabase.from('courier_profiles').select('status').eq('id', profile.id).single()
    if (courier) setCourierStatus(courier.status)
  }

  useEffect(() => { loadCounts() }, [profile])

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ])
  }

  // Guest screen — after all hooks
  if (!isAuthenticated) return <GuestProfileScreen />

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        stickyHeaderIndices={[0]}
      >
        {/* Profile Header Section */}
        <View style={styles.headerContainer}>
          <View style={styles.headerContent}>
            <View style={styles.userInfo}>
              <View style={styles.avatarWrapper}>
                {profile?.avatar_url ? (
                  <Image source={{ uri: profile.avatar_url }} style={styles.avatar} transition={200} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitial}>{profile?.display_name?.[0]?.toUpperCase() || 'A'}</Text>
                  </View>
                )}
                <TouchableOpacity style={styles.avatarEditBadge} onPress={() => router.push('/(onboarding)/profile-setup')}>
                  <Feather name="plus" size={14} color="#FFF" />
                </TouchableOpacity>
              </View>
              <View style={styles.userMeta}>
                <View style={styles.nameRow}>
                  <Text style={styles.userName}>{profile?.display_name || 'ADDE User'}</Text>
                  {profile?.is_verified && (
                    <View style={styles.verifiedBadge}>
                      <Feather name="check" size={10} color="#FFF" />
                    </View>
                  )}
                  {profile?.subscription_tier && (
                    <View style={[
                      styles.tierBadge, 
                      { backgroundColor: profile.subscription_tier === 'elite' ? colors.primary : profile.subscription_tier === 'pro' ? '#339AF0' : '#ADB5BD' }
                    ]}>
                      <Text style={styles.tierBadgeText}>{profile.subscription_tier.toUpperCase()}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.trustRow}>
                  <Text style={styles.trustLabel}>Trust Level {profile?.trust_score || 0}%</Text>
                  <View style={styles.trustBar}>
                    <View style={[styles.trustFill, { width: `${Math.min(profile?.trust_score || 20, 100)}%` }]} />
                  </View>
                </View>
              </View>
            </View>

            {/* Role Action Button */}
            <TouchableOpacity 
              style={[styles.roleActionBtn, isSeller ? styles.sellerBtn : styles.buyerBtn]}
              onPress={() => router.push(isSeller ? '/seller/dashboard' : '/become-seller')}
            >
              <Feather name={isSeller ? "command" : "trending-up"} size={16} color={isSeller ? colors.primary : "#FFF"} />
              <Text style={[styles.roleActionText, isSeller ? styles.sellerBtnText : styles.buyerBtnText]}>
                {isSeller ? i18n.t('profile.sellerDashboard') : i18n.t('profile.becomeSeller')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 1: ORDERS */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>MY ORDERS</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/orders')} style={styles.viewAllBtn}>
              <Text style={styles.viewAllText}>View All</Text>
              <Feather name="chevron-right" size={14} color="#ADB5BD" />
            </TouchableOpacity>
          </View>
          <Animated.View entering={FadeInUp.delay(100)} style={[styles.orderGrid, { marginHorizontal: 0, marginTop: 0, marginBottom: 8 }]}>
            <OrderAction icon="credit-card" label={i18n.t('orders.toPay')} count={counts.pending} onPress={() => router.push('/orders?status=pending')} />
            <OrderAction icon="package" label={i18n.t('orders.toShip')} count={counts.processing} onPress={() => router.push('/orders?status=processing')} />
            <OrderAction icon="truck" label={i18n.t('orders.shipped')} count={counts.shipped} onPress={() => router.push('/orders?status=shipped')} />
            <OrderAction icon="star" label={i18n.t('orders.toReview')} count={counts.completed} onPress={() => router.push('/orders?status=completed')} />
            <OrderAction icon="alert-circle" label={i18n.t('orders.returns')} count={counts.disputed} onPress={() => router.push('/orders?status=disputed')} />
          </Animated.View>
        </View>

        {/* Section 2: USER ACTIVITY */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>USER ACTIVITY</Text>
          <View style={styles.menuGroup}>
            <MenuRow 
              icon="heart" 
              color="#F03E3E" 
              title={i18n.t('profile.wishlist')} 
              badge={wishlistIds.length > 0 ? wishlistIds.length : undefined} 
              onPress={() => router.push('/wishlist')} 
            />
            <MenuRow icon="shopping-bag" color="#AE3EC9" title={i18n.t('profile.followedStores')} onPress={() => {}} />
            <MenuRow icon="clock" color="#339AF0" title="Recently Viewed" onPress={() => {}} last />
          </View>
        </View>

        {/* Section 3: FINANCIAL */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>FINANCIAL</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="credit-card" color="#1C7ED6" title="Payment Methods" onPress={() => {}} />
            <MenuRow icon="briefcase" color="#7950F2" title="Wallet / Vault" onPress={() => router.push('/(tabs)/vault')} last />
          </View>
        </View>

        {/* Section 4: SUPPORT */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SUPPORT</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="help-circle" color="#495057" title={i18n.t('profile.helpCenter')} onPress={() => router.push('/support')} />
            <MenuRow icon="message-square" color="#495057" title={i18n.t('profile.suggestions')} onPress={() => router.push('/support/suggest')} last />
          </View>
        </View>

        {/* Section 5: SYSTEM */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SYSTEM</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="bell" color="#FD7E14" title={i18n.t('profile.notifications')} onPress={() => router.push('/(tabs)/notifications')} />
            <MenuRow icon="message-circle" color="#0CA678" title="Messages" onPress={() => router.push('/(tabs)/messages')} />
            <MenuRow icon="settings" color="#868E96" title="Settings" onPress={() => router.push('/(onboarding)/profile-setup')} last />
          </View>
        </View>

        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>{i18n.t('profile.signOut')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.8 • Built with love in Ethiopia</Text>
      </ScrollView>
    </View>
  )
}

function OrderAction({ icon, label, count, onPress }: any) {
  return (
    <TouchableOpacity style={styles.orderItem} onPress={onPress}>
      <View style={styles.orderIconBox}>
        <Feather name={icon} size={22} color={colors.onSurface} />
        {count > 0 && (
          <View style={styles.orderBadge}>
            <Text style={styles.orderBadgeText}>{count}</Text>
          </View>
        )}
      </View>
      <Text style={styles.orderLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

function MenuRow({ icon, color, title, onPress, badge, last = false }: any) {
  return (
    <TouchableOpacity 
      style={[styles.menuRow, !last && styles.menuRowBorder]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIconBox, { backgroundColor: color + '10' }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <Text style={styles.menuTitle}>{title}</Text>
      {badge !== undefined && (
        <View style={[styles.menuBadge, { backgroundColor: color }]}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      )}
      <Feather name="chevron-right" size={16} color="#ADB5BD" />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 60 },
  
  headerContainer: { 
    backgroundColor: colors.surface, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.outlineVariant, 
    paddingTop: 60, 
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: { paddingHorizontal: 24 },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatarWrapper: { position: 'relative' },
  avatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: colors.outlineVariant },
  avatarPlaceholder: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceBright, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: 'Manrope-Bold', fontSize: 28, color: colors.onSurface },
  avatarEditBadge: { position: 'absolute', bottom: 0, right: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
  userMeta: { marginLeft: 16, flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  verifiedBadge: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  
  trustRow: { marginTop: 6 },
  trustLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.onSurfaceVariant, textTransform: 'uppercase', marginBottom: 4 },
  trustBar: { height: 4, backgroundColor: colors.surfaceBright, borderRadius: 2, width: '80%' },
  trustFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  
  tierBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 4, backgroundColor: colors.primaryContainer },
  tierBadgeText: { color: colors.onPrimaryContainer, fontSize: 9, fontFamily: 'Inter-Black' },
  
  roleActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 24, paddingHorizontal: 24 },
  buyerBtn: { backgroundColor: colors.primary },
  sellerBtn: { backgroundColor: colors.surfaceBright, borderWidth: 1, borderColor: colors.outlineVariant },
  roleActionText: { fontFamily: 'Inter-Bold', fontSize: 14 },
  buyerBtnText: { color: '#FFF' },
  sellerBtnText: { color: colors.onSurface },

  orderGrid: { 
    flexDirection: 'row', 
    backgroundColor: colors.surface, 
    paddingVertical: 20, 
    borderRadius: 20, 
    borderWidth: 1, 
    borderColor: colors.outlineVariant,
    marginHorizontal: 20,
    marginTop: 8
  },
  orderItem: { flex: 1, alignItems: 'center' },
  orderIconBox: { position: 'relative', marginBottom: 8 },
  orderBadge: { position: 'absolute', top: -5, right: -10, backgroundColor: colors.error, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.surface },
  orderBadgeText: { color: '#FFF', fontSize: 10, fontFamily: 'Inter-Bold' },
  orderLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurface },

  section: { paddingHorizontal: 20, marginTop: 16 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginLeft: 4, marginRight: 4 },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant, letterSpacing: 1.2, marginBottom: 0, marginLeft: 0 },
  viewAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewAllText: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },
  
  menuGroup: { 
    backgroundColor: colors.surface, 
    borderRadius: 20, 
    borderWidth: 1, 
    borderColor: colors.outlineVariant,
    overflow: 'hidden'
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  menuIconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  menuTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  menuBadge: { paddingHorizontal: 8, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  menuBadgeText: { color: '#FFF', fontSize: 11, fontFamily: 'Inter-Bold' },

  signOutBtn: { margin: 24, marginTop: 40, height: 56, borderRadius: 28, backgroundColor: 'rgba(186, 26, 26, 0.1)', borderWidth: 1, borderColor: colors.error + '30', alignItems: 'center', justifyContent: 'center' },
  signOutText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.error },
  version: { textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant, marginBottom: 40 },
})

// ── Guest-only styles ──────────────────────────────────────────
const guestStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 60, alignItems: 'center' },

  hero: { alignItems: 'center', paddingTop: 80, paddingBottom: 32, paddingHorizontal: 32 },
  logoGradient: {
    width: 88, height: 88, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 20, elevation: 10,
  },
  heroTitle: {
    fontFamily: 'Manrope-ExtraBold', fontSize: 32,
    color: colors.onSurface, textAlign: 'center', marginBottom: 10,
  },
  heroSubtitle: {
    fontFamily: 'Inter-Regular', fontSize: 15,
    color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 24,
  },

  perks: { width: '100%', paddingHorizontal: 24, gap: 16, marginBottom: 32 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  perkIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  perkText: { flex: 1 },
  perkTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface, marginBottom: 2 },
  perkDesc: { fontFamily: 'Inter-Regular', fontSize: 13, color: colors.onSurfaceVariant, lineHeight: 18 },

  actions: { width: '100%', paddingHorizontal: 24, gap: 12, marginBottom: 36 },
  primaryBtn: { height: 58, borderRadius: 9999, overflow: 'hidden' },
  primaryBtnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: '#FFF', letterSpacing: 0.3 },
  secondaryBtn: {
    height: 54, borderRadius: 9999,
    borderWidth: 1.5, borderColor: colors.secondary,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.secondary + '08',
  },
  secondaryBtnText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.secondary },

  guestMenu: { width: '100%', paddingHorizontal: 24, marginBottom: 24 },
  guestMenuLabel: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.onSurfaceVariant, letterSpacing: 1, marginBottom: 12 },
  menuGroup: { backgroundColor: colors.surfaceContainer, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  menuTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },

  version: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant, opacity: 0.5, marginTop: 8 },
})
