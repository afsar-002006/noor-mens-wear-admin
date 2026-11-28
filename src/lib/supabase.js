import { createClient } from '@supabase/supabase-js'

const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Use dummy fallback so the app renders even without .env configured yet
// (the login page will still show; actual Supabase calls fail gracefully)
const url = (supabaseUrl && supabaseUrl !== 'your_project_url')
  ? supabaseUrl
  : 'https://placeholder.supabase.co'

const key = (supabaseAnonKey && supabaseAnonKey !== 'your_publishable_key')
  ? supabaseAnonKey
  : 'placeholder-anon-key'

export const isSupabaseConfigured =
  supabaseUrl !== 'your_project_url' &&
  supabaseUrl !== undefined &&
  supabaseAnonKey !== 'your_publishable_key' &&
  supabaseAnonKey !== undefined

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export default supabase
