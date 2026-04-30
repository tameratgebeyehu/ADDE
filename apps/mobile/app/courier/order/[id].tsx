import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing } from '@adde/ui'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import Animated, { FadeInUp } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'

export default function CourierOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchOrder()
  }, [id])

  const fetchOrder = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, stores(name, location_lat, location_lng), profiles:buyer_id(display_name, phone)')
      .eq('id', id)
      .single()
    setOrder(data)
    setLoading(false)
  }

  const updateStatus = async (status: string) => {
    setUpdating(true)
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
      
      if (error) throw error
      Alert.alert('Success', `Order marked as ${status.replace('_', ' ')}.`)
      fetchOrder()
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setUpdating(false)
    }
  }

  const takeProofOfDelivery = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    })

    if (!result.canceled) {
      // In a real app, upload to Supabase storage and link to order
      updateStatus('delivered')
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
  if (!order) return null

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Assignment Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Hero */}
        <Animated.View entering={FadeInUp} style={styles.statusHero}>
           <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.heroGradient}>
              <View style={styles.heroHeader}>
                 <Text style={styles.heroLabel}>CURRENT STATUS</Text>
                 <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
                 </View>
              </View>
              <Text style={styles.heroInstruction}>
                {order.status === 'confirmed' ? 'Head to the store for pickup' : 
                 order.status === 'shipped' ? 'Order is in transit to buyer' : 
                 'Delivery completed'}
              </Text>
           </LinearGradient>
        </Animated.View>

        {/* Store Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pickup Location</Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
               <View style={styles.iconBg}>
                  <Feather name="shopping-bag" size={20} color={colors.primary} />
               </View>
               <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{order.stores?.name}</Text>
                  <Text style={styles.cardSub}>{order.stores?.location_name || 'Bole, Addis Ababa'}</Text>
               </View>
               <TouchableOpacity style={styles.actionBtn}>
                  <Feather name="navigation" size={20} color={colors.primary} />
               </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Buyer Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Delivery Destination</Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
               <View style={[styles.iconBg, { backgroundColor: '#E7F5FF' }]}>
                  <Feather name="user" size={20} color="#228BE6" />
               </View>
               <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{order.profiles?.display_name}</Text>
                  <Text style={styles.cardSub}>{order.delivery_address}</Text>
               </View>
               <TouchableOpacity 
                 style={[styles.actionBtn, { backgroundColor: '#E7F5FF' }]}
                 onPress={() => Linking.openURL(`tel:${order.profiles?.phone}`)}
               >
                  <Feather name="phone" size={20} color="#228BE6" />
               </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Action Button Area */}
        <View style={styles.actionArea}>
          {order.status === 'confirmed' && (
            <TouchableOpacity 
              style={styles.primaryBtn} 
              onPress={() => updateStatus('shipped')}
              disabled={updating}
            >
              {updating ? <ActivityIndicator color="#FFF" /> : (
                <>
                  <Text style={styles.btnText}>Confirm Pickup</Text>
                  <Feather name="package" size={20} color="#FFF" />
                </>
              )}
            </TouchableOpacity>
          )}

          {order.status === 'shipped' && (
            <View style={{ gap: 12 }}>
               <TouchableOpacity 
                 style={styles.handshakeBtn}
                 onPress={() => router.push('/orders/scan-handshake')}
               >
                  <Feather name="maximize" size={20} color={colors.primary} />
                  <Text style={styles.handshakeText}>Perform Secure Handshake</Text>
               </TouchableOpacity>

               <TouchableOpacity 
                 style={styles.primaryBtn} 
                 onPress={takeProofOfDelivery}
                 disabled={updating}
               >
                 {updating ? <ActivityIndicator color="#FFF" /> : (
                   <>
                     <Text style={styles.btnText}>Mark as Delivered</Text>
                     <Feather name="check-circle" size={20} color="#FFF" />
                   </>
                 )}
               </TouchableOpacity>
            </View>
          )}

          {order.status === 'delivered' && (
            <View style={styles.successBox}>
               <Feather name="check-circle" size={32} color="#0CA678" />
               <Text style={styles.successText}>This delivery is complete.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },

  scrollContent: { padding: 20 },
  statusHero: { borderRadius: 28, overflow: 'hidden', marginBottom: 32, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
  heroGradient: { padding: 24 },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heroLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: 'rgba(255,255,255,0.6)', letterSpacing: 1 },
  statusBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#FFF' },
  heroInstruction: { fontFamily: 'Manrope-Bold', fontSize: 20, color: '#FFF', lineHeight: 28 },

  section: { marginBottom: 24 },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, marginLeft: 4 },
  card: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#F1F3F5' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBg: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  cardSub: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 },
  actionBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },

  actionArea: { marginTop: 12 },
  primaryBtn: { backgroundColor: colors.primary, height: 64, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, shadowColor: colors.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 8 },
  btnText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  
  handshakeBtn: { backgroundColor: '#FFF', height: 64, borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderWidth: 2, borderColor: colors.primary, marginBottom: 4 },
  handshakeText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.primary },

  successBox: { alignItems: 'center', gap: 12, padding: 40 },
  successText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#0CA678' }
})
