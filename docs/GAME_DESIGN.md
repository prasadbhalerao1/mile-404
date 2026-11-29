# MILE 404 — Game design

> A broken link drops you onto a closed highway exit in 1961. Below it lies Hollow Mile: a real, sunlit, fully explorable town that the map forgot and that never accepted it. Drive it, dig into it, and find the way out.

Story canon lives in `STORY_BIBLE.md`. This document is how it plays.

## 0. Structure (current)
| URL | What happens | Status |
|---|---|---|
| `/` | **The haunted town is the homepage.** First visit plays the intro film (1961 newsreel, silence, June, the crane reveal as night rewinds into golden hour), then free roaming and the full story | 200 |
| `/diner`, `/motel`, `/map`, `/visitors` | The same town, starting parked at that place | 200 |
| **any other path** | **The part of town nobody was supposed to reach**: a night-time graveyard of road signs where missing pages end up, the visitor's own road freshly planted and lit. Opening: *YOU WERE NEVER SUPPOSED TO SEE THIS.* → June: *"You're not supposed to be listening to this."* → *404 · [ROAD] does not exist. It never did.* Drive out of the lot and the town's golden hour snaps back; the story continues | **404** |

HUD: June's clipboard (objective), GTA-style rotating radar with the objective marker, captions, the controls card (`?`), sound (`M`), radio (`R`). No ground arrow. Roadside billboards carry the 1958 tourism posters. Crossing the town edge passes through a heat-haze dissolve and brings you back in.

## 1. Pillars
1. **Dense, not big.** Every square metre has something to see, touch or knock over. A small map packed with detail beats a large empty one.
2. **Real, then wrong.** The town looks photographically real at golden hour. Horror is the same real place behaving slightly wrong, never a different art style.
3. **Every system tells the story.** Driving, the car radio, collectibles, physics and time of day all carry the plot.
4. **Always helpful.** The 404 help bar and Road home are on screen from the first byte to the last.

## 2. What we take from Bruno Simon's world
| He does | We do |
|---|---|
| A tiny lit island in the void with *Click to start* (the click also unlocks audio) | The **opening transmission**: a single sodium lamp over the closed exit, a radio crackling, *Tune in* |
| Fixed three-quarter overhead camera that eases after the car | Same (done) |
| Thousands of wind-swept grass blades, trees, falling leaves | Instanced dry grass and brush with wind (WebGPU), tumbleweeds, dust, crows on wires |
| Everything is physical: crates, letters, bowling pins | Rapier physics: barrels, crates, cones, trash cans, mailboxes, signs, tumbleweeds |
| His name as giant 3D letters you crash into | **HOLLOW MILE** in giant hillside letters above town, and the town sign you can knock |
| A map board in the world | The **tourist map board** at the welcome sign, and a fold-out map in the HUD |
| Ground covered in pattern, no flat colour | Scanned asphalt, sidewalks with expansion joints, gravel shoulders, dirt tracks, tyre tracks, oil stains |
| Multiplayer cars | Not needed. Our "other visitors" are the **guestbook notes** and the cars they left behind |

### Detail rules (studied on his live site)
- **Diegetic UI.** Menus are physical objects: his project board has an A-frame sign reading NEXT / PREV / OPEN / EXIT, and a timeline is painted on the ground. Ours: the objective log is June's clipboard on a post, the map is the tourist board, the register count is a flip-number counter on the town sign.
- **The ground is never empty.** Fallen leaves, tiles, stepping stones, pebbles everywhere. Ours: dust drifts, gravel, newspapers, bottle caps, weeds in cracks, tyre tracks, oil stains.
- **Time of day changes** and lights come on at dusk. Ours: Act III.
- **Small toys everywhere**: hopscotch, knockable fences, crates. Ours: payphone, jukebox, mailboxes, a basketball hoop, the drive-in speaker posts, a strength bell.
- **A natural boundary** that fades out (water and void). Ours: heat-haze desert and the interstate overpass, with fog; no invisible walls.
- **Points of interest every few seconds of driving**, and the map doubles as fast travel.

