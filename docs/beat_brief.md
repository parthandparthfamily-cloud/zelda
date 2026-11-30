# Beat brief — building shots for "the bridge builder" Short (read fully before writing code)

You build ONE beat module of an 81-s vertical Short, in code, in the **ink-fable** style. Everything you need is in
this repo. The style kit (`.claude/skills/ink-fable/`) is the authority on how things look and move. There is no
reference video: compare only against `.claude/skills/ink-fable/ref_stills/` (start with `keyframes/` and `index.md`).

## Read first (in order, skim the long ones)
1. `.claude/skills/ink-fable/FINGERPRINT.md`, `STYLE_GUIDE.md`, `MOTION_GUIDE.md`, `SYNC_GRAMMAR.md`,
   `SHOT_CATALOG.md`, `WIT_PATTERNS.md`, `CRITIQUE.md` (rubric).
2. `docs/shotlist.md` — your shots (rows), what's drawn, camera, transitions, traits.
3. Working examples: `src/beats/b01.js` (S01–S04) and `src/beats/b02.js` (S05). Copy their patterns.
4. `src/cast.js` (characters), `src/props.js` (bridge, crown, tools…), `src/kit.js` (one import for the whole kit).

## Hard rules (never break)
- No audio work of any kind. No speech recognition. Timing comes only from `input/words.json` via `at()/cut()`.
- Deterministic: every frame a pure function of time. No `Math.random`, `Date`, timers, rAF, or state kept between
  frames. Seeded noise only (`mulberry32`, `hash`, `rand01`, `noise1` from kit.js).
- Grammar, never content: all characters/objects original designs built from the kit's rules. Don't recreate
  anything from ref_stills (no long-white-beard teal-robed old man, no turbaned sultan, no dogs/pit).
- Only on-screen text = captions (automatic). Never draw text, numbers, signs, charts, logos.
- **Files you may edit: only the ones named in your task.** Do NOT edit `.claude/skills/**`, `src/timeline.js`,
  `src/kit.js`, `src/cast.js`, `src/props.js`, `index.html`, or other beats. New props / cast variants go inside your
  own beat file (or a new `src/props_bNN.js` you own). Derive cast variants with spread: `{ ...builder, ... }`.

