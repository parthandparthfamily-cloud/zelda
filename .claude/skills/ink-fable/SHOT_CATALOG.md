# SHOT_CATALOG — recurring shot types

Builders live in `lib/shots.js` (camera) and drawings come from `lib/people.js`, `lib/env.js`, `lib/light.js`.
Timing in frames at 24 fps. Ref stills/strips/onions are in `ref_stills/`.

| ID | name | trigger line | recipe | timing | lib | ref still · strip · onion |
|---|---|---|---|---|---|---|
| SC01 | HELD_DRIFT | any statement about a person/place | one framing, linear push 7.8 %/s (or pull) | 1–3 s | `shots.heldDrift` | k04 · S03 · O06 |
| SC02 | PUNCH_IN | the sentence's key word (belief, decision, the noun) | drift then 8-f ease-in-out ×2–2.5 to ECU landing on the word | 8 f move | `shots.punchIn` | k06 · S07 · O07 |
| SC03 | LAND_PUSH | a reaction / realisation; arriving on a face | ease-out k2.6 push ×3–6, 10–15 f | 10–15 f | `shots.landPush` | k26 · S25 · O05 |
| SC04 | PULL_REVEAL | "the whole …", introducing a setting or crowd | ease-in-out pull ×0.15–0.5 + tilt, 16–22 f, then slow pull | 16–22 f | `shots.pullReveal` | k21 · S27 · O16 |
| SC05 | CRANE_OUT_AND_BACK | parallel sentences ("I did X for you… I did Y for them…") | crane out to show the accused on part 1, push back down on part 2 | 18 f + 8 f | `shots.multiKey` | k28 · S27 |
| SC06 | OTS_DOF | confrontation, one character facing another | foreground head/shoulder at depth 0.45 blurred 1–2% H; subject sharp; drift | 1–2 s | `shots.ots` | k14, k28 · S05 |
| SC07 | RACK_FOCUS | an object that matters (money, letter, tool) | focus pulls prop↔face over 4–6 f on the noun, push continues | 6 f | `shots.rackShot` | k15 · S14 |
| SC08 | GALLERY_TRUCK | "his rivals", "the men", any group of individuals | truck sideways across a row: stops ~20 f, moves 6–8 f ease-in-out | 20 f/stop | `shots.galleryTruck` | k22 · S20 |
| SC09 | TRACK_WALK | "walks to", going somewhere | side-view walk on 2s, camera tracks, fg pillar passes faster (parallax) | 0.5–1.5 s | `shots.trackWalk` | k13 · S12 · O12 |
| SC10 | LIGHT_CYCLE | repetition over days ("every morning", "for weeks") | hold one interior framing; light cycles day→dusk→night→dawn ~1.5 s/cycle; slow push | 1.5–3 s | `shots.lightCycle` + `light.dayLight` | k18, k20 · S17 · O14 |
| SC11 | TOP_DOWN | something seen whole (a table of objects, a body surrounded) | bird's-eye, radial/symmetric composition, slow push + tiny roll; hands may enter from top corners | 1–2 s | `shots.topDown` | k11, k25 · S11, S24 · O10 |
| SC12 | CHARGE | danger approaching | subjects run at the lens in a wedge on 2s, size accelerates; ends in a dark_wipe | 1.5–2 s | `shots.charge` | k23 · S22 · O18 |
| SC13 | LOW_ANGLE_POWER | authority, command, judgement | low angle, foreshortened belly/headwear, slow push; quoted line = mouth flap | 1–2 s | `shots.lowAngle` | k04, k07 · S06 |
| SC14 | ECU_EYES | belief, smugness, shame | ECU of the eyes band (+ facial hair); acting by lids only (6–16 f lowering) | 1 s | `shots.heldDrift` | k06 · S07 |
| SC15 | DOUBLE_TAKE | disbelief / reversal | ECU; blink → 1-f snap to disc eyes + open mouth; 8-f true hold | 1–1.5 s | `shots.landPush` + `EXPR.shock` | k26 · S25 · O20 |
| SC16 | GESTURE_INSERT | "he asks for one thing", a demand or count | big foreground hand rises from bottom edge on an arc (ease-out 5 f) while camera pushes on the face | 1 s | `people.drawHand` + `ease.enter` | k08 · S08 · O08 |
| SC17 | HANDOFF_TWO_SHOT | an exchange (payment, gift) | full-body two-shot, giver left/receiver right; reach with anticipation, follow-through on the giver's sleeve; push to CU of the receiver | 1–1.5 s | `ease.reach` | k17 · S16 · O13 |
| SC18 | TALKING_MS | a character's own speech, the moral | MS/CU, rim light, mouth flaps on 2s, very slow push (0.1%/f); idle loops around | 2–5 s | `people.mouthAt` | k29 · S26 · O09 |
| SC19 | GAG_REVEAL | expectation reversed | build the threat (SC12) → dark_wipe → reveal the opposite with a dead-pan face, then the face breaks into laughter on 2s | 1–2 s | transitions `dark_wipe` | k24 · S23 · O19 |
| SC20 | BOOKEND | act turn ("Day N", "years later") | hard cut back to the opening composition, then a big pull reveal | 2–3 s | reuse shot 1's draw | k01, k07 |
| SC21 | ENDING_WALK | the final line | low angle, protagonist walks toward camera flanked, moon/sky, slow push, ends mid-step | 3–4.5 s | `shots.endingWalk` | k30 · S28 · O25 |
| SC22 | CROWD_WIDE | public event, judgement by many | arena/hall wide, rows of tiny figures, torches, long blue cast shadows; near-still drift | 1.5 s | `env.crowd` | k21 · S19 |
| SC23 | FALL_TOPDOWN | someone thrown/dropping | 8 f on 1s: tip forward → camera rotates over → top of head + dust puffs | 8–12 f | `shots.topDown` | strips S21 · O17 |
| SC24 | PROCESSION | a column passing — an army, a parade, traffic; each counted item in a spoken list gets its own framing; the nearest body of the next unit wipes the lens to carry the cut | side view, ≥ 3 parallax files (far file depth ~1.35, the column at 1, a near file at ~0.7 whose heads sit below the column's ground line); camera trucks LINEARLY against the column (−180 world px/s) + slow push; `column()` lays the units out at x = from + speed·on2(lt) − Σspacing, each with its own walk phase = distance / stride (hooves planted: stride = `anchors.stride` / `strideOf()`); one procession shot per listed item, keyed to the word; carts' wheels roll on 1s (`pose.roll` = continuous distance) | column 160–320 px/s at s ≈ 0.6–0.9; framing per item 1–2 s; fg wipe 4–5 f (`fgWipeLayer` out/in with a big blurred animal whose BARREL leads, ≥ 80% cover at the cut) | `shots.procession` + `shots.column`, `animals.drawHorse/drawElephant/drawOx/drawWagon` | k13 (walk) · S12 · O12, T06 (fg wipe) |
