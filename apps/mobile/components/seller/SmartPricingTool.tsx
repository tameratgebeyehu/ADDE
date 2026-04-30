import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { colors, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInUp } from 'react-native-reanimated'

export default function SmartPricingTool({ productId, onApply }: { productId: string, onApply: (price: number) => void }) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    async function getRecommendation() {
      const { data: rec } = await supabase.rpc('get_smart_pricing_recommendation', { 
        p_product_id: productId 
      })
      if (rec) setData(rec)
      setLoading(false)
    }
    getRecommendation()
  }, [productId])

  if (loading) return <View style={styles.loading}><ActivityIndicator color={colors.primary} /></View>
  if (!data) return null

  const isIncrease = data.recommended_price > data.current_price

  return (
    <Animated.View entering={FadeInUp} style={styles.container}>
      <LinearGradient colors={['#FFF', '#F8F9FA']} style={styles.content}>
        <View style={styles.header}>
           <View style={styles.aiBadge}>
              <Feather name="zap" size={10} color="#FFF" />
              <Text style={styles.aiText}>ADDE AI</Text>
           </View>
           <Text style={styles.title}>Smart Pricing Recommendation</Text>
        </View>

        <View style={styles.priceRow}>
           <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>CURRENT</Text>
              <Text style={styles.oldPrice}>ETB {data.current_price.toLocaleString()}</Text>
           </View>
           <Feather name="arrow-right" size={20} color="#DEE2E6" />
           <View style={styles.priceItem}>
              <Text style={[styles.priceLabel, { color: colors.primary }]}>RECOMMENDED</Text>
              <Text style={styles.newPrice}>ETB {data.recommended_price.toLocaleString()}</Text>
           </View>
        </View>

        <View style={styles.reasonCard}>
           <Feather name={isIncrease ? "trending-up" : "trending-down"} size={14} color={isIncrease ? "#40C057" : "#FD7E14"} />
           <Text style={styles.reasonText}>{data.reasoning}</Text>
        </View>

        <View style={styles.statsGrid}>
           <View style={styles.statBox}>
              <Text style={styles.statLabel}>Market Avg</Text>
              <Text style={styles.statValue}>ETB {data.market_avg.toLocaleString()}</Text>
           </View>
           <View style={styles.statBox}>
              <Text style={styles.statLabel}>Category Demand</Text>
              <Text style={styles.statValue}>{(data.demand_score * 10).toFixed(1)}/10</Text>
           </View>
        </View>

        <TouchableOpacity style={styles.applyBtn} onPress={() => onApply(data.recommended_price)}>
           <Text style={styles.applyBtnText}>Apply Smart Pricing</Text>
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  container: { marginTop: 24, borderRadius: 24, overflow: 'hidden', elevation: 8, shadowOpacity: 0.1, shadowRadius: 10 },
  content: { padding: 20 },
  loading: { padding: 40, alignItems: 'center' },
  
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  aiBadge: { backgroundColor: colors.onSurface, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  aiText: { color: '#FFF', fontSize: 8, fontFamily: 'Inter-Black', letterSpacing: 0.5 },
  title: { fontFamily: 'Manrope-Bold', fontSize: 14, color: colors.onSurface },

  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  priceItem: { alignItems: 'center' },
  priceLabel: { fontFamily: 'Inter-Black', fontSize: 8, color: '#ADB5BD', marginBottom: 4 },
  oldPrice: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#ADB5BD', textDecorationLine: 'line-through' },
  newPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.primary },

  reasonCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primary + '05', padding: 12, borderRadius: 12, marginBottom: 20 },
  reasonText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 18 },

  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statBox: { flex: 1, backgroundColor: '#F8F9FA', padding: 12, borderRadius: 16 },
  statLabel: { fontFamily: 'Inter-Bold', fontSize: 9, color: '#ADB5BD', uppercase: true, marginBottom: 4 },
  statValue: { fontFamily: 'Inter-Black', fontSize: 12, color: colors.onSurface },

  applyBtn: { backgroundColor: colors.onSurface, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' }
})
