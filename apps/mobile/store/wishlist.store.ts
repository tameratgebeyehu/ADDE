import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '@/lib/supabase'

interface WishlistState {
  wishlistIds: string[]
  toggleWishlist: (productId: string, userId?: string) => Promise<void>
  initialize: (userId?: string) => Promise<void>
  isInWishlist: (productId: string) => boolean
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      wishlistIds: [],
      
      initialize: async (userId) => {
        if (!userId) return
        
        const { wishlistIds: localIds } = get()
        
        // 1. Fetch Cloud Items
        const { data: cloudData, error } = await supabase
          .from('wishlists')
          .select('product_id')
          .eq('user_id', userId)
        
        if (error) {
          console.error('Failed to fetch cloud wishlist:', error)
          return
        }

        const cloudIds = cloudData.map(i => i.product_id)
        
        // 2. Merge Logic: Upload local items that aren't in cloud
        const toUpload = localIds.filter(id => !cloudIds.includes(id))
        if (toUpload.length > 0) {
          await supabase.from('wishlists').insert(
            toUpload.map(productId => ({ user_id: userId, product_id: productId }))
          )
        }

        // 3. Update local state with combined list
        const mergedIds = Array.from(new Set([...localIds, ...cloudIds]))
        set({ wishlistIds: mergedIds })
      },

      toggleWishlist: async (productId, userId) => {
        const { wishlistIds } = get()
        const isAdded = wishlistIds.includes(productId)
        
        // Optimistic Update
        const newIds = isAdded 
          ? wishlistIds.filter(id => id !== productId)
          : [...wishlistIds, productId]
        
        set({ wishlistIds: newIds })

        if (!userId) return

        try {
          if (isAdded) {
            // Remove from cloud
            await supabase.from('wishlists')
              .delete()
              .eq('user_id', userId)
              .eq('product_id', productId)
          } else {
            // Add to cloud
            await supabase.from('wishlists')
              .insert({ user_id: userId, product_id: productId })
          }
        } catch (err) {
          console.error('Wishlist cloud sync failed:', err)
          // We don't rollback immediately to keep the UI snappy, 
          // but we could mark it as 'unsynced' if we wanted to be more complex.
        }
      },

      isInWishlist: (productId) => {
        return get().wishlistIds.includes(productId)
      }
    }),
    {
      name: 'adde-wishlist-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
