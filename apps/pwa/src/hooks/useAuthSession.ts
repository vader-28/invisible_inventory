import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { tryGetSupabase } from '../lib/supabase'

export function useAuthSession(enabled: boolean) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(() => !enabled)

  useEffect(() => {
    if (!enabled) {
      setReady(true)
      return
    }

    const supabase = tryGetSupabase()
    if (!supabase) {
      setReady(true)
      return
    }

    let cancelled = false

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!cancelled) {
        setSession(s)
        setReady(true)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [enabled])

  return { session, ready }
}
