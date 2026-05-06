import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions, Alert, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Image } from 'expo-image'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cart.store'
import { useAuthStore } from '@/store/auth.store'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { StatusBar } from 'expo-status-bar'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { 
  FadeInUp, 
  FadeInDown, 
  useAnimatedStyle, 
  useSharedValue, 
  useAnimatedScrollHandler, 
  interpolate, 
  Extrapolate,
  runOnJS
} from 'react-native-reanimated'
import { useWishlistStore } from '@/store/wishlist.store'
import * as Haptics from 'expo-haptics'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import AuthPromptSheet from '@/components/AuthPromptSheet'

const { width } = Dimensions.get('window')

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { addItem } = useCartStore()
  const { profile } = useAuthStore()
  const { toggleWishlist, isInWishlist } = useWishlistStore()
  const { requireAuth, authSheetProps } = useRequireAuth()
  const isFavorite = isInWishlist(id as string)
  
  const [activeImage, setActiveImage] = useState(0)
  const [isAlertActive, setIsAlertActive] = useState(false)
  const [isAlertLoading, setIsAlertLoading] = useState(false)
  const [product, setProduct] = useState<any>(null)
  const [reviews, setReviews] = useState<any[]>([])
  const [shippingZones, setShippingZones] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadProduct() {
      const { data, error } = await supabase
        .from('products')
        .select('*, stores(id, name, avatar_url, is_verified, rating, trust_level, owner_id)')
        .eq('id', id)
        .single()
      
      if (data) {
        setProduct(data as any)
        // Load Reviews
        const { data: reviewsData } = await supabase
          .from('reviews')
          .select('*, profiles(display_name, avatar_url)')
          .eq('product_id', id)
          .order('created_at', { ascending: false })
        
        if (reviewsData) setReviews(reviewsData)

        // Load Shipping Zones
        const { data: zonesData } = await supabase
          .from('shipping_zones')
          .select('*')
          .eq('is_active', true)
        
        if (zonesData) setShippingZones(zonesData)

        // Record view for AI recommendations
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await supabase.rpc('record_product_view', {
            p_user_id: user.id,
            p_product_id: id
          })
        }
      }
      setLoading(false)
    }

    if (id) loadProduct()
  }, [id])

  useEffect(() => {
    const checkAlert = async () => {
      if (profile && id) {
        const { data: alert } = await supabase
          .from('price_alerts')
          .select('id')
          .eq('product_id', id)
          .eq('user_id', profile.id)
          .eq('is_active', true)
          .maybeSingle()
        
        setIsAlertActive(!!alert)
      }
    }
    
    if (id) {
      checkAlert()
      supabase.rpc('increment_product_views', { product_id: id }).then()
    }
  }, [id, profile])

  const handleToggleAlert = async () => {
    requireAuth(async () => {
      setIsAlertLoading(true)
      try {
          if (!profile?.id) return
          await supabase
            .from('price_alerts')
            .delete()
            .eq('product_id', id)
            .eq('user_id', profile.id)
          setIsAlertActive(false)
        } else {
          if (!profile?.id) return
          await supabase
            .from('price_alerts')
            .insert({ 
              product_id: id, 
              user_id: profile.id,
              target_price: product.price 
            })
          setIsAlertActive(true)
          Alert.alert('Alert Set!', "We'll notify you if the price of this item drops.")
        }
      } catch (err: any) {
        Alert.alert('Error', err.message)
      } finally {
        setIsAlertLoading(false)
      }
    }, { action: 'set a price alert' })
  }

  const handleToggleWishlist = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    await toggleWishlist(id as string, profile?.id)
  }

  const handleAddToCart = () => {
    if (!product || !product.stores) return
    addItem(product as any, product.stores.name)
    Alert.alert('Added to Cart', 'Would you like to checkout now?', [
      { text: 'Keep Browsing', style: 'cancel' },
      { text: 'View Cart', onPress: () => router.push('/(tabs)/cart') }
    ])
  }

  const handleStartChat = async () => {
    requireAuth(async () => {
      if (!profile?.id || !product?.stores) return
      const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', profile.id)
        .eq('seller_id', product.stores.owner_id)
        .single()

      if (existing) {
        router.push(`/chat/${existing.id}`)
      } else {
        const { data: created } = await supabase
          .from('conversations')
          .insert({ buyer_id: profile.id, seller_id: product.stores.owner_id, last_message: `Interested in ${product.title}` })
          .select('id').single()

        if (created) {
          await supabase.from('messages').insert({ conversation_id: created.id, sender_id: profile.id, content: `Hi, I'm interested in your product: ${product.title}` })
          router.push(`/chat/${created.id}`)
        }
      }
    }, { action: 'message the seller' })
  }

  const scrollY = useSharedValue(0)
  const isScrolledState = useSharedValue(false)
  const [isScrolledHeader, setIsScrolledHeader] = useState(false)

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
      const pastThreshold = event.contentOffset.y > width - 100
      if (pastThreshold !== isScrolledState.value) {
        isScrolledState.value = pastThreshold
        runOnJS(setIsScrolledHeader)(pastThreshold)
      }
    },
  })

  const headerControlsStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [width - 100, width], [0, 1], Extrapolate.CLAMP)
    const bgColor = interpolate(scrollY.value, [width - 100, width], [0, 1], Extrapolate.CLAMP)
    return {
      backgroundColor: `rgba(255, 255, 255, ${bgColor})`,
      borderBottomWidth: bgColor > 0.5 ? 1 : 0,
      borderBottomColor: colors.glassBorder,
      paddingTop: 60,
      paddingBottom: 16,
      paddingHorizontal: 20,
    }
  })

  const backIconColor = useAnimatedStyle(() => {
    const progress = interpolate(scrollY.value, [width - 100, width], [0, 1], Extrapolate.CLAMP)
    const color = progress > 0.5 ? colors.onSurface : '#FFF'
    return { color }
  })

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
  if (!product) return <View style={styles.centered}><Text>Failed to load product.</Text></View>

  return (
    <View style={styles.container}>
      <StatusBar style={isScrolledHeader ? 'dark' : 'light'} />

      {/* Auth prompt sheet for guests */}
      <AuthPromptSheet {...authSheetProps} />

      {/* Dynamic Header Controls */}
      <Animated.View style={[styles.headerControlsFixed, headerControlsStyle]}>
        <TouchableOpacity style={styles.glassBtnSmall} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={isScrolledHeader ? colors.onSurface : "#FFF"} />
        </TouchableOpacity>
        
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity style={styles.glassBtnSmall} onPress={handleToggleWishlist}>
            <Feather 
              name="heart" 
              size={20} 
              color={isFavorite ? '#FF3B30' : (isScrolledHeader ? colors.onSurface : "#FFF")} 
              fill={isFavorite ? '#FF3B30' : 'transparent'} 
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.glassBtnSmall}>
            <Feather name="share-2" size={20} color={isScrolledHeader ? colors.onSurface : "#FFF"} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Animated.ScrollView 
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
      >
        
        {/* Premium Gallery - Elite High Fidelity */}
        <View style={styles.galleryContainer}>
          <ScrollView 
            horizontal pagingEnabled 
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => setActiveImage(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {product.images?.map((img: string, idx: number) => (
              <Image key={idx} source={{ uri: img }} style={styles.galleryImage} contentFit="cover" transition={400} />
            ))}
          </ScrollView>
          
          <View style={styles.pagination}>
            {product.images?.map((_: any, idx: number) => (
              <Animated.View key={idx} style={[styles.dot, activeImage === idx && styles.dotActive]} />
            ))}
          </View>
        </View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.details}>
          <View style={styles.priceRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.priceHeader}>
                <Text style={styles.price}>ETB {product.price.toLocaleString()}</Text>
                {product.original_price && (
                  <Text style={styles.oldPrice}>ETB {product.original_price.toLocaleString()}</Text>
                )}
              </View>
            </View>
            <TouchableOpacity 
              style={[styles.alertBtn, isAlertActive && styles.alertBtnActive]} 
              onPress={handleToggleAlert}
              disabled={isAlertLoading}
            >
              {isAlertLoading ? (
                <ActivityIndicator size="small" color={isAlertActive ? '#FFF' : colors.primary} />
              ) : (
                <Feather name="bell" size={20} color={isAlertActive ? '#FFF' : colors.primary} />
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{product.title}</Text>
          
          {/* Store Trust Card - Elite Verification */}
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <TouchableOpacity 
              style={styles.trustCard}
              onPress={() => router.push(`/store/${product.stores.id}`)}
            >
              <Image source={{ uri: product.stores.avatar_url }} style={styles.storeAvatar} />
              <View style={styles.storeMain}>
                <View style={styles.storeNameRow}>
                  <Text style={styles.storeName}>{product.stores.name}</Text>
                  {product.stores.is_verified && (
                    <View style={styles.verifiedBadge}>
                      <Feather name="check" size={8} color="#FFF" />
                    </View>
                  )}
                </View>
                <View style={styles.storeStatRow}>
                  <Feather name="star" size={10} color={colors.primary} fill={colors.primary} />
                  <Text style={styles.storeMeta}>{product.stores.rating.toFixed(1)} Rating • Verified Hub</Text>
                </View>
              </View>
              <View style={styles.trustLevelBadge}>
                <Text style={styles.trustLabel}>PLATINUM</Text>
                <Text style={styles.trustValue}>Lv. {product.stores.trust_level}</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{product.description}</Text>

          {/* Safety Checklist */}
          <Animated.View entering={FadeInUp.delay(200)} style={styles.safetyCard}>
            <LinearGradient colors={['#F5F9F7', '#EDF5F1']} style={styles.safetyGradient}>
              <View style={styles.safetyHeader}>
                <Feather name="shield" size={20} color={colors.primary} />
                <Text style={styles.safetyTitle}>Trade Safely with ADDE</Text>
              </View>
              <View style={styles.safetyItem}>
                <Feather name="check" size={14} color={colors.primary} />
                <Text style={styles.safetyText}>Meet in a busy public place</Text>
              </View>
              <View style={styles.safetyItem}>
                <Feather name="check" size={14} color={colors.primary} />
                <Text style={styles.safetyText}>Use Handshake QR to confirm delivery</Text>
              </View>
              <View style={styles.safetyItem}>
                <Feather name="check" size={14} color={colors.primary} />
                <Text style={styles.safetyText}>Escrow releases funds only after scan</Text>
              </View>
            </LinearGradient>
          </Animated.View>

          <View style={styles.divider} />
          
          <Text style={styles.sectionTitle}>Delivery & Logistics</Text>
          <View style={styles.logisticsContainer}>
            {shippingZones.slice(0, 3).map((zone, i) => (
              <View key={zone.id} style={styles.logisticsItem}>
                <View style={styles.logisticsMain}>
                  <Text style={styles.zoneName}>{zone.name}</Text>
                  <Text style={styles.zoneEta}>{zone.estimated_days_min}-{zone.estimated_days_max} days</Text>
                </View>
                <Text style={styles.zoneFee}>ETB {zone.base_fee}</Text>
              </View>
            ))}
            <TouchableOpacity style={styles.allZonesBtn}>
              <Text style={styles.allZonesText}>View all {shippingZones.length} supported regions</Text>
              <Feather name="chevron-right" size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.infoRow}>
            <Feather name="credit-card" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.infoText}>Pay securely with ADDE Wallet / Escrow</Text>
          </View>

          <View style={styles.divider} />

          {/* Reviews Section */}
          <View style={styles.reviewHeader}>
            <Text style={styles.sectionTitle}>Buyer Reviews ({reviews.length})</Text>
            <TouchableOpacity onPress={() => router.push(`/product/add-review?productId=${id}`)}>
              <Text style={styles.addReviewBtn}>Write a Review</Text>
            </TouchableOpacity>
          </View>

          {reviews.length === 0 ? (
            <View style={styles.emptyReviews}>
              <Feather name="message-square" size={32} color={colors.onSurfaceVariant} opacity={0.2} />
              <Text style={styles.emptyReviewsText}>No reviews yet. Be the first to share your experience!</Text>
            </View>
          ) : (
            reviews.map((rev, idx) => (
              <View key={rev.id} style={styles.reviewItem}>
                <View style={styles.reviewUserRow}>
                  <Image source={{ uri: rev.profiles.avatar_url }} style={styles.reviewAvatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewUserName}>{rev.profiles.display_name}</Text>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Feather key={s} name="star" size={12} color={s <= rev.rating ? colors.primary : colors.onSurfaceVariant + '40'} fill={s <= rev.rating ? colors.primary : 'transparent'} />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.reviewDate}>{new Date(rev.created_at).toLocaleDateString()}</Text>
                </View>
                <Text style={styles.reviewComment}>{rev.comment}</Text>
                {rev.image_urls?.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.reviewImageScroll}>
                    {rev.image_urls.map((img: string, i: number) => (
                      <Image key={i} source={{ uri: img }} style={styles.reviewImage} contentFit="cover" />
                    ))}
                  </ScrollView>
                )}
              </View>
            ))
          )}
        </Animated.View>
      </Animated.ScrollView>

      {/* Action Bar - Elite Glass */}
      <View style={styles.actionBar}>
        <View style={styles.actionInner}>
          <TouchableOpacity style={styles.chatAction} onPress={handleStartChat}>
            <View style={styles.chatIconWrap}>
              <Feather name="message-square" size={22} color={colors.primary} />
            </View>
            <Text style={styles.chatText}>Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.buyBtn} onPress={handleAddToCart} activeOpacity={0.8}>
            <LinearGradient 
              colors={[colors.primary, colors.primary + 'EE']}
              style={styles.buyGradient}
            >
              <Text style={styles.buyBtnText}>Add to Cart</Text>
              <View style={styles.btnPrice}>
                <Text style={styles.btnPriceText}>ETB {product.price.toLocaleString()}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 120 },
   galleryContainer: { width, height: width * 1.1, backgroundColor: '#000', position: 'relative' },
  galleryImage: { width, height: '100%' },
  pagination: { position: 'absolute', bottom: 24, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotActive: { width: 20, backgroundColor: '#FFF' },
  headerControls: { position: 'absolute', top: 60, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  glassBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  
  details: { padding: 24, backgroundColor: colors.background, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -24 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  priceHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  price: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onSurface, letterSpacing: -1 },
  oldPrice: { fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurfaceVariant, textDecorationLine: 'line-through' },
  alertBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassBorder },
  alertBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  title: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginBottom: 24, lineHeight: 32 },
  
  trustCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: colors.glassBorder },
  storeAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceContainerHigh },
  storeMain: { flex: 1, marginLeft: 12 },
  storeNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  storeName: { fontFamily: 'Inter-Bold', fontSize: 16, color: colors.onSurface },
  verifiedBadge: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  storeStatRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  storeMeta: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant },
  trustLevelBadge: { backgroundColor: colors.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.primary + '20' },
  trustLabel: { fontFamily: 'Inter-Black', fontSize: 8, color: colors.primary, letterSpacing: 1 },
  trustValue: { fontFamily: 'Manrope-Bold', fontSize: 12, color: colors.onSurface, marginTop: 2 },
  
  divider: { height: 1, backgroundColor: colors.glassBorder, marginVertical: 32 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 16 },
  description: { fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurfaceVariant, lineHeight: 26 },
  
  safetyCard: { marginTop: 24, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: colors.primary + '10' },
  safetyGradient: { padding: 24 },
  safetyHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  safetyTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  safetyItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  safetyText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  
  logisticsContainer: { backgroundColor: colors.surfaceContainer, borderRadius: 24, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: colors.glassBorder },
  logisticsItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  logisticsMain: { gap: 4 },
  zoneName: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  zoneEta: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant },
  zoneFee: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.primary },
  allZonesBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
  allZonesText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary },

  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  addReviewBtn: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  emptyReviews: { alignItems: 'center', paddingVertical: 60, gap: 16 },
  emptyReviewsText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center' },
  
  reviewItem: { marginBottom: 32, paddingBottom: 32, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  reviewUserRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceContainerHigh },
  reviewUserName: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  starRow: { flexDirection: 'row', gap: 3, marginTop: 4 },
  reviewDate: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },
  reviewComment: { fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurfaceVariant, lineHeight: 24 },
  reviewImageScroll: { marginTop: 16 },
  reviewImage: { width: 110, height: 110, borderRadius: 16, marginRight: 10 },

  actionBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(255,255,255,0.85)', padding: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  actionInner: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  chatAction: { width: 50, alignItems: 'center', gap: 6 },
  chatIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  chatText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1 },
  buyBtn: { flex: 1, height: 56, borderRadius: 28, overflow: 'hidden', shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 12 },
  buyGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, gap: 12 },
  buyBtnText: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: '#FFF' },
  btnPrice: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  btnPriceText: { fontFamily: 'Inter-Black', fontSize: 12, color: '#FFF' },
  headerControlsFixed: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 100 },
  glassBtnSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
})
