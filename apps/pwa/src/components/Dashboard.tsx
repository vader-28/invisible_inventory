import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { tryGetSupabase } from '../lib/supabase'
import type { Database } from '../lib/database.types'
import {
  avgDailySoldBySku,
  computeStockBySku,
  lowStockSkus,
  reorderSuggestions,
  salesByDayLast7,
} from '../lib/dashboardStats'

type LedgerRow = Database['public']['Tables']['ledger_events']['Row']

export function Dashboard() {
  const [rows, setRows] = useState<LedgerRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const supabase = tryGetSupabase()
      if (!supabase) {
        if (!cancelled) {
          setError('App not configured')
          setLoading(false)
        }
        return
      }
      const since = new Date(Date.now() - 90 * 86400000).toISOString()
      const { data, error: e } = await supabase
        .from('ledger_events')
        .select('id,vendor_id,occurred_at,action,sku,quantity,transcript,synced_at')
        .gte('occurred_at', since)
        .order('occurred_at', { ascending: false })
      if (cancelled) return
      if (e) setError(e.message)
      else setRows(data ?? [])
      setLoading(false)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const stock = useMemo(() => computeStockBySku(rows), [rows])
  const chartData = useMemo(() => salesByDayLast7(rows), [rows])
  const low = useMemo(() => lowStockSkus(stock, 5), [stock])
  const velocity = useMemo(() => avgDailySoldBySku(rows, 7), [rows])
  const reorder = useMemo(() => reorderSuggestions(stock, velocity, 3), [stock, velocity])

  const todaySold = useMemo(() => {
    const day = new Date().toISOString().slice(0, 10)
    return rows
      .filter((r) => r.action === 'SOLD' && r.occurred_at.startsWith(day))
      .reduce((acc, r) => acc + Number(r.quantity), 0)
  }, [rows])

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
        Loading dashboard…
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
        Could not load cloud ledger: {error}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Today (sold units)</div>
          <div className="text-xl font-semibold text-slate-900">{todaySold}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Low SKUs (&lt;5)</div>
          <div className="text-xl font-semibold text-slate-900">{low.length}</div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">7-day sales by day</h2>
        <div className="mt-3 h-48 w-full">
          {chartData.length === 0 ? (
            <p className="text-xs text-slate-600">No sales in the last 7 days.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 10 }} stroke="#64748b" width={28} />
                <Tooltip />
                <Bar dataKey="sold" fill="#1B3A6B" radius={[6, 6, 0, 0]} name="Sold" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Low stock</h2>
        {low.length === 0 ? (
          <p className="mt-2 text-xs text-slate-600">No SKUs below 5 units (per 90-day ledger).</p>
        ) : (
          <ul className="mt-2 space-y-1 text-xs">
            {low.slice(0, 8).map((x) => (
              <li key={x.sku} className="flex justify-between gap-2">
                <span className="truncate font-mono">{x.sku}</span>
                <span className="shrink-0 text-slate-600">{x.units} left</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Reorder hints (3-day cover)</h2>
        {reorder.length === 0 ? (
          <p className="mt-2 text-xs text-slate-600">No suggestions from recent velocity.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-xs">
            {reorder.slice(0, 8).map((x) => (
              <li key={x.sku} className="flex justify-between gap-2">
                <span className="truncate font-mono">{x.sku}</span>
                <span className="shrink-0 text-slate-600">
                  +{x.suggest} (~{x.velocity.toFixed(1)}/d)
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
