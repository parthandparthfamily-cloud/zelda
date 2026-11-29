# SYNC_GRAMMAR — how the picture follows the voice

The voice sets the timing. Build every beat from `input/words.json`. Numbers: metrics.json "sync", "cuts".

## Rates
- Visual events (cuts + fast camera-move starts, merged within 4 f): **0.84 per second** (band 0.6–1.15);
  per sentence p10/50/90 = 1 / 2 / 4.
- Cuts: 3.6 per 10 s (shot length median 2.3 s, p10 1.0, p90 4.4). Hook (0–10 s) 5 cuts; middle ~3.6; emotional
  speech can drop to 1 per 10 s; final 10 s: the last shot is one long take (≈ 4 s).
- Fast camera moves 6.5 per 10 s on top of the cuts. No stretch longer than ~1.5 s without a fast move or cut.

## Placement rules
1. **New sentence → new visual**: 86% of sentence starts have an event within ±12 f; median event lands
   **2.3 f before** the sentence's first word (the shot is settled as the sentence begins).
2. **Cuts go in the pause**: cuts sit median 6.6 f before the nearest sentence start and 1.9 f before the nearest
   word start (p10 −8, p90 +5). Whips start in the pause so the blur peaks in the gap.
3. **Pauses are busy**: 90% of pauses > 0.4 s contain a visual event; motion in pauses is higher than average.
   Never leave a pause on a static frame.
4. **Key word → landing**: within a sentence, the push/punch/rack-focus lands ON the key noun or verb (the move
   ENDS at the word start; e.g. a punch-in completes as "believed" begins).
5. **Literal first, then wit**: the picture shows what the words say (subject, action), within ~2 f of the word;
   the camera adds the opinion (whom it ends on, low/high angle).
6. Motion does not pulse per word (word-triggered motion is flat): change per phrase, not per syllable.
7. Captions repeat the narration verbatim (no extra text). On-screen text never adds information.
8. Quoted lines of a character: cut to/hold on that character's CU and flap the mouth on 2s.

## Hook (first 2 s)
- Frame 0 already moving (camera crane/pull in progress), caption visible from frame 1 (first word at ~0.14 s).
- The first sentence states the most extreme situation; the picture shows the protagonist in that situation in a
  MCU, then a camera move reveals the setting (≈ 1 s), then a foreground-object wipe hides the first cut at ~2.0 s.

## Middle
- Each narrative step = 1–3 shots; the camera alternates push-in (towards a decision/face) and pull-out
  (consequence/setting). Montages of repetition (days, repeated acts) hold ONE composition and cycle the lighting.
- The act turn (e.g. "Day N") returns to the opening composition (bookend) with a hard cut.

## Ending and loop
- The last shot is the longest of the second half (~4 s): the protagonist walks toward the camera, flanked, low angle,
  moon/sky behind, slow push, ends mid-step. Last caption clears ~3 f before the end. No end card, no fade.
- Not a seamless loop (first/last frame correlation 0.13): continuity of subject (protagonist centred), palette
  (night blue) and motion (both ends mid-motion) only.
