import { View, Text, StyleSheet, Dimensions, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { colors, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp, Layout } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

const { width } = Dimensions.get('window')

export default function ProIntelligencePulse({ storeId }: { storeId: string }) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    async function fetchIntelligence() {
      const { data: intelligence, error } = await supabase.rpc('get_market_intelligence', { 
        p_store_id: storeId 
      })
      if (intelligence) setData(intelligence)
      setLoading(false)
    }
    fetchIntelligence()
  }, [storeId])

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.loadingText}>Synthesizing Market Data...</Text>
    </View>
  )

  if (!data) return null

  return (
    <View style={styles.container}>
      {/* Pulse Header */}
      <View style={styles.header}>
        <View style={styles.badge}>
          <Feather name="zap" size={10} color="#FFF" />
          <Text style={styles.badgeText}>PRO INTELLIGENCE</Text>
        </View>
        <Text style={styles.title}>Market Pulse</Text>
      </View>

      {/* Conversion & Demand Gap */}
      <View style={styles.row}>
        <Animated.View entering={FadeInUp.delay(100)} style={styles.card}>
          <Text style={styles.cardLabel}>Conversion Rate</Text>
          <Text style={styles.cardValue}>{data.conversion_rate || 0}%</Text>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${data.conversion_rate || 0}%`, backgroundColor: '#40C057' }]} />
          </View>
          <Text style={styles.cardSub}>Avg: 2.4%</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200)} style={styles.card}>
          <Text style={styles.cardLabel}>Demand Gap</Text>
          <Text style={[styles.cardValue, { color: colors.secondary }]}>+{(data.demand_gap || 0).toFixed(1)}%</Text>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${Math.min(data.demand_gap || 0, 100)}%`, backgroundColor: colors.secondary }]} />
          </View>
          <Text style={styles.cardSub}>Local High Demand</Text>
        </Animated.View>
      </View>

      {/* Revenue Heatmap (Simplified) */}
      <Animated.View entering={FadeInUp.delay(300)} style={styles.heatmapCard}>
        <Text style={styles.heatmapTitle}>Regional Revenue Density</Text>
        <View style={styles.heatmapGrid}>
          {data.regional_performance?.map((reg: any, i: number) => (
            <View key={i} style={styles.heatmapItem}>
              <View style={[styles.heatmapDot, { opacity: 0.3 + (reg.revenue / data.max_revenue) * 0.7 }]} />
              <Text style={styles.heatmapLabel}>{reg.city || 'Region'}</Text>
              <Text style={styles.heatmapValue}>ETB {reg.revenue?.toLocaleString()}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* AI Recommendation */}
      <Animated.View entering={FadeInUp.delay(400)} style={styles.aiCard}>
        <LinearGradient colors={['#F8F9FA', '#FFF']} style={styles.aiContent}>
          <View style={styles.aiIcon}>
            <Feather name="cpu" size={16} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>ADDE AI Insight</Text>
            <Text style={styles.aiText}>
              Demand for {data.top_category || 'Electronics'} is peaking in your region. Consider adjusting inventory to maximize Q4 revenue.
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginTop: 20 },
  loadingContainer: { padding: 40, alignItems: 'center', backgroundColor: '#FFF', borderRadius: 24, borderDash: [5, 5], borderWidth: 1, borderColor: '#DEE2E6' },
  loadingText: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 12 },
  
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  badge: { backgroundColor: colors.onSurface, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeText: { color: '#FFF', fontSize: 8, fontFamily: 'Inter-Black', letterSpacing: 1 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 18, color: colors.onSurface },

  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#FFF', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F1F3F5' },
  cardLabel: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#6C757D', marginBottom: 8 },
  cardValue: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.onSurface },
  progressBg: { height: 4, backgroundColor: '#F8F9FA', borderRadius: 2, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  cardSub: { fontFamily: 'Inter-Bold', fontSize: 9, color: '#ADB5BD', marginTop: 8 },

  heatmapCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F1F3F5', marginBottom: 12 },
  heatmapTitle: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface, marginBottom: 16 },
  heatmapGrid: { gap: 12 },
  heatmapItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heatmapDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  heatmapLabel: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },
  heatmapValue: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurface },

  aiCard: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F3F5' },
  aiContent: { padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' },
  aiIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 2, shadowOpacity: 0.05 },
  aiTitle: { fontFamily: 'Inter-Black', fontSize: 10, color: colors.primary, letterSpacing: 0.5, marginBottom: 2 },
  aiText: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurface, lineHeight: 18 }
})
