import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export type Language = 'en' | 'am' | 'om'

interface AppState {
  language: Language
  setLanguage: (lang: Language) => void
  isFirstLaunch: boolean
  setFirstLaunch: (val: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (lang) => set({ language: lang }),
      isFirstLaunch: true,
      setFirstLaunch: (val) => set({ isFirstLaunch: val }),
    }),
    {
      name: 'adde-app-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)

export const translations = {
  en: {
    welcome: 'Welcome to ADDE',
    search_placeholder: 'Search products...',
    become_seller: 'Become a Seller',
    seller_dashboard: 'Seller Dashboard',
    order_history: 'Order History',
    wishlist: 'Wishlist',
    payment_methods: 'Payment Methods',
    shipping_addresses: 'Shipping Addresses',
    language: 'Language',
    help_center: 'Help Center',
    sign_out: 'Sign Out',
    buy_now: 'Buy Now',
    add_to_cart: 'Add to Cart',
    to_pay: 'To Pay',
    to_ship: 'To Ship',
    shipped: 'Shipped',
    to_review: 'To Review',
    returns: 'Returns',
  },
  am: {
    welcome: 'ወደ አዴ እንኳን ደህና መጡ',
    search_placeholder: 'ምርቶችን ይፈልጉ...',
    become_seller: 'ሻጭ ይሁኑ',
    seller_dashboard: 'የሻጭ ዳሽቦርድ',
    order_history: 'የትእዛዝ ታሪክ',
    wishlist: 'የምኞት ዝርዝር',
    payment_methods: 'የክፍያ ዘዴዎች',
    shipping_addresses: 'የመላኪያ አድራሻዎች',
    language: 'ቋንቋ',
    help_center: 'የእርዳታ ማዕከል',
    sign_out: 'ውጣ',
    buy_now: 'አሁን ይግዙ',
    add_to_cart: 'ወደ ጋሪ ይጨምሩ',
    to_pay: 'ለመክፈል',
    to_ship: 'ለመላክ',
    shipped: 'ተልኳል',
    to_review: 'ለመገምገም',
    returns: 'ተመላሾች',
  },
  om: {
    welcome: 'Gara ADDE tti baga nagaa dhuftan',
    search_placeholder: 'Meeshaalee barbaadi...',
    become_seller: 'Daldalaa ta\'i',
    seller_dashboard: 'Dashboard Daldalaa',
    order_history: 'Seenaa Ajajaa',
    wishlist: 'Wishlist',
    payment_methods: 'Malleen Kafaltii',
    shipping_addresses: 'Teessoo Ergaa',
    language: 'Afaan',
    help_center: 'Giddu-gala Gargaarsaa',
    sign_out: 'Ba\'i',
    buy_now: 'Amma bitadhu',
    add_to_cart: 'Gara gaariitti dabali',
    to_pay: 'Kafaluuf',
    to_ship: 'Erguuf',
    shipped: 'Ergameera',
    to_review: 'Madaaluuf',
    returns: 'Deebii',
  }
}

export const useTranslation = () => {
  const { language } = useAppStore()
  return {
    t: (key: keyof typeof translations.en) => translations[language][key] || translations.en[key],
    language
  }
}
