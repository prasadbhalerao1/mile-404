# Rendering and asset performance

## Startup dependencies

| Moment | Required work |
| --- | --- |
| Address and way home | HTML and the plain navigation |
| Telegram gate | React, sign fonts and small WebP backdrops |
| First live 404 shot | Three renderer, the Cadillac, film road, lot and their local lights |
| Driving | Rapier, town scenery, lit surfaces and the driving camera |
| Offline | The full offline download starts after the visitor chooses it in Controls |

The 404 starts the town build seven seconds into its live drive and uses the same canvas at handover. The film car samples the scripted path directly. It does not instantiate Rapier, and the scene can render before the town is ready. The homepage's Remotion player has a separate import, so it stays off the 404 path.

The subsequent visual pass kept the staged opening and changed its art direction. It restored the scanned road materials, fuller street lighting and cinematic postprocessing. The film and play now use the same dressed parking lot. The film adds a wrapped desert horizon, a reflection map, fitted Cadillac lights and camera framing for portrait screens.

## Cold load comparison

These measurements are from the first performance pass, before the later visual changes. They used fresh Chrome profiles on the same Windows computer, served by local production preview. The original run disabled offline registration to isolate browser rendering. The optimized run used the opt-in offline copy.

| 404 on `/motell/room` | Original | Updated |
| --- | ---: | ---: |
| Navigation to first live drive phase | 27.1 s | 9.35 s |
| Transferred before the drive | 21.48 MB | 2.30 MB |
| Longest observed main-thread task | 7.05 s | 0.76 s |
| Diner model used by the 404 | 4.95 MB | 1.15 MB |

The updated desktop run proceeded through ignition to the driving HUD. The 8.5-second printed telegram is part of the film. A separate 360 px touch probe with CPU and network throttling began the road scene about 8.5 seconds after its telegram started. These are samples on a desktop GPU, with the mobile browser view emulated. They do not establish performance on a specific phone.

## Further reductions

1. **Stream the town in blocks.** Build a manifest from the town plan with block bounds, model IDs, texture cost and collision dependencies. Put scenery along the likely route in a small lookahead queue. Keep colliders ready before the car can enter a block. Retain recently used blocks when the road wraps to the other side of town. Cap concurrent GPU uploads and track eviction on low memory devices.
2. **Move static work into the asset build.** Bake vertex ambient occlusion and facade lightmaps onto exterior variants. Merge and reindex static meshes in the asset toolchain. Publish a silhouette, standard mesh and hero mesh when all three improve the scene on screen. Bake cheap facade reflections into the texture sets and reserve dynamic lighting for car beams, story cues and near lamps.
3. **Spend detail according to screen coverage.** The Cadillac and the nearest street get the best assets. Distant buildings can use exterior geometry, small atlases and baked shadows. Use texture samples and raster screenshots to choose where procedural detail holds up. Ship generated roads as one shared tile and preserve the authored models for objects whose shapes establish the town.
4. **Treat the profile as part of release.** Record the real first rendered road frame, first drive input, bytes before each event and the longest browser task. Use a clean profile and a warm repeat. A 360 px viewport and CPU throttling exercise layout and scheduling, while real low-end phones and Safari remain necessary for GPU and browser-specific results.

## Oracle Linux host

An always-on Linux VM can prepare assets or run performance probes against a preview. The ordinary browser requests can stay on the Pages edge. Moving the game to a single regional instance adds a network dependency and leaves browser-side shader linking and texture uploads unchanged. Streaming rendered frames from a remote GPU adds encoding, video transfer and round-trip input delay. For this game, build-time lighting and model reduction offer more control over the result.

Check the distribution, architecture, free disk, memory and CPU before selecting Blender or KTX binaries:

```sh
cat /etc/os-release
uname -m
nproc
free -h
df -h .
```

The existing diner derivative can be generated on the machine with Node 22 or newer:

```sh
npm ci
node tools/assets/diner-exterior.mjs
npm run build
```

A useful worker would take a commit, produce named GLB variants and texture atlases, render comparison images, and emit an asset budget. Review those outputs and publish the built static assets through the existing Pages deployment. Prefer a short-lived preview deployment for comparisons and keep the live D1 register associated with its current deployment. The VM can also run cold browser probes outside visitor traffic. A software-only browser on the VM can catch delivery and layout regressions. It cannot stand in for the mobile GPU.

References: [Cloudflare Pages delivery and caching](https://developers.cloudflare.com/pages/configuration/serving-pages/), [Oracle Compute running commands](https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/runningcommands.htm), [Three.js renderer and post-processing](https://threejs.org/manual/pages/webgpurenderer).
