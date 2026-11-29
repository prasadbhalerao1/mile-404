#!/usr/bin/env node
// Guards against "Trojan Source" (CVE-2021-42574) and stray control bytes:
// invisible characters in source can make code read differently from how it runs.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const roots = ['src', 'scripts', 'tools', 'index.html', '404.html', 'vite.config.ts']
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/
// Other invisible control characters (tab, newline and carriage return are fine).
// oxlint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
const TEXT_SOURCE = /\.(m?[jt]sx?|html|css|json|py|md)$/
const SKIP_DIR = /(^|[\\/])(node_modules|__pycache__|dist)([\\/]|$)/

async function* files(path) {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => null)
  if (!entries) {
    yield path
    return
  }
  for (const entry of entries) yield* files(join(path, entry.name))
}

let found = 0
for (const root of roots) {
  for await (const file of files(root)) {
    if (SKIP_DIR.test(file) || !TEXT_SOURCE.test(file)) continue
    const lines = (await readFile(file, 'utf8')).split('\n')
    lines.forEach((line, index) => {
      if (BIDI.test(line) || CONTROL.test(line)) {
        found++
        console.log(`${file}:${index + 1}: invisible control character`)
      }
    })
  }
}

if (found) process.exit(1)
console.log('Source hygiene: no invisible control characters.')
