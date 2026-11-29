#!/usr/bin/env bash
# The town's soundscape and score. Recordings (CC0, see tools/assets/freesound.json) are cut into
# seamless loops and level-matched; the score is composed here from code, so it is ours alone.
# Input: .asset-cache/freesound/*.mp3  Output: public/audio/world/*.mp3
set -euo pipefail
cd "$(dirname "$0")/../.."
SRC=.asset-cache/freesound
OUT=public/audio/world
mkdir -p "$OUT"
TMP=$(mktemp -d)
q() { ffmpeg -y -loglevel error "$@"; }
add() { python -c "print($1)"; }

# encode NAME CHANNELS KBPS: loudness-match a WAV and encode it once.
encode() { q -i "$TMP/$1.wav" -af "loudnorm=I=-23:TP=-2:LRA=11" -ar 44100 -ac "$2" -b:a "$3k" "$OUT/$1.mp3"; }

# loop NAME SOURCE START LENGTH XFADE CHANNELS KBPS FILTER: a seamless loop. The tail is
# crossfaded (equal power) into the head, so the seam is inaudible.
loop() {
  local name=$1 src=$2 start=$3 len=$4 xf=$5 ch=$6 kbps=$7 filt=${8:-anull}
  local total
  total=$(add "$len + $xf")
  q -ss "$start" -t "$total" -i "$src" -af "$filt" -ac "$ch" -ar 44100 "$TMP/$name.raw.wav"
  q -i "$TMP/$name.raw.wav" -filter_complex "[0]asplit=3[a][b][c];[a]atrim=0:$xf,asetpts=PTS-STARTPTS,afade=t=in:d=$xf:curve=qsin[head];[b]atrim=$len:$total,asetpts=PTS-STARTPTS,afade=t=out:d=$xf:curve=qsin[tail];[head][tail]amix=inputs=2:normalize=0[joint];[c]atrim=$xf:$len,asetpts=PTS-STARTPTS[rest];[joint][rest]concat=n=2:v=0:a=1" "$TMP/$name.wav"
  encode "$name" "$ch" "$kbps"
}

# cut NAME SOURCE START LENGTH CHANNELS FILTER: a one-shot with a short fade-out.
cut() {
  q -ss "$3" -t "$4" -i "$2" -af "${6:-anull},afade=t=out:st=$(add "$4 - 0.15"):d=0.15" -ac "$5" -ar 44100 "$TMP/$1.wav"
  encode "$1" "$5" 96
}

# --- Beds (stereo): the town's air ---------------------------------------------------------
loop wind     "$SRC/wind.mp3"     2   34 4 2 96 "highpass=f=60"
loop cicadas  "$SRC/cicadas.mp3"  20  34 4 2 96 "highpass=f=900"
loop crickets "$SRC/crickets.mp3" 8   40 5 2 96 "highpass=f=120"

# --- Point sources (mono, placed in the world by the engine) ------------------------------
loop chatter  "$SRC/chatter.mp3"  6   26 3   1 64 "lowpass=f=1400,highpass=f=150"
loop neon     "$SRC/neon.mp3"     5   16 2   1 64 "highpass=f=80"
loop carrier  "$SRC/carrier.mp3"  4   20 3   1 64 "highpass=f=60"
loop gravel   "$SRC/gravel.mp3"   1.5 7  1   1 64 "highpass=f=90"
loop idle     "$SRC/idle.mp3"     6   12 1.5 1 96 "highpass=f=30"
loop motor    "$SRC/motor.mp3"    40  12 1.5 1 96 "highpass=f=30"
cut ice   "$SRC/ice.mp3"   0   6   1
cut bell  "$SRC/bell.mp3"  0   9   1 "silenceremove=start_periods=1:start_threshold=-40dB"
cut crow1 "$SRC/crow1.mp3" 0   4.5 1
cut crow2 "$SRC/crow2.mp3" 0   1.2 1
cut dogs  "$SRC/dogs.mp3"  0   7   1 "lowpass=f=2500"
cut chime "$SRC/chime.mp3" 0   2   1
cut knob  "$SRC/knob.mp3"  0   1   1 "silenceremove=start_periods=1:start_threshold=-45dB"

