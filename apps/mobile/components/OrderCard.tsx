import React, { memo } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { colors, radius, ORDER_STATUS_CONFIG } from '@adde/ui'

interface OrderCardProps {
  order: any
}

export const OrderCard = memo(({ order }: OrderCardProps) => {
  const statusConfig = ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG]
  const date = new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const firstItem = order.order_items[0]
  const otherItemsCount = order.order_items.length - 1

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/order/${order.id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View style={styles.storeInfo}>
          <Feather name="shopping-bag" size={16} color={colors.onSurface} />
          <Text style={styles.storeName}>{order.stores.name}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '15' }]}>
          <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.itemRow}>
          <Text style={styles.qtyText}>{firstItem.quantity}x</Text>
          <Text style={styles.itemTitle} numberOfLines={1}>{firstItem.products.title}</Text>
        </View>
        {otherItemsCount > 0 && (
          <Text style={styles.moreItemsText}>+ {otherItemsCount} more item{otherItemsCount > 1 ? 's' : ''}</Text>
        )}
      </View>

      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.dateText}>{date}</Text>
          <Text style={styles.totalText}>ETB {order.total.toLocaleString()}</Text>
        </View>
        
        <View style={styles.actions}>
          {(order.status === 'confirmed' || order.status === 'shipped' || order.status === 'out_for_delivery') && (
            <TouchableOpacity 
              style={styles.qrBtn} 
              onPress={() => router.push(`/orders/${order.id}/qr`)}
            >
              <Feather name="maximize" size={14} color="#FFF" />
              <Text style={styles.trackBtnText}>Show QR</Text>
            </TouchableOpacity>
          )}
          {(order.status === 'shipped' || order.status === 'out_for_delivery') && (
            <TouchableOpacity 
              style={styles.trackBtn} 
              onPress={() => router.push(`/orders/${order.id}/tracking`)}
            >
              <Feather name="navigation" size={14} color="#FFF" />
              <Text style={styles.trackBtnText}>Track</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={styles.chatBtn}
            onPress={() => router.push(`/orders/${order.id}/chat`)}
          >
            <Feather name="message-square" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  )
})

const styles = StyleSheet.create({
  card: { 
    backgroundColor: '#FFF', 
    borderRadius: radius.xl, 
    padding: 16, 
    marginBottom: 12,
    borderWidth: 1, 
    borderColor: colors.glassBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F8F9FA' },
  storeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  storeName: { fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.onSurface },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' },
  
  cardBody: { marginBottom: 12 },
  itemRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  qtyText: { fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary },
  itemTitle: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  moreItemsText: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant, marginTop: 4, marginLeft: 32 },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F8F9FA' },
  dateText: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.onSurfaceVariant },
  totalText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },

  actions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  qrBtn: { backgroundColor: colors.onSurface, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, shadowColor: colors.onSurface, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  trackBtn: { backgroundColor: colors.secondary, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, shadowColor: colors.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  trackBtnText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#FFF' },
  chatBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.primary + '15' }
})
