# Voice script

Source of truth: `tools/voice/script.py`. Render with `python tools/voice/elevenlabs_render.py` (add `--dry-run` to see the cost first). **1,371 characters, about 90 seconds of voice.**

Delivery tags in [brackets] steer ElevenLabs v3 and are not spoken.

## The cast
| Character | Voice | Brief | Treatment |
|---|---|---|---|
| **June Bell** | Clara Louise | 27, night operator at WHM 40.4. Quiet, tired, dry, close to the mic. A real person at 3 a.m., never a narrator | 1961 AM radio; reel-to-reel tape in Room 404 |
| **The Hollow Mile voice** | Dahlia | Vintage Hollywood star turned 1950s TV hostess. Sassy, charming, a little too knowing. Never admits anything is wrong | Clean (the in-world speakers colour it) or radio |
| **The newsreel announcer** | Andrew | 1961 cinema newsreel. Booming, proud, fast | Optical film sound |

## The newsreel (intro only)
| ID | Line | Where |
|---|---|---|
| R1 | [enthusiastic] Interstate Forty, opening today, will carry the motorist from Barstow to Oklahoma City... without a single stop! | Intro, the radio sweep |
| R2 | And the old roads? [chuckles] Why, they'll simply... fade away. | Intro, as the CLOSED plank drops |

## June Bell
| ID | Line | Where |
|---|---|---|
| J1 | [tired] WHM, forty point four. Road report. [pause] ...All roads open. | Intro, after the silence |
| J2 | WHM, forty point four. [pause] If you're hearing this, you took the wrong exit. [pause] Don't panic. [long pause] The town will tell you you're welcome. Be polite. [pause] Don't stay. [pause] The way out is the old ramp. It's marked in red. [breathes] ...I'll keep the station on. | Radio 40.4, her last transmission |
| J3 | [quietly] You're not supposed to be listening to this. | Secret: tune slowly from 39.9 to 40.4 |
| J4 | [tired] If you found this room... you already know what the town is. [pause] It doesn't keep people. [pause] It keeps places. [long pause] That's why you're here. | Room 404, the tape |
| J5 | [whispers] The clock's moving. [pause] Go. Now. | Act III, as the sun starts to set |
| J6 | [quietly] You again. [pause] ...Good. | Return visits |
| J7 | WHM, forty point four, signing off. [pause] All roads open. | Homepage after escaping: the loop closes |
| H1 | (Hindi) डब्ल्यू एच एम, चालीस दशमलव चार... सारे रास्ते खुले हैं। *("WHM, forty point four… all roads are open.")* | Radio 40.7, another Hollow Mile |
| H2 | (Japanese) WHM、四十・四。…すべての道は、開いています。 *(same line)* | Radio 40.7, another Hollow Mile |

## The Hollow Mile voice
| ID | Line | Where |
|---|---|---|
| N1 | Welcome to Hollow Mile... America's little place to stop. | Intro, the title |
| N2 | We hope you'll stay a little longer. | Intro, the handover |
| N3 | Sunny skies today. [pause] Sunny skies tomorrow. | Radio 39.9, weather |
| N4 | Good afternoon, folks! The diner is now serving breakfast. | Radio 40.1 (it's always 17:17) |
| N5 | Your table is ready. | Diner loudspeaker: six cups, no people |
| N6 | We have a room for everyone. | Motel lobby speaker |
| N7 | [cheerfully] And the sun is setting on another beautiful day in Hollow Mile! | Act III, as night falls |
| N8 | Two hundred? [pause] Oh, no, dear. Still four-oh-four. | Only when the visitor typed `/200` |

## Not voiced by ElevenLabs
- **The payphone** reads the visitor's own broken URL back to them, live, in the browser's built-in speech voice through a telephone filter: the town imitating you.
- Every line is also shown as a caption.

## The Welcome Never Ends, and the visitor (recorded)
| Id | Voice | Line | Where |
|---|---|---|---|
| A3 | Hollow Mile voice | "Oh, don't miss tonight's special presentation at the Starlight Drive-In!" | Mission 1, the projector starts |
| A4 | Hollow Mile voice | "The black Cadillac is approaching Main Street." | Mission 2, the loudspeakers |
| A5 | Hollow Mile voice | "Ladies and gentlemen... our guest of honour." | The ending |
| J8 | June, on the radio | "You stopped the picture. Good. Now listen to me. The voice is still broadcasting. Find WHM." | After the projector stops |
| J9 | June, on the radio | "The radio isn't the only thing keeping them here. Don't let it reserve a room for you." | After the transmitter dies |
| P1 | The visitor (Chris) | "Hello? ...Is anybody here?" | Arrival |
| P2 | The visitor | "There's... there's nobody in that booth." | The figure on the black screen |
| P3 | The visitor | "It's... turning toward me." | The antenna tracks the car |
| P4 | The visitor | "That's... that's how I'm sitting." | The motel window |
| P5 | The visitor | "What...? That's me. In 1961." | The photograph |
| P6 | The visitor | "This road... this road isn't on any map." | Every 404, after the telegram |
