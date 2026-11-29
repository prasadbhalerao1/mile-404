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
| Nightfall | Dread | The cicadas and the whole town stop at once. Near-silence; the engine you never noticed. A bell nobody rang (4 s). Only then does June speak (7.5 s). Then crickets, a drone, and the motif gone wrong |
| The red line | Anticipation | A low heartbeat that quickens and climbs as the old road nears |
| Escape | Relief, resolution | Everything falls away and the motif resolves for the first and only time |
| The 404 lot | Isolation | No insects, no town, no music: thin wind and a radio carrier |

## The motif
E–C–G–A: it falls, lifts one step and hangs. Day fragments stop after three notes; the jingle stops on the A.
At night the A goes flat (A♭) on two detuned voices. Only the escape plays E–C–G–A–B–C and lands home.
The jukebox circles the four notes and never resolves. The red line's pulse and the night drone sit on C and G,
the motif's own notes.

### Exact parameters (tools/audio/make_world_audio.sh)
| Version | Notes (Hz) | Onsets (s) | Timbre | Treatment |
|---|---|---|---|---|
| Jingle (title, twin Cadillac radio) | E5 659.25, C5 523.25, G4 392.00, A4 440.00 | 0, 0.42, 0.84, 1.40 | FM electric piano (ratio 1, index 0.9 decaying at 3/s, decay 1.4/s; the A 0.9/s) plus music box (tine and 2.76x partial, decay 2.6/s); C3 and G3 pad | room echo 55/120/190 ms, low-pass 6.5 kHz |
| Day fragment | E5, C5, G4 | 0, 0.55, 1.10 | music box only | hall echo 140 to 880 ms, low-pass 5 kHz |
| Night | E5, C5, G4, A♭4 415.30 | 0, 0.9, 1.8, 3.0 | FM piano doubled a few cents sharp (662, 525.5, 393.6, 417 Hz) | vibrato 0.7 Hz, depth 0.12; hall echo; low-pass 2.8 kHz |
| Escape | E5, C5, G4, A4, B4 493.88, C5 | 0, 0.6, 1.2, 1.9, 2.6, 3.4 | FM piano and music box, C6 sparkle on the last note; C3, G3, E4, C4 pad swelling from 3.2 s | hall echo, low-pass 7 kHz, stereo |
| Jukebox | the four notes every 2.4 s bar over a walking C2, E3, G2, A2 bass | 0.4 s steps | music box over FM bass | room echo, low-pass 3.5 kHz, then muffled by the diner's glass |
| Night drone | C2 65.41, G2 98.0 and 98.6 (beating), G3 196.3 | continuous | sines under brown noise | low-pass 420 Hz |
| Red-line pulse | 52 Hz then 48 Hz, 0.3 s apart, every 1.6 s | | decaying sines | low-pass 180 Hz; rate rises up to 1.35x near the old road |

## Engine
`src/audio/engine.ts`: one AudioContext created inside the TUNE IN gesture. Buses voice, music, ambience,
effects and film feed a master gain and a gentle peak limiter. Voice ducks music and ambience by 8 dB.
Indoors, ambience and music are low-passed and turned down; Room 404 turns them down furthest, so it is the quietest room in the game. The listener rides with the car facing the camera's view, so
screen-left is left; sources use equal-power panning, which stays mono-compatible on phone speakers.
Film audio plays through Remotion's own elements; master volume and mute reach it through the player API.
`src/audio/soundscape.ts` turns story events and the car's position into sound; nothing runs on a free timer.
The Cadillac is two recordings (idle, under way) crossfaded at constant power and pitched by a four-gear
model (`src/audio/rpm.ts`); throttle opens a filter. Tyres crossfade between hiss, gravel and dirt.

## Limits
No claims about triggering particular physiological responses; listeners differ. No infrasound, no harsh
peaks: the output is metered (peak at most 0.3 of full scale in testing).
