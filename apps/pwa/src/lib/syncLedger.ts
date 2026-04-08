import { db } from '../db/inventory'
import { tryGetSupabase } from './supabase'

export async function syncPendingLedgerEvents(): Promise<{ uploaded: number; error?: string }> {
  const supabase = tryGetSupabase()
  if (!supabase) return { uploaded: 0 }
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user?.id) return { uploaded: 0 }

  const phone = session.user.phone
  if (phone) {
    await supabase.from('vendors').upsert(
      { id: session.user.id, phone },
      { onConflict: 'id' },
    )
  }

  const pending = await db.ledger.filter((r) => r.synced === false).sortBy('timestamp')
  if (pending.length === 0) return { uploaded: 0 }

  let uploaded = 0
  for (const row of pending) {
    if (row.id == null) continue
    const { error } = await supabase.from('ledger_events').insert({
      vendor_id: session.user.id,
      occurred_at: new Date(row.timestamp).toISOString(),
      action: row.action,
      sku: row.sku,
      quantity: row.quantity,
      transcript: row.transcript,
    })
    if (error) {
      return { uploaded, error: error.message }
    }
    await db.ledger.update(row.id, { synced: true })
    uploaded++
  }

  return { uploaded }
}
