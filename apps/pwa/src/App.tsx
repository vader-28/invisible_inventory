import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { ConsentBanner } from './components/ConsentBanner'
import { EnvMissing } from './components/EnvMissing'
import { PhoneAuth } from './components/PhoneAuth'
import { VoiceCapture } from './components/VoiceCapture'
import { db, type LedgerEvent } from './db/inventory'
import { useAuthSession } from './hooks/useAuthSession'
import { liveQuery } from 'dexie'
import { tryGetEnv } from './lib/env'
import { downloadLedgerCsv, deleteVendorAccount } from './lib/privacy'
import { registerLedgerBackgroundSync } from './lib/registerLedgerSync'
import { getSupabase } from './lib/supabase'
import { syncPendingLedgerEvents } from './lib/syncLedger'

const Dashboard = lazy(async () => {
  const m = await import('./components/Dashboard')
  return { default: m.Dashboard }
})

type Tab = 'ledger' | 'dashboard'

export default function App() {
  const env = tryGetEnv()
  const { session, ready } = useAuthSession(env.ok)
  const [recent, setRecent] = useState<LedgerEvent[]>([])
  const [syncNote, setSyncNote] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('ledger')
  const [privacyBusy, setPrivacyBusy] = useState<string | null>(null)

  const runSync = useCallback(async () => {
    const r = await syncPendingLedgerEvents()
    if (r.error) setSyncNote(`Sync: ${r.error}`)
    else if (r.uploaded > 0) setSyncNote(`Synced ${r.uploaded} entr${r.uploaded === 1 ? 'y' : 'ies'}`)
    else setSyncNote(null)
  }, [])

  useEffect(() => {
    if (!env.ok || !session) return
    void runSync()
  }, [env.ok, session, runSync])

  useEffect(() => {
    if (!env.ok || !session) return
    const onOnline = () => void runSync()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [env.ok, session, runSync])

  useEffect(() => {
    if (!env.ok || !session) return
    void registerLedgerBackgroundSync()
  }, [env.ok, session])

  useEffect(() => {
    if (!env.ok) return
    const onSwMessage = (e: MessageEvent) => {
      if (e.data?.type === 'SYNC_LEDGER') void runSync()
    }
    navigator.serviceWorker?.addEventListener('message', onSwMessage)
    return () => navigator.serviceWorker?.removeEventListener('message', onSwMessage)
  }, [env.ok, runSync])

  useEffect(() => {
    const obs = liveQuery(() => db.ledger.orderBy('timestamp').reverse().limit(10).toArray())
    const sub = obs.subscribe({
      next: setRecent,
      error: () => {
        // ignore
      },
    })
    return () => sub.unsubscribe()
  }, [])

  const onExport = async () => {
    setPrivacyBusy('export')
    try {
      await downloadLedgerCsv()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Export failed')
    } finally {
      setPrivacyBusy(null)
    }
  }

  const onDeleteAccount = async () => {
    if (
      !window.confirm(
        'Delete your cloud account and all ledger rows? This cannot be undone. Local entries will be cleared.',
      )
    ) {
      return
    }
    setPrivacyBusy('delete')
    try {
      await deleteVendorAccount()
      await getSupabase().auth.signOut()
      await db.ledger.clear()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setPrivacyBusy(null)
    }
  }

  if (!env.ok) {
    return <EnvMissing missing={env.missing} />
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading…
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-dvh bg-slate-50 px-4 py-8">
        <div className="mx-auto max-w-md space-y-3">
          <div className="text-center">
            <div className="text-base font-semibold">Invisible Inventory</div>
            <div className="text-xs text-slate-600">Sign in to sync your ledger</div>
          </div>
          <PhoneAuth />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 pb-24">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-md px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-semibold">Invisible Inventory</div>
              <div className="text-xs text-slate-600">Audio-first ledger (offline-first)</div>
              {syncNote ? <div className="mt-1 text-[11px] text-slate-500">{syncNote}</div> : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
              <div className="flex flex-wrap justify-end gap-x-2 gap-y-1">
                <button type="button" className="text-blue-800 underline" onClick={() => void runSync()}>
                  Sync
                </button>
                <button
                  type="button"
                  className="text-slate-600 underline"
                  disabled={privacyBusy !== null}
                  onClick={() => void onExport()}
                >
                  {privacyBusy === 'export' ? 'Export…' : 'CSV export'}
                </button>
                <button
                  type="button"
                  className="text-rose-700 underline"
                  disabled={privacyBusy !== null}
                  onClick={() => void onDeleteAccount()}
                >
                  Delete account
                </button>
                <button
                  type="button"
                  className="text-slate-600 underline"
                  onClick={() => void getSupabase().auth.signOut()}
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
          <div className="mt-3 flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              className={`flex-1 rounded-lg py-2 ${tab === 'ledger' ? 'bg-white shadow-sm' : 'text-slate-600'}`}
              onClick={() => setTab('ledger')}
            >
              Ledger
            </button>
            <button
              type="button"
              className={`flex-1 rounded-lg py-2 ${tab === 'dashboard' ? 'bg-white shadow-sm' : 'text-slate-600'}`}
              onClick={() => setTab('dashboard')}
            >
              Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-4 px-4 py-4">
        {tab === 'ledger' ? (
          <>
            <VoiceCapture
              onAfterLocalSave={() => {
                void runSync()
                void registerLedgerBackgroundSync()
              }}
            />

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent entries</h2>
                <button
                  type="button"
                  className="text-xs text-slate-600 underline"
                  onClick={() => db.ledger.clear()}
                >
                  Clear local
                </button>
              </div>

              {recent.length === 0 ? (
                <p className="text-sm text-slate-600">
                  No entries yet. Try: <span className="font-medium">“teen surf excel becha”</span>
                </p>
              ) : (
                <ul className="space-y-2">
                  {recent.map((e) => (
                    <li key={String(e.id)} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold">
                            {e.action} · {e.quantity} · {e.sku}
                            {e.needsReview ? (
                              <span className="ml-2 align-middle text-[10px] font-normal text-amber-800">
                                (confirm SKU)
                              </span>
                            ) : null}
                          </div>
                          <div className="truncate text-xs text-slate-600">{e.transcript}</div>
                        </div>
                        <div className="shrink-0 text-xs text-slate-500">
                          {e.synced ? 'synced' : 'local'}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                Loading dashboard…
              </div>
            }
          >
            <Dashboard />
          </Suspense>
        )}
      </main>

      <ConsentBanner />
    </div>
  )
}
