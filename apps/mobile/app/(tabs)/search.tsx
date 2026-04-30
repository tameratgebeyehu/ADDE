import { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, ActivityIndicator, Dimensions, ScrollView, Platform
} from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius, PRODUCT_CATEGORIES } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { ProductCard } from '@/components/ProductCard'

const { width } = Dimensions.get('window')

export default function SearchScreen() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400)
    return () => clearTimeout(timer)
  }, [query])

  const { data: results, isLoading } = useQuery({
    queryKey: ['products', 'search', debouncedQuery, selectedCategory],
    queryFn: async () => {
      let q = supabase
        .from('products')
        .select('*, stores(name, is_verified, avatar_url, trust_level)')
        .eq('is_active', true)

      if (debouncedQuery.trim()) {
        q = q.ilike('title', `%${debouncedQuery}%`)
      }
      if (selectedCategory) {
        q = q.eq('category', selectedCategory)
      }

      const { data, error } = await q.limit(30)
      if (error) throw error
      return data
    },
    enabled: debouncedQuery.length > 1 || !!selectedCategory,
  })

  const trending = ['iPhone 15', 'MacBook M3', 'Nike Air', 'Traditional Dress', 'PS5']

  const renderItem = useCallback(({ item, index }: any) => (
    <Animated.View 
      entering={FadeInDown.delay(Math.min(index * 30, 300))} 
      style={{ width: '50%', paddingHorizontal: 8 }}
    >
      <ProductCard product={item} variant="search" />
    </Animated.View>
  ), [])

  const renderHeader = useCallback(() => (
    <View style={styles.header}>
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Feather name="search" size={20} color={colors.primary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or stores..."
            placeholderTextColor={colors.onSurfaceVariant}
            value={query}
            onChangeText={setQuery}
            selectionColor={colors.primary}
            clearButtonMode="while-editing"
          />
        </View>
        <TouchableOpacity style={styles.filterBtn}>
          <Feather name="sliders" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
        <TouchableOpacity 
          style={[styles.catChip, !selectedCategory && styles.catChipActive]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.catText, !selectedCategory && styles.catTextActive]}>All</Text>
        </TouchableOpacity>
        {PRODUCT_CATEGORIES.map(cat => (
          <TouchableOpacity 
            key={cat} 
            style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text style={[styles.catText, selectedCategory === cat && styles.catTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  ), [query, selectedCategory])

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      {(debouncedQuery.length <= 1 && !selectedCategory) ? (
        <ScrollView contentContainerStyle={styles.emptyContent} stickyHeaderIndices={[0]}>
          {renderHeader()}
          <View style={styles.trendingSection}>
            <Text style={styles.sectionTitle}>Trending Searches</Text>
            <View style={styles.trendingGrid}>
              {trending.map(t => (
                <TouchableOpacity key={t} style={styles.trendingTag} onPress={() => setQuery(t)}>
                  <Feather name="trending-up" size={14} color={colors.primary} />
                  <Text style={styles.trendingText}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <View style={styles.illustrationBox}>
            <Feather name="search" size={64} color="#E9ECEF" />
            <Text style={styles.illustrationText}>Start typing to discover amazing deals</Text>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          numColumns={2}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
            ) : (
              <View style={styles.emptyState}>
                <Feather name="frown" size={48} color={colors.onSurfaceVariant} />
                <Text style={styles.emptyTitle}>No matches found</Text>
                <Text style={styles.emptyText}>Try adjusting your filters or search terms.</Text>
              </View>
            )
          }
          initialNumToRender={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { backgroundColor: '#FFF', paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 16 },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', height: 52, borderRadius: radius.full, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.glassBorder },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 16, color: colors.onSurface },
  filterBtn: { width: 52, height: 52, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center' },
  
  catScroll: { paddingHorizontal: 20, gap: 8 },
  catChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  catTextActive: { color: '#FFF' },

  emptyContent: { backgroundColor: '#FFF' },
  trendingSection: { padding: 24 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginBottom: 16 },
  trendingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  trendingTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  trendingText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  
  illustrationBox: { alignItems: 'center', paddingVertical: 60 },
  illustrationText: { fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant, marginTop: 16, textAlign: 'center' },
  
  listContent: { paddingBottom: 100 },
  columnWrapper: { paddingHorizontal: 8 },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 80, padding: 40 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginTop: 16 },
  emptyText: { fontFamily: 'Inter-Regular', fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 8 },
})