## 3. The map (about 400 × 400 m, wraps at the fog line)
```
                     N
   ┌──────────────────────────────────────────────┐
   │  INTERSTATE 40 overpass (unreachable, traffic │
   │  hum)  ═══════════╦═══════════════════════════│
   │        EXIT 404 ramp (closed, barricade) ◄ START
   │                   ║                           │
   │  H O L L O W   M I L E   (hillside letters)   │
   │     mesa overlook ▲        water tower ⊥      │
   │        dirt switchback       ║                │
   │  junkyard ▒   ┌──────── MAIN STREET ────────┐ │
   │  (rusty cars) │ bureau  diner   ║  gas  motel│ │
   │               │ WHM 40.4 tower  ║  station   │ │
   │  drive-in  ▢  └─────────────────╫────────────┘ │
   │  theatre       railroad crossing║ (stopped    │
   │  (screen       ────────┼────────╫──── train)  │
   │   flickers)    dry riverbed, wooden bridge    │
   │                         ║  trailer court      │
   │   old ramp (RED LINE) ◄─╜  behind the motel   │
   └──────────────────────────────────────────────┘
```
**Roads:** Main Street (asphalt), a loop road around town, dirt tracks to every outlying spot, a gravel switchback up to the mesa, open off-road desert between everything.
**Zones and what they hold:**
| Zone | Purpose |
|---|---|
| Exit 404 ramp | Start. Barricade, CLOSED sign with **[ROAD]**, sodium lamp, the car |
| Main Street | Diner, motel, gas station, tourism bureau, WHM radio station. The story spine |
| Mesa overlook | Drive up a switchback for the view of the whole town: the screenshot spot. Hillside letters |
| Junkyard | Rusty abandoned cars, physics junk to plough through, a postcard |
| Drive-in theatre | Giant screen silently playing the 1958 tourism reel on loop. Rows of parked, empty cars facing it |
| Railroad crossing | A freight train stopped mid-crossing forever. The bell rings, the barrier never lifts |
| Dry riverbed and bridge | Off-road fun, jumps, a wooden bridge that creaks |
| Trailer court | Laundry on lines, a radio left on, the second clue |
| Water tower | HOLLOW MILE painted on it, the town's tallest landmark for orientation |
| The old ramp | Hidden behind the motel; appears as the red line after Room 404 |

## 4. The experience, start to finish

### 4.1 The opening transmission (lore drop, about 60 s, skippable)
1. **Black.** The help bar is already visible. One sodium street lamp fades up over a patch of cracked asphalt: the closed Exit 404 ramp, a barricade, our car parked under the lamp. Like Bruno's island, everything else is darkness.
2. **A car radio crackles.** Text: *TUNE IN* with a sound icon. Clicking (or Enter) starts audio. (Without the click, everything plays silently with captions.)
3. **The radio sweeps** through static and fragments: a 1961 newsreel (*"…the new Interstate 40, opening today…"*), a dance band, a ribbon-cutting crowd. It settles on 40.4. June, close: *"WHM, forty point four. Road report. All roads open."*
4. **The camera lifts.** Fog rolls back and the light swings from night to impossible golden hour, revealing the whole town as a diorama: water tower, Main Street, the drive-in screen flickering, the train at the crossing. The jingle swells for the first time.
5. **Title:** *HOLLOW MILE · POP. 1,214 · YOU ARE HERE.* The closed sign behind the car reads **[ROAD] — CLOSED**.
6. **Control handover.** The barricade lifts by itself. The camera settles behind the car. Objective: *Find out why the town is empty.*
Return visits skip straight to step 6 with *"Welcome back to Hollow Mile."*

### 4.2 Act I — Arrival (free roam, golden hour, 17:17)
Everything is beautiful and slightly wrong. The visitor can drive anywhere. Main Street pulls them in.
- **The car radio is the receiver.** A dial in the HUD tunes WHM from anywhere. Frequencies change by location (closer to the tower, clearer signal).
- **Objectives** (quest log, top left, always skippable): *Find out why the town is empty* → *Stop at Bell's Diner* → *Tune the radio to 40.4* → *Sign the visitor register* → *Find Room 404* → *Find the way out*.

### 4.3 Act II — The investigation (story moments)
Pulling up to a place and pressing Enter starts a **cinematic moment**: the camera glides from overhead into a framed shot of the location, letterbox bars slide in, ambience shifts, and interaction is with hotspots in that shot.
| Place | Moment | Gives |
|---|---|---|
| Bell's Diner | Six cups on the counter, coffee pouring itself, the menu (*TODAY'S SPECIAL: VISITOR*), the jukebox playing the jingle then *TRACK NOT FOUND* | Clue: *"The map lies."* |
| WHM 40.4 | June's desk, the transmitter, her microphone still warm. Tune by hand: her last transmission | Clue: *"The way out is the old ramp. It's marked in red."* |
| Motel front desk | The register: old 1961 entries, real notes from earlier visitors, and a line for yours | Key 404 |
| Room 404 | The tape, the two chairs, the 1961 logbook with **your note in June's handwriting** | The twist. Time starts moving |

**Side discoveries** (optional): 8 hidden **postcards** (the junkyard, drive-in, railroad, mesa, trailer court, water tower, riverbed, bureau). Each is a 1958 tourism photo whose back holds a line of town history. Collect all 8 and the drive-in screen shows something different.

