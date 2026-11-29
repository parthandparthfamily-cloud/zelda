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
