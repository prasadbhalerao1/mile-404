// The register's server side, run by the Pages Functions in functions/api/register. Every rule is
// enforced here; the page's own checks are only a courtesy.

import { PAGE_SIZE, REJECTION_TEXT, isRequestId, validate, type RegisterEntry, type RegisterPage } from './validate.ts'

// The few D1 shapes used here, so the app needs no Workers type package.
interface D1Result<T> {
  results: T[]
}
interface D1Statement {
  bind(...values: unknown[]): D1Statement
  first<T>(): Promise<T | null>
  all<T>(): Promise<D1Result<T>>
  run(): Promise<unknown>
}
export interface D1Database {
  prepare(sql: string): D1Statement
}

export interface RegisterEnv {
  DB?: D1Database
  /** Salt for hashing network addresses. Set as a secret in production. */
  REGISTER_SALT?: string
  /** Bearer token for removing entries. Without it, removal is disabled. */
  ADMIN_TOKEN?: string
}

const MINUTE = 60_000
const LIMITS = {
  /** Notes per visitor: a few in ten minutes, a dozen a day. */
  burst: { span: 10 * MINUTE, max: 3 },
  daily: { span: 24 * 60 * MINUTE, max: 12 },
  /** Everyone together, so a botnet cannot fill the register in one night. */
  everyone: { span: 10 * MINUTE, max: 240 },
  /** Few enough that a handful of addresses cannot empty the register. */
  reports: { span: 60 * MINUTE, max: 5 },
} as const
/** Reports from this many different visitors take an entry down until someone looks at it. */
const HIDE_AFTER = 5
const MAX_BODY = 2048

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } })
}

type ErrorCode = keyof typeof REJECTION_TEXT | 'bad-request' | 'method' | 'not-found'

function fail(code: ErrorCode, status: number, extra: Record<string, string> = {}): Response {
  const message = code in REJECTION_TEXT ? REJECTION_TEXT[code as keyof typeof REJECTION_TEXT] : 'The front desk did not understand.'
  return json({ error: code, message }, status, extra)
}

