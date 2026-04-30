import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Platform } from 'react-native'
import { useState, useEffect } from 'react'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { formatDistanceToNow } from 'date-fns'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'

export default function ConversationsScreen() {
  const profile = useAuthStore(state => state.profile)
  const [conversations, setConversations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    fetchConversations()

    const sub = supabase
      .channel('conversations_updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'conversations' 
      }, () => {
        fetchConversations()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(sub)
    }
  }, [profile])

  const fetchConversations = async () => {
    if (!profile) return
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        buyer:profiles!conversations_buyer_id_fkey(id, display_name, avatar_url),
        seller:profiles!conversations_seller_id_fkey(id, display_name, avatar_url),
        order:orders(id, status)
      `)
      .or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
      .order('last_message_at', { ascending: false })

    if (data) setConversations(data)
    setLoading(false)
  }

  const renderConversation = ({ item, index }: { item: any, index: number }) => {
    const isBuyer = item.buyer_id === profile?.id
    const otherUser = isBuyer ? item.seller : item.buyer
    
    return (
      <Animated.View entering={FadeInDown.delay(index * 100)}>
        <TouchableOpacity 
          style={styles.chatCard}
          onPress={() => router.push(`/chat/${item.id}`)}
        >
          <Image source={{ uri: otherUser.avatar_url }} style={styles.avatar} />
          <View style={styles.content}>
            <View style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>{otherUser.display_name || 'User'}</Text>
              {item.last_message_at && (
                <Text style={styles.time}>
                  {formatDistanceToNow(new Date(item.last_message_at), { addSuffix: true })}
                </Text>
              )}
            </View>
            <View style={styles.row}>
              <Text style={styles.lastMsg} numberOfLines={1}>
                {item.last_message || 'No messages yet'}
              </Text>
              {item.order && (
                <View style={styles.orderTag}>
                  <Text style={styles.orderTagText}>Order #{item.order.id.substring(0, 4)}</Text>
                </View>
              )}
            </View>
          </View>
          <Feather name="chevron-right" size={18} color="#CED4DA" />
        </TouchableOpacity>
      </Animated.View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
        <TouchableOpacity style={styles.searchBtn}>
          <Feather name="search" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Feather name="message-square" size={40} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySub}>Start a conversation with a buyer or seller to coordinate pickups and payments.</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 64 : 44, paddingBottom: 20 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface },
  searchBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 20 },
  chatCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F3F5', gap: 14 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#F1F3F5' },
  content: { flex: 1, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  time: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD' },
  lastMsg: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', flex: 1 },
  orderTag: { backgroundColor: colors.primary + '10', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  orderTagText: { fontFamily: 'Inter-Bold', fontSize: 10, color: colors.primary, textTransform: 'uppercase' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface, marginBottom: 8 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20 },
})
