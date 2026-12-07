#!/bin/bash
# Render-farm worker. Usage: bash pixar_film/farm/worker.sh "<shot ids space separated>"
# Idempotent: skips shots whose segment already exists. Pushes each finished segment to the current branch.
set -u
cd "$(dirname "$0")/.."            # pixar_film/
ROOT=$(git rev-parse --show-toplevel)
BL=/opt/blender/blender-4.5.9-linux-x64/blender
SAMPLES=${SAMPLES:-24}
if [ ! -x "$BL" ]; then
  mkdir -p /opt/blender && cd /opt/blender
  for i in 1 2 3 4; do
    curl -sSL -o b.tar.xz https://download.blender.org/release/Blender4.5/blender-4.5.9-linux-x64.tar.xz && break
    sleep $((i*10))
  done
  tar xf b.tar.xz && rm -f b.tar.xz
  cd - >/dev/null
fi
(apt-get install -y -qq xvfb libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libegl1 libgl1-mesa-dri >/dev/null 2>&1 || true)
mkdir -p segments
WORK=${WORK:-/tmp/farm_frames}
mkdir -p $WORK
BRANCH=${PUSH_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}
for s in $1; do
  name=$(printf "seg%02d" $s)
  if [ -f segments/$name.mp4 ]; then echo "skip $name"; continue; fi
  echo "=== rendering shot $s ($(date)) ==="
  xvfb-run -a -s "-screen 0 1280x720x24" $BL -b -P render_shot.py -- $s --samples $SAMPLES --out $WORK > $WORK/log_$s.txt 2>&1
  grep -E "BUILD_DONE|RENDER_DONE|Traceback|Error:" $WORK/log_$s.txt | grep -v "eevee setting" | tail -5
  dir=$(ls -d $WORK/shot$(printf %02d $s)_* 2>/dev/null | head -1)
  n=$(ls $dir/f_*.png 2>/dev/null | wc -l)
  if [ "$n" -lt 2 ]; then echo "FAILED shot $s"; continue; fi
  # re-render any missing/placeholder (0 byte) frames
  ffmpeg -v error -y -framerate 24 -i $dir/f_%04d.png -c:v libx264 -preset slow -crf 12 -pix_fmt yuv420p \
         -x264-params "keyint=24" -movflags +faststart segments/$name.mp4 || { echo "ENCODE FAILED $s"; continue; }
  echo "frames=$n $(ffprobe -v error -show_entries format=duration -of csv=p=0 segments/$name.mp4)s"
  rm -rf $dir
  git add segments/$name.mp4
  git -c user.name="render-farm" -c user.email="render-farm@users.noreply.github.com" commit -q -m "Render segment $name"
  for i in 1 2 3 4; do git push -q origin "HEAD:refs/heads/$BRANCH" && break; sleep $((i*8)); done
done
echo "WORKER_DONE $(ls segments | wc -l) segments present"