async function clientKey(request: Request, env: RegisterEnv): Promise<string> {
  const address = request.headers.get('CF-Connecting-IP') ?? 'local'
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.REGISTER_SALT ?? 'hollow-mile'}|${address}`))
  return [...new Uint8Array(bytes).slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Counts one hit in a fixed window; returns false once the window is over its limit. */
async function allow(db: D1Database, key: string, limit: { span: number; max: number }, now: number): Promise<boolean> {
  // The window's start time, so old windows of every length can be swept with one cutoff.
  const bucket = Math.floor(now / limit.span) * limit.span
  const row = await db
    .prepare('INSERT INTO hits (key, bucket, count) VALUES (?1, ?2, 1) ON CONFLICT (key, bucket) DO UPDATE SET count = count + 1 RETURNING count')
    .bind(`${key}:${limit.span}`, bucket)
    .first<{ count: number }>()
  return (row?.count ?? 0) <= limit.max
}

/** Only same-origin JSON: a cross-site form cannot send this content type without a preflight. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin')
  if (origin && origin !== new URL(request.url).origin) return false
  return (request.headers.get('Content-Type') ?? '').split(';')[0]?.trim() === 'application/json'
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('Content-Length') ?? 0)
  if (declared > MAX_BODY) return null
  const text = await request.text()
  if (text.length > MAX_BODY) return null
  try {
    const value: unknown = JSON.parse(text)
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

interface Row {
  id: string
  name: string
  message: string
  created_at: number
}

const toEntry = (row: Row): RegisterEntry => ({ id: row.id, name: row.name, message: row.message, at: row.created_at })

/** Cursors are "<created_at>.<id>": stable even when two notes land in the same millisecond. */
function parseCursor(value: string | null): [number, string] | null {
  const match = /^(\d{1,15})\.([0-9a-f-]{36})$/.exec(value ?? '')
  return match ? [Number(match[1]), match[2]!] : null
}

export async function list(request: Request, env: RegisterEnv): Promise<Response> {
  const db = env.DB
  if (!db) return fail('unavailable', 503)
  const url = new URL(request.url)
  const cursor = parseCursor(url.searchParams.get('before'))
  const rows = cursor
    ? await db
        .prepare('SELECT id, name, message, created_at FROM entries WHERE hidden = 0 AND (created_at, id) < (?1, ?2) ORDER BY created_at DESC, id DESC LIMIT ?3')
        .bind(cursor[0], cursor[1], PAGE_SIZE + 1)
        .all<Row>()
    : await db.prepare('SELECT id, name, message, created_at FROM entries WHERE hidden = 0 ORDER BY created_at DESC, id DESC LIMIT ?1').bind(PAGE_SIZE + 1).all<Row>()
  const page = rows.results.slice(0, PAGE_SIZE)
  const last = page.at(-1)
  const body: RegisterPage = {
    entries: page.map(toEntry),
    next: rows.results.length > PAGE_SIZE && last ? `${last.created_at}.${last.id}` : null,
    total: cursor ? undefined : ((await db.prepare('SELECT COUNT(*) AS n FROM entries WHERE hidden = 0').first<{ n: number }>())?.n ?? 0),
  }
  return json(body)
}

export async function create(request: Request, env: RegisterEnv): Promise<Response> {
  const db = env.DB
  if (!db) return fail('unavailable', 503)
  if (!sameOrigin(request)) return fail('bad-request', 400)
  const body = await readBody(request)
  if (!body || !isRequestId(body.requestId)) return fail('bad-request', 400)
  // A field people never see. Anything that fills it in is not a person.
  if (typeof body.website === 'string' && body.website !== '') return fail('bad-request', 400)

  const client = await clientKey(request, env)
  const select = db.prepare('SELECT id, name, message, created_at FROM entries WHERE client = ?1 AND request_id = ?2').bind(client, body.requestId)
  // A retry of a note that already arrived gets the same entry back, and costs nothing.
  const earlier = await select.first<Row>()
  if (earlier) return json({ entry: toEntry(earlier) }, 200)

  const verdict = validate(body.name, body.message)
  if (!verdict.ok) return fail(verdict.reason, 422)

  const now = Date.now()
  // Identical words from different visitors are fine; the same visitor repeating them is not.
  // Checked before the rate limit, so a refused repeat does not use up the visitor's allowance.
  const repeat = await db
    .prepare('SELECT 1 AS x FROM entries WHERE client = ?1 AND message = ?2 AND created_at > ?3 LIMIT 1')
    .bind(client, verdict.message, now - LIMITS.daily.span)
    .first()
  if (repeat) return fail('duplicate', 409)
  if (!(await allow(db, client, LIMITS.burst, now)) || !(await allow(db, client, LIMITS.daily, now))) {
    return fail('rate', 429, { 'Retry-After': '600' })
  }
  if (!(await allow(db, 'all', LIMITS.everyone, now))) return fail('full', 503, { 'Retry-After': '600' })

  await db
    .prepare('INSERT INTO entries (id, name, message, created_at, client, request_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (client, request_id) DO NOTHING')
    .bind(crypto.randomUUID(), verdict.name, verdict.message, now, client, body.requestId)
    .run()
  // Two copies of the same request racing each other both read back the one row that won.
  const stored = await select.first<Row>()
  if (!stored) return fail('unavailable', 503)
  // Old counters are swept now and then rather than on every request.
  if (Math.random() < 0.02) await db.prepare('DELETE FROM hits WHERE bucket < ?1').bind(now - 2 * LIMITS.daily.span).run().catch(() => undefined)
  return json({ entry: toEntry(stored) }, 201)
}

export async function report(request: Request, env: RegisterEnv): Promise<Response> {
  const db = env.DB
  if (!db) return fail('unavailable', 503)
  if (!sameOrigin(request)) return fail('bad-request', 400)
  const body = await readBody(request)
  const id = body?.id
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return fail('bad-request', 400)
  const client = await clientKey(request, env)
  const now = Date.now()
  if (!(await allow(db, `report:${client}`, LIMITS.reports, now))) return fail('rate', 429, { 'Retry-After': '600' })
  const exists = await db.prepare('SELECT 1 AS x FROM entries WHERE id = ?1').bind(id).first()
  if (!exists) return fail('not-found', 404)
  await db.prepare('INSERT INTO reports (entry_id, client, created_at) VALUES (?1, ?2, ?3) ON CONFLICT DO NOTHING').bind(id, client, now).run()
  await db
    .prepare('UPDATE entries SET reports = (SELECT COUNT(*) FROM reports WHERE entry_id = ?1), hidden = CASE WHEN (SELECT COUNT(*) FROM reports WHERE entry_id = ?1) >= ?2 THEN 1 ELSE hidden END WHERE id = ?1')
    .bind(id, HIDE_AFTER)
    .run()
  return json({ ok: true })
}

/** Constant-time comparison, so the token cannot be guessed a character at a time. */
function sameToken(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

/**
 * The operator: `DELETE /api/register?id=…` hides an entry, `PATCH /api/register?id=…` restores one
 * that reports took down. Both need `Authorization: Bearer <ADMIN_TOKEN>`.
 */
export async function remove(request: Request, env: RegisterEnv): Promise<Response> {
  const token = env.ADMIN_TOKEN
  const given = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  if (!token || !env.DB || !sameToken(given, token)) return fail('not-found', 404)
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail('bad-request', 400)
  const restore = request.method === 'PATCH'
  await env.DB.prepare(restore ? 'UPDATE entries SET hidden = 0, reports = 0 WHERE id = ?1' : 'UPDATE entries SET hidden = 1 WHERE id = ?1').bind(id).run()
  if (restore) await env.DB.prepare('DELETE FROM reports WHERE entry_id = ?1').bind(id).run()
  return json({ ok: true })
}

/** One entry point for the route, so every failure is caught and answered the same plain way. */
export async function handle(request: Request, env: RegisterEnv, route: 'entries' | 'report'): Promise<Response> {
  try {
    if (route === 'report') return request.method === 'POST' ? await report(request, env) : fail('method', 405, { Allow: 'POST' })
    if (request.method === 'GET' || request.method === 'HEAD') return await list(request, env)
    if (request.method === 'POST') return await create(request, env)
    if (request.method === 'DELETE' || request.method === 'PATCH') return await remove(request, env)
    return fail('method', 405, { Allow: 'GET, HEAD, POST, DELETE, PATCH' })
  } catch {
    return fail('unavailable', 503)
  }
}
