import React, { useEffect } from 'react'
import { View, StyleSheet, ViewStyle, DimensionValue } from 'react-native'
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withRepeat, 
  withTiming, 
  interpolate 
} from 'react-native-reanimated'
import { colors } from '@adde/ui'

interface SkeletonProps {
  width?: DimensionValue
  height?: DimensionValue
  borderRadius?: number
  style?: ViewStyle
}

export const Skeleton = ({ width, height, borderRadius, style }: SkeletonProps) => {
  const opacity = useSharedValue(0.3)

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.7, { duration: 1000 }),
      -1,
      true
    )
  }, [])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  return (
    <Animated.View 
      style={[
        styles.skeleton, 
        { width, height, borderRadius: borderRadius ?? 8 }, 
        animatedStyle,
        style
      ]} 
    />
  )
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
})

const dashboardStyles = StyleSheet.create({
  container: { paddingHorizontal: 24, paddingTop: 60 },
  header: { marginBottom: 24 },
  grid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 32 }
})

export const DashboardSkeleton = () => {
  return (
    <View style={dashboardStyles.container}>
      <View style={dashboardStyles.header}>
        <Skeleton width={120} height={20} />
        <Skeleton width={180} height={32} style={{ marginTop: 8 }} />
      </View>
      <Skeleton width="100%" height={52} borderRadius={16} />
      <Skeleton width="100%" height={160} borderRadius={24} style={{ marginTop: 24 }} />
      <View style={dashboardStyles.grid}>
        <Skeleton width="22%" height={80} borderRadius={16} />
        <Skeleton width="22%" height={80} borderRadius={16} />
        <Skeleton width="22%" height={80} borderRadius={16} />
        <Skeleton width="22%" height={80} borderRadius={16} />
      </View>
    </View>
  )
}
