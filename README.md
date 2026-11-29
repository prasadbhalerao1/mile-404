# MILE 404

*Visit Hollow Mile. You'll never want to leave.*

**Play it:** https://mile-404.pages.dev · then try any address that doesn't exist, like https://mile-404.pages.dev/blog/my-cat

An entry for the [haX.baby 404 Hackathon](https://hax.baby/hack404) (theme: Haunted).

![Main Street at golden hour](docs/screenshots/02-main-street.png)

## The story

In 1961 Interstate 40 opened and bypassed the little Route 66 towns. Maps were reprinted, signs came down, and towns that still existed became unreachable. That is a 404 in the physical world.

Hollow Mile is one of them. Its tourism bureau never got the memo. Every clock stopped at 17:17, the diner keeps the coffee on, and the radio station WHM 40.4 still reads road reports for a road nobody drives.

The homepage is that town, and you can drive through it: a dusty 1953 Cadillac, an empty main street, a diner with voices behind the glass and no one inside. The five real pages (`/diner`, `/motel`, `/map`, `/visitors`) park you outside their building.

**Every other address is a road into the part of town nobody was supposed to reach.** The broken path becomes the name of the road you came in on: `/blog/my-cat` is **BLOG ROAD · MY CAT LANE**. The town remembers it. The radio reads it out. The drive-in's speaker mentions a car coming in on it. And after dark, a payphone rings and shows it in a window that payphones didn't have in 1961.

You find out why the town is empty, sign the motel register, open Room 404, and then the clock moves. Night falls. The cicadas stop all at once. You follow a red line to the old road out before the lights come on.

## What makes it different

- **The 404 is the game, not a page about one.** Every unknown URL returns a genuine HTTP 404 from the server, and the experience loads on top of a plain message and a real Home link that are there before any JavaScript runs.
- **A drivable 3D town.** The town is built in code from a procedural architecture kit (about a dozen draw calls) and rendered with WebGPU (WebGL2 fallback). It has real physics: walls stop you, cones fly, a 110 kg barrel scrubs your speed.
- **A directed soundscape.** Every sound is placed in the town and its timing comes from story events, not from free-running timers. The score is an original four-note motif written in code. During the day it is left unresolved, at night it turns minor, and it resolves only when you escape.
- **The town is shared.** Notes left in the motel register are stored on the server and read by every traveller who gets lost after you.
- **It still works offline.** Once the town has loaded, a service worker keeps it on your device. Unknown roads still answer 404 with no network at all.

## The genuine 404

| Where | What answers | Status |
|---|---|---|
| `/`, `/diner`, `/motel`, `/map`, `/visitors` | the real pages | 200 |
| anything else, any depth, including `/404`, `/404.html` and `/200` | `404.html`, served by Cloudflare Pages | **404** |
| the same, offline | the service worker builds the response locally from its cached `404.html` | **404** |

- Pages serves `404.html` with status 404 for every unknown path. `functions/_middleware.ts` closes the one gap: Pages would otherwise serve that document at `/404` with status 200.
- In development and preview, a Vite plugin (`vite.config.ts`) makes `vite dev` and `vite preview` answer the same way, so the status is tested from the first line of code.
- Offline, the origin can't be asked. The service worker (`scripts/build-sw.mjs`) never falls back to the homepage. It builds a `404 Not Found` response from the cached 404 document and marks it with `X-Hollow-Mile-Offline: 1`. Real places offline come from their own cached documents.
- The visitor's path is untrusted. It is parsed in `src/routing/arrival.ts`, turned into a road name in `src/lore/road.ts`, and only ever rendered as React text. "Did you mean" links only to the five real routes.

```bash
npm run verify:404 -- https://mile-404.pages.dev   # the judges' bench test, GET and HEAD
```

## Architecture

```
index.html, 404.html, <page>/index.html   Vite multi-page shells; each mounts the same town
src/game/       GameStage: story state, moments, HUD, intro hand-off
src/world/      the 3D town: layout data, architecture kit, Rapier physics, car, lighting,
                adaptive quality (quality.ts)
src/story/      the story as a pure state machine, and each place's "moment"
src/audio/      Web Audio engine (buses, ducking, spatial sources), soundscape director, engine model
src/register/   the shared guestbook: validation, server handlers, client
src/intro/      the opening film (Remotion, played in-page with @remotion/player)
src/routing/    real routes, arrival-path parsing, suggestions
functions/      Cloudflare Pages Functions: the 404 middleware and the register API
migrations/     D1 schema
scripts/        verify-404.mjs (bench test), build-sw.mjs (offline worker)
tools/          asset pipelines: audio built with ffmpeg, model optimisation
```

### Tech stack

- **Build and UI:** Vite 8 (multi-page), React 19, TypeScript (strict), oxlint, Vitest.
- **3D:** three.js r187 through React Three Fiber 9 and drei. Rendering uses `WebGPURenderer`, which falls back to WebGL2 on its own; `?webgl` forces WebGL2.
- **Physics:** Rapier (`@dimforge/rapier3d-compat`), loaded as its own lazy chunk.
- **Film:** Remotion, rendered live in the page.
- **Hosting:** Cloudflare Pages + Pages Functions + D1.

### Rendering and physics

- **Buildings:** made from a small kit of boxes and cylinders with world-scale UVs. They are merged by material, so the whole town is about a dozen draw calls.
- **Post-processing:** runs on the WebGPU node pipeline: screen-space ambient occlusion, bloom for the neon, film grain and a vignette.
- **Adaptive quality** (`src/world/quality.ts`): there are three tiers, and the starting tier is guessed from screen size, processor and memory, not the user agent.
  - **High:** full pixel ratio, 2048 shadow maps, AO, 4× MSAA.
  - **Medium:** no AO pass, 1024 shadows, 60 % grass and dust.
  - **Low:** pixel ratio 1, 512 shadows, no MSAA, 30 % detail. Bloom stays on every tier because the night depends on it.
  - A controller steps down one tier after 4 seconds of poor frame rate and back up only after 25 seconds of good frames. It waits after every change, ignores hidden tabs and one-off hitches, and stops climbing for the visit if a climb fails. Players can also pick a tier by hand on the controls card.
- **Car:** the arcade controller is authoritative. A Rapier dynamic body carries it through a 60 Hz fixed step with interpolation.
- **Props:** sleeping dynamic bodies with real masses, from a 3 kg cone to a 110 kg barrel. Contact forces drive impact sounds and speed loss.

### Audio design

See [docs/AUDIO_DESIGN.md](docs/AUDIO_DESIGN.md).

- **Engine:** one `AudioContext`, unlocked by the TUNE IN click. Five buses (voice, music, ambience, effects, film), each with its own low-pass "wall" and a ducker, feed a master limiter.
- **Voice ducking:** dialogue lowers everything else by 8 dB.
- **Spatial sound:** sources are placed in the town with equal-power panners. Each one only exists while the car is within earshot.
- **Engine sound:** a four-gear automatic gearbox model crossfades an idle recording and an under-load recording, and the filter opens with the throttle.
- **Nightfall:** the cicadas cut out in 60 ms. The whole town holds silent for thirteen seconds: a bell nobody rang, June, the announcer. Then the night.
- **Captions and controls:** every spoken line and every story sound has a caption. Sound is off until the visitor opts in, and mute and volume apply to everything, including the film.

### The shared guestbook

The motel register (`src/story/moments/Register.tsx`) shows the 1961 guests, then every traveller who signed after them, newest at the bottom, with "Turn back a page" for older pages.

- **Storage:** Cloudflare D1 (`migrations/0001_register.sql`), behind `functions/api/register`. Each entry gets a server-generated id and timestamp. A note is never identified by its text, so two visitors can write identical words.
- **Validation is server-side** (`src/register/validate.ts`, `src/register/server.ts`):
  - NFKC normalisation; control and format characters stripped, which removes bidirectional overrides and zero-width characters.
  - Stacked combining marks capped.
  - 140-character notes and 24-character names, counted in code points.
  - No links or addresses, and a small blocklist.
- **Abuse protection:**
  - Same-origin JSON only, with a hidden trap field for bots and a 2 KB body limit.
  - Fixed-window rate limits in D1: per visitor (3 notes per 10 minutes, 12 a day) and for everyone combined.
  - The same visitor can't repeat the same words within a day.
  - Visitors are identified only by a salted hash of their network address; the address itself is never stored.
- **Retries and races:** the page sends one request id per note. A unique index on (visitor, request id) means retries and simultaneous duplicates store exactly one entry.
- **Moderation:** reports from three different visitors hide an entry. The operator can remove one with `DELETE /api/register?id=…` and a bearer token.
- **Plain text only, everywhere.** The page never claims a note was sent unless the server stored it. Offline, it shows the last copy it saw, clearly labelled, and refuses to pretend a new note went through.

### Offline

`scripts/build-sw.mjs` runs after `vite build` and writes `dist/sw.js` with an explicit list of what the town needs: page documents, code, styles, fonts, models, textures, the sky and the sound (about 27 MB). It leaves out source maps and host config.

- **Versioned caches:** the cache name is a hash of every listed file. A new version installs beside the old one, and the old one is deleted only after the new one is complete. A failed or interrupted install leaves the working copy untouched.
- **Readiness:** a marker is written last, so "saved on this device" is only shown once everything really is saved.
- **Navigation:** online, requests go to the network, so the server's real status always wins. Offline, real places come from their own cached documents and unknown roads get a locally built 404.
- **Audio:** byte-range requests for audio are answered from the cache, so the voices still play offline.
- **The register API:** network first, falling back to a labelled copy. Write requests are never cached.

## Development

Requires Node 22+.

```bash
npm install
npm run dev                         # http://localhost:5173 (no service worker in dev)
npm test                            # unit tests + source checks
npm run typecheck && npm run lint
npm run build                       # production build + dist/sw.js
npm run preview                     # http://localhost:4173
npm run film                        # Remotion Studio for the opening film
```

The guestbook API runs in Wrangler with a local D1 database. Vite proxies `/api` to it:

```bash
npx wrangler d1 migrations apply mile-404-register --local
npx wrangler pages dev dist --port 8788
```

Local secrets go in `.dev.vars` (gitignored): `REGISTER_SALT` and, optionally, `ADMIN_TOKEN`.

## Testing

- `npm test`: Vitest covers routing and arrival parsing, the road-name generator, the story state machine, the town layout invariants (nothing spawns inside a wall), real Rapier physics, the engine model, and the adaptive quality controller.
- `npm run verify:404 -- <baseUrl>`: GET and HEAD against the five real routes and a list of hostile ones (deep paths, `/404`, `/200`, encoded HTML, a 600-character path). Run it against dev, preview and production.
- **Tested by hand in a browser:**
  - The full story and the payphone.
  - The register end to end.
  - Offline navigation to every real route plus unknown, Unicode and traversal paths, and a reload while offline.
  - Responsive layouts from 360 px phones to 1440p.

## Deployment

```bash
npx wrangler d1 create mile-404-register            # once; id goes in wrangler.toml
npx wrangler d1 migrations apply mile-404-register --remote
npx wrangler pages secret put REGISTER_SALT --project-name mile-404
npx wrangler pages secret put ADMIN_TOKEN   --project-name mile-404
npm run deploy
npm run verify:404 -- https://mile-404.pages.dev
```

`public/_headers` sets a strict Content-Security-Policy (no inline scripts, no third-party origins), `nosniff`, `frame-ancestors 'none'`, a referrer policy and a permissions policy. The API sets its own no-store and CSP headers.

## Credits

All third-party assets, their licences and how they were changed are listed in [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md):

- Poly Haven CC0 textures, models and the sky.
- The 1953 Cadillac by ROH3D (CC BY).
- CC0 field recordings from Freesound.
- Rapier (Apache-2.0).
- Remotion.

The architecture, the score, the phone and impact sounds, and all writing are original to this project.

Story bible: [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md) · project guide for contributors: [AGENTS.md](AGENTS.md).
