// The offline copy of Hollow Mile: registers the service worker (production builds only) and
// reports when the whole town has really been saved, never before.

import { useEffect, useRef, useState } from 'react'

const READY = '/__offline-ready__'

export const offlineAvailable = (): boolean => import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator

async function saved(): Promise<boolean> {
  try {
    return 'caches' in window && Boolean(await caches.match(READY))
  } catch {
    return false
  }
}

/** True once every file the town needs is in the cache; `onSaved` runs if that happens during this visit. */
export function useOfflineReady(onSaved: () => void) {
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle')
  const saidRef = useRef(onSaved)
  useEffect(() => {
    saidRef.current = onSaved
  })
  useEffect(() => {
    let live = true
    void saved().then((present) => live && present && setReady(true))
    const onMessage = (event: MessageEvent): void => {
      if ((event.data as { type?: string } | null)?.type !== 'offline-ready') return
      void saved().then((present) => {
        if (!live || !present) return
        setReady(true)
        setStatus('idle')
        saidRef.current()
      })
    }
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => {
      live = false
      navigator.serviceWorker?.removeEventListener('message', onMessage)
    }
  }, [])

  const save = async (): Promise<void> => {
    if (!offlineAvailable() || ready || status === 'saving') return
    setStatus('saving')
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      const worker = registration.installing ?? registration.waiting ?? registration.active
      if (!worker) throw new Error('Offline worker unavailable')
      const changed = (): void => {
        if (worker.state === 'installed' || worker.state === 'activated') {
          void saved().then((present) => {
            if (present) {
              setReady(true)
              setStatus('idle')
            }
          })
        } else if (worker.state === 'redundant') {
          worker.removeEventListener('statechange', changed)
          setStatus((current) => current === 'saving' ? 'failed' : current)
        }
      }
      worker.addEventListener('statechange', changed)
      changed()
    } catch {
      setStatus('failed')
    }
  }
  return { ready, status, save: offlineAvailable() ? save : undefined }
}
