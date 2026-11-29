# CRITIQUE — rubric, hunt list, review loop

## Sheets to make every round (tools/)
contact sheet (`sheets.py contact`), every-frame sheet of the 3 fastest moments (`sheets.py frames`), onion skins of
the main moves (`sheets.py onion --stabilize`) beside `ref_stills/onion/`, phone test (`phone_test.py`), style diff
(`style_diff.py` vs `ref_stills/keyframes/`), `style_distance.py` table, sync sheet (`sync_sheet.py`, 20 words).

- `tools/determinism_check.sh page.html "t1,t2,..."` — must print `deterministic` (include whip/blur frames).

## Scores (1–10, all must be ≥ 8)
- **Same creator** — next to ref keyframes, would any frame look out of place? All 14 FINGERPRINT traits visible?
- **Motion** — arcs, spacing, easing, drawing rate (characters on 2s, camera on 1s), anticipation, holds per MOTION_GUIDE.
- **Sync** — every visual/caption lands on its word at the measured lag (event ~2 f before sentence starts; captions
  full on the word start).
- **Pacing** — events 0.6–1.15/s, cuts 2.4–5 per 10 s, hook in the first 2 s, no dead stretch > 1.5 s.
- **Drawing** — ink colour/weight (mean stroke 4.5–9 px), wobble, broken lit edges, texture marks, flat fills, lilac
  sclera, palette distance < 12.
- **Captions** — CAPTIONS.md exactly (font, colour, y 0.787, 1–4 words, 3-f fade in, cut out, numbers rule).
- **Phone readability** — reads at 360 px; nothing important under the grey UI boxes.
- **Polish** — no glitches, popping in-betweens, broken joints, overlaps, flicker, clipped or misspelled text.

## Hunt list
- linear/robotic motion where the ref eases; spring/bounce overshoot (the ref has none)
- soft fades or dissolves where the ref whips, wipes or hard-cuts
- characters animated on 1s while idle (should be 2s) or camera stepping on 2s (should be 1s)
- straight-line paths for gestures (should arc); no anticipation on reaches; no lag on sleeves
- a camera that stops dead for > 9 frames
- gradients/glow/shadows on characters; white sclera; pure-black lines; lines fattening in close-ups
- anything realistic or 3-D shaded; templates; centred titles; corner labels; borders; on-screen text other than captions
- captions before their word (first faint frame > 3 f early) or lingering > 0.5 s into a pause; misspelled names;
  numbers 0–10 as digits
- motion blur on slow moves (only > 1.2% H/frame)
- faces in the caption band or under the right-side UI
- edge density below 0.06 (style_distance `detail`): the frame is under-drawn even if everything else passes
- flat empty surfaces: walls without speckle/cracks, cloth without shade-colour folds, faces without age lines
- canvas state leaking between frames (rim light missing after the first shot, ghost edges on blur frames)

## Log
Each round → `docs/review_log.md`: scores, the 3 biggest problems with timestamps, fixes, and any new general rule
(add it to the kit + CHANGELOG).
