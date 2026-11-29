#!/usr/bin/env bash
# determinism_check.sh — rule 5 check: render the same times in two different ORDERS and compare checksums.
# Any difference means state leaks between frames (pooled canvases, globals, caches keyed on call order).
# Usage: tools/determinism_check.sh path/to/index.html "t1,t2,t3"   (run from the repo root)
set -euo pipefail
page=$1; times=$2; K=$(dirname "$0")/..; tmp=$(mktemp -d)
rev=$(echo "$times" | tr ',' '\n' | tac | paste -sd,)
node "$K/lib/render.mjs" --page "$page" --out "$tmp/a" --stills "$times" >/dev/null 2>&1
node "$K/lib/render.mjs" --page "$page" --out "$tmp/b" --stills "$rev" >/dev/null 2>&1
fail=0; for f in "$tmp"/a/*.png; do b="$tmp/b/$(basename "$f")"; if ! cmp -s "$f" "$b"; then echo "DIFF $(basename "$f")"; fail=1; fi; done
[ $fail = 0 ] && echo "deterministic: $(ls "$tmp/a" | wc -l) frames identical in both orders"; rm -rf "$tmp"; exit $fail
