import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Dimensions, Platform
} from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { useNotificationStore } from '@/store/notification.store'
import { colors, fontSizes, spacing, radius, PRODUCT_CATEGORIES } from '@adde/ui'
import { Product } from '@adde/supabase'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { ProductCard } from '@/components/ProductCard'
import Animated, { 
  FadeIn, 
  FadeInUp, 
  FadeInDown, 
  SlideInRight, 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  useSharedValue, 
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate
} from 'react-native-reanimated'
import { BroadcastTicker } from '@/components/BroadcastTicker'
import { useTranslation } from '@/store/app.store'
import { FlatList } from 'react-native-gesture-handler'
import { DashboardSkeleton } from '@/components/Skeleton'
import AIConcierge from '@/components/AIConcierge'

const AnimatedSearchBar = () => {
  const [searchIndex, setSearchIndex] = useState(0)
  const searchPlaceholders = [
    'iPhone 15 Pro Max',
    'Nike Air Force 1',
    'MacBook M3 Air',
    'PS5 Console',
    'Handmade Leather Bags'
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setSearchIndex((prev) => (prev + 1) % searchPlaceholders.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  return (
    <TouchableOpacity
      style={styles.searchBar}
      onPress={() => router.push('/(tabs)/search')}
      activeOpacity={0.9}
    >
      <Feather name="search" size={18} color={colors.onSurfaceVariant} />
      <View style={styles.searchInner}>
        <Text style={styles.searchPlaceholder}>Search "{searchPlaceholders[searchIndex]}"</Text>
      </View>
      <View style={styles.aiSearchIcon}>
        <Feather name="cpu" size={14} color={colors.primary} />
      </View>
    </TouchableOpacity>
  )
}

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList)
const { width } = Dimensions.get('window')

export default function HomeScreen() {
  const { t } = useTranslation()
  const profile = useAuthStore(state => state.profile)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const unreadCount = useNotificationStore(state => state.unreadCount)

  const [refreshing, setRefreshing] = useState(false)

  const { data: featuredProducts, isLoading: loadingProducts, refetch } = useQuery({
    queryKey: ['products', 'featured', selectedCategory],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, title, price, images, category, view_count, stores(name, avatar_url, is_verified, trust_level)')
        .eq('is_active', true)
        .order('view_count', { ascending: false })
        .limit(20)

      if (selectedCategory) {
        query = query.eq('category', selectedCategory)
      }

      const { data, error } = await query
      if (error) throw error
      return data
    },
  })

  const { data: pulseItems, isLoading: loadingPulse } = useQuery({
    queryKey: ['products', 'pulse', selectedCategory],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('match_products', {
        query_embedding: null,
        match_threshold: 0,
        match_count: 10,
        min_trust_score: 0,
        p_category: selectedCategory === 'All' ? null : selectedCategory,
        p_is_pro_only: false
      })
      if (error) throw error
      return data
    }
  })

  const { data: recommendations } = useQuery({
    queryKey: ['products', 'recommendations', profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_personalized_recommendations', {
        p_user_id: profile?.id,
        p_limit: 10
      })
      if (error) throw error
      return data
    },
  })

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }, [refetch])

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  const scrollY = useSharedValue(0)
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
    },
  })

  const heroStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollY.value, [-100, 0, 100], [1.1, 1, 0.9], Extrapolate.CLAMP)
    const opacity = interpolate(scrollY.value, [0, 150], [1, 0], Extrapolate.CLAMP)
    const translateY = interpolate(scrollY.value, [0, 150], [0, -20], Extrapolate.CLAMP)
    return {
      transform: [{ scale }, { translateY }],
      opacity
    }
  })

  const renderHeader = useCallback(() => (
    <View>
      <BroadcastTicker />
      <Animated.View entering={FadeInDown.duration(800)} style={styles.header}>
        <View style={styles.headerMain}>
          <View>
            <View style={styles.greetingRow}>
              <Text style={styles.greeting}>{greeting},</Text>
              <Feather name={greeting.includes('morning') ? 'sun' : 'moon'} size={12} color={colors.secondary} />
            </View>
            <Text style={styles.userName}>{profile?.display_name ?? 'ADDE Explorer'}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/notifications')}>
              <Feather name="bell" size={20} color={colors.onSurface} />
              {unreadCount > 0 && (
                <View style={styles.notifDot}>
                  <Text style={styles.notifCount}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarBtn} onPress={() => router.push('/(tabs)/profile')}>
              <Image 
                source={profile?.avatar_url ? { uri: profile.avatar_url } : { uri: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=200&auto=format&fit=crop' }} 
                style={styles.headerAvatar} 
                transition={200}
              />
              <View style={styles.statusOnline} />
            </TouchableOpacity>
          </View>
        </View>

        <AnimatedSearchBar />
      </Animated.View>

      <Animated.View style={[styles.heroBanner, heroStyle]}>
        <LinearGradient
          colors={[colors.primary, '#1D4539']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        >
          <View style={styles.heroContent}>
            <View style={styles.heroText}>
              <View style={styles.rewardBadge}>
                <Text style={styles.rewardBadgeText}>DAILY GIFT</Text>
              </View>
              <Text style={styles.heroTitle}>Collect Your{'\n'}Trust Points</Text>
              <Text style={styles.heroSub}>Boost your merchant score today</Text>
            </View>
            <TouchableOpacity style={styles.heroAction}>
              <Text style={styles.heroActionText}>Claim</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.heroCircles}>
            <View style={[styles.heroCircle, { opacity: 0.1, width: 200, height: 200, top: -50, right: -50 }]} />
            <View style={[styles.heroCircle, { opacity: 0.05, width: 300, height: 300, bottom: -100, left: -100 }]} />
          </View>
        </LinearGradient>
      </Animated.View>

      <View style={styles.quickActionsGrid}>
        {['Top-up', 'Bills', 'Handshake', 'Trust'].map((label, index) => {
          const configs: any = {
            'Top-up': { icon: 'plus-circle', route: '/wallet/topup', bg: '#E7F5FF', color: '#228BE6' },
            'Bills': { icon: 'zap', route: '/utilities', bg: '#FFF4E6', color: '#FD7E14' },
            'Handshake': { icon: 'maximize', route: '/handshake/scan', bg: '#EBFBEE', color: '#40C057' },
            'Trust': { icon: 'shield', route: '/trust', bg: '#F8F0FC', color: '#AE3EC9' },
          }
          const item = configs[label]
          return (
            <Animated.View key={label} entering={FadeInDown.delay(300 + index * 100).springify()}>
              <ActionItem icon={item.icon} label={label} onPress={() => router.push(item.route)} bg={item.bg} color={item.color} />
            </Animated.View>
          )
        })}
      </View>

      <View style={styles.flashHeader}>
        <View style={styles.flashTitleRow}>
          <View style={styles.flashIcon}><Feather name="zap" size={14} color="#FFF" /></View>
          <Text style={styles.sectionTitle}>Flash Sales</Text>
          <View style={styles.timerContainer}><Text style={styles.timerText}>04:22:15</Text></View>
        </View>
        <TouchableOpacity onPress={() => router.push('/flash-sales')}><Text style={styles.seeAll}>See All</Text></TouchableOpacity>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={featuredProducts?.slice(0, 5)}
        keyExtractor={item => `flash-${item.id}`}
        contentContainerStyle={styles.horizontalList}
        renderItem={({ item, index }) => (
          <Animated.View entering={SlideInRight.delay(400 + index * 100).springify()}>
            <FlashProductCard product={item as any} />
          </Animated.View>
        )}
        snapToInterval={156}
        decelerationRate="fast"
      />

      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text></View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={['All', ...PRODUCT_CATEGORIES]}
        keyExtractor={item => `cat-${item}`}
        contentContainerStyle={styles.categoriesRow}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(500 + index * 50)}>
            <TouchableOpacity
              style={[styles.categoryChip, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(item === 'All' ? null : item)}
            >
              <Text style={[styles.categoryText, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.categoryTextActive]}>{item}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      />

      {recommendations && recommendations.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <View style={styles.titleWithIcon}>
              <Feather name="star" size={18} color={colors.secondary} />
              <Text style={styles.sectionTitle}>Recommended for You</Text>
            </View>
          </View>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={recommendations}
            keyExtractor={item => `rec-${item.id}`}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item, index }) => (
              <Animated.View entering={SlideInRight.delay(600 + index * 100).springify()}>
                <NearbyCard product={item as any} />
              </Animated.View>
            )}
            snapToInterval={width * 0.7 + 16}
            decelerationRate="fast"
          />
        </>
      )}

      <View style={styles.sectionHeader}>
        <View style={styles.titleWithIcon}>
          <View style={styles.pulseIconBg}>
            <Feather name="activity" size={14} color="#FFF" />
          </View>
          <Text style={styles.sectionTitle}>Discovery Pulse</Text>
        </View>
        <TouchableOpacity style={styles.aiFilterBtn}>
          <Feather name="sliders" size={14} color={colors.primary} />
          <Text style={styles.aiFilterText}>Smart</Text>
        </TouchableOpacity>
      </View>
    </View>
  ), [profile, greeting, featuredProducts, unreadCount, recommendations, selectedCategory, heroStyle])

  if (loadingProducts && !featuredProducts) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="dark" />
        <DashboardSkeleton />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <AnimatedFlatList
        data={pulseItems}
        keyExtractor={(item: any) => `pulse-${item.id}`}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        renderItem={({ item, index }: any) => (
          <Animated.View 
            entering={FadeInDown.delay(700 + index * 50).springify()}
            style={{ width: '50%', paddingHorizontal: 8 }}
          >
            <ProductCard product={item as any} showProBadge={true} />
          </Animated.View>
        )}
        numColumns={2}
        ListHeaderComponent={renderHeader()}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        columnWrapperStyle={styles.columnWrapper}
      />
      {/* AI Concierge floating bot */}
      <AIConcierge />
    </View>
  )
}

