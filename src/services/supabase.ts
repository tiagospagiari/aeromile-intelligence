import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { CLOUD_ENABLED, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config'

export const supabase: SupabaseClient | null = CLOUD_ENABLED
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } })
  : null
