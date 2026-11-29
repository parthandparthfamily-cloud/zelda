# CAPTIONS — the only on-screen text

Implemented exactly in `lib/captions.js` (`chunkWords`, `scheduleCaptions`, `drawCaptions`). Measured with
`tools/captions.py` (metrics.json "captions").

## Look
- Font: geometric sans bold → **Jost 700** (`fonts/`, OFL). Fill **#dcb80a** (measured median (212,181,0) on
  compressed video; full-res crops read #e0b81e), outline near-black **#0b0f0c** ≈ 1.05% of frame width (stroke drawn
  under the fill, round joins), soft dark shadow (blur 0.4% H, offset 0.16% H, 55% alpha).
- Size: fill text height (x-height to descender band) **3.3% H**; cap font size 4.05% H.
- Position: centre **y = 0.787 H**, horizontally centred, **one line only** (width 31 / 50 / 65 % W p10/50/90, never
  beyond ~86% W; shrink to fit rather than wrap). It never moves, never scales, never bounces.
- Case: as written — sentence case, proper nouns capitalised, punctuation kept (period, comma, question mark). No
  quotation marks around quoted speech. No emoji. No per-word highlight colour, no karaoke.
- Numbers: **0–10 spelled out** ("ten days"), **≥ 11 as digits** ("Day 11", "30 years", "100").

## Chunking
- 1–4 words per chunk: histogram 1:14, 2:41, 3:33, 4:7, 5+:3 → median 2; characters p10/50/90 = 5 / 11 / 16.
- Break after punctuation, at pauses ≥ 0.25 s, when the chunk would exceed 18 characters, or once it has ≥ 2 words and
  ≥ 11 characters. Chunks may split mid-phrase ("and the" / "Sultan believed" style splits happen).
- Duration p10/50/90 = 0.29 / 0.71 / 1.17 s (1 word 0.40 s, 2 → 0.67, 3 → 0.79, 4 → 1.08).

## Timing (frame-exact)
- Entrance: **fade-in over 3 frames** (⅓, ⅔, 1). Full opacity lands on the first word's start; the first faint
  frame is ≈ 2 frames earlier (measured median lead 2.9 f to the faint frame; chunk lead median +0.04 s).
- Exit: **instant cut**, no fade-out. One empty frame between consecutive chunks.
- When speech continues, a chunk is replaced by the next one (tail ≈ −0.03 s vs its last word end).
- When a pause > 0.3 s follows, the chunk stays **0.28 s** (p90 0.52) past its last word, then clears; the screen is
  caption-free for the rest of the pause. Captions are on screen **86%** of the time.
- The Short's last ~3 frames carry no caption.

## Placement vs drawings
- Captions sit over the illustration with no box; legibility comes from the outline. Keep faces' eyes/mouths out of
  the band y 0.75–0.83 when composing; bodies, beards and floors under the caption are fine.
