"""The MILE 404 voice script: single source for the cast, every line, and its treatment.
docs/VOICE_SCRIPT.md is the readable version of this file.

Audio tags in [brackets] steer Eleven v3's delivery and are not spoken.
Treatment is applied after generation: radio (WHM broadcast), tape (Room 404 reel-to-reel),
newsreel (1961 film optical sound), or clean (diegetic speakers handle the colour in-engine).
"""

from typing import NamedTuple


class Voice(NamedTuple):
    owner: str
    library_id: str
    name: str
    # Eleven v3 stability: 0.0 creative (most expressive), 0.5 natural, 1.0 robust.
    stability: float


class Line(NamedTuple):
    speaker: str
    text: str
    treatment: str
    where: str


CAST = {
    "june": Voice(
        "02d7fbd5268235fa2626dec25048891fbae36117d84e089ab102243a2f480b80",
        "Bk8cLrXXi9WCZ4GQU4Ah",
        "MILE404 June Bell (Clara Louise)",
        0.5,
    ),
    "hostess": Voice(
        "27b9a4bbefcfb01531c136517a84c46b7376b8d523b98fae9997f37a44aff9a5",
        "JaagUurP1dmW3WscoJ79",
        "MILE404 Hollow Mile voice (Dahlia)",
        0.0,
    ),
    "newsreel": Voice(
        "70e9f51f0dbf85c3ab919ea6a65b8ab4cae5225b8d245bcf191365dcc24bc484",
        "p0Gik0TBCfzjohLCb7Mr",
        "MILE404 Newsreel (Andrew)",
        0.5,
    ),
    # The visitor: an ordinary driver, out of their depth. Only ever reacts; never explains.
    "visitor": Voice(
        "premade",
        "iP95p4xoKVk53GoZ742B",
        "Chris - Charming, Down-to-Earth",
        # Creative: the most expressive setting. He is frightened, and it has to be heard.
        0.0,
    ),
}

LINES: dict[str, Line] = {
    # The newsreel: history, 17 November 1961. Booming, proud, fast.
    "R1": Line("newsreel", "[enthusiastic] Interstate Forty, opening today, will carry the motorist from Barstow to Oklahoma City... without a single stop!", "newsreel", "Intro 0:04, the radio sweep"),
    "R2": Line("newsreel", "And the old roads? [chuckles] Why, they'll simply... fade away.", "newsreel", "Intro 0:12, as the CLOSED plank drops"),

    # June Bell: quiet, tired, dry, close to the mic. A real person at 3 a.m., never a narrator.
    "J1": Line("june", "[tired] WHM, forty point four. Road report. [pause] ...All roads open.", "radio", "Intro 0:20, after the silence"),
    "J2": Line("june", "WHM, forty point four. [pause] If you're hearing this, you took the wrong turn. [pause] Don't panic. [long pause] The town will tell you you're welcome. Be polite. [pause] Don't stay. [pause] The way out is the old road behind the motel. It's marked in red. [breathes] ...I'll keep the station on.", "radio", "Radio 40.4, her last transmission"),
    "J3": Line("june", "[quietly] You're not supposed to be listening to this.", "radio", "Secret: tune slowly 39.9 to 40.4"),
    "J4": Line("june", "[tired] If you found this room... you already know what the town is. [pause] It doesn't keep people. [pause] It keeps places. [long pause] That's why you're here.", "tape", "Room 404, the tape"),
    "J5": Line("june", "[whispers] The clock's moving. [pause] Go. Now.", "radio", "Act III, as the sun starts to set"),
    "J6": Line("june", "[quietly] You again. [pause] ...Good.", "radio", "Return visits, radio 40.4"),
    "J7": Line("june", "WHM, forty point four, signing off. [pause] All roads open.", "radio", "Homepage after escaping; the loop closes"),
    "H1": Line("june", "[tired] डब्ल्यू एच एम, चालीस दशमलव चार... सारे रास्ते खुले हैं।", "radio", "Radio 40.7, another Hollow Mile (Hindi)"),
    "H2": Line("june", "[tired] WHM、四十・四。…すべての道は、開いています。", "radio", "Radio 40.7, another Hollow Mile (Japanese)"),

    # The Hollow Mile voice: 1950s TV hostess. Sweet, perfect, smiling. Never admits anything is wrong.
    "N1": Line("hostess", "[warmly] Welcome to Hollow Mile... America's little place to stop.", "clean", "Intro 0:44, the title"),
    "N2": Line("hostess", "[warmly] We hope you'll stay... a little longer.", "clean", "Intro 0:55, the handover"),
    "N3": Line("hostess", "Sunny skies today. [pause] Sunny skies tomorrow.", "radio", "Radio 39.9, weather"),
    "N4": Line("hostess", "Good afternoon, folks! The diner is now serving breakfast.", "radio", "Radio 40.1 (it is always 17:17)"),
    "N5": Line("hostess", "[sweetly] Your table is ready.", "clean", "Diner loudspeaker: six cups, no people"),
    "N6": Line("hostess", "We have a room for everyone.", "clean", "Motel lobby speaker"),
    "N7": Line("hostess", "[cheerfully] And the sun is setting on another beautiful day in Hollow Mile!", "clean", "Act III, as night falls"),
    # "The Welcome Never Ends" (the homepage story, src/lore/welcome.ts).
    "A3": Line("hostess", "[cheerfully] Oh, don't miss tonight's special presentation at the Starlight Drive-In!", "clean", "Mission 1, the projector starts"),
    "A4": Line("hostess", "[sweetly] The black Cadillac is approaching Main Street.", "clean", "Mission 2, the loudspeakers"),
    "A5": Line("hostess", "[warmly] Ladies and gentlemen... [pause] our guest of honour.", "clean", "The ending"),
    "J8": Line("june", "[urgently, quietly] You stopped the picture. Good. [pause] Now listen to me. [pause] The voice is still broadcasting. Find WHM.", "radio", "After the projector stops"),
    "J9": Line("june", "[quietly] The radio isn't the only thing keeping them here. [pause] Don't let it reserve a room for you.", "radio", "After the transmitter dies"),
    "P1": Line("visitor", "[nervous, breathing fast] Hello? [pause] [voice cracking] ...Is anybody here?", "clean", "Arrival, the empty town"),
    "P2": Line("visitor", "[whispers, frightened] There's... [swallows] there's nobody in that booth.", "clean", "The figure on the black screen"),
    "P3": Line("visitor", "[scared, voice trembling] It's... [sharp breath] it's turning toward me.", "clean", "The antenna starts to track the car"),
    "P4": Line("visitor", "[whispers, terrified] That's... [shaky breath] that's how I'm sitting.", "clean", "The motel window, after the sign dies"),
    "P5": Line("visitor", "[gasps] [voice breaking, disbelief] What...? [pause] That's me. [shaky breath] [whispers, terrified] In nineteen sixty-one.", "clean", "The photograph"),
    "P6": Line("visitor", "[uneasy, breathing hard] This road... [pause] this road isn't on any map.", "clean", "Every 404, after the telegram"),
    "N8": Line("hostess", "[playfully] Two hundred? [pause] Oh, no, dear. Still four-oh-four.", "radio", "Only when the visitor typed /200"),
}

if __name__ == "__main__":
    by_speaker: dict[str, int] = {}
    for line in LINES.values():
        by_speaker[line.speaker] = by_speaker.get(line.speaker, 0) + len(line.text)
    print(by_speaker, "total", sum(by_speaker.values()))
