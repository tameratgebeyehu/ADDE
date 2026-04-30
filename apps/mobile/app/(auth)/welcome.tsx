import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, Platform, StatusBar as RNStatusBar
} from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { colors, radius } from '@adde/ui'
import { StatusBar } from 'expo-status-bar'
import { Feather } from '@expo/vector-icons'
import { useState, useRef, useCallback } from 'react'
import Animated, {
  useSharedValue, useAnimatedStyle, useAnimatedScrollHandler,
  interpolate, Extrapolate, withTiming, runOnJS, FadeInDown,
} from 'react-native-reanimated'

import { i18n } from '@/lib/i18n'

const { width, height } = Dimensions.get('window')
const STATUSBAR_H = RNStatusBar.currentHeight ?? 44

const getSlides = () => [
  {
    id: '1',
    badge: i18n.t('welcome.slide1_badge'),
    title: i18n.t('welcome.slide1_title'),
    titleAccent: i18n.t('welcome.slide1_titleAccent'),
    desc: i18n.t('welcome.slide1_desc'),
    icon: 'shield-off' as const,
    gradientTop: '#2D6A4F',
    gradientMid: '#40916C',
    accentColor: '#95D5B2',
    feature: i18n.t('welcome.slide1_feature'),
  },
  {
    id: '2',
    badge: i18n.t('welcome.slide2_badge'),
    title: i18n.t('welcome.slide2_title'),
    titleAccent: i18n.t('welcome.slide2_titleAccent'),
    desc: i18n.t('welcome.slide2_desc'),
    icon: 'camera' as const,
    gradientTop: '#1E3A5F',
    gradientMid: '#2E6DA4',
    accentColor: '#90E0EF',
    feature: i18n.t('welcome.slide2_feature'),
  },
  {
    id: '3',
    badge: i18n.t('welcome.slide3_badge'),
    title: i18n.t('welcome.slide3_title'),
    titleAccent: i18n.t('welcome.slide3_titleAccent'),
    desc: i18n.t('welcome.slide3_desc'),
    icon: 'lock' as const,
    gradientTop: '#5C2751',
    gradientMid: '#9B4DCA',
    accentColor: '#D4BBFF',
    feature: i18n.t('welcome.slide3_feature'),
  },
  {
    id: '4',
    badge: i18n.t('welcome.slide4_badge'),
    title: i18n.t('welcome.slide4_title'),
    titleAccent: i18n.t('welcome.slide4_titleAccent'),
    desc: i18n.t('welcome.slide4_desc'),
    icon: 'trending-up' as const,
    gradientTop: '#1B4332',
    gradientMid: '#2D6A4F',
    accentColor: '#95D5B2',
    feature: i18n.t('welcome.slide4_feature'),
  },
]

