import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Image } from 'expo-image'
import Animated, { FadeInUp } from 'react-native-reanimated'

export default function DisputesScreen() {
  const { profile } = useAuthStore()
  const [disputes, setDisputes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState('All')

  const loadDisputes = async () => {
    if (!profile) return
    let query = supabase
      .from('disputes')
      .select('*, orders(id, total, stores(name), order_items(products(title, images)))')
      .eq('user_id', profile.id) // Assuming user_id is the buyer's ID in disputes
      .order('created_at', { ascending: false })
    
    if (activeTab === 'Pending') query = query.in('status', ['pending', 'under_review'])
    if (activeTab === 'Resolved') query = query.in('status', ['resolved', 'refunded', 'rejected'])

    const { data } = await query
    if (data) setDisputes(data)
    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => { loadDisputes() }, [profile, activeTab])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59F00'
      case 'under_review': return colors.primary
      case 'refunded': return '#40C057'
      case 'resolved': return '#40C057'
      case 'rejected': return colors.error
      default: return colors.onSurfaceVariant
    }
  }

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const product = item.orders?.order_items?.[0]?.products
    const storeName = item.orders?.stores?.name
    const statusColor = getStatusColor(item.status)

    return (
      <Animated.View entering={FadeInUp.delay(index * 100)}>
        <TouchableOpacity 
          style={styles.disputeCard}
          onPress={() => router.push(`/orders/dispute/${item.id}`)}
        >
          <View style={styles.cardHeader}>
            <View style={styles.storeInfo}>
              <Feather name="shopping-bag" size={14} color={colors.onSurfaceVariant} />
              <Text style={styles.storeName}>{storeName}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{item.status.replace('_', ' ').toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.cardContent}>
            <Image source={{ uri: product?.images?.[0] }} style={styles.productImg} />
            <View style={styles.productInfo}>
              <Text style={styles.productTitle} numberOfLines={1}>{product?.title}</Text>
              <Text style={styles.orderId}>Order #{item.order_id.slice(0, 8)}</Text>
              <Text style={styles.reasonLabel}>Reason: <Text style={styles.reasonText}>{item.reason}</Text></Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <Text style={styles.updatedAt}>Updated {new Date(item.updated_at).toLocaleDateString()}</Text>
            <TouchableOpacity style={styles.viewBtn} onPress={() => router.push(`/orders/dispute/${item.id}`)}>
              <Text style={styles.viewBtnText}>View Case</Text>
              <Feather name="chevron-right" size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Returns & Disputes</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.tabs}>
        {['All', 'Pending', 'Resolved'].map(tab => (
          <TouchableOpacity 
            key={tab} 
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={disputes}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDisputes(); }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="shield" size={64} color={colors.onSurfaceVariant} opacity={0.1} />
              <Text style={styles.emptyTitle}>No dispute cases</Text>
              <Text style={styles.emptySub}>Your trade disputes and return requests will appear here.</Text>
            </View>
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  
  tabs: { flexDirection: 'row', backgroundColor: '#FFF', paddingHorizontal: 20, paddingBottom: 12 },
  tab: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.full, marginRight: 8 },
  activeTab: { backgroundColor: colors.primary },
  tabText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurfaceVariant },
  activeTabText: { color: '#FFF' },

  listContent: { padding: 20 },
  disputeCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, borderWidth: 1, borderColor: colors.glassBorder },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  storeInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  storeName: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurfaceVariant },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: 'Inter-Black', fontSize: 9, letterSpacing: 0.5 },

  cardContent: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  productImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#F1F3F5' },
  productInfo: { flex: 1 },
  productTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  orderId: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  reasonLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 8 },
  reasonText: { color: colors.onSurface, fontFamily: 'Inter-SemiBold' },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1F3F5', paddingTop: 16 },
  updatedAt: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant },
  viewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  viewBtnText: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 100 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginTop: 16 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, marginTop: 4, textAlign: 'center', paddingHorizontal: 40 },
})
