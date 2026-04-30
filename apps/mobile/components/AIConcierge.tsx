import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
  Dimensions, Modal
} from 'react-native'
import { useState, useRef, useEffect } from 'react'
import Animated, { FadeInUp, FadeInLeft, FadeInRight, SlideInUp } from 'react-native-reanimated'
import { Feather } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { colors } from '@adde/ui'
import { supabase } from '@/lib/supabase'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'

const { width: SW, height: SH } = Dimensions.get('window')

type Message = {
  id: string
  role: 'user' | 'ai'
  text: string
  products?: any[]
}

const SUGGESTIONS = [
  'Shoes under 2000 ETB',
  'Electronics above 5000',
  'Handmade clothing',
]

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

export default function AIConcierge() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'ai',
      text: "Hi! I'm your ADDE AI Concierge. Tell me what you're looking for — or describe your budget — and I'll find the perfect items for you. ✨",
    },
  ])
  const flatRef = useRef<FlatList>(null)

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }, [messages, loading])

  const sendMessage = async () => {
    if (!input.trim()) return
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-concierge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY || '',
        },
        body: JSON.stringify({ query: userMsg.text }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: data.message || "Here's what I found:",
        products: data.products || [],
      }])
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: "I'm having trouble connecting right now. Please try again.",
      }])
    } finally {
      setLoading(false)
    }
  }

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user'
    return (
      <Animated.View
        entering={isUser ? FadeInRight.duration(300) : FadeInLeft.duration(300)}
        style={[styles.msgRow, isUser && styles.msgRowUser]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Feather name="cpu" size={14} color={colors.primary} />
          </View>
        )}
        <View style={{ flex: 1, maxWidth: SW * 0.72 }}>
          <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
            <Text style={[styles.bubbleText, isUser && { color: '#fff' }]}>{item.text}</Text>
          </View>

          {/* Product Cards inline in chat */}
          {item.products && item.products.length > 0 && (
            <FlatList
              data={item.products}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={p => p.id}
              contentContainerStyle={{ gap: 10, paddingVertical: 10 }}
              renderItem={({ item: p }) => (
                <TouchableOpacity
                  style={styles.productCard}
                  onPress={() => { setOpen(false); router.push(`/product/${p.id}` as any) }}
                  activeOpacity={0.85}
                >
                  <View style={styles.productImage}>
                    {p.images?.[0] ? (
                      <Image source={{ uri: p.images[0] }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <Feather name="tag" size={20} color={colors.onSurfaceVariant} />
                    )}
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productTitle} numberOfLines={2}>{p.title}</Text>
                    <Text style={styles.productPrice}>{Number(p.price).toLocaleString()} ETB</Text>
                    <View style={styles.productBtn}>
                      <Text style={styles.productBtnText}>View Item</Text>
                      <Feather name="arrow-right" size={10} color={colors.primary} />
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </Animated.View>
    )
  }

  return (
    <>
      {/* Floating Trigger Button */}
      {!open && (
        <Animated.View entering={FadeInUp.delay(600)} style={styles.fab}>
          <TouchableOpacity onPress={() => setOpen(true)} activeOpacity={0.85}>
            <LinearGradient colors={[colors.primary, colors.accent || colors.primary]} style={styles.fabGradient}>
              <Feather name="cpu" size={22} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Chat Modal */}
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modal}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerAvatar}>
                <Feather name="cpu" size={18} color={colors.primary} />
                <View style={styles.onlineDot} />
              </View>
              <View>
                <Text style={styles.headerTitle}>ADDE AI</Text>
                <Text style={styles.headerSub}>Smart Shopping Assistant</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setOpen(false)} style={styles.closeBtn}>
              <Feather name="x" size={20} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <FlatList
            ref={flatRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={m => m.id}
            contentContainerStyle={styles.messages}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={loading ? (
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.typingText}>Analyzing catalog...</Text>
              </View>
            ) : null}
          />

          {/* Suggestions */}
          <FlatList
            data={SUGGESTIONS}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={s => s}
            contentContainerStyle={styles.suggestions}
            renderItem={({ item: s }) => (
              <TouchableOpacity style={styles.suggestionChip} onPress={() => setInput(s)}>
                <Text style={styles.suggestionText}>{s}</Text>
              </TouchableOpacity>
            )}
          />

          {/* Input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="E.g. Laptop under 80k..."
              placeholderTextColor={colors.onSurfaceVariant}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              editable={!loading}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]}
              onPress={sendMessage}
              disabled={!input.trim() || loading}
            >
              <Feather name="send" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', bottom: 100, right: 20 },
  fabGradient: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },

  modal: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, paddingTop: 24, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  onlineDot: { position: 'absolute', top: 0, right: 0, width: 10, height: 10, borderRadius: 5, backgroundColor: '#22C55E', borderWidth: 2, borderColor: colors.background },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 16, color: colors.onSurface },
  headerSub: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.onSurfaceVariant },
  closeBtn: { padding: 8 },

  messages: { padding: 16, gap: 12, paddingBottom: 8 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { flexDirection: 'row-reverse' },
  aiAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleAI: { backgroundColor: colors.surfaceContainer, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.glassBorder },
  bubbleText: { fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface, lineHeight: 20 },

  productCard: { width: 140, backgroundColor: colors.surfaceContainer, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder },
  productImage: { width: '100%', height: 110, backgroundColor: colors.surfaceVariant, alignItems: 'center', justifyContent: 'center' },
  productInfo: { padding: 10 },
  productTitle: { fontFamily: 'Inter-SemiBold', fontSize: 12, color: colors.onSurface, lineHeight: 16 },
  productPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: 13, color: colors.primary, marginTop: 4 },
  productBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  productBtnText: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.primary },

  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.surfaceContainer, borderRadius: 16, alignSelf: 'flex-start', marginTop: 8, borderWidth: 1, borderColor: colors.glassBorder },
  typingText: { fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onSurfaceVariant },

  suggestions: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  suggestionChip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.primary + '12', borderRadius: 20, borderWidth: 1, borderColor: colors.primary + '25' },
  suggestionText: { fontFamily: 'Inter-SemiBold', fontSize: 12, color: colors.primary },

  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.glassBorder, paddingBottom: Platform.OS === 'ios' ? 28 : 12 },
  input: { flex: 1, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.glassBorder, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
})
