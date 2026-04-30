import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Image } from 'expo-image'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, ORDER_STATUS_CONFIG } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { format } from 'date-fns'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInUp, SlideInRight } from 'react-native-reanimated'

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useAuthStore(state => state.profile)
  const [messages, setMessages] = useState<any[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [conversation, setConversation] = useState<any>(null)
  const [order, setOrder] = useState<any>(null)

  useEffect(() => {
    fetchConversation()
    fetchMessages()

    const channel = supabase
      .channel(`chat:${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` },
        (payload) => {
          setMessages((current) => [payload.new, ...current])
          if (payload.new.sender_id !== profile?.id) markAsRead(payload.new.id)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  const fetchConversation = async () => {
    const { data } = await supabase
      .from('conversations')
      .select(`
        *,
        buyer:profiles!conversations_buyer_id_fkey(id, display_name, avatar_url),
        seller:profiles!conversations_seller_id_fkey(id, display_name, avatar_url)
      `)
      .eq('id', id)
      .single()

    if (data) {
      setConversation(data)
      if (data.order_id) fetchOrderDetails(data.order_id)
    }
  }

  const fetchOrderDetails = async (orderId: string) => {
    const { data } = await supabase
      .from('orders')
      .select('id, status, total, order_items(products(title, images))')
      .eq('id', orderId)
      .single()
    if (data) setOrder(data)
  }

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: false }) // Inverted for performance

    if (data) {
      setMessages(data)
      const unread = data.filter(m => m.sender_id !== profile?.id && !m.is_read)
      if (unread.length > 0) unread.forEach(m => markAsRead(m.id))
    }
    setLoading(false)
  }

  const markAsRead = async (messageId: string) => {
    await supabase.from('messages').update({ is_read: true }).eq('id', messageId)
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !profile) return
    const content = newMessage.trim()
    setNewMessage('')

    const { error } = await supabase.from('messages').insert({
      conversation_id: id,
      sender_id: profile.id,
      content: content,
    })

    if (!error) {
      await supabase.from('conversations').update({
        last_message: content,
        last_message_at: new Date().toISOString()
      }).eq('id', id)
    }
  }

  const otherUser = useMemo(() => 
    conversation?.buyer_id === profile?.id ? conversation?.seller : conversation?.buyer
  , [conversation, profile])

  const renderMessage = useCallback(({ item }: { item: any }) => {
    const isMine = item.sender_id === profile?.id
    return (
      <View style={[styles.msgRow, isMine ? styles.myMsgRow : styles.theirMsgRow]}>
        <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
          <Text style={[styles.msgText, isMine ? styles.myMsgText : styles.theirMsgText]}>{item.content}</Text>
          <View style={styles.msgFooter}>
            <Text style={[styles.timeText, isMine ? styles.myTimeText : styles.theirTimeText]}>
              {format(new Date(item.created_at), 'HH:mm')}
            </Text>
            {isMine && (
              <Feather 
                name={item.is_read ? "check-circle" : "check"} 
                size={12} 
                color={item.is_read ? "#FFF" : "rgba(255,255,255,0.6)"} 
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
        </View>
      </View>
    )
  }, [profile])

  if (loading) return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>

  const statusConfig = order ? ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG] : null

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Feather name="chevron-left" size={28} color={colors.onSurface} />
        </TouchableOpacity>
        
        <View style={styles.headerMain}>
          <Image source={{ uri: otherUser?.avatar_url }} style={styles.headerAvatar} />
          <View>
            <Text style={styles.headerName} numberOfLines={1}>{otherUser?.display_name || 'User'}</Text>
            <View style={styles.statusRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.statusText}>Active now</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.iconBtn}>
          <Feather name="more-vertical" size={22} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      {order && (
        <Animated.View entering={FadeInUp} style={styles.orderContext}>
          <Image source={{ uri: order.order_items[0]?.products?.images?.[0] }} style={styles.orderImg} />
          <View style={{ flex: 1 }}>
            <Text style={styles.orderTitle} numberOfLines={1}>Order #{order.id.substring(0, 8)}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig?.color + '15' }]}>
              <Text style={[styles.statusBadgeText, { color: statusConfig?.color }]}>{statusConfig?.label}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.viewOrderBtn} onPress={() => router.push(`/order/${order.id}`)}>
            <Text style={styles.viewOrderText}>Details</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        inverted
        showsVerticalScrollIndicator={false}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.inputArea}>
          <TouchableOpacity style={styles.actionBtn}>
            <Feather name="plus" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Type your message..."
            placeholderTextColor="#ADB5BD"
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            maxHeight={100}
          />
          <TouchableOpacity 
            style={[styles.sendBtn, !newMessage.trim() && styles.sendDisabled]}
            onPress={sendMessage}
            disabled={!newMessage.trim()}
          >
            <LinearGradient colors={[colors.primary, '#1D4539']} style={styles.sendGradient}>
              <Feather name="send" size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 60, paddingBottom: 16, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 8 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F3F5' },
  headerName: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#2D6A4F' },
  statusText: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#6C757D' },

  orderContext: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  orderImg: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#F1F3F5' },
  orderTitle: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, marginTop: 4 },
  statusBadgeText: { fontFamily: 'Inter-Bold', fontSize: 10, textTransform: 'uppercase' },
  viewOrderBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: colors.glassBorder },
  viewOrderText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.onSurface },

  listContent: { padding: 20, paddingBottom: 10 },
  msgRow: { marginBottom: 12, flexDirection: 'row' },
  myMsgRow: { justifyContent: 'flex-end' },
  theirMsgRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', padding: 14, borderRadius: 20 },
  myBubble: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirBubble: { backgroundColor: '#FFF', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.glassBorder },
  msgText: { fontFamily: 'Inter-Regular', fontSize: 15, lineHeight: 22 },
  myMsgText: { color: '#FFF' },
  theirMsgText: { color: colors.onSurface },
  msgFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
  timeText: { fontFamily: 'Inter-Regular', fontSize: 10 },
  myTimeText: { color: 'rgba(255,255,255,0.7)' },
  theirTimeText: { color: '#ADB5BD' },

  inputArea: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: colors.glassBorder },
  actionBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, backgroundColor: '#F8F9FA', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface, borderWidth: 1, borderColor: colors.glassBorder },
  sendBtn: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  sendGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.5 },
})
