import { useState, useEffect, useRef } from 'react'
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import Animated, { FadeIn, SlideInBottom } from 'react-native-reanimated'
import { BlurView } from 'expo-blur'

export default function OrderChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)
  const [messages, setMessages] = useState<any[]>([])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [participants, setParticipants] = useState<Record<string, any>>({})
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    fetchMessages()
    fetchParticipants()
    
    const subscription = supabase
      .channel(`order_chat_${id}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages', 
        filter: `order_id=eq.${id}` 
      }, async (payload) => {
        // Avoid duplicate for sender (handled by optimistic UI)
        if (payload.new.sender_id === profile?.id) return;
        
        // Fetch sender profile if not in cache
        if (!participants[payload.new.sender_id]) {
           const { data: p } = await supabase.from('profiles').select('display_name, role').eq('id', payload.new.sender_id).single()
           if (p) setParticipants(prev => ({ ...prev, [payload.new.sender_id]: p }))
        }
        
        setMessages(prev => [...prev, payload.new])
      })
      .subscribe()

    return () => { subscription.unsubscribe() }
  }, [id])

  const fetchParticipants = async () => {
    const { data: order } = await supabase
      .from('orders')
      .select('buyer_id, assigned_courier_id, store:store_id(owner_id)')
      .eq('id', id)
      .single()
    
    if (order) {
      const ids = [order.buyer_id, order.assigned_courier_id, order.store?.owner_id].filter(Boolean)
      const { data: profiles } = await supabase.from('profiles').select('id, display_name, role').in('id', ids)
      const pMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {})
      setParticipants(pMap)
    }
  }

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('order_id', id)
      .order('created_at', { ascending: true })
    
    if (data) setMessages(data)
    setLoading(false)
  }

  const sendMessage = async () => {
    if (!inputText.trim() || sending) return
    const content = inputText.trim()
    setInputText('')
    
    // Optimistic Update
    const tempId = `temp-${Date.now()}`
    const newMessage = {
      id: tempId,
      order_id: id,
      sender_id: profile?.id,
      content: content,
      created_at: new Date().toISOString(),
      sending: true
    }
    
    setMessages(prev => [...prev, newMessage])
    setSending(true)

    const { data, error } = await supabase
      .from('messages')
      .insert({
        order_id: id,
        sender_id: profile?.id,
        content: content
      })
      .select()
      .single()

    if (error) {
      setMessages(prev => prev.filter(m => m.id !== tempId))
      alert('Failed to send message')
      setInputText(content)
    } else {
      // Replace optimistic message with real one
      setMessages(prev => prev.map(m => m.id === tempId ? data : m))
    }
    setSending(false)
  }

  const renderMessage = ({ item, index }: any) => {
    const isMe = item.sender_id === profile?.id
    const sender = participants[item.sender_id]
    const roleLabel = sender?.role?.toUpperCase() || 'USER'
    
    return (
      <Animated.View 
        entering={FadeIn.delay(index * 50)}
        style={[
          styles.messageWrapper,
          isMe ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start' }
        ]}
      >
        {!isMe && (
          <Text style={styles.senderName}>{sender?.display_name || 'Loading...'} • {roleLabel}</Text>
        )}
        <View 
          style={[
            styles.messageBubble, 
            isMe ? styles.myMessage : styles.theirMessage,
            item.sending && { opacity: 0.7 }
          ]}
        >
          <Text style={[styles.messageText, isMe ? styles.myText : styles.theirText]}>
            {item.content}
          </Text>
          <View style={styles.messageFooter}>
             <Text style={[styles.timeText, isMe ? styles.myTime : styles.theirTime]}>
               {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </Text>
             {isMe && item.sending && (
               <Feather name="clock" size={10} color="rgba(255,255,255,0.4)" style={{ marginLeft: 4 }} />
             )}
          </View>
        </View>
      </Animated.View>
    )
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <BlurView intensity={30} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
           <Text style={styles.headerTitle}>Delivery Support</Text>
           <Text style={styles.headerSub}>Order #{id.slice(0, 8).toUpperCase()}</Text>
        </View>
        <TouchableOpacity style={styles.callBtn}>
           <Feather name="phone" size={20} color={colors.primary} />
        </TouchableOpacity>
      </BlurView>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#ADB5BD"
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <TouchableOpacity 
          style={[styles.sendBtn, !inputText.trim() && styles.disabledSend]} 
          onPress={sendMessage}
          disabled={!inputText.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Feather name="send" size={18} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F1F3F5', flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerInfo: { flex: 1 },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  headerSub: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant, textTransform: 'uppercase', marginTop: 2 },
  callBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },

  listContent: { padding: 20, paddingBottom: 40 },
  messageWrapper: { marginBottom: 16, maxWidth: '85%' },
  senderName: { fontFamily: 'Inter-Black', fontSize: 9, color: colors.onSurfaceVariant, marginBottom: 4, marginLeft: 12, opacity: 0.6 },
  messageBubble: { padding: 16, borderRadius: 24 },
  myMessage: { backgroundColor: colors.onSurface, borderBottomRightRadius: 4 },
  theirMessage: { backgroundColor: '#F1F3F5', borderBottomLeftRadius: 4 },
  messageText: { fontFamily: 'Inter-Medium', fontSize: 15, lineHeight: 22 },
  myText: { color: '#FFF' },
  theirText: { color: colors.onSurface },
  messageFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 6, justifyContent: 'flex-end' },
  timeText: { fontSize: 9, fontFamily: 'Inter-Bold' },
  myTime: { color: 'rgba(255,255,255,0.4)', textAlign: 'right' },
  theirTime: { color: '#ADB5BD' },

  inputContainer: { padding: 16, paddingBottom: Platform.OS === 'ios' ? 40 : 16, borderTopWidth: 1, borderTopColor: '#F1F3F5', flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  input: { flex: 1, backgroundColor: '#F8F9FA', borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, maxHeight: 120, fontFamily: 'Inter-Medium', fontSize: 15, color: colors.onSurface },
  sendBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  disabledSend: { backgroundColor: '#DEE2E6' }
})
