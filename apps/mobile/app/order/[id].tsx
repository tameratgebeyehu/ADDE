import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Image } from 'expo-image'
import { useQuery } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, fontSizes, spacing, radius, ORDER_STATUS_CONFIG } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp, FadeInRight, FadeIn, FadeOut } from 'react-native-reanimated'
import QRCode from 'react-native-qrcode-svg'
import { Modal } from 'react-native'
import { BlurView } from 'expo-blur'
import { useEffect } from 'react'

const { width } = Dimensions.get('window')

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)
  const [uploading, setUploading] = useState(false)
  const [isLogisticsQRVisible, setIsLogisticsQRVisible] = useState(false)

  const { data: order, isLoading, refetch } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          stores (id, name, avatar_url, owner_id, is_verified),
          order_items (id, quantity, unit_price, total_price, products (title, images)),
          payment_proofs (id, status, proof_image_url)
        `)
        .eq('id', id)
        .single()

      if (error) throw error
      return data
    },
  })
  
  useEffect(() => {
    if (!id) return
    
    const channel = supabase
      .channel(`order-updates-${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${id}`,
        },
        () => {
          refetch()
        }
      )
      .subscribe()
      
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  const uploadPaymentProof = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      })

      if (result.canceled) return
      setUploading(true)
      const asset = result.assets[0]
      const fileExt = asset.uri.split('.').pop()
      const fileName = `${order!.id}_${Date.now()}.${fileExt}`
      const filePath = `receipts/${fileName}`

      const response = await fetch(asset.uri)
      const blob = await response.blob()
      
      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, blob)

      if (uploadError) throw uploadError

      const { data: publicUrl } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(filePath)

      if (!profile?.id) return
      await supabase.from('payment_proofs').insert({
        order_id: order!.id,
        buyer_id: profile.id,
        proof_image_url: publicUrl.publicUrl,
        amount: order!.total,
        status: 'pending'
      })

      await supabase.from('orders').update({ status: 'payment_submitted' }).eq('id', order!.id)
      Alert.alert('Success', 'Payment proof uploaded.')
      refetch()
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message)
    } finally {
      setUploading(false)
    }
  }
  const openChat = async () => {
    if (!order || !profile) return
    
    const sellerId = order.stores.owner_id
    const buyerId = order.buyer_id

    // 1. Try to find existing conversation for this order
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('order_id', order.id)
      .single()

    if (existing) {
      router.push(`/chat/${existing.id}`)
      return
    }

    // 2. Create new conversation if none exists
    const { data: created, error } = await supabase
      .from('conversations')
      .insert({
        buyer_id: buyerId,
        seller_id: sellerId,
        order_id: order.id,
        last_message: "Order coordination started",
        last_message_at: new Date().toISOString()
      })
      .select('id')
      .single()

    if (error) {
      Alert.alert('Error', 'Could not start chat.')
      return
    }

    router.push(`/chat/${created.id}`)
  }

  if (isLoading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
  if (!order) return null

  const statusConfig = ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG]
  const steps = ['pending', 'payment_submitted', 'confirmed', 'shipped', 'delivered', 'completed']
  const currentStep = steps.indexOf(order.status)

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.substring(0, 8)}</Text>
        <TouchableOpacity onPress={() => refetch()}>
          <Feather name="refresh-cw" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Visual Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.stepsRow}>
            {steps.map((s, i) => (
              <View key={s} style={styles.stepWrapper}>
                <View style={[styles.stepCircle, i <= currentStep && styles.stepCircleActive]}>
                  {i < currentStep ? (
                    <Feather name="check" size={12} color="#FFF" />
                  ) : (
                    <View style={[styles.stepDot, i === currentStep && styles.stepDotActive]} />
                  )}
                </View>
                {i < steps.length - 1 && (
                  <View style={[styles.stepLine, i < currentStep && styles.stepLineActive]} />
                )}
              </View>
            ))}
          </View>
          <View style={styles.statusBanner}>
            <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
            <Text style={styles.statusSubtext}>Last update: {new Date(order.updated_at || order.created_at).toLocaleDateString()}</Text>
          </View>
        </View>

        {/* Handshake QR Card (Priority) */}
        {(order.status === 'confirmed' || order.status === 'shipped') && (
          <Animated.View entering={FadeInUp} style={styles.handshakeCard}>
            <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.handshakeGradient}>
              <View style={styles.handshakeHeader}>
                <View style={styles.qrIconBox}>
                  <Feather name="maximize" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.handshakeTitle}>Secure Handshake Exchange</Text>
                  <Text style={styles.handshakeSubtitle}>Scan QR code at pickup to release funds</Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.qrActionBtn}
                onPress={() => router.push(profile?.id === order.buyer_id ? `/orders/${order.id}/handshake` : `/orders/scan-handshake`)}
              >
                <Text style={styles.qrActionText}>
                  {profile?.id === order.buyer_id ? "Show My QR Code" : "Scan Buyer's QR"}
                </Text>
                <Feather name="arrow-right" size={18} color={colors.primary} />
              </TouchableOpacity>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Action: Payment Required */}
        {order.status === 'pending' && profile?.id === order.buyer_id && (
          <View style={styles.paymentCard}>
            <View style={styles.paymentHeader}>
              <Feather name="credit-card" size={20} color={colors.primary} />
              <Text style={styles.paymentTitle}>Payment Required</Text>
            </View>
            <Text style={styles.paymentText}>To confirm this order, please transfer the total amount to the seller.</Text>
            <TouchableOpacity style={styles.payNowBtn} onPress={uploadPaymentProof}>
              <Text style={styles.payNowText}>Upload Payment Receipt</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Store Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Sold by</Text>
          <View style={styles.storeRow}>
            <Image source={{ uri: order.stores.avatar_url }} style={styles.storeAvatar} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={styles.storeName}>{order.stores.name}</Text>
                {order.stores.is_verified && <Feather name="check-circle" size={14} color={colors.primary} />}
              </View>
              <Text style={styles.storeMeta}>Verified Merchant</Text>
            </View>
            <TouchableOpacity style={styles.chatIconBtn} onPress={openChat}>
              <Feather name="message-square" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Order Items */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Order Items</Text>
          {order.order_items.map((item: any) => (
            <View key={item.id} style={styles.itemRow}>
              <Image source={{ uri: item.products.images?.[0] }} style={styles.itemImage} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle} numberOfLines={1}>{item.products.title}</Text>
                <Text style={styles.itemQty}>{item.quantity} Unit(s)</Text>
              </View>
              <Text style={styles.itemPrice}>ETB {item.total_price.toLocaleString()}</Text>
            </View>
          ))}
          <View style={styles.priceDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal</Text>
            <Text style={styles.priceValue}>ETB {order.subtotal.toLocaleString()}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery</Text>
            <Text style={styles.priceValue}>ETB {order.delivery_fee.toLocaleString()}</Text>
          </View>
          <View style={[styles.priceRow, { marginTop: 8 }]}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>ETB {order.total.toLocaleString()}</Text>
          </View>
        </View>

        {/* Live Courier Tracking */}
        {(order.status === 'shipped' || order.status === 'delivered') && (
          <Animated.View entering={FadeInUp} style={styles.trackingEntryCard}>
            <View style={styles.trackingHeader}>
              <View style={styles.trackingIconBg}>
                <Feather name="map" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.trackingTitle}>Live Order Tracking</Text>
                <Text style={styles.trackingSubtitle}>Courier is currently en route to your location</Text>
              </View>
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>
            
            <View style={styles.trackingInfo}>
              <View>
                <Text style={styles.trackingLabel}>ESTIMATED ARRIVAL</Text>
                <Text style={styles.trackingValue}>15 - 25 Mins</Text>
              </View>
              <TouchableOpacity 
                style={styles.trackDetailsBtn}
                onPress={() => router.push(`/order/tracking?id=${order.id}`)}
              >
                <Text style={styles.trackDetailsText}>Open Map</Text>
                <Feather name="arrow-right" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* Delivery Address */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Delivery Address</Text>
          <View style={styles.addressRow}>
            <Feather name="map-pin" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.addressText}>{order.delivery_address}</Text>
          </View>
        </View>

        {/* Logistics QR Pass Section */}
        <Animated.View entering={FadeInUp} style={styles.logisticsQRCard}>
           <View style={styles.logisticsQRHeader}>
              <View style={styles.qrIconBg}>
                 <Feather name="truck" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                 <Text style={styles.logisticsQRTitle}>Hub Check-in Pass</Text>
                 <Text style={styles.logisticsQRSubtitle}>Present this to the courier at regional hubs</Text>
              </View>
              <TouchableOpacity 
                style={styles.showQRBtn}
                onPress={() => setIsLogisticsQRVisible(true)}
              >
                 <Feather name="maximize" size={20} color={colors.primary} />
              </TouchableOpacity>
           </View>
        </Animated.View>

        {/* Support */}
        <TouchableOpacity 
          style={styles.disputeBtn} 
          onPress={() => router.push(`/orders/${order.id}/dispute`)}
        >
          <Feather name="alert-circle" size={18} color="#E03131" />
          <Text style={[styles.disputeText, { color: '#E03131' }]}>Report an issue / File a Dispute</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Logistics QR Modal */}
      <Modal
        visible={isLogisticsQRVisible}
        transparent
        animationType="fade"
      >
        <BlurView intensity={90} tint="dark" style={styles.modalOverlay}>
           <Animated.View entering={FadeIn} style={styles.qrModalContent}>
              <View style={styles.qrModalHeader}>
                 <Text style={styles.qrModalTitle}>Logistics ID</Text>
                 <TouchableOpacity onPress={() => setIsLogisticsQRVisible(false)} style={styles.qrModalClose}>
                    <Feather name="x" size={20} color="#FFF" />
                 </TouchableOpacity>
              </View>
              
              <View style={styles.qrContainer}>
                 <View style={styles.qrFrame}>
                    <QRCode
                      value={`ADDE-${order.id}`}
                      size={200}
                      color="#000"
                      backgroundColor="#FFF"
                    />
                 </View>
                 <Text style={styles.qrOrderText}>ADDE-{order.id.slice(0, 12).toUpperCase()}</Text>
              </View>

              <View style={styles.qrInstructions}>
                 <Feather name="info" size={16} color="rgba(255,255,255,0.6)" />
                 <Text style={styles.qrInfoText}>Hub operators will scan this to confirm receipt and sorting of your parcel.</Text>
              </View>

              <TouchableOpacity 
                onPress={() => setIsLogisticsQRVisible(false)}
                style={styles.doneBtn}
              >
                 <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
           </Animated.View>
        </BlurView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FFF' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  
  scrollContent: { padding: 20, paddingBottom: 60 },

  progressContainer: { backgroundColor: '#FFF', padding: 20, borderRadius: radius.xl, marginBottom: 20, borderWidth: 1, borderColor: colors.glassBorder },
  stepsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  stepWrapper: { flexDirection: 'row', alignItems: 'center' },
  stepCircle: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { backgroundColor: colors.primary },
  stepDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ADB5BD' },
  stepDotActive: { backgroundColor: '#FFF' },
  stepLine: { width: width * 0.08, height: 2, backgroundColor: '#E9ECEF' },
  stepLineActive: { backgroundColor: colors.primary },
  
  statusBanner: { alignItems: 'center' },
  statusText: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, textTransform: 'capitalize' },
  statusSubtext: { fontFamily: 'Inter-Regular', fontSize: 13, color: colors.onSurfaceVariant, marginTop: 4 },

  handshakeCard: { borderRadius: radius.xl, overflow: 'hidden', marginBottom: 20, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  handshakeGradient: { padding: 24 },
  handshakeHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  qrIconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  handshakeTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  handshakeSubtitle: { fontFamily: 'Inter-Regular', fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  qrActionBtn: { backgroundColor: '#FFF', height: 56, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  qrActionText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.primary },

  paymentCard: { backgroundColor: colors.primary + '10', padding: 24, borderRadius: radius.xl, marginBottom: 20, borderWidth: 1, borderColor: colors.primary + '20' },
  paymentHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  paymentTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  paymentText: { fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant, lineHeight: 20, marginBottom: 20 },
  payNowBtn: { backgroundColor: colors.primary, height: 50, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  payNowText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },

  sectionCard: { backgroundColor: '#FFF', padding: 20, borderRadius: radius.xl, marginBottom: 16, borderWidth: 1, borderColor: colors.glassBorder },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 },
  storeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  storeAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F3F5' },
  storeName: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  storeMeta: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  chatIconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  itemImage: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#F1F3F5' },
  itemTitle: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface },
  itemQty: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  itemPrice: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  
  priceDivider: { height: 1, backgroundColor: '#F1F3F5', marginVertical: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  priceLabel: { fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant },
  priceValue: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  totalLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  totalValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: colors.primary },

  addressRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  addressText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface, lineHeight: 22 },
  
  trackingEntryCard: { backgroundColor: '#FFF', padding: 20, borderRadius: radius.xl, marginBottom: 16, borderWidth: 1, borderColor: colors.glassBorder },
  trackingHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  trackingIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  trackingTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  trackingSubtitle: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  trackingInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F3F5' },
  trackingLabel: { fontFamily: 'Inter-Black', fontSize: 9, color: '#ADB5BD', letterSpacing: 1 },
  trackingValue: { fontFamily: 'Manrope-Bold', fontSize: 15, color: colors.onSurface, marginTop: 2 },
  liveIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EBFBEE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#40C057' },
  liveText: { fontFamily: 'Inter-Black', fontSize: 10, color: '#40C057', letterSpacing: 0.5 },
  trackDetailsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trackDetailsText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },

  disputeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  disputeText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },

  // Logistics QR Card
  logisticsQRCard: { backgroundColor: '#FFF', padding: 20, borderRadius: radius.xl, marginBottom: 16, borderWidth: 1, borderColor: colors.glassBorder },
  logisticsQRHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qrIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  logisticsQRTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  logisticsQRSubtitle: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  showQRBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },

  // QR Modal
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  qrModalContent: { width: '100%', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 32, padding: 32, borderWidht: 1, borderColor: 'rgba(255,255,255,0.1)' },
  qrModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  qrModalTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF' },
  qrModalClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  qrContainer: { alignItems: 'center', marginBottom: 32 },
  qrFrame: { padding: 20, backgroundColor: '#FFF', borderRadius: 24, marginBottom: 16 },
  qrOrderText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary, letterSpacing: 1 },
  qrInstructions: { flexDirection: 'row', gap: 12, backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, marginBottom: 24 },
  qrInfoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.6)', lineHeight: 18 },
  doneBtn: { backgroundColor: colors.primary, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doneBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
