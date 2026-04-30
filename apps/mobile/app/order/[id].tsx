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
import Animated, { FadeInUp, FadeInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)
  const [uploading, setUploading] = useState(false)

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
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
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

      await supabase.from('payment_proofs').insert({
        order_id: order!.id,
        buyer_id: profile!.id,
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
                onPress={() => router.push(profile?.id === order.buyer_id ? `/handshake/generate?orderId=${order.id}` : `/handshake/scan?orderId=${order.id}`)}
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
            <TouchableOpacity style={styles.chatIconBtn} onPress={() => router.push(`/chat/${order.id}`)}>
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

        {/* Delivery Address */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Delivery Address</Text>
          <View style={styles.addressRow}>
            <Feather name="map-pin" size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.addressText}>{order.delivery_address}</Text>
          </View>
        </View>

        {/* Support */}
        <TouchableOpacity style={styles.disputeBtn} onPress={() => Alert.alert('Help', 'Contacting support...')}>
          <Feather name="help-circle" size={18} color={colors.onSurfaceVariant} />
          <Text style={styles.disputeText}>Need help with this order?</Text>
        </TouchableOpacity>

      </ScrollView>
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

  disputeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  disputeText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant },
})
