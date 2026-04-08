import { useCallback, useEffect, useMemo, useState } from 'react'
import { db, type LedgerAction, type LedgerEvent } from '../db/inventory'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { isLikelyInventory, parseTranscript } from '../lib/parse'

type LastResult =
  | { kind: 'idle' }
  | { kind: 'parsing' }
  | { kind: 'saved'; event: LedgerEvent; confidence?: number }
  | { kind: 'skipped'; reason: string }
  | { kind: 'error'; message: string }

const ACTION_LABEL: Record<LedgerAction, string> = {
  SOLD: 'Sold',
  RECEIVED: 'Received',
  RETURNED: 'Returned',
  WASTED: 'Wasted',
}

export function VoiceCapture(props: { onAfterLocalSave?: () => void }) {
  const [last, setLast] = useState<LastResult>({ kind: 'idle' })

  const processUtterance = useCallback(async (finalTranscript: string) => {
    const transcript = finalTranscript.trim()
    if (!isLikelyInventory(transcript)) {
      setLast({ kind: 'skipped', reason: 'Noise filtered (client-side)' })
      return
    }

    setLast({ kind: 'parsing' })
    try {
      const parsed = await parseTranscript(transcript)
      const evt: LedgerEvent = {
        timestamp: Date.now(),
        action: parsed.action,
        sku: parsed.sku,
        quantity: parsed.quantity,
        transcript,
        synced: false,
        needsReview: Boolean(parsed.needsReview),
      }
      const id = await db.ledger.add(evt)
      setLast({ kind: 'saved', event: { ...evt, id }, confidence: parsed.confidence })
      props.onAfterLocalSave?.()
    } catch (e) {
      setLast({
        kind: 'error',
        message: e instanceof Error ? e.message : 'Unknown error',
      })
    }
  }, [props.onAfterLocalSave])

  const [speech, controls] = useSpeechRecognition(processUtterance, {
    debounceMs: 1200,
    initialLang: 'hi-IN',
  })

  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    if (speech.isListening && 'wakeLock' in navigator) {
      void navigator.wakeLock.request('screen').then((l) => {
        lock = l
      })
    }
    return () => {
      void lock?.release()
    }
  }, [speech.isListening])

  const status = useMemo(() => {
    if (!speech.isSupported) return { tone: 'bg-amber-50 border-amber-200', text: 'Speech not supported' }
    if (speech.error) return { tone: 'bg-rose-50 border-rose-200', text: `Speech error: ${speech.error}` }
    if (speech.isListening) return { tone: 'bg-emerald-50 border-emerald-200', text: 'Listening…' }
    return { tone: 'bg-slate-50 border-slate-200', text: 'Tap mic to start' }
  }, [speech.error, speech.isListening, speech.isSupported])

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base font-semibold">Voice entry</h1>
          <p className="text-xs text-slate-600">Hindi/English (Chrome Android recommended)</p>
        </div>
        <select
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
          defaultValue="hi-IN"
          onChange={(e) => controls.setLanguage(e.target.value)}
        >
          <option value="hi-IN">hi-IN</option>
          <option value="en-IN">en-IN</option>
          <option value="en-US">en-US</option>
        </select>
      </div>

      <div className="mt-4 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={controls.toggle}
          className={[
            'grid h-28 w-28 place-items-center rounded-full text-3xl font-semibold shadow-lg',
            speech.isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-blue-800 text-white',
          ].join(' ')}
          aria-pressed={speech.isListening}
        >
          {speech.isListening ? '■' : '🎤'}
        </button>

        <div className={`w-full rounded-xl border p-3 text-xs ${status.tone}`}>
          <div className="font-semibold">{status.text}</div>
          <div className="mt-2 min-h-10 rounded-lg bg-white/70 p-2 font-mono text-[11px] text-slate-800">
            {speech.transcript || '…'}
          </div>
        </div>

        <div className="w-full">
          {last.kind === 'idle' ? null : last.kind === 'parsing' ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              Parsing with Worker…
            </div>
          ) : last.kind === 'skipped' ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              {last.reason}
            </div>
          ) : last.kind === 'error' ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {last.message}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div className="font-semibold text-emerald-900">Saved locally</div>
              <div className="mt-1 text-emerald-900">
                {ACTION_LABEL[last.event.action]} · {last.event.quantity} · {last.event.sku}
              </div>
              <div className="mt-1 text-emerald-800">
                Confidence: {typeof last.confidence === 'number' ? last.confidence.toFixed(2) : '—'}
                {last.event.needsReview ? (
                  <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">Confirm SKU</span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

