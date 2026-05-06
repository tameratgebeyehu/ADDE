import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import QRCode from 'react-native-qrcode-svg'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'

export default function OrderQRScreen() {
  const { id } = useLocalSearchParams()
  const [escrow, setEscrow] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchEscrow()
  }, [id])

  const fetchEscrow = async () => {
    const { data, error } = await supabase
      .from('escrows')
      .select('id, amount, status')
      .eq('order_id', id)
      .single()
    
    if (data) {
      setEscrow(data)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    )
  }

  if (!escrow) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No escrow record found for this order.</Text>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeIn.duration(400)} style={styles.overlay} />
      
      <Animated.View entering={ZoomIn.springify().damping(20)} style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Delivery Confirmation</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Feather name="x" size={24} color={colors.onSurface} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.qrWrapper}>
            <QRCode
              value={escrow.id}
              size={200}
              color={colors.onSurface}
              backgroundColor="#FFFFFF"
            />
          </View>
          
          <Text style={styles.instruction}>
            Show this code to the courier to confirm delivery and release the funds to the seller.
          </Text>

          <View style={styles.detailsBox}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Escrow Amount</Text>
              <Text style={styles.detailValue}>ETB {escrow.amount.toLocaleString()}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailValue, { color: escrow.status === 'released' ? '#40C057' : '#E67700' }]}>
                {escrow.status.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  card: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
  },
  title: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 18,
    color: colors.onSurface,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#FFF',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  instruction: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#6C757D',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  detailsBox: {
    width: '100%',
    backgroundColor: '#F8F9FA',
    borderRadius: radius.xl,
    padding: 16,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: '#6C757D',
  },
  detailValue: {
    fontFamily: 'Manrope-Bold',
    fontSize: 14,
    color: colors.onSurface,
  },
  errorText: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#FFF',
    marginBottom: 20,
  },
  closeBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  closeBtnText: {
    fontFamily: 'Inter-Bold',
    color: '#FFF',
  }
})
