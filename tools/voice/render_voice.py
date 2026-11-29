"""Render a voice line phrase by phrase, place real silences, then give it a 1958 treatment.

TTS rushes through pauses, so each phrase is synthesised alone and the silence after it is
set by hand. The treatments make the result sound found rather than generated:
  radio  WHM 40.4: AM band, weak signal drifting in and out, static underneath
  tape   Room 404 reel-to-reel: wow and flutter, hiss, a small quiet room

Usage (from the voicelab venv):
  python tools/voice/render_voice.py OUT_DIR [--voices af_nicole,af_sky] [--speed 0.82]
"""

import argparse
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SAMPLE_RATE = 24_000

# June's opening, from docs/STORY_BIBLE.md. (phrase, seconds of silence after it)
JUNE_OPENING = [
    ("If you're hearing this...", 0.9),
    ("you found the wrong road.", 1.4),
    ("Don't panic.", 2.0),
    ("That's what they want.", 1.6),
    ("The town will tell you that you're welcome.", 0.8),
    ("It isn't true.", 2.5),
]

TREATMENTS = {
    "radio": (
        "highpass=f=320,lowpass=f=2900,"
        "acompressor=threshold=-22dB:ratio=5:attack=4:release=90,"
        "asoftclip=type=tanh:param=1.6,"
        "vibrato=f=0.35:d=0.02,"
        "tremolo=f=0.13:d=0.35,"
        "aecho=0.7:0.4:18:0.18",
        "anoisesrc=c=pink:a=0.018,highpass=f=900,lowpass=f=4500",
    ),
    "tape": (
        "highpass=f=90,lowpass=f=6800,"
        "vibrato=f=0.8:d=0.012,"
        "aecho=0.8:0.55:22|47:0.22|0.1,"
        "asoftclip=type=atan:param=1.2",
        "anoisesrc=c=pink:a=0.007,highpass=f=2500",
    ),
}


def synthesise(pipeline: KPipeline, voice: str, speed: float) -> np.ndarray:
    pieces: list[np.ndarray] = [np.zeros(int(0.6 * SAMPLE_RATE), dtype=np.float32)]
    for phrase, pause in JUNE_OPENING:
        for result in pipeline(phrase, voice=voice, speed=speed):
            pieces.append(result.audio.cpu().numpy().astype(np.float32))
        pieces.append(np.zeros(int(pause * SAMPLE_RATE), dtype=np.float32))
    return np.concatenate(pieces)


def treat(source: Path, target: Path, chain: str, noise: str) -> None:
    duration = sf.info(source).duration
    graph = (
        f"[0:a]{chain}[voice];"
        f"{noise.replace('anoisesrc=', f'anoisesrc=d={duration:.2f}:r={SAMPLE_RATE}:', 1)}[noise];"
        "[voice][noise]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-18:TP=-2"
    )
    subprocess.run(
        # loudnorm upsamples to 192 kHz internally; bring it back down.
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-filter_complex", graph,
         "-ar", str(SAMPLE_RATE), str(target)],
        check=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", type=Path)
    parser.add_argument("--voices", default="af_nicole,af_sky,af_river")
    parser.add_argument("--speed", type=float, default=0.82)
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    pipeline = KPipeline(lang_code="a")
    for voice in args.voices.split(","):
        raw = args.out_dir / f"june_{voice}_raw.wav"
        sf.write(raw, synthesise(pipeline, voice, args.speed), SAMPLE_RATE)
        for name, (chain, noise) in TREATMENTS.items():
            treat(raw, args.out_dir / f"june_{voice}_{name}.wav", chain, noise)
        print(f"rendered {voice}")


if __name__ == "__main__":
    main()
