import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform, Dimensions, RefreshControl
} from 'react-native'
import { router } from 'expo-router'
import { useState, useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated'

const { width } = Dimensions.get('window')

const RISK_ALERTS = [
  { id: '1', type: 'LARGE WITHDRAWAL', user: 'Abel T.', amount: 50000, risk: 85, time: '10m ago', status: 'pending', color: '#F03E3E' },
  { id: '2', type: 'MULTIPLE DISPUTES', user: 'Store X', amount: 0, risk: 92, time: '1h ago', status: 'flagged', color: '#F03E3E' },
  { id: '3', type: 'NEW SELLER SURGE', user: 'Gadget Hub ET', amount: 120000, risk: 74, time: '2h ago', status: 'investigating', color: '#F59F00' },
  { id: '4', type: 'UNVERIFIED ORDER', user: 'Kidan M.', amount: 8500, risk: 58, time: '3h ago', status: 'monitoring', color: '#339AF0' },
]

const HEALTH_ITEMS = [
  { label: 'Payments', status: 'Operational', icon: 'credit-card' as const, color: '#40C057' },
  { label: 'Escrow Held', status: 'ETB 4.5M', icon: 'lock' as const, color: colors.primary },
  { label: 'Open Disputes', status: '24 Active', icon: 'alert-triangle' as const, color: '#F59F00' },
  { label: 'Logistics', status: '98% On-time', icon: 'truck' as const, color: '#339AF0' },
]

function RiskMeter({ score }: { score: number }) {
  const color = score >= 80 ? '#F03E3E' : score >= 60 ? '#F59F00' : '#40C057'
  return (
    <View style={meterStyles.wrap}>
      <Text style={[meterStyles.num, { color }]}>{score}</Text>
      <Text style={meterStyles.label}>RISK</Text>
    </View>
  )
}

const meterStyles = StyleSheet.create({
  wrap: { width: 68, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#F1F3F5' },
  num: { fontFamily: 'Manrope-ExtraBold', fontSize: 26 },
  label: { fontFamily: 'Inter-Black', fontSize: 9, color: '#ADB5BD', letterSpacing: 1 },
})

export default function RiskMonitorScreen() {
  const [refreshing, setRefreshing] = useState(false)
  const [gmv, setGmv] = useState({ daily: 1240000, users: 45200, disputes: 24 })

  // Real query for disputes count
  const { data: liveDisputeCount, refetch } = useQuery({
    queryKey: ['admin', 'dispute-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('disputes')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open')
      return count ?? 0
    },
    staleTime: 60_000,
  })

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    refetch().finally(() => setRefreshing(false))
  }, [])

  const handleAction = (alertId: string, action: 'dismiss' | 'escalate' | 'ban') => {
    // In production: call admin edge function
    console.log(`Alert ${alertId} → ${action}`)
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Command Header */}
      <LinearGradient colors={['#0F172A', '#1E293B']} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color="#FFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerLabel}>ADMIN PANEL</Text>
            <Text style={styles.headerTitle}>Risk Command Center</Text>
          </View>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        {/* GMV Metrics */}
        <View style={styles.metricsRow}>
          {[
            { label: 'DAILY GMV', value: `ETB ${(gmv.daily / 1000000).toFixed(1)}M`, trend: '+12%', up: true },
            { label: 'ACTIVE USERS', value: `${(gmv.users / 1000).toFixed(1)}k`, trend: '+5%', up: true },
            { label: 'OPEN DISPUTES', value: `${liveDisputeCount ?? gmv.disputes}`, trend: 'Monitor', up: false },
          ].map((m, i) => (
            <Animated.View entering={FadeInRight.delay(i * 80)} key={m.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{m.label}</Text>
              <Text style={styles.metricValue}>{m.value}</Text>
              <View style={[styles.trendBadge, { backgroundColor: m.up ? 'rgba(64,192,87,0.2)' : 'rgba(249,115,22,0.2)' }]}>
                <Text style={[styles.trendText, { color: m.up ? '#40C057' : '#F59F00' }]}>{m.trend}</Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* System Health */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>System Health</Text>
          <View style={styles.operationalBadge}>
            <View style={styles.greenDot} />
            <Text style={styles.operationalText}>All Systems Operational</Text>
          </View>
        </View>

        <View style={styles.healthGrid}>
          {HEALTH_ITEMS.map((item, i) => (
            <Animated.View entering={FadeInDown.delay(i * 60)} key={item.label} style={styles.healthCard}>
              <View style={[styles.healthIconBox, { backgroundColor: item.color + '15' }]}>
                <Feather name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={styles.healthStatus}>{item.status}</Text>
              <Text style={styles.healthLabel}>{item.label}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Risk Alerts */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>High Priority Alerts</Text>
          <TouchableOpacity>
            <Text style={styles.historyLink}>View History</Text>
          </TouchableOpacity>
        </View>

        {RISK_ALERTS.map((alert, idx) => (
          <Animated.View entering={FadeInDown.delay(100 + idx * 70)} key={alert.id} style={styles.alertCard}>
            <View style={[styles.alertBar, { backgroundColor: alert.color }]} />
            <View style={styles.alertBody}>
              <View style={styles.alertTopRow}>
                <View style={[styles.typePill, { backgroundColor: alert.color + '15' }]}>
                  <Text style={[styles.typePillText, { color: alert.color }]}>{alert.type}</Text>
                </View>
                <Text style={styles.alertTime}>{alert.time}</Text>
              </View>
              <Text style={styles.alertUser}>{alert.user}</Text>
              {alert.amount > 0 && (
                <Text style={styles.alertAmount}>Impact: ETB {alert.amount.toLocaleString()}</Text>
              )}
              {/* Action buttons */}
              <View style={styles.alertActions}>
                <TouchableOpacity
                  style={styles.alertActionBtn}
                  onPress={() => handleAction(alert.id, 'dismiss')}
                >
                  <Feather name="check" size={13} color="#40C057" />
                  <Text style={[styles.alertActionText, { color: '#40C057' }]}>Dismiss</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.alertActionBtn}
                  onPress={() => handleAction(alert.id, 'escalate')}
                >
                  <Feather name="alert-circle" size={13} color="#F59F00" />
                  <Text style={[styles.alertActionText, { color: '#F59F00' }]}>Escalate</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.alertActionBtn}
                  onPress={() => handleAction(alert.id, 'ban')}
                >
                  <Feather name="slash" size={13} color="#F03E3E" />
                  <Text style={[styles.alertActionText, { color: '#F03E3E' }]}>Restrict</Text>
                </TouchableOpacity>
              </View>
            </View>
            <RiskMeter score={alert.risk} />
          </Animated.View>
        ))}

        {/* Quick Admin Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          {[
            { icon: 'shield', label: 'Security Audit', color: colors.primary },
            { icon: 'users', label: 'User Reports', color: '#339AF0' },
            { icon: 'flag', label: 'Flagged Stores', color: '#F59F00' },
            { icon: 'download', label: 'Export Logs', color: '#7950F2' },
          ].map((action) => (
            <TouchableOpacity key={action.label} style={styles.quickCard}>
              <View style={[styles.quickIcon, { backgroundColor: action.color + '12' }]}>
                <Feather name={action.icon as any} size={22} color={action.color} />
              </View>
              <Text style={styles.quickLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 48, paddingBottom: 28 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontFamily: 'Inter-Bold', fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, textAlign: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF', textAlign: 'center', marginTop: 2 },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(64,192,87,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#40C057' },
  liveText: { fontFamily: 'Inter-Black', fontSize: 10, color: '#40C057', letterSpacing: 1 },

  metricsRow: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', padding: 14, borderRadius: radius.xl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  metricLabel: { fontFamily: 'Inter-Bold', fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 6 },
  metricValue: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: '#FFF', marginBottom: 6 },
  trendBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  trendText: { fontFamily: 'Inter-Bold', fontSize: 10 },

  content: { padding: 20, paddingBottom: 80 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 8 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 17, color: colors.onSurface },
  operationalBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  greenDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#40C057' },
  operationalText: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#40C057' },
  historyLink: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary },

  healthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  healthCard: { width: (width - 52) / 2, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.glassBorder },
  healthIconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  healthStatus: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 3 },
  healthLabel: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#ADB5BD' },

  alertCard: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: radius.xl, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassBorder, elevation: 1 },
  alertBar: { width: 5 },
  alertBody: { flex: 1, padding: 16 },
  alertTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  typePillText: { fontFamily: 'Inter-Black', fontSize: 9, letterSpacing: 0.5 },
  alertTime: { fontFamily: 'Inter-Medium', fontSize: 11, color: '#ADB5BD' },
  alertUser: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  alertAmount: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#6C757D', marginTop: 2 },
  alertActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  alertActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  alertActionText: { fontFamily: 'Inter-Bold', fontSize: 12 },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  quickCard: { width: (width - 52) / 2, backgroundColor: '#FFF', borderRadius: radius.xl, padding: 18, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.glassBorder },
  quickIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: 'Inter-Bold', fontSize: 13, color: colors.onSurface },
})
