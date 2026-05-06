import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import { router } from 'expo-router'
import { useSettingsStore } from '@/store/settings.store'
import { i18n } from '@/lib/i18n'
import { colors, radius, spacing, fontSizes } from '@adde/ui'
import { Feather } from '@expo/vector-icons'
import { StatusBar } from 'expo-status-bar'
import Animated, { FadeInDown, FadeInUp, SlideInRight } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'

const { width } = Dimensions.get('window')

const LANGUAGES = [
  { id: 'en', name: 'English', native: 'English', icon: 'globe' as const },
  { id: 'am', name: 'Amharic', native: 'አማርኛ', icon: 'flag' as const },
  { id: 'om', name: 'Afan Oromo', native: 'Oromiffa', icon: 'flag' as const, comingSoon: true },
  { id: 'ti', name: 'Tigrinya', native: 'ትግርኛ', icon: 'flag' as const, comingSoon: true },
]

export default function LanguageSelectScreen() {
  const { language, setLanguage } = useSettingsStore()

  const handleSelect = (lang: string) => {
    if (lang === 'om' || lang === 'ti') return
    setLanguage(lang as 'en' | 'am')
    router.replace('/(auth)/welcome')
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[colors.background, '#0a1a13', '#050a08']}
        style={StyleSheet.absoluteFill}
      />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.onBackground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Language</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(100)} style={styles.intro}>
          <Text style={styles.title}>Choose your {"\n"}Language</Text>
          <Text style={styles.subtitle}>Select the language you want to use ADDE in. You can change this later.</Text>
        </Animated.View>

        <View style={styles.list}>
          {LANGUAGES.map((lang, index) => (
            <Animated.View 
              key={lang.id} 
              entering={FadeInUp.delay(200 + index * 100).springify()}
            >
              <TouchableOpacity 
                style={[
                  styles.langCard, 
                  language === lang.id && styles.langCardActive,
                  lang.comingSoon && styles.langCardDisabled
                ]}
                onPress={() => handleSelect(lang.id)}
                disabled={lang.comingSoon}
              >
                <View style={styles.langInfo}>
                  <View style={[styles.iconBox, language === lang.id && styles.iconBoxActive]}>
                    <Feather name={lang.icon} size={24} color={language === lang.id ? '#FFF' : colors.onBackground + '60'} />
                  </View>
                  <View>
                    <View style={styles.nameRow}>
                      <Text style={[styles.langName, lang.comingSoon && styles.disabledText]}>{lang.name}</Text>
                      {lang.comingSoon && (
                        <View style={styles.comingSoonBadge}>
                          <Text style={styles.comingSoonText}>SOON</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.langNative, lang.comingSoon && styles.disabledText]}>{lang.native}</Text>
                  </View>
                </View>
                
                {language === lang.id && !lang.comingSoon && (
                  <Animated.View entering={FadeInDown}>
                    <Feather name="check-circle" size={24} color={colors.secondary} />
                  </Animated.View>
                )}
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      <Animated.View entering={FadeInUp.delay(600)} style={styles.footer}>
        <Text style={styles.footerText}>ADDE supports major Ethiopian languages to bridge the gap in digital commerce.</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { 
    paddingTop: 60, 
    paddingHorizontal: 24, 
    paddingBottom: 20, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between' 
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Manrope-Bold', fontSize: 18, color: colors.onBackground },

  content: { padding: 24 },
  intro: { marginBottom: 40 },
  title: { fontFamily: 'Manrope-ExtraBold', fontSize: 32, color: colors.onBackground, lineHeight: 40 },
  subtitle: { fontFamily: 'Inter-Medium', fontSize: 15, color: colors.onBackground + '60', marginTop: 12, lineHeight: 22 },

  list: { gap: 16 },
  langCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: 'rgba(255,255,255,0.03)', 
    padding: 18, 
    borderRadius: radius.xl, 
    borderWidth: 1, 
    borderColor: 'rgba(255,255,255,0.08)' 
  },
  langCardActive: { 
    borderColor: colors.secondary + '40', 
    backgroundColor: colors.secondary + '10',
  },
  langInfo: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: colors.secondary,
  },
  langName: { fontFamily: 'Inter-Bold', fontSize: 17, color: colors.onBackground },
  langNative: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.onBackground + '40', marginTop: 2 },

  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  comingSoonBadge: { backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  comingSoonText: { fontSize: 9, fontFamily: 'Inter-Black', color: colors.onBackground + '30' },
  langCardDisabled: { opacity: 0.5 },
  disabledText: { color: colors.onBackground + '40' },

  footer: { padding: 40, alignItems: 'center' },
  footerText: { textAlign: 'center', fontFamily: 'Inter-Medium', fontSize: 12, color: colors.onBackground + '40', lineHeight: 18 },
})
