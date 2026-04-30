import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Platform, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { useCartStore } from '@/store/cart.store'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, SlideInRight } from 'react-native-reanimated'
import { Image } from 'expo-image'

const { width } = Dimensions.get('window')

export default function CheckoutScreen() {
  const { items, getTotal, clearCart } = useCartStore()
  const profile = useAuthStore(state => state.profile)
  
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const subtotal = getTotal()
  const deliveryFee = items.length > 0 ? 150 : 0
  const total = subtotal + deliveryFee

  const handleCheckout = async () => {
    if (!address.trim()) {
      Alert.alert('Required', 'Please enter your delivery address.')
      return
    }

    setIsSubmitting(true)
    try {
      // Group by store
      const groups = items.reduce((acc, item) => {
        if (!acc[item.storeId]) acc[item.storeId] = []
        acc[item.storeId].push(item)
        return acc
      }, {} as Record<string, typeof items>)

      const storeCount = Object.keys(groups).length

      for (const [storeId, storeItems] of Object.entries(groups)) {
        const storeSubtotal = storeItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
        const feeShare = Math.floor(deliveryFee / storeCount)

        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .insert({
            buyer_id: profile!.id,
            store_id: storeId,
            subtotal: storeSubtotal,
            delivery_fee: feeShare,
            total: storeSubtotal + feeShare,
            delivery_address: address.trim(),
            notes: notes.trim(),
            status: 'pending'
          })
          .select('id').single()

        if (orderError) throw orderError

        await supabase.from('order_items').insert(storeItems.map(item => ({
          order_id: orderData.id,
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: item.product.price,
          total_price: item.product.price * item.quantity
        })))
      }

      clearCart()
      router.replace('/(tabs)/orders')
      Alert.alert('Order Placed!', 'Your order is pending. Please proceed to payment details in the Orders tab.')
    } catch (error: any) {
      Alert.alert('Checkout Failed', error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconBox}>
              <Feather name="map-pin" size={18} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
          </View>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.addressInput}
              placeholder="Enter your exact location (e.g. Bole, Mickey Leland St)"
              placeholderTextColor="#ADB5BD"
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={2}
            />
          </View>
          <TouchableOpacity style={styles.locationAction}>
            <Feather name="navigation" size={14} color={colors.primary} />
            <Text style={styles.locationText}>Use current location</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconBox}>
              <Feather name="shopping-bag" size={18} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Order Summary</Text>
          </View>
          {items.map((item, idx) => (
            <View key={idx} style={styles.orderItem}>
              <Image source={{ uri: item.product.images?.[0] }} style={styles.itemImg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={1}>{item.product.title}</Text>
                <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>ETB {(item.product.price * item.quantity).toLocaleString()}</Text>
            </View>
          ))}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={styles.trustBanner}>
          <LinearGradient colors={['#F1FBF7', '#E8F3EF']} style={styles.trustGradient}>
            <View style={styles.shieldBox}>
              <Feather name="shield" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>Buyer Protection</Text>
              <Text style={styles.trustText}>Your payment is held in secure escrow until you confirm receiving the item.</Text>
            </View>
          </LinearGradient>
        </Animated.View>

        <View style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Items Subtotal</Text>
            <Text style={styles.priceVal}>ETB {subtotal.toLocaleString()}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery Fee</Text>
            <Text style={styles.priceVal}>ETB {deliveryFee.toLocaleString()}</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalVal}>ETB {total.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.notesSection}>
          <Text style={styles.notesLabel}>Notes for Seller (Optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Special instructions, gate codes, etc."
            value={notes}
            onChangeText={setNotes}
            multiline
          />
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.confirmBtn, isSubmitting && styles.btnDisabled]} 
          onPress={handleCheckout}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.btnGradient}>
              <Text style={styles.btnText}>Place Order</Text>
              <View style={styles.btnPriceTag}>
                <Text style={styles.btnPriceText}>ETB {total.toLocaleString()}</Text>
              </View>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  
  scrollContent: { padding: 24, paddingBottom: 120 },
  
  section: { marginBottom: 32 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface },
  
  inputWrapper: { backgroundColor: '#F8F9FA', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder, padding: 16 },
  addressInput: { fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, minHeight: 60 },
  locationAction: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, marginLeft: 4 },
  locationText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },
  
  orderItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  itemImg: { width: 50, height: 50, borderRadius: 8, backgroundColor: '#F1F3F5' },
  itemName: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  itemQty: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  itemPrice: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },
  
  trustBanner: { marginBottom: 32, borderRadius: radius.xl, overflow: 'hidden' },
  trustGradient: { padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  shieldBox: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  trustTitle: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface },
  trustText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#495057', marginTop: 4, lineHeight: 18 },
  
  priceCard: { backgroundColor: '#FFF', padding: 24, borderRadius: radius.2xl, borderWidth: 1, borderColor: colors.glassBorder, marginBottom: 32 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  priceLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D' },
  priceVal: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  priceDivider: { height: 1, backgroundColor: '#F1F3F5', marginVertical: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  totalVal: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.primary },
  
  notesSection: { marginBottom: 20 },
  notesLabel: { fontFamily: 'Manrope-Bold', fontSize: 14, color: '#6C757D', marginBottom: 12 },
  notesInput: { backgroundColor: '#F8F9FA', borderRadius: radius.lg, padding: 16, fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurface, minHeight: 80 },
  
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder, padding: 24, paddingBottom: Platform.OS === 'ios' ? 44 : 24 },
  confirmBtn: { height: 64, borderRadius: radius.full, overflow: 'hidden', elevation: 8, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  btnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  btnPriceTag: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnPriceText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },
  btnDisabled: { opacity: 0.6 },
})
