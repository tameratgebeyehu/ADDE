import { I18n } from 'i18n-js'
import * as Localization from 'expo-localization'

import en from '../locales/en.json'
import am from '../locales/am.json'

const translations = {
  en,
  am,
}

const i18n = new I18n(translations)

// Set the locale once at the beginning of your app.
i18n.locale = Localization.getLocales()[0].languageCode ?? 'en'

// When a value is missing from a language it'll fallback to another language with the key present.
i18n.enableFallback = true

export { i18n }
