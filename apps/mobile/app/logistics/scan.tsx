import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { colors, radius } from '@adde/ui'
import { supabase } from '@/lib/supabase'
import { BlurView } from 'expo-blur'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'

export default function LogisticsScanScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [loading, setLoading] = useState(false)
  const [hubs, setHubs] = useState<any[]>([])
  
  // Update State
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null)
  const [isUpdateModalVisible, setIsUpdateModalVisible] = useState(false)
  const [selectedHub, setSelectedHub] = useState<string | null>(null)
  const [status, setStatus] = useState('arrived')

  useEffect(() => {
    fetchHubs()
  }, [])

  async function fetchHubs() {
    const { data } = await supabase.from('logistics_hubs').select('*').eq('is_active', true)
    if (data) setHubs(data)
  }

  if (!permission) {
    return <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Feather name="camera-off" size={48} color={colors.onSurfaceVariant} opacity={0.3} />
        <Text style={styles.permissionText}>Camera access required for logistics scanning.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (scanned || isUpdateModalVisible) return
    setScanned(true)
    
    // Check if data is a valid ADDE Order ID (mock validation)
    if (data.startsWith('ADDE-')) {
      const orderId = data.replace('ADDE-', '')
      setSelectedOrder(orderId)
      setIsUpdateModalVisible(true)
    } else {
      Alert.alert('Invalid QR', 'This code is not a valid ADDE Logistics marker.', [
        { text: 'Try Again', onPress: () => setScanned(false) }
      ])
    }
  }

  const submitUpdate = async () => {
    if (!selectedOrder || !selectedHub) return
    setLoading(true)

    const { error } = await supabase.rpc('record_tracking_event', {
      p_order_id: selectedOrder,
      p_hub_id: selectedHub,
      p_status: status,
      p_description: `Updated via Courier Terminal`
    })

    setLoading(false)
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      setIsUpdateModalVisible(false)
      setSelectedOrder(null)
      Alert.alert('Success', 'Logistics Protocol Updated.', [
        { text: 'Next Scan', onPress: () => setScanned(false) }
      ])
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Courier Terminal</Text>
        <View style={{ width: 44 }} />
      </View>

      <CameraView
        style={styles.scanner}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.unfocusedContainer} />
          <View style={styles.middleRow}>
            <View style={styles.unfocusedContainer} />
            <View style={styles.focusedContainer}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              {loading && <ActivityIndicator color="#FFF" size="large" />}
            </View>
            <View style={styles.unfocusedContainer} />
          </View>
          <View style={styles.unfocusedContainer}>
             <Text style={styles.scanHint}>Align QR code with the frame</Text>
          </View>
        </View>
      </CameraView>

      <Modal
        visible={isUpdateModalVisible}
        transparent
        animationType="slide"
      >
        <BlurView intensity={80} tint="dark" style={styles.modalOverlay}>
           <Animated.View entering={FadeIn} style={styles.modalContent}>
              <View style={styles.modalHeader}>
                 <Text style={styles.modalTitle}>Update Transit Protocol</Text>
                 <Text style={styles.modalOrder}>Order #{selectedOrder?.slice(0, 8)}</Text>
              </View>

              <View style={styles.formGroup}>
                 <Text style={styles.label}>Logistics Node (Hub)</Text>
                 <View style={styles.hubList}>
                    {hubs.map(hub => (
                      <TouchableOpacity 
                        key={hub.id} 
                        style={[styles.hubItem, selectedHub === hub.id && styles.hubItemActive]}
                        onPress={() => setSelectedHub(hub.id)}
                      >
                         <Feather name="map-pin" size={14} color={selectedHub === hub.id ? '#FFF' : colors.primary} />
                         <Text style={[styles.hubName, selectedHub === hub.id && { color: '#FFF' }]}>{hub.name}</Text>
                      </TouchableOpacity>
                    ))}
                 </View>
              </View>

              <View style={styles.formGroup}>
                 <Text style={styles.label}>Protocol Status</Text>
                 <View style={styles.statusGrid}>
                    {['arrived', 'sorting', 'dispatched', 'out_for_delivery'].map(s => (
                      <TouchableOpacity 
                        key={s} 
                        style={[styles.statusBtn, status === s && styles.statusBtnActive]}
                        onPress={() => setStatus(s)}
                      >
                         <Text style={[styles.statusText, status === s && { color: '#FFF' }]}>{s.replace(/_/g, ' ')}</Text>
                      </TouchableOpacity>
                    ))}
                 </View>
              </View>

              <View style={styles.modalActions}>
                 <TouchableOpacity 
                  style={styles.cancelBtn} 
                  onPress={() => {
                    setIsUpdateModalVisible(false)
                    setScanned(false)
                  }}
                 >
                    <Text style={styles.cancelText}>Abort</Text>
                 </TouchableOpacity>
                 <TouchableOpacity 
                  style={[styles.submitBtn, (!selectedHub || loading) && { opacity: 0.5 }]} 
                  onPress={submitUpdate}
                  disabled={!selectedHub || loading}
                 >
                    {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitText}>Commit Update</Text>}
                 </TouchableOpacity>
              </View>
           </Animated.View>
        </BlurView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: { height: 110, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: '#FFF' },
  
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF', padding: 40 },
  permissionText: { textAlign: 'center', fontFamily: 'Inter-Medium', color: colors.onSurfaceVariant, marginTop: 16, marginBottom: 24 },
  permissionBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.full },
  permissionBtnText: { color: '#FFF', fontFamily: 'Inter-Bold' },

  scanner: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  unfocusedContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  middleRow: { flexDirection: 'row', height: 250 },
  focusedContainer: { width: 250, alignItems: 'center', justifyContent: 'center' },
  
  corner: { position: 'absolute', width: 40, height: 40, borderColor: colors.primary, borderWidth: 4 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 20 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 20 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 20 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 20 },
  
  scanHint: { color: '#FFF', fontFamily: 'Inter-Medium', fontSize: 14, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },

  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'rgba(255,255,255,0.08)', borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: 32, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  modalHeader: { marginBottom: 32 },
  modalTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, color: '#FFF' },
  modalOrder: { fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary, marginTop: 4, letterSpacing: 1 },
  
  formGroup: { marginBottom: 24 },
  label: { fontFamily: 'Inter-Black', fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12 },
  hubList: { gap: 10 },
  hubItem: { backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  hubItemActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  hubName: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' },

  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusBtn: { backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statusBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  statusText: { fontFamily: 'Inter-Bold', fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' },

  modalActions: { flexDirection: 'row', gap: 16, marginTop: 16 },
  cancelBtn: { flex: 1, height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: 'rgba(255,255,255,0.4)' },
  submitBtn: { flex: 2, height: 60, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  submitText: { fontFamily: 'Manrope-Bold', fontSize: 16, color: '#FFF' },
})
