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

## To record (once the plan is final)
| Id | Voice | Line | Where |
|---|---|---|---|
| J8 | June, through a bad phone line, barely audible | "Don't pick up if it rings again." | The payphone after dark (text and caption only until recorded) |
| J9 | June, on 40.4, low and urgent, to a 404 visitor | "You weren't supposed to be here. Nobody comes in that way. … Don't let them see you. The way out is the old road behind the motel. It's marked in red." | WHM 40.4, back-door visitors only |
| J10 | June, on tape, quiet | "They know someone came in the back way. Don't let them give you the key." | Room 404 logbook, 404 visitors |
| A1 | The Announcer, warm, far off, to someone else | "Welcome to Hollow Mile." (new take, distant, not addressed to the listener) | End of *The Telegram* (until recorded, N1 is used) |
| A2 | The Announcer, slow loop on 40.4 at night | "Your room is ready. Your room is ready. Your room is ready." | The hijacked radio, late night |
