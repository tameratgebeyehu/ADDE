import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Linking, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing } from '@adde/ui'
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withRepeat, withSequence } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'
import Svg, { Circle, Path, Line, Defs, LinearGradient, Stop } from 'react-native-svg'

const { width, height } = Dimensions.get('window')

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [order, setOrder] = useState<any>(null)
  const [courier, setCourier] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Animation values for the "Tactical HUD"
  const scanCircleScale = useSharedValue(1)
  const courierPos = { x: useSharedValue(width * 0.3), y: useSharedValue(height * 0.4) }

  useEffect(() => {
    fetchOrderDetails()
    
    // Pulse animation for the courier node
    scanCircleScale.value = withRepeat(
      withSequence(
        withSpring(1.2, { damping: 2 }),
        withSpring(1, { damping: 2 })
      ),
      -1,
      true
    )

    // Real-time tracking subscription
    const channel = supabase
      .channel(`tracking-${id}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'courier_profiles' 
      }, (payload) => {
        if (payload.new.id === courier?.id) {
          // Simulate movement in the HUD view
          // In a real app, we'd calculate projection from Lat/Lng
          courierPos.x.value = withSpring(width * (0.3 + Math.random() * 0.4))
          courierPos.y.value = withSpring(height * (0.4 + Math.random() * 0.2))
        }
      })
      .subscribe()

    return () => { channel.unsubscribe() }
  }, [id, courier?.id])

  const fetchOrderDetails = async () => {
    const { data: orderData } = await supabase
      .from('orders')
      .select('*, stores(name)')
      .eq('id', id)
      .single()
    
    if (orderData?.assigned_courier_id) {
      const { data: courierData } = await supabase
        .from('courier_profiles')
        .select('*, profiles:id(display_name, avatar_url, phone)')
        .eq('id', orderData.assigned_courier_id)
        .single()
      setCourier(courierData)
    }
    setOrder(orderData)
    setLoading(false)
  }

  const animatedCourierStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: courierPos.x.value },
      { translateY: courierPos.y.value },
      { scale: scanCircleScale.value }
    ]
  }))

  const callCourier = () => {
    if (courier?.profiles?.phone) {
      Linking.openURL(`tel:${courier.profiles.phone}`)
    }
  }

  return (
    <View style={styles.container}>
      {/* Tactical HUD Map Background */}
      <View style={styles.mapContainer}>
        <Svg height={height} width={width} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#0A0A0A" stopOpacity="1" />
              <Stop offset="1" stopColor="#1A1A1A" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${width},0 L${width},${height} L0,${height} Z`}
            fill="url(#grad)"
          />
          {/* Grid lines for HUD feel */}
          {Array.from({ length: 10 }).map((_, i) => (
            <Line 
              key={`h-${i}`}
              x1="0" y1={i * (height / 10)} 
              x2={width} y2={i * (height / 10)} 
              stroke="rgba(255,255,255,0.05)" 
              strokeWidth="1" 
            />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <Line 
              key={`v-${i}`}
              x1={i * (width / 6)} y1="0" 
              x2={i * (width / 6)} y2={height} 
              stroke="rgba(255,255,255,0.05)" 
              strokeWidth="1" 
            />
          ))}
          
          {/* Connection Line */}
          <Line 
             x1={width * 0.8} y1={height * 0.2}
             x2={width * 0.4} y2={height * 0.5}
             stroke={colors.primary}
             strokeWidth="2"
             strokeDasharray="5,5"
             opacity="0.3"
          />

          {/* Delivery Target */}
          <Circle cx={width * 0.8} cy={height * 0.2} r="40" fill={colors.primary + '10'} />
          <Circle cx={width * 0.8} cy={height * 0.2} r="5" fill={colors.primary} />
        </Svg>

        <Animated.View style={[styles.courierNode, animatedCourierStyle]}>
          <View style={styles.courierPulse} />
          <View style={styles.courierDot} />
        </Animated.View>
      </View>

      {/* Top Header Overlays */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="x" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.statusBadge}>
           <View style={styles.liveDot} />
           <Text style={styles.statusText}>EN ROUTE</Text>
        </View>
      </View>

      {/* Bottom Info Card */}
      <BlurView intensity={80} tint="dark" style={styles.bottomCard}>
        <View style={styles.cardHeader}>
          <View style={styles.courierInfo}>
            <View style={styles.avatarContainer}>
              <Feather name="truck" size={24} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.courierName}>{courier?.profiles?.display_name || 'Assigning Courier...'}</Text>
              <Text style={styles.vehicleText}>{courier?.vehicle_type || 'Eco-Delivery'} • ★ {courier?.rating || '5.0'}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.callBtn} onPress={callCourier}>
            <Feather name="phone" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.progressSection}>
           <View style={styles.etaBox}>
              <Text style={styles.etaLabel}>ESTIMATED ARRIVAL</Text>
              <Text style={styles.etaValue}>12 - 18 MINS</Text>
           </View>
           <View style={styles.divider} />
           <View style={styles.locationBox}>
              <Text style={styles.etaLabel}>DESTINATION</Text>
              <Text style={styles.locationValue} numberOfLines={1}>{order?.delivery_address || 'Your Address'}</Text>
           </View>
        </View>

        <View style={styles.shipmentStep}>
           <View style={styles.stepIcon}>
              <Feather name="package" size={16} color={colors.primary} />
           </View>
           <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>Order picked up from {order?.stores?.name}</Text>
              <Text style={styles.stepTime}>Just now • Bole Hub</Text>
           </View>
        </View>
      </BlurView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  mapContainer: { flex: 1 },
  topHeader: { position: 'absolute', top: 60, left: 24, right: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidht: 1, borderColor: 'rgba(255,255,255,0.1)' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#40C057' },
  statusText: { fontFamily: 'Inter-Black', fontSize: 11, color: '#FFF', letterSpacing: 1 },

  courierNode: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  courierPulse: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary + '40', position: 'absolute' },
  courierDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary, borderWidth: 2, borderColor: '#FFF' },

  bottomCard: { position: 'absolute', bottom: 40, left: 20, right: 20, borderRadius: 32, padding: 24, borderWidht: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  courierInfo: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarContainer: { width: 56, height: 56, borderRadius: 20, backgroundColor: colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  courierName: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  vehicleText: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  callBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },

  progressSection: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', padding: 20, borderRadius: 20, marginBottom: 24 },
  etaBox: { flex: 1 },
  etaLabel: { fontFamily: 'Inter-Black', fontSize: 9, color: 'rgba(255,255,255,0.3)', letterSpacing: 1, marginBottom: 4 },
  etaValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: colors.primary },
  divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 20 },
  locationBox: { flex: 1.5 },
  locationValue: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: '#FFF' },

  shipmentStep: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  stepIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontFamily: 'Inter-Bold', fontSize: 13, color: '#FFF' },
  stepTime: { fontFamily: 'Inter-Regular', fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }
})
