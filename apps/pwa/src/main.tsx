import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { registerLedgerBackgroundSync } from './lib/registerLedgerSync'

try {
  registerSW({
    immediate: true,
    onRegistered(registration) {
      if (registration) void registerLedgerBackgroundSync(registration)
    },
  })
} catch (e) {
  console.warn('PWA registerSW failed (dev is OK):', e)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
