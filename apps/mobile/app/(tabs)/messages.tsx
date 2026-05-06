import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform
} from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { formatDistanceToNow } from 'date-fns'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { memo, useCallback } from 'react'

// --- Memoized Conversation Card ---
const ConversationCard = memo(({ item, myId }: { item: any; myId: string }) => {
  const other = item.buyer_id === myId ? item.seller : item.buyer
  const hasUnread = item.unread_count > 0

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/chat/${item.id}`)}
      activeOpacity={0.7}
    >
      {/* Avatar + online dot */}
      <View style={styles.avatarWrap}>
        {other?.avatar_url ? (
          <Image source={{ uri: other.avatar_url }} style={styles.avatar} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarInitial}>{other?.display_name?.[0]?.toUpperCase() || '?'}</Text>
          </View>
        )}
        {/* Online indicator (static for now) */}
        <View style={styles.onlineDot} />
      </View>

      {/* Content */}
      <View style={styles.cardContent}>
        <View style={styles.topRow}>
          <Text style={[styles.userName, hasUnread && styles.userNameBold]} numberOfLines={1}>
            {other?.display_name || 'ADDE User'}
          </Text>
          {item.last_message_at && (
            <Text style={styles.timeText}>
              {formatDistanceToNow(new Date(item.last_message_at), { addSuffix: false })}
            </Text>
          )}
        </View>
        <View style={styles.bottomRow}>
          <Text
            style={[styles.lastMessage, hasUnread && styles.lastMessageBold]}
            numberOfLines={1}
          >
            {item.last_message || 'Start the conversation…'}
          </Text>
          {hasUnread && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{item.unread_count > 9 ? '9+' : item.unread_count}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  )
})

// --- Seller quick-reply toolbar ---
function SellerQuickBar() {
  const profile = useAuthStore(state => state.profile)
  if (profile?.role !== 'seller') return null
  return (
    <Animated.View entering={FadeInDown.delay(100)} style={styles.quickBar}>
      <Feather name="zap" size={14} color={colors.primary} />
      <Text style={styles.quickBarText}>Quick Replies:</Text>
      {['Available', 'On my way', 'Sent'].map(r => (
        <TouchableOpacity key={r} style={styles.quickChip}>
          <Text style={styles.quickChipText}>{r}</Text>
        </TouchableOpacity>
      ))}
    </Animated.View>
  )
}

// --- Main ---
export default function MessagesScreen() {
  const profile = useAuthStore(state => state.profile)

  const { data: conversations, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['conversations', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return []
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          buyer:profiles!conversations_buyer_id_fkey(id, display_name, avatar_url),
          seller:profiles!conversations_seller_id_fkey(id, display_name, avatar_url)
        `)
        .or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
        .order('last_message_at', { ascending: false })

      if (error) throw error
      return data
    },
    enabled: !!profile?.id,
    staleTime: 30_000,
  })

  const renderItem = useCallback(
    ({ item }: { item: any }) => <ConversationCard item={item} myId={profile?.id || ''} />,
    [profile?.id]
  )

  const keyExtractor = useCallback((item: any) => item.id, [])

  if (isLoading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  )

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={styles.headerRight}>
          {conversations && conversations.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{conversations.length}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.headerBtn}>
            <Feather name="edit" size={20} color={colors.onSurface} />
          </TouchableOpacity>
        </View>
      </View>

      <SellerQuickBar />

      {(!conversations || conversations.length === 0) ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBox}>
            <Feather name="message-circle" size={40} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySub}>When you message sellers or buyers, your chats will appear here.</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => router.push('/')}>
            <Text style={styles.browseBtnText}>Explore Marketplace</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: colors.glassBorder, backgroundColor: '#FFF',
  },
  headerTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: colors.onSurface },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countBadge: { backgroundColor: colors.primary + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  countText: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary },
  headerBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },

  quickBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.primary + '05', borderBottomWidth: 1, borderBottomColor: colors.glassBorder, flexWrap: 'nowrap' },
  quickBarText: { fontFamily: 'Inter-Bold', fontSize: 11, color: colors.primary },
  quickChip: { backgroundColor: colors.primary + '10', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full },
  quickChipText: { fontFamily: 'Inter-Medium', fontSize: 11, color: colors.primary },

  list: { paddingVertical: 8 },
  separator: { height: 1, backgroundColor: '#F8F9FA', marginHorizontal: 16 },

  card: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#FFF' },
  avatarWrap: { position: 'relative', marginRight: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarPlaceholder: { backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.primary },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#40C057', borderWidth: 2, borderColor: '#FFF' },

  cardContent: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  userName: { fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.onSurface, flex: 1, marginRight: 8 },
  userNameBold: { fontFamily: 'Inter-Bold' },
  timeText: { fontFamily: 'Inter-Regular', fontSize: 12, color: '#ADB5BD' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lastMessage: { flex: 1, fontFamily: 'Inter-Regular', fontSize: 13, color: '#ADB5BD' },
  lastMessageBold: { fontFamily: 'Inter-SemiBold', color: '#495057' },
  unreadBadge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  unreadText: { fontFamily: 'Inter-Black', fontSize: 10, color: '#FFF' },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyIconBox: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 22, color: colors.onSurface, marginBottom: 10 },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20, marginBottom: 28 },
  browseBtn: { backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: radius.full },
  browseBtnText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: '#FFF' },
})
