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
