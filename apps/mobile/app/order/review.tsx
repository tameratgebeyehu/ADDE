import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, ScrollView, Platform
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated'

const RATING_LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent!']
const RATING_COLORS = ['', '#F03E3E', '#FD7E14', '#F59F00', '#40C057', '#339AF0']

export default function OrderReviewScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const profile = useAuthStore(state => state.profile)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (rating === 0) { Alert.alert('Select a Rating', 'Tap a star to rate your experience.'); return }
    setSubmitting(true)
    try {
      const { data: order } = await supabase.from('orders').select('store_id').eq('id', orderId).single()
      if (!order) throw new Error('Order not found.')

      await supabase.from('reviews').insert({
        order_id: orderId,
        buyer_id: profile?.id,
        store_id: order.store_id,
        rating,
        comment,
      })

      await supabase.from('orders').update({ status: 'completed' }).eq('id', orderId)

      Alert.alert('Review Submitted!', 'Your feedback helps keep ADDE a trusted marketplace.', [
        { text: 'Back to Orders', onPress: () => router.replace('/(tabs)/orders') },
      ])
    } catch (e: any) {
      Alert.alert('Error', e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Leave a Review</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        <Animated.View entering={FadeInDown.delay(100)} style={styles.ratingHero}>
          <Text style={styles.ratingQuestion}>How was your experience?</Text>
          <Text style={styles.ratingCaption}>Your honest feedback helps build a more trusted marketplace.</Text>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => setRating(star)} activeOpacity={0.7}>
                <Animated.View entering={rating >= star ? ZoomIn.duration(200) : undefined}>
                  <Feather
                    name="star"
                    size={48}
                    color={star <= rating ? RATING_COLORS[rating] : '#DEE2E6'}
                  />
                </Animated.View>
              </TouchableOpacity>
            ))}
          </View>

          {rating > 0 && (
            <Animated.View entering={FadeInDown.duration(250)} style={[styles.ratingLabel, { backgroundColor: RATING_COLORS[rating] + '15' }]}>
              <Text style={[styles.ratingLabelText, { color: RATING_COLORS[rating] }]}>
                {RATING_LABELS[rating]}
              </Text>
            </Animated.View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={styles.commentLabel}>Add a Comment (Optional)</Text>
          <TextInput
            style={styles.commentInput}
            placeholder="Tell us what you liked or how the seller can improve..."
            placeholderTextColor="#ADB5BD"
            multiline
            numberOfLines={5}
            value={comment}
            onChangeText={setComment}
            textAlignVertical="top"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={styles.tipNote}>
          <Feather name="shield" size={16} color={colors.primary} />
          <Text style={styles.tipText}>
            Reviews are anonymous. Only verified buyers who completed the handshake can leave reviews.
          </Text>
        </Animated.View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <LinearGradient
              colors={[colors.primary, '#1D4539']}
              style={styles.btnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Feather name="send" size={18} color="#FFF" />
              <Text style={styles.submitText}>Submit Review</Text>
            </LinearGradient>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 64, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: colors.glassBorder,
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 20, color: colors.onSurface },

  content: { padding: 24, paddingBottom: 120 },

  ratingHero: { alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: radius['2xl'], padding: 32, marginBottom: 32 },
  ratingQuestion: { fontFamily: 'Manrope-ExtraBold', fontSize: 24, color: colors.onSurface, textAlign: 'center', marginBottom: 8 },
  ratingCaption: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#6C757D', textAlign: 'center', lineHeight: 20, marginBottom: 32 },
  starsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  ratingLabel: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.full },
  ratingLabelText: { fontFamily: 'Manrope-Bold', fontSize: 16 },

  commentLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 12 },
  commentInput: {
    backgroundColor: '#F8F9FA', borderRadius: radius.xl, padding: 16,
    fontFamily: 'Inter-Regular', fontSize: 15, color: colors.onSurface,
    minHeight: 140, borderWidth: 1, borderColor: colors.glassBorder, marginBottom: 24,
  },

  tipNote: { flexDirection: 'row', gap: 10, backgroundColor: colors.primary + '08', padding: 16, borderRadius: radius.xl },
  tipText: { flex: 1, fontFamily: 'Inter-Medium', fontSize: 12, color: '#495057', lineHeight: 18 },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#FFF', padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 24,
    borderTopWidth: 1, borderTopColor: colors.glassBorder,
  },
  submitBtn: { height: 60, borderRadius: radius.full, overflow: 'hidden' },
  btnGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
})
