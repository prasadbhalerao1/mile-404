#!/usr/bin/env node
// The judges' bench test, automated: real pages answer 200, every invented road answers 404.
// Usage: node scripts/verify-404.mjs [baseUrl]   (default http://localhost:5173)

const base = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '')

const real = ['/', '/diner', '/motel', '/map', '/visitors']
const invented = [
  `/this-does-not-exist-${Date.now()}`,
  '/deep/path/that/does/not/exist',
  '/404',
  '/404.html',
  '/404/',
  '/200',
  '/home/home',
  '/diner/menu-1961',
  '/%3Cimg%20src=x%20onerror=alert(1)%3E',
  `/${'a'.repeat(600)}`,
]

let failed = 0

async function check(path, expected) {
  for (const method of ['GET', 'HEAD']) {
    const response = await fetch(base + path, {
      method,
      // Real pages may take a trailing-slash redirect; a missing page must answer 404 directly.
      redirect: expected === 200 ? 'follow' : 'manual',
      headers: { Accept: 'text/html' },
    })
    const ok = response.status === expected
    if (!ok) failed++
    const shown = path.length > 60 ? `${path.slice(0, 57)}...` : path
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${method.padEnd(4)} ${String(response.status).padEnd(3)} (want ${expected})  ${shown}`)
    if (method === 'GET' && expected === 404 && ok) {
      const body = await response.text()
      if (!body.includes('Page not found (404)')) {
        failed++
        console.log('FAIL  404 body is not the Hollow Mile page')
      }
    }
  }
}

for (const path of real) await check(path, 200)
for (const path of invented) await check(path, 404)

console.log(failed ? `\n${failed} check(s) failed against ${base}` : `\nAll checks passed against ${base}`)
process.exit(failed ? 1 : 0)
