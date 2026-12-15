import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null = no hay Supabase configurado → la app funciona en "modo local" */
export const supabase: SupabaseClient | null =
  url && key && !url.includes('TU-PROYECTO') ? createClient(url, key) : null
