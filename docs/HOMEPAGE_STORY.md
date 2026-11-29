# MILE 404 · The Welcome Never Ends (homepage story)

The homepage story. The 404 ("back door") story is separate: see `STORY_BIBLE.md`. Nothing carries over between them.

The town is still performing its last tourist welcome from 1961. Three things keep it alive: the **film** at the Starlight Drive-In, the **broadcast** from WHM, and the **VACANCY** sign at the Milepost Motel. The visitor shuts down all three. The road is still a loop.

No races, chases, errands or fetch quests. The town responds to the visitor; the missions are concrete things to do inside those moments.

## Decisions (30 Nov 2026)
- Starts at golden-hour 17:17. **The projector starting is nightfall**: cicadas stop, the light drains over 40 s.
- Side quests fold into the missions: **tuning WHM to 40.4** (the dial, 40.7 languages, the slow-tuning secret) is part of Mission 2; **signing the shared register** is part of Mission 3.
- After the ending the visitor **keeps driving** the restarted town. "Road home" stays available.
- The town stays built from our own procedural kit (the motel and drive-in need custom animated parts). Downloaded or Blender-modified models are for props and set dressing.
- New spoken lines are captions until recorded. They are recorded with ElevenLabs only once the build is play-tested and the words are final, so nothing is generated twice.

## Map (about 200 × 200 m, `HALF_SIZE` 100)
North to south:
- **WHM Radio** at the north end of Main Street (the old church site), with a fenced **transmitter yard** and the mast behind it.
- **Starlight Drive-In** (west): screen, projection booth, speaker posts, snack shack, parked cars with doors open. A **spur road** from Depot Street.
- **Residential row**: three small 1950s houses with driveways on Depot Street.
- **Main Street**: Bell's Diner, General Store (was the hardware store), Barber, **Post Office** (old WHM site), bank, bureau, drugstore, laundromat.
- **Milepost**: motel, office, gas station. A **rear service lane** behind the rooms; the big welcome sign and its **disconnect box** at its north end.
- **South**: the original road in, past the welcome sign.
- A **perimeter loop road** around the whole town; every road reconnects to it. Driving off the edge still wraps.
- Removed: church, graveyard (homepage and 404).

## Flow
1. **Arrival.** After the film and title: objective *WHERE IS EVERYBODY?*
2. **Mission 1 · THE LAST SHOWING · Stop the projector.** A projector rattles; dusk falls. The screen shows a sepia 1961 home movie of the town, then the visitor's own Cadillac, live; the car on screen turns its headlights on and the real headlights flicker. Announcer: *"Oh, don't miss tonight's special presentation at the Starlight Drive-In!"* The beam sweeps the lot; silhouettes show in parked cars as it passes. Park by the booth, Enter: a projector running, one power lever. Pull it: the screen goes black, then for a split second shows a figure standing behind the visitor's car. The radio switches on: June, *"You stopped the picture. Good. Now listen to me. The voice is still broadcasting. Find WHM."*
3. **Mission 2 · DEAD AIR · Shut down the transmitter.** The town's loudspeakers come alive: *"Welcome to Hollow Mile." "We hope you'll stay a little longer." "The black Cadillac is approaching Main Street."* The mast beacon flashes. In the transmitter yard, Enter: tune the dial to 40.4 to find the carrier, then pull the red master cutoff. Beacon dark, speakers dead, three seconds of total silence; the antenna keeps turning until it points at the Cadillac, then stops. A neon buzz starts at the motel. June: *"The radio isn't the only thing keeping them here. Don't let it reserve a room for you."*
4. **Mission 3 · NO VACANCY · Turn off the motel sign.** The sign cycles VACANCY → ROOM AVAILABLE → WELCOME. Every room lit, silhouettes behind the curtains. Driving through the courtyard: curtains open together, doors swing open, room lights follow the car. Round to the service lane; the office register must be signed to get the key to the disconnect box. Pull the lever: sign dark, rooms dark, silence. One window stays lit: a silhouette shaped like the visitor in their Cadillac. Then it's gone.
5. **The guest of honour.** *DRIVE BACK TO MAIN STREET.* On the loop road every light in town comes back on behind the car in a wave, chasing it. The drive-in screen, seen across the fields, shows the inside of the car from the back seat: the visitor's silhouette at the wheel, and a second figure sitting right behind them. At the welcome sign the car stops on its own; the controls die. The camera rises: Main Street is full of the 1961 crowd, dark silhouettes standing in the road, facing the car. Faint applause. Announcer: *"Ladies and gentlemen… our guest of honour."* The population board ticks **1,214 → 1,215**. Cut to a 1961 photograph, *Hollow Mile · Grand Opening*: the crowd smiling, a black Cadillac in the front row. The jingle's fourth note almost plays, and cuts out. Control returns; the town stays lit, the crowd stays, **YOU ARE HOME**. The visitor keeps driving.

Homepage silhouettes are dark shapes only (in cars, behind curtains, the crowd). The pale-faced townspeople belong to the 404.

## Build order
1. Map expansion: loop road, relocations, new buildings, removals, drive-in, transmitter yard, motel service lane.
2. Story engine for the homepage (`src/story/front/`), objectives, guide targets.
3. Set pieces: live screen film, projector beam, car silhouettes, loudspeakers, beacon and turning antenna, motel sign cycle, room lights, doors and curtains, window silhouette, the restart.
4. The three lever scenes (moments), with the radio dial and the register folded in.
5. Sound, captions, the almost-fourth-note.
6. Quality pass: shadows, interiors visible through open doors and windows, Blender-modified props.
7. Tests, performance, deploy.
