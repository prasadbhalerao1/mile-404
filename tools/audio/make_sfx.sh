#!/usr/bin/env bash
# Synthesise the intro's sound design from maths alone (no samples, nothing to license).
# Output: public/audio/sfx/*.mp3
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=public/audio/sfx
mkdir -p "$OUT"
# Synthesise to lossless WAV first, then level-match and encode once at the end.
TMP=$(mktemp -d)
enc=(-ar 44100 -ac 1)

# Projector: broadband clatter chopped at 24 frames a second, with a little hum.
ffmpeg -y -loglevel error -f lavfi -i "anoisesrc=d=14:c=brown:a=0.5" -f lavfi -i "sine=f=50:d=14" \
  -filter_complex "[0]bandpass=f=1800:w=1400,tremolo=f=24:d=0.85,volume=0.6[c];[1]volume=0.08[h];[c][h]amix=inputs=2:normalize=0,afade=t=in:d=0.4,afade=t=out:st=13:d=1" \
  "${enc[@]}" "$TMP/projector.wav"

# Clock tick: one sharp click a second, for the silence before June.
ffmpeg -y -loglevel error -f lavfi \
  -i "aevalsrc='0.9*sin(2*PI*2400*t)*exp(-t*180)*lt(mod(t,1),0.05)':d=4" "${enc[@]}" "$TMP/tick.wav"

# Stamp: a heavy low thud with a slap of paper on top.
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.95*sin(2*PI*(70-40*t)*t)*exp(-t*9)':d=1.4" \
  -f lavfi -i "anoisesrc=d=0.25:c=white:a=0.6" \
  -filter_complex "[1]highpass=f=900,afade=t=out:d=0.2[n];[0][n]amix=inputs=2:normalize=0" "${enc[@]}" "$TMP/stamp.wav"

# Radio static sweep: band-limited noise whose colour drifts as the needle moves.
ffmpeg -y -loglevel error -f lavfi -i "anoisesrc=d=4:c=pink:a=0.7" \
  -af "bandpass=f=2200:w=2600,tremolo=f=7:d=0.5,tremolo=f=0.9:d=0.6,afade=t=in:d=0.2,afade=t=out:st=3.2:d=0.8" \
  "${enc[@]}" "$TMP/static.wav"

# Drone: two low tones beating against each other, swelling and never resolving.
ffmpeg -y -loglevel error -f lavfi \
  -i "aevalsrc='0.35*sin(2*PI*55*t)+0.3*sin(2*PI*58.3*t)+0.12*sin(2*PI*110.4*t)':d=12" \
  -af "lowpass=f=400,afade=t=in:d=5,afade=t=out:st=9:d=3" "${enc[@]}" "$TMP/drone.wav"

# The Hollow Mile jingle: four notes on a music-box tone (G4 C5 E5 G5), then the same four again.
note() { echo "0.5*(sin(2*PI*$1*t)+0.35*sin(2*PI*2*$1*t)+0.15*sin(2*PI*3*$1*t))*exp(-(t-$2)*3.2)*gte(t,$2)"; }
expr="$(note 392 0)+$(note 523.25 0.55)+$(note 659.25 1.1)+$(note 783.99 1.65)+$(note 392 2.6)+$(note 523.25 3.15)+$(note 659.25 3.7)+$(note 783.99 4.25)"
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='$expr':d=6.5" \
  -af "aecho=0.8:0.6:120:0.25,afade=t=out:st=5.5:d=1,volume=0.5" "${enc[@]}" "$TMP/jingle.wav"

# Impacts for the physics props, each with its own material: a low body thud for walls, a hollow
# plastic tock, a sheet-metal clatter, a dry wooden knock and a full barrel's deep clang.
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.9*sin(2*PI*(60-25*t)*t)*exp(-t*14)':d=0.6" -f lavfi -i "anoisesrc=d=0.3:c=brown:a=0.7"   -filter_complex "[1]lowpass=f=500,afade=t=out:d=0.25[n];[0][n]amix=inputs=2:normalize=0" "${enc[@]}" "$TMP/hit-wall.wav"
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.8*sin(2*PI*620*t)*exp(-t*38)+0.4*sin(2*PI*1240*t)*exp(-t*60)':d=0.25" "${enc[@]}" "$TMP/hit-plastic.wav"
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.5*(sin(2*PI*410*t)+sin(2*PI*1130*t)+sin(2*PI*2310*t))*exp(-t*16)':d=0.5" -f lavfi -i "anoisesrc=d=0.2:c=white:a=0.4"   -filter_complex "[1]highpass=f=2000,afade=t=out:d=0.15[n];[0][n]amix=inputs=2:normalize=0" "${enc[@]}" "$TMP/hit-metal.wav"
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.9*sin(2*PI*240*t)*exp(-t*45)+0.5*sin(2*PI*520*t)*exp(-t*70)':d=0.25" "${enc[@]}" "$TMP/hit-wood.wav"
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.6*(sin(2*PI*95*t)+0.7*sin(2*PI*262*t)+0.4*sin(2*PI*517*t))*exp(-t*5)':d=1.4" "${enc[@]}" "$TMP/hit-clang.wav"

# Level-match everything so the mix starts from consistent loudness and nothing clips.
for f in "$TMP"/*.wav; do
  ffmpeg -y -loglevel error -i "$f" -af "loudnorm=I=-20:TP=-3:LRA=11" -ar 44100 -ac 1 -b:a 96k "$OUT/$(basename "$f" .wav).mp3"
done
rm -r "$TMP"
ls -la "$OUT"
