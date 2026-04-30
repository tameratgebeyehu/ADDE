import { useState } from 'react'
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
import Animated, { FadeInUp } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { addItem } = useCartStore()
  const { profile } = useAuthStore()
  const [activeImage, setActiveImage] = useState(0)

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          stores (id, name, avatar_url, is_verified, rating, trust_level, owner_id)
        `)
        .eq('id', id)
        .single()

      if (error) throw error
      supabase.rpc('increment_product_views', { product_id: id }).then()
      return data
    },
  })

  const handleAddToCart = () => {
    if (!product || !product.stores) return
    addItem(product as any, product.stores.name)
    Alert.alert('Added to Cart', 'Would you like to checkout now?', [
      { text: 'Keep Browsing', style: 'cancel' },
      { text: 'View Cart', onPress: () => router.push('/(tabs)/cart') }
    ])
  }

  const handleStartChat = async () => {
    if (!product || !product.stores || !profile) {
      if (!profile) Alert.alert('Login Required', 'Please login to message the seller.')
      return
    }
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
  }

  if (isLoading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
  if (isError || !product) return <View style={styles.centered}><Text>Failed to load product.</Text></View>

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Premium Gallery */}
        <View style={styles.galleryContainer}>
          <ScrollView 
            horizontal pagingEnabled 
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => setActiveImage(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {product.images?.map((img: string, idx: number) => (
              <Image key={idx} source={{ uri: img }} style={styles.galleryImage} contentFit="cover" />
            ))}
          </ScrollView>
          
          <View style={styles.pagination}>
            {product.images?.map((_: any, idx: number) => (
              <View key={idx} style={[styles.dot, activeImage === idx && styles.dotActive]} />
            ))}
          </View>

          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.details}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>ETB {product.price.toLocaleString()}</Text>
            {product.original_price && (
              <Text style={styles.oldPrice}>ETB {product.original_price.toLocaleString()}</Text>
            )}
          </View>

          <Text style={styles.title}>{product.title}</Text>
          
          {/* Store Trust Card */}
          <TouchableOpacity 
            style={styles.trustCard}
            onPress={() => router.push(`/store/${product.stores.id}`)}
          >
            <Image source={{ uri: product.stores.avatar_url }} style={styles.storeAvatar} />
            <View style={styles.storeMain}>
              <View style={styles.storeNameRow}>
                <Text style={styles.storeName}>{product.stores.name}</Text>
                {product.stores.is_verified && <Feather name="check-circle" size={14} color={colors.primary} />}
              </View>
              <Text style={styles.storeMeta}>{product.stores.rating.toFixed(1)} Rating • Verified Seller</Text>
            </View>
            <View style={styles.trustLevel}>
              <Text style={styles.trustLabel}>Trust</Text>
              <Text style={styles.trustValue}>Lvl {product.stores.trust_level}</Text>
            </View>
          </TouchableOpacity>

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
          
          <Text style={styles.sectionTitle}>Delivery & Payment</Text>
          <View style={styles.infoRow}>
            <Feather name="map-pin" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.infoText}>In-person pickup or local delivery available</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="credit-card" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.infoText}>Pay securely with ADDE Wallet / Escrow</Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.chatAction} onPress={handleStartChat}>
          <Feather name="message-circle" size={24} color={colors.onSurface} />
          <Text style={styles.chatText}>Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buyBtn} onPress={handleAddToCart}>
          <Text style={styles.buyBtnText}>Add to Cart</Text>
        </TouchableOpacity>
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
  pagination: { position: 'absolute', bottom: 20, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: 24, backgroundColor: '#FFF' },
  backBtn: { position: 'absolute', top: 60, left: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  
  details: { padding: 24 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8 },
  price: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.primary },
  oldPrice: { fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurfaceVariant, textDecorationLine: 'line-through' },
  title: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginBottom: 20 },
  
  trustCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  storeAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceContainerHigh },
  storeMain: { flex: 1, marginLeft: 12 },
  storeNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  storeName: { fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.onSurface },
  storeMeta: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  trustLevel: { alignItems: 'flex-end' },
  trustLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, textTransform: 'uppercase' },
  trustValue: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },
  
  divider: { height: 1, backgroundColor: colors.glassBorder, marginVertical: 24 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 12 },
  description: { fontFamily: 'Inter-Regular', fontSize: 16, color: colors.onSurfaceVariant, lineHeight: 26 },
  
  safetyCard: { marginTop: 24, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.primary + '20' },
  safetyGradient: { padding: 20 },
  safetyHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  safetyTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  safetyItem: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  safetyText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  
  actionBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', padding: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20, flexDirection: 'row', gap: 16, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  chatAction: { width: 64, alignItems: 'center', justifyContent: 'center', gap: 4 },
  chatText: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurface },
  buyBtn: { flex: 1, backgroundColor: colors.primary, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  buyBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
