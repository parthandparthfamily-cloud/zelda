#!/usr/bin/env bash
# concat.sh — losslessly concatenate beat renders (all encoded by lib/render.mjs with identical settings).
# Usage: tools/concat.sh OUT.mp4 beat1.mp4 beat2.mp4 ...
set -euo pipefail
out=$1; shift; list=$(mktemp); for f in "$@"; do echo "file '$(realpath "$f")'" >> "$list"; done
ffmpeg -v error -y -f concat -safe 0 -i "$list" -c copy "$out"; rm -f "$list"; echo "wrote $out"
