import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native'
import { BlurView } from 'expo-blur'
import { Feather } from '@expo/vector-icons'
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withDelay, 
  runOnJS 
} from 'react-native-reanimated'
import { colors, spacing, radius, fontSizes } from '@adde/ui'
import { useNotificationStore } from '@/store/notification.store'
import { router } from 'expo-router'
let Audio: any = null;
try {
  Audio = require('expo-av').Audio;
} catch (e) {}

const { width } = Dimensions.get('window')

export function NotificationToast() {
  const notifications = useNotificationStore(state => state.notifications)
  const [currentNotif, setCurrentNotif] = useState<any>(null)
  const translateY = useSharedValue(-200)
  const [sound, setSound] = useState<any>(null)

  async function playSound() {
    if (!Audio) return;
    try {
      const { sound } = await Audio.Sound.createAsync(
        require('../assets/sounds/notification.mp3')
      )
      setSound(sound)
      await sound.playAsync()
    } catch (error) {
      console.log('Error playing sound:', error)
    }
  }

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync()
        }
      : undefined
  }, [sound])

  useEffect(() => {
    if (notifications.length > 0) {
      const latest = notifications[0]
      const isRecent = new Date().getTime() - new Date(latest.created_at).getTime() < 5000
      
      if (isRecent && latest.id !== currentNotif?.id) {
        showToast(latest)
        playSound()
      }
    }
  }, [notifications])

  const showToast = (notif: any) => {
    setCurrentNotif(notif)
    translateY.value = withSpring(spacing[12], { damping: 15 })
    
    // Auto hide after 4 seconds
    setTimeout(() => {
      hideToast()
    }, 4000)
  }

  const hideToast = () => {
    translateY.value = withSpring(-200, { damping: 15 }, () => {
      runOnJS(setCurrentNotif)(null)
    })
  }

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }]
  }))

  if (!currentNotif) return null

  const getIcon = (type: string) => {
    switch (type) {
      case 'order_update': return 'package'
      case 'message': return 'message-circle'
      case 'payment': return 'credit-card'
      case 'trust': return 'shield'
      case 'price_alert': return 'trending-down'
      default: return 'bell'
    }
  }

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <TouchableOpacity 
        activeOpacity={0.9} 
        onPress={() => {
          hideToast()
          router.push('/notifications')
        }}
      >
        <BlurView intensity={80} tint="dark" style={styles.blur}>
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <Feather name={getIcon(currentNotif.type)} size={20} color="#FFD700" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.title} numberOfLines={1}>{currentNotif.title}</Text>
              <Text style={styles.body} numberOfLines={2}>{currentNotif.body}</Text>
            </View>
            <TouchableOpacity onPress={hideToast} style={styles.closeBtn}>
              <Feather name="x" size={16} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>
          <View style={styles.glow} />
        </BlurView>
      </TouchableOpacity>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: spacing[4],
    right: spacing[4],
    zIndex: 9999,
  },
  blur: {
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  content: {
    flexDirection: 'row',
    padding: spacing[4],
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontFamily: 'Inter-Bold',
    fontSize: 14,
    color: '#FFF',
    marginBottom: 2,
  },
  body: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 16,
  },
  closeBtn: {
    padding: spacing[2],
  },
  glow: {
    position: 'absolute',
    bottom: 0,
    left: '10%',
    right: '10%',
    height: 1,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
})
