# Asset credits

Every external asset is recorded here before it is committed.

| Asset | Source | Creator | Licence | URL | Where used |
|---|---|---|---|---|---|
| Remotion | npm | Remotion AG | Remotion License (free for individuals and companies of up to 3 people) | https://www.remotion.dev/docs/license | Welcome film |
| Dirty Car - Cadillac 75 Sedan 1953 | Sketchfab | ROH3D (@roh3d) | CC Attribution | https://sketchfab.com/3d-models/dirty-car-cadillac-75-sedan-1953-e08f2486cc0c49a7a2102561fb9b3377 | The car you drive: dusty 1953 Cadillac 75 |

## Phase 2: the town
- **Architecture:** every building, sign pylon, the water tower, the drive-in and the trailer court is generated in code (`src/world/architecture/`) from boxes and cylinders, textured with the Poly Haven CC0 surfaces above. No downloaded building models.
- **Physics:** [Rapier](https://rapier.rs) (`@dimforge/rapier3d-compat`), Apache-2.0, by Dimforge.
- **Impact sounds:** synthesised with ffmpeg in `tools/audio/make_sfx.sh`; no samples.

## Phase 3: sound
Field recordings from Freesound, every one checked as CC0 1.0 on its own page. Modifications: trimmed,
filtered, crossfaded into seamless loops and loudness-matched by `tools/audio/make_world_audio.sh`.

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| wind | [freesound.org/s/697217](https://freesound.org/s/697217/) | dhallcomposer | CC0 1.0 | Daytime desert wind bed |
| cicadas | [freesound.org/s/592110](https://freesound.org/s/592110/) | pablodavilla | CC0 1.0 | Golden-hour cicadas; they stop when the clock moves |
| crickets | [freesound.org/s/550313](https://freesound.org/s/550313/) | visionear | CC0 1.0 | Night crickets, with the interstate audible far off |
| crow1 | [freesound.org/s/741366](https://freesound.org/s/741366/) | Mish7913 | CC0 1.0 | Crows lifting off the wires |
| crow2 | [freesound.org/s/813115](https://freesound.org/s/813115/) | qubodup | CC0 1.0 | Crows lifting off the wires |
| dogs | [freesound.org/s/820267](https://freesound.org/s/820267/) | IENBA | CC0 1.0 | A dog somewhere at night |
| neon | [freesound.org/s/637729](https://freesound.org/s/637729/) | kyles | CC0 1.0 | Neon sign buzz |
| bell | [freesound.org/s/527484](https://freesound.org/s/527484/) | ohmgvideo | CC0 1.0 | The church bell at 17:17 |
| gravel | [freesound.org/s/251661](https://freesound.org/s/251661/) | OBXJohn | CC0 1.0 | Tyres on gravel and dirt |
| ice | [freesound.org/s/412192](https://freesound.org/s/412192/) | jimmyfisher | CC0 1.0 | The motel's ice machine |
| chatter | [freesound.org/s/474740](https://freesound.org/s/474740/) | mycompasstv | CC0 1.0 | Voices in the empty diner |
| idle | [freesound.org/s/348430](https://freesound.org/s/348430/) | jackthemurray | CC0 1.0 | Cadillac idle (engine layer 1) |
| motor | [freesound.org/s/481694](https://freesound.org/s/481694/) | craigsmith | CC0 1.0 | Cadillac under way (engine layer 2) |
| chime | [freesound.org/s/879804](https://freesound.org/s/879804/) | Qvantor | CC0 1.0 | Shop door chime when entering a place |
| knob | [freesound.org/s/629301](https://freesound.org/s/629301/) | greatsoundstube | CC0 1.0 | The TUNE IN click and the radio knob |
| carrier | [freesound.org/s/156953](https://freesound.org/s/156953/) | cognito perceptu | CC0 1.0 | Radio carrier hum: WHM and the 404 road |

The score (jingle, day, night and escape motifs, jukebox, drone, pulse), the tuning sweep, room tone and
tyre hiss are composed in code in the same script. The motel television and the drive-in newsreel are
re-processed from this project's own voice recordings.
