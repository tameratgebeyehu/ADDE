import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { Image } from 'expo-image'
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated'

export default function WishlistScreen() {
  const profile = useAuthStore(state => state.profile)
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) fetchWishlist()
  }, [profile])

  const fetchWishlist = async () => {
    const { data, error } = await supabase
      .from('wishlists')
      .select('*, product:products(*, store:stores(name))')
      .eq('user_id', profile?.id)
    
    if (data) setItems(data)
    setLoading(false)
  }

  const removeFromWishlist = async (id: string) => {
    const { error } = await supabase.from('wishlists').delete().eq('id', id)
    if (!error) {
      setItems(items.filter(item => item.id !== id))
    }
  }

  const addToCart = async (productId: string) => {
    // Logic to add to cart
    Alert.alert('Success', 'Added to cart')
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#343A40" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Wishlist</Text>
        <Text style={styles.itemCount}>{items.length} Items</Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBox}>
            <Feather name="heart" size={48} color="#DEE2E6" />
          </View>
          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
          <Text style={styles.emptySub}>Save items you love and they will appear here for easy access later.</Text>
          <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/')}>
            <Text style={styles.shopBtnText}>Start Shopping</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 50)} style={styles.card}>
              <TouchableOpacity onPress={() => router.push(`/product/${item.product.id}`)}>
                <Image source={{ uri: item.product.images[0] }} style={styles.productImage} />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.removeBtn} 
                onPress={() => removeFromWishlist(item.id)}
              >
                <Feather name="heart" size={16} color={colors.primary} />
              </TouchableOpacity>

              <View style={styles.cardInfo}>
                <Text style={styles.storeName}>{item.product.store.name}</Text>
                <Text style={styles.productName} numberOfLines={1}>{item.product.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>ETB {item.product.price.toLocaleString()}</Text>
                  <TouchableOpacity style={styles.cartIcon} onPress={() => addToCart(item.product.id)}>
                    <Feather name="shopping-cart" size={14} color="#FFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          )}
        />
      )}
    </View>
  )
}

import { Alert } from 'react-native'

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, marginLeft: 16, fontFamily: 'Manrope-Bold', fontSize: 20, color: '#343A40' },
  itemCount: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  listContent: { padding: 16, paddingBottom: 60 },
  columnWrapper: { justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: '#F1F3F5', overflow: 'hidden' },
  productImage: { width: '100%', height: 160, backgroundColor: '#F8F9FA' },
  removeBtn: { position: 'absolute', top: 12, right: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5 },
  
  cardInfo: { padding: 12 },
  storeName: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#ADB5BD', textTransform: 'uppercase', letterSpacing: 0.5 },
  productName: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#343A40', marginTop: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  price: { fontFamily: 'Manrope-ExtraBold', fontSize: 15, color: colors.primary },
  cartIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#343A40', alignItems: 'center', justifyContent: 'center' },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 22, color: '#343A40', textAlign: 'center' },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 15, color: '#ADB5BD', textAlign: 'center', marginTop: 12, lineHeight: 22, marginBottom: 32 },
  shopBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 16, borderRadius: radius.full },
  shopBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
