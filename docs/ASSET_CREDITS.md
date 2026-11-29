# Asset credits

Every external asset is recorded here before it is committed.

| Asset | Source | Creator | Licence | URL | Where used |
|---|---|---|---|---|---|
| Remotion | npm | Remotion AG | Remotion License (free for individuals and companies of up to 3 people) | https://www.remotion.dev/docs/license | Welcome film |
| Dirty Car - Cadillac 75 Sedan 1953 | Sketchfab | ROH3D (@roh3d) | CC Attribution | https://sketchfab.com/3d-models/dirty-car-cadillac-75-sedan-1953-e08f2486cc0c49a7a2102561fb9b3377 | The car you drive: dusty 1953 Cadillac 75 |

## Poly Haven (CC0 1.0)
All from [Poly Haven](https://polyhaven.com), released CC0 (https://polyhaven.com/license). Downloaded by `tools/assets/fetch-polyhaven.mjs`; textures resized to WebP, models compressed with glTF-Transform.

| Asset | Kind | URL | Where used |
|---|---|---|---|
| goegap_road | HDRI | https://polyhaven.com/a/goegap_road | Golden-hour sky and lighting |
| asphalt_02 | Texture | https://polyhaven.com/a/asphalt_02 | Main Street |
| concrete_floor_worn_001 | Texture | https://polyhaven.com/a/concrete_floor_worn_001 | Sidewalks, parking lots |
| aerial_grass_rock | Texture | https://polyhaven.com/a/aerial_grass_rock | Dry ground around town |
| white_stucco | Texture | https://polyhaven.com/a/white_stucco | Diner and motel walls |
| red_brick | Texture | https://polyhaven.com/a/red_brick | WHM radio station |
| corrugated_iron | Texture | https://polyhaven.com/a/corrugated_iron | Gas station canopy |
| weathered_brown_planks | Texture | https://polyhaven.com/a/weathered_brown_planks | Fences, porch |
| floor_tiles_06 | Texture | https://polyhaven.com/a/floor_tiles_06 | Diner floor |
| vintage_radio_transceiver | Model | https://polyhaven.com/a/vintage_radio_transceiver | June's radio at WHM |
| mid_century_lounge_chair | Model | https://polyhaven.com/a/mid_century_lounge_chair | The two chairs in Room 404 |
| covered_car | Model | https://polyhaven.com/a/covered_car | The car under a tarp in the motel lot |
| Rockingchair_01 | Model | https://polyhaven.com/a/Rockingchair_01 | The rocking chair on the 404 motel walkway |
| wheelchair_01 | Model | https://polyhaven.com/a/wheelchair_01 | The wheelchair that faces the car (404) |
| vintage_suitcase | Model | https://polyhaven.com/a/vintage_suitcase | Abandoned luggage on Main Street (404) |
| old_tyre | Model | https://polyhaven.com/a/old_tyre | Debris against the ruined buildings (404) |
| rusted_wheel_rim_01 | Model | https://polyhaven.com/a/rusted_wheel_rim_01 | Debris against the ruined buildings (404) |
| concrete_road_barrier | Model | https://polyhaven.com/a/concrete_road_barrier | Barriers at the 404 crossroads |
| old_gas_mask | Model | https://polyhaven.com/a/old_gas_mask | By the payphone (404) |
| rubber_duck_toy | Model | https://polyhaven.com/a/rubber_duck_toy | Under the water tower (404) |
| old_bed_frame | Model | https://polyhaven.com/a/old_bed_frame | Room 404 bed |
| metal_office_desk | Model | https://polyhaven.com/a/metal_office_desk | Room 404 and WHM desks |
| desk_lamp_arm_01 | Model | https://polyhaven.com/a/desk_lamp_arm_01 | Desk lamps |
| binder_notebook | Model | https://polyhaven.com/a/binder_notebook | June's logbook |
| CashRegister_01 | Model | https://polyhaven.com/a/CashRegister_01 | Diner register |
| bar_chair_round_01 | Model | https://polyhaven.com/a/bar_chair_round_01 | Diner stools |
| vintage_telephone_wall_clock | Model | https://polyhaven.com/a/vintage_telephone_wall_clock | Motel reception |
| Television_01 | Model | https://polyhaven.com/a/Television_01 | Motel room |
| alarm_clock_01 | Model | https://polyhaven.com/a/alarm_clock_01 | Clocks stopped at 17:17 |
| street_lamp_01 | Model | https://polyhaven.com/a/street_lamp_01 | Main Street lamps |
| dead_tree_trunk | Model | https://polyhaven.com/a/dead_tree_trunk | Dead trees |
| wild_rooibos_bush | Model | https://polyhaven.com/a/wild_rooibos_bush | Desert bushes |
| wooden_crate_01 | Model | https://polyhaven.com/a/wooden_crate_01 | Clutter |
| Barrel_01 | Model | https://polyhaven.com/a/Barrel_01 | Gas station clutter |
| postcard_set_01 | Model | https://polyhaven.com/a/postcard_set_01 | Tourism postcards |
| painted_wooden_bench | Model | https://polyhaven.com/a/painted_wooden_bench | Bench with the 1961 newspaper |
| Lantern_01 | Model | https://polyhaven.com/a/Lantern_01 | Offline mode lantern |

## Phase 2: the town
- **Architecture:** every building, sign pylon, the water tower, the drive-in, the motel and the transmitter yard are generated in code (`src/world/architecture/`) from boxes and cylinders, textured with the Poly Haven CC0 surfaces listed above. No downloaded building models.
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

## Phase 4: the payphone
The payphone's bell ringer, the hang-up and the dial tone are synthesised with ffmpeg in
`tools/audio/make_world_audio.sh`. June's and the operator's lines on the phone are this project's own
voice recording (N2) filtered down a telephone band in the same script; June's line on the phone is text only for now. No new samples.
