import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

export const createSupabaseClient = (supabaseUrl: string, supabaseAnonKey: string) => {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
    },
  })
}

export type { Database } from './types'
export * from './types'
