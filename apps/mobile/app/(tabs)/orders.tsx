import { useCallback, useState, useMemo } from 'react'
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  Platform, RefreshControl, TouchableOpacity, ScrollView
} from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { OrderCard } from '@/components/OrderCard'
import { router } from 'expo-router'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'completed', label: 'Completed' },
]

export default function OrdersScreen() {
  const profile = useAuthStore(state => state.profile)
  const [activeFilter, setActiveFilter] = useState('all')

  const { data: orders, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['orders', profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          stores (name, avatar_url),
          order_items (id, quantity, unit_price, products (title, images))
        `)
        .eq('buyer_id', profile!.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!profile?.id,
    staleTime: 30_000,
  })

  const filteredOrders = useMemo(() => {
    if (!orders) return []
    if (activeFilter === 'all') return orders
    return orders.filter(o => o.status === activeFilter)
  }, [orders, activeFilter])

  const renderItem = useCallback(({ item, index }: any) => (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 40, 320))}>
      <OrderCard order={item} />
    </Animated.View>
  ), [])

  const keyExtractor = useCallback((item: any) => item.id, [])

  if (isLoading) return (
    <View style={[styles.container, styles.centered]}>
      <StatusBar style="dark" />
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Orders</Text>
          <Text style={styles.subtitle}>
            {orders?.length ?? 0} total order{orders?.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.filterBtn}>
          <Feather name="sliders" size={18} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={styles.filterScroll}
      >
        {FILTERS.map(f => {
          const count = f.key === 'all'
            ? orders?.length ?? 0
            : orders?.filter(o => o.status === f.key).length ?? 0
          const isActive = activeFilter === f.key
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
            >
              <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                {f.label}
              </Text>
              {count > 0 && (
                <View style={[styles.filterCount, isActive && styles.filterCountActive]}>
                  <Text style={[styles.filterCountText, isActive && styles.filterCountTextActive]}>
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {/* List */}
      {filteredOrders.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBox}>
            <Feather name="package" size={40} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>
            {activeFilter === 'all' ? 'No orders yet' : `No ${activeFilter} orders`}
          </Text>
          <Text style={styles.emptySub}>
            {activeFilter === 'all'
              ? 'Your purchases will appear here with real-time tracking.'
              : `You have no orders with "${activeFilter}" status.`}
          </Text>
          {activeFilter === 'all' && (
            <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/')}>
              <Text style={styles.shopBtnText}>Start Shopping</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 16,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: colors.glassBorder,
  },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 13, color: '#ADB5BD', marginTop: 4 },
  filterBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },

  filterScroll: { backgroundColor: '#FFF', maxHeight: 60 },
  filterRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: radius.full, backgroundColor: '#F8F9FA',
    borderWidth: 1, borderColor: colors.glassBorder,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: '#6C757D' },
  filterChipTextActive: { color: '#FFF' },
  filterCount: { backgroundColor: colors.glassBorder, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 10 },
  filterCountActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  filterCountText: { fontFamily: 'Inter-Black', fontSize: 10, color: '#6C757D' },
  filterCountTextActive: { color: '#FFF' },

  list: { padding: 16, paddingBottom: 100 },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingTop: 60 },
  emptyIconBox: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 8 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  shopBtn: { backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: radius.full },
  shopBtnText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: '#FFF' },
})
