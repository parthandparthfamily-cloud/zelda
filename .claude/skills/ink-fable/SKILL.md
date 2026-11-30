---
name: ink-fable
description: Make a vertical (9:16, 24 fps) YouTube Short entirely in code in the "ink fable" style — flat saturated night-blue/coral ink caricature illustration, a camera that never stops (linear drifts, eased pushes/pulls, whip-pan transitions), pose-to-pose acting on 2s, warm rim light, depth of field, and mustard outlined captions at 0.787 H. Use when given a timestamped script + voiceover and asked for a Short in this style, or to critique/measure a render against it.
---

# ink-fable — code-made Shorts in the ink-fable style

You need: a **timestamped script** (word- or line-level: JSON, SRT, VTT, `[mm:ss.xx] text`) and the **final
voiceover**. Nothing else. Do not look for the original reference video; `ref_stills/` stands in for it.

## Hard rules
1. The only audio is the voiceover. No SFX, music, whooshes, or any added audio. Never cut/stretch/retime the voice;
   only loudness normalisation (−14 LUFS, TP −1 dB) at export (`tools/mux.sh`).
2. No speech recognition of any kind. Timing = the script's timestamps (+ silence/onset detection only to place
   words inside lines, `tools/script_to_words.py`).
3. The voice sets the timing; the picture follows `words.json`.
4. Deterministic render: `window.seek(t)` paints frame t; no CSS transitions, timers or rAF in render mode; seeded
   noise only (`lib/rng.js`, never `Math.random`); secondary motion in closed form. Same input → identical output.
5. Grammar, never content: all characters/objects are original designs built from STYLE_GUIDE rules.
6. Keep `docs/PROGRESS.md` current after every step.

## Read first (in this order)
`FINGERPRINT.md` (what must be visible) → `STYLE_GUIDE.md` (drawing) → `MOTION_GUIDE.md` (animation) →
`CAPTIONS.md` → `SYNC_GRAMMAR.md` → `SHOT_CATALOG.md` → `WIT_PATTERNS.md` → `CRITIQUE.md`. `metrics.json` holds every
measured number with its tolerance band. `ref_stills/index.md` lists the reference sheets.

## Pipeline
1. **Probe inputs** (ffprobe; script format). Voiceover > 3:00 → ask the user before building.
2. **Word grid**: `python3 tools/script_to_words.py input/script.* --audio input/voiceover.* --out input/words.json`.
   Word-level timings are kept exactly; line-level gets syllable-weighted, onset-snapped words marked `estimated`.
   If it prints WARNING (last word far from audio end, words in long silences) → stop and ask.
3. **Shot list** `docs/shotlist.md`: beats of 5–15 s at natural breaks; per shot: time range, words, catalog ID,
   what's drawn, exact caption, entry/exit (transition type), main move + its ease. Follow SYNC_GRAMMAR rates
   (0.84 events/s, cut ≈ 6 f before sentence starts, events in pauses, key-word landings). Assign every FINGERPRINT
   trait to at least one shot. Hook per SYNC_GRAMMAR; ending = SC21.
4. **Project**: copy `template/` to the project root. `src/timeline.js` = the global timeline; `src/beats/bNN.js`
   = one module per beat returning shots `{t0,t1,camera,draw,out:{type,dir}}` built with `lib/shots.js`.
   Captions: `scheduleCaptions(chunkWords(words))`. Characters: `lib/people.js` (`drawPerson`, `drawHead`, `EXPR`,
   `blinkLid`, `mouthAt`), places: `lib/env.js`, light: `lib/light.js`, camera: `lib/camera.js`.
5. **Style lock**: build and render the first 8–10 s; run the critique loop until every score ≥ 8.
6. **Beats**: for each beat — build → stills at each shot start (`render.mjs --stills`) → critique loop (≥ 3 rounds)
   → render the beat (`--from/--to`) → log → PROGRESS.md.
7. **Assemble**: `tools/concat.sh out/video.mp4 out/beats/*.mp4`; `tools/mux.sh out/video.mp4 input/voiceover.* out/final.mp4`;
   check lengths and sync at start/middle/end; full-video pass (contact sheet, phone test, 10 sync checks, full
   style_distance, loop check by playing it twice).

## lib/ (ES modules, run in Chromium via Playwright)
| module | what |
|---|---|
| `runtime.js` | `install(timeline, {base})` → `window.seek(t)`, fonts, compositing, motion blur from camera velocity, transitions, captions |
| `render.mjs` | `node lib/render.mjs --page index.html --out out.mp4 [--from s --to s] [--workers 4] [--stills t1,t2 --out dir]` — identical x264 settings for every segment |
| `stage.js` | 2.5-D camera (`cam`), layers by depth with parallax and depth-of-field blur (`Painter.layer(depth, fn, {blur, rim, alpha})`), rim light, `TRANSITIONS` |
| `camera.js` | `frame`, `drift`, `keyed` (eased moves landing on key times), `rackFocus`, `DRIFT` rates |
| `shots.js` | SHOT_CATALOG builders (`heldDrift`, `punchIn`, `landPush`, `pullReveal`, `multiKey`, `ots`, `rackShot`, `galleryTruck`, `trackWalk`, `topDown`, `endingWalk`, …) |
| `ease.js` | fitted curves by use: `ease.drift/move/punch/land/whipOut/whipIn/lift/reach/turn/enter/snap/smearSwing`, closed-form `spring`/`track` (critically damped only) |
| `timing.js` | `FPS`, `frameOf`, `on2/on3` drawing-rate quantising, word helpers |
| `ink.js` | `inkLine`, `shape`, `line`, `wrinkles`, `stubble`, `hairStrokes`, `crack`, `blocks`, `straw`, `dashed`, `tufted` |
| `people.js` | parametric original characters, expressions, blink, lip-flap, 2-bone IK arms, hands |
| `animals.js` | parametric original quadrupeds (`drawHorse`, `drawElephant`, `drawOx`: side + front views, closed-form walk/trot with planted hooves, saddle/rider/harness/howdah/tusks/horns, returns anchors) and `drawWagon` (rolling spoked wheels, load callback) |
| `env.js` / `light.js` / `palette.js` | places, crowds, moon, torches, windows, shafts, shadows; day cycles, glints, spotlight; measured palette |
| `captions.js` | chunker, scheduler, renderer exactly per CAPTIONS.md |
| `rng.js` | mulberry32, hash, value noise |

## tools/ (Python 3 + ffmpeg; usage in each file header)
Measurement: `frame_stats.py`, `cuts.py`, `camera_residual.py`, `camera.py`, `drawing_rate.py`, `easing_study.py` +
`ease_fit.py`, `palette.py`, `captions.py`, `motion_sync.py`, `layout.py`, `hook_loop_blur.py`, `linework.py`.
Review: `style_distance.py` (all of the above vs metrics.json bands), `style_diff.py`, `phone_test.py`,
`sync_sheet.py`, `sheets.py` (contact / frames / shots / strip / onion), `cut_boundaries.py`.
Pipeline: `script_to_words.py`, `concat.sh`, `mux.sh`, `timeline_cuts.mjs` (exact cut list → `style_distance.py --cuts`). Cache dir for decoded video: `$INKFABLE_CACHE`.

## Review gate
A render passes when every CRITIQUE score is ≥ 8 and every `style_distance.py` metric is inside its band. Log every
round in `docs/review_log.md`. When a fix teaches a general rule, add it to the kit and `CHANGELOG.md`.
