import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, ZoomIn, FadeInUp } from 'react-native-reanimated'

import { useAuthStore } from '@/store/auth.store'
import { i18n } from '@/lib/i18n'

export default function HandshakeSuccessScreen() {
  const { orderId, amount, storeName, buyerId } = useLocalSearchParams()
  const profile = useAuthStore(state => state.profile)
  
  const isBuyer = profile?.id === buyerId

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.content}>
        <Animated.View entering={ZoomIn.duration(600)} style={styles.successRing}>
          <LinearGradient colors={['#40C057', '#2B8A3E']} style={styles.ringGradient}>
            <Feather name="check" size={64} color="#FFF" />
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={styles.textGroup}>
          <Text style={styles.title}>{isBuyer ? 'Package Received!' : 'Delivery Verified!'}</Text>
          <Text style={styles.subtitle}>
            Order #{orderId?.slice(0, 8).toUpperCase()} has been finalized and {isBuyer ? 'your payment' : 'funds'} released.
          </Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.delay(500)} style={styles.trustBoost}>
          <LinearGradient colors={['#FFD43B', '#F59F00']} style={styles.boostGradient}>
            <Feather name="star" size={14} color="#FFF" />
            <Text style={styles.boostText}>Trust Score +5</Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(500)} style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{isBuyer ? 'Payment Confirmed' : 'Settlement Amount'}</Text>
            <Text style={styles.summaryValue}>ETB {parseFloat(amount as string || '0').toLocaleString()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{isBuyer ? 'Store' : 'Buyer ID'}</Text>
            <Text style={styles.summaryValue}>{isBuyer ? storeName : (buyerId as string)?.slice(0, 8).toUpperCase()}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.trustBadge}>
            <Feather name="shield" size={16} color="#40C057" />
            <Text style={styles.trustText}>EScrow funds successfully {isBuyer ? 'released' : 'transferred'}</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(700)} style={styles.infoBox}>
          <Feather name="info" size={18} color={colors.primary} />
          <Text style={styles.infoText}>
            The funds have been transferred to your seller vault. You can withdraw them to your bank account or Telebirr instantly.
          </Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push(`/reviews/create?orderId=${orderId}`)}>
          <Feather name="edit-3" size={20} color="#FFF" />
          <Text style={styles.primaryBtnText}>Rate Transaction</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.replace(isBuyer ? '/(tabs)' : '/seller/dashboard')}>
          <Text style={styles.secondaryBtnText}>{isBuyer ? 'Continue Shopping' : 'Back to Dashboard'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  
  successRing: { width: 140, height: 140, borderRadius: 70, marginBottom: 40, elevation: 12, shadowColor: '#40C057', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 15 },
  ringGradient: { flex: 1, borderRadius: 70, alignItems: 'center', justifyContent: 'center' },
  
  textGroup: { alignItems: 'center', marginBottom: 40 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 28, color: '#343A40', textAlign: 'center' },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 16, color: '#6C757D', textAlign: 'center', marginTop: 12, lineHeight: 24, paddingHorizontal: 20 },

  summaryCard: { width: '100%', backgroundColor: '#F8F9FA', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: '#F1F3F5', marginBottom: 24 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  summaryLabel: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD' },
  summaryValue: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#343A40' },
  divider: { height: 1, backgroundColor: '#DEE2E6', marginVertical: 8, marginBottom: 20 },
  trustBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  trustText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#40C057', letterSpacing: 0.5, textTransform: 'uppercase' },

  trustBoost: { position: 'absolute', top: 120, right: 60, transform: [{ rotate: '12deg' }] },
  boostGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, elevation: 4 },
  boostText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#FFF' },

  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primary + '08', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.primary + '15' },
  infoText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 13, color: '#495057', lineHeight: 18 },

  footer: { padding: 24, paddingBottom: 48, gap: 12 },
  primaryBtn: { backgroundColor: colors.primary, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 4, flexDirection: 'row', gap: 10 },
  primaryBtnText: { fontFamily: 'Manrope-Bold', fontSize: 17, color: '#FFF' },
  secondaryBtn: { height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DEE2E6' },
  secondaryBtnText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#495057' },
})
