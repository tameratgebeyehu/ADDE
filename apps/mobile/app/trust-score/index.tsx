import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import { useAuthStore } from '@/store/auth.store'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'


export default function TrustScoreScreen() {
  const { profile } = useAuthStore()
  
  const score = profile?.trust_score || 0
  const level = Math.floor(score / 20) + 1

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Trust Score</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Main Score Display */}
        <View style={styles.scoreCircle}>
           <View style={styles.innerCircle}>
              <Text style={styles.scoreValue}>{score}</Text>
              <Text style={styles.scoreLabel}>Points</Text>
           </View>
        </View>
        
        <Text style={styles.levelText}>You are a Level {level} Member</Text>
        <Text style={styles.levelDescription}>
          Higher trust scores unlock better selling limits, lower fees, and featured listings.
        </Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>How to increase your score</Text>
        
        <ScoreAction 
          icon="check" 
          title="Verify Phone Number" 
          points="+10" 
          done={true} 
        />
        <ScoreAction 
          icon="credit-card" 
          title="Verify Identity (ID)" 
          points="+30" 
          done={profile?.role !== 'buyer'} 
          onPress={() => router.push('/trust/verify-id')}
        />
        <ScoreAction 
          icon="package" 
          title="Complete 5 Purchases" 
          points="+15" 
          done={false} 
        />
        <ScoreAction 
          icon="home" 
          title="Become a Verified Seller" 
          points="+50" 
          done={profile?.role === 'seller'} 
        />
        <ScoreAction 
          icon="star" 
          title="Maintain 4.5+ Rating" 
          points="+20" 
          done={false} 
        />

        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>
            Trust scores are calculated based on your activity, verification status, and community feedback. Negative actions (unpaid orders, disputes) may decrease your score.
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

function ScoreAction({ icon, title, points, done, onPress }: { icon: any; title: string; points: string; done: boolean; onPress?: () => void }) {
  return (
    <View style={[styles.actionCard, done && styles.actionCardDone]}>
      <View style={styles.actionIconContainer}>
        <Feather name={icon} size={20} color={colors.onSurface} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.actionTitle, done && styles.doneText]}>{title}</Text>
        <Text style={styles.actionPoints}>{points} Trust Points</Text>
      </View>
      {done ? (
        <Feather name="check-circle" size={20} color={colors.success} />
      ) : (
        <TouchableOpacity style={styles.startBtn} onPress={onPress}>
          <Text style={styles.startBtnText}>Start</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backIcon: { fontSize: 24, color: colors.onSurface },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  
  content: { padding: spacing[6], alignItems: 'center' },
  
  scoreCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: colors.surfaceContainer, borderWidth: 8, borderColor: colors.secondary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing[6], shadowColor: colors.secondary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 20 },
  innerCircle: { alignItems: 'center' },
  scoreValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 56, color: colors.onSurface },
  scoreLabel: { fontFamily: 'Inter-Bold', fontSize: fontSizes.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 2 },
  
  levelText: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.headlineSm, color: colors.onSurface, marginBottom: spacing[2] },
  levelDescription: { fontFamily: 'Inter-Regular', fontSize: fontSizes.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: fontSizes.bodyMd * 1.5, paddingHorizontal: spacing[4] },
  
  divider: { width: '100%', height: 1, backgroundColor: colors.glassBorder, marginVertical: spacing[8] },
  
  sectionTitle: { alignSelf: 'flex-start', fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleSm, color: colors.onSurface, marginBottom: spacing[4], textTransform: 'uppercase', letterSpacing: 1 },
  
  actionCard: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: colors.surfaceContainer, padding: spacing[4], borderRadius: radius.xl, marginBottom: spacing[3], borderWidth: 1, borderColor: colors.glassBorder },
  actionCardDone: { opacity: 0.6, backgroundColor: colors.surfaceContainerLow },
  actionIconContainer: { width: 48, height: 48, borderRadius: radius.lg, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center', marginRight: spacing[4] },
  actionTitle: { fontFamily: 'Inter-SemiBold', fontSize: fontSizes.bodyMd, color: colors.onSurface },
  doneText: { textDecorationLine: 'line-through' },
  actionPoints: { fontFamily: 'Inter-Bold', fontSize: fontSizes.labelSm, color: colors.accentColor || colors.secondary },
  checkIcon: { fontSize: 20, color: colors.success },
  startBtn: { backgroundColor: colors.surfaceContainerHigh, paddingHorizontal: spacing[4], paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.secondary },
  startBtnText: { fontFamily: 'Inter-Bold', fontSize: fontSizes.labelMd, color: colors.secondary },
  
  footerInfo: { marginTop: spacing[6], padding: spacing[4], backgroundColor: colors.surfaceContainerHigh, borderRadius: radius.lg },
  footerText: { fontFamily: 'Inter-Regular', fontSize: fontSizes.labelSm, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: fontSizes.labelSm * 1.5 },
})
