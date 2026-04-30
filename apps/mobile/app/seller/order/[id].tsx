import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native'
import { useState, useEffect } from 'react'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import Animated, { FadeInDown } from 'react-native-reanimated'

export default function SellerOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadOrder() {
      const { data } = await supabase
        .from('orders')
        .select(`
          *,
          buyer:profiles!buyer_id (display_name, phone, avatar_url),
          items:order_items (
            id,
            quantity,
            unit_price,
            product:product_id (title, images)
          )
        `)
        .eq('id', id)
        .single()
      
      setOrder(data)
      setLoading(false)
    }
    loadOrder()
  }, [id])

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
  if (!order) return <View style={styles.centered}><Text>Order not found</Text></View>

  return (
    <View style={styles.container}>
      <BlurView intensity={30} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <TouchableOpacity style={styles.chatBtn} onPress={() => router.push(`/orders/${id}/chat`)}>
          <Feather name="message-square" size={20} color={colors.primary} />
          <View style={styles.badgeDot} />
        </TouchableOpacity>
      </BlurView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Status Header */}
        <Animated.View entering={FadeInDown} style={styles.statusCard}>
          <View style={styles.statusRow}>
             <View style={[styles.statusIcon, { backgroundColor: colors.primary + '10' }]}>
                <Feather name="package" size={24} color={colors.primary} />
             </View>
             <View style={{ flex: 1 }}>
                <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
                <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
             </View>
             <Text style={styles.totalText}>ETB {order.total.toLocaleString()}</Text>
          </View>
        </Animated.View>

        {/* Buyer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <View style={styles.infoCard}>
            <View style={styles.avatar}>
               <Feather name="user" size={20} color={colors.onSurfaceVariant} />
            </View>
            <View style={{ flex: 1 }}>
               <Text style={styles.infoName}>{order.buyer?.display_name || 'Guest User'}</Text>
               <Text style={styles.infoSub}>{order.buyer?.phone || 'No phone number'}</Text>
            </View>
            <TouchableOpacity style={styles.callBtn}>
               <Feather name="phone" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Order Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items ({order.items?.length})</Text>
          {order.items?.map((item: any) => (
            <View key={item.id} style={styles.itemCard}>
               <Image source={{ uri: item.product?.images?.[0] }} style={styles.itemImage} />
               <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.product?.title}</Text>
                  <Text style={styles.itemMeta}>Qty: {item.quantity} • ETB {item.unit_price.toLocaleString()}</Text>
               </View>
               <Text style={styles.itemTotal}>ETB {(item.quantity * item.unit_price).toLocaleString()}</Text>
            </View>
          ))}
        </View>

        {/* Delivery Timeline (Mirroring Web) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fulfillment Timeline</Text>
          <View style={styles.timeline}>
             {['pending', 'confirmed', 'shipped', 'delivered'].map((s, i) => {
               const active = ['pending', 'confirmed', 'shipped', 'delivered'].indexOf(order.status) >= i;
               return (
                 <View key={s} style={styles.timelineItem}>
                    <View style={[styles.timelineDot, active && { backgroundColor: colors.primary }]} />
                    {i < 3 && <View style={[styles.timelineLine, active && { backgroundColor: colors.primary }]} />}
                    <Text style={[styles.timelineText, active && { color: colors.onSurface, fontFamily: 'Inter-Bold' }]}>
                      {s.toUpperCase()}
                    </Text>
                 </View>
               )
             })}
          </View>
        </View>
      </ScrollView>

      {/* Action Footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn}>
           <Text style={styles.primaryBtnText}>Confirm Shipment</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F3F5', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  chatBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error, borderWidth: 2, borderColor: '#FFF' },

  scrollContent: { padding: 20, paddingBottom: 100 },
  statusCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 24, marginBottom: 24, elevation: 4, shadowOpacity: 0.05 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  statusIcon: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  orderId: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant },
  statusText: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: colors.onSurface, marginTop: 2 },
  totalText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.primary },

  section: { marginBottom: 32 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  infoCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center' },
  infoName: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  infoSub: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  callBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },

  itemCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12, backgroundColor: '#FFF', padding: 12, borderRadius: 16 },
  itemImage: { width: 50, height: 50, borderRadius: 12, backgroundColor: '#F1F3F5' },
  itemTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },
  itemMeta: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  itemTotal: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurface },

  timeline: { paddingLeft: 12 },
  timelineItem: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#DEE2E6' },
  timelineLine: { position: 'absolute', top: 12, left: 5.5, width: 1, height: 20, backgroundColor: '#DEE2E6' },
  timelineText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD' },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#F1F3F5' },
  primaryBtn: { backgroundColor: colors.onSurface, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }
})
