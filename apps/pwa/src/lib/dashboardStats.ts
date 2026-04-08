import type { Database } from './database.types'

export type LedgerRow = Database['public']['Tables']['ledger_events']['Row']

const ACTION_SIGN: Record<string, number> = {
  SOLD: -1,
  WASTED: -1,
  RECEIVED: 1,
  RETURNED: 1,
}

export function computeStockBySku(rows: LedgerRow[]): Record<string, number> {
  const stock: Record<string, number> = {}
  for (const r of rows) {
    const sign = ACTION_SIGN[r.action] ?? 0
    const q = Number(r.quantity)
    if (!Number.isFinite(q)) continue
    stock[r.sku] = (stock[r.sku] ?? 0) + sign * q
  }
  return stock
}

export function salesByDayLast7(rows: LedgerRow[]): { date: string; sold: number }[] {
  const cutoff = Date.now() - 7 * 86400000
  const byDay: Record<string, number> = {}
  for (const r of rows) {
    if (r.action !== 'SOLD') continue
    const t = new Date(r.occurred_at).getTime()
    if (t < cutoff) continue
    const day = r.occurred_at.slice(0, 10)
    const q = Number(r.quantity)
    if (!Number.isFinite(q)) continue
    byDay[day] = (byDay[day] ?? 0) + q
  }
  return Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, sold]) => ({ date, sold }))
}

export function avgDailySoldBySku(rows: LedgerRow[], days: number): Record<string, number> {
  const cutoff = Date.now() - days * 86400000
  const totals: Record<string, number> = {}
  for (const r of rows) {
    if (r.action !== 'SOLD') continue
    if (new Date(r.occurred_at).getTime() < cutoff) continue
    const q = Number(r.quantity)
    if (!Number.isFinite(q)) continue
    totals[r.sku] = (totals[r.sku] ?? 0) + q
  }
  const out: Record<string, number> = {}
  for (const [sku, total] of Object.entries(totals)) {
    out[sku] = total / days
  }
  return out
}

export function lowStockSkus(stock: Record<string, number>, threshold = 5): { sku: string; units: number }[] {
  return Object.entries(stock)
    .filter(([, v]) => v >= 0 && v < threshold)
    .map(([sku, units]) => ({ sku, units }))
    .sort((a, b) => a.units - b.units)
}

export function reorderSuggestions(
  stock: Record<string, number>,
  velocity: Record<string, number>,
  coverDays = 3,
): { sku: string; suggest: number; velocity: number; onHand: number }[] {
  const out: { sku: string; suggest: number; velocity: number; onHand: number }[] = []
  for (const [sku, v] of Object.entries(velocity)) {
    if (v <= 0) continue
    const onHand = stock[sku] ?? 0
    const target = Math.ceil(v * coverDays)
    const shortfall = target - onHand
    if (shortfall > 0) {
      out.push({ sku, suggest: shortfall, velocity: v, onHand })
    }
  }
  return out.sort((a, b) => b.suggest - a.suggest)
}
