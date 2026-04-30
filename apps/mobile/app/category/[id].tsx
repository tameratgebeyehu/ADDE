import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Image } from 'expo-image'
import { Feather } from '@expo/vector-icons'

const { width } = Dimensions.get('window')
const CARD_WIDTH = (width - spacing[5] * 3) / 2

export default function CategoryScreen() {
  const { id: categoryName } = useLocalSearchParams<{ id: string }>()

  const { data: products, isLoading } = useQuery({
    queryKey: ['category-products', categoryName],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, stores(name, is_verified)')
        .eq('category', categoryName)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    }
  })

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>{categoryName}</Text>
        <View style={{ width: 40 }} />
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.secondary} />
        </View>
      ) : products && products.length > 0 ? (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.card} 
              onPress={() => router.push(`/product/${item.id}`)}
              activeOpacity={0.8}
            >
              <View style={styles.imageContainer}>
                {item.images?.[0] ? (
                  <Image source={{ uri: item.images[0] }} style={styles.image} contentFit="cover" />
                ) : (
                  <View style={styles.placeholder}>
                    <Feather name="package" size={32} color={colors.onSurfaceVariant} />
                  </View>
                )}
                {item.is_promoted && (
                  <View style={styles.promotedBadge}>
                    <Text style={styles.promotedText}>AD</Text>
                  </View>
                )}
              </View>
              <View style={styles.info}>
                <Text style={styles.productTitle} numberOfLines={2}>{item.title}</Text>
                <View style={styles.storeRow}>
                  {item.stores?.is_verified && <Feather name="check-circle" size={10} color={colors.secondary} style={{ marginRight: 4 }} />}
                  <Text style={styles.storeName}>{item.stores?.name}</Text>
                </View>
                <Text style={styles.price}>ETB {item.price.toLocaleString()}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      ) : (
        <View style={styles.centered}>
          <Feather name="package" size={64} color={colors.surfaceContainerHigh} style={{ marginBottom: spacing[4] }} />
          <Text style={styles.emptyText}>No products found in this category.</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[10] },
  emptyText: { fontFamily: 'Inter-Medium', fontSize: fontSizes.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center' },

  listContent: { padding: spacing[5], paddingBottom: spacing[10] },
  columnWrapper: { justifyContent: 'space-between' },
  
  card: { width: CARD_WIDTH, backgroundColor: colors.surfaceContainer, borderRadius: radius.xl, overflow: 'hidden', marginBottom: spacing[4], borderWidth: 1, borderColor: colors.glassBorder },
  imageContainer: { position: 'relative' },
  image: { width: '100%', height: CARD_WIDTH },
  placeholder: { width: '100%', height: CARD_WIDTH, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
  promotedBadge: { position: 'absolute', top: spacing[2], right: spacing[2], backgroundColor: colors.primaryContainer, paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: radius.sm },
  promotedText: { fontFamily: 'Inter-Black', fontSize: 10, color: colors.primaryFixed },
  
  info: { padding: spacing[3] },
  productTitle: { fontFamily: 'Inter-SemiBold', fontSize: fontSizes.bodyMd, color: colors.onSurface, marginBottom: 4 },
  storeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  storeName: { fontFamily: 'Inter-Regular', fontSize: fontSizes.labelSm, color: colors.onSurfaceVariant },
  price: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.secondaryFixed },
})
