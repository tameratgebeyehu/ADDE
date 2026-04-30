import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { colors } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated'

const { width, height } = Dimensions.get('window')

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTracking() {
      const { data } = await supabase
        .from('logistics_tracking_events')
        .select('*, logistics_hubs(name, city)')
        .eq('order_id', id)
        .order('created_at', { ascending: false })
      
      if (data) setEvents(data)
      setLoading(false)
    }

    fetchTracking()

    const channel = supabase
      .channel(`tracking_${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'logistics_tracking_events', filter: `order_id=eq.${id}` }, (payload) => {
        setEvents(prev => [payload.new, ...prev])
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  return (
    <View style={styles.container}>
      {/* Simulated High-Fidelity Map Background */}
      <View style={styles.mapContainer}>
        <LinearGradient colors={['#F1F3F5', '#E9ECEF']} style={styles.mapBase}>
           {/* Visual Route Representation */}
           <View style={styles.routeLine} />
           <View style={[styles.node, styles.startNode]}>
              <View style={styles.nodeInner} />
           </View>
           <View style={[styles.node, styles.endNode]}>
              <Feather name="map-pin" size={14} color="#FFF" />
           </View>
           {/* Animated Pulse for Courier */}
           <View style={styles.courierWrapper}>
              <View style={styles.pulse} />
              <View style={styles.courierIcon}>
                 <Feather name="truck" size={12} color="#FFF" />
              </View>
           </View>
        </LinearGradient>
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
           <Text style={styles.title}>Live Tracking</Text>
           <Text style={styles.orderId}>ORDER #{id?.slice(0, 8)}</Text>
        </View>

        <View style={styles.timelineContainer}>
           {events.map((event, index) => (
             <Animated.View 
               key={event.id} 
               entering={FadeInUp.delay(index * 100)} 
               style={styles.eventItem}
             >
                <View style={styles.indicatorContainer}>
                   <View style={[styles.dot, index === 0 && styles.dotActive]} />
                   {index < events.length - 1 && <View style={styles.line} />}
                </View>
                <View style={styles.eventContent}>
                   <View style={styles.eventHeader}>
                      <Text style={styles.eventStatus}>{event.status.toUpperCase()}</Text>
                      <Text style={styles.eventTime}>{new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                   </View>
                   <Text style={styles.eventLocation}>{event.logistics_hubs?.name || 'In Transit'}</Text>
                   {event.description && <Text style={styles.eventDesc}>{event.description}</Text>}
                </View>
             </Animated.View>
           ))}

           {events.length === 0 && (
             <View style={styles.emptyState}>
                <Feather name="package" size={40} color={colors.onSurfaceVariant} opacity={0.2} />
                <Text style={styles.emptyText}>Preparing for dispatch...</Text>
             </View>
           )}
        </View>

        <Animated.View entering={FadeInUp.delay(400)} style={styles.disputeFooter}>
          <View style={styles.disputeInfoRow}>
            <Feather name="info" size={14} color={colors.onSurfaceVariant} />
            <Text style={styles.disputeInfoText}>Issue with this order?</Text>
          </View>
          <TouchableOpacity
            style={styles.disputeBtn}
            onPress={() => router.push(`/orders/${id}/dispute` as any)}
            activeOpacity={0.8}
          >
            <Feather name="shield-off" size={16} color="#E03131" />
            <Text style={styles.disputeBtnText}>Open a Dispute</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  mapContainer: { height: height * 0.4, width: '100%', backgroundColor: '#E9ECEF' },
  mapBase: { flex: 1, position: 'relative' },
  
  routeLine: { position: 'absolute', top: '50%', left: '15%', right: '15%', height: 2, backgroundColor: colors.primary + '20', borderStyle: 'dashed', borderRadius: 1 },
  node: { position: 'absolute', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  startNode: { top: '50%', left: '12%', marginTop: -12, backgroundColor: colors.onSurfaceVariant + '20' },
  endNode: { top: '50%', right: '12%', marginTop: -12, backgroundColor: colors.primary },
  nodeInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.onSurfaceVariant },
  
  courierWrapper: { position: 'absolute', top: '50%', left: '45%', marginTop: -15 },
  courierIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  pulse: { position: 'absolute', width: 50, height: 50, borderRadius: 25, backgroundColor: colors.secondary + '30', transform: [{ scale: 1.5 }], opacity: 0.5 },

  content: { flex: 1, backgroundColor: colors.background, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -32, padding: 24 },
  header: { marginBottom: 32 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurface },
  orderId: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.onSurfaceVariant, letterSpacing: 1, marginTop: 4 },

  timelineContainer: { flex: 1 },
  eventItem: { flexDirection: 'row', gap: 20, marginBottom: 24 },
  indicatorContainer: { width: 20, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#DEE2E6', marginTop: 4 },
  dotActive: { backgroundColor: colors.secondary, width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: colors.secondary + '30' },
  line: { width: 2, flex: 1, backgroundColor: '#F1F3F5', marginTop: 8 },
  
  eventContent: { flex: 1 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  eventStatus: { fontFamily: 'Inter-Black', fontSize: 12, color: colors.onSurface, letterSpacing: 0.5 },
  eventTime: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant },
  eventLocation: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurfaceVariant },
  eventDesc: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 6, lineHeight: 18 },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 16 },
  emptyText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.onSurfaceVariant, opacity: 0.5 },

  disputeFooter: { paddingTop: 24, paddingBottom: Platform.OS === 'ios' ? 8 : 24, borderTopWidth: 1, borderTopColor: colors.glassBorder, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  disputeInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disputeInfoText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  disputeBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: '#FFF5F5', borderWidth: 1, borderColor: '#FFD1D1' },
  disputeBtnText: { fontFamily: 'Manrope-Bold', fontSize: 13, color: '#E03131' },
})
