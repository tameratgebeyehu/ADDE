import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, spacing } from '@adde/ui';
import Animated, { FadeInDown } from 'react-native-reanimated';

export type PaymentProvider = 'telebirr' | 'cbe_birr' | 'chapa' | 'ebirr';

interface PaymentSelectionProps {
  onSelect: (provider: PaymentProvider) => void;
  selected?: PaymentProvider;
}

export default function PaymentSelection({ onSelect, selected }: PaymentSelectionProps) {
  const providers = [
    { 
      id: 'telebirr' as const, 
      name: 'Telebirr', 
      // icon: require('@/assets/images/payments/telebirr.png'),
      icon: null,
      color: '#007AFF'
    },
    { 
      id: 'cbe_birr' as const, 
      name: 'CBE Birr', 
      // icon: require('@/assets/images/payments/cbe.png'),
      icon: null,
      color: '#800080'
    },
    { 
      id: 'chapa' as const, 
      name: 'Debit/Credit Card', 
      sub: 'via Chapa',
      // icon: require('@/assets/images/payments/chapa.png'),
      icon: null,
      color: '#00D1FF'
    },
    { 
      id: 'ebirr' as const, 
      name: 'e-Birr', 
      // icon: require('@/assets/images/payments/ebirr.png'),
      icon: null,
      color: '#4CD964'
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Payment Method</Text>
      <View style={styles.grid}>
        {providers.map((p, i) => (
          <Animated.View key={p.id} entering={FadeInDown.delay(i * 100)}>
            <TouchableOpacity 
              onPress={() => onSelect(p.id)}
              style={[
                styles.card,
                selected === p.id && styles.selectedCard
              ]}
            >
              <View style={styles.iconContainer}>
                 {/* Fallback to text if image fails */}
                 <Text style={styles.providerInitial}>{p.name[0]}</Text>
                 {/* <Image source={p.icon} style={styles.icon} /> */}
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, selected === p.id && styles.selectedText]}>{p.name}</Text>
                {p.sub && <Text style={styles.subText}>{p.sub}</Text>}
              </View>
              {selected === p.id ? (
                <View style={styles.checkCircle}>
                  <Feather name="check" size={14} color="#FFF" />
                </View>
              ) : (
                <View style={styles.uncheckCircle} />
              )}
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 20, color: colors.onSurface, marginBottom: 20 },
  grid: { gap: 12 },
  card: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    backgroundColor: '#F8F9FA', 
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F3F5'
  },
  selectedCard: {
    backgroundColor: colors.primary + '08',
    borderColor: colors.primary,
  },
  iconContainer: { 
    width: 48, 
    height: 48, 
    borderRadius: 14, 
    backgroundColor: '#FFF', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEE'
  },
  providerInitial: { fontFamily: 'Inter-Black', fontSize: 18, color: colors.onSurface },
  icon: { width: 32, height: 32, resizeMode: 'contain' },
  info: { flex: 1, marginLeft: 16 },
  name: { fontFamily: 'Inter-Bold', fontSize: 16, color: colors.onSurface },
  subText: { fontFamily: 'Inter-Medium', fontSize: 10, color: colors.onSurfaceVariant, marginTop: 2, opacity: 0.6 },
  selectedText: { color: colors.primary },
  checkCircle: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  uncheckCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#DDD' }
});
