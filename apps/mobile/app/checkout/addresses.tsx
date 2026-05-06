import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Platform } from 'react-native'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'
import { colors, radius, spacing } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, SlideInRight } from 'react-native-reanimated'

export default function AddressBookScreen() {
  const { profile } = useAuthStore()
  const [addresses, setAddresses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [regions, setRegions] = useState<any[]>([])

  // New Address Form
  const [label, setLabel] = useState('')
  const [fullAddress, setFullAddress] = useState('')
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)

  const loadData = async () => {
    if (!profile) return
    setLoading(true)
    try {
      const [addrRes, regRes] = await Promise.all([
        supabase.from('addresses').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('regions').select('*').eq('is_active', true)
      ])
      
      if (addrRes.data) setAddresses(addrRes.data)
      if (regRes.data) {
        setRegions(regRes.data)
        if (regRes.data.length > 0) setSelectedRegionId(regRes.data[0].id)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [profile])

  const handleAddAddress = async () => {
    if (!label || !fullAddress || !selectedRegionId) {
      Alert.alert('Required', 'Please fill in all fields')
      return
    }

    try {
      if (!profile?.id) return
      const { error } = await supabase.from('addresses').insert({
        user_id: profile.id,
        label,
        full_address: fullAddress,
        region_id: selectedRegionId,
        is_default: addresses.length === 0
      })

      if (error) throw error
      
      setIsAdding(false)
      setLabel('')
      setFullAddress('')
      loadData()
    } catch (err: any) {
      Alert.alert('Error', err.message)
    }
  }

  const handleDelete = async (id: string) => {
    Alert.alert('Delete Address', 'Are you sure you want to remove this address?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('addresses').delete().eq('id', id)
        if (!error) loadData()
      }}
    ])
  }
  const handleSetDefault = async (id: string) => {
    if (!profile?.id) return
    // 1. Reset all to false
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', profile.id)
    // 2. Set target to true
    await supabase.from('addresses').update({ is_default: true }).eq('id', id)
    loadData()
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Address Book</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setIsAdding(!isAdding)}>
          <Feather name={isAdding ? "x" : "plus"} size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isAdding && (
          <Animated.View entering={FadeInDown} style={styles.formCard}>
            <Text style={styles.formTitle}>Add New Address</Text>
            
            <Text style={styles.inputLabel}>Label (e.g. Home, Office)</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Home" 
              value={label} 
              onChangeText={setLabel} 
            />

            <Text style={styles.inputLabel}>Full Delivery Address</Text>
            <TextInput 
              style={[styles.input, { height: 80 }]} 
              placeholder="Bole, Around Friendship Hotel, House #123" 
              value={fullAddress} 
              onChangeText={setFullAddress}
              multiline
            />

            <Text style={styles.inputLabel}>Select Region</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.regionList}>
              {regions.map(r => (
                <TouchableOpacity 
                  key={r.id} 
                  style={[styles.regionChip, selectedRegionId === r.id && styles.regionChipActive]}
                  onPress={() => setSelectedRegionId(r.id)}
                >
                  <Text style={[styles.regionText, selectedRegionId === r.id && styles.regionTextActive]}>{r.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.saveBtn} onPress={handleAddAddress}>
              <Text style={styles.saveBtnText}>Save Address</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : addresses.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Feather name="map-pin" size={48} color="#ADB5BD" />
            </View>
            <Text style={styles.emptyTitle}>No saved addresses</Text>
            <Text style={styles.emptySub}>Add your delivery address to speed up checkout.</Text>
          </View>
        ) : (
          addresses.map((addr, idx) => (
            <Animated.View key={addr.id} entering={FadeInDown.delay(idx * 50)} style={[styles.addressCard, addr.is_default && styles.defaultCard]}>
              <View style={styles.addrHeader}>
                <View style={styles.labelGroup}>
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  {addr.is_default && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>DEFAULT</Text>
                    </View>
                  )}
                </View>
                <View style={styles.actions}>
                  {!addr.is_default && (
                    <TouchableOpacity style={styles.actionBtn} onPress={() => handleSetDefault(addr.id)}>
                      <Feather name="check-circle" size={18} color="#40C057" />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(addr.id)}>
                    <Feather name="trash-2" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.addrText}>{addr.full_address}</Text>
              <View style={styles.addrFooter}>
                <Feather name="globe" size={12} color="#ADB5BD" />
                <Text style={styles.addrRegion}>{regions.find(r => r.id === addr.region_id)?.name || 'Region'}</Text>
              </View>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFBFB' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 24, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F1F3F5' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '10', alignItems: 'center', justifyContent: 'center' },
  
  scrollContent: { padding: 24 },

  formCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: colors.primary + '20', elevation: 2 },
  formTitle: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface, marginBottom: 16 },
  inputLabel: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#6C757D', marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: '#F8F9FA', borderRadius: 12, borderWidth: 1, borderColor: '#F1F3F5', padding: 12, fontFamily: 'Inter-Medium', fontSize: 14, color: colors.onSurface },
  regionList: { marginTop: 8, marginBottom: 12 },
  regionChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F3F5', marginRight: 8, borderWidth: 1, borderColor: 'transparent' },
  regionChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  regionText: { fontFamily: 'Inter-SemiBold', fontSize: 12, color: '#495057' },
  regionTextActive: { color: '#FFF' },
  saveBtn: { backgroundColor: colors.primary, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  saveBtnText: { fontFamily: 'Manrope-Bold', fontSize: 15, color: '#FFF' },

  addressCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#F1F3F5' },
  defaultCard: { borderColor: colors.primary, borderLeftWidth: 4, borderLeftColor: colors.primary },
  addrHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  labelGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addrLabel: { fontFamily: 'Manrope-Bold', fontSize: 16, color: colors.onSurface },
  defaultBadge: { backgroundColor: colors.primary + '10', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  defaultBadgeText: { color: colors.primary, fontSize: 10, fontFamily: 'Inter-Bold' },
  actions: { flexDirection: 'row', gap: 12 },
  actionBtn: { padding: 4 },
  addrText: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#495057', lineHeight: 20 },
  addrFooter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
  addrRegion: { fontFamily: 'Inter-Bold', fontSize: 11, color: '#ADB5BD', textTransform: 'uppercase' },

  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F1F3F5', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onSurface },
  emptySub: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#ADB5BD', textAlign: 'center', marginTop: 8, paddingHorizontal: 40 },
})
