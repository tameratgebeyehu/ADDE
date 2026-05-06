import { useState, useEffect } from 'react'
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
import AuthPromptSheet from '@/components/AuthPromptSheet'

const { width } = Dimensions.get('window')

export default function CheckoutScreen() {
  const { items, getTotal, clearCart } = useCartStore()
  const { profile, isAuthenticated } = useAuthStore()
  const [authSheetVisible, setAuthSheetVisible] = useState(!isAuthenticated)


  const [address, setAddress] = useState<any>(null)
  const [savedAddresses, setSavedAddresses] = useState<any[]>([])
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [walletId, setWalletId] = useState<string | null>(null)
  const [regions, setRegions] = useState<any[]>([])
  const [proStores, setProStores] = useState<Set<string>>(new Set())
  const [storeOwners, setStoreOwners] = useState<Record<string, string>>({})
  const [selectedRegion, setSelectedRegion] = useState<any>(null)
  const [loadingAddresses, setLoadingAddresses] = useState(true)
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express' | 'pickup'>('standard')

  const SHIPPING_METHODS = [
    { id: 'standard', label: 'Standard', icon: 'truck', desc: '3-5 Business Days', fee: 0 },
    { id: 'express', label: 'Express', icon: 'zap', desc: 'Same Day / 24h', fee: 150 },
    { id: 'pickup', label: 'Pickup', icon: 'package', desc: 'In-store collection', fee: -50 },
  ]

  const subtotal = getTotal()
  const zoneFee = selectedRegion ? Number(selectedRegion.base_fee) : 0
  const methodSurcharge = SHIPPING_METHODS.find(m => m.id === shippingMethod)?.fee || 0
  const deliveryFee = Math.max(0, zoneFee + methodSurcharge)
  
  // Pro Member Savings (Waive Platform Fee)
  const platformFee = profile?.is_pro ? 0 : 25
  const proDiscount = profile?.is_pro ? 25 : 0
  const total = subtotal + deliveryFee + platformFee

  const loadData = async () => {
    if (!profile?.id) return
    
    // Load Wallet
    const { data: walletData } = await supabase.from('wallets').select('id, available_balance').eq('user_id', profile.id).single()
    if (walletData) {
      setWalletId(walletData.id)
      setWalletBalance(walletData.available_balance || 0)
    }

    // Load Shipping Zones
    const { data: regionData } = await supabase.from('shipping_zones').select('*').eq('is_active', true)
    if (regionData) {
      setRegions(regionData)
    }

    // Load Addresses
    setLoadingAddresses(true)
    const { data: addrData } = await supabase.from('addresses').select('*').eq('user_id', profile.id)
    if (addrData) {
      setSavedAddresses(addrData)
      const defaultAddr = addrData.find(a => a.is_default) || addrData[0]
      if (defaultAddr) {
        setAddress(defaultAddr)
        // Auto-select region from address
        if (regionData) {
          const region = regionData.find(r => r.id === defaultAddr.region_id)
          if (region) setSelectedRegion(region)
        }
      }
    }
    setLoadingAddresses(false)

    // Load Pro Status for Stores
    const storeIds = Array.from(new Set(items.map(i => i.storeId)))
    if (storeIds.length > 0) {
      const { data: stores } = await supabase
        .from('stores')
        .select('id, owner_id, profiles:owner_id(is_pro)')
        .in('id', storeIds)
      
      const proSet = new Set<string>()
      const ownerMap: Record<string, string> = {}
      stores?.forEach((s: any) => {
        ownerMap[s.id] = s.owner_id
        if (s.profiles?.is_pro) proSet.add(s.id)
      })
      setStoreOwners(ownerMap)
      setProStores(proSet)
    }
  }

  useEffect(() => { loadData() }, [profile])

  const handleCheckout = async () => {
    if (!address) {
      Alert.alert('Required', 'Please select a delivery address.')
      return
    }

    if (walletBalance === null || walletId === null) {
      Alert.alert('Loading', 'Please wait while we check your wallet balance.')
      return
    }

    if (walletBalance < total) {
      Alert.alert('Insufficient Funds', 'You do not have enough funds in your ADDE Wallet. Please top up your wallet to proceed.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Top Up', onPress: () => router.push('/wallet/topup') }
      ])
      return
    }

    setIsSubmitting(true)
    try {
      // 1. Group Orders by Store
      const groups = items.reduce((acc, item) => {
        if (!acc[item.storeId]) acc[item.storeId] = []
        acc[item.storeId].push(item)
        return acc
      }, {} as Record<string, typeof items>)

      const storeCount = Object.keys(groups).length

      if (!profile?.id) return
      for (const [storeId, storeItems] of Object.entries(groups)) {
        const storeSubtotal = storeItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
        const feeShare = Math.floor(deliveryFee / storeCount)

        // Status is 'confirmed' because payment is held in escrow
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .insert({
            buyer_id: profile.id,
            store_id: storeId,
            shipping_zone_id: selectedRegion?.id,
            subtotal: storeSubtotal,
            shipping_fee: feeShare,
            total: storeSubtotal + feeShare,
            delivery_address: address.full_address,
            notes: notes.trim(),
            status: 'confirmed'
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

        // Create Secure Escrow
        const sellerId = storeOwners[storeId]
        if (!sellerId) throw new Error('Seller information missing')

        const { error: escrowError } = await supabase.rpc('create_escrow', {
          p_order_id: orderData.id,
          p_seller_id: sellerId,
          p_amount: storeSubtotal + feeShare
        })

        if (escrowError) throw escrowError
      }

      clearCart()
      router.replace('/(tabs)/orders')
      Alert.alert('Payment Successful!', 'Your payment is held in secure escrow. Please generate your pickup QR when meeting the seller.')
    } catch (error: any) {
      Alert.alert('Checkout Failed', error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Auth gate — guests who reach checkout see this prompt */}
      <AuthPromptSheet
        visible={authSheetVisible}
        onClose={() => { setAuthSheetVisible(false); router.back() }}
        action="place an order"
        returnTo="/checkout"
      />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown} style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconBox}>
              <Feather name="map-pin" size={18} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
            <TouchableOpacity style={styles.editBtn} onPress={() => router.push('/checkout/addresses')}>
              <Text style={styles.editBtnText}>Manage</Text>
            </TouchableOpacity>
          </View>
          
          {loadingAddresses ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : savedAddresses.length === 0 ? (
            <TouchableOpacity style={styles.emptyAddressBox} onPress={() => router.push('/checkout/addresses')}>
              <Feather name="plus" size={20} color={colors.primary} />
              <Text style={styles.emptyAddressText}>Add Delivery Address</Text>
            </TouchableOpacity>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.addressScroll}>
              {savedAddresses.map(addr => (
                <TouchableOpacity
                  key={addr.id}
                  style={[styles.addressChip, address?.id === addr.id && styles.addressChipActive]}
                  onPress={() => {
                    setAddress(addr)
                    const region = regions.find(r => r.id === addr.region_id)
                    if (region) setSelectedRegion(region)
                  }}
                >
                  <View style={styles.chipHeader}>
                    <Text style={[styles.chipLabel, address?.id === addr.id && styles.chipTextActive]}>{addr.label}</Text>
                    {address?.id === addr.id && <Feather name="check-circle" size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.chipText, address?.id === addr.id && styles.chipTextActive]} numberOfLines={1}>{addr.full_address}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {selectedRegion && (
            <View style={styles.regionInfo}>
              <Feather name="info" size={12} color="#6C757D" />
              <Text style={styles.regionInfoText}>
                {selectedRegion.name} Zone • Base Rate ETB {selectedRegion.base_fee}
              </Text>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconBox}>
              <Feather name="truck" size={18} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Shipping Method</Text>
          </View>
          
          <View style={styles.methodGrid}>
            {SHIPPING_METHODS.map((method) => {
              const isActive = shippingMethod === method.id
              return (
                <TouchableOpacity
                  key={method.id}
                  style={[styles.methodCard, isActive && styles.methodCardActive]}
                  onPress={() => setShippingMethod(method.id as any)}
                >
                  <View style={[styles.methodIcon, isActive && { backgroundColor: '#FFF' }]}>
                    <Feather name={method.icon as any} size={18} color={isActive ? colors.primary : '#ADB5BD'} />
                  </View>
                  <Text style={[styles.methodLabel, isActive && { color: '#FFF' }]}>{method.label}</Text>
                  <Text style={[styles.methodDesc, isActive && { color: 'rgba(255,255,255,0.8)' }]}>{method.desc}</Text>
                  {method.fee !== 0 && (
                    <Text style={[styles.methodFee, isActive && { color: '#FFF' }]}>
                      {method.fee > 0 ? `+ETB ${method.fee}` : `-ETB ${Math.abs(method.fee)}`}
                    </Text>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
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
              <View>
                <Image source={{ uri: item.product.images?.[0] }} style={styles.itemImg} />
                {proStores.has(item.storeId) && (
                  <View style={styles.proBadgeMini}>
                    <Feather name="shield" size={8} color="#FFF" />
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemName} numberOfLines={1}>{item.product.title}</Text>
                  {proStores.has(item.storeId) && (
                    <View style={styles.proLabel}>
                      <Text style={styles.proLabelText}>PRO</Text>
                    </View>
                  )}
                </View>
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
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Platform Fee</Text>
            <Text style={[styles.priceVal, profile?.is_pro && { textDecorationLine: 'line-through', opacity: 0.5 }]}>
              ETB 25
            </Text>
          </View>
          {profile?.is_pro && (
            <View style={styles.priceRow}>
              <Text style={[styles.priceLabel, { color: colors.primary, fontWeight: 'bold' }]}>Pro Member Discount</Text>
              <Text style={[styles.priceVal, { color: colors.primary }]}>-ETB 25</Text>
            </View>
          )}
          <View style={styles.priceDivider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalVal}>ETB {total.toLocaleString()}</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Your Wallet Balance</Text>
            {walletBalance === null ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[styles.priceVal, walletBalance < total ? { color: colors.error } : { color: '#40C057' }]}>
                ETB {walletBalance.toLocaleString()}
              </Text>
            )}
          </View>
        </View>

        {profile?.is_pro && (
          <Animated.View entering={FadeInDown.delay(400)} style={styles.proSavingsBanner}>
             <Feather name="zap" size={16} color="#FFF" />
             <Text style={styles.proSavingsText}>You saved ETB 25 with your ADDE Pro membership!</Text>
          </Animated.View>
        )}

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
  sectionTitle: { flex: 1, fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface },
  editBtn: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.primary + '10' },
  editBtnText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary },

  emptyAddressBox: { height: 60, borderRadius: radius.xl, borderStyle: 'dashed', borderWidth: 2, borderColor: colors.primary + '30', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  emptyAddressText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  
  addressScroll: { marginHorizontal: -4 },
  addressChip: { width: 180, backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 16, marginRight: 12, borderWidth: 1, borderColor: colors.glassBorder },
  addressChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  chipLabel: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface },
  chipText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },
  chipTextActive: { color: '#FFF' },

  regionInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, marginLeft: 4 },
  regionInfoText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D' },

  methodGrid: { flexDirection: 'row', gap: 10 },
  methodCard: { flex: 1, backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 14, borderWidth: 1, borderColor: colors.glassBorder },
  methodCardActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  methodIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', marginBottom: 10, elevation: 1 },
  methodLabel: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface, marginBottom: 2 },
  methodDesc: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#ADB5BD' },
  methodFee: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.primary, marginTop: 6 },
  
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
  
  priceCard: { backgroundColor: '#FFF', padding: 24, borderRadius: radius['2xl'], borderWidth: 1, borderColor: colors.glassBorder, marginBottom: 32 },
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

  proBadgeMini: { position: 'absolute', bottom: -2, right: -2, backgroundColor: colors.primary, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF' },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  proLabel: { backgroundColor: colors.primary + '15', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 },
  proLabelText: { fontSize: 8, fontFamily: 'Inter-Black', color: colors.primary },
  
  proSavingsBanner: { backgroundColor: colors.primary, padding: 12, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 32 },
  proSavingsText: { color: '#FFF', fontFamily: 'Inter-Bold', fontSize: 12 },
})
