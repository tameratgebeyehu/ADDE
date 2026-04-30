import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native'
import { router } from 'expo-router'
import { useSettingsStore } from '@/store/settings.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown } from 'react-native-reanimated'

export default function NotificationSettingsScreen() {
  const { 
    notificationsEnabled, setNotificationsEnabled,
    notificationToggles, setNotificationToggle 
  } = useSettingsStore()

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Alert Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(100)} style={styles.mainToggleCard}>
          <View style={styles.toggleInfo}>
            <Text style={styles.toggleTitle}>Push Notifications</Text>
            <Text style={styles.toggleDesc}>Master switch for all mobile alerts</Text>
          </View>
          <Switch 
            value={notificationsEnabled} 
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: '#DEE2E6', true: colors.primary }}
            thumbColor="#FFF"
          />
        </Animated.View>

        {notificationsEnabled && (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
            <Text style={styles.sectionLabel}>MARKETPLACE ALERTS</Text>
            <View style={styles.card}>
              <ToggleRow 
                icon="shopping-bag" 
                color="#1C7ED6"
                title="Order Tracking" 
                desc="Updates on shipping and delivery" 
                value={notificationToggles.orders}
                onToggle={(val) => setNotificationToggle('orders', val)}
              />
              <ToggleRow 
                icon="credit-card" 
                color="#0CA678"
                title="Wallet & Payments" 
                desc="Receipts and escrow releases" 
                value={notificationToggles.wallet}
                onToggle={(val) => setNotificationToggle('wallet', val)}
              />
              <ToggleRow 
                icon="trending-down" 
                color="#F59F00"
                title="Price Alerts" 
                desc="Drops on items in your wishlist" 
                value={notificationToggles.priceAlerts}
                onToggle={(val) => setNotificationToggle('priceAlerts', val)}
                last
              />
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 32 }]}>MARKETING & DEALS</Text>
            <View style={styles.card}>
              <ToggleRow 
                icon="percent" 
                color="#F03E3E"
                title="Promotions" 
                desc="Discounts and daily marketplace deals" 
                value={notificationToggles.marketing}
                onToggle={(val) => setNotificationToggle('marketing', val)}
                last
              />
            </View>
          </Animated.View>
        )}

        <Text style={styles.footerInfo}>
          ADDE respects your time. We promise not to send more than 3 non-transactional alerts per day.
        </Text>
      </ScrollView>
    </View>
  )
}

function ToggleRow({ icon, color, title, desc, value, onToggle, last = false }: any) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <View style={[styles.iconBox, { backgroundColor: color + '10' }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDesc}>{desc}</Text>
      </View>
      <Switch 
        value={value} 
        onValueChange={onToggle}
        trackColor={{ false: '#DEE2E6', true: color }}
        thumbColor="#FFF"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  header: { paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },
  
  content: { padding: 20 },
  
  mainToggleCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primary, padding: 24, borderRadius: 24, marginBottom: 32, elevation: 8, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16 },
  toggleInfo: { flex: 1 },
  toggleTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  toggleDesc: { fontFamily: 'Inter-Medium', fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },

  section: {},
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#ADB5BD', marginLeft: 16, marginBottom: 12, letterSpacing: 1 },
  card: { backgroundColor: '#FFF', borderRadius: 24, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: 16, overflow: 'hidden' },
  
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#F8F9FA' },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  rowContent: { flex: 1 },
  rowTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: colors.onSurface },
  rowDesc: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', marginTop: 2 },

  footerInfo: { marginTop: 40, textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD', paddingHorizontal: 40, lineHeight: 18 },
})
