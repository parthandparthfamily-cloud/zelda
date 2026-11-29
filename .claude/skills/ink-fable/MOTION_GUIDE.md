# MOTION_GUIDE — how it moves (all numbers measured; 24 fps; f = frames)

The reference's motion is **camera-led**: the drawings are rich and mostly still, the camera never stops, and
characters act in small pose-to-pose steps on 2s. Avoid both failure modes: generic springy motion design, and
stiff linear motion. `lib/ease.js` holds the fitted curves; `lib/camera.js` the camera recipes.

## 1. Drawing rate (`drawing_rate.json`, `everyframe/ef_058`, `strips/S26`)
| element | rate | how in lib |
|---|---|---|
| camera (drift, pushes, whips), lighting cycles, fire flicker, motion blur, DOF pulls | **1s** | evaluate at frame time |
| character acting: mouths, lids, brows, gestures, licks, wags, walks, gallops | **2s** | `on2(t, anchor)` before posing |
| fast actions under ~10 f (leaps, falls, a snapped head turn) | 1s | evaluate at frame time |
| expression swaps | 1-frame snap | `ease.snap` / switch `expr` |
Of drawn motion: 66% on 1s, 31% on 2s, 3% on 3s. Exact holds are rare (longest 9 f, on punch lines).

## 2. Camera
- **Never fully still**: still 8%, drift 39%, fast move 53% of frames.
- **Drift** on every held framing: LINEAR zoom 4.0 / 7.8 / 11.7 %/s (p25/50/75, 4-frame-baseline measure), 66% push-ins; pan ≤ 0.6 %H/s.
  `camera.drift(f, lt, DRIFT.med)`. A 2-s held CU at the median rate grows ~17%; long holds reach ×2 (`easing/ease_cam_long_push`).
- **About half of all frames are inside an eased move** (share_move 0.53). Give each phrase its own move; reveals and
  cranes run 20–40 f. Shots with only one move read as static next to the reference.
- **Fast moves** 6.5 per 10 s, duration p10/50/90 = 3 / 14 / 40 f; kinds: push 27, pull 14, pan 12, tilt 5, roll 1.
  Shapes (fits in `easing/`):
  - between framings (pull reveal, crane, tilt): **ease-in-out k1.5–2.2** (`ease.move` k1.8), 12–22 f, ×1.7–×7 zoom.
  - landing on a face / snap push: **ease-out k2.5–3.0** (`ease.land`), 9–15 f.
  - punch-in on a key word without blur: **ease-in-out k2.2**, 8 f, ×2.3 (`ease.punch`).
  - overshoot ≤ 4% everywhere = none. Settle dead. No shake ever.
- **Peak speed** sits mid-move (median position 0.5); motion blur appears only above ~1.2% H/frame.
- Out-and-back: a crane out on the first half of a parallel sentence and back in on the second half.
- Rack focus: 4–6 f ease-in-out between the foreground prop and the face, with the push continuing.

## 3. Transitions (frame by frame; `strips/T01–T08`, `onion/O03, O04, O19, O23`)
Mix in the reference (33 cuts): whip_h 11, whip_v 4, hard 8, fg_wipe 3, orbit 3, zoom_through 2, dark (mouth) wipe 1,
action_whip 1 → **76% of cuts hidden in motion**. Median span 7 f. `stage.TRANSITIONS`, `stage.applyTransition`.
- **whip_h** (~9 f): outgoing camera accelerates sideways 4 f (`ease.whipOut` k2.8) → 1 smear frame → cut inside 1–2
  full streak-blur frames → incoming arrives blurred and decelerates 3–5 f (`ease.whipIn` k2.0), often finishing
  with a snap-zoom settle.
- **whip_v** (~6 f): same, vertical; 1 frame of vertical streaks; incoming slides up from below.
- **zoom_through** (~8 f): outgoing push accelerates 3 f with radial blur; cut; incoming is already tight and keeps
  zooming, decelerating 4–5 f. Zoom speed continuous across the cut.
- **orbit** (~6 f): the subject turns its head 2–3 f on 2s while the frame slides sideways with blur; land on the
  reverse (OTS) angle.
- **fg_wipe** (2–5 f): an out-of-focus body/animal crosses or rises into the lens covering ≥80% of the frame; cut
  behind it.
- **dark_wipe** (~6 f): a subject's open mouth/dark mass rushes into the lens until the frame is dark; cut in the
  dark; 1 whip frame; reveal.
- **action_whip** (~7 f): the character's own motion (head bow, lunge) fills the frame on an ease-in, cut on the
  blur to the result of the action.
- **hard** (0 f): only after a held punch line, or between a reaction ECU and its wider follow-up. Never dissolves.

## 4. Character motion (`onion/O08–O25`, `easing/`)
- Gestures entering frame (hand rising from the bottom edge, hands from the top corners, a head rising into frame):
  4–10 f, **ease-out k2–3.4** on a gentle ARC (path deviates 8–22% of the chord) — `ease.enter`, `ease.lift`.
- Reach toward something: ease-in-out with ~5% anticipation (back-up) in the first quarter — `ease.reach`.
- Head turns: accelerate and stop, ease-in k1.7, 6–13 f on 2s — `ease.turn`.
- Fast limb (pointing): 2-frame hold → 1 smear frame covering ~70% of the travel → 6-frame ease-out tail —
  `ease.smearSwing`. Smear = the limb drawn stretched + motion-blurred for one frame.
- Being lifted/pulled: ease-out k2.1 over ~11 f with the camera pulling back at the same time.
- Walks: stride ≈ 12–16 f on 2s, small vertical bob, robe hem swing; the camera tracks so the walker stays at a
  fixed screen x (`shots.trackWalk`). Walk toward camera at the end: camera tracks back, size grows slowly.
- Approach to camera (charge): constant speed in depth → screen size accelerates; paws/feet alternate on 2s.
- Secondary motion: sleeves/ears/bags lag the driver by 1–3 f (closed form: evaluate the follower at t − lag).
- Idle background characters keep small loops on 2s (jaw open/close, tail wags 12-f cycle, blinks).
- No squash-and-stretch; drawings stay rigid. No line boil.

## 5. Acting (`strips/S25`, `everyframe/ef_008, ef_066`)
- Blink: 2 f closing, 3 f closed, 3 f opening (8 f). A new expression often arrives on a blink (eyes reopen wider).
- **Double take**: half-lids → blink (2 f closed) → half → SNAP to round disc eyes + open mouth in 1 frame →
  8-frame true hold → teeth/details appear over 3 f on 2s.
- Lids lowering for smugness/shame: 6–16 f on 2s, then hold.
- Quoted speech (a character's own line): mouth cycles 4–6 shapes every 2–3 frames, not phoneme-accurate
  (`people.mouthAt`). Narration is NOT lip-synced: faces stay closed-mouthed or breathe.
- Laugh/joy reserved for the payoff: neutral → squint → closed smile → open laugh in 2s steps over ~10 f.

## 6. Lighting motion (`everyframe/ef_041`, `strips/S17`)
- Day cycle on a held framing: day → dusk (warm) → night (deep blue) → dawn (pale) ≈ 1.5 s per full day; animated on
  1s; windows and shafts fade with it (`light.dayLight(phase)` + `light.applyMultiply`).
- Fire flickers on 1s (noise). Glints grow/shrink over ~10 f.

## 7. Holds
- Moving holds only: during any hold the camera drifts and something small moves (blink, flame, idle loop).
- True holds ≤ 9 f, used once or twice per Short to land a punch line.