# --- The score, composed from code ---------------------------------------------------------
# Motif: E5 C5 G4 A4. It falls, then lifts a step and hangs. Only the escape resolves it (B4 C5).
E5=659.25; C5=523.25; G4=392.00; A4=440.00; AB4=415.30; B4=493.88; C3=130.81; G3=196.00; E4=329.63; C4=261.63
# Electric piano: a two-operator FM tone with a soft bell attack.
ep()  { echo "0.45*sin(2*PI*$1*t+0.9*exp(-(t-$2)*3)*sin(2*PI*$1*t))*exp(-(t-$2)*${3:-1.4})*gte(t,$2)"; }
# Music box: a pure tine with an inharmonic shimmer.
box() { echo "0.35*(sin(2*PI*$1*t)+0.25*sin(2*PI*2.76*$1*t)*exp(-(t-$2)*9))*exp(-(t-$2)*2.6)*gte(t,$2)"; }
# Pad: a slow-swelling sustained tone that releases after $3 seconds.
pad() { echo "0.12*sin(2*PI*$1*t)*min(1,(t-$2)/2.5)*gte(t,$2)*exp(-max(0,t-$3)*0.8)"; }
room="aecho=0.8:0.6:55|120|190:0.32|0.22|0.14"
hall="aecho=0.8:0.75:140|300|520|880:0.4|0.3|0.22|0.15"

# The radio jingle (title and first fragments): incomplete, it stops on the A.
q -f lavfi -i "aevalsrc='$(ep $E5 0)+$(ep $C5 0.42)+$(ep $G4 0.84)+$(ep $A4 1.4 0.9)+$(box $E5 0)+$(box $C5 0.42)+$(box $G4 0.84)+$(box $A4 1.4)+$(pad $C3 0 3)+$(pad $G3 0 3)':d=5" \
  -af "$room,lowpass=f=6500,afade=t=out:st=4:d=1" -ac 1 "$TMP/jingle.wav"
encode jingle 1 96
# Day fragment: three notes on a music box, far away. Never the fourth.
q -f lavfi -i "aevalsrc='$(box $E5 0)+$(box $C5 0.55)+$(box $G4 1.1)':d=4.5" -af "$hall,lowpass=f=5000,afade=t=out:st=3.5:d=1" -ac 1 "$TMP/motif-day.wav"
encode motif-day 1 64
# Night: the same notes, slower, the A gone flat. Two detuned voices on a wavering tape.
q -f lavfi -i "aevalsrc='$(ep $E5 0 0.8)+$(ep $C5 0.9 0.8)+$(ep $G4 1.8 0.8)+$(ep $AB4 3 0.5)+$(ep 662 0.02 0.8)+$(ep 525.5 0.92 0.8)+$(ep 393.6 1.82 0.8)+$(ep 417 3.03 0.5)':d=9" \
  -af "vibrato=f=0.7:d=0.12,$hall,lowpass=f=2800,afade=t=out:st=7.5:d=1.5" -ac 1 "$TMP/motif-night.wav"
encode motif-night 1 64
# Escape: the whole phrase at last, resolving home to C over a swelling chord.
q -f lavfi -i "aevalsrc='$(ep $E5 0)+$(ep $C5 0.6)+$(ep $G4 1.2)+$(ep $A4 1.9)+$(ep $B4 2.6)+$(ep $C5 3.4 0.5)+$(box $E5 0)+$(box $C5 0.6)+$(box $G4 1.2)+$(box $A4 1.9)+$(box $B4 2.6)+$(box $C5 3.4)+$(box 1046.5 3.4)+$(pad $C3 3.2 11)+$(pad $G3 3.4 11)+$(pad $E4 3.6 11)+$(pad $C4 3.8 11)':d=14" \
  -af "$hall,lowpass=f=7000,afade=t=out:st=11:d=3" -ac 2 "$TMP/motif-escape.wav"
encode motif-escape 2 128
# The diner jukebox: a swung loop of the motif that keeps circling back and never resolves.
JB="0"
for bar in 0 1 2 3; do
  b=$(add "$bar * 2.4")
  for n in "65.41 0" "164.81 0.6" "98 1.2" "110 1.8"; do set -- $n; JB="$JB+$(ep "$1" "$(add "$b + $2")" 2.2)"; done
  for n in "$E5 0" "$C5 0.4" "$G4 0.8" "$A4 1.2"; do set -- $n; JB="$JB+$(box "$1" "$(add "$b + $2")")"; done
done
q -f lavfi -i "aevalsrc='$JB':d=9.6" -af "$room,lowpass=f=3500" -ac 1 "$TMP/jukebox.wav"
encode jukebox 1 64
# Night drone: C and G beating slowly against each other under a breath of noise.
q -f lavfi -i "aevalsrc='0.3*sin(2*PI*65.41*t)+0.22*sin(2*PI*98*t)+0.2*sin(2*PI*98.6*t)+0.06*sin(2*PI*196.3*t)':d=30" -f lavfi -i "anoisesrc=d=30:c=brown:a=0.15" \
  -filter_complex "[1]lowpass=f=240[n];[0][n]amix=inputs=2:normalize=0,lowpass=f=420" -ac 2 "$TMP/drone-src.wav"
