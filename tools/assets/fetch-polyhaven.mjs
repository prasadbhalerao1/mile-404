#!/usr/bin/env node
// Fetch every asset in polyhaven.json and optimise it for the web.
//   models   → public/assets/models/<id>.glb   (meshopt geometry, WebP textures ≤ 1024px)
//   textures → public/assets/textures/<id>/{diff,nor,arm}.webp
//   hdris    → public/assets/hdri/<id>.hdr (1k, lighting) + <id>.webp (backdrop)
// Raw downloads are cached in .asset-cache/ (gitignored) so re-runs are cheap.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../../', import.meta.url))
const cache = join(root, '.asset-cache')
const out = join(root, 'public/assets')
const manifest = JSON.parse(await readFile(join(root, 'tools/assets/polyhaven.json'), 'utf8'))
const only = process.argv[2]?.split(',')

const api = async (path) => {
  const response = await fetch(`https://api.polyhaven.com${path}`, { headers: { 'User-Agent': 'mile-404-assets' } })
  if (!response.ok) throw new Error(`Poly Haven API ${response.status} for ${path}`)
  return response.json()
}

async function download(url, file) {
  const exists = await stat(file).then(() => true, () => false)
  if (exists) return file
  const response = await fetch(url, { headers: { 'User-Agent': 'mile-404-assets' } })
  if (!response.ok) throw new Error(`${response.status} downloading ${url}`)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(await response.arrayBuffer()))
  return file
}

const kb = async (file) => `${Math.round((await stat(file)).size / 1024)} KB`
const wanted = (id) => !only || only.includes(id)

for (const { id } of manifest.models.filter((m) => wanted(m.id))) {
  const files = await api(`/files/${id}`)
  const gltf = files.gltf?.['1k']?.gltf
  if (!gltf) {
    console.warn(`skip ${id}: no 1k glTF`)
    continue
  }
  const dir = join(cache, 'models', id)
  const source = await download(gltf.url, join(dir, `${id}.gltf`))
  for (const [path, include] of Object.entries(gltf.include ?? {})) await download(include.url, join(dir, path))
  const target = join(out, 'models', `${id}.glb`)
  await mkdir(dirname(target), { recursive: true })
  execFileSync(
    process.execPath,
    [
      join(root, 'node_modules/@gltf-transform/cli/bin/cli.js'),
      'optimize', source, target,
      '--compress', 'meshopt',
      '--texture-compress', 'webp',
      '--texture-size', '1024',
    ],
    { stdio: 'pipe' },
  )
  console.log(`model   ${id.padEnd(30)} ${await kb(target)}`)
}

for (const { id } of manifest.textures.filter((t) => wanted(t.id))) {
  const files = await api(`/files/${id}`)
  const maps = { diff: files.Diffuse, nor: files.nor_gl, arm: files.arm }
  for (const [name, entry] of Object.entries(maps)) {
    const jpg = entry?.['1k']?.jpg
    if (!jpg) continue
    const raw = await download(jpg.url, join(cache, 'textures', id, `${name}.jpg`))
    const target = join(out, 'textures', id, `${name}.webp`)
    await mkdir(dirname(target), { recursive: true })
    await sharp(raw).webp({ quality: name === 'diff' ? 82 : 90 }).toFile(target)
  }
  console.log(`texture ${id.padEnd(30)} ${await kb(join(out, 'textures', id, 'diff.webp'))} (diff)`)
}

for (const { id } of manifest.hdris.filter((h) => wanted(h.id))) {
  const files = await api(`/files/${id}`)
  const hdr = files.hdri['1k'].hdr
  const target = join(out, 'hdri', `${id}.hdr`)
  await mkdir(dirname(target), { recursive: true })
  await download(hdr.url, target)
  const tonemapped = files.tonemapped
  if (tonemapped?.url) {
    const raw = await download(tonemapped.url, join(cache, 'hdri', `${id}_tonemapped.jpg`))
    await sharp(raw).resize({ width: 4096 }).webp({ quality: 80 }).toFile(join(out, 'hdri', `${id}.webp`))
  }
  console.log(`hdri    ${id.padEnd(30)} ${await kb(target)} (lighting)`)
}