### 4.4 Act III — Night falls (after Room 404)
The twist breaks the town's spell: **the clock moves past 17:17 for the first time in 65 years.**
- The sun sets over about 40 seconds. Streetlights flicker on one by one. Neon buzzes to life.
- The ambience thins to silence. The radio plays only June. The tumbleweeds stop.
- The red line glows faintly behind the motel. Objective: *Find the way out.*

### 4.5 The exit
Drive onto the old ramp. The barricade is already down. The headlights flare, the jingle's missing fourth note finally sounds, and the screen fades to white into the sunny homepage. The register count is one higher. A small radio widget plays June, faintly: *"WHM, forty point four, signing off. All roads open."*

## 5. Physics (Rapier, WASM)
- **Car:** a raycast vehicle with suspension, so bumps, kerbs, the riverbed and jumps feel real. Handbrake drifting on dirt.
- **Terrain:** a heightfield collider for the hills, riverbed and mesa.
- **Dynamic props:** barrels, crates, traffic cones, trash cans, mailboxes, fence planks, tumbleweeds, the town sign. All knockable, all with impact sounds.
- **Static colliders:** buildings, the train, the drive-in screen, rocks.
- **Reset:** a "flip the car" key, and the car rights itself if stuck.

## 6. Density and life (no people, ever)
- **Ground:** asphalt with tar seams and potholes; sidewalks with expansion joints and kerbs; gravel shoulders; dirt tracks with ruts; oil stains in bays; tyre marks the car leaves behind.
- **Vegetation:** instanced dry grass swaying in the wind (WebGPU), brush, cacti, dead trees, rocks.
- **Motion:** tumbleweeds rolling, dust kicked up by the wheels, dust motes in the sun, bunting and flags, laundry on lines, power lines swaying, a windsock, the drive-in screen flicker, neon blink, **crows on the wires that scatter when you drive close**.
- **Life left behind:** a kid's bicycle, the covered car, a newspaper dated 17 Nov 1961, a dog bowl, a radio playing in a trailer, porch lights on.
- **Horror beats reduce motion:** at key moments the wind stops, the crows don't fly, the tumbleweeds freeze mid-roll.

## 7. Audio
- **Mix architecture:** Web Audio buses for music, ambience, SFX and voice, a master compressor and limiter, convolution reverb per space (diner, motel room, studio, open desert), ducking when June speaks.
- **Positional sources (HRTF):** neon hum, jukebox, radio in the trailer, train bell, the drive-in speaker posts, the power-line buzz.
- **Car:** engine layers crossfaded by speed, tyre noise by surface (asphalt, gravel, dirt), suspension thumps, wind by speed, impact sounds by material.
- **Score:** one 4-note jingle motif on real sampled instruments. Bright in Act I, missing its fourth note in Act II, silence and a held drone in Act III, resolved at the exit.
- **Voices:** ElevenLabs, processed as 1961 radio or tape.
- Sound is off until *Tune in*; every line is captioned.

## 8. Accessibility, performance, fallback
- Help bar plus Road home always present and keyboard reachable.
- Keyboard driving, touch joystick on phones, and an **"Explore without driving"** mode: a list of places to jump to by camera.
- `prefers-reduced-motion`: no camera flights, no shake, cuts instead of glides.
- Captions for all audio; story moments are real text.
- Loading: the opening island streams first (under 3 MB); the town streams in behind it. Target ≤ 25 MB total.
- Low-power devices: fewer grass blades, shadows only near the car, no AO.

## 9. Build order (by value, about 19 hours left)
| # | Block | Why first |
|---|---|---|
| 1 | Real car model and **Rapier vehicle physics** on terrain | The thing you touch every second |
| 2 | **Map layout and terrain**: roads, dirt tracks, hills, riverbed, zones blocked out | Everything else is placed onto it |
| 3 | **Main Street buildings, real architecture** | The story spine |
| 4 | **Opening transmission** | First impression, judged immediately |
| 5 | Story moments: diner, WHM, register, Room 404, plus the objective log | The story and the twist |
| 6 | **Density pass**: grass, props, physics junk, crows, tumbleweeds, decals | Turns "plain" into "alive" |
| 7 | **Audio**: mix, car, ambience, score, voices | Half of the immersion |
| 8 | Act III night fall and the exit | The ending |
| 9 | Outlying zones: drive-in, railroad, junkyard, mesa, postcards | Depth and replay |
| 10 | Homepage (the "lie"), mobile controls, reduced motion, offline, three languages | Polish and side quests |
| 11 | Deploy, verify 404 on the live host, submission | Non-negotiable; starts by 13:00 IST |
