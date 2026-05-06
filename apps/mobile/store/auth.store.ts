import { create } from 'zustand'
import { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Profile } from '@adde/supabase'

interface AuthState {
  session: Session | null
  user: User | null
  profile: any | null
  isLoading: boolean
  isAuthenticated: boolean

  setSession: (session: Session | null) => void
  setProfile: (profile: any | null) => void
  signOut: () => Promise<void>
  fetchProfile: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,

  setSession: (session) => {
    set({
      session,
      user: session?.user ?? null,
      isAuthenticated: !!session,
      isLoading: false,
    })
    if (session) {
      get().fetchProfile()
    }
  },

  setProfile: (profile) => set({ profile }),

  fetchProfile: async () => {
    const { user } = get()
    if (!user) return

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!error && data) {
      set({ profile: data })
    }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ session: null, user: null, profile: null, isAuthenticated: false })
  },
  refreshProfile: () => get().fetchProfile(),
}))
