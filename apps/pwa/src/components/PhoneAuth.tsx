import { useState } from 'react'
import { tryGetSupabase } from '../lib/supabase'

function normalizeIndiaPhone(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`
  if (input.trim().startsWith('+')) return input.trim()
  return `+${digits}`
}

export function PhoneAuth() {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const sendOtp = async () => {
    const supabase = tryGetSupabase()
    if (!supabase) {
      setMessage('App is not configured — check .env.local')
      return
    }
    if (!consent) {
      setMessage('Please accept data use to continue.')
      return
    }
    setBusy(true)
    setMessage(null)
    const e164 = normalizeIndiaPhone(phone)
    const { error } = await supabase.auth.signInWithOtp({ phone: e164 })
    setBusy(false)
    if (error) {
      setMessage(error.message)
      return
    }
    setStep('otp')
    setMessage('OTP sent. Check SMS (use test OTP in Supabase dev if configured).')
  }

  const verifyOtp = async () => {
    const supabase = tryGetSupabase()
    if (!supabase) {
      setMessage('App is not configured — check .env.local')
      return
    }
    setBusy(true)
    setMessage(null)
    const e164 = normalizeIndiaPhone(phone)
    const { error } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: 'sms',
    })
    setBusy(false)
    if (error) setMessage(error.message)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold">Sign in</h2>
      <p className="mt-1 text-xs text-slate-600">
        Phone OTP via Supabase. Audio is not stored—only transcripts sync per your consent.
      </p>

      <label className="mt-3 flex items-start gap-2 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          I consent to processing my phone number and voice transcripts for inventory and sync (DPDP —
          purpose limitation).
        </span>
      </label>

      {step === 'phone' ? (
        <div className="mt-3 space-y-2">
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="9876543210 or +919876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={sendOtp}
            className="w-full rounded-xl bg-blue-800 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Send OTP
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <input
            inputMode="numeric"
            placeholder="6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tracking-widest"
          />
          <button
            type="button"
            disabled={busy}
            onClick={verifyOtp}
            className="w-full rounded-xl bg-blue-800 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Verify & sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('phone')
              setOtp('')
              setMessage(null)
            }}
            className="w-full text-xs text-slate-600 underline"
          >
            Use a different number
          </button>
        </div>
      )}

      {message ? <p className="mt-2 text-xs text-slate-700">{message}</p> : null}
    </section>
  )
}
