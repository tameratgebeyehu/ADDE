import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function ProfileScreen() {
  const { profile, signOut } = useAuthStore()

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of ADDE?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ])
  }

  const isSeller = profile?.role === 'seller'
  const trustScore = profile?.trust_score || 0

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Profile Header Card */}
        <Animated.View entering={FadeInDown.delay(50)} style={styles.profileCard}>
          <View style={styles.profileCardInner}>
            <View style={styles.avatarArea}>
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatar} transition={200} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{profile?.display_name?.[0]?.toUpperCase() || 'A'}</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.editAvatarBtn}
                onPress={() => router.push('/(onboarding)/profile-setup')}
              >
                <Feather name="camera" size={13} color="#FFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.profileInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1}>{profile?.display_name || 'ADDE User'}</Text>
                {isSeller && (
                  <View style={styles.sellerBadge}>
                    <Feather name="check-circle" size={11} color="#FFF" />
                    <Text style={styles.sellerBadgeText}>SELLER</Text>
                  </View>
                )}
              </View>
              <Text style={styles.phone}>{profile?.phone || '+251 xxx xxx xxxx'}</Text>
            </View>
          </View>

          {/* Stats Bar */}
          <View style={styles.statsBar}>
            <TouchableOpacity style={styles.statItem} onPress={() => router.push('/trust')}>
              <Text style={styles.statValue}>{trustScore}</Text>
              <Text style={styles.statLabel}>Trust Score</Text>
            </TouchableOpacity>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {trustScore >= 80 ? 'Gold' : trustScore >= 50 ? 'Silver' : 'Bronze'}
              </Text>
              <Text style={styles.statLabel}>Tier</Text>
            </View>
          </View>
        </Animated.View>

        {/* Seller Hub Card */}
        {isSeller && (
          <Animated.View entering={FadeInDown.delay(150)} style={styles.sellerCard}>
            <LinearGradient colors={[colors.primary, '#1A4A35']} style={styles.sellerGradient}>
              <View style={styles.sellerHeader}>
                <View>
                  <Text style={styles.sellerCardLabel}>SELLER HUB</Text>
                  <Text style={styles.sellerCardTitle}>Your Vault</Text>
                </View>
                <TouchableOpacity
                  style={styles.sellerCtaBtn}
                  onPress={() => router.push('/(tabs)/vault')}
                >
                  <Text style={styles.sellerCtaText}>Open Vault</Text>
                  <Feather name="arrow-right" size={14} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <View style={styles.sellerStats}>
                <View style={styles.sStatItem}>
                  <Text style={styles.sStatVal}>ETB 0</Text>
                  <Text style={styles.sStatLab}>Balance</Text>
                </View>
                <View style={styles.sStatItem}>
                  <Text style={styles.sStatVal}>0</Text>
                  <Text style={styles.sStatLab}>Active Orders</Text>
                </View>
                <View style={styles.sStatItem}>
                  <Text style={styles.sStatVal}>0</Text>
                  <Text style={styles.sStatLab}>Products</Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Become Seller CTA */}
        {!isSeller && (
          <Animated.View entering={FadeInDown.delay(150)}>
            <TouchableOpacity style={styles.becomeSellerBanner} onPress={() => router.push('/become-seller')}>
              <View style={styles.bsLeft}>
                <View style={styles.bsIconBox}>
                  <Feather name="trending-up" size={22} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.bsTitle}>Start Selling on ADDE</Text>
                  <Text style={styles.bsSub}>Apply to become a verified seller →</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={22} color={colors.primary} />
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Menu Sections */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.section}>
          <Text style={styles.sectionLabel}>ACCOUNT & SECURITY</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="user" iconColor="#339AF0" title="Personal Details" sub="Name, photo, bio" onPress={() => router.push('/(onboarding)/profile-setup')} />
            <MenuRow icon="shield" iconColor="#40C057" title="Trust Center" sub="Verification & Trust Score" onPress={() => router.push('/trust')} />
            <MenuRow icon="map-pin" iconColor="#F59F00" title="Saved Addresses" sub="Manage delivery locations" onPress={() => {}} />
            <MenuRow icon="credit-card" iconColor="#7950F2" title="Wallet & Payments" sub="Top-up, withdraw, history" onPress={() => router.push('/wallet/topup')} last />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
          <Text style={styles.sectionLabel}>MY ACTIVITY</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="package" iconColor={colors.primary} title="My Orders" sub="Track and manage purchases" onPress={() => router.push('/(tabs)/orders')} />
            <MenuRow icon="heart" iconColor="#F03E3E" title="Wishlist" sub="Saved items for later" onPress={() => {}} />
            <MenuRow icon="share-2" iconColor="#1C7ED6" title="Refer & Earn" sub="Invite friends, earn ETB 50" onPress={() => router.push('/referrals')} last />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400)} style={styles.section}>
          <Text style={styles.sectionLabel}>SETTINGS</Text>
          <View style={styles.menuGroup}>
            <MenuRow icon="globe" iconColor="#0CA678" title="Language" sub="English / አማርኛ / Oromiffa" onPress={() => router.push('/(auth)/language-select')} />
            <MenuRow icon="bell" iconColor="#F59F00" title="Notifications" sub="Alerts and push settings" onPress={() => router.push('/(tabs)/notifications')} />
            <MenuRow icon="help-circle" iconColor="#7950F2" title="Help & Support" sub="FAQ, disputes, contact ADDE" onPress={() => {}} last />
          </View>
        </Animated.View>

        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Feather name="log-out" size={18} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>ADDE Marketplace • v1.0.4 — Built in Ethiopia 🇪🇹</Text>
      </ScrollView>
    </View>
  )
}

