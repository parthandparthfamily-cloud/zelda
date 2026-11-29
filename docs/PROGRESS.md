# PROGRESS

## Phase
5 — Proving the kit (motion-match done; cold-start iterating). Kit `ink-fable` v0.4.0 at `.claude/skills/ink-fable/`. Inputs still missing → stop before section 6.

## Done
- `CLAUDE.md` written with the hard rules.
- Probed the inputs that exist:
  - `refs/reference.mp4`: 90.60 s, 1440×2560 (9:16, SAR 1:1), VP9 yuv420p, 24 fps constant (2173 frames), AAC stereo 44.1 kHz. 97.6 MB.
  - `refs/reference_transcript.json`: JSON `{"words":[{word,start,end}]}`, **word-level**, 239 words, 0.14–90.10 s, ~2.66 words/s, 46 gaps >250 ms (max 1.18 s at 38.44 s).

## Missing (checked working tree, `main`, and this branch on origin)
- `input/script.*` — new Short's timestamped script
- `input/voiceover.*` — new Short's voiceover

## Done
- Sections 2–3: full reference study (every frame viewed), notes §0–§30 (`docs/study_notes.md`, fingerprint §30), measurements `docs/measure/*.json`.
- Section 4: kit written — SKILL, FINGERPRINT, STYLE_GUIDE, MOTION_GUIDE, CAPTIONS, SYNC_GRAMMAR, SHOT_CATALOG (23 shots), WIT_PATTERNS, CRITIQUE, metrics.json (bands), study_notes, ref_stills (19 MB, index.md), fonts (Jost OFL), lib (engine), tools (measurement + review + pipeline), template, CHANGELOG (v0.2.0).
- Renders are deterministic (identical md5 across runs).
- Section 5: motion-match PASS (9/10; A pull-reveal, B lift, C whip all match fits/frames/arcs) — `docs/review_log.md`, `docs/tests/`.
- Section 5: cold-start round 23 — style_distance **29/29** in band, deterministic; scores Same creator 7, Motion 8, Drawing 7 (Same creator/Drawing not yet ≥ 8 → drawing passes continue).

## Next
1. Character drawing upgrade (biggest gap): denser interior marks, longer faces, hair/beard masses, robe fold density, fold lines in cloth shade; stronger rim light; textured props. Then re-run cold-start (`node .claude/skills/ink-fable/lib/render.mjs --page dev/coldstart/index.html --out <tmp>/cs.mp4`, then `tools/style_distance.py ... --words dev/coldstart/input/words.json --cuts <timeline cuts>`), style_diff, score; repeat to ≥ 8.
2. Optional kit additions: quadruped/animal rig, smear-frame helper, double-take helper, gallery-truck example.
3. When the user supplies `input/script.*` + `input/voiceover.*`: section 6 (words.json), 7 (shot list), 8 (style lock) → GATE.

## Open issues
- input/ still missing (user informed).
- drawn-motion-on-2s share sits at 0.53–0.73 vs band 0.18–0.5 on the 10-s test (content dependent).
- style_distance cut detection on renders: pass the timeline's own cut list (`--cuts`); auto-detection flags light cycles.

## How to resume
- Frame cache for measurement: set INKFABLE_CACHE to a scratch dir. Reference sheets can be regenerated with tools/sheets.py; ref_stills/ is the durable copy.
