import { createClient } from '@supabase/supabase-js'
import type { Env } from './env'

export function createAdmin(env: Env) {
  const url = env.SUPABASE_URL ?? ''
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function getUserFromAuthHeader(env: Env, authorization: string | undefined) {
  if (!authorization?.startsWith('Bearer ')) return null
  const jwt = authorization.slice('Bearer '.length).trim()
  if (!jwt) return null
  const admin = createAdmin(env)
  const { data, error } = await admin.auth.getUser(jwt)
  if (error || !data.user) return null
  return data.user
}
