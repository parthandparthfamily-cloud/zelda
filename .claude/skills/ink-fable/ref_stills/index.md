# ref_stills — the reference, as far as any future session may see it

These downscaled sheets stand in for the reference video in all future comparisons (`tools/style_diff.py` uses
`keyframes/`). Labels are study-only. Frame numbers are at 24 fps (`#f` → t = f/24 s).

## contact/
- `ov_000–011.jpg` — 2 fps overview of the whole Short (8×2 tiles per page).
- `shots_first_mid_last.jpg` — first / middle / last frame of all 34 shots (S1–S34).
- `cut_boundaries_0–3.jpg` — 6 frames around every detector candidate (red = cut frame); 33 were confirmed cuts.

## everyframe/ (every unique frame, ~1 s per sheet; `hold xN` = repeated frames)
- `ef_004` whip transition + zoom-through · `ef_008` slow weighted blink, eyes open wider after it ·
  `ef_012` punch-in to ECU with no blur, then lids lower · `ef_017` foreground hand gesture rises into frame ·
  `ef_026` hands enter a top-down shot from the corners · `ef_028` side walk with the camera tracking ·
  `ef_041` light cycle + foreground-body wipe · `ef_058` animals charging the lens (drawn on 2s, camera on 1s) ·
  `ef_066` the double take (one-frame snap to round eyes) · `ef_081` head bow carried into an action-whip cut.

## strips/ (12 consecutive frames)
- `S01–S28` one per shot type (names say which); `T01–T08` one per transition type: whip_h, zoom_through, hard,
  orbit, whip_v, fg_wipe, mouth(dark)_wipe, action_whip.

## onion/ (blue = older → red = newer; `stab` = camera motion removed, trails show drawn motion only)
- `O01–O25` the recurring movement types; names match MOTION_GUIDE.md sections.

## easing/ — position vs frame with the fitted curve for 25 measured moves (camera and characters).
## measure_plots/ — camera zoom/pan per frame (`camera.png`), motion curves (`curves.png`), safe-zone heat maps
(`layout.png`), the k-means palette swatch (`palette.png`).
## fullres/ — 24 full-resolution crops: line weight, line ends, texture marks, eyes, hands, rim light, light shafts,
DOF blur, cast shadows, crowd construction, caption rendering.

## keyframes/ (540×960) — 30 key frames
| file | what it shows |
|---|---|
| k01_f0000 | opening frame: MCU of the protagonist flanked by guards, night-blue sky, moon; camera already moving |
| k02_f0040 | foreground animal leaping toward the lens (out-of-focus fg wipe that hides the first cut) |
| k03_f0060 | pit wide: animals from behind, coral rim, stone blocks with cracks |
| k04_f0150 | authority figure low/front on an ornate throne: saturated red/mustard/lilac costume |
| k05_f0205 | CU face after blink: wrinkle dashes, lilac sclera, beard strokes |
| k06_f0300 | ECU eyes + giant moustache (punch-in landing) |
| k07_f0322 | hard cut back to the low-angle bust |
| k08_f0430 | foreground hand gesture with raised finger (perspective) |
| k09_f0480 | CU speaking (quoted speech lip-flap) |
| k10_f0565 | snap push landing on a distant figure (OTS start) |
| k11_f0616 | top-down prop shot after a vertical whip; hard blue cast shadow, straw floor |
| k12_f0650 | pull/tilt reveal from hands to face holding an object |
| k13_f0690 | side-view walk in a brick alley, foreground pillar, lilac haze at the floor |
| k14_f0720 | OTS confrontation: blurred foreground head, idle background animals |
| k15_f0790 | prop glint + rack focus on the noun |
| k16_f0860 | sceptical brow acting, stubble stipple, buck teeth, fully defocused BG |
| k17_f0900 | full-body two-shot hand-off, striped cast light on the floor |
| k18_f0990 | interior at dawn: arched windows, soft light shafts, straw |
| k19_f1100 | animal CU acting with lids/lips; DOF |
| k20_f1180 | row of animals from behind, tails wagging (blurred fg), light cycle |
| k21_f1300 | arena wide: crowd of tiny figures, torches, long blue shadows on coral |
| k22_f1330 | caricatured antagonist grin (long face, pointed hat, yellow teeth) |
| k23_f1420 | animals charging the lens in a wedge |
| k24_f1460 | reversal gag reveal: dead-pan face being licked |
| k25_f1500 | top-down radial composition in a warm spotlight pool |
| k26_f1595 | double-take reaction: round lilac eyes with dot pupils, mouth open |
| k27_f1650 | pointing arm in the foreground (after a 1-frame smear) |
| k28_f1700 | OTS down into the pit, huge soft foreground shoulder |
| k29_f1880 | calm talking MS with warm rim light on all figures |
| k30_f2160 | ending: walking toward the camera, low angle, moon, flanked, mid-step |
