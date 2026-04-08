import { useEffect, useState } from 'react'

const KEY = 'invinv_data_use_ack_v1'

export function ConsentBanner() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      setOpen(!localStorage.getItem(KEY))
    } catch {
      setOpen(true)
    }
  }, [])

  if (!open) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
      <div className="mx-auto max-w-md space-y-2">
        <p className="text-xs text-slate-800">
          <span className="font-semibold">Data use (DPDP):</span> voice is processed on-device; we store transcripts
          and ledger rows to run your shop and optional analytics. You can export or delete your data from the menu
          above.
        </p>
        <button
          type="button"
          className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
          onClick={() => {
            try {
              localStorage.setItem(KEY, '1')
            } catch {
              /* ignore */
            }
            setOpen(false)
          }}
        >
          Acknowledge
        </button>
      </div>
    </div>
  )
}
