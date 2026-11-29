"""Render the voice script (tools/voice/script.py) with ElevenLabs, then apply each line's
period treatment. Final clips land in public/audio/voice/<ID>.mp3.

Credits are scarce, so raw renders are cached in .asset-cache/voice/ and never re-requested
unless --force is given. The API key is read from the repo's gitignored .env and never printed.

Usage (stdlib + ffmpeg only):
  python tools/voice/elevenlabs_render.py --dry-run          # show cost, spend nothing
  python tools/voice/elevenlabs_render.py --lines J3,N5,R1   # render some lines
  python tools/voice/elevenlabs_render.py                    # render everything not cached
"""

import argparse
import json
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from script import CAST, LINES  # noqa: E402

API = "https://api.elevenlabs.io/v1"
MODEL = "eleven_v3"  # understands audio tags such as [pause] and [whispers]
ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".asset-cache" / "voice"
OUT = ROOT / "public" / "audio" / "voice"

NOISE = "anoisesrc=d=60:c=pink:a={amp},highpass=f={hp},lowpass=f={lp}[n];[v][n]amix=inputs=2:duration=first:normalize=0"
TREATMENTS = {
    # WHM broadcast: AM band, light saturation, a slowly fading signal, static underneath.
    "radio": "highpass=f=300,lowpass=f=3200,acompressor=threshold=-20dB:ratio=4,asoftclip=type=tanh:param=1.4,"
    "tremolo=f=0.15:d=0.2,aecho=0.7:0.4:16:0.15[v];" + NOISE.format(amp=0.012, hp=1000, lp=4500),
    # Room 404 reel-to-reel: wider band, wow and flutter, tape hiss, a small quiet room.
    "tape": "highpass=f=90,lowpass=f=7000,vibrato=f=0.8:d=0.012,aecho=0.8:0.55:22|47:0.22|0.1,"
    "asoftclip=type=atan:param=1.2[v];" + NOISE.format(amp=0.006, hp=2500, lp=12000),
    # 1961 newsreel optical sound: very narrow, bright, crackling.
    "newsreel": "highpass=f=400,lowpass=f=4200,acompressor=threshold=-18dB:ratio=6,asoftclip=type=tanh:param=2,"
    "vibrato=f=6:d=0.004[v];" + NOISE.format(amp=0.02, hp=1500, lp=6000),
    # Clean: in-world speakers add their own colour in the engine.
    "clean": "anull[v];" + NOISE.format(amp=0.0, hp=1000, lp=4000),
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


def account_voices(key: str) -> dict[str, str]:
    """Our account's copy of each cast voice; library voices are added once (free)."""
    existing = {v["name"]: v["voice_id"] for v in json.loads(request(key, "/voices"))["voices"]}
    ids = {}
    for role, voice in CAST.items():
        if voice.name not in existing:
            added = json.loads(request(key, f"/voices/add/{voice.owner}/{voice.library_id}", {"new_name": voice.name}))
            existing[voice.name] = added["voice_id"]
        ids[role] = existing[voice.name]
    return ids


def treat(raw: Path, target: Path, treatment: str) -> None:
    graph = f"[0:a]{TREATMENTS[treatment]},loudnorm=I=-18:TP=-2"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-filter_complex", graph,
         "-ar", "44100", "-b:a", "128k", str(target)],
        check=True,
    )


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("--lines", default=",".join(LINES))
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    wanted = args.lines.split(",")
    todo = [i for i in wanted if args.force or not (CACHE / f"{i}.mp3").exists()]
    cost = sum(len(LINES[i].text) for i in todo)
    print(f"{len(todo)} line(s) to render, {cost} characters")
    if args.dry_run:
        return

    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    key = read_key(ROOT / ".env")
    voices = account_voices(key) if todo else {}
    for line_id in wanted:
        line = LINES[line_id]
        raw = CACHE / f"{line_id}.mp3"
        if line_id in todo:
            raw.write_bytes(
                request(key, f"/text-to-speech/{voices[line.speaker]}?output_format=mp3_44100_128",
                        {"text": line.text, "model_id": MODEL,
                         "voice_settings": {"stability": CAST[line.speaker].stability}})
            )
        treat(raw, OUT / f"{line_id}.mp3", line.treatment)
        print(f"{line_id} ({line.speaker}, {line.treatment}) -> public/audio/voice/{line_id}.mp3")


if __name__ == "__main__":
    main()
