export type RuntimeEnv = {
  supabaseUrl: string
  supabaseAnonKey: string
  workerUrl: string
}

function read(key: string): string | undefined {
  const v = import.meta.env[key]
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  return t === '' ? undefined : t
}

export function tryGetEnv(): { ok: true; env: RuntimeEnv } | { ok: false; missing: string[] } {
  const supabaseUrl = read('VITE_SUPABASE_URL')
  const supabaseAnonKey = read('VITE_SUPABASE_ANON_KEY')
  const workerUrl = read('VITE_WORKER_URL')
  const missing = [
    !supabaseUrl && 'VITE_SUPABASE_URL',
    !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
    !workerUrl && 'VITE_WORKER_URL',
  ].filter(Boolean) as string[]
  if (missing.length) return { ok: false, missing }
  return {
    ok: true,
    env: { supabaseUrl, supabaseAnonKey, workerUrl } as RuntimeEnv,
  }
}

export function getEnv(): RuntimeEnv {
  const r = tryGetEnv()
  if (!r.ok) throw new Error(`Missing env: ${r.missing.join(', ')}`)
  return r.env
}

