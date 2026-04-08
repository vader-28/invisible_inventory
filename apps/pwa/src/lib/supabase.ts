import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { tryGetEnv } from './env'

let _client: ReturnType<typeof createClient<Database>> | undefined

export function tryGetSupabase(): ReturnType<typeof createClient<Database>> | null {
  const r = tryGetEnv()
  if (!r.ok) return null
  if (_client) return _client
  _client = createClient<Database>(r.env.supabaseUrl, r.env.supabaseAnonKey)
  return _client
}

export function getSupabase() {
  const c = tryGetSupabase()
  if (!c) throw new Error('Supabase client not available — check VITE_SUPABASE_* env vars')
  return c
}

