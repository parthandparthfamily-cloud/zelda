# PROGRESS

## Phase
2–3 — Reference study (user OK'd starting it while `input/` is still missing). Kit name: `ink-fable` at `.claude/skills/ink-fable/`.

## Done
- `CLAUDE.md` written with the hard rules.
- Probed the inputs that exist:
  - `refs/reference.mp4`: 90.60 s, 1440×2560 (9:16, SAR 1:1), VP9 yuv420p, 24 fps constant (2173 frames), AAC stereo 44.1 kHz. 97.6 MB.
  - `refs/reference_transcript.json`: JSON `{"words":[{word,start,end}]}`, **word-level**, 239 words, 0.14–90.10 s, ~2.66 words/s, 46 gaps >250 ms (max 1.18 s at 38.44 s).

## Missing (checked working tree, `main`, and this branch on origin)
- `input/script.*` — new Short's timestamped script
- `input/voiceover.*` — new Short's voiceover

## Study status
- DONE: overview sheets (2 fps, 12 pages), every-frame sheets (90 pages, 2142 unique frames, all viewed), notes §0–§25 in `docs/study_notes.md`.
- DONE: verified cut list `docs/measure/transitions.json` + `cuts.json` (33 cuts, 34 shots).
- Tools so far in kit `tools/`: vidcache.py, frame_stats.py, cuts.py, sheets.py, cut_boundaries.py.
- Scratch (not durable): frame cache + sheets under the session scratchpad; regenerate with the tools.

## Next
- Section 2 measurements: drawing rate, motion energy, easing fits (≥15 moves), deformation, camera, palette, captions, sync, hook/loop, layout → metrics.json.
- Section 3: shot sheets, onion skins, strips, full-res frames, fingerprint.
- Section 4–5: write kit, motion-match + cold-start tests. Stop before section 6 (needs inputs).

## Open issues
- Inputs missing (above).
