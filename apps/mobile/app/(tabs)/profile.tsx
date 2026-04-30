import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions, Platform } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useAuthStore } from '@/store/auth.store'
import { useWishlistStore } from '@/store/wishlist.store'
import { useSettingsStore } from '@/store/settings.store'
import { i18n } from '@/lib/i18n'
import { colors, radius, spacing } from '@adde/ui'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, SlideInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function ProfileScreen() {
  const { profile, signOut } = useAuthStore()
  const { wishlistIds } = useWishlistStore()
  const language = useSettingsStore(state => state.language)

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ])
  }

  const isSeller = profile?.role === 'seller'
  const [counts, setCounts] = useState({ pending: 0, processing: 0, shipped: 0, completed: 0, disputed: 0 })
  const [courierStatus, setCourierStatus] = useState<string | null>(null)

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

        {/* Order Lifecycle Grid - HIGH PRIORITY */}
        <Animated.View entering={FadeInUp.delay(100)} style={styles.orderGrid}>
          <OrderAction icon="credit-card" label={i18n.t('orders.toPay')} count={counts.pending} onPress={() => router.push('/orders?status=pending')} />
          <OrderAction icon="package" label={i18n.t('orders.toShip')} count={counts.processing} onPress={() => router.push('/orders?status=processing')} />
          <OrderAction icon="truck" label={i18n.t('orders.shipped')} count={counts.shipped} onPress={() => router.push('/orders?status=shipped')} />
          <OrderAction icon="star" label={i18n.t('orders.toReview')} count={counts.completed} onPress={() => router.push('/orders?status=completed')} />
          <OrderAction icon="alert-circle" label={i18n.t('orders.returns')} count={counts.disputed} onPress={() => router.push('/orders?status=disputed')} />
        </Animated.View>

        {/* Section A: SHOPPING */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.shopping')}</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="list" color="#1C7ED6" title={i18n.t('profile.orderHistory')} onPress={() => router.push('/(tabs)/orders')} />
            <MenuRow 
              icon="heart" 
              color="#F03E3E" 
              title={i18n.t('profile.wishlist')} 
              badge={wishlistIds.length > 0 ? wishlistIds.length : undefined} 
              onPress={() => router.push('/wishlist')} 
            />
            <MenuRow icon="shopping-bag" color="#AE3EC9" title={i18n.t('profile.followedStores')} onPress={() => {}} last />
          </View>
        </View>

        {/* Section B: PAYMENTS */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.payments')}</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="credit-card" color="#7950F2" title={i18n.t('profile.wallet')} onPress={() => router.push('/wallet')} />
            <MenuRow icon="zap" color="#AE3EC9" title="ADDE Pro Subscription" onPress={() => router.push('/settings/subscription')} last />
          </View>
        </View>

        {/* Section C: LOGISTICS & FLEET */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.logistics')}</Text>
          <View style={styles.menuGroup}>
            {courierStatus === 'approved' ? (
              <>
                <MenuRow 
                  icon="truck" 
                  color={colors.primary} 
                  title={i18n.t('profile.courierDashboard')} 
                  onPress={() => router.push('/courier/dashboard')} 
                />
                <MenuRow 
                  icon="credit-card" 
                  color="#7950F2" 
                  title={i18n.t('profile.courierEarnings')} 
                  onPress={() => router.push('/courier/earnings')} 
                  last 
                />
              </>
            ) : courierStatus === 'pending' ? (
              <MenuRow 
                icon="clock" 
                color="#F59F00" 
                title={i18n.t('profile.appPending')} 
                onPress={() => Alert.alert(i18n.t('profile.appPending'), i18n.t('profile.appPendingDesc'))} 
                last 
              />
            ) : (
              <MenuRow 
                icon="zap" 
                color="#0CA678" 
                title={i18n.t('profile.becomeCourier')} 
                onPress={() => router.push('/courier/onboarding')} 
                last 
              />
            )}
          </View>
        </View>

        {/* Section C: ADDRESS & LOCATION */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.addressLocation')}</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="map-pin" color="#F59F00" title={i18n.t('profile.savedAddresses')} onPress={() => router.push('/checkout/addresses')} />
            <MenuRow icon="navigation" color="#339AF0" title="Location (City, Region)" onPress={() => {}} last />
          </View>
        </View>

        {/* Section D: SETTINGS & TRUST */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.settings')}</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="user" color="#1C7ED6" title={i18n.t('profile.accountInfo')} onPress={() => router.push('/(onboarding)/profile-setup')} />
            <MenuRow 
              icon="shield" 
              color={profile?.is_verified ? "#0CA678" : (profile?.verification_status === 'pending' ? "#F59F00" : "#AE3EC9")} 
              title={profile?.is_verified ? "Identity Verified" : (profile?.verification_status === 'pending' ? "Verification Pending" : "Verify Identity")} 
              badge={(!profile?.is_verified && profile?.verification_status !== 'pending') ? "!" : undefined}
              onPress={() => router.push('/trust/verify-id')} 
            />
            <MenuRow icon="globe" color="#0CA678" title={i18n.t('profile.language')} onPress={() => router.push('/(auth)/language-select')} />
            <MenuRow icon="bell" color="#FD7E14" title={i18n.t('profile.notifications')} onPress={() => router.push('/settings/notifications')} last />
          </View>
        </View>

        {/* Section E: SUPPORT */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{i18n.t('profile.support')}</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="help-circle" color="#495057" title={i18n.t('profile.helpCenter')} onPress={() => router.push('/support')} />
            <MenuRow icon="alert-triangle" color="#F03E3E" title={i18n.t('profile.reportProblem')} onPress={() => router.push('/support/report')} />
            <MenuRow icon="message-square" color="#495057" title={i18n.t('profile.suggestions')} onPress={() => router.push('/support/suggest')} last />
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
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  scrollContent: { paddingBottom: 60 },
  
  headerContainer: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F1F3F5', paddingTop: 60, paddingBottom: 24 },
  headerContent: { paddingHorizontal: 24 },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatarWrapper: { position: 'relative' },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: 'Manrope-Bold', fontSize: 28, color: colors.primary },
  avatarEditBadge: { position: 'absolute', bottom: 0, right: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF' },
  userMeta: { marginLeft: 16, flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  verifiedBadge: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  
  trustRow: { marginTop: 6 },
  trustLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: '#ADB5BD', textTransform: 'uppercase', marginBottom: 4 },
  trustBar: { height: 4, backgroundColor: '#F1F3F5', borderRadius: 2, width: '80%' },
  trustFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  
  tierBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 4 },
  tierBadgeText: { color: '#FFF', fontSize: 9, fontFamily: 'Inter-Black' },
  
  roleActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 24, paddingHorizontal: 24 },
  buyerBtn: { backgroundColor: colors.primary },
  sellerBtn: { backgroundColor: colors.primary + '10', borderWidth: 1, borderColor: colors.primary + '20' },
  roleActionText: { fontFamily: 'Inter-Bold', fontSize: 14 },
  buyerBtnText: { color: '#FFF' },
  sellerBtnText: { color: colors.primary },

  orderGrid: { flexDirection: 'row', backgroundColor: '#FFF', margin: 20, paddingVertical: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F1F3F5' },
  orderItem: { flex: 1, alignItems: 'center' },
  orderIconBox: { position: 'relative', marginBottom: 8 },
  orderBadge: { position: 'absolute', top: -5, right: -10, backgroundColor: colors.error, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFF' },
  orderBadgeText: { color: '#FFF', fontSize: 10, fontFamily: 'Inter-Bold' },
  orderLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#495057' },

  section: { paddingHorizontal: 24, marginTop: 12 },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#ADB5BD', letterSpacing: 1, marginBottom: 12 },
  menuGroup: { backgroundColor: '#FFF', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F3F5' },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F8F9FA' },
  menuIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  menuTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  menuBadge: { paddingHorizontal: 8, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  menuBadgeText: { color: '#FFF', fontSize: 11, fontFamily: 'Inter-Bold' },

  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  searchBox: { flex: 1, height: 48, backgroundColor: '#F8F9FA', borderRadius: 24, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10, borderWidth: 1, borderColor: '#F1F3F5' },
  input: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },

  signOutBtn: { margin: 24, marginTop: 40, height: 56, borderRadius: 28, backgroundColor: '#FFF', borderWidth: 1, borderColor: colors.error + '30', alignItems: 'center', justifyContent: 'center' },
  signOutText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.error },
  version: { textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD', marginBottom: 40 },
})
