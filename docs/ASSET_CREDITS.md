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
| asphalt_02 | Texture | https://polyhaven.com/a/asphalt_02 | Weathered roads and pavement |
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
| metal_trash_can | Model | https://polyhaven.com/a/metal_trash_can | The town's trash cans (physical props) |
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
| Abandoned Car - Hudson Hornet | Sketchfab | ROH3D (@roh3d) | CC Attribution | https://sketchfab.com/3d-models/abandoned-car-hudson-hornet-3a15481d9da9486a8f8e3b5165b66e2d | 404: abandoned 1950s Hudson Hornets left in the streets |
| Abandoned House | Sketchfab | Sengchor (@Sengchor) | CC Attribution | https://sketchfab.com/3d-models/abandoned-house-a0c01ce35a474545b805c0739806aace | 404: the residential row, gutted |
| Abandoned Carousel | Sketchfab | sergeilihandristov (@sergeilihandristov) | CC Attribution | https://sketchfab.com/3d-models/abandoned-carousel-f472e10e4ed54bd5a0871da3ec753fcc | 404: the playground carousel that turns only unseen |
| Abandoned children's slide | Sketchfab | sergeilihandristov (@sergeilihandristov) | CC Attribution | https://sketchfab.com/3d-models/abandoned-childrens-slide-11de2b21ec264c0a814ac024c45ab425 | 404: the playground slide |
| DINER | Sketchfab | Elbolillo (@Elbolilloduro) | CC Attribution | https://sketchfab.com/3d-models/diner-15789955fbe642b19994da3cd9e725a8 | Bell's Diner. The 404 exterior variant retains the shell, doors and outdoor details, and removes interior props and their textures. |
| Motel | Sketchfab | YD92 (@YD92) | CC Attribution | https://sketchfab.com/3d-models/motel-ca86a44635054d9aa43f91b49694c3cc | Milepost Motel office |
| old Gas Station | Sketchfab | Wardster (@WardsterSAW) | CC Attribution | https://sketchfab.com/3d-models/old-gas-station-ad5f6816d35a4944a034b80443a62cfa | The gas station |
| Brick Shop Building · Lowpoly | Sketchfab | Frid.blend (@Fridqeir) | CC Attribution | https://sketchfab.com/3d-models/brick-shop-building-lowpoly-548d4a0e62b54efcab4483fb6d0c3611 | Main Street brick storefronts |
| Old Building | Lowpoly | Sketchfab | Frid.blend (@Fridqeir) | CC Attribution | https://sketchfab.com/3d-models/old-building-lowpoly-1f304c6e56324c19955a18aa79b15b9f | WHM and the laundromat |
| American Old Barn | Sketchfab | andrewriddle (@andrewriddle) | CC Attribution | https://sketchfab.com/3d-models/american-old-barn-1d0b768a8e2449de990b3f69f94c5db6 | The feed store |
| Old Garage Building | Sketchfab | jimbogies (@jimbogies) | CC Attribution | https://sketchfab.com/3d-models/old-garage-building-8283335b6f50430a9fec4bd665bc695b | The service garage |
| House: "May-Flower" (Design 371) | Sketchfab | AleixoAlonso (@AleixoAlonso) | CC Attribution | https://sketchfab.com/3d-models/house-may-flower-design-371-9784bb9cec634ccb911b889ef5cb1c57 | The residential row |
| Water Tower | Sketchfab | Mehdi Shahsavan (@ahmagh2e) | CC Attribution | https://sketchfab.com/3d-models/water-tower-4e98f8c8fe4e4e9fae250a026974fe99 | The water tower |
| Old billboard | Sketchfab | ne.k1t (@ne.k1t) | CC Attribution | https://sketchfab.com/3d-models/old-billboard-1c9325fb02b348c3882e4f47898cf298 | 404: the billboard that lights up with the visitor's broken road |
| Woman 50s style 002 | Sketchfab | Grauwolf (@Grauwolf) | CC Attribution | https://sketchfab.com/3d-models/woman-50s-style-002-6b6e94c0be114ff3acbd04e682384d2e | The townspeople (women), drawn as dark silhouettes |
| Business Man - Low Polygon game character | Sketchfab | manoeldarochadeoliveira (@manoeldarochadeoliveira) | CC Attribution | https://sketchfab.com/3d-models/business-man-low-polygon-game-character-b6f6740f883b4749abac47af0045a9dd | The townspeople (men), drawn as dark silhouettes |
| Roof Rubble Pile Debris Tiles Scan | Sketchfab | Pers Scans (@perz_scans) | CC Attribution | https://sketchfab.com/3d-models/roof-rubble-pile-debris-tiles-scan-c7544d9183c24ed3a716f8255536afa8 | 404: fallen roof tiles |
| Tires trash heap - low poly from scan | Sketchfab | Blue Scans (@boat_dfk) | CC Attribution | https://sketchfab.com/3d-models/tires-trash-heap-low-poly-from-scan-2a00a391cf0e43a3bd4a45c3ad3238aa | 404: tyre dump behind the garage |
| Broadcast tower (Game ready) | Sketchfab | PT34 (@PT34) | CC Attribution | https://sketchfab.com/3d-models/broadcast-tower-game-ready-e0bd9e8f693c496280e0afeb32fece26 | The WHM transmitter mast |
| Worn Shed PBR Game-Ready | Sketchfab | donnichols (@donnichols) | CC Attribution | https://sketchfab.com/3d-models/worn-shed-pbr-game-ready-be6edd62e55a4f9a99da940fc164a5b9 | The drive-in projection booth and snack shack |

## How the Sketchfab models were changed
All are used under CC BY 4.0 with the attribution above. Changes, made with the scripts in `tools/blender/` and glTF-Transform:
- **Every model:** recompressed (meshopt geometry, WebP textures at 512 px or less) and, where needed, simplified.
- **Buildings:** ground planes, terrain, trees, parking lots and fences removed (`clean_model.py`); the motel's own roadside sign cut off above the roof (`cut_above.py`). Fitted and turned to the town plan in code; repeated storefronts are mirrored.
- **Townspeople:** the two figures are used for their silhouettes only: animation and rig baked out, textures dropped, geometry merged and recoloured dark with a pale blank head.
- **The billboard:** its original advert is painted over in code with a plain weathered finish; our own lit panel covers the face.
- **The 404 gate backdrop** (`public/gate/ruin*.webp`): a frame rendered from our own 404 town (the models above, under the same licences), graded and blurred with sharp. The figure on the gate is our own drawn SVG silhouette.
