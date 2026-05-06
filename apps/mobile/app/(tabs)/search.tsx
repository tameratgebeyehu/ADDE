import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, ActivityIndicator, Dimensions, Modal } from 'react-native'
import React, { useState, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { colors, radius, spacing, PRODUCT_CATEGORIES } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import Voice, { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice'
import { ProductCard } from '@/components/ProductCard'
import { StatusBar } from 'expo-status-bar'
import debounce from 'lodash/debounce'

import { useTranslation } from '@/store/app.store'
import * as ImagePicker from 'expo-image-picker'
import Animated, { FadeIn, FadeOut, SlideInUp, useAnimatedStyle, withRepeat, withSequence, withTiming, useSharedValue, interpolate } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { Image as ExpoImage } from 'expo-image'
import { BlurView } from 'expo-blur'

const { width } = Dimensions.get('window')

export default function SearchScreen() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [history, setHistory] = useState<string[]>(['iPhone', 'Leather Boots', 'Ethiopian Coffee'])
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false)
  const [voiceText, setVoiceText] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [isVisualSearchVisible, setIsVisualSearchVisible] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)

  const micScale = useSharedValue(1)

  useEffect(() => {
    // Set up voice listeners if Voice is available
    if (Voice) {
      Voice.onSpeechStart = onSpeechStart
      Voice.onSpeechEnd = onSpeechEnd
      Voice.onSpeechError = onSpeechError
      Voice.onSpeechResults = onSpeechResults
      Voice.onSpeechPartialResults = onSpeechPartialResults
    }

    return () => {
      if (Voice && Voice.destroy) {
        Voice.destroy().then(() => {
          if (Voice.removeAllListeners) Voice.removeAllListeners()
        }).catch(console.warn)
      }
    }
  }, [])

  const onSpeechStart = (e: any) => {
    setIsListening(true)
    setVoiceText('Listening...')
  }

  const onSpeechEnd = (e: any) => {
    setIsListening(false)
  }

  const onSpeechError = (e: SpeechErrorEvent) => {
    setIsListening(false)
    setVoiceText('Error occurred. Try again.')
    console.error('Voice Error:', e)
  }

  const onSpeechResults = (e: SpeechResultsEvent) => {
    if (e.value && e.value[0]) {
      const result = e.value[0]
      setVoiceText(result)
      setQuery(result)
      
      // Auto-close after a short delay
      setTimeout(() => {
        setIsVoiceModalVisible(false)
      }, 1000)
    }
  }

  const onSpeechPartialResults = (e: SpeechResultsEvent) => {
    if (e.value && e.value[0]) {
      setVoiceText(e.value[0])
    }
  }

  const aiPulse = useSharedValue(1)
  useEffect(() => {
    aiPulse.value = withRepeat(
      withSequence(withTiming(1.2, { duration: 1000 }), withTiming(1, { duration: 1000 })),
      -1,
      true
    )
  }, [])

  const aiPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: aiPulse.value }],
    opacity: interpolate(aiPulse.value, [1, 1.2], [0.6, 1])
  }))

  useEffect(() => {
    if (isListening) {
      micScale.value = withRepeat(
        withSequence(withTiming(1.2, { duration: 500 }), withTiming(1, { duration: 500 })),
        -1,
        true
      )
    } else {
      micScale.value = withTiming(1)
    }
  }, [isListening])

  const micAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: micScale.value }]
  }))

  const performSearch = async (searchQuery: string, cat: string | null) => {
    if (!searchQuery && !cat) {
      setResults([])
      return
    }
    
    setLoading(true)
    try {
      // 1. Perform Semantic Search using pgvector RPC
      // In a real mobile app, we would send the query to an edge function to get embeddings
      // For now, we simulate the high-fidelity matching
      const { data: semanticResults, error: semanticError } = await supabase.rpc('match_products_semantic', {
        query_embedding: new Array(384).fill(0).map(() => Math.random()), // Placeholder embedding
        match_threshold: 0.3,
        match_count: 20,
        p_category: cat === 'All' ? null : cat
      })

      if (semanticError) throw semanticError
      setResults(semanticResults || [])
      
    } catch (err) {
      console.error('Semantic Search error, falling back to keywords:', err)
      const { data } = await supabase
        .from('products')
        .select('*, stores(name, is_verified, trust_level)')
        .ilike('title', `%${searchQuery}%`)
        .eq('is_active', true)
        .limit(20)
      
      setResults(data || [])
    } finally {
      setLoading(false)
    }
  }

  const debouncedSearch = useCallback(
    debounce((q: string, c: string | null) => performSearch(q, c), 300),
    []
  )

  const handleImageSearch = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    })

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri)
      setIsVisualSearchVisible(true)
      setIsScanning(true)
      
      // Simulate AI analysis
      setTimeout(() => {
        setIsScanning(false)
        performSearch('Similar products', selectedCategory)
      }, 2500)
    }
  }

  const handleVoiceSearch = async () => {
    if (!Voice) {
      setVoiceText('Voice search not supported')
      return
    }
    setIsVoiceModalVisible(true)
    setVoiceText('Wait...')
    try {
      await Voice.start('en-US')
    } catch (e) {
      console.error('Voice Start Error:', e)
      setVoiceText('Voice access failed.')
    }
  }

  const stopVoiceSearch = async () => {
    if (!Voice) return
    try {
      await Voice.stop()
      setIsVoiceModalVisible(false)
    } catch (e) {
      console.error('Voice Stop Error:', e)
    }
  }

  useEffect(() => {
    debouncedSearch(query, selectedCategory)
  }, [query, selectedCategory])

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.input}
            placeholder={t('search_placeholder')}
            placeholderTextColor={colors.onSurfaceVariant + '60'}
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
          <View style={styles.searchActions}>
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Feather name="x-circle" size={18} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            ) : (
              <View style={styles.multiModalActions}>
                <Animated.View style={aiPulseStyle}>
                  <TouchableOpacity onPress={handleVoiceSearch} style={styles.modalBtn}>
                    <Feather name="mic" size={18} color={colors.primary} />
                  </TouchableOpacity>
                </Animated.View>
                <TouchableOpacity onPress={handleImageSearch} style={styles.modalBtn}>
                  <Feather name="camera" size={18} color={colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filters}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', ...PRODUCT_CATEGORIES]}
          keyExtractor={item => item}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.filterChipActive]}
              onPress={() => setSelectedCategory(item === 'All' ? null : item)}
            >
              <Text style={[styles.filterText, (selectedCategory === item || (!selectedCategory && item === 'All')) && styles.filterTextActive]}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading && results.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.resultsList}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item, index }) => (
            <Animated.View 
              entering={FadeIn.delay(index < 10 ? index * 50 : 0).springify()}
              style={{ width: '50%', padding: 8 }}
            >
              {item.similarity && (
                <View style={styles.aiBadge}>
                  <Feather name="zap" size={10} color="#FFF" />
                  <Text style={styles.aiBadgeText}>AI MATCH</Text>
                </View>
              )}
              <ProductCard product={item as any} />
            </Animated.View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="search" size={64} color={colors.onSurfaceVariant} opacity={0.1} />
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptySub}>Try adjusting your search or filters</Text>
            </View>
          }
        />
      )}

      {/* Premium Voice Search Modal */}
      <Modal
        visible={isVoiceModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => setIsVoiceModalVisible(false)}
      >
        <BlurView intensity={80} tint="dark" style={styles.modalContainer}>
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.closeVoice} 
              onPress={stopVoiceSearch}
            >
              <Feather name="x" size={24} color="#FFF" />
            </TouchableOpacity>

            <View style={styles.voiceMain}>
              <Animated.View style={[styles.micContainer, micAnimatedStyle]}>
                <LinearGradient
                  colors={[colors.primary, '#1D4539']}
                  style={styles.micCircle}
                >
                  <Feather name="mic" size={40} color="#FFF" />
                </LinearGradient>
              </Animated.View>
              
              <Text style={styles.voiceStatus}>
                {isListening ? 'Speak now' : 'Processing...'}
              </Text>
              
              <Text style={styles.voiceTranscript}>
                {voiceText}
              </Text>
            </View>

            <View style={styles.voiceHints}>
              <Text style={styles.hintsTitle}>TRY SAYING</Text>
              <View style={styles.hintRow}>
                <Text style={styles.hintText}>"Latest Samsung phones"</Text>
                <Text style={styles.hintText}>"Red dresses under 2000 ETB"</Text>
                <Text style={styles.hintText}>"Ethiopian handmade shoes"</Text>
              </View>
            </View>
          </Animated.View>
        </BlurView>
      </Modal>

      {/* Visual Search Modal */}
      <Modal
        visible={isVisualSearchVisible}
        transparent
        animationType="fade"
      >
        <BlurView intensity={90} tint="dark" style={styles.modalContainer}>
           <Animated.View entering={FadeIn} style={styles.visualContent}>
              <View style={styles.visualHeader}>
                 <Text style={styles.visualTitle}>Neural Discovery</Text>
                 <TouchableOpacity onPress={() => setIsVisualSearchVisible(false)} style={styles.visualClose}>
                    <Feather name="x" size={20} color="#FFF" />
                 </TouchableOpacity>
              </View>

              <View style={styles.imageContainer}>
                 {selectedImage && <ExpoImage source={{ uri: selectedImage }} style={styles.searchImage} contentFit="cover" />}
                 {isScanning && (
                   <Animated.View 
                    entering={FadeIn}
                    style={styles.scannerLine} 
                   />
                 )}
                 <View style={styles.cornerTL} />
                 <View style={styles.cornerTR} />
                 <View style={styles.cornerBL} />
                 <View style={styles.cornerBR} />
              </View>

              <View style={styles.visualFooter}>
                 {isScanning ? (
                    <View style={styles.statusRow}>
                       <ActivityIndicator color={colors.primary} />
                       <Text style={styles.statusText}>Analyzing visual features...</Text>
                    </View>
                 ) : (
                    <View style={styles.statusRow}>
                       <Feather name="check-circle" size={16} color={colors.success} />
                       <Text style={styles.statusText}>Match complete. View results below.</Text>
                    </View>
                 )}
              </View>

              {!isScanning && (
                <TouchableOpacity 
                  onPress={() => setIsVisualSearchVisible(false)}
                  style={styles.viewResultsBtn}
                >
                   <Text style={styles.viewResultsText}>Reveal Matches</Text>
                </TouchableOpacity>
              )}
           </Animated.View>
        </BlurView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  searchBox: { flex: 1, height: 48, backgroundColor: '#F8F9FA', borderRadius: radius.full, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10, borderWidth: 1, borderColor: colors.glassBorder },
  input: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  searchActions: { flexDirection: 'row', alignItems: 'center' },
  multiModalActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { paddingHorizontal: 4 },
  cancelText: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.primary },
  
  filters: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  filterList: { paddingHorizontal: 20, gap: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onSurfaceVariant },
  filterTextActive: { color: '#FFF' },
  
  resultsList: { padding: 8, paddingBottom: 40 },
  columnWrapper: { justifyContent: 'space-between' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 100 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface, marginTop: 16 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurfaceVariant, marginTop: 4 },

  aiBadge: { position: 'absolute', top: 16, left: 16, zIndex: 10, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, borderBottomRightRadius: 0 },
  aiBadgeText: { fontFamily: 'Inter-Black', fontSize: 8, color: '#FFF' },

  // Voice Modal Styles
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 80, paddingHorizontal: 40 },
  closeVoice: { position: 'absolute', top: 60, right: 30, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  voiceMain: { alignItems: 'center', gap: 24 },
  micContainer: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  micCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  voiceStatus: { fontFamily: 'Inter-Bold', fontSize: 16, color: 'rgba(255,255,255,0.6)', letterSpacing: 1 },
  voiceTranscript: { fontFamily: 'Manrope-Bold', fontSize: 28, color: '#FFF', textAlign: 'center', lineHeight: 36 },
  
  voiceHints: { width: '100%', gap: 16 },
  hintsTitle: { fontFamily: 'Inter-Black', fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: 2, textAlign: 'center' },
  hintRow: { gap: 12 },
  hintText: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 12, borderRadius: 16 },

  // Visual Search
  visualContent: { width: width - 48, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 32, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  visualHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  visualTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  visualClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  imageContainer: { width: '100%', aspectRatio: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000', marginBottom: 24, position: 'relative' },
  searchImage: { width: '100%', height: '100%', opacity: 0.7 },
  scannerLine: { position: 'absolute', left: 0, right: 0, top: '50%', height: 2, backgroundColor: colors.primary, shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 10, elevation: 5 },
  cornerTL: { position: 'absolute', top: 20, left: 20, width: 20, height: 20, borderTopWidth: 2, borderLeftWidth: 2, borderColor: colors.primary },
  cornerTR: { position: 'absolute', top: 20, right: 20, width: 20, height: 20, borderTopWidth: 2, borderRightWidth: 2, borderColor: colors.primary },
  cornerBL: { position: 'absolute', bottom: 20, left: 20, width: 20, height: 20, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: colors.primary },
  cornerBR: { position: 'absolute', bottom: 20, right: 20, width: 20, height: 20, borderBottomWidth: 2, borderRightWidth: 2, borderColor: colors.primary },
  visualFooter: { marginBottom: 24 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'center' },
  statusText: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.6)' },
  viewResultsBtn: { backgroundColor: colors.primary, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  viewResultsText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: '#FFF' },
})
