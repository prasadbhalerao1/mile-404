#!/usr/bin/env node
// Guards against "Trojan Source" (CVE-2021-42574): invisible bidi-control
// characters in source can make code read differently from how it runs.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const roots = ['src', 'scripts', 'index.html', '404.html', 'vite.config.ts']
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/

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
    const lines = (await readFile(file, 'utf8')).split('\n')
    lines.forEach((line, index) => {
      if (BIDI.test(line)) {
        found++
        console.log(`${file}:${index + 1}: invisible bidi-control character`)
      }
    })
  }
}

if (found) process.exit(1)
console.log('Source hygiene: no bidi-control characters.')
