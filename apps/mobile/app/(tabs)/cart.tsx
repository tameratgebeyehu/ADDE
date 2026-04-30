import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useCartStore } from '@/store/cart.store'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { BlurView } from 'expo-blur'
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function CartScreen() {
  const { items, getStoreGroups, updateQuantity, removeItem, getTotal, clearCart } = useCartStore()

  if (items.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <StatusBar style="dark" />
        <Animated.View entering={FadeIn.duration(600)} style={styles.emptyIllustration}>
          <View style={styles.iconCircle}>
            <Feather name="shopping-bag" size={60} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is lonely</Text>
          <Text style={styles.emptyText}>Add some items to start your secure trading journey on ADDE.</Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push('/(tabs)')}
          >
            <Text style={styles.browseBtnText}>Explore Marketplace</Text>
            <Feather name="arrow-right" size={18} color="#FFF" />
          </TouchableOpacity>
        </Animated.View>
      </View>
    )
  }

  const storeGroups = getStoreGroups()
  const total = getTotal()

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Cart</Text>
          <Text style={styles.subtitle}>{items.length} item{items.length !== 1 ? 's' : ''} ready for checkout</Text>
        </View>
        <TouchableOpacity style={styles.clearBtn} onPress={() => Alert.alert('Clear Cart', 'Remove all items?', [{ text: 'Cancel' }, { text: 'Clear', onPress: clearCart }])}>
          <Feather name="trash-2" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scroll} 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
      >
        {storeGroups.map((group, gIdx) => (
          <Animated.View 
            entering={FadeInDown.delay(gIdx * 100)} 
            key={group.storeId} 
            style={styles.storeGroup}
          >
            <View style={styles.storeHeader}>
              <View style={styles.storeTag}>
                <Feather name="home" size={14} color={colors.primary} />
                <Text style={styles.storeName}>{group.storeName}</Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.onSurfaceVariant} />
            </View>
            
            {group.items.map((item, iIdx) => (
              <Animated.View 
                layout={Layout.springify()} 
                key={item.product.id} 
                style={[styles.cartItem, iIdx === group.items.length - 1 && { borderBottomWidth: 0 }]}
              >
                <Image source={{ uri: item.product.images?.[0] }} style={styles.itemImage} contentFit="cover" />
                
                <View style={styles.itemInfo}>
                  <View style={styles.itemHeader}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{item.product.title}</Text>
                    <TouchableOpacity onPress={() => removeItem(item.product.id)}>
                      <Feather name="x" size={18} color={colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={styles.itemPrice}>ETB {item.product.price.toLocaleString()}</Text>
                  
                  <View style={styles.itemFooter}>
                    <View style={styles.stepper}>
                      <TouchableOpacity 
                        style={styles.stepBtn} 
                        onPress={() => updateQuantity(item.product.id, item.quantity - 1)}
                      >
                        <Feather name="minus" size={14} color={colors.onSurface} />
                      </TouchableOpacity>
                      <Text style={styles.stepText}>{item.quantity}</Text>
                      <TouchableOpacity 
                        style={styles.stepBtn} 
                        onPress={() => updateQuantity(item.product.id, item.quantity + 1)}
                      >
                        <Feather name="plus" size={14} color={colors.onSurface} />
                      </TouchableOpacity>
                    </View>
                    
                    <View style={styles.escrowBadge}>
                      <Feather name="shield" size={10} color={colors.primary} />
                      <Text style={styles.escrowText}>Protected</Text>
                    </View>
                  </View>
                </View>
              </Animated.View>
            ))}
          </Animated.View>
        ))}
        
        <View style={styles.guaranteeBox}>
          <Feather name="info" size={16} color={colors.onSurfaceVariant} />
          <Text style={styles.guaranteeText}>
            Prices are set by sellers. Delivery fees and taxes will be applied during the final step.
          </Text>
        </View>
      </ScrollView>

      {/* Checkout Bar */}
      <View style={styles.footer}>
        <View style={styles.footerContent}>
          <View>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalAmount}>ETB {total.toLocaleString()}</Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => router.push('/checkout')}
            activeOpacity={0.9}
          >
            <Text style={styles.checkoutBtnText}>Checkout</Text>
            <Feather name="arrow-right" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIllustration: { alignItems: 'center', width: '100%' },
  iconCircle: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginBottom: 12 },
  emptyText: { fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  browseBtn: { backgroundColor: colors.primary, height: 56, paddingHorizontal: 32, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 4, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  browseBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20, backgroundColor: '#FFF' },
  title: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 },
  clearBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.error + '10', alignItems: 'center', justifyContent: 'center' },
  
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 120 },
  
  storeGroup: { backgroundColor: '#FFF', borderRadius: 24, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.glassBorder },
  storeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  storeTag: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  storeName: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.primary },
  
  cartItem: { flexDirection: 'row', gap: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  itemImage: { width: 100, height: 100, borderRadius: 16, backgroundColor: '#F8F9FA' },
  itemInfo: { flex: 1, justifyContent: 'space-between' },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface, flex: 1, marginRight: 10 },
  itemPrice: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  itemFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F3F5', borderRadius: 12, padding: 4 },
  stepBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface, marginHorizontal: 12 },
  
  escrowBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F5F9F7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  escrowText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, textTransform: 'uppercase' },
  
  guaranteeBox: { flexDirection: 'row', gap: 12, backgroundColor: '#F1F3F5', padding: 16, borderRadius: 16, marginTop: 10 },
  guaranteeText: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, flex: 1, lineHeight: 18 },
  
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder, padding: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20 },
  footerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
  totalAmount: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurface },
  checkoutBtn: { backgroundColor: colors.primary, height: 56, paddingHorizontal: 32, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 2 },
  checkoutBtnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