loop drone-night "$TMP/drone-src.wav" 2 24 4 2 64
# The red line's pulse: a low double beat, like a heart behind a wall.
q -f lavfi -i "aevalsrc='0.8*(sin(2*PI*52*t)*exp(-mod(t,1.6)*9)+0.6*sin(2*PI*48*t)*exp(-max(0,mod(t,1.6)-0.3)*10)*gte(mod(t,1.6),0.3))':d=6.4" \
  -af "lowpass=f=180" -ac 1 "$TMP/pulse.wav"
encode pulse 1 64
# TUNE IN: the needle sweeps through static and a heterodyne whistle before the signal locks.
q -f lavfi -i "anoisesrc=d=1.8:c=pink:a=0.5" -f lavfi -i "aevalsrc='0.18*sin(2*PI*(700*t+260*t*t))*exp(-t*1.2)':d=1.8" \
  -filter_complex "[0]bandpass=f=2000:w=2600,tremolo=f=9:d=0.5[n];[n][1]amix=inputs=2:normalize=0,afade=t=in:d=0.1,afade=t=out:st=1.3:d=0.5" -ac 1 "$TMP/tuning.wav"
encode tuning 1 64
# Room tone: the hush of a closed room, and a refrigerator humming next door.
q -f lavfi -i "anoisesrc=d=14:c=brown:a=0.3" -f lavfi -i "aevalsrc='0.04*sin(2*PI*60*t)+0.02*sin(2*PI*120*t)':d=14" \
  -filter_complex "[0]lowpass=f=260[n];[n][1]amix=inputs=2:normalize=0" -ac 1 "$TMP/room-src.wav"
loop roomtone "$TMP/room-src.wav" 1 10 2 1 48
# The television in Room 405, through the wall: the town's own announcer, and static.
q -i public/audio/voice/N3.mp3 -i public/audio/voice/N6.mp3 -f lavfi -i "anoisesrc=d=16:c=white:a=0.05" \
  -filter_complex "[0]apad=pad_dur=2[a];[1]apad=pad_dur=4[b];[a][b]concat=n=2:v=0:a=1,highpass=f=300,lowpass=f=1100,aecho=0.8:0.5:20:0.3[v];[2]bandpass=f=3000:w=2000[s];[v][s]amix=inputs=2:normalize=0,atrim=0:16" -ac 1 "$TMP/tv-src.wav"
loop tv "$TMP/tv-src.wav" 0 14 2 1 48
# The drive-in: the 1961 newsreel narrator, slowed, swimming in the speaker's distortion.
q -i public/audio/voice/R1.mp3 -f lavfi -i "anoisesrc=d=20:c=pink:a=0.08" \
  -filter_complex "[0]asetrate=44100*0.86,aresample=44100,highpass=f=350,lowpass=f=2400,acrusher=bits=10:mix=0.4,apad=pad_dur=3[v];[1]bandpass=f=2500:w=3000[s];[v][s]amix=inputs=2:duration=first:normalize=0" -ac 1 "$TMP/newsreel.wav"
encode newsreel 1 48

# Tyre hiss on paving: pink noise shaped to the band where tread meets asphalt.
q -f lavfi -i "anoisesrc=d=8:c=pink:a=0.6" -af "highpass=f=1200,lowpass=f=6000" -ac 1 "$TMP/hiss.wav"
encode hiss 1 48

# The payphone by the gas station. A 1950s bell ringer: two gongs struck twenty times a second,
# two seconds on, four off, with the booth's glass around it.
q -f lavfi -i "aevalsrc='(sin(2*PI*1040*t)+0.55*sin(2*PI*1385*t)+0.25*sin(2*PI*2290*t))*exp(-mod(t\,0.05)*55)*lt(mod(t\,6)\,2)*0.4':d=6:s=44100" \
  -af "aecho=0.8:0.4:9|17:0.35|0.2,lowpass=f=5000" -ac 1 "$TMP/ring.wav"
encode ring 1 64
# The town's voice, down a 1961 telephone line: 300 to 3400 Hz, a little grit, line hiss.
for line in N2; do
  q -i "public/audio/voice/$line.mp3" -f lavfi -i "anoisesrc=d=12:c=pink:a=0.03" \
    -filter_complex "[0]apad=pad_dur=0.4,highpass=f=320,lowpass=f=3300,acrusher=bits=11:mix=0.35,volume=1.6[v];[1]bandpass=f=1800:w=2500[h];[v][h]amix=inputs=2:duration=first:normalize=0" \
    -ac 1 "$TMP/phone-$line.wav"
  encode "phone-$line" 1 64
