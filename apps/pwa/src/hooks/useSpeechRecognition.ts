import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export interface SpeechState {
  isSupported: boolean
  isListening: boolean
  transcript: string
  error?: string
}

export interface SpeechControls {
  start: () => void
  stop: () => void
  toggle: () => void
  setLanguage: (lang: string) => void
}

export function useSpeechRecognition(
  processUtterance: (finalTranscript: string) => void,
  opts?: { debounceMs?: number; initialLang?: string },
): [SpeechState, SpeechControls] {
  const debounceMs = opts?.debounceMs ?? 1200
  const initialLang = opts?.initialLang ?? 'hi-IN'

  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string>()
  const [lang, setLang] = useState(initialLang)

  const recognition = useMemo(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) return null
    const r = new Ctor()
    r.continuous = true
    r.interimResults = true
    r.lang = initialLang
    return r
  }, [initialLang])

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastFinal = useRef<string>('')

  useEffect(() => {
    if (!recognition) return
    recognition.lang = lang
  }, [recognition, lang])

  useEffect(() => {
    if (!recognition) return

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const combined = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? '')
        .join('')
        .trim()

      setTranscript(combined)
      clearTimeout(debounceTimer.current)

      debounceTimer.current = setTimeout(() => {
        if (!combined) return
        if (combined === lastFinal.current) return
        lastFinal.current = combined
        processUtterance(combined)
      }, debounceMs)
    }

    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      setError(e.error)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    return () => {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      clearTimeout(debounceTimer.current)
    }
  }, [debounceMs, processUtterance, recognition])

  const start = useCallback(() => {
    if (!recognition) return
    setError(undefined)
    try {
      recognition.start()
      setIsListening(true)
    } catch {
      // Calling start twice throws in Chrome; ignore.
    }
  }, [recognition])

  const stop = useCallback(() => {
    if (!recognition) return
    try {
      recognition.stop()
    } finally {
      setIsListening(false)
    }
  }, [recognition])

  const toggle = useCallback(() => {
    if (isListening) stop()
    else start()
  }, [isListening, start, stop])

  return [
    { isSupported: Boolean(recognition), isListening, transcript, error },
    { start, stop, toggle, setLanguage: setLang },
  ]
}

