interface SyncManagerLike {
  register: (tag: string) => Promise<void>
}

export async function registerLedgerBackgroundSync(registration?: ServiceWorkerRegistration) {
  try {
    const reg = registration ?? (await navigator.serviceWorker.ready)
    const regExt = reg as ServiceWorkerRegistration & { sync?: SyncManagerLike }
    const syncManager = regExt.sync
    if (syncManager && typeof syncManager.register === 'function') {
      await syncManager.register('ledger-sync')
    }
  } catch {
    // Optional API (Chrome) — fallback is online + manual Sync
  }
}
