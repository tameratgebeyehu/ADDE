import React, { useEffect } from 'react'
import { View, Text, StyleSheet, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Animated, { 
  FadeIn, 
  FadeOut, 
  useAnimatedStyle, 
  useSharedValue, 
  withDelay, 
  withRepeat, 
  withSequence, 
  withSpring, 
  withTiming,
  Easing
} from 'react-native-reanimated'
import { colors, radius } from '@adde/ui'
import { LinearGradient } from 'expo-linear-gradient'
import { Feather } from '@expo/vector-icons'

const { width, height } = Dimensions.get('window')

export default function WelcomeSequence() {
  const logoScale = useSharedValue(0)
  const logoOpacity = useSharedValue(0)
  const textOpacity = useSharedValue(0)
  const ringScale = useSharedValue(1)
  const ringOpacity = useSharedValue(0.5)

  useEffect(() => {
    // Logo pop-in
    logoScale.value = withSpring(1, { damping: 12 })
    logoOpacity.value = withTiming(1, { duration: 1000 })
    
    // Ring pulse
    ringScale.value = withRepeat(
      withTiming(1.5, { duration: 2000, easing: Easing.out(Easing.ease) }),
      -1,
      false
    )
    ringOpacity.value = withRepeat(
      withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) }),
      -1,
      false
    )

    // Text fade-in
    textOpacity.value = withDelay(800, withTiming(1, { duration: 800 }))

    // Transition to Login after 3 seconds
    const timer = setTimeout(() => {
      router.replace('/(auth)/login')
    }, 3500)

    return () => clearTimeout(timer)
  }, [])

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value
  }))

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value
  }))

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: interpolate(textOpacity.value, [0, 1], [20, 0]) }]
  }))

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[colors.background, '#0a1a13', '#000']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.center}>
        <Animated.View style={[styles.ring, ringStyle]} />
        <Animated.View style={[styles.logoContainer, logoStyle]}>
          <LinearGradient
            colors={[colors.accent, colors.secondary]}
            style={styles.logoGradient}
          >
            <Feather name="shopping-bag" size={40} color="#FFF" />
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.textWrapper, textStyle]}>
          <Text style={styles.welcomeText}>Welcome to ADDE</Text>
          <Text style={styles.tagline}>Ethiopia's Premium Marketplace</Text>
        </Animated.View>
      </View>

      <Animated.View entering={FadeIn.delay(2000)} style={styles.loaderContainer}>
        <View style={styles.loaderBar}>
          <Animated.View 
            entering={FadeIn.delay(2200)}
            style={styles.loaderProgress} 
          />
        </View>
        <Text style={styles.loaderText}>Initializing System...</Text>
      </Animated.View>
    </View>
  )
}

function interpolate(value: number, input: number[], output: number[]) {
  'worklet'
  const [i1, i2] = input
  const [o1, o2] = output
  return o1 + (o2 - o1) * ((value - i1) / (i2 - i1))
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 30,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  logoGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    marginTop: 32,
    alignItems: 'center',
  },
  welcomeText: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 28,
    color: colors.foreground,
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: colors.foreground + '40',
    marginTop: 4,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  loaderContainer: {
    position: 'absolute',
    bottom: 60,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 60,
  },
  loaderBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  loaderProgress: {
    width: '60%',
    height: '100%',
    backgroundColor: colors.accent,
  },
  loaderText: {
    fontFamily: 'Inter-Medium',
    fontSize: 10,
    color: colors.foreground + '20',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
})