export default function WelcomeScreen() {
  const [activeIndex, setActiveIndex] = useState(0)
  const scrollX = useSharedValue(0)
  const listRef = useRef<Animated.FlatList<any>>(null)

  const slides = getSlides()

  const setIndexOnJS = useCallback((idx: number) => setActiveIndex(idx), [])

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x
      const idx = Math.round(e.contentOffset.x / width)
      runOnJS(setIndexOnJS)(idx)
    },
  })

  const goNext = () => {
    if (activeIndex < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true })
    } else {
      router.push('/(auth)/login')
    }
  }

  const slide = slides[activeIndex]
  const isLast = activeIndex === slides.length - 1

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <Animated.FlatList
        ref={listRef}
        data={slides}
        keyExtractor={i => i.id}
        horizontal pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => <SlideView item={item} index={index} scrollX={scrollX} />}
      />

      {/* Overlay Controls */}
      <View style={styles.overlay} pointerEvents="box-none">
        {/* Skip top-right */}
        <TouchableOpacity style={styles.skipBtn} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.skipText}>{i18n.t('welcome.skip')}</Text>
          <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        {/* Bottom CTA panel */}
        <View style={styles.bottomPanel}>
          {/* Pagination dots */}
          <View style={styles.dotsRow}>
            {slides.map((_, i) => {
              const dotStyle = useAnimatedStyle(() => {
                const w = interpolate(
                  scrollX.value,
                  [(i - 1) * width, i * width, (i + 1) * width],
                  [8, 28, 8],
                  Extrapolate.CLAMP
                )
                const opacity = interpolate(
                  scrollX.value,
                  [(i - 1) * width, i * width, (i + 1) * width],
                  [0.35, 1, 0.35],
                  Extrapolate.CLAMP
                )
                return { width: w, opacity }
              })
              return (
                <Animated.View key={i} style={[styles.dot, dotStyle]} />
              )
            })}
          </View>

          {/* CTA button */}
          <TouchableOpacity style={styles.ctaBtn} onPress={goNext} activeOpacity={0.88}>
            <LinearGradient
              colors={isLast ? ['#FFF', '#F0FFF4'] : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              style={styles.ctaGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            >
              <Text style={[styles.ctaText, isLast && { color: slide.gradientTop }]}>
                {isLast ? i18n.t('welcome.getStarted') : i18n.t('welcome.continue')}
              </Text>
              <Feather
                name={isLast ? 'arrow-right' : 'chevron-right'}
                size={20}
                color={isLast ? slide.gradientTop : '#FFF'}
              />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={styles.loginText}>{i18n.t('welcome.alreadyHaveAccount')} </Text>
            <Text style={styles.loginAccent}>{i18n.t('welcome.signIn')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

// --- Individual slide ---
function SlideView({ item, index, scrollX }: { item: typeof SLIDES[0]; index: number; scrollX: Animated.SharedValue<number> }) {
  const contentStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [40, 0, 40],
      Extrapolate.CLAMP
    )
    const opacity = interpolate(
      scrollX.value,
      [(index - 0.5) * width, index * width, (index + 0.5) * width],
      [0, 1, 0],
      Extrapolate.CLAMP
    )
    return { transform: [{ translateY }], opacity }
  })

  return (
    <View style={styles.slide}>
      <LinearGradient
        colors={[item.gradientTop, item.gradientMid, item.gradientMid + 'AA']}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.5, 1]}
      />
      {/* Decorative circles */}
      <View style={[styles.deco1, { backgroundColor: item.accentColor + '20' }]} />
      <View style={[styles.deco2, { backgroundColor: item.accentColor + '12' }]} />

      <Animated.View style={[styles.slideContent, contentStyle]}>
        {/* Badge */}
        <View style={[styles.badge, { backgroundColor: item.accentColor + '25', borderColor: item.accentColor + '40' }]}>
          <Text style={[styles.badgeText, { color: item.accentColor }]}>{item.badge}</Text>
        </View>

        {/* Icon orb */}
        <View style={[styles.iconOrb, { backgroundColor: item.accentColor + '20', borderColor: item.accentColor + '30' }]}>
          <View style={[styles.iconOrbInner, { backgroundColor: item.accentColor + '30' }]}>
            <Feather name={item.icon} size={56} color={item.accentColor} />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.slideTitle}>
          {item.title}
          {'\n'}
          <Text style={[styles.slideTitleAccent, { color: item.accentColor }]}>{item.titleAccent}</Text>
        </Text>

        {/* Description */}
        <Text style={styles.slideDesc}>{item.desc}</Text>

        {/* Feature pill */}
        <View style={[styles.featurePill, { backgroundColor: item.accentColor + '20' }]}>
          <Feather name="check" size={12} color={item.accentColor} />
          <Text style={[styles.featureText, { color: item.accentColor }]}>{item.feature}</Text>
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slide: { width, height, alignItems: 'center', justifyContent: 'center' },
  slideContent: { alignItems: 'center', paddingHorizontal: 36, paddingBottom: 160 },

  deco1: { position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: 160 },
  deco2: { position: 'absolute', bottom: 120, left: -60, width: 200, height: 200, borderRadius: 100 },

  badge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, marginBottom: 32 },
  badgeText: { fontFamily: 'Inter-Black', fontSize: 10, letterSpacing: 1.5 },

  iconOrb: { width: 170, height: 170, borderRadius: 85, alignItems: 'center', justifyContent: 'center', marginBottom: 36, borderWidth: 1 },
  iconOrbInner: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },

  slideTitle: { fontFamily: 'Manrope-ExtraBold', fontSize: 42, color: '#FFF', textAlign: 'center', lineHeight: 50, marginBottom: 18 },
  slideTitleAccent: { fontFamily: 'Manrope-ExtraBold', fontSize: 42 },
  slideDesc: { fontFamily: 'Inter-Medium', fontSize: 16, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 24, marginBottom: 24 },
  featurePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full },
  featureText: { fontFamily: 'Inter-Bold', fontSize: 13 },

  // Overlay controls
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', pointerEvents: 'box-none' },
  skipBtn: { position: 'absolute', top: STATUSBAR_H + 16, right: 24, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full },
  skipText: { fontFamily: 'Inter-Bold', fontSize: 13, color: 'rgba(255,255,255,0.7)' },

  bottomPanel: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 28, paddingBottom: Platform.OS === 'ios' ? 52 : 36, alignItems: 'center', gap: 0 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
  dot: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.85)' },

  ctaBtn: { width: '100%', height: 62, borderRadius: radius.full, overflow: 'hidden', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  ctaGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  ctaText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },

  loginLink: { flexDirection: 'row', alignItems: 'center' },
  loginText: { fontFamily: 'Inter-Medium', fontSize: 14, color: 'rgba(255,255,255,0.55)' },
  loginAccent: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },
})
