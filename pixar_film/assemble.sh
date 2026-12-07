#!/bin/bash
# Concatenate all segments in order and mux with the voiceover (+ ambience if present).
set -e
cd "$(dirname "$0")"
OUT=${OUT:-final}
mkdir -p $OUT
rm -f $OUT/list.txt
for i in $(seq 0 37); do
  f=$(printf "segments/seg%02d.mp4" $i)
  if [ -f "$f" ]; then
    echo "file '$(pwd)/$f'" >> $OUT/list.txt
  else
    parts=$(ls $(printf "segments/seg%02d_p" $i)*.mp4 2>/dev/null | sort)
    [ -n "$parts" ] || { echo "missing $f"; exit 1; }
    for p in $parts; do echo "file '$(pwd)/$p'" >> $OUT/list.txt; done
  fi
done
ffmpeg -v error -y -f concat -safe 0 -i $OUT/list.txt -c copy $OUT/video_only.mp4
AUD=data/voiceover.mp3
[ -f data/mix.wav ] && AUD=data/mix.wav
ffmpeg -v error -y -i $OUT/video_only.mp4 -i $AUD -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -af "apad" -shortest \
       -movflags +faststart $OUT/bhangarh_pixar_short.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,codec_name -of compact $OUT/bhangarh_pixar_short.mp4
# smaller copy for sharing / committing (YouTube re-encodes anyway)
ffmpeg -v error -y -i $OUT/bhangarh_pixar_short.mp4 -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a copy \
       -movflags +faststart $OUT/bhangarh_pixar_short_web.mp4
ls -la $OUT
