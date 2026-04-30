import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import QRCode from 'react-native-qrcode-svg'

const { width } = Dimensions.get('window')

export default function ShippingLabelScreen() {
  const { id } = useLocalSearchParams()

  const { data: order, isLoading } = useQuery({
    queryKey: ['order-label', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          stores (name, category),
          buyer:profiles!orders_buyer_id_fkey(display_name, phone)
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    }
  })

  if (isLoading || !order) return null

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>Shipping Label</Text>
        <TouchableOpacity onPress={() => {}} style={styles.printBtn}>
          <Feather name="printer" size={20} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.labelCard}>
          {/* Label Header */}
          <View style={styles.labelHeader}>
            <View>
              <Text style={styles.brandName}>ADDE LOGISTICS</Text>
              <Text style={styles.labelType}>Standard Express</Text>
            </View>
            <View style={styles.logoContainer}>
              <Feather name="package" size={32} color="#000" />
            </View>
          </View>

          <View style={styles.divider} />

          {/* From / To */}
          <View style={styles.addressSection}>
            <View style={styles.addressBlock}>
              <Text style={styles.addressLabel}>FROM (SENDER)</Text>
              <Text style={styles.addressName}>{order.stores.name}</Text>
              <Text style={styles.addressDetail}>{order.stores.category}</Text>
              <Text style={styles.addressDetail}>Addis Ababa, Ethiopia</Text>
            </View>
            
            <View style={[styles.addressBlock, { borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: spacing[4] }]}>
              <Text style={styles.addressLabel}>TO (RECEIVER)</Text>
              <Text style={styles.addressName}>{order.buyer.display_name}</Text>
              <Text style={styles.addressDetail}>{order.delivery_address}</Text>
              <Text style={styles.addressDetail}>{order.buyer.phone}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Order Details */}
          <View style={styles.orderDetailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>ORDER ID</Text>
              <Text style={styles.detailValue}>#{order.id.substring(0, 12).toUpperCase()}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>WEIGHT</Text>
              <Text style={styles.detailValue}>Standard</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* QR Code & Barcode Mock */}
          <View style={styles.barcodeSection}>
            <QRCode
              value={`adde_track_${order.id}`}
              size={100}
              color="#000"
              backgroundColor="#FFF"
            />
            <View style={styles.mockBarcode}>
              {[...Array(30)].map((_, i) => (
                <View 
                  key={i} 
                  style={[
                    styles.barcodeLine, 
                    { width: Math.random() > 0.5 ? 2 : 4, marginRight: 2, height: 60 }
                  ]} 
                />
              ))}
              <Text style={styles.barcodeText}>{order.id.substring(0, 20).toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.labelFooter}>
            <Text style={styles.footerText}>Secure Transaction via ADDE Escrow</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.downloadBtn}>
          <Feather name="download" size={20} color={colors.onPrimary} style={{ marginRight: spacing[2] }} />
          <Text style={styles.downloadBtnText}>Save as PDF</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing[5], paddingTop: spacing[14], paddingBottom: spacing[4], backgroundColor: colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.glassBorder },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.titleLg, color: colors.onSurface },
  printBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  
  content: { padding: spacing[6], alignItems: 'center' },
  
  labelCard: { width: width - spacing[12], backgroundColor: '#FFF', borderRadius: radius.md, padding: spacing[5], borderWidth: 2, borderColor: '#000' },
  
  labelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[4] },
  brandName: { fontFamily: 'Inter-Black', fontSize: 20, color: '#000' },
  labelType: { fontFamily: 'Inter-Medium', fontSize: 12, color: '#666', marginTop: 2 },
  logoContainer: { padding: 8, backgroundColor: '#EEE', borderRadius: 4 },
  
  divider: { height: 2, backgroundColor: '#000', marginVertical: spacing[4] },
  
  addressSection: { gap: spacing[4] },
  addressBlock: { gap: 2 },
  addressLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: '#999', marginBottom: 2 },
  addressName: { fontFamily: 'Inter-Bold', fontSize: 18, color: '#000' },
  addressDetail: { fontFamily: 'Inter-Medium', fontSize: 14, color: '#333' },
  
  orderDetailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailItem: { gap: 2 },
  detailLabel: { fontFamily: 'Inter-Black', fontSize: 10, color: '#999' },
  detailValue: { fontFamily: 'Inter-Bold', fontSize: 14, color: '#000' },
  
  barcodeSection: { flexDirection: 'row', alignItems: 'center', gap: spacing[6], paddingVertical: spacing[4] },
  mockBarcode: { flex: 1, alignItems: 'center' },
  barcodeLine: { backgroundColor: '#000' },
  barcodeText: { fontFamily: 'Inter-Bold', fontSize: 10, color: '#000', marginTop: 4 },
  
  labelFooter: { marginTop: spacing[4], paddingTop: spacing[4], borderTopWidth: 1, borderTopColor: '#EEE', alignItems: 'center' },
  footerText: { fontFamily: 'Inter-Bold', fontSize: 12, color: '#666' },
  
  downloadBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, paddingHorizontal: spacing[8], paddingVertical: spacing[4], borderRadius: radius.full, marginTop: spacing[8] },
  downloadBtnText: { fontFamily: 'Manrope-Bold', fontSize: fontSizes.bodyLg, color: colors.onPrimary },
})
