import { create } from 'zustand'
import { Product, Order, OrderItem } from '@adde/supabase'

interface CartItem {
  product: Product
  quantity: number
  storeId: string
  storeName: string
}

interface CartState {
  items: CartItem[]
  addItem: (product: Product, storeName: string) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getTotal: () => number
  getItemCount: () => number
  getStoreGroups: () => { storeId: string; storeName: string; items: CartItem[] }[]
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],

  addItem: (product, storeName) => {
    const existing = get().items.find(i => i.product.id === product.id)
    if (existing) {
      set(state => ({
        items: state.items.map(i =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        ),
      }))
    } else {
      set(state => ({
        items: [...state.items, {
          product,
          quantity: 1,
          storeId: product.store_id,
          storeName,
        }],
      }))
    }
  },

  removeItem: (productId) => {
    set(state => ({ items: state.items.filter(i => i.product.id !== productId) }))
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId)
      return
    }
    set(state => ({
      items: state.items.map(i =>
        i.product.id === productId ? { ...i, quantity } : i
      ),
    }))
  },

  clearCart: () => set({ items: [] }),

  getTotal: () => {
    return get().items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  },

  getItemCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0)
  },

  getStoreGroups: () => {
    const groups: Record<string, { storeId: string; storeName: string; items: CartItem[] }> = {}
    for (const item of get().items) {
      if (!groups[item.storeId]) {
        groups[item.storeId] = { storeId: item.storeId, storeName: item.storeName, items: [] }
      }
      groups[item.storeId].items.push(item)
    }
    return Object.values(groups)
  },
}))
