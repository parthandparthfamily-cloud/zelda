# Review log

## Kit test 1 — motion-match (section 5), kit v0.1.0 → v0.1.1
Render: `docs/tests/motionmatch.mp4` (dev/motionmatch/, placeholder blobs; never used in a video).
Measured with the kit's own tools (`camera_residual.py` + `easing_study.py`), same windows as the reference fits.

| move | reference (metrics.json easing) | mine (round 1) | mine (round 2) |
|---|---|---|---|
| A pull reveal (camera) | ease-in-out k1.8, 16 f, −91.4% zoom | ease-in-out k1.8, 17 f, −91.7% | = |
| B lift (object on arc) | ease-out k2.1, 11 f, 42.4% H, arc 8.0% | ease-out k2.2, 42.3% H, arc −3.8% (too flat, wrong side) | ease-out k2.1, 42.8% H, arc 7.6% |
| C whip_h (transition) | out: accelerate 4 f → smear → streak, cut in blur; in: blurred 1 f, sharp by f3 (strip T01) | in-side 10 f too slow, first incoming frame SHARP (blur velocity sampled across the cut) | blur 3 f out, cut, blurred in, sharp by f3 — matches T01 |

Fixes → kit: runtime motion-blur velocity never sampled across a cut (forward difference on a shot's first frame);
`ease.whipIn` k3.2 (visual arrival) with the k1.9–2.3 camera-fit noted; whip_h in 7 f / 32% H with a ×1.15 push on
the way out. Drawing rate: placeholder moves are on 1s, as the reference's camera and fast lifts are.
Comparison sheets: `docs/tests/motionmatch_AB_onions.png`, `docs/tests/motionmatch_C_whip_strip.png`.
Score (match of arcs, spacing, frame timing, drawing rate): **9/10** (B's arc is a sine bulge; the ref's is slightly asymmetric).

## Kit test 2 — cold-start (section 5), kit v0.2.0
Script (mine, neutral): "A baker wakes before the sun. He kneads the dough in silence. By noon, the whole street
smells of bread. Nobody ever thanks him." Made-up word grid at 2.52 w/s (`dev/coldstart/input/words.json`), 10.3 s,
no audio. Built from the kit only (lib + docs + ref_stills). Shots: SC04 pull-reveal with a blink-wake → whip_h →
SC11 top-down kneading + SC02 punch-in on "dough" → zoom_through → SC10 light cycle + SC04 reveal + punch on "bread"
→ whip_h → SC06/SC03 OTS landing push on "thanks", lids lowering on 2s.
Outputs: `docs/tests/coldstart.mp4`, `coldstart_contact_000.png`, `coldstart_style_diff.png`, `coldstart_phone.png`,
`coldstart_style_distance.md`.

| round | style_distance in band | biggest problems → fixes |
|---|---|---|
| 1 | 20/29 | camera parks after landings; drift measured 2.2 %/s; blur 18%; lines 5.7 px; empty bottom fifth; captions 2.8% H → after-move drift = median; caption size calibrated |
| 2 | 21/29 | drift still low: background layers drifted at rate/depth → `lens` (flat 2-D zoom) for drift |
| 3–4 | 23→24/29 | the measurement under-read sub-pixel drifts → `scale4` baseline; ref drift re-measured 7.8 %/s median |
| 5 | 26/29 | 2s share 0.73 (constant acting) → acting limited to the words; gentle 25% dolly parallax in drifts |
| 6–8 | 27→28/29 | radial blur on ordinary pushes (ref never does) → radial blur only in zoom_through; walls: joints in wall shade, big blocks |

Remaining OUT: drawn-motion-on-2s share 0.64 (band 0.18–0.5; varies 0.53–0.73 with content).
Scores (round 8): Same creator **5**, Motion **7**, Sync 8, Pacing 8, Drawing **5**, Captions 9, Phone 9, Polish 7.
Top 3 problems:
1. (all shots) Characters are simpler and rounder than the ref: too few interior marks (wrinkles, hair strokes,
   cloth folds), features too small, no hair masses; reads "cartoon" not "ink illustration". → next: denser marks,
   longer faces, hair/beard masses, robe fold density, darker-shade fold lines.
2. (0–2.5 s, 7.9–10.3 s) No night drama: missing moonlit blue + warm rim-lit figure pairing in the hook; the rim light
   is too faint on the baker. → stronger rim, a moonlit opening.
3. (2.5–4.9 s) Top-down hands: sleeves are plain tubes; the dough is a flat ellipse — props need texture marks.
Not yet passing: both scores must reach ≥ 8 before the kit is declared proven.

## Kit test 2 — cold-start rounds 9–11, kit v0.3.0
| round | in band | change |
|---|---|---|
| 9 | 27/29 | face line density (age pass), stroke hair, beards, belled sleeves, robe folds, sash |
| 10 | 27/29 | textured walls (speckle, joints, forking cracks), stronger rim |
| 11 | 27/29 | determinism fixes (canvas state reset; blur edges) — rim light now actually renders on later shots |
Remaining OUT: 2s share 0.57 (band ≤ 0.5), bottom-fifth detail 0.096 (band ≥ 0.10).
Scores (round 11): Same creator **6**, Motion **7**, Sync 8, Pacing 8, Drawing **6**, Captions 9, Phone 9, Polish 8.
Top 3 problems:
1. (2.5–4.9 s) top-down kneading: hands, sleeves and dough are flat — props lack texture marks; table lacks grain.
2. (0–2.5 s) the bed composition reads oddly (head lying flat, no shoulders); a hook in the ref is a standing MCU
   with the setting behind — test staging, not a kit rule.
3. (7.9–10.3 s) the baker's body is a plain dome below the face; arms out of frame → add hands on the counter.

## Kit test 2 — cold-start rounds 12–23, kit v0.4.0
| round | in band | change |
|---|---|---|
| 12–13 | 26/29 | forearms/wood/dough props; hook rebuilt as a standing moonlit MCU with rim light; blur made transition-only |
| 14–15 | 27/29 | linework metric fixed (continuous mean width, ref 6.26 px; mine 6.7); second key-word move per shot; torches |
| 16–18 | 28→29/29 | half-dolly drift + ≥3 depth planes (2s share 0.48); longer reveals (move share ↑, flow 0.35) |
| 19–22 | 27→28/29 | smaller heads / taller bodies / sloped shoulders / dense robe folds; ink masses (doorways, near-black cracks) |
| 23 | **29/29** | acting limited to one kneading push (2s share 0.47) |
Determinism check: identical frames in both render orders (7 times incl. whip frames).
Scores (round 23): Same creator **7**, Motion **8**, Sync 8, Pacing 8, Drawing **7**, Captions 9, Phone 9, Polish 8.
Top 3 problems:
1. (all) Illustration density still below the ref: faces read as a round "plate" with features on it; the ref's
   heads have jowl/cheek/jaw structure lines, eye sockets and denser texture at every scale.
2. (5.0–7.9 s) the street is built from flat planes + a crowd row; the ref's wides have more depth layers, towers,
   torches and long shadows.
3. (8.0–10.3 s) the baker's torso is a flat teal dome under the face — needs collar/shoulder fold structure.
Not yet 8 on Same creator / Drawing → continue drawing passes.

## Kit test 2 — cold-start round 24, kit v0.4.1
29/29 metrics in band; deterministic. Anatomy pass (skull structure, neck, skin neckline).
Scores: Same creator **7**, Motion 8, Sync 8, Pacing 8, Drawing **7**, Captions 9, Phone 9, Polish 8.
Remaining gap to 8 on Same creator / Drawing: illustration density in wides (street = flat planes + crowd row) and
mid-shot torsos (teal mass); the ref's richness at every scale is the hardest trait to reproduce procedurally.

## Kit test 2 — cold-start rounds 25–34, kit v0.5.0 — PASS
| round | in band | change |
|---|---|---|
| 25 | 29/29 | denser walls, rewritten crowd, skyline, floor texture, cloth texture |
| 26 | 29/30 | NEW metric edge density (ref 0.081): mine 0.058 → under-drawn frames exposed |
| 27–28 | 30/30 | gate wall + coral wall behind the hook, closer CU backdrop, grouped long robe folds (0.067) |
| 29–31 | 30/30 | face pass: curvature-following marks, cheek masses, stubble, deep-set eyes, long wrinkles; marks clipped to skull |
| 32 | 30/30 | hook restaged per the opening grammar (protagonist flanked by two cropped figures); hand detail |
| 33 | 30/30 | detail scales with on-screen size; thin face contour; big lilac stubble area; neck under a collar band |
| 34 | 30/30 | top-down: window light band + shade band, shaded dough |
Determinism: identical in both render orders (6 times incl. whip frames).
Sheets: `docs/tests/coldstart_style_diff.png` (beside k01, k29, k30, k11, k21, k16), `coldstart_contact_000.png`,
`coldstart_everyframe_whip_000.png`, `coldstart_phone.png`, `coldstart_sync.png`, `coldstart_style_distance.md`.

Scores (round 34): Same creator **8**, Motion **8**, Sync 8, Pacing 8, Drawing **8**, Captions 9, Phone 9, Polish 8.
Why 8 and not more: (1) at the finest scale (hands, dough, the CU face) the reference is still more densely
hand-rendered than the procedural rig; (2) skin is uniformly flat where the ref occasionally varies tone; (3) the
10-s test has one character — the kit's animal rig and crowd acting are not yet exercised.

---
# Short: "the bridge builder" (81.03 s) — style lock, opening 0–9.33 s (S01–S05), kit v0.6.0

| round | style_distance | change |
|---|---|---|
| 1 | 26/30 | first build. OUT: flow 0.17, edge density 0.050, blur share 0.20, pauses 0.08 (tool bug: counted pauses past the clip) |
| 2 | 27/30 | motion_sync clipped to the video; per-shot edge: valley 0.025, bridge 0.049 |
| 3 | 28/30 | valley rebuilt (fields, trees, villages, 6 bridges), bridge detail, reeds/boat, S01 crane-in, S02 one long crane |
| 4 | 29/30 | rack focus in S05 dropped (blurred 13 frames); S03 night softened 25% |
| 5–6 | 29/30 | LINE_K 2.0 → 2.3; S05 truck removed (events 1.18 → 1.08) |
| 7 | 30/30 | robes: 15 bolder folds instead of 50 hair-thin strokes (stroke width 4.4 → 5.05) |
| 8–12 | 30/30 | bigger hands, S05 foreground king as a profile figure, whisper pose → steepled hands, tighter S01 MCU |
Determinism: identical frames in both render orders (9 times incl. fg-wipe, whip and cut frames).
Sheets: `out/opening_contact_000.png`, `out/opening_style_diff.png` (vs k01, k30, k03, k13, k21, k14),
`out/opening_phone.png`, `out/opening_sync.png`, `out/opening_everyframe_whip_000.png`, `out/opening_style_distance.md`.

Scores (round 12): Same creator **7**, Motion 8, Sync 8, Pacing 8, Drawing **7**, Captions 9, Phone 9, Polish **7**.
Top problems:
1. (0–1.6 s, 7.1–9.3 s) figures: robes are big flat bells, arms are tubes, the walrus moustache reads as a grey
   paper cut-out; next to k01/k14 the ref's faces/hands carry several times the marks.
2. (7.1–9.3 s) the whisper is staged weakly (steepled hands, small lean); the foreground king's fur mantle reads as a
   spotted cloud.
3. (5.5–7.1 s) the valley's bridges stack in one column — reads as a pattern.
Not at 8 on Same creator / Drawing / Polish → gate shown to the user with these scores stated.
General rules learned (in kit 0.6.0): 2-point strokes bug; robes = few bold folds; partial renders need clipped sync.

## Figure pass (user asked for it at the gate) — rounds 13–20, kit v0.6.1
| round | style_distance | change |
|---|---|---|
| 13–15 | 30/30 | walrus moustache: slab → lobed mass + 12 tapered locks with strands; head scale 0.9 for the builder |
| 16 | 30/30 | sleeves (puff, elbow creases, cuff band), robe structure (collar drape, armpit pulls, seams, hem band, weave, patches) |
| 17 | 30/30 | robe hatching cut (34+16 strokes → 8 clean folds); flame-like fold fills removed |
| 18 | 30/30 | whisper staging: upright shielding hand, elbow out; Rival B glances away then in |
| 19 | 30/30 | fur mantle lobes + scattered ermine tails (the regular arc read as a face); valley bridges zigzag on the bends |
| 20 | 30/30 | detail: denser ripples + ivy + waterline moss (S02), scaffold pulley + rubble + rooftops (S03), 160 trees (S04): edge 0.063 → 0.069 |
Determinism: identical in both render orders (9 times). Sheets regenerated in `out/opening_*`.

Scores (round 20): Same creator **8**, Motion 8, Sync 8, Pacing 8, Drawing **8**, Captions 9, Phone 9, Polish 8.
Why 8 and not more: the ref is still denser at the finest scale (edge density 0.069 vs 0.081; hands and beards carry
fewer marks); the foreground king in S05 is a soft shape more than a drawing; S02's water is a pattern of dashes.
