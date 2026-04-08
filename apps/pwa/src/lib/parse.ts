import { tryGetEnv } from './env'
import type { LedgerAction } from '../db/inventory'

export interface ParsedUtterance {
  action: LedgerAction
  quantity: number
  sku: string
  confidence?: number
  needsReview?: boolean
  note?: string
}

export async function parseTranscript(transcript: string): Promise<ParsedUtterance> {
  const r = tryGetEnv()
  if (!r.ok) throw new Error(`Missing env: ${r.missing.join(', ')}`)
  const { workerUrl } = r.env
  const res = await fetch(`${workerUrl.replace(/\/$/, '')}/parse`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ transcript }),
  })
  if (!res.ok) throw new Error(`Parse failed: ${res.status}`)
  return (await res.json()) as ParsedUtterance
}

export function isLikelyInventory(transcript: string): boolean {
  const t = transcript.trim()
  if (t.length < 10) return false
  const words = t.split(/\s+/)
  if (words.length < 2) return false
  const actionWords = ['becha', 'aaya', 'wapas', 'sold', 'received', 'return', 'waste']
  const lower = t.toLowerCase()
  return actionWords.some((w) => lower.includes(w))
}