## The module contract
```js
// src/beats/bNN.js
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, P, drawPerson, headAt, ... } from '../kit.js';
import { builder, king, rivalA, rivalB, rivalC, guard } from '../cast.js';
export function beat(words, { at, cut, q }) { ...; return [s1, s2, ...]; }
```
- The FIRST shot's t0 must equal the beat start in `src/timeline.js` BEATS (same expression). Shots are made
  contiguous by the timeline (each shot's t1 = next t0), so just give every shot its t0 and a sensible t1.
- `at('word', after)` = exact, CASE-SENSITIVE word start (pass `after` = a time just before the occurrence you want;
  e.g. `at('falls', 28.5)`). `cut('Word', after)` = 6 frames before it, on the frame grid. Cuts go 6 f before a
  sentence's first word unless the shot list says otherwise. Print words with:
  `python3 -c "import json;[print(w['word'],w['start']) for w in json.load(open('input/words.json'))['words']]"`.
- A shot = `multiKey(t0, t1, layers, keys, { bg, out: { type, dir }, overlay })`.
  - `layers`: `[{ depth, fn: (ctx, lt, info) => {...}, rim?, blur? }]`, drawn back to front in list order.
    depth > 1 = behind (less parallax), < 1 = foreground. Use ≥ 3 depth planes per shot.
    `lt` = local time in the shot (seconds). Draw in world units (1080×1920 design space).
  - `keys`: `[{ t, f: frame(x, y, zoom), e: 'move'|'land'|'punch', frames, drift }]`. **`t` is LOCAL to the shot**
    (subtract the shot's t0!). The move into a key lasts `frames` and ENDS at `t` (land it on the word).
    First key `{ t: 0, f, drift }`. drift = linear creep after the key (`DRIFT.slow/med/fast`, negative = pull).
  - `out` types: hard, whip_h, whip_v, zoom_through, orbit, fg_wipe (draw the wiping body with `fgWipeLayer` in
    both shots — see b01 S01/S02), dark_wipe, action_whip. `dir` ±1.
  - For DOF: `const cam = s.camera; s.camera = (lt, d) => ({ ...cam(lt, d), aperture: 15, focus: 1 });` (see b02).
- Camera math: a layer at depth d, camera (x, y, zoom): screen = 540 + (wx − ex)·z, ex = 540 + (x − 540)/d,
  z = zoom^(1/d)·lens (vertical likewise with 960). At depth 1: screen = 540 + (wx − x)·zoom.
- People: `drawPerson(ctx, spec, pose, seed)`; pose `{ x, y (FEET), s, turn (-1..1), lean, walk (phase cycles),
  head: { expr, look:[x,y], lid, mouth, tilt }, armL/armR: { hand: [dx,dy] from shoulder (local units, reach ≤ 280),
  grip: relaxed|open|fist|point, bend: ±1, ring } }`. `headAt(pose, spec)` gives the head centre (frame faces with
  it). Head local units: shoulders at y≈−379·s above the feet, head ≈ −(470+50·headScale+14)·s.
  `drawHead(ctx, spec, pose, seed)` alone for ECUs (translate + scale yourself). `forearm(...)`, `drawHand(...)`.
- EXPR: neutral weary smug alert shock laugh content stern sceptic ashamed grin. Blink: `blinkLid(on2(lt), [times])`.
  Quoted speech only: `mouth: mouthAt(lt, [[a, b]], 'closed', seed)` (a, b local seconds). Narration = closed mouths.
- Places/props from kit.js: sky, moon, wall, floor, water, ripples, bank (props.js), bridge (props.js), crowd,
  skyline, houses, treeClump, fieldStrip, archWindow, lightShaft, flame, castShadow, doorway, chopBlock, axe,
  spear, purse, stoneBlock, mallet, chisel, ropeBind; light: dayLight + applyMultiply (light cycles), glint, spotlight.
  Shared sets: `executionBank()` / `BLD1` from b01 (the opening composition), `hallBack()` / `hallFloor()` from b02.

## Lessons from the style lock (do these)
- Acting on 2s: quantise character time with `on2(lt)`; camera/light/fire on 1s (plain lt).
- Every shot: frame 0 already moving (drift), 1–2 eased moves landing ON key words, never a still camera.
  Target ~0.84 visual events/s overall: don't add more than ~2 moves per 2 s.
- Frames must be richly drawn: edge density ≥ 0.065. Big empty planes (sky, water, floor) need marks: blocks,
  pebbles/scratches, crowds, trees, houses, ivy, ripples. ≥ 1 solid near-black mass per wide (doorway, arch).
- Hands: whisper = hand upright beside the mouth with the elbow out (`bend: 1`, hand ≈ [-45, -62]); a horizontal
  forearm reads as "holding"; a flat straight-fingered palm reads as waving. Hands at rest ≈ [±70, 215].
- Figures turned 3/4 show the back arm behind the body; check arms don't cross the body oddly.
- Keep DOF blur moderate (aperture ≤ 18); long fully-blurred stretches fail the blur-share metric (≤ 0.14).
- Faces/eyes out of the caption band y 0.75–0.83 H and out of x > 0.85 W (UI). Faces in CUs at y 0.25–0.45 H.
- Night palette: cobalt/royal blue planes, coral-pink stone, one warm mass in front. Rim light: `rim: true` on the
  character layer. Moon with halo in exteriors.
- No overshoot, no shake, no squash/stretch, no dissolves, no fades.

## Workflow (≥ 3 critique rounds)
1. Write the beat. Check it loads: `node -e "import('./src/timeline.js').then(async m=>{const w=JSON.parse(require('fs').readFileSync('input/words.json'));const tl=await m.buildTimeline(w);console.log(tl.shots.map(s=>s.t0.toFixed(2)).join(' '))})"`
   (an error line "beat failed, stubbed: …bNN.js" means YOUR file failed to import — fix it).
2. Stills (use a scratch dir under `/tmp/claude-0/-home-user-zelda/236fdc0a-0027-5c96-9501-135aa8245eb5/scratchpad/<you>/`):
   `node .claude/skills/ink-fable/lib/render.mjs --page index.html --out DIR --stills t1,t2,...` — at each shot's
   start, middle and key-word landing. Look at them (montage with PIL). Compare with ref_stills/keyframes.
3. Fix, re-render; repeat ≥ 3 rounds. Score yourself on CRITIQUE.md.
4. Render your beat range: `node .claude/skills/ink-fable/lib/render.mjs --page index.html --out out/beats/bNN.mp4 --from T0 --to T1 --workers 4`
   (T0/T1 = your beat's start and the next beat's start, exact values from the timeline printout).
5. Measure: `export INKFABLE_CACHE=<scratch>/cache; node .claude/skills/ink-fable/tools/timeline_cuts.mjs src/timeline.js input/words.json <scratch>/cuts.json --from T0 --to T1`
   then `python3 .claude/skills/ink-fable/tools/style_distance.py out/beats/bNN.mp4 --words input/words.json --cuts <scratch>/cuts.json`.
   NOTE: on a partial render the caption/sync metrics use the clip's own time — words.json times are absolute,
   so for sync/caption rows on a beat only trust what makes sense; the drawing/camera/palette/motion rows are valid.
   Aim for edge density ≥ 0.065, stroke width 4.5–9, flow median ≥ 0.2, blur share ≤ 0.14, palette distance < 12.
6. Determinism: `bash .claude/skills/ink-fable/tools/determinism_check.sh index.html "t1,t2,..."` with ~6 times in your range.
7. Report back: file(s) written, each shot's t0 + what it shows, the style_distance rows, your scores, remaining issues,
   and the path of a contact sheet (`python3 .claude/skills/ink-fable/tools/sheets.py contact out/beats/bNN.mp4 <scratch>/bNN_contact --fps 2 --cols 6 --rows 4 --width 200`).
Python deps if missing: `pip install -q opencv-python-headless scipy matplotlib scikit-image scikit-learn`.
