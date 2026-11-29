# MILE 404 — Development plan

Deadline: **30 Nov 2026, 17:17 IST** (submissions open 05:17). Plan written 29 Nov, 21:53 IST: about 19 hours.
Design: `GAME_DESIGN.md` (how it plays) · `STORY_BIBLE.md` (canon) · `VOICE_SCRIPT.md` (voices, done).

## The product
| Part | What it is | Judged? |
|---|---|---|
| **The 404 (the star)** | Any missing URL: the opening transmission, then a drivable, dense, realistic Hollow Mile; a story in three acts; a real exit. Help bar and Road home always on top | **Yes: all 100 points** |
| **The tourism site (the lie)** | `/`, `/diner`, `/motel`, `/map`, `/visitors`: a sunny, believable 1958 tourism bureau. The register shows guestbook notes; the counter ticks to 1,215 after you escape | Indirectly: it is where "Road home" lands and what makes the contrast |

## Status (done)
- Real HTTP 404 for every invented path in dev, preview and build (26-check bench test), safe URL handling, "did you mean", plain-HTML help bar
- Drivable WebGPU town skeleton, overhead camera, SSAO, bloom, grain, HDRI lighting, procedural power lines
- Asset pipelines (Poly Haven, Sketchfab with licence guard), hero car (1953 Cadillac)
- All 19 voice lines cast, recorded and treated
- 43 unit tests, strict TypeScript, lint and source-hygiene checks

## Architecture to add
```
src/world/physics/    Rapier world, raycast vehicle, terrain heightfield, dynamic props
src/world/terrain/    heightmap, road and track splines, ground material blending
src/world/zones/      one module per zone (mainStreet, driveIn, railroad, junkyard, mesa, trailerCourt, oldRamp)
src/world/life/       instanced grass, tumbleweeds, crows, dust, flags, laundry
src/story/            game state machine (acts, objectives, flags), story moments, clues, the twist
src/intro/            the opening transmission (camera rail, newsreel grade, title, handover)
src/audio/            mixer (buses, ducking, reverb), car audio, ambience zones, score, voice player, captions
src/ui/               HUD: clipboard objectives, radio dial, captions, map board, touch controls
src/home/             the tourism site
functions/api/        guestbook endpoint (validated, rate-limited, moderated)
```

## Milestones
### M1 · Drivable world (22:00 → 02:00)
- Rapier physics: raycast vehicle with suspension, terrain heightfield, static building colliders, car reset
- Hero Cadillac with wheels, lights and the follow camera retuned for it
- Terrain: Main Street, loop road, dirt tracks, riverbed, mesa switchback; zone layout blocked out
- Main Street architecture: diner, motel (rooms 401–406), gas station, bureau, WHM with mast; signage
**Done when:** you can drive the whole map on all surfaces at 60 fps and nothing is a box.

### M2 · The story works (02:00 → 06:00)
- Game state machine: acts, objectives, clue flags, return-visit memory (localStorage)
- Opening transmission, in-engine: TUNE IN gate, sweep, newsreel flashback, silence, crane reveal, title, handover
- Story moments: diner, WHM radio dial (all frequencies), register (backend guestbook), Room 404 logbook twist
- Act III nightfall, the red line, the exit drive to the homepage
**Done when:** a first-time visitor can play start to finish without help, and a skipper can still get home.

### M3 · Alive (06:00 → 10:00)
- Density: instanced grass with wind, props with physics, ground decals, tyre tracks, dust, tumbleweeds, crows, flags, laundry
- Audio: mixer with ducking and reverb zones, car engine and tyres by surface, ambience beds, positional sources, the score's 4-note motif, voice and captions wiring
- Outlying zones: drive-in (screen plays the reel), railroad (stopped train), junkyard, mesa overlook with hillside letters, trailer court; 8 postcards
**Done when:** no screenshot of the map contains an empty area, and the town is never silent except on purpose.

### M4 · The lie and the polish (10:00 → 13:00)
- Tourism site: homepage and four pages in the 1958 brochure style; register page shows guestbook notes; counter and sign-off radio
- Phones: touch joystick, simplified rendering, "explore without driving" mode
- Reduced motion, captions everywhere, keyboard paths, offline mode (service worker that keeps the 404 status), three languages on 40.7, the payphone
**Done when:** the accessibility reviewer and QA reviewer agents report no blocking issues.

### Freeze and ship (13:00 → 16:30)
- 13:00 feature freeze. Deploy to the host; run `verify:404` against the live URL; judges' bench test by hand (two invented URLs in the Network panel, Home from a fresh tab, phone, keyboard, reduced motion, sound off, throttled 4G)
- Fix only blocking bugs
- Submission package: live URL, one broken URL, public repo with README, project story, screenshots, the 60-second trailer rendered with Remotion
- **Submit by 16:30** (47-minute buffer). Make the repo public.

## Team tracks (run in parallel)
| Track | Owner | Main work |
|---|---|---|
| Engine and story | Claude Code | Physics, terrain, zones, story state machine, intro, HUD, deploy |
| Sound | Teammate A | Compose the 4-note jingle and score stems; source and trim SFX (engine, tyres, ambience, impacts, room tones) from Sonniss and Freesound CC0; listen-test the mix |
| The lie (tourism site) | Teammate B | Homepage and four pages, brochure copy, period photos and art direction, the register page |
| Quality | Teammate C | Play-test every hour on a real phone and laptop, set-dressing placement notes, screenshots, the trailer cut, submission text |

Everyone sleeps in shifts; nobody works past the point where they make mistakes.

## If we fall behind, cut in this order
1. Postcards and the drive-in screen variation
2. Crows, laundry, flags (keep grass and tumbleweeds)
3. Trailer court and junkyard zones
4. Three languages (keep one Hindi line on 40.7)
5. Offline mode
6. Act III sunset animation (replace with a slow fade to night)

**Never cut:** the real 404 status, the help bar and Road home, the opening transmission, the Room 404 twist, captions, the exit.

## Definition of done for the 404 (rubric)
| Points | Proof |
|---|---|
| Weirdness 30 | The URL becomes a road; the logbook quotes the visitor; the town changes on return visits |
| Helpfulness 20 | Help bar with plain explanation, "did you mean", Road home with a real href; `verify:404` passes live |
| Craft 20 | Modular code, tests and checks green, README runs, zero console errors besides the 404 document itself |
| Delight 15 | Intro, driving feel, physics toys, radio, the twist, the night drive |
| A11y and perf 15 | Keyboard, captions, reduced motion, explore-without-driving, phone mode, streaming under 25 MB |
