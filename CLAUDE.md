# Project: code-made vertical Short in the reference creator's style

## Hard rules (copied verbatim from the brief — follow for the whole project)

1. **Use any tools and workflow that help.** Subagents, parallel agents, background tasks and worktrees are all allowed. If you hand work to subagents, give each one the kit (or `docs/study_notes.md` while the kit is still being written) so they all work in the same style. Review and score everything they produce yourself before it goes into the video or the kit.
2. **No sound effects and no music.** The only audio is the voiceover in `input/`. No SFX, no whooshes, pops or stings, no synthesized music, no added audio of any kind, even if the reference has some. Never cut, stretch or retime the voiceover. The only processing allowed is loudness normalization at export.
3. **No speech recognition.** Both transcripts are already timestamped. Never install or run Whisper, faster-whisper or any other speech-to-text model. Timing comes from the provided timestamps, plus plain audio analysis (silence and onset detection) only where section 4 allows it.
4. **The voice sets the timing.** The picture follows the new script's timestamps, never the other way round.
5. **Deterministic render.** Every frame is a pure function of time: `window.seek(t)` paints frame t. No CSS transitions, no setTimeout/setInterval, no requestAnimationFrame in render mode, no state carried between frames. Seeded noise only (mulberry32), never `Math.random`. Secondary motion and follow-through are computed in closed form from time, never simulated step by step. The same input gives an identical output on every run.
6. **Grammar, never content.** Learn the reference's style. Never reuse its frames, pixels, drawings, characters, mascot, logo, watermark, channel name or handle, or its on-screen jokes word for word. Every character and object in the new video is an original design, drawn from scratch with the reference's design rules.
8. **The style kit stays video-agnostic.** Nothing about the new video's topic goes into it.
9. **Keep `docs/PROGRESS.md` current** after every step (phase, done, next, open issues) so work can resume after a context reset.

(The brief's numbering skips 7; kept as given.)

## Working notes
- Inputs: `refs/reference.mp4`, `refs/reference_transcript.json`, `input/script.*`, `input/voiceover.*`.
- Study notes: `docs/study_notes.md` — append after every 3–4 sheets; write the kit from notes + measurements, never memory.
- There is a GATE after the style-lock opening (section 8): stop and wait for the user's OK.
- Temporary files go in the session scratchpad, not the repo.

## Rules for the new Short (from the user's request — on top of the kit's own)
- Use any tools and workflow that help, subagents and background tasks included. Any subagent works from the kit,
  and I review everything it makes before it goes in.
- No sound effects and no music. The voiceover is the only audio and is never retimed.
- No speech recognition (no Whisper or similar). Use the script's timestamps.
- All characters and objects are original designs built with the kit's rules. Nothing comes from the reference video.
- The kit (`.claude/skills/ink-fable/`) replaces the reference video: don't look for it. All style comparisons use
  `ref_stills/`, `metrics.json` and `style_distance`.
- Process: probe → `script_to_words.py` → shot list (every fingerprint trait assigned) → build + render the first
  8–10 s → critique loop until every score ≥ 8 and style_distance in band → **STOP and show the user** the shot list,
  the opening's contact sheet, its style_diff sheet, scores and `out/opening.mp4` → after OK, finish the Short →
  deliver `out/final.mp4`, `out/poster.png`, `out/contact.png`, `docs/review_log.md`.
- A shot type the kit lacks: design it from STYLE_GUIDE, MOTION_GUIDE, WIT_PATTERNS; once it passes critique add it
  to SHOT_CATALOG and `lib/`, bump the kit version, log it in CHANGELOG.md. Keep the kit video-agnostic.
- This Short's project lives at the repo root (`index.html`, `src/`, `out/`), per the kit's template.
