# CHANGELOG

## 0.7.0 — animals + SC24 PROCESSION (built for a script with an army crossing; reviewed before entry)
- New `lib/animals.js`: parametric quadruped rig — `drawHorse`, `drawElephant`, `drawOx` (side + front views,
  walk/trot gaits in closed form from a phase, planted feet via `strideOf`, secondary motion by phase lag, riders
  via a clipped `rider` callback, saddle/harness/howdah/yoke), `drawWagon` (rolling spoked wheels, load callback),
  `hitchOf`; every draw returns anchors (saddle, head, feet, hitch).
- New shot SC24 PROCESSION (`shots.procession` + `shots.column`): a column crossing frame on 2s while the camera
  trucks against it; one framing per counted item; the next unit's nearest body wipes the lens to carry the cut.
- Review: horse/elephant/ox read at a glance; 8-drawing walk strips planted; procession wipe covers 80–90% of the
  frame at the cut; deterministic in both render orders.

## 0.6.1 — figure pass (after the first style-lock gate)
- Moustache `walrus` rebuilt: a smooth lobed mass with a darker underside + 12 overlapping tapered locks with strand
  lines (was a jagged tufted slab that read as a paper cut-out).
- Sleeves: puffed upper sleeve, a fan of elbow creases, an upper-sleeve fold, a darker turned-back cuff band with
  stitches (were plain tubes).
- Robes: drape folds from the collar toward the armpits, armpit pulls, dashed shoulder seams, a hem band with
  stitches, coarse weave ticks, optional `body.patches` (mends); hair-thin hatching cut to ~8 clean folds.
- Fur mantle: scalloped hanging lobes, a shaded under-band, fur clumps per lobe, small scattered ermine tails
  (a regular arc of tails reads as a face).
- Rule learned: whisper = hand raised upright beside the mouth with the elbow OUT (`bend: 1`, hand ≈ [-45, -62]
  from the shoulder); a horizontal forearm reads as "holding", a straight-fingered palm reads as waving.

## 0.6.0 — first real script (word-level, no punctuation, 81 s)
- **Bug: 2-point strokes rendered invisible.** `inkLine`/`smooth` gave a 2-vertex open line zero width (both ends taper
  to 0). Every straight `line()` — torch poles, wall/block vertical joints, chips, crack branches — was missing. Fixed
  (subdivided); walls now show their joints. `LINE_K` recalibrated 1.7 → 2.3 (mean stroke back in band).
- Sentence starts for scripts without punctuation: a capitalised word after a > 0.2 s pause (script_to_words.py
  writes `sentence_start`; motion_sync.py and `timing.sentenceStarts` read the flags — one rule everywhere).
- Captions: chunks never run across a sentence start; a ≤ 3-char tail word ("it") is never stranded alone (+2 chars
  allowed); `scheduleCaptions(chunks, {duration})` keeps the last 3 frames caption-free.
- motion_sync.py: partial renders only count the words inside the video (pause metric was wrong on openings).
- New `tools/timeline_cuts.mjs`: a project's exact cut list for `style_distance.py --cuts`.
- people: `spec.sclera` (yellow antagonist eyes), `moustacheScale`, moustache `walrus`, `body.apron`, `body.mantle`
  (fur collar), `spec.handScale` (default 0.8, was 0.62 — big hands); robes carry ~15 bolder folds instead of 34+16
  hair-thin strokes (they read as hatching and pulled the stroke width below band).
- env: `water` (ripple rows, moon reflection), `ripples`, `treeClump`, `fieldStrip`, `houses` (distances need marks).
- shots: `fgWipeLayer` — the blurred foreground body that carries an fg_wipe cut (out/in halves).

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

## 0.3.0 — drawing upgrade + determinism fixes
- **Determinism (rule 5) bugs found and fixed**: (1) pooled canvases kept `globalCompositeOperation`/filter state
  between frames (rim light silently vanished after its first use and output depended on render order); every
  buffer is now fully reset on use. (2) motion-blur copies left frame edges undefined (previous frame showed
  through); the unshifted composite is drawn first. New `tools/determinism_check.sh` renders the same times in two
  orders and compares checksums — run it on every project page.
