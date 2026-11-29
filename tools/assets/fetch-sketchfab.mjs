#!/usr/bin/env node
// Download the models in sketchfab.json through the Sketchfab API, optimise them for the web,
// and record each author's credit (CC BY requires attribution) in docs/ASSET_CREDITS.md.
// Needs SKETCHFAB_API_TOKEN in the repo's .env. The token is never printed.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const cache = join(root, '.asset-cache', 'sketchfab')
const manifest = JSON.parse(await readFile(join(root, 'tools/assets/sketchfab.json'), 'utf8'))
const only = process.argv[2]?.split(',')

const env = await readFile(join(root, '.env'), 'utf8')
const token = env.match(/^SKETCHFAB_API_TOKEN=(.+)$/m)?.[1]?.trim()
if (!token) throw new Error('SKETCHFAB_API_TOKEN is missing from .env')

async function api(path) {
  const response = await fetch(`https://api.sketchfab.com/v3${path}`, { headers: { Authorization: `Token ${token}` } })
  if (!response.ok) throw new Error(`Sketchfab API ${response.status} for ${path}`)
  return response.json()
}

const exists = (file) => stat(file).then(() => true, () => false)
const credits = []

for (const entry of manifest.models.filter((m) => !only || only.includes(m.id))) {
  const info = await api(`/models/${entry.uid}`)
  // Prize money makes NonCommercial licences unsafe; only CC0 and CC BY are allowed.
  const licence = info.license?.label ?? ''
  if (/non-?commercial/i.test(licence) || /(^|[^A-Za-z])NC([^A-Za-z]|$)/.test(licence)) {
    console.warn(`skip ${entry.id}: ${licence} is not allowed`)
    continue
  }
  const raw = join(cache, `${entry.id}.glb`)
  if (!(await exists(raw))) {
    const { glb } = await api(`/models/${entry.uid}/download`)
    if (!glb?.url) throw new Error(`${entry.id}: no GLB download offered`)
    const response = await fetch(glb.url)
    if (!response.ok) throw new Error(`${entry.id}: download failed (${response.status})`)
    await mkdir(dirname(raw), { recursive: true })
    await writeFile(raw, Buffer.from(await response.arrayBuffer()))
  }

  const target = join(root, 'public/assets/models', `${entry.id}.glb`)
  await mkdir(dirname(target), { recursive: true })
  execFileSync(
    process.execPath,
    [
      join(root, 'node_modules/@gltf-transform/cli/bin/cli.js'),
      'optimize', raw, target,
      '--compress', 'meshopt',
      '--texture-compress', 'webp',
      '--texture-size', String(entry.textureSize ?? 1024),
    ],
    { stdio: 'pipe' },
  )
  const kb = (file) => stat(file).then((s) => Math.round(s.size / 1024))
  console.log(`${entry.id.padEnd(14)} ${String(await kb(raw)).padStart(6)} KB raw → ${String(await kb(target)).padStart(5)} KB  (${info.name})`)

  credits.push(
    `| ${info.name.replaceAll('|', '·')} | Sketchfab | ${info.user.displayName} (@${info.user.username}) | ${info.license?.label ?? 'see source'} | ${info.viewerUrl} | ${entry.use} |`,
  )
}

// Keep the credits file in sync: replace rows for these models, keep everything else.
const creditsFile = join(root, 'docs/ASSET_CREDITS.md')
const lines = (await readFile(creditsFile, 'utf8')).trimEnd().split('\n')
const kept = lines.filter((line) => !credits.some((row) => row.split('|')[5] === line.split('|')[5]))
await writeFile(creditsFile, `${[...kept, ...credits].join('\n')}\n`)
