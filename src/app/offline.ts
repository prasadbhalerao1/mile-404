// The offline copy of Hollow Mile: registers the service worker (production builds only) and
// reports when the whole town has really been saved, never before.

import { useEffect, useRef, useState } from 'react'

const READY = '/__offline-ready__'

export function registerOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // The offline copy is ~30 MB: never on a metered or slow connection, where it would fight the town for bandwidth.
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (connection?.saveData || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '')) return
  // After the page has loaded, so the town's own downloads come first.
  const register = (): void => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // No offline copy this time; the town still works online.
    })
  }
  // The town mounts after its fonts, often after `load` has already fired.
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}

async function saved(): Promise<boolean> {
  try {
    return 'caches' in window && Boolean(await caches.match(READY))
  } catch {
    return false
  }
}

/** True once every file the town needs is in the cache; `onSaved` runs if that happens during this visit. */
export function useOfflineReady(onSaved: () => void): { ready: boolean } {
  const [state, setState] = useState({ ready: false })
  const saidRef = useRef(onSaved)
  useEffect(() => {
    saidRef.current = onSaved
  })
  useEffect(() => {
    let live = true
    void saved().then((ready) => live && ready && setState({ ready: true }))
    const onMessage = (event: MessageEvent): void => {
      if ((event.data as { type?: string } | null)?.type !== 'offline-ready') return
      void saved().then((ready) => {
        if (!live || !ready) return
        setState({ ready: true })
        saidRef.current()
      })
    }
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => {
      live = false
      navigator.serviceWorker?.removeEventListener('message', onMessage)
    }
  }, [])
  return state
}
