// Keep the credited diner's architecture, glazing and outside details for the ruined town.
// Run with node tools/assets/diner-exterior.mjs after updating the source GLB.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { fileURLToPath } from 'node:url'

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
})
const asset = (name) => fileURLToPath(new URL(`../../public/assets/models/${name}.glb`, import.meta.url))
const document = await io.read(asset('b_diner'))
const shell = /^(DINER_|Door(?:_| )|Dumpster_|guard_rails_|Lights_12_|Sewer_|Sign_Emissor_|Sing_DINER_)/
let kept = 0
for (const node of document.getRoot().listNodes()) {
  if (!node.getMesh()) continue
  if (shell.test(node.getName())) kept++
  else node.setMesh(null)
}
if (kept < 15) throw new Error('The diner node names changed. Review the exterior selection.')
await document.transform(prune())
await io.write(asset('b_diner_exterior'), document)
