# MILE 404 · Hollow Mile

*A missing URL is a road that doesn't go anywhere any more. This one goes to Hollow Mile.*

**Play:** https://midnight-cipher.cv · **The 404:** https://midnight-cipher.cv/this-road-does-not-exist (or any address that does not exist) · **Video:** https://youtu.be/Ra9OycMDIg0

Made by **Team Midnight Ciphers**: Prasad Bhalerao, Aayush Deshpande and Vipul Nanaware.

An entry for the [haX.baby Hack404](https://hax.baby/hack404) hackathon, theme **Haunted** (*FILE 04-A · The Last Transmission*).

**New here?** The [game guide](docs/GAME_GUIDE.md) has every level, control, setting and secret; the [lore](docs/LORE.md) is the story alone. **Gameplay video:** [youtu.be/Ra9OycMDIg0](https://youtu.be/Ra9OycMDIg0) (2 min; the 404 starts at 0:54).

![The 404: a billboard lights up with the visitor's broken URL](public/og.jpg)

| | |
|---|---|
| ![Bell's Diner on Main Street](docs/screenshots/01-bells-diner.jpg) | ![The Milepost Motel at the crossroads](docs/screenshots/02-milepost-motel.jpg) |
| ![The 404: the billboard with the visitor's URL](docs/screenshots/03-the-billboard.jpg) | ![The 404: the same Main Street, ruined](docs/screenshots/04-ruined-main-street.jpg) |

## The idea

On 17 November 1961 Interstate 40 opened and bypassed the small towns on Route 66. Maps were reprinted, signs came down, and places that still existed became unreachable: a 404 in the physical world.

Hollow Mile, Mile 404, is one of them. Its tourism bureau never got the memo. The clocks stopped at 17:17, the diner keeps the coffee on, and WHM 40.4 still reads road reports for a road nobody drives.

- **The homepage is the town, and it is a game.** A 1961 newsreel film hands over to a drivable 3D town at golden hour. *The Welcome Never Ends*: the town keeps its 1961 welcome running on three things, and you shut each one down: the drive-in projector (night falls), the WHM transmitter (tune to 40.4 first), the motel's VACANCY sign (sign the register for the key). Then you drive home, and the welcome starts again, for its guest of honour.
- **Every address that doesn't exist is a broken road into the same town after it died.** The server answers 404; a second film (*The Telegram*) ends on *YOU WEREN'T SUPPOSED TO BE HERE STOP*; and you arrive in a ruined night-time Hollow Mile with nothing to do but look around.

## The 404: The Last Transmission

The brief: *"A missing URL is the last frequency of a station that went silent. Build its receiver. Let a visitor recover a fragment of the final broadcast and find a working route home."* That is literally what the 404 does.

1. **Your URL is a frequency.** The broken path is hashed to its own frequency between 38 and 42. Press **R** for the car radio: static, a drifting carrier, an oscilloscope, a signal meter. Hold the dial on your road and a fragment of June Bell's final WHM broadcast comes through, voiced and captioned.
2. **The fragment shows the way home.** Once it has played, the radio offers *Take the old road home*, a real link to the closest real page (from the same "did you mean" logic as the help bar).
3. **Five fragments, one per broken road.** Every new broken URL carries a different fragment. Find all five across visits and the radio plays her whole last transmission.
4. **The town reads your URL back to you.** A billboard ahead of the car flickers on: *YOU MISSED THE TURN · /your/path*. Your road gets a green highway sign that *DOES NOT EXIST* among the graves of other broken roads, a chalked parking bay, the diner's special, fresh paint on the water tower.
5. **It remembers you.** Second visit: your earlier broken roads are chalked in the bay. Third: a Cadillac like yours is parked in it, nobody inside. Fourth: the billboard says *WELCOME BACK*.
6. **Haunted, not just dark.** Townspeople who never move while seen (one more comes out every minute), a wheelchair that is always facing you, a rocking chair and a carousel that move only when you look away, a payphone that starts ringing, five one-time scares that wait 40 seconds before the first (with a warning on the gate and a reduced-motion alternative).
7. **Secrets for the curious.** The tab title changes while you look away. The developer console holds a telegram. Some words in a broken path (`help`, `june`, `exit`, `home`, `1961`, `room`, `admin`, `leave`) get an answer from the town a minute in.

8. **A gate that is already the place.** The undeliverable slip sits over the ruined street, out of focus; a pointer headlight reveals the graffiti, reaching for Receive racks the street into focus, and a figure down the road comes nearer only while the visitor isn't looking (tab hidden, or a lamp blink). A Route 66 mile marker reading **404** stands in the foreground, dark until the headlight comes near and its reflective plate flares. The telegram takes a reply: type where you were going and the bureau answers, with a real road when there is one. A strip of 1961 road map along the bottom links the real places and shows your road ending. The slip shows the signal coming in (real loading progress, and time left at your device's own pace) while the film's opening is rehearsed out of sight, so the film never stutters on its first frames. If nobody clicks, the telegram is received anyway, with sound.
9. **The film ends on a dead engine.** A headlight flash, the dark driver's seat, *Turn the key*.

You never have to do any of it: the plain message, your path, a "did you mean" link and **Road home** are in the HTML before any JavaScript runs, and stay on screen throughout.

## How it meets the brief

| Criterion | Where |
|---|---|
| **Weirdness & originality** (30) | A playable 3D town in which every broken URL is a road, a radio frequency and a billboard. Five transmission fragments across visits; the town remembers previous broken roads; each URL gets its own frequency, signs and chalk. Two original films. |
| **Helpfulness while lost** (20) | Real HTTP 404 for every unknown path (any depth, `/404`, `/200`, encoded, Unicode). A help bar in the static HTML: what went wrong in plain words, the path, a "did you mean" link chosen by edit distance from the five real pages, a visible **Road home**. The radio's fragment ends with a working route home. |
| **Craft & code quality** (20) | TypeScript strict, small modules, story logic as pure state machines with unit tests (86 tests), oxlint with the React compiler rules, `npm run verify:404` bench test, zero console errors, CSP with no inline script, credited assets, a no-JS and no-WebGL fallback, 360 px to 1440p layouts. |
| **Delight & interaction** (15) | Drive anywhere; tune a radio by hand; a billboard with your URL in lights; voiced characters (June, the Announcer, the visitor); a composed score whose fourth note never arrives; things to find on every visit. |
| **Accessibility & performance** (15) | Silent until you opt in, visible mute and volume; captions for every line and story sound; full keyboard play; reduced-motion mode (no shake, no flash, no camera moves); readable contrast; adaptive render quality; the 3D town loads only once the visitor engages (on metered connections, only on engagement), so the help and the way home arrive first; the offline copy is skipped on slow or data-saver connections. Lighthouse on the live site: mobile 95 / 100 / 100 / 100 (performance, accessibility, best practices, SEO). Built like a stutter-free game: every model's materials collapse to a few shared shaders (`src/world/canonical.ts`), textures ship as KTX2/Basis (`tools/assets/ktx.mjs`), the shader warm-up runs in batches while the film plays, and the click on the gate starts the film in about 0.1 s. |
| **Gates** | Missing routes render the experience with status 404 (verified with GET and HEAD); built inside the window; every third-party asset credited in [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md). |

Side quests: the **guestbook of the lost** (the motel register, shared through D1), **it knows the way back** (did-you-mean plus the radio's route home), **sound with a mute**, **works offline** (unknown roads still answer 404 with no network), **a secret for the curious** (see above), **lost in three languages** (WHM 40.7 carries June in Hindi and Japanese).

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
npm run verify:404 -- https://midnight-cipher.cv   # the judges' bench test, GET and HEAD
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
- **3D:** three.js r187 through React Three Fiber 9 and drei. Rendering uses `WebGPURenderer` on WebGL2 by default. Add `?webgpu` to request native WebGPU.
- **Physics:** Rapier (`@dimforge/rapier3d-compat`), loaded as its own lazy chunk.
- **Film:** Remotion, rendered live in the page.
- **Hosting:** Cloudflare Pages + Pages Functions + D1.

### Rendering and physics

- **Buildings:** real models (Sketchfab CC BY, Poly Haven CC0), cleaned in Blender (`tools/blender/`: ground planes, clutter and baked-in signs removed) and compressed with glTF-Transform (meshopt, WebP textures at 512 px). `src/world/BuildingModels.tsx` fits each one into its footprint from the town plan and turns it to its street; the 404 swaps in gutted versions. The architecture kit still lays colliders, signs and porch lights.
- **Rendering:** The town and the 404 film share a grade with warm highlights, cool night shadows, gentle bloom and light grain. High adds ambient occlusion. Streetlamps light nearby buildings and vehicles, with a soft secondary glow on the pavement.
- **Adaptive quality** (`src/world/quality.ts`): there are three tiers. Desktops start on Medium unless the hardware reports enough memory and cores for High. The tier controls render resolution, shadow resolution and environment detail.
  - **High:** up to 1.75 pixel ratio, 2048 shadow maps, full detail and ambient occlusion.
  - **Medium:** up to 1.25 pixel ratio, 1024 shadow maps, 60% detail.
  - **Low:** at most 1 pixel ratio, no dynamic shadows and 30% detail. Resolution can drop further if the frame rate falls.
  - A controller steps down one tier after 4 seconds of poor frame rate and back up only after 25 seconds of good frames. It waits after every change, ignores hidden tabs and one-off hitches, and stops climbing for the visit if a climb fails. Players can also pick a tier by hand on the controls card.
- **Car:** the arcade controller is authoritative. A Rapier dynamic body carries it through a 60 Hz fixed step with interpolation.
- **Props:** sleeping dynamic bodies with real masses, from a 3 kg cone to a 110 kg barrel. Contact forces drive impact sounds and speed loss.

### Startup

The static help arrives first. The 404 then runs a small live set for the interstate and forbidden lot. The town models and Rapier start during the drive and become visible at handover. The homepage loads its Remotion player separately and prepares the town during the newsreel.

Weathered, scanned surfaces carry the detail of the streets. The night drive adds a painted sky, fitted headlamp glows and a parking lot that stays in place as the film hands over to play. Models share materials and use Meshopt and KTX2 where applicable. A saved front-door story still offers **Continue** from its checkpoint.

See [Rendering and asset performance](docs/PERFORMANCE.md) for the measured startup budget and the Linux asset build workflow.

### Audio design

See [docs/AUDIO_DESIGN.md](docs/AUDIO_DESIGN.md).

- **Engine:** one `AudioContext`, unlocked by the TUNE IN click. Five buses (voice, music, ambience, effects, film), each with its own low-pass "wall" and a ducker, feed a master limiter. The film's own sound plays from in-memory blobs, so it stays seekable on hosts that ignore range requests.
- **Voice ducking:** dialogue lowers everything else by 8 dB.
- **Spatial sound:** sources are placed in the town with equal-power panners. Each one only exists while the car is within earshot.
- **Engine sound:** a four-gear automatic gearbox model crossfades an idle recording and an under-load recording, and the filter opens with the throttle.
- **Nightfall:** the cicadas cut out in 60 ms. The whole town holds silent for thirteen seconds: a bell nobody rang, June, the announcer. Then the night.
- **Procedural sound** (`src/audio/synth.ts`, no recordings): a left-to-right static sweep that calibrates headphones on Tune in, the 17:17 clock under the ruined town (it hurries near a townsperson and stops while one is on screen), a starter motor, a fingernail tap on glass, projector splices, a riser, and the jingle's missing fourth note, which plays only at the ending.
- **Weaponised silence:** before each of the 404's scares every bus is held at absolute zero for 1.5 s (a gain between master and limiter), and the sting lands from behind the camera.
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

`scripts/build-sw.mjs` runs after `vite build` and writes `dist/sw.js` with the offline files. Visitors start the download with **Controls → Save town for offline**. Production startup no longer fetches the full offline copy automatically.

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
npm run verify:404 -- https://midnight-cipher.cv
```

Every push to `main` deploys by itself: `.github/workflows/deploy.yml` runs the tests, builds, deploys to Cloudflare Pages and checks the 404 contract on production. It needs one repository secret, `CLOUDFLARE_API_TOKEN` (a token with Cloudflare Pages: Edit). The domain `midnight-cipher.cv` is a Cloudflare zone pointing at the Pages project: HTTPS is forced, and `www` redirects to the bare domain with the path kept.

`public/_headers` sets a strict Content-Security-Policy (no inline scripts, no third-party origins), `nosniff`, `frame-ancestors 'none'`, a referrer policy and a permissions policy. The API sets its own no-store and CSP headers.

## Team

**Team Midnight Ciphers**: Prasad Bhalerao, Aayush Deshpande, Vipul Nanaware.

## Credits

All third-party assets, their licences and how they were changed are listed in [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md):

- Poly Haven CC0 textures, models and the sky.
- Sketchfab models under CC BY (buildings, the townspeople, wrecks, the billboard, the playground), each credited by author.
- The 1953 Cadillac by ROH3D (CC BY).
- Voices for June, the Announcer and the visitor generated with ElevenLabs from the original script in `tools/voice/script.py`.
- CC0 field recordings from Freesound.
- Rapier (Apache-2.0).
- Remotion.

The score, the sound design, the films and all writing are original to this project.

Story bible: [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md) · project guide for contributors: [AGENTS.md](AGENTS.md).
