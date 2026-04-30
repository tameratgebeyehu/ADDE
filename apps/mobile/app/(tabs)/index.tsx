import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, FlatList, Dimensions, Platform
} from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, fontSizes, spacing, radius, PRODUCT_CATEGORIES } from '@adde/ui'
import { Product } from '@adde/supabase'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { ProductCard } from '@/components/ProductCard'

const { width } = Dimensions.get('window')

export default function HomeScreen() {
  const profile = useAuthStore(state => state.profile)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const { data: featuredProducts, isLoading: loadingProducts, refetch } = useQuery({
    queryKey: ['products', 'featured', selectedCategory],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('*, stores(name, avatar_url, is_verified, trust_level)')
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

  const { data: nearbyProducts } = useQuery({
    queryKey: ['products', 'nearby'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, stores(name, avatar_url, is_verified, trust_level)')
        .eq('is_active', true)
        .limit(5)
      if (error) throw error
      return data
    },
  })

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  const renderHeader = useCallback(() => (
    <View>
      {/* Premium Header */}
      <View style={styles.header}>
        <View style={styles.headerMain}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{profile?.display_name ?? 'Welcome to ADDE'}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/notifications')}>
              <Feather name="bell" size={20} color={colors.onSurface} />
              <View style={styles.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/(tabs)/profile')}>
              <Image 
                source={profile?.avatar_url ? { uri: profile.avatar_url } : require('@/assets/images/icon.png')} 
                style={styles.headerAvatar} 
                transition={200}
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => router.push('/(tabs)/search')}
          activeOpacity={0.8}
        >
          <Feather name="search" size={18} color={colors.onSurfaceVariant} />
          <Text style={styles.searchPlaceholder}>Search products or stores...</Text>
          <View style={styles.searchFilter}>
            <Feather name="sliders" size={16} color={colors.onPrimary} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Grid */}
      <View style={styles.quickActionsGrid}>
        <ActionItem icon="plus-circle" label="Top-up" onPress={() => router.push('/wallet/topup')} bg={colors.primaryContainer} color={colors.primary} />
        <ActionItem icon="zap" label="Bills" onPress={() => router.push('/utilities')} bg={colors.secondaryContainer} color={colors.secondary} />
        <ActionItem icon="maximize" label="Handshake" onPress={() => router.push('/handshake/scan')} bg={colors.tertiaryContainer} color={colors.tertiary} />
        <ActionItem icon="shield" label="Trust" onPress={() => router.push('/trust')} bg={colors.surfaceContainerHigh} color={colors.onSurface} />
      </View>

      {/* Flash Sales Section */}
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
        renderItem={({ item }) => <FlashProductCard product={item as any} />}
        snapToInterval={156} // card width + gap
        decelerationRate="fast"
      />

      {/* Categories */}
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text></View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={['All', ...PRODUCT_CATEGORIES]}
        keyExtractor={item => `cat-${item}`}
        contentContainerStyle={styles.categoriesRow}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.categoryChip, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(item === 'All' ? null : item)}
          >
            <Text style={[styles.categoryText, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.categoryTextActive]}>{item}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Nearby Deals */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleWithIcon}>
          <Feather name="map-pin" size={18} color={colors.primary} />
          <Text style={styles.sectionTitle}>Nearby Deals</Text>
        </View>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={nearbyProducts}
        keyExtractor={item => `nearby-${item.id}`}
        contentContainerStyle={styles.horizontalList}
        renderItem={({ item }) => <NearbyCard product={item as any} />}
        snapToInterval={width * 0.7 + 16}
        decelerationRate="fast"
      />

      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Featured For You</Text></View>
    </View>
  ), [profile, greeting, featuredProducts, nearbyProducts, selectedCategory])

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <FlatList
        data={featuredProducts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ width: '50%', paddingHorizontal: 8 }}>
            <ProductCard product={item as any} />
          </View>
        )}
        numColumns={2}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loadingProducts} onRefresh={refetch} tintColor={colors.primary} />}
        columnWrapperStyle={styles.columnWrapper}
        initialNumToRender={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
      />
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
          <Text style={styles.nearbyLocText}>2.4 km away • {product.stores?.name}</Text>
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
  
  header: { paddingHorizontal: spacing[6], paddingTop: 60, paddingBottom: spacing[6], backgroundColor: '#FFF' },
  headerMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[6] },
  greeting: { fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant },
  userName: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  headerActions: { flexDirection: 'row', gap: spacing[3] },
  iconBtn: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassBorder },
  headerAvatar: { width: 44, height: 44, borderRadius: radius.full },
  notifDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error, borderWidth: 1.5, borderColor: '#FFF' },
  
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', height: 56, borderRadius: radius.full, paddingHorizontal: 20, gap: 12, borderWidth: 1, borderColor: colors.glassBorder },
  searchPlaceholder: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant },
  searchFilter: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  
  quickActionsGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, marginVertical: 24 },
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
  
  flashCard: { width: 140, backgroundColor: '#FFF', borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder },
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
  nearbyOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', padding: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  nearbyTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF', width: '60%' },
  nearbyLoc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  nearbyLocText: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#EEE' },
  nearbyPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: colors.primaryContainer, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  
  categoriesRow: { paddingHorizontal: 24, gap: 8, paddingBottom: 8 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  categoryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  categoryTextActive: { color: '#FFF' },
})
