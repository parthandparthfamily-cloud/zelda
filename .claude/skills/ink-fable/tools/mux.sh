#!/usr/bin/env bash
# mux.sh — mux the voiceover (the ONLY audio) onto the picture, loudness-normalised to -14 LUFS, TP -1 dB.
# Two-pass loudnorm (measure, then apply linear gain). No other audio processing. Never cuts or retimes the voice.
# Usage: tools/mux.sh VIDEO.mp4 VOICEOVER OUT.mp4
set -euo pipefail
v=$1; a=$2; out=$3
J=$(ffmpeg -hide_banner -i "$a" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$v" -i "$a" -map 0:v:0 -map 1:a:0 -c:v copy \
  -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -c:a aac -b:a 192k -shortest -movflags +faststart "$out"
vd=$(ffprobe -v error -select_streams v:0 -show_entries stream=duration -of csv=p=0 "$out"); ad=$(ffprobe -v error -select_streams a:0 -show_entries stream=duration -of csv=p=0 "$out")
echo "wrote $out  video ${vd}s  audio ${ad}s"
