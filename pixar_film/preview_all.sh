#!/bin/bash
# Render low-res preview stills (one every STEP frames) for a list of shots, in parallel pairs.
B=/opt/blender/blender-4.5.9-linux-x64/blender
OUT=${OUT:-/tmp/claude-0/s/329830331971/scratchpad/prev}
STEP=${STEP:-40}
mkdir -p $OUT/logs
for s in "$@"; do
  xvfb-run -a -s "-screen 0 1280x720x24" $B -b -P render_shot.py -- $s --preview --step $STEP --out $OUT --fmt JPEG > $OUT/logs/s$s.log 2>&1
  grep -E "Traceback|Error|BUILD_DONE|RENDER_DONE" $OUT/logs/s$s.log | grep -v "eevee setting" | head -8
done