done
# The line goes dead: the receiver slammed on the hook, then the dial tone (350 + 440 Hz).
q -f lavfi -i "aevalsrc='0.9*sin(2*PI*95*t)*exp(-t*40)+0.3*(random(0)-0.5)*exp(-t*60)':d=0.35:s=44100" \
  -f lavfi -i "aevalsrc='0.18*(sin(2*PI*350*t)+sin(2*PI*440*t))':d=3:s=44100" \
  -filter_complex "[1]adelay=500,afade=t=out:st=2.8:d=0.7[d];[0][d]amix=inputs=2:duration=longest:normalize=0,highpass=f=200,lowpass=f=3400" -ac 1 "$TMP/hangup.wav"
encode hangup 1 64

# The telegraph sounder in "The Telegram": a brass clack at irregular intervals, the gaps chosen by
# a hash of the slot number, so it sounds keyed by a hand rather than a machine.
q -f lavfi -i "aevalsrc='0.9*sin(2*PI*1650*t)*exp(-mod(t\,0.075)*160)*gt(mod(sin(floor(t/0.075)*12.9898)*43758.5453\,1)\,0.38)+0.4*(random(0)-0.5)*exp(-mod(t\,0.075)*400)*gt(mod(sin(floor(t/0.075)*12.9898)*43758.5453\,1)\,0.38)':d=7:s=44100" \
  -af "highpass=f=400,lowpass=f=6000,aecho=0.6:0.3:12:0.25" -ac 1 "$TMP/telegraph.wav"
encode telegraph 1 64

# The ending ("The guest of honour"). The jingle again, and this time the resolving note starts:
# 60 ms of the C, then the tape is cut. It never quite arrives.
q -f lavfi -i "aevalsrc='$(ep $E5 0)+$(ep $C5 0.42)+$(ep $G4 0.84)+$(ep $A4 1.4 0.9)+($(ep $C5 2.3 0.9))*lt(t\,2.36)+$(box $E5 0)+$(box $C5 0.42)+$(box $G4 0.84)+$(box $A4 1.4)+$(pad $C3 0 2.3)+$(pad $G3 0 2.3)':d=5" \
  -af "$room,lowpass=f=6500,afade=t=out:st=4:d=1" -ac 1 "$TMP/jingle-almost.wav"
encode jingle-almost 1 96
# Applause from a crowd that isn't there: dense filtered noise, fluttering like many hands, far off.
q -f lavfi -i "anoisesrc=d=7:c=white:a=0.5" \
  -af "highpass=f=700,lowpass=f=4200,tremolo=f=9.3:d=0.7,tremolo=f=13.1:d=0.5,$room,lowpass=f=3000,afade=t=in:d=1.2,afade=t=out:st=4.5:d=2.5" -ac 1 "$TMP/applause.wav"
encode applause 1 64

# The 404's scares. A stinger: a dissonant brass-like stab (a minor second and a tritone over a low
# boom) with a rising metallic screech. A thump on the car roof. Breathing, very close.
q -f lavfi -i "aevalsrc='(0.5*sin(2*PI*55*t)*exp(-t*3)+0.28*(sin(2*PI*311*t)+sin(2*PI*329.6*t)+sin(2*PI*440*t+2*sin(2*PI*5*t)))*exp(-t*1.6)+0.22*sin(2*PI*(900+2600*t)*t)*exp(-t*2.2))*min(1\,t*60)':d=2.4" \
  -af "$room,lowpass=f=7000,afade=t=out:st=1.6:d=0.8" -ac 1 "$TMP/stinger.wav"
encode stinger 1 96
q -f lavfi -i "aevalsrc='(0.9*sin(2*PI*48*t)*exp(-t*18)+0.5*(random(0)-0.5)*exp(-t*40))+0.6*(0.7*sin(2*PI*52*(t-0.33))*exp(-(t-0.33)*22))*gte(t\,0.33)':d=1.2" \
  -af "lowpass=f=900" -ac 1 "$TMP/thump.wav"
encode thump 1 96
q -f lavfi -i "anoisesrc=d=5:c=pink:a=0.6" \
  -af "bandpass=f=900:w=1200,volume='0.15+0.85*pow(abs(sin(PI*t/2.4))\,3)':eval=frame,lowpass=f=2400,afade=t=in:d=0.4,afade=t=out:st=4:d=1" -ac 1 "$TMP/breath.wav"
encode breath 1 64

rm -r "$TMP"
ls -la "$OUT" | awk '{s+=$5; print $5, $9} END {print "total", s}'
