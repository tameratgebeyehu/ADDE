import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Dimensions } from 'react-native'
import React, { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Image } from 'expo-image'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'

export default function FlashSalesScreen() {
  const [timeLeft, setTimeLeft] = useState('')

  const { data: flashSales, isLoading } = useQuery({
    queryKey: ['flash-sales'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flash_sales')
        .select(`
          *,
          products (*, stores(name, is_verified))
        `)
        .eq('status', 'active')
        .order('end_time', { ascending: true })
      
      if (error) throw error
      return data
    }
  })

  useEffect(() => {
    if (!flashSales?.[0]) return

    const interval = setInterval(() => {
      const end = new Date(flashSales[0].end_time).getTime()
      const now = new Date().getTime()
      const diff = end - now

      if (diff <= 0) {
        setTimeLeft('00:00:00')
        clearInterval(interval)
        return
      }

      const h = Math.floor(diff / (1000 * 60 * 60))
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      const s = Math.floor((diff % (1000 * 60)) / 1000)

      setTimeLeft(
        `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
      )
    }, 1000)

    return () => clearInterval(interval)
  }, [flashSales])

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Flash Sales</Text>
        <TouchableOpacity style={styles.alertBtn}>
          <Feather name="bell" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#FF4B2B', '#FF416C']}
          style={styles.timerCard}
        >
          <View>
            <Text style={styles.timerTitle}>Ending Soon</Text>
            <Text style={styles.timerSubtitle}>Grab your favorites before they're gone!</Text>
          </View>
          <View style={styles.timerBox}>
            <Text style={styles.timerValue}>{timeLeft}</Text>
          </View>
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Hot Deals</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>UP TO 70% OFF</Text>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.secondary} style={{ marginTop: spacing[10] }} />
        ) : (
          <View style={styles.grid}>
            {flashSales?.map((sale) => {
              const item = sale.products
              const discountPercent = Math.round(((item.price - sale.discount_price) / item.price) * 100)
              
              return (
                <TouchableOpacity 
                  key={sale.id} 
                  style={styles.card}
                  onPress={() => router.push(`/product/${item.id}`)}
                >
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: item.images?.[0] }} style={styles.image} contentFit="cover" />
                    <View style={styles.discountBadge}>
                      <Text style={styles.discountText}>-{discountPercent}%</Text>
                    </View>
                  </View>
                  <View style={styles.info}>
                    <Text style={styles.productTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>ETB {sale.discount_price.toLocaleString()}</Text>
                      <Text style={styles.oldPrice}>ETB {item.price.toLocaleString()}</Text>
                    </View>
                    <View style={styles.progressContainer}>
                      <View style={[styles.progressFill, { width: '85%' }]} />
                    </View>
                    <Text style={styles.progressText}>Limited Stock</Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  alertBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassBorder },
  
  content: { padding: spacing[5], paddingBottom: spacing[10] },
  
  timerCard: { padding: spacing[5], borderRadius: radius.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing[8] },
  timerTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: '#FFF' },
  timerSubtitle: { fontFamily: 'Inter-Medium', fontSize: 10, color: '#FFF', opacity: 0.8 },
  timerBox: { backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.md },
  timerValue: { fontFamily: 'Manrope-ExtraBold', fontSize: fontSizes.titleMd, color: '#FFF' },
  
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing[5] },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.onSurface },
  badge: { backgroundColor: colors.secondaryContainer, paddingHorizontal: spacing[3], paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontFamily: 'Inter-Black', fontSize: 10, color: colors.secondaryFixed },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[4] },
  card: { width: (Dimensions.get('window').width - spacing[5] * 3) / 2, backgroundColor: colors.surfaceContainer, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder },
  imageContainer: { position: 'relative' },
  image: { width: '100%', height: 160 },
  discountBadge: { position: 'absolute', top: spacing[2], left: spacing[2], backgroundColor: colors.error, paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: radius.sm },
  discountText: { fontFamily: 'Inter-Black', fontSize: 10, color: colors.onError },
  
  info: { padding: spacing[3] },
  productTitle: { fontFamily: 'Inter-SemiBold', fontSize: fontSizes.bodyMd, color: colors.onSurface, marginBottom: spacing[1] },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[3] },
  price: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.bodyLg, color: colors.secondaryFixed },
  oldPrice: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodySm, color: colors.onSurfaceVariant, textDecorationLine: 'line-through' },
  
  progressContainer: { height: 6, backgroundColor: colors.surfaceContainerHigh, borderRadius: radius.full, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', backgroundColor: colors.error },
  progressText: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant },
})
