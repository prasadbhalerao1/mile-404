# Hollow Mile: sound and score

Hollow Mile should sound like a summer afternoon in a town that has been waiting for someone, and then
get quieter. Fear comes from contradiction and silence, never from volume.

## Emotional route
| Story moment (authoritative event) | Feeling | What you hear |
|---|---|---|
| Loading gate | Curiosity | Nothing. No sound before TUNE IN |
| TUNE IN click | Beginning | A radio knob, the needle hunting through static |
| Newsreel film | Nostalgia | The film's own mix (projector, narrator, radio) |
| Title card over the town | Welcome | The jingle, incomplete; wind and cicadas fade in; the Cadillac idles |
| Day exploration | Comfort, curiosity | Wind, cicadas, the engine and tyres; rare far-off motif fragments |
| Places | Suspicion | Voices and a jukebox in the empty diner; the parked twin Cadillac's radio stuck on the jingle; a TV through Room 405's wall; WHM's carrier; the drive-in still playing 1961 |
| Going inside | Intimacy | The town muffled behind the door, a room's own hush; Room 404 the driest of all |
| Nightfall | Dread | The cicadas and the whole town stop at once. Near-silence; the engine you never noticed. A bell nobody rang. Then crickets, a drone, and the motif gone wrong |
| The red line | Anticipation | A low heartbeat that quickens and climbs as the old road nears |
| Escape | Relief, resolution | Everything falls away and the motif resolves for the first and only time |
| The 404 lot | Isolation | No insects, no town, no music: thin wind and a radio carrier |

## The motif
E–C–G–A: it falls, lifts one step and hangs. Day fragments stop after three notes; the jingle stops on the A.
At night the A goes flat (A♭) on two detuned voices. Only the escape plays E–C–G–A–B–C and lands home.
The jukebox circles the four notes and never resolves. The red line's pulse and the night drone sit on C and G,
the motif's own notes.

## Engine
`src/audio/engine.ts`: one AudioContext created inside the TUNE IN gesture. Buses voice, music, ambience,
effects and film feed a master gain and a gentle peak limiter. Voice ducks music and ambience by 8 dB.
Indoors, ambience and music are low-passed. The listener rides with the car facing the camera's view, so
screen-left is left; sources use equal-power panning, which stays mono-compatible on phone speakers.
Film audio plays through Remotion's own elements; master volume and mute reach it through the player API.
`src/audio/soundscape.ts` turns story events and the car's position into sound; nothing runs on a free timer.
The Cadillac is two recordings (idle, under way) crossfaded at constant power and pitched by a four-gear
model (`src/audio/rpm.ts`); throttle opens a filter. Tyres crossfade between hiss, gravel and dirt.

## Limits
No claims about triggering particular physiological responses; listeners differ. No infrasound, no harsh
peaks: the output is metered (peak at most 0.3 of full scale in testing).
