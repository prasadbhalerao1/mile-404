#!/usr/bin/env node
// GPU-friendly textures, the way Bruno Simon's folio ships them: every model keeps only the maps the
// game draws (base colour, emissive), and those are compressed to KTX2 / Basis ETC1S. KTX2 uploads
// to the GPU 4-8x smaller and transcodes in a worker, so loading no longer stalls on texImage2D.
//
//   node tools/assets/ktx.mjs [model ...]      (needs KTX-Software's toktx on PATH, or KTX_BIN)
//
// Originals stay in .asset-cache/preKtx/ so the step can be re-run.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, textureCompress } from '@gltf-transform/functions'
import sharp from 'sharp'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

const root = fileURLToPath(new URL('../../', import.meta.url))
const models = join(root, 'public/assets/models')
const backup = join(root, '.asset-cache/preKtx')
const work = join(root, '.asset-cache/ktx-work')
mkdirSync(backup, { recursive: true })
mkdirSync(work, { recursive: true })

// The figures carry no textures worth keeping; the car keeps its full look.
const SKIP = new Set(['fig_man', 'fig_woman', 'hero_car'])
// The buildings the camera dwells on get UASTC (near-lossless, still GPU-compressed); the rest ETC1S.
const HERO = new Set(['b_diner', 'b_motel_office', 'b_brick_shop'])
const only = process.argv.slice(2)
const names = readdirSync(models).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).filter((n) => !SKIP.has(n) && (!only.length || only.includes(n)))

await MeshoptDecoder.ready
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const env = { ...process.env, PATH: `${process.env.KTX_BIN ?? 'D:/Tools/KTX/bin'};${process.env.PATH}` }

for (const name of names) {
  const file = join(models, `${name}.glb`)
  const original = join(backup, `${name}.glb`)
  if (!existsSync(original)) copyFileSync(file, original)
  const doc = await io.read(original)
  for (const material of doc.getRoot().listMaterials()) {
    material.setNormalTexture(null)
    material.setOcclusionTexture(null)
    material.setMetallicRoughnessTexture(null)
  }
  // toktx reads PNG, not WebP: re-encode what's left (at most 512 px) before compressing.
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'png', resize: [512, 512] }))
  const stripped = join(work, `${name}.glb`)
  await io.write(stripped, doc)
  const q = (path) => `"${path}"`
  const ktx = join(work, `${name}.ktx.glb`)
  const encode = HERO.has(name) ? ['uastc', q(stripped), q(ktx), '--level', '2', '--zstd', '18'] : ['etc1s', q(stripped), q(ktx), '--quality', '255']
  execFileSync('npx', ['gltf-transform', ...encode], { cwd: root, env, stdio: 'pipe', shell: true })
  // etc1s decodes the meshopt geometry; compress it again.
  execFileSync('npx', ['gltf-transform', 'meshopt', q(ktx), q(file)], { cwd: root, env, stdio: 'pipe', shell: true })
  console.log(name.padEnd(24), 'ok')
}
