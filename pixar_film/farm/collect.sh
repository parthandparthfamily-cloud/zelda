#!/bin/bash
# Gather rendered segments from every render/wNN branch into pixar_film/segments/.
# Later workers win (w16 re-renders shot 0 with the final dusk lighting, etc.).
set -u
cd "$(dirname "$0")/.."
mkdir -p segments
branches=$(git ls-remote origin 'refs/heads/render/*' | awk '{print $2}' | sed 's#refs/heads/##' | sort -V)
for b in $branches; do
  ref="refs/farm/collect/$b"
  git fetch -q origin "+refs/heads/$b:$ref" || continue
  for f in $(git ls-tree --full-tree --name-only "$ref" pixar_film/segments/ 2>/dev/null); do
    git show "$ref:$f" > "segments/$(basename "$f")"
    echo "$b -> $(basename "$f")"
  done
done
echo "have: $(ls segments | grep -vc _p) full segments / 38 (+ $(ls segments | grep -c _p) parts)"
for i in $(seq 0 37); do
  [ -f "$(printf segments/seg%02d.mp4 $i)" ] && continue
  p=$(ls $(printf segments/seg%02d_p $i)*.mp4 2>/dev/null | xargs -n1 basename 2>/dev/null | tr '\n' ' ')
  echo "missing seg $i ${p:+(parts: $p)}"
done
