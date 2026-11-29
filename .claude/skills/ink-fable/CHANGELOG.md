# CHANGELOG

## 0.1.0 — initial kit
- Measured the reference (cuts, transitions, drawing rate, camera, easing fits for 25 moves, palette, captions, sync,
  layout, blur, linework) → metrics.json with tolerance bands; style_distance validated 29/29 on a ref slice.
- Docs: FINGERPRINT, STYLE_GUIDE, MOTION_GUIDE, CAPTIONS, SYNC_GRAMMAR, SHOT_CATALOG (23 shots), WIT_PATTERNS, CRITIQUE.
- lib: deterministic seek(t) runtime, 2.5-D camera with DOF and velocity-based motion blur, ink line engine
  calibrated to the measured stroke width (median ≈ 4 px), people rig, env/light, captions, renderer.
- ref_stills (19 MB): contact sheets, 10 every-frame sheets, 36 strips, 25 onion skins, 25 easing plots, 30 keyframes,
  24 full-res crops.

## 0.2.0 — after the motion-match and cold-start tests
- Camera: split `zoom` (dolly, parallax) from `lens` (flat 2-D zoom); held-shot drift now uses `lens`, because the
  reference's drift zooms the whole picture uniformly. Before, background layers drifted at rate/depth.
- Measurement fix: camera_residual adds `scale4` (4-frame baseline) — per-frame registration under-reads sub-pixel
  drifts on clean renders AND on the reference. Corrected reference drift: 4.0 / 7.8 / 11.7 %/s (was 2.6/4.8/8.2).
  `DRIFT` = {0.04, 0.078, 0.117}; metrics band 4.5–12 %/s. Shots keep drifting at the median rate after landings.
- Motion blur: never sampled across a cut (forward difference on a shot's first frame); ≤3 px between samples.
- Whip: `ease.whipIn` k3.2 (sharp by frame 3), whip_h in 7 f / 32% H, ×1.15 push on the way out.
- Drawing: line weight recalibrated (LINE_K 2.0, near-constant screen width); stubble marks fixed in screen size;
  heads taller with larger eyes, an inked bulb nose, nasolabial folds, cheekbone and chin creases; nose tint only on
  the bulb; robe folds/arms with straight sleeve edges; `people.headAt(pose)` to frame faces exactly.
- Captions: font size calibrated with tools/captions.py (4.73% H font → 3.3% H text height).
- tools: style_distance pause metric = share of pauses with ≥1 event; findWord normalises punctuation.
