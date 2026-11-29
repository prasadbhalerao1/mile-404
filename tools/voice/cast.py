"""Search the ElevenLabs voice library for casting. Read-only: spends no credits.

Usage: python tools/voice/cast.py [--env .env]
Writes a casting sheet (name, description, preview link) to stdout.
"""

import argparse
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from elevenlabs_render import API, read_key  # noqa: E402

ROLES = {
    "June Bell (young, quiet, tired, close-mic)": [
        {"gender": "female", "age": "young", "accent": "american", "search": "calm soft"},
        {"gender": "female", "age": "young", "accent": "american", "search": "intimate"},
        {"gender": "female", "age": "young", "search": "tired"},
        {"gender": "female", "age": "young", "accent": "american", "use_cases": "narrative_story"},
    ],
    "Hollow Mile voice (warm 1950s ad hostess)": [
        {"gender": "female", "search": "1950s"},
        {"gender": "female", "search": "vintage"},
        {"gender": "female", "search": "retro"},
        {"gender": "female", "accent": "american", "use_cases": "advertisement", "search": "warm"},
    ],
    "Newsreel announcer (1960s Movietone man)": [
        {"gender": "male", "search": "newsreel"},
        {"gender": "male", "search": "old time radio"},
        {"gender": "male", "search": "1950s announcer"},
        {"gender": "male", "search": "vintage announcer"},
    ],
}


def search(key: str, params: dict) -> list[dict]:
    query = urllib.parse.urlencode({"page_size": 6, "sort": "trending", **params})
    request = urllib.request.Request(f"{API}/shared-voices?{query}", headers={"xi-api-key": key})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response).get("voices", [])


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", type=Path, default=Path(__file__).resolve().parents[2] / ".env")
    key = read_key(parser.parse_args().env)

    for role, queries in ROLES.items():
        print(f"\n## {role}")
        seen: set[str] = set()
        for params in queries:
            for voice in search(key, params):
                if voice["voice_id"] in seen:
                    continue
                seen.add(voice["voice_id"])
                description = (voice.get("description") or "").replace("\n", " ")[:110]
                print(
                    f"- {voice['name']} | {voice.get('accent', '?')}, {voice.get('age', '?')} | "
                    f"used {voice.get('cloned_by_count', 0)}x | {description}\n"
                    f"  preview: {voice.get('preview_url')}\n"
                    f"  ids: {voice.get('public_owner_id')}/{voice['voice_id']}"
                )


if __name__ == "__main__":
    main()
