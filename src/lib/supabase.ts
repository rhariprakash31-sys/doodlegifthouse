import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env'

export const isSupabaseConfigured =
  Boolean(env.supabaseUrl) &&
  Boolean(env.supabaseAnonKey) &&
  !env.supabaseUrl.includes('your-project-ref')

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey)
  : null
