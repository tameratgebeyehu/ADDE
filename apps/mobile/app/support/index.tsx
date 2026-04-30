import React, { useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { colors, radius, spacing, fontSizes } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInUp, useSharedValue, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const HELP_CATEGORIES = [
  { id: 'orders', title: 'Orders & Shipping', icon: 'package' as const, color: colors.secondary },
  { id: 'wallet', title: 'ADDE Pay & Refunds', icon: 'credit-card' as const, color: colors.info },
  { id: 'account', title: 'Account & Security', icon: 'shield' as const, color: colors.warning },
  { id: 'selling', title: 'Selling on ADDE', icon: 'shopping-bag' as const, color: colors.primaryFixed },
]

const QUICK_LINKS = [
  { title: 'Report a Problem', desc: 'Broken item, missing order, or bug', icon: 'alert-circle' as const, route: '/support/report' },
  { title: 'Suggestion Box', desc: 'Help us make ADDE better', icon: 'edit-3' as const, route: '/support/suggest' },
  { title: 'Safety Center', desc: 'Tips for secure trading', icon: 'lock' as const, route: '/trust' },
]

export default function SupportCenterScreen() {
  const shimmerX = useSharedValue(-width)

  useEffect(() => {
    shimmerX.value = withRepeat(withTiming(width * 2, { duration: 3000 }), -1, false)
  }, [])

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }))

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Immersive Background */}
      <View style={styles.bgContainer}>
        <View style={[styles.blob, { top: -100, left: -50, backgroundColor: colors.primary, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { bottom: 50, right: -100, backgroundColor: colors.secondary, width: 300, height: 300, opacity: 0.1 }]} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Futuristic Hero Section */}
        <Animated.View entering={FadeInDown} style={styles.hero}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.glassBtn} onPress={() => router.back()}>
              <Feather name="arrow-left" size={24} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.heroTitle}>HELP CENTER</Text>
            <View style={{ width: 44 }} />
          </View>
          
          <Text style={styles.heroMainText}>How can we guide you today?</Text>
          
          <View style={styles.glassSearchContainer}>
            <BlurView intensity={30} tint="dark" style={styles.searchBlur}>
              <Feather name="search" size={20} color="rgba(255,255,255,0.4)" />
              <TextInput 
                placeholder="Search help topics..." 
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={styles.searchInput}
              />
              <Animated.View style={[styles.shimmerLine, shimmerStyle]}>
                <LinearGradient colors={['transparent', 'rgba(255,255,255,0.1)', 'transparent']} start={{x:0,y:0}} end={{x:1,y:0}} style={{flex:1}} />
              </Animated.View>
            </BlurView>
          </View>
        </Animated.View>

        {/* Categories Grid - High Fidelity */}
        <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
          <Text style={styles.sectionLabel}>BROWSE TOPICS</Text>
          <View style={styles.categoryGrid}>
            {HELP_CATEGORIES.map((cat, idx) => (
              <TouchableOpacity key={cat.id} style={styles.categoryCard}>
                <BlurView intensity={10} tint="dark" style={styles.cardBlur}>
                  <View style={[styles.catIconBox, { backgroundColor: cat.color + '15' }]}>
                    <Feather name={cat.icon} size={24} color={cat.color} />
                  </View>
                  <Text style={styles.catTitle}>{cat.title}</Text>
                  <View style={[styles.activeIndicator, { backgroundColor: cat.color }]} />
                </BlurView>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Quick Actions - List View */}
        <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
          <Text style={styles.sectionLabel}>DIRECT ASSISTANCE</Text>
          <View style={styles.actionList}>
            {QUICK_LINKS.map((link, idx) => (
              <TouchableOpacity key={idx} style={styles.actionCard} onPress={() => router.push(link.route as any)}>
                <BlurView intensity={5} tint="dark" style={styles.actionBlur}>
                  <View style={styles.actionIconBox}>
                    <Feather name={link.icon} size={20} color={colors.secondary} />
                  </View>
                  <View style={styles.actionInfo}>
                    <Text style={styles.actionTitle}>{link.title}</Text>
                    <Text style={styles.actionDesc}>{link.desc}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.2)" />
                </BlurView>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Support Channels */}
        <Animated.View entering={FadeInUp.delay(400)} style={styles.contactCard}>
          <LinearGradient colors={['#1b4332', '#0d1f18']} style={styles.contactGradient}>
            <Text style={styles.contactTitle}>Still need help?</Text>
            <Text style={styles.contactSub}>Connect with our expert team 24/7</Text>
            
            <View style={styles.channelRow}>
              <ChannelBtn icon="message-circle" label="WhatsApp" color="#25D366" />
              <ChannelBtn icon="send" label="Telegram" color="#0088CC" />
            </View>
          </LinearGradient>
        </Animated.View>

      </ScrollView>
    </View>
  )
}

function ChannelBtn({ icon, label, color }: any) {
  return (
    <TouchableOpacity style={[styles.channelBtn, { borderColor: color + '40' }]}>
      <Feather name={icon} size={18} color={color} />
      <Text style={[styles.channelBtnText, { color }]}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  bgContainer: { ...StyleSheet.absoluteFillObject },
  blob: { position: 'absolute', borderRadius: 200 },
  
  scrollContent: { paddingBottom: 60 },
  
  hero: { paddingTop: 60, paddingHorizontal: 20, marginBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  glassBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  heroTitle: { fontFamily: 'Manrope-Bold', fontSize: 14, color: 'rgba(255,255,255,0.5)', letterSpacing: 3 },
  heroMainText: { fontFamily: 'Manrope-Bold', fontSize: 32, color: '#FFF', marginBottom: 24, lineHeight: 40 },
  
  glassSearchContainer: { height: 60, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  searchBlur: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  searchInput: { flex: 1, marginLeft: 12, fontFamily: 'Inter-Medium', fontSize: 16, color: '#FFF' },
  shimmerLine: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 1 },

  section: { paddingHorizontal: 20, marginBottom: 32 },
  sectionLabel: { fontFamily: 'Inter-Bold', fontSize: 11, color: 'rgba(255,255,255,0.3)', letterSpacing: 2, marginBottom: 16 },

  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  categoryCard: { width: (width - 52) / 2 },
  cardBlur: { padding: 24, borderRadius: 24, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  catIconBox: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  catTitle: { fontFamily: 'Inter-Bold', fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  activeIndicator: { position: 'absolute', bottom: 12, width: 4, height: 4, borderRadius: 2 },

  actionList: { gap: 12 },
  actionCard: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  actionBlur: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  actionIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  actionInfo: { flex: 1, marginLeft: 16 },
  actionTitle: { fontFamily: 'Inter-Bold', fontSize: 15, color: '#FFF' },
  actionDesc: { fontFamily: 'Inter-Medium', fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },

  contactCard: { marginHorizontal: 20, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  contactGradient: { padding: 32, alignItems: 'center' },
  contactTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: '#FFF' },
  contactSub: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.5)', marginTop: 8, marginBottom: 24 },
  channelRow: { flexDirection: 'row', gap: 12 },
  channelBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 18, borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.03)' },
  channelBtnText: { fontFamily: 'Inter-Bold', fontSize: 14 },
})
