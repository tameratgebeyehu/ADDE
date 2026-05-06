import React, { memo } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { colors, radius } from '@adde/ui'
import { Product } from '@adde/supabase'
import { useWishlistStore } from '@/store/wishlist.store'
import { useAuthStore } from '@/store/auth.store'
import * as Haptics from 'expo-haptics'

const { width } = Dimensions.get('window')
const CARD_WIDTH = (width - 48) / 2

interface ProductCardProps {
  product: Product & { stores: any }
  variant?: 'grid' | 'search'
  showProBadge?: boolean
}

export const ProductCard = memo(({ product, variant = 'grid', showProBadge = false }: ProductCardProps) => {
  const profile = useAuthStore(state => state.profile)
  const { toggleWishlist, isInWishlist } = useWishlistStore()
  const isFavorite = isInWishlist(product.id)

  const handlePress = () => {
    router.push(`/product/${product.id}`)
  }

  const handleToggleWishlist = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    await toggleWishlist(product.id, profile?.id)
  }

  return (
    <TouchableOpacity
      style={[styles.card, variant === 'search' && styles.searchCard]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: product.images?.[0] }} 
          style={styles.image} 
          contentFit="cover"
          transition={200}
        />
        <TouchableOpacity 
          style={styles.favBtn} 
          onPress={handleToggleWishlist}
          activeOpacity={0.7}
        >
          <Feather 
            name={isFavorite ? "heart" : "heart"} 
            size={16} 
            color={isFavorite ? colors.primary : "#ADB5BD"} 
          />
        </TouchableOpacity>
        {product.stores?.is_verified && (
          <View style={styles.verifiedBadge}>
            <Feather name="check" size={8} color="#FFF" />
          </View>
        )}
        {showProBadge && (
          <View style={styles.proBadge}>
            <Feather name="zap" size={8} color="#FFF" />
            <Text style={styles.proText}>PRO</Text>
          </View>
        )}
      </View>
      
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{product.title}</Text>
        
        <View style={styles.storeLine}>
          <Image 
            source={{ uri: product.stores?.avatar_url }} 
            style={styles.tinyAvatar} 
            transition={200}
          />
          <Text style={styles.storeName} numberOfLines={1}>{product.stores?.name}</Text>
        </View>
        
        <View style={styles.footer}>
          <Text style={styles.price}>ETB {product.price.toLocaleString()}</Text>
          <View style={styles.trustIndicator}>
            <View style={[styles.trustFill, { width: `${(product.stores?.trust_level || 1) * 25}%` }]} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  )
})

const styles = StyleSheet.create({
  card: {
    width: (width * 0.44),
    backgroundColor: '#FFF',
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    marginBottom: 16,
  },
  searchCard: {
    width: (width - 48) / 2,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8F9FA',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  favBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  content: {
    padding: 12,
  },
  title: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: colors.onSurface,
  },
  storeName: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: colors.onSurfaceVariant,
    flex: 1,
  },
  storeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  tinyAvatar: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F1F3F5',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontFamily: 'Manrope-Bold',
    fontSize: 15,
    color: colors.primary,
  },
  trustIndicator: {
    width: 32,
    height: 3,
    backgroundColor: '#F1F3F5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  trustFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  proBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  proText: {
    color: '#FFF',
    fontSize: 8,
    fontFamily: 'Inter-Black',
  },
})