- Faces: age-scaled line pass (concentric eye rings, stacked dashed bags, mouth brackets, cheek crepe dashes, temple
  lines, glabella creases), screen-sized pores, stroke-built temple hair, denser beards with a dark lower edge,
  irregular beard tufts, goatee starts at the mouth, moustache curls as filled crescents, wrapped tall turban.
- Bodies: sleeves are one continuous belled shape with a dark cuff opening, fold lines in the cloth's darker shade,
  elbow fold; robes get shade-colour folds, a V-neck collar and hem dashes; flat wrapped sash with a narrow tail.
- Walls: speckle/scratch texture, bolder joints (shade 0.62) and dark forking cracks (shade 0.30), blocks ~300 u.
- Rim light stronger (4.2 px line, 16 px halo).

## 0.4.0 — cold-start reaches 29/29 metrics
- Camera: drift is half dolly (DRIFT_DOLLY 0.5) — the ref's camera is perspective; with ≥3 depth planes per shot the
  drawn-motion-on-1s share matches (2s share 0.47, ref 0.31, band ≤0.5).
- Motion blur is now TRANSITION-ONLY (plus opt-in `blur: true` on a camera for fast trucks): the ref never blurs
  ordinary pushes/pulls/reveals (65% of its blurred frames are in transitions, the rest are DOF/rack focus).
- Pacing rule made explicit: ~half of all frames are inside an eased move (ref share_move 0.53); reveals/cranes
  run 20–40 f (p90 40), each phrase gets its own move; flow speed then matches (0.35 vs 0.39 %H/f).
- Ink masses: the ref keeps 3–4% of the frame as solid near-black (hair, moustaches, doorways, pit interiors, mouths,
  cuff openings) → `env.doorway`, plank joints in ink, cracks near-black, minimum on-screen line 2.4 px.
- Figures: head scale 0.8 (head ≈ 1/6.5 of height), taller body, sloped shoulders, 16 thin ink robe folds;
  `headAt(pose, spec)`; `forearm()` for close-up hands; props `woodPlanks`, `dough`; floor scratches.
- tools: linework.py → `mean_width_px` (ink area / skeleton length, continuous) sampled at 1080 w; ref = 6.26 px.

## 0.4.1 — anatomy pass
- Skull outline with crown, temple dip, cheekbone bulge, jaw corner and jowl (no more round "plate"); jowl and temple
  lines; a narrow neck (~½ head width) with tendon lines; the robe neckline opening shows skin.

## 0.5.1
- `hat.draw(ctx, rx, ry, fx, seed)` callback for project-specific headwear drawn in head-local units.

## 0.5.0 — cold-start passes the review gate (30/30 metrics, all scores ≥ 8)
- New metric `drawing_detail.edge_density_median` (ref 0.081, band 0.06–0.12) in metrics.json + style_distance: it
  exposed that renders were at 0.033 — under half the reference's drawing richness — while every other metric passed.
- env: walls default to ~130-u blocks (CU backdrops pass `block: 240–300`), darker joints, speckle + chip strokes,
  `cracks` option; `crowd()` rewritten (6+ rows, small varied figures, rows hazed toward the wall colour, faces with
  eye dots); `skyline()` (crenellated wall + towers with dark slits); floors: dense two-tone straw, scratches, `cracks`;
  `mixHex()`.
- people: `clothTexture()` — flat shade side + long grouped fold strokes on robes and sleeves; face marks follow the
  face's curvature; **face detail scales with on-screen size** (DK up to 1.6×); all face marks clipped to the skull;
  thin face contour (w 2.0); smaller deep-set eyes with a socket crease; long continuous forehead wrinkles; a large
  flat lilac stubble area over jaw, cheeks and upper lip; cheek/jowl shade masses; hand tendons, knuckles, vein;
  neck proportional to build, shaded under the jaw, under a robe-coloured collar band.
- props: dough with shade side and fold marks; wood planks with denser grain.
