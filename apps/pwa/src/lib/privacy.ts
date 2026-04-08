import { tryGetEnv } from './env'
import { tryGetSupabase } from './supabase'

export async function downloadLedgerCsv(): Promise<void> {
  const supabase = tryGetSupabase()
  if (!supabase) throw new Error('App not configured — set VITE_SUPABASE_* in .env.local')
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Not signed in')

  const env = tryGetEnv()
  if (!env.ok) throw new Error(`Missing env: ${env.missing.join(', ')}`)
  const { workerUrl } = env.env
  const res = await fetch(`${workerUrl.replace(/\/$/, '')}/export/ledger`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  })
  if (!res.ok) throw new Error(`Export failed: ${res.status}`)

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'invisible-inventory-ledger.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export async function deleteVendorAccount(): Promise<void> {
  const supabase = tryGetSupabase()
  if (!supabase) throw new Error('App not configured — set VITE_SUPABASE_* in .env.local')
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Not signed in')

  const env = tryGetEnv()
  if (!env.ok) throw new Error(`Missing env: ${env.missing.join(', ')}`)
  const { workerUrl } = env.env
  const res = await fetch(`${workerUrl.replace(/\/$/, '')}/vendor/me`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.access_token}` },
  })
  if (!res.ok && res.status !== 204) throw new Error(`Delete failed: ${res.status}`)
}
