/// <reference lib="webworker" />

import { precacheAndRoute } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope

precacheAndRoute(self.__WB_MANIFEST)

const HEARTBEAT_MS = 25_000

setInterval(() => {
  void self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    for (const client of clients) client.postMessage({ type: 'HEARTBEAT' })
  })
}, HEARTBEAT_MS)

self.addEventListener('sync', (event) => {
  const ev = event as ExtendableEvent & { tag?: string }
  if (ev.tag === 'ledger-sync') {
    ev.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        for (const client of clients) client.postMessage({ type: 'SYNC_LEDGER' })
      }),
    )
  }
})
