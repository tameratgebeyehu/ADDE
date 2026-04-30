import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native'
import { router } from 'expo-router'
import { colors, fontSizes, spacing, radius } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'

const LANGUAGES = [
  { id: 'am', name: 'አማርኛ', native: 'Amharic', icon: 'type' },
  { id: 'en', name: 'English', native: 'English', icon: 'globe' },
  { id: 'or', name: 'Afaan Oromoo', native: 'Oromo', icon: 'message-square' },
  { id: 'tg', name: 'ትግርኛ', native: 'Tigrinya', icon: 'edit-3' },
]

export default function LanguageSelectScreen() {
  const [selected, setSelected] = useState('en')

  const handleContinue = () => {
    // In a real app, we'd save this to a global state or AsyncStorage
    router.push('/(auth)/welcome')
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoChar}>አ</Text>
        </View>
        <Text style={styles.title}>Select Language</Text>
        <Text style={styles.subtitle}>Choose your preferred language to continue with ADDE</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.id}
            style={[
              styles.langCard,
              selected === lang.id && styles.langCardSelected
            ]}
            onPress={() => setSelected(lang.id)}
            activeOpacity={0.7}
          >
            <View style={[
              styles.iconContainer,
              selected === lang.id && styles.iconContainerSelected
            ]}>
              <Feather 
                name={lang.icon as any} 
                size={24} 
                color={selected === lang.id ? colors.onPrimaryContainer : colors.onSurfaceVariant} 
              />
            </View>
            <View style={styles.langInfo}>
              <Text style={[
                styles.langName,
                selected === lang.id && styles.langNameSelected
              ]}>
                {lang.name}
              </Text>
              <Text style={styles.langNative}>{lang.native}</Text>
            </View>
            {selected === lang.id && (
              <View style={styles.checkCircle}>
                <Feather name="check" size={16} color={colors.onPrimary} />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleContinue}>
          <Text style={styles.primaryBtnText}>Continue</Text>
          <Feather name="arrow-right" size={20} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { 
    paddingTop: spacing[20], 
    paddingHorizontal: spacing[8], 
    alignItems: 'center',
    marginBottom: spacing[10]
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  logoChar: {
    fontFamily: 'Manrope-Bold',
    fontSize: 32,
    color: colors.secondaryFixed,
  },
  title: {
    fontFamily: 'Manrope-Bold',
    fontSize: 28,
    color: colors.onSurface,
    marginBottom: spacing[2],
  },
  subtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  
  content: { paddingHorizontal: spacing[6], paddingBottom: spacing[10] },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainer,
    padding: spacing[5],
    borderRadius: radius.xl,
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  langCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceContainerHigh,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[4],
  },
  iconContainerSelected: {
    backgroundColor: colors.primaryContainer,
  },
  langInfo: { flex: 1 },
  langName: {
    fontFamily: 'Manrope-Bold',
    fontSize: fontSizes.titleMd,
    color: colors.onSurface,
  },
  langNameSelected: {
    color: colors.primary,
  },
  langNative: {
    fontFamily: 'Inter-Regular',
    fontSize: fontSizes.bodySm,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  footer: {
    padding: spacing[6],
    paddingBottom: spacing[10],
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    height: 60,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  primaryBtnText: {
    fontFamily: 'Manrope-Bold',
    fontSize: fontSizes.titleMd,
    color: colors.onPrimary,
  },
})
