// The page's side of the shared register. The server decides everything; this only reports back
// what really happened, and never calls a note sent unless the server stored it.

import { REJECTION_TEXT, type RegisterEntry, type RegisterPage } from './validate.ts'

const API = '/api/register'
/** Set by the service worker when it answers from its copy because the network is down. */
export const OFFLINE_HEADER = 'X-Hollow-Mile-Offline'

export type PageResult =
  | { readonly kind: 'ok'; readonly page: RegisterPage; readonly offline: boolean }
  | { readonly kind: 'offline' }
  | { readonly kind: 'error' }

export async function fetchPage(before?: string, signal?: AbortSignal): Promise<PageResult> {
  try {
    const response = await fetch(before ? `${API}?before=${encodeURIComponent(before)}` : API, { signal, headers: { Accept: 'application/json' } })
    if (!response.ok) return navigator.onLine ? { kind: 'error' } : { kind: 'offline' }
    const page = (await response.json()) as RegisterPage
    if (!Array.isArray(page.entries)) return { kind: 'error' }
    return { kind: 'ok', page, offline: response.headers.get(OFFLINE_HEADER) === '1' }
  } catch (error) {
    if (signal?.aborted) throw error
    return navigator.onLine ? { kind: 'error' } : { kind: 'offline' }
  }
}

export type PostResult =
  | { readonly kind: 'sent'; readonly entry: RegisterEntry }
  /** The server read it and said no; trying again with the same words will not help. */
  | { readonly kind: 'rejected'; readonly message: string }
  /** Worth trying again with the same request id. */
  | { readonly kind: 'failed'; readonly message: string }
  | { readonly kind: 'offline' }

export async function postEntry(name: string, message: string, requestId: string): Promise<PostResult> {
  if (!navigator.onLine) return { kind: 'offline' }
  try {
    const response = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, message, requestId, website: '' }),
    })
    const body = (await response.json().catch(() => null)) as { entry?: RegisterEntry; message?: string } | null
    if (response.ok && body?.entry) return { kind: 'sent', entry: body.entry }
    const text = typeof body?.message === 'string' ? body.message : REJECTION_TEXT.unavailable
    // 422 and 409 are about the words; 429 and 5xx are about the moment.
    return response.status === 422 || response.status === 409 || response.status === 400 ? { kind: 'rejected', message: text } : { kind: 'failed', message: text }
  } catch {
    return navigator.onLine ? { kind: 'failed', message: REJECTION_TEXT.unavailable } : { kind: 'offline' }
  }
}

export async function reportEntry(id: string): Promise<boolean> {
  try {
    const response = await fetch(`${API}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    return response.ok
  } catch {
    return false
  }
}

const OWN_KEY = 'hollow-mile-register'

/** The ids of entries this browser wrote, so the register can mark them as yours. */
export function ownEntries(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OWN_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function rememberEntry(id: string): void {
  try {
    localStorage.setItem(OWN_KEY, JSON.stringify([...ownEntries(), id].slice(-20)))
  } catch {
    // The entry is still in the register; it just will not be marked as yours.
  }
}

export function newRequestId(): string {
  return crypto.randomUUID()
}
