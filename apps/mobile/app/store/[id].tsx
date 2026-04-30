import { View, Text, StyleSheet, Dimensions, ActivityIndicator, FlatList, TouchableOpacity, Platform } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Image } from 'expo-image'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { StatusBar } from 'expo-status-bar'
import { Feather } from '@expo/vector-icons'
import { ProductCard } from '@/components/ProductCard'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useCallback } from 'react'

const { width } = Dimensions.get('window')

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)

  const { data: store, isLoading: storeLoading } = useQuery({
    queryKey: ['store', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('stores').select('*').eq('id', id).single()
      if (error) throw error
      return data
    },
  })

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['store_products', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, stores(name, avatar_url, is_verified, trust_level)')
        .eq('store_id', id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const handleStartChat = async () => {
    if (!store || !profile) {
      if (!profile) router.push('/(auth)/login')
      return
    }

    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('buyer_id', profile.id)
      .eq('seller_id', store.owner_id)
      .single()

    if (existing) {
      router.push(`/chat/${existing.id}`)
    } else {
      const { data: created } = await supabase
        .from('conversations')
        .insert({ buyer_id: profile.id, seller_id: store.owner_id, last_message: `Interested in ${store.name}` })
        .select('id').single()

      if (created) {
        await supabase.from('messages').insert({ conversation_id: created.id, sender_id: profile.id, content: `Hi, I'm interested in your store: ${store.name}` })
        router.push(`/chat/${created.id}`)
      }
    }
  }

  const renderHeader = useCallback(() => (
    <View style={styles.headerContent}>
      <View style={styles.bannerBox}>
        {store?.banner_url ? (
          <Image source={{ uri: store.banner_url }} style={styles.banner} transition={300} />
        ) : (
          <View style={styles.bannerPlaceholder} />
        )}
      </View>

      <View style={styles.profileBox}>
        <View style={styles.avatarWrapper}>
          <Image source={{ uri: store?.avatar_url }} style={styles.avatar} transition={300} />
        </View>
        
        <Text style={styles.storeName}>
          {store?.name} {store?.is_verified && <Feather name="check-circle" size={18} color={colors.primary} />}
        </Text>

        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{store?.rating.toFixed(1)}</Text>
            <Text style={styles.statLab}>{store?.review_count} Reviews</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>Lvl {store?.trust_level}</Text>
            <Text style={styles.statLab}>Trust Score</Text>
          </View>
        </View>

        {store?.description && <Text style={styles.desc}>{store.description}</Text>}

        <TouchableOpacity style={styles.messageBtn} onPress={handleStartChat}>
          <Feather name="message-circle" size={20} color="#FFF" />
          <Text style={styles.messageBtnText}>Message Seller</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Products ({products?.length || 0})</Text>
      </View>
    </View>
  ), [store, products])

  const renderItem = useCallback(({ item }: any) => (
    <View style={{ width: '50%', padding: 8 }}>
      <ProductCard product={item} />
    </View>
  ), [])

  if (storeLoading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        numColumns={2}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.colWrapper}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          productsLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <View style={styles.empty}>
              <Feather name="package" size={48} color="#DEE2E6" />
              <Text style={styles.emptyText}>No products found in this store</Text>
            </View>
          )
        }
        initialNumToRender={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topNav: { position: 'absolute', top: 60, left: 20, zIndex: 100 },
  navBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  
  listContent: { paddingBottom: 60 },
  colWrapper: { paddingHorizontal: 8 },
  
  headerContent: { backgroundColor: '#FFF' },
  bannerBox: { height: 180, backgroundColor: '#F1F3F5' },
  banner: { width: '100%', height: '100%' },
  bannerPlaceholder: { flex: 1, backgroundColor: colors.primary + '10' },
  
  profileBox: { alignItems: 'center', marginTop: -40, paddingHorizontal: 24, paddingBottom: 24 },
  avatarWrapper: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#FFF', padding: 4, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
  avatar: { width: '100%', height: '100%', borderRadius: 45 },
  
  storeName: { fontFamily: 'Manrope-Bold', fontSize: 24, color: colors.onSurface, marginTop: 12, textAlign: 'center' },
  statsBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius.xl, paddingVertical: 16, width: '100%', marginTop: 20, borderWidth: 1, borderColor: colors.glassBorder },
  statItem: { flex: 1, alignItems: 'center' },
  statVal: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  statLab: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  statSep: { width: 1, height: 24, backgroundColor: '#DEE2E6' },
  
  desc: { fontFamily: 'Inter-Regular', fontSize: 14, color: '#495057', textAlign: 'center', marginTop: 16, lineHeight: 22 },
  messageBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primary, height: 52, borderRadius: radius.full, paddingHorizontal: 24, marginTop: 24, width: '100%', justifyContent: 'center' },
  messageBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
  
  sectionHeader: { padding: 24, paddingBottom: 8 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  
  empty: { alignItems: 'center', padding: 60 },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD', marginTop: 16 },
})
