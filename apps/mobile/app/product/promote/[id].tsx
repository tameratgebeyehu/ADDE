import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'

const PROMOTION_PLANS = [
  { id: 'daily', name: '24 Hour Boost', price: 49, description: 'Top of search results for 1 day', icon: 'zap' },
  { id: 'weekly', name: 'Weekly Feature', price: 249, description: 'Featured in category for 7 days', icon: 'star' },
  { id: 'monthly', name: 'Marketplace Elite', price: 799, description: 'Homepage banner + Priority search', icon: 'award' },
]

export default function PromoteListingScreen() {
  const { id } = useLocalSearchParams()
  const [selectedPlan, setSelectedPlan] = useState('weekly')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: product, isLoading } = useQuery({
    queryKey: ['product-promote', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('id', id).single()
      if (error) throw error
      return data
    }
  })

  const handlePromote = () => {
    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      Alert.alert(
        'Promotion Active',
        `Your product "${product?.title}" is now being promoted. You will see an increase in views shortly.`,
        [{ text: 'Awesome', onPress: () => router.back() }]
      )
    }, 1500)
  }

  if (isLoading || !product) return null

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Promote Listing</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.productBrief}>
          <Text style={styles.briefLabel}>Promoting Listing</Text>
          <Text style={styles.productTitle}>{product.title}</Text>
        </View>

        <Text style={styles.sectionLabel}>Select Promotion Plan</Text>
        <View style={styles.plansGrid}>
          {PROMOTION_PLANS.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              style={[
                styles.planCard,
                selectedPlan === plan.id && styles.planCardActive
              ]}
              onPress={() => setSelectedPlan(plan.id)}
            >
              <View style={styles.planIconContainer}>
                <Feather 
                  name={plan.icon as any} 
                  size={24} 
                  color={selectedPlan === plan.id ? colors.onSecondary : colors.onSurfaceVariant} 
                />
              </View>
              <View style={styles.planInfo}>
                <Text style={[styles.planName, selectedPlan === plan.id && styles.whiteText]}>{plan.name}</Text>
                <Text style={[styles.planDesc, selectedPlan === plan.id && styles.whiteText]}>{plan.description}</Text>
              </View>
              <View style={styles.planPriceContainer}>
                <Text style={[styles.planPrice, selectedPlan === plan.id && styles.whiteText]}>ETB {plan.price}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.benefitSection}>
          <Text style={styles.benefitTitle}>Why Promote?</Text>
          <View style={styles.benefitItem}>
            <Feather name="eye" size={18} color={colors.secondary} style={{ marginRight: spacing[3] }} />
            <Text style={styles.benefitText}>Up to 10x more visibility in search</Text>
          </View>
          <View style={styles.benefitItem}>
            <Feather name="trending-up" size={18} color={colors.secondary} style={{ marginRight: spacing[3] }} />
            <Text style={styles.benefitText}>Higher conversion and faster sales</Text>
          </View>
          <View style={styles.benefitItem}>
            <Feather name="shield" size={18} color={colors.secondary} style={{ marginRight: spacing[3] }} />
            <Text style={styles.benefitText}>Trusted listing badge for shoppers</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handlePromote}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.submitBtnText}>Pay & Start Promotion</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  
  content: { padding: spacing[6] },
  
  productBrief: { backgroundColor: colors.surfaceContainer, padding: spacing[4], borderRadius: radius.lg, marginBottom: spacing[6], borderWidth: 1, borderColor: colors.glassBorder },
  briefLabel: { fontFamily: 'Inter-Medium', fontSize: fontSizes.labelSm, color: colors.onSurfaceVariant, marginBottom: 4 },
  productTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.bodyLg, color: colors.onSurface },
  
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.onSurface, marginBottom: spacing[4] },
  
  plansGrid: { gap: spacing[3] },
  planCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceContainer, padding: spacing[4], borderRadius: radius.xl, borderWidth: 1, borderColor: colors.glassBorder },
  planCardActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  
  planIconContainer: { width: 48, height: 48, borderRadius: radius.lg, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center', marginRight: spacing[4] },
  planInfo: { flex: 1, gap: 2 },
  planName: { fontFamily: 'Inter-Bold', fontSize: fontSizes.bodyMd, color: colors.onSurface },
  planDesc: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodySm, color: colors.onSurfaceVariant },
  whiteText: { color: '#FFF' },
  
  planPriceContainer: { marginLeft: spacing[2] },
  planPrice: { fontFamily: 'Manrope-ExtraBold', fontSize: fontSizes.bodyLg, color: colors.secondaryFixed },
  
  benefitSection: { marginTop: spacing[10], gap: spacing[4] },
  benefitTitle: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.onSurface, marginBottom: spacing[2] },
  benefitItem: { flexDirection: 'row', alignItems: 'center' },
  benefitText: { fontFamily: 'Inter-Medium', fontSize: fontSizes.bodyMd, color: colors.onSurfaceVariant },
  
  footer: { padding: spacing[5], backgroundColor: colors.surfaceContainerLow, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  submitBtn: { backgroundColor: colors.primary, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.bodyLg, color: colors.onPrimary },
})
