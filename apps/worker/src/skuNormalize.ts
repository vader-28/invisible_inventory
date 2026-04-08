import { shortHashHex } from './hash'
import type { Env } from './env'
import { createAdmin } from './supabaseAdmin'

export type ParsedShape = {
  action: 'SOLD' | 'RECEIVED' | 'RETURNED' | 'WASTED'
  quantity: number
  sku: string
  confidence?: number
}

export async function normalizeSkuWithCatalog(
  env: Env,
  transcript: string,
  parsed: ParsedShape,
): Promise<ParsedShape & { needsReview: boolean }> {
  const hash = await shortHashHex(transcript)
  let sku = (parsed.sku || '').trim()
  let needsReview = false

  if (sku.toUpperCase() === 'UNKNOWN' || sku === '') {
    sku = `UNKNOWN-${hash}`
    needsReview = true
    return { ...parsed, sku, needsReview }
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ...parsed, sku, needsReview: false }
  }

  const admin = createAdmin(env)
  const { data, error } = await admin.from('sku_catalog').select('sku').eq('sku', sku).maybeSingle()

  if (error || !data) {
    sku = `UNKNOWN-${hash}`
    needsReview = true
  }

  return { ...parsed, sku, needsReview }
}
