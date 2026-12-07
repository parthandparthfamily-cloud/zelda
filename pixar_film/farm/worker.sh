#!/bin/bash
# Render-farm worker. Usage: bash pixar_film/farm/worker.sh "<shot ids space separated>"
# Idempotent: skips shots whose segment already exists; resumes partially rendered shots.
# Pushes each finished segment to $PUSH_BRANCH (default: current branch).
# Optional FRAMES=a-b renders only that frame range of a single shot and pushes it as a part
# (segments/segNN_pAAAA.mp4); assemble.sh joins parts when the full segment is absent.
set -u
cd "$(dirname "$0")/.."            # pixar_film/
BL=/opt/blender/blender-4.5.9-linux-x64/blender
SAMPLES=${SAMPLES:-24}
if [ ! -x "$BL" ]; then
  mkdir -p /opt/blender
  for i in 1 2 3 4 5; do
    curl -sSL -o /opt/blender/b.tar.xz https://download.blender.org/release/Blender4.5/blender-4.5.9-linux-x64.tar.xz && \
      tar xf /opt/blender/b.tar.xz -C /opt/blender && break
    sleep $((i*10))
  done
  rm -f /opt/blender/b.tar.xz
fi
if ! command -v xvfb-run >/dev/null || ! command -v ffmpeg >/dev/null; then
  (apt-get update -qq >/dev/null 2>&1; apt-get install -y -qq xvfb ffmpeg libxi6 libxxf86vm1 libxfixes3 libxrender1 \
     libxkbcommon0 libsm6 libegl1 libgl1-mesa-dri >/dev/null 2>&1 || true)
fi
"$BL" --version | head -1 || { echo "BLENDER MISSING"; exit 1; }
mkdir -p segments
WORK=${WORK:-/tmp/farm_frames}
mkdir -p $WORK
BRANCH=${PUSH_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}
FRAMES=${FRAMES:-}
for s in $1; do
  name=$(printf "seg%02d" $s)
  RANGE=""
  if [ -n "$FRAMES" ]; then
    fa=${FRAMES%-*}; fb=${FRAMES#*-}
    name=$(printf "seg%02d_p%04d" $s $fa)
    RANGE="--frames $FRAMES"
  fi
  if [ -f segments/$name.mp4 ]; then echo "skip $name"; continue; fi
  ok=0
  for attempt in 1 2 3; do
    echo "=== rendering shot $s attempt $attempt ($(date)) ==="
    # drop placeholders left by an interrupted run so they get rendered again
    find $WORK -name 'f_*.png' -size 0 -delete 2>/dev/null
    xvfb-run -a -s "-screen 0 1280x720x24" $BL -b -P render_shot.py -- $s --samples $SAMPLES $RANGE --out $WORK > $WORK/log_$s.txt 2>&1
    grep -E "BUILD_DONE|RENDER_DONE|Traceback|Error:" $WORK/log_$s.txt | grep -v "eevee setting" | tail -5
    dir=$(ls -d $WORK/shot$(printf %02d $s)_* 2>/dev/null | head -1)
    want=$(grep -oE "BUILD_DONE \S+ N=[0-9]+" $WORK/log_$s.txt | grep -oE "[0-9]+$")
    n=$(find "$dir" -name 'f_*.png' -size +0 2>/dev/null | wc -l)
    if [ -n "$FRAMES" ] && [ -n "$want" ]; then
      [ "$fb" -gt "$want" ] && fb=$want
      want=$((fb - fa + 1))
      n=0; for ((k=fa; k<=fb; k++)); do [ -s "$(printf "$dir/f_%04d.png" $k)" ] && n=$((n+1)); done
    fi
    echo "frames $n / ${want:-?}"
    if [ -n "$want" ] && [ "$n" -ge "$want" ]; then ok=1; break; fi
  done
  if [ $ok -ne 1 ]; then echo "FAILED shot $s"; continue; fi
  START=1; [ -n "$FRAMES" ] && START=$fa
  ffmpeg -v error -y -framerate 24 -start_number $START -i $dir/f_%04d.png -frames:v $n -c:v libx264 -preset slow -crf 12 -pix_fmt yuv420p \
         -x264-params "keyint=24" -movflags +faststart segments/$name.mp4 || { echo "ENCODE FAILED $s"; continue; }
  echo "SEGMENT_OK $name frames=$n $(ffprobe -v error -show_entries format=duration -of csv=p=0 segments/$name.mp4)s"
  [ -z "$FRAMES" ] && rm -rf $dir
  git add -f segments/$name.mp4
  git -c user.name="render-farm" -c user.email="render-farm@users.noreply.github.com" commit -q -m "Render segment $name"
  for i in 1 2 3 4 5; do git push -q origin "HEAD:refs/heads/$BRANCH" && break; sleep $((i*8)); done
done
echo "WORKER_DONE $(ls segments | wc -l) segments present"
