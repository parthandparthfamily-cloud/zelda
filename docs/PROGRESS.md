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
- DONE: overview, every-frame (all 90 sheets), cut boundaries, shot sheet, 25 onion skins, 36 strips, 24 full-res crops. Notes §0–§30 in docs/study_notes.md (fingerprint = §30).
- DONE: measurements in docs/measure/*.json (cuts, transitions, camera, drawing_rate, palette, captions, motion_sync, easing, layout, hook_loop_blur, linework).
- DONE: kit tools (vidcache, frame_stats, cuts, cut_boundaries, sheets, camera_residual, camera, drawing_rate, ease_fit, easing_study, palette, captions, motion_sync, layout, hook_loop_blur, linework, style_distance [validated 29/29 on a ref slice], style_diff, phone_test, sync_sheet, script_to_words, concat.sh, mux.sh).
- DONE: metrics.json with tolerance bands.
- IN PROGRESS: lib engine (rng, ease, timing, ink, palette, people, env, light, stage, camera, shots, captions, runtime, render.mjs) — renders deterministic (md5 identical across runs). Look-dev page dev/lookdev/.

## Next
- Kit docs (SKILL, FINGERPRINT, STYLE_GUIDE, MOTION_GUIDE, CAPTIONS, SYNC_GRAMMAR, SHOT_CATALOG, WIT_PATTERNS, CRITIQUE, CHANGELOG), ref_stills/ (<40 MB), template/, props + animal rig.
- Section 5: motion-match test (3 moves), cold-start test (8–10 s), style_distance; iterate to scores ≥8.
- STOP before section 6: inputs (script + voiceover) still missing.

## Open issues
- input/ still missing (user informed; study proceeding with their OK).
- Look-dev: body/arm drawing still simpler than the ref; heads acceptable; line width now matches (3.8 vs 4.1 px).
