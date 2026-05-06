import React, { useState, useRef, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, Image
} from 'react-native'
import { Stack, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { colors, fontSizes, radius, spacing } from '@adde/ui'
import { supabase } from '@/lib/supabase'

interface Message {
  id: string
  role: 'user' | 'ai'
  text: string
  products?: any[]
}

export default function AIChatScreen() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      text: "Hi! I'm your ADDE AI Concierge. What are you looking for today? You can specify prices, categories, or just describe the item."
    }
  ])
  const [loading, setLoading] = useState(false)
  const scrollViewRef = useRef<ScrollView>(null)

  const handleSend = async () => {
    if (!input.trim()) return

    const userText = input.trim()
    const newMsg: Message = { id: Date.now().toString(), role: 'user', text: userText }
    
    setMessages(prev => [...prev, newMsg])
    setInput('')
    setLoading(true)

    // Scroll to bottom
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100)

    try {
      // In production, we'd use process.env.EXPO_PUBLIC_SUPABASE_URL
      // Using direct RPC call here for the mobile app since it's already authenticated
      // Wait, the edge function handles the NLP parsing and embedding generation.
      // So we must call the edge function via supabase.functions.invoke
      const { data, error } = await supabase.functions.invoke('search-ai', {
        body: { query: userText }
      })

      if (error) throw error

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: data.message || "Here's what I found based on your request:",
        products: data.products
      }

      setMessages(prev => [...prev, aiMsg])
    } catch (error) {
      console.error(error)
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: "I'm having trouble analyzing the catalog right now. Please try again."
      }])
    } finally {
      setLoading(false)
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }

  const renderProductCard = (p: any) => (
    <TouchableOpacity 
      key={p.id} 
      style={styles.productCard}
      onPress={() => router.push(`/product/${p.id}`)}
      activeOpacity={0.9}
    >
      <Image 
        source={{ uri: p.images?.[0] || 'https://via.placeholder.com/150' }} 
        style={styles.productImage} 
      />
      <View style={styles.productInfo}>
        <Text style={styles.productTitle} numberOfLines={1}>{p.title}</Text>
        <Text style={styles.productPrice}>{p.price} ETB</Text>
      </View>
    </TouchableOpacity>
  )

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen options={{
        title: 'ADDE AI',
        headerTitleStyle: { fontFamily: 'Manrope-Bold' },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerLeft: () => (
          <TouchableOpacity onPress={() => router.back()} style={{ marginLeft: 8 }}>
            <Feather name="chevron-left" size={24} color={colors.onBackground} />
          </TouchableOpacity>
        ),
      }} />

      <ScrollView 
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.dateHeader}>Today</Text>
        
        {messages.map(msg => (
          <View key={msg.id} style={[styles.messageWrapper, msg.role === 'user' ? styles.messageWrapperUser : styles.messageWrapperAI]}>
            {msg.role === 'ai' && (
              <View style={styles.aiAvatar}>
                <Feather name="cpu" size={14} color="#FFF" />
              </View>
            )}
            
            <View style={styles.messageContent}>
              <View style={[styles.bubble, msg.role === 'user' ? styles.bubbleUser : styles.bubbleAI]}>
                <Text style={[styles.messageText, msg.role === 'user' ? styles.messageTextUser : styles.messageTextAI]}>
                  {msg.text}
                </Text>
              </View>

              {/* Horizontal Product Carousel inside Chat */}
              {msg.products && msg.products.length > 0 && (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.productsScroll}
                >
                  {msg.products.map(renderProductCard)}
                </ScrollView>
              )}
            </View>
          </View>
        ))}

        {loading && (
          <View style={[styles.messageWrapper, styles.messageWrapperAI]}>
            <View style={styles.aiAvatar}>
              <Feather name="cpu" size={14} color="#FFF" />
            </View>
            <View style={[styles.bubble, styles.bubbleAI, styles.loadingBubble]}>
              <ActivityIndicator size="small" color={colors.secondary} />
              <Text style={styles.loadingText}>Analyzing catalog...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="E.g. Gaming laptop under 80k..."
            placeholderTextColor={colors.onBackground + '50'}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity 
            style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || loading}
          >
            <Feather name="send" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  dateHeader: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.onBackground + '50',
    fontFamily: 'Inter-Medium',
    marginBottom: spacing[8],
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: spacing[6],
    maxWidth: '100%',
  },
  messageWrapperUser: {
    justifyContent: 'flex-end',
  },
  messageWrapperAI: {
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  messageContent: {
    maxWidth: '85%',
  },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 4,
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  bubbleUser: {
    backgroundColor: colors.secondary,
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.secondary + '20',
    borderBottomLeftRadius: 4,
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  messageText: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodySm,
    lineHeight: 20,
  },
  messageTextUser: {
    color: '#FFF',
  },
  messageTextAI: {
    color: colors.onBackground,
  },
  loadingText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: colors.onBackground + '60',
  },
  productsScroll: {
    paddingTop: 12,
    gap: 12,
  },
  productCard: {
    width: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.secondary + '20',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 100,
    backgroundColor: colors.onBackground + '05',
  },
  productInfo: {
    padding: 8,
  },
  productTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 12,
    color: colors.onBackground,
  },
  productPrice: {
    fontFamily: 'Inter-Black',
    fontSize: 11,
    color: colors.secondary,
    marginTop: 4,
  },
  inputContainer: {
    padding: spacing[4],
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.onBackground + '10',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.secondary + '30',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    height: 40,
    paddingHorizontal: 12,
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodySm,
    color: colors.onBackground,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: colors.onBackground + '20',
  },
})
