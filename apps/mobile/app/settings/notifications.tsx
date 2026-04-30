import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Dimensions } from 'react-native'
import { BlurView } from 'expo-blur'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { colors, spacing, radius, fontSizes } from '@adde/ui'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'
import { StatusBar } from 'expo-status-bar'

const { width } = Dimensions.get('window')

export default function NotificationSettings() {
  const profile = useAuthStore(state => state.profile)
  const setProfile = useAuthStore(state => state.setProfile)
  const [settings, setSettings] = useState<any>({
    orders: true,
    messages: true,
    wallet: true,
    trust: true,
    price_drop: true,
    marketing: false
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (profile?.notification_settings) {
      setSettings(profile.notification_settings)
    }
  }, [profile])

  const toggleSetting = async (key: string) => {
    const newSettings = { ...settings, [key]: !settings[key] }
    setSettings(newSettings)
    
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .update({ notification_settings: newSettings })
      .eq('id', profile?.id)
      .select()
      .single()
    
    if (!error && data) {
      setProfile(data)
    }
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Immersive Background */}
      <View style={styles.bgContainer}>
        <View style={[styles.blob, { top: -50, left: -50, backgroundColor: colors.primary, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { bottom: 100, right: -100, backgroundColor: colors.secondary, width: 300, height: 300, opacity: 0.1 }]} />
      </View>

      <BlurView intensity={20} tint="dark" style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.glassBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PREFERENCES</Text>
        <View style={{ width: 44 }} />
      </BlurView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(100)} style={styles.hero}>
          <Text style={styles.heroTitle}>Control your alerts</Text>
          <Text style={styles.heroSub}>Choose what moments matter most to you.</Text>
        </Animated.View>

        <Section title="Marketplace Activity" delay={200}>
          <SettingRow 
            icon="shopping-bag" 
            title="Orders" 
            description="Status updates and tracking alerts"
            value={settings.orders}
            color={colors.secondary}
            onToggle={() => toggleSetting('orders')}
          />
          <SettingRow 
            icon="message-circle" 
            title="Messages" 
            description="Direct chats and inquiries"
            value={settings.messages}
            color={colors.info}
            onToggle={() => toggleSetting('messages')}
            isLast
          />
        </Section>

        <Section title="Account & Security" delay={300}>
          <SettingRow 
            icon="credit-card" 
            title="Wallet & Payments" 
            description="Transactions and balance updates"
            value={settings.wallet}
            color={colors.primaryFixed}
            onToggle={() => toggleSetting('wallet')}
          />
          <SettingRow 
            icon="shield" 
            title="Trust & Safety" 
            description="Security and verification status"
            value={settings.trust}
            color={colors.warning}
            onToggle={() => toggleSetting('trust')}
            isLast
          />
        </Section>

        <Section title="Shopping Experience" delay={400}>
          <SettingRow 
            icon="trending-down" 
            title="Price Drops" 
            description="Alerts for your saved items"
            value={settings.price_drop}
            color={colors.error}
            onToggle={() => toggleSetting('price_drop')}
          />
          <SettingRow 
            icon="megaphone" 
            title="Marketing & Promos" 
            description="Deals, news, and special offers"
            value={settings.marketing}
            color={colors.secondary}
            onToggle={() => toggleSetting('marketing')}
            isLast
          />
        </Section>

        <Text style={styles.footerText}>
          You can also manage system-level notifications in your device settings.
        </Text>
      </ScrollView>
    </View>
  )
}

function Section({ title, children, delay }: any) {
  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <BlurView intensity={10} tint="dark" style={styles.card}>
        {children}
      </BlurView>
    </Animated.View>
  )
}

function SettingRow({ icon, title, description, value, color, onToggle, isLast }: any) {
  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
        <Feather name={icon} size={20} color={color} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDesc}>{description}</Text>
      </View>
      <Switch 
        value={value} 
        onValueChange={onToggle}
        trackColor={{ false: 'rgba(255,255,255,0.1)', true: colors.secondary + '40' }}
        thumbColor={value ? colors.secondary : '#495057'}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  bgContainer: { ...StyleSheet.absoluteFillObject },
  blob: { position: 'absolute', borderRadius: 200 },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingTop: 60, 
    paddingHorizontal: 20, 
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  glassBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 14, color: 'rgba(255,255,255,0.5)', letterSpacing: 3 },
  
  content: { padding: 20 },
  hero: { marginBottom: 32, marginTop: 12 },
  heroTitle: { fontFamily: 'Manrope-Bold', fontSize: 32, color: '#FFF' },
  heroSub: { fontFamily: 'Inter-Medium', fontSize: 16, color: 'rgba(255,255,255,0.4)', marginTop: 8 },

  section: { marginBottom: 24 },
  sectionTitle: { fontFamily: 'Inter-Bold', fontSize: 12, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16, marginLeft: 4 },
  card: { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  
  row: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: 'Inter-SemiBold', fontSize: 16, color: '#FFF', marginBottom: 2 },
  rowDesc: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 18 },
  
  footerText: { textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 10, marginBottom: 40, paddingHorizontal: 40 },
})
