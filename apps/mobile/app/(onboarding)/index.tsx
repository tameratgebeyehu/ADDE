import React, { useState, useRef } from 'react'
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, FlatList, ViewToken } from 'react-native'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Animated, { 
  FadeInDown, 
  FadeInUp, 
  useAnimatedStyle, 
  interpolate, 
  useSharedValue,
  withSpring
} from 'react-native-reanimated'
import { colors, radius, fonts } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useSettingsStore } from '@/store/settings.store'

const { width, height } = Dimensions.get('window')

const SLIDES = [
  {
    id: '1',
    title: 'Secure Escrow Payments',
    description: 'Your money is safe. We only release payments to sellers after you confirm delivery.',
    icon: 'shield',
    color: '#00E5FF'
  },
  {
    id: '2',
    title: 'Fast & Reliable Logistics',
    description: 'Real-time tracking and verified couriers ensure your items arrive safely and on time.',
    icon: 'truck',
    color: '#FFD600'
  },
  {
    id: '3',
    title: 'AI-Powered Support',
    description: 'Our smart concierge helps you find the best deals and resolves issues instantly.',
    icon: 'cpu',
    color: '#FF4081'
  }
]

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const scrollX = useSharedValue(0)
  const setHasOnboarded = useSettingsStore(state => state.setHasOnboarded)
  const flatListRef = useRef<FlatList>(null)

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems[0]) {
      setCurrentIndex(viewableItems[0].index || 0)
    }
  }).current

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true })
    } else {
      // Guest-first: go straight to the marketplace after onboarding
      setHasOnboarded(true)
      router.replace('/(tabs)')
    }
  }

  const handleSkip = () => {
    setHasOnboarded(true)
    router.replace('/(tabs)')
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#0a1a13', '#050a08', '#000']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => {
          scrollX.value = e.nativeEvent.contentOffset.x
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        renderItem={({ item, index }) => (
          <View style={styles.slide}>
            <Animated.View 
              entering={FadeInUp.delay(200).duration(1000)}
              style={[styles.iconContainer, { borderColor: item.color + '40' }]}
            >
              <LinearGradient
                colors={[item.color + '20', 'transparent']}
                style={StyleSheet.absoluteFill}
              />
              <Feather name={item.icon as any} size={80} color={item.color} />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(400).duration(800)} style={styles.textContainer}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </Animated.View>
          </View>
        )}
        keyExtractor={(item) => item.id}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {SLIDES.map((_, i) => {
            const dotStyle = useAnimatedStyle(() => {
              const dotWidth = interpolate(
                scrollX.value,
                [(i - 1) * width, i * width, (i + 1) * width],
                [8, 24, 8],
                'clamp'
              )
              const opacity = interpolate(
                scrollX.value,
                [(i - 1) * width, i * width, (i + 1) * width],
                [0.3, 1, 0.3],
                'clamp'
              )
              return { width: dotWidth, opacity }
            })
            return <Animated.View key={i} style={[styles.dot, dotStyle]} />
          })}
        </View>

        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <LinearGradient
            colors={[colors.secondary, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.nextGradient}
          >
            <Text style={styles.nextBtnText}>
              {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
            </Text>
            <Feather name="arrow-right" size={20} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    alignItems: 'flex-end',
  },
  skipText: {
    fontFamily: fonts.body,
    fontWeight: '500',
    fontSize: 16,
    color: colors.onBackground + '80',
  },
  slide: {
    width,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  iconContainer: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 60,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  blur: {
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.headline,
    fontWeight: '800',
    fontSize: 32,
    color: colors.onBackground,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 40,
  },
  description: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: colors.onBackground + '60',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  footer: {
    paddingBottom: 60,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  nextBtn: {
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  nextGradient: {
    flex: 1,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nextBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: 18,
    color: '#FFF',
  },
})