function MenuRow({
  icon, iconColor, title, sub, onPress, last = false
}: {
  icon: any; iconColor: string; title: string; sub: string; onPress: () => void; last?: boolean
}) {
  return (
    <TouchableOpacity
      style={[styles.menuRow, !last && styles.menuRowBorder]}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={[styles.menuIconBox, { backgroundColor: iconColor + '15' }]}>
        <Feather name={icon} size={19} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSub}>{sub}</Text>
      </View>
      <Feather name="chevron-right" size={18} color="#ADB5BD" />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  content: { paddingBottom: 100 },

  profileCard: {
    backgroundColor: '#FFF', marginTop: 0, marginHorizontal: 0,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    paddingTop: 64, paddingHorizontal: 24, paddingBottom: 0,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8,
  },
  profileCardInner: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  avatarArea: { position: 'relative' },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.primary },
  editAvatarBtn: { position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF' },
  profileInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  name: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, flex: 1 },
  sellerBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.primary, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 4 },
  sellerBadgeText: { fontFamily: 'Inter-Black', fontSize: 8, color: '#FFF', letterSpacing: 0.5 },
  phone: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#6C757D' },

  statsBar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F3F5', paddingVertical: 20 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  statLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#6C757D', marginTop: 3 },
  statSep: { width: 1, height: 30, backgroundColor: '#F1F3F5' },

  sellerCard: { margin: 16, borderRadius: radius.2xl, overflow: 'hidden', elevation: 6, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 },
  sellerGradient: { padding: 24 },
  sellerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  sellerCardLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.5 },
  sellerCardTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF', marginTop: 2 },
  sellerCtaBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full },
  sellerCtaText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },
  sellerStats: { flexDirection: 'row' },
  sStatItem: { flex: 1 },
  sStatVal: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },
  sStatLab: { fontFamily: 'Inter-Medium', fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 3 },

  becomeSellerBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.primary + '08', margin: 16, padding: 20,
    borderRadius: radius.xl, borderWidth: 1, borderColor: colors.primary + '20',
  },
  bsLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bsIconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  bsTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  bsSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.primary, marginTop: 2 },

  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#ADB5BD', letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
  menuGroup: { backgroundColor: '#FFF', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  menuIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  menuTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  menuSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 2 },

  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, margin: 16, marginTop: 32, height: 56, borderRadius: radius.full, backgroundColor: '#FFF5F5', borderWidth: 1, borderColor: colors.error + '20' },
  signOutText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.error },
  version: { textAlign: 'center', fontFamily: 'Inter-Regular', fontSize: 12, color: '#ADB5BD', marginBottom: 20 },
})
