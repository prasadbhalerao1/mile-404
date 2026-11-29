"""Render lines from docs/VOICE_SCRIPT.md with the ElevenLabs API.

Credits are scarce (90 s budget), so every clip is cached: an existing file is never
re-requested unless --force is given. The API key is read from the repo's gitignored
.env file; it is never printed or written anywhere.

Usage (stdlib only):
  python tools/voice/elevenlabs_render.py --list-voices
  python tools/voice/elevenlabs_render.py --out ../voicelab/eleven \
      --june VOICE_ID --announcer VOICE_ID --lines J3,N11
"""

import argparse
import json
import urllib.error
import urllib.request
from pathlib import Path

API = "https://api.elevenlabs.io/v1"
MODEL = "eleven_v3"  # understands audio tags such as [sighs] and [whispers]

# (speaker, text). Audio tags steer delivery; they are not spoken.
LINES: dict[str, tuple[str, str]] = {
    "N1": ("announcer", "Welcome to Hollow Mile... America's little place to stop."),
    "N2": ("announcer", "Whether you're staying for the afternoon..."),
    "N3": ("announcer", "...or a little longer."),
    "N4": ("announcer", "Our comfortable rooms are always ready for guests."),
    "N5": ("announcer", "And our friendly staff are always here to help."),
    "N6": ("announcer", "So if you're passing through Hollow Mile..."),
    "N7": ("announcer", "...please remember..."),
    "N8": ("announcer", "We hope you'll stay a little longer."),
    "N9": ("announcer", "Sunny skies today. Sunny skies tomorrow."),
    "N10": ("announcer", "The diner is now serving breakfast."),
    "N11": ("announcer", "Your table is ready."),
    "N12": ("announcer", "Two hundred? [pause] No. Still four-oh-four."),
    "J1": ("june", "[quietly] If you're hearing this... [pause] you're already here."),
    "J2": (
        "june",
        "[tired] If you're hearing this, you found the wrong road. [pause] Don't panic. "
        "[pause] That's what they want. The town will tell you that you're welcome. "
        "It isn't true. The diner will tell you where to go. The motel will tell you who "
        "came before you. The map will tell you how to leave. But don't follow the road "
        "you came in on. [long pause] Find the red line. And whatever you do... [breathes] "
        "don't answer the phone.",
    ),
    "J3": ("june", "[quietly] You're not supposed to be listening to this."),
    "J4": (
        "june",
        "[tired] If you found this room, you already know what the town is. [pause] "
        "It doesn't keep people. It keeps places. [pause] That's why you're here.",
    ),
    "H1": ("june", "[quietly] अगर आप यह सुन रहे हैं... तो आप पहले से यहाँ हैं।"),
    "H2": ("june", "[quietly] これを聞いているなら……あなたはもう、ここにいる。"),
}


def read_key(env_file: Path) -> str:
    for line in env_file.read_text(encoding="utf-8").splitlines():
        name, _, value = line.partition("=")
        if name.strip() == "ELEVENLABS_API_KEY" and value.strip():
            return value.strip().strip('"')
    raise SystemExit(f"ELEVENLABS_API_KEY not found in {env_file}")


def request(key: str, path: str, body: dict | None = None) -> bytes:
    req = urllib.request.Request(
        f"{API}{path}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={"xi-api-key": key, "Content-Type": "application/json"},
        method="POST" if body is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        raise SystemExit(f"ElevenLabs {error.code}: {error.read().decode(errors='replace')[:300]}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", type=Path, default=Path(__file__).resolve().parents[2] / ".env")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--list-voices", action="store_true")
    parser.add_argument("--june")
    parser.add_argument("--announcer")
    parser.add_argument("--lines", default=",".join(LINES))
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    key = read_key(args.env)

    if args.list_voices:
        user = json.loads(request(key, "/user/subscription"))
        print(f"credits used {user.get('character_count')} of {user.get('character_limit')}")
        for voice in json.loads(request(key, "/voices"))["voices"]:
            labels = ", ".join(f"{k}={v}" for k, v in (voice.get("labels") or {}).items())
            print(f"{voice['voice_id']}  {voice['name']}  [{labels}]")
        return

    voices = {"june": args.june, "announcer": args.announcer}
    args.out.mkdir(parents=True, exist_ok=True)
    for line_id in args.lines.split(","):
        speaker, text = LINES[line_id]
        target = args.out / f"{line_id}.mp3"
        if target.exists() and not args.force:
            print(f"{line_id}: cached")
            continue
        if not voices[speaker]:
            raise SystemExit(f"--{speaker} voice id needed for {line_id}")
        audio = request(key, f"/text-to-speech/{voices[speaker]}?output_format=mp3_44100_128",
                        {"text": text, "model_id": MODEL})
        target.write_bytes(audio)
        print(f"{line_id}: {len(text)} chars -> {target.name}")


if __name__ == "__main__":
    main()