function ActionItem({ icon, label, onPress, bg, color }: any) {
  return (
    <TouchableOpacity style={styles.actionItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.actionIcon, { backgroundColor: bg }]}>
        <Feather name={icon} size={24} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

const FlashProductCard = React.memo(({ product }: { product: Product & { stores: any } }) => (
  <TouchableOpacity 
    style={styles.flashCard} 
    onPress={() => router.push(`/product/${product.id}`)}
    activeOpacity={0.8}
  >
    <Image source={{ uri: product.images?.[0] }} style={styles.flashImage} contentFit="cover" transition={200} />
    <View style={styles.flashDiscount}><Text style={styles.flashDiscountText}>-25%</Text></View>
    <View style={styles.flashInfo}>
      <Text style={styles.flashPrice}>ETB {product.price.toLocaleString()}</Text>
      <View style={styles.progressTrack}><View style={[styles.progressFill, { width: '60%' }]} /></View>
      <Text style={styles.flashSold}>12 sold</Text>
    </View>
  </TouchableOpacity>
))

const NearbyCard = React.memo(({ product }: { product: Product & { stores: any } }) => (
  <TouchableOpacity 
    style={styles.nearbyCard} 
    onPress={() => router.push(`/product/${product.id}`)}
    activeOpacity={0.8}
  >
    <Image source={{ uri: product.images?.[0] }} style={styles.nearbyImage} contentFit="cover" transition={200} />
    <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.nearbyOverlay}>
      <View>
        <Text style={styles.nearbyTitle} numberOfLines={1}>{product.title}</Text>
        <View style={styles.nearbyLoc}>
          <Feather name="navigation" size={10} color="#FFF" />
          <Text style={styles.nearbyLocText}>2.4 km away • {(product as any).store_info?.name || (product as any).stores?.name}</Text>
        </View>
      </View>
      <Text style={styles.nearbyPrice}>ETB {product.price.toLocaleString()}</Text>
    </LinearGradient>
  </TouchableOpacity>
))

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 100 },
  columnWrapper: { paddingHorizontal: 8 },
  
  header: { paddingHorizontal: spacing[6], paddingTop: 60, paddingBottom: spacing[6], backgroundColor: colors.background },
  headerMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[6] },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  greeting: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  userName: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurface, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassBorder },
  avatarBtn: { width: 44, height: 44, borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.primary + '30' },
  headerAvatar: { width: '100%', height: '100%' },
  statusOnline: { position: 'absolute', bottom: 2, right: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#40C057', borderWidth: 2, borderColor: '#FFF' },
  notifDot: { position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.error, borderWidth: 2, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  notifCount: { color: '#FFF', fontSize: 8, fontFamily: 'Inter-Bold' },
  
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, height: 52, borderRadius: 16, paddingHorizontal: 16, gap: 12, borderWidth: 1, borderColor: colors.glassBorder, marginHorizontal: 0 },
  searchInner: { flex: 1 },
  searchPlaceholder: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  aiSearchIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  
  heroBanner: { marginHorizontal: 24, marginBottom: 24, marginTop: 8, borderRadius: 24, overflow: 'hidden', elevation: 12, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16 },
  heroGradient: { padding: 24 },
  heroContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 1 },
  heroText: { flex: 1 },
  rewardBadge: { backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 12 },
  rewardBadgeText: { color: '#FFF', fontFamily: 'Inter-Black', fontSize: 10, letterSpacing: 1 },
  heroTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: '#FFF', lineHeight: 28 },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 8 },
  heroAction: { backgroundColor: '#FFF', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  heroActionText: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.primary },
  heroCircles: { ...StyleSheet.absoluteFillObject },
  heroCircle: { position: 'absolute', backgroundColor: '#FFF', borderRadius: 150 },
  
  quickActionsGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, marginBottom: 24 },
  
  actionItem: { alignItems: 'center', width: (width - 48) / 4 },
  actionIcon: { width: 56, height: 56, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderWidth: 1, borderColor: colors.glassBorder },
  actionLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurface },
  
  flashHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 16 },
  flashTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flashIcon: { width: 24, height: 24, borderRadius: 6, backgroundColor: '#FF4B2B', alignItems: 'center', justifyContent: 'center' },
  timerContainer: { backgroundColor: '#FFEDED', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  timerText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#FF4B2B' },
  
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 16, marginTop: 24 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  seeAll: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.primary },
  titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  
  horizontalList: { paddingHorizontal: 24, gap: 16 },
  
  flashCard: { width: 140, backgroundColor: colors.surfaceContainer, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder },
  flashImage: { width: '100%', height: 120 },
  flashDiscount: { position: 'absolute', top: 8, left: 8, backgroundColor: '#FF4B2B', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  flashDiscountText: { color: '#FFF', fontFamily: 'Inter-Bold', fontSize: 10 },
  flashInfo: { padding: 8 },
  flashPrice: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  progressTrack: { height: 4, backgroundColor: '#EEE', borderRadius: 2, marginTop: 8, marginBottom: 4 },
  progressFill: { height: '100%', backgroundColor: '#FF4B2B', borderRadius: 2 },
  flashSold: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant },
  
  nearbyCard: { width: width * 0.7, height: 180, borderRadius: radius.xl, overflow: 'hidden' },
  nearbyImage: { width: '100%', height: '100%' },
  nearbyOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', padding: 16, flexDirection: 'row', alignItems: 'flex-end' },
  nearbyTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF', width: '60%' },
  nearbyLoc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  nearbyLocText: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#EEE' },
  nearbyPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: colors.primaryContainer, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  
  categoriesRow: { paddingHorizontal: 24, gap: 8, paddingBottom: 8 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.glassBorder },
  categoryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  categoryTextActive: { color: '#FFF' },
  pulseIconBg: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  aiFilterBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  aiFilterText: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.primary, textTransform: 'uppercase' },
})
