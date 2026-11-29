# Study notes — reference Short

Reference: 90.60 s, 1440×2560, 24 fps, 2173 frames, VP9. Transcript word-level JSON, 239 words, 2.66 w/s.
Analysis cache: 360×640. Flow analysis: 180×320 (px/frame ÷ 3.2 = % of frame height).

## 0. First measurements (frame_stats.py)
- Frame-to-frame mean abs diff (caption band masked) percentiles p1..p90: 0.27 / 1.86 / 2.67 / 4.52 / 9.64 / 16.1 / 23.2.
  Only 58 of 2172 frame pairs have MAD<1, i.e. **the picture almost never fully holds**: nearly every frame changes
  (continuous camera drift / push-in on 1s). Flat fills don't change between frames (diff map frame 300→301: zero in
  fills, all change on line edges = whole-image slow zoom).
- Several stretches show an alternating sawtooth in MAD (26–27 s, 35 s, 58–60 s, 63–64 s, 79–80 s): character/animal
  motion drawn on 2s on top of a camera on 1s (e.g. 1430→1431 small diff, 1431→1432 big diff: dogs move on 2s).
- Cuts: several cuts show change spread over 2–3 consecutive frames (108/110, 372/373, 612/613, 930/931) → whip/blur
  transitions, not single-frame hard cuts. To verify on every-frame sheets.

## 1. Overview sheets ov_000–ov_005 (0–48 s, 2 fps)
### Drawing
- Look: flat-colour ink illustration, thick near-black (very dark green/navy, not pure black) variable-width ink lines,
  tapered ends, contours often BROKEN (gaps in lines), dense hatching only as *texture marks*: wrinkles (many short
  curved parallel strokes on foreheads/cheeks), hair/beard drawn as hundreds of thin wavy strokes, chain-mail and brick
  done with short repeated marks, straw floor as many fine strokes. Fills are flat, no gradients INSIDE characters.
- Palette (eyeballed; k-means later): night sky deep cobalt (#1f3fc0-ish), walls mid blue with darker brick lines,
  coral/salmon pink stone and rim light, skin rose-pink (old man) / orange-red (ruler), beard pale blue-grey-lavender,
  robe teal (#2e7d8a-ish), ruler costume red-orange + mustard yellow + lilac/lavender turban, dogs pale khaki-olive
  (#c8c890) with dark purple-grey muzzles and black ear/eye patches. Moon pale blue with crater texture.
  Saturated, limited, cool-blue dominant with warm pinks/oranges against it.
- Characters: big heads, chunky noses (bulbous, sometimes a different warmer colour), heavy-lidded half-closed eyes
  (lids at ~half), deep forehead wrinkle hatching for age, enormous curled moustaches (solid black with fine lines),
  pot bellies; guards with tall conical helmets and chain mail; hands with big knuckles, rings drawn as yellow blobs.
  Expressions are subtle: lid height, brow angle, a slight mouth open; teeth drawn as yellow/white blocks with gaps.
- Lighting IS present: orange/coral rim light glow on figures against blue (old man's finger, beard edge ~18–20 s);
  volumetric light shafts through arched windows (40–47 s) as soft pale diagonal bands; sparkle/glint star on gold
  (33.0 s); torch fire flames as soft orange blobs. Atmospheric haze: background softer/lighter.
- Depth of field: foreground objects/heads frequently strongly BLURRED (over-the-shoulder shots 5.0 s, 10.0 s, 23.0 s;
  foreground dog 2.0 s, 44–47 s; foreground hand 33 s). Rack focus likely. Background usually sharp.
- Layout: subjects big, centred; faces often fill the frame (ECU of eyes+moustache 12.5–13 s; ECU of old man's face 9 s).
  Low-angle shots looking up at the ruler (11–12 s, belly foreshortened). Wide establishing shots with moon top-centre
  (5.0 s, 10.0 s, 16–17 s, 21–22 s).
### Camera / motion (from overview)
- Constant slow push-ins / pull-outs on held compositions (curves: zoom rate ~+3..+8e-3 per frame for long stretches).
- Whip / smear transitions: heavy directional motion blur frames between shots (4.5 s, 15.5 s, 25.5 s, 22.5 s).
- Characters move: guards walk the old man (0–1 s), dog lunges toward camera (1.5 s), finger raised (18 s),
  old man raises coin bag (31.5–33 s), keeper bites coin (38 s), dogs nuzzle (40–47 s), man spreads arms (47.5 s).
### Captions (from overview)
- Mustard-yellow (#e8c23a-ish) bold geometric/rounded sans (Futura-Bold/Jost-like), dark thin outline + slight shadow.
- Sentence case, punctuation kept ("hunting dogs.", "about him,", "doesn't beg."). 1–4 words per chunk (phrases).
- Numbers: spoken "10" shown as "ten" ("Give me ten days", "Ten days.", "Just for ten days.") but "30 years", "100"
  kept as digits. (Transcript has digits; captions spell small numbers.)
- Position: centred horizontally, baseline ~y 0.78–0.79 of frame height in every frame seen. Width of "full of
  starving" ≈ 0.55 W. Caption chunks appear with an opacity fade-in (faint tiles at 4.0, 5.0, 18.0, 24.5, 33.0, 38.0 s).
- Captions stay on screen continuously while speech runs; same chunk persists ~0.5–1.5 s.

## 2. Overview sheets ov_006–ov_011 (48–90.6 s)
- Time-passage device (48.0–49.5 s): SAME composition held while the window light cycles warm-day → dim → night-blue
  → white-day: lighting/colour of the light source changes, drawing doesn't. ("Then they / start wagging")
- Crowd scenes (51.5–54 s, 70–71.5 s, 75 s): dozens of tiny figures as coloured vertical blobs with tiny heads, still
  drawn with ink outlines; torches dotted along the rim; arena pit = big ellipse with brick hatching, dark interior.
- Mid-tones of the arena: coral-pink lit stone vs cobalt shadow — hard-edged cast shadow shapes (diagonal blocks of
  blue shadow over pink floor, 52–54 s, 74.5–77 s). Long cast shadows of figures.
- Villain faces (54.5–56.5 s): sneering grins with yellow crooked teeth, narrow yellow eyes, long pointed hats
  (orange, mustard), bald heads with topknots. Faces stretched/caricatured vertically (long nose, long chin).
- Action beat 57–64 s: guard shove (blurred whip 57.0), top-down falling body seen from above (58.0, head foreshortened
  as a big circle — dust puffs), dogs charging toward camera in a wedge (58.5–60.5: they grow from tiny to frame-filling,
  front paws reaching camera), low-angle charge, then ECU laughing face with dog tongues licking from both sides
  (60.5–62.0), then top-down radial composition of dogs around the man on a warm orange spotlit floor (62.5–63.5).
- Shock reaction (66.0–67.5): ruler ECU — eyes morph from heavy-lidded to big round white circles with tiny pupils,
  mouth opens to show teeth row; returns to half-lid at 67.5. (Expression swap in place, camera static-ish.)
- Over-the-shoulder from the ruler's turban/fur looking down into the pit (70–71.5).
- Quiet dialogue shots 72–80: old man centered, dogs flanking, warm rim light (orange-yellow outline glow) along his
  silhouette and the dogs' backs; small mouth movements; a dog nuzzles his cheek (79.5–80.5).
- Ending 86.5–90.6: moonlit wide, hero walks toward camera with dogs flanking (low angle, moon top-left, coral-lit
  towers right). Caption "of them go free." stays to 90.1 s; last frame #2172 (90.5 s) has NO caption.
  Last frame ≠ first frame (first: hero MCU between two guards, blue sky). Loop: same hero centred + blue sky + teal
  robe in both → colour continuity only, not a seamless loop (to measure).
- Number style again: "Day 11." digits; "dogs for ten days" spelled.

## 3. Caption position (overview)
- Caption centre y ≈ 0.785 H in all 182 overview tiles (336/427 and 334/427 px). Never moves. Centred x.
- Caption height (x-height ≈ 1.6% H, cap height ≈ 2.3% H at 240-px tiles) — measure precisely in captions.py.

## 4. Every-frame sheets ef_000–ef_005 (frames 0–143, 0–6.0 s)
- **Opening shot (0–1.37 s)**: MCU of the hero between two guards; NO static hold at frame 0 — the camera is already
  moving. Continuous crane: tilt-down + pull-back that ACCELERATES (ease-in): 0–0.6 s tiny drift, 0.67 s the blurred
  coral pit rim enters from the frame bottom (foreground, defocused), 1.0–1.33 s the group shrinks fast as the camera
  drops into the pit (group height ~70% → ~20% of frame in ~16 frames). Reveal of the setting by camera move, not cut.
- **Foreground-object wipe (1.38–2.0 s)**: a dog leaps in from bottom-right, out of focus, comes into focus by 1.46 s,
  rises toward the lens on an up-right arc (1.46–1.83), grows ~2× and goes soft/blurred as it fills frame (1.88–2.0),
  then CUT (#49, 2.04 s) to a reverse angle. The body filling the lens hides the cut. Dog animated on 1s (every frame
  different) — big fast action is on 1s.
- **Pit wide (2.04–4.25 s)**: dogs from behind leaping at the wall; very small motions; slow push. Dogs shift on 2s-ish.
- **Whip transition (4.25–4.54 s)**: the held wide suddenly accelerates into a crane-up / push toward the group
  (#102–#105, 4 frames, motion blur growing), whips sideways with heavy directional blur (#106–#108), cut hidden inside
  the blur (#108), new shot (OTS of hero looking at the ruler's platform) arrives blurred at #109 and is sharp by #111
  (≈3 frames). Total transition ≈ 8–9 frames (0.35 s). Outgoing = ease-in, incoming = ease-out.
- **Zoom-through cut (5.42–5.67 s)**: the OTS shot pushes in fast (#130–#131, moon enlarges, foreground head blur
  grows), cut at #132 to the ruler on the throne, which keeps zooming in, decelerating to rest over ~5 frames
  (#132–#136). Speed is continuous across the cut ("match-zoom").
- Within held shots the drawing is mostly still; only camera drift + small secondary motions (torch flames flicker
  every frame, dogs shift).
- **Captions, frame-exact**: new chunk fades in over 3 frames (≈33% → 66% → 100%: #1/#2/#3, #35/#36/#37,
  #68/#69/#70, #96/#97/#98, #108/#109/#110, #120/#121/#122). No scale, no slide, no per-word highlight.
  Old chunk disappears instantly (no fade-out); sometimes a 0–1 frame gap with no caption (#34).
  Chunks: "He's being" | "dragged toward" | "a pit" | "full of starving" | "hunting dogs." | "The man" | "who ordered" |
  "it is the Sultan." — i.e. 2–4 word phrase chunks broken at natural phrase boundaries; sentence-final chunk ends
  with the period. Capital for proper noun ("Sultan") even though transcript has "sultan".

## 5. Every-frame sheets ef_006–ef_011 (frames 144–287, 6.0–12.0 s)
- Ruler on throne (6.0–7.2): near-still drawing; slow continuous push-in; tiny secondary motion (fingers fidget,
  turban plume sways a little). Held shots are NEVER frozen: camera always drifts.
- **Whip-pan cut (7.25–7.42)**: #173 start → #174–#177 heavy horizontal motion blur, picture slides LEFT (camera pans
  right) → cut at #178. Incoming shot (hero MCU) starts wide and SNAP-ZOOMS in: #178 MCU → #180 CU in 2 frames, then
  decelerates and settles by #183 (≈5 frames ease-out, no overshoot). → "whip + snap-zoom settle".
- Hero CU (7.5–9.6): slow push-in; **blink** at 8.21–8.54: lids close over 2 frames (#197–#198), stay closed 3–4
  frames (#199–#202), reopen over 3 frames (#203–#205) — a slow, weighted blink of ~8 frames. After the blink the eyes
  open WIDER than before (sleepy half-lids → round eyes with visible pupils, #206+): expression change rides on a blink.
- Eye darts (9.0–9.6): pupils shift left→right in 2–3 frame moves; mouth opens/closes subtly (#219–#231) while
  narration runs (no lip-sync to narrator; mouth is "breathing/murmuring").
- **Orbit transition (9.62–9.83)**: head turns to 3/4 profile (#231–#233) while the camera swings round behind the
  head with blur (#234–#235), landing on an OTS shot of the ruler's platform (#236). 6 frames. A 3-D camera orbit —
  in code: head-turn drawing swap + whip blur + cut.
- OTS (9.83–10.7): foreground head heavily defocused (Gaussian, ~3% of frame height radius), background sharp;
  slow push-in.
- **Zoom-through cut again (10.71–10.83)**: OTS pushes in hard (#256–#258 radial zoom blur), cut to low-angle ruler
  flanked by two whispering rivals (#259), which decelerates into place over 3–4 frames (#259–#262).
- Low-angle ruler (11.0–12.0): continuous slow push-in (turban jewel grows visibly over 24 frames, ~3%/s scale).
  Rivals lean in toward his ears with grins (secondary motion on 2s?).
- Captions: "Jealous rivals" | "whispered lies" | "about him," | "and the" | "Sultan believed" | "every word." —
  chunks can split mid-phrase ("and the" / "Sultan believed"); comma kept. Caption hides during speech pauses
  >~0.3 s (8.50–8.67 empty while the voice pauses).
- Caption lead: "Jealous rivals" fades in at #208 (8.67 s) while transcript "Jealous" starts 9.02 s → appears
  ~8 frames BEFORE the transcript word? Check with audio onsets in sync.py (transcript may be late / early).

## 6. Every-frame sheets ef_012–ef_017 (frames 288–431, 12.0–18.0 s)
- **Punch-in within a shot (12.17–12.33)**: low-angle bust → ECU of eyes+moustache in 5 frames (#291→#296), ease-in-out,
  NO motion blur, no cut; lands on the key word ("believed"/"every word"). Then ECU holds ~1 s while the lids lower
  slowly (#300–#316, ~16 frames) = "smug belief" acting done only with lids.
- Hard cut with NO blur at #322 (13.42 s) back to the low-angle bust. Hard cuts exist alongside whips.
- Low-angle ruler 13.4–15.4: continuous slow push-in; when the narration quotes him ("Throw him / to the dogs.") his
  mouth opens/closes (teeth glimpses at #349, #357–#358) — quoted speech is lip-flapped on 2s-ish; narration isn't.
- **Long whip-pan (15.42–15.79)**: #370 frame starts sliding, #371–#376 heavy horizontal+diagonal blur passing THROUGH
  intermediate scenery (blue wall, coral walkway: as if the camera swung between locations), #377–#379 new shot (hero
  with guards) arriving from the right, sharp at #380. ~10 frames. Outgoing ease-in, incoming ease-out.
- Hero-with-guards (15.8–17.6): slow push-in that ACCELERATES slightly toward the end; hero lit with a thin
  orange/coral rim light all around his silhouette (≈1% of frame width wide) against the blue night.
  Rings on the guard's hand drawn as yellow blobs with tiny smiley-like marks. Torches = small orange flame blobs.
- **Gesture entrance (17.67–17.96)**: a huge foreground hand with raised index finger rises from the bottom edge into
  frame in ~5 frames (#427–#431), ease-out, slight rotation (finger tilts from ~45° to upright) — an arc, not a line;
  camera keeps pushing in simultaneously (#424–#431 head grows ~25%). Gesture lands just before "He asks".

## 7. Every-frame sheets ef_018–ef_023 (frames 432–584, 18.0–24.3 s)
- Finger gesture held: a TRUE 7-frame still hold at #440–#446 (18.33–18.58) right after the gesture lands — one of the
  very few exact holds. Then the finger sinks out of frame bottom over ~16 frames (18.9–19.6, ease-in) while the camera
  keeps pushing in on the face.
- **Quoted speech lip-flap (19.5–21.9, "Give me ten days to put my affairs in order.")**: mouth cycles through ~4
  shapes (closed line / slightly open with yellow upper teeth / open dark oval / half-open) changing every 2–3 frames;
  not phoneme-accurate. Beard and head otherwise still; eyes half-lidded.
- Slow pull-out (20.6–21.3): CU face → MCU with guards re-entering from the sides, ~16 frames, ease-in-out.
- Hero shots carry the orange rim light; guards behind are flat-lit.
- **Orbit-to-OTS (22.33–22.62)**: hero turns his head right while the camera arcs around him with heavy blur (#540–#542)
  to a view from behind his shoulder (#543). Then a **tilt-up + rack focus** (22.67–22.92): from the back of his cap,
  the camera rises/pulls focus to the ruler on his throne in the distance — background goes blurred→sharp over ~6 frames
  (#546–#551) while the foreground head stays soft.
- **Snap push-in (23.33–23.54)**: from the OTS wide, a fast zoom into the ruler (#561→#565, 5 frames, ease-out, the
  foreground head is zoomed out of frame). Lands as the caption "The Sultan shrugs." is already up. Then ~16 frames of
  near-still; then another short push-in at 24.25–24.33 (#582–#584) on the next phrase.
- Pattern so far: EVERY narrative phrase gets either a new shot or a camera move (push, pull, whip, orbit, rack focus);
  character acting is minimal (blinks, lids, mouth flaps on quoted speech, one gesture per ~10 s).

## 8. Every-frame sheets ef_024–ef_027 (frames 585–682, 24.4–28.4 s)
- Ruler "Ten days." (24.4–25.4): push-in from bust to CU over ~6 frames (#584–#589, ease-out), then mouth flaps on the
  quoted line ("Ten days.") with yellow teeth glimpses on 2s.
- **Vertical whip-down (25.46–25.67)**: the CU smears DOWNWARD (#611 slight, #612 full vertical streak blur — colours
  stretched into vertical stripes), cut inside the blur, the new shot (top-down view of a treasure chest on a small
  table) arrives sliding up from below with blur (#613–#615), sharp at #616. ~6 frames total.
  → whip direction varies: horizontal, vertical, diagonal; always a camera-direction streak blur.
- Treasure chest top-down (25.7–26.9): **hands enter from the top corners** (#619 fingertips → #622 full forearms in
  sleeves) over ~4 frames, ease-out; then the hands make small pushing/sorting motions in the coins on 2s; strong
  diagonal light shaft (coral/blue band) across the background; straw floor drawn with many fine orange strokes.
  Cast shadow of the table on the floor in flat blue.
- **Pull-back + tilt-up reveal on the action word (26.83–27.2)**: camera pulls back/tilts (#644–#652) from hands in
  the chest up to the man's face holding a money bag — continuous move ~8 frames, ease-in-out, with the bag rising
  in his fist (hand lifts out of the chest on an arc). "takes 100" caption.
- Medium shot (27.2–28.0): man holding bag at chest, blinking slowly; bag sways a little (secondary motion, 2s).
- **Character turn + walk-off with pull-back (28.0–28.4)**: the figure turns to profile (drawing swap with 2 in-between
  frames #672–#676), the camera pulls back fast (#677–#682 ease-in-out) revealing a narrow brick alley; he starts
  walking right carrying the bag; chest+table now in the left foreground. A single continuous move links two actions.
- Atmospheric gradient: the alley/wall bottom fades to pinkish-lilac haze near the floor (soft vertical gradient on
  the BACKGROUND only, 27–28 s). Gradients exist in backgrounds/light, never inside character fills.

## 9. Every-frame sheets ef_028–ef_031 (frames 683–779, 28.5–32.5 s)
- **Walk cycle (28.5–29.2)**: side-view walk, character moves right at slow speed while the CAMERA TRACKS with him
  (background slides left, ~1.1% W/frame) — he stays roughly at x≈0.45 W. Steps on 2s: drawing changes every 2 frames,
  a full stride ≈ 12–14 frames (≈0.55 s). Small vertical bob. Feet in slippers; robe hem swings. Long blue cast
  shadow. Pink stone pillar in the foreground passes by (parallax faster than the back wall).
- **Whip-follow into OTS (29.2–29.6)**: camera accelerates with blur (#701–#706) and swings to an OTS framing of the
  hero facing the dog-keeper (#707), settles by #711 (~10 frames: ease-in → blur → ease-out). No cut visible: a
  continuous fake 3-D camera move, but compositions differ completely → a cut hidden in blur.
- Dog-keeper OTS (29.6–31.3): keeper is burly, arms crossed, hairy pink forearms (hair as many short strokes), orange
  apron, purple 5-o'clock shadow, red bulbous nose, blue hair; dogs behind bars barking. **Dogs' jaws open/close on 2s
  in alternation** (#715–#751): background characters keep "idle-loop" motion while the main subject is still. The
  hero's head in the foreground is defocused (big blur radius).
- Hard cut (no blur) at #752 (31.33 s) to the hero CU holding up a money bag with coins (lifted toward camera). Bag
  hand big in foreground, slightly soft (shallow DOF). Mouth flaps on quoted line "Let me take care of them."
- **Push + rack focus on the prop (32.25–32.5)**: the bag in the foreground gets SHARPER and the face SOFTER as the
  camera pushes in (#774–#779): focus pulled from face to prop on the key noun. Coins have a glint (white highlight).
- Background brick wall here is entirely defocused (strong DOF blur on BGs in close-ups).

## 10. Every-frame sheets ef_032–ef_035 (frames 780–875, 32.5–36.5 s)
- **Glint/sparkle**: on the coins at the top of the bag a white-yellow starburst glint grows and shrinks over ~10
  frames (#782–#791), soft glow radius ~4% H, 4-point star with radial blur. Used on precious objects as emphasis on
  the noun. (Glow is allowed ONLY for glints, fire and light sources.)
- **Rack focus back** (33.3–33.5): face blurred → sharp over ~4 frames (#800–#803) while the bag in the foreground
  goes soft; slight push-in. Rack focus is a deliberate, repeated device (prop ↔ face).
- Hero speaking "Just for ten days." — mouth flaps every 2–3 frames with small shapes; then a long near-still on his
  face (34.0–34.5) after the caption ends (caption disappears at #821 = 34.21 s; transcript "days" ends 34.16 s:
  caption stays ~1 frame after the word ends, then empty during the pause).
- **Whip-pan right with intermediate blur (34.54–34.75)**: #829–#830 streak frames (pink stone wall), keeper slides
  in from the right (#831–#833) and settles (#834). ~6 frames.
- **Eyebrow-raise acting (34.8–36.5)**: the keeper's MCU is static; acting = one eye squints while the other brow arcs
  up (sceptical look) over ~6 frames (#838–#844), then HELD with tiny 2s boil-like jitter. Buck teeth (2 square
  white teeth). Character head drawn wide with jowls, stubble as dense purple dots (stipple), forearm hair as short
  strokes. Background totally defocused.
- Caption timing: "The dog" appears at #845 (35.21 s); transcript "The" starts 35.86 s?? → check: transcript has
  "The dog keeper thinks he's crazy" — caption shows ~0.6 s early. Need an exact caption-vs-word table (captions.py).

## 11. Every-frame sheets ef_036–ef_039 (frames 876–971, 36.5–40.5 s)
- **Pull-out + orbit to a wide two-shot (36.83–37.12)**: from the keeper's MCU the camera pulls back and swings left
  with blur (#884–#887) to a full-body two-shot (hero left handing the bag, keeper right with crossed arms) settled by
  #890. ~6 frames, continuous move (not a cut). Long striped light pattern (pink diagonal bars = window light through
  bars) on the blue floor = graphic cast-light shapes.
- **Hand-off action (37.2–37.8)**: keeper uncrosses arms and reaches out (#893–#896, 4 frames, ease-out), grabs the
  bag, pulls it to his chest (#897–#903); hero's empty hand lingers then drops (#904–#907). Animated on 2s with clear
  key poses; follow-through: hero's sleeve trails his arm.
- **Push-in to CU while action continues (37.8–38.0)**: camera pushes fast to a CU of the keeper biting a coin
  (#908–#912), with the keeper's head turning toward camera. Then a small hold: the coin glints between his teeth;
  tooth gaps; eyes squinting suspiciously. ~0.6 s hold with micro-jitter.
- **Whip-pan left to dark kennel (38.67–38.92)**: #928–#931 sideways blur, cut, new scene arrives dark (low exposure:
  the whole shot starts dim navy) and **brightens over ~12 frames** (#932–#944) as a morning light shaft opens through
  an arched barred window = a lighting change to show time ("Every morning"). Light shaft = soft diagonal pale band.
- Kennel scene: hero kneeling among 5–6 dogs, a bucket of raw meat (red chunks). Dogs in the foreground are blurred
  (DOF). Hero feeds a dog from his hand (#949–#956): arm moves on 2s, meat chunk transfers.
- **Second time-of-day cycle (39.9–40.5)**: the same composition gets a slow push and the light warms from pale
  morning to orange evening (#960–#971) — the window turns golden then darker. Lighting animates continuously (1s).

## 12. Every-frame sheets ef_040–ef_043 (frames 972–1067, 40.5–44.5 s)
- **Montage of repeated days by lighting** (40.5–42.5): each "day" beat starts DARK (navy night, #972) and the light
  comes up through small arched windows over ~16 frames (#980–#996): window glows white, pale diagonal light shafts
  fade in, floor straw turns orange. Camera moves continuously (slow pull/arc) through the dawn. A light cycle =
  the drawing does not change, only a lighting overlay (multiply-dark + additive shafts).
- **Foreground-dog wipe (41.5–41.6)**: a blurred dog body passes across the lens (#996–#997) = wipe hiding the cut
  to a closer composition (hero washing a big mastiff with a cloth, #998). 2-frame wipe.
- Big mastiff hero-pose: hard angular jaw, dark purple-grey muzzle, black eye patches, small amber eyes, collar with
  ring; lower fangs visible = grumpy. Hand with cloth scrubs on 2s (circular motion, ~8-frame cycle).
- **Dusk-to-night within a shot (42.2–42.6)**: lighting dims to blue-night over ~10 frames while the camera keeps
  pushing; then a dog turns its head (blurred smear #1025–#1026) as the camera whips → hero hugging a dog's head
  (#1027). The dog's own fast head-turn is drawn as a SMEAR (blurred, stretched shape) — 2 frames.
- Dawn again 42.9–43.1: shafts fade up (light-cycle motif repeats ~every 1.5–2 s in this montage = "every day").
- Hero nuzzles dog (43.1–44.5): dog's head turns toward him, hero's eyes closed, content smile. Foreground dog
  head/back of head blurred (DOF), slow push-in. "He talks / to them softly." → camera goes from his face to behind
  the dog's head (#1052 onward) = POV-ish over-the-dog shot. Light warms to sunset orange by 44.3 s.

## 13. Every-frame sheets ef_044–ef_047 (frames 1068–1163, 44.5–48.5 s)
- **Rack focus foreground→subject (44.6–45.1)**: blurred dog head in the foreground comes into focus while the camera
  pushes/arcs (#1076–#1083), ending on a big dog profile CU with the hero behind (soft). Every shot in this montage
  is linked by a continuous camera move; light keeps cycling night↔day.
- **Dog acting on 2s**: eyes half-close contentedly (#1092–#1099), lip relaxes from a snarl (teeth visible) to closed
  ("stop growling"); ears/brow shift. Animal acting = lids + lips, small and slow (6–10 frames per change).
- **Morph of expression across a light cycle**: same dog CU, light goes dark navy (#1111–#1124) and the dog looks up
  calm; then the camera pulls back with blur (#1125–#1127) to a low ground-level shot from behind a row of dogs
  facing the hero.
- **"Then they start wagging" (47.0–48.5)**: hero stands with arms SPREAD (welcome pose) behind a row of 6 dogs seen
  from behind; tails in the foreground are blurred (DOF) and WAG: tail = curled C-shape swinging left/right on 1s
  with motion blur; ~12-frame cycle per tail, tails out of phase. Arms of the hero lift on 2s (#1131–#1139).
- Light cycle on the hold: window goes white day → golden (#1150–#1158) → deep orange dusk (#1160–#1163). The light
  colour change itself is continuous (1s); the composition is a near-static hold with a slow push-in.

## 14. Every-frame sheets ef_048–ef_051 (frames 1164–1262, 48.5–52.6 s)
- Light cycle continues on the wagging hold: dusk orange → full night navy (#1166–#1176, ~10 frames) → dawn white
  (#1177–#1188, ~12 frames). One full day per ~1.5 s. (Lighting = continuous 1s animation; tails wag throughout.)
- **Hard cut (#1195, 49.79 s) on "Day 11."**: back to the opening composition (hero MCU between guards, moon,
  night) — a deliberate callback to the first shot (bookend). Near-still with slow push-in; dead-pan face.
  Caption "Day 11." alone, its own chunk.
- **Big pull-back reveal (51.25–52.0)**: from the MCU the camera pulls back fast and tilts down (#1229–#1240,
  ~12 frames, ease-in-out) revealing guards → the crowd → the pit (the camera ends looking down into the pit with
  the crowd on the far rim). Continuous move, no cut; the drawing scales ~6× (multi-plane: figures layer, pit layer).
  Then a slow descent continues (#1240–#1247) and **a crane/pull-back over the ruler's shoulder** (#1248–#1254):
  foreground ruler + guard from behind slide in from the bottom (foreground layer enters faster = parallax).
- Crowd drawing: 3–4 rows of tiny figures, each a flat-coloured robe with tiny head + hat; torches (orange glow)
  dotted along the pit rim; no individual animation (static), they're scaled with the camera. Pit interior dark
  navy with a faint ground texture; wall brick drawn with cracks.
- "The whole court" (#1231) and "gathers to watch." (#1256): chunk breaks every ~1–1.3 s.

## 15. Every-frame sheets ef_052–ef_055 (frames 1263–1358, 52.6–56.6 s)
- Arena wide hold (52.6–54.1): ~36 frames of almost-still: very slow push (<0.2%/frame); torch flames flicker on 1s.
  Long hard-edged cast shadows of the court figures on the coral floor (blue shadow shapes) — graphic.
- **Whip-pan right, diagonal (54.12–54.38)**: #1299–#1304 sideways+rotational blur through the crowd, cut inside,
  arrives on rival #1 (#1305) already sharp. 6 frames.
- **Lateral truck across a row of characters (54.4–56.1)**: the camera slides RIGHT along a line of rivals: rival 1
  (orange cone hat, long nose, goatee, yellow snaggle teeth, steepled fingers) → passes behind/over to rival 2 (bald
  topknot, fat, smug closed-mouth smile, rings) → (blur #1340–#1342) → rival 3 (tall yellow hat, huge pointy ears,
  enormous yellow-toothed grin). Each stop ≈ 20 frames still-ish, moves between ≈ 6 frames ease-in-out with blur on
  the fast part. A "gallery pan" = one shot ID: enumerate a group by trucking across it.
- Villain design rules: exaggerated features (long noses, giant ears, pointed hats), half-lidded yellow eyes, rows of
  crooked yellow teeth, pink skin with stubble stipple. Smiles held still; tiny eye glints.
- Background behind CU villains: flat blue wall band + flat blue sky, slightly defocused.

## 16. Every-frame sheets ef_056–ef_059 (frames 1359–1456, 56.6–60.7 s) — THE ACTION CLIMAX
- **Whip from villain CU to the hero on the rim (56.8–57.1)**: #1363–#1367 horizontal blur (through crowd/torch
  colours), arrive #1368 blurred, sharp by #1370 (~7 frames).
- **"throw him in" push (57.1–57.6)**: guards grip his arms; then the camera pushes in fast toward the hero (#1378→#1384
  ≈ 6 frames, ease-in) while the guards release him: he tips FORWARD toward camera (arms back, sash flying).
- **Fall drawn as a rotation through camera POV (57.7–58.0)**: #1385–#1392: the hero falls forward and the drawing
  turns — we end up looking straight down at the top of his head (cap = circle, robe spreading around) as he lands
  face-first; dust clouds puff out on both sides (soft beige blobs) at impact (#1391–#1392). Fall ≈ 8 frames, each
  frame a different drawing (on 1s). Impact = dust puffs, NO screen shake measured yet (check camera).
- **Whip-down / tilt transition (58.04–58.25)**: #1393–#1397 a vertical-diagonal blur sweep to the pit wall (gate
  at the base), crowd on top edge; dogs burst out of the gate (#1397).
- **Dog charge toward camera (58.25–60.2)**: a wedge of 5 dogs runs straight at the camera; leader grows from ~10% H
  wide to ~70% H wide over ~44 frames — size grows on an ease-in (accelerating, perspective). Dogs drawn on 2s for
  the gallop (paws alternate; there are a few 2-frame holds at #1424/#1428), shadows on the ground grow with them;
  dust kicks behind. Ears flap upward (secondary motion: ears rise as paws hit, lagging the body by ~2 frames).
- **Into-the-mouth transition (60.2–60.33)**: leader's open mouth rushes INTO the lens (#1443–#1447): face → teeth →
  black throat filling the frame = a "mouth wipe" with growing blur; cut inside the dark frame (#1447), then a
  whip-blur (#1448) and the gag reveal: the hero's face being LICKED by two dogs (#1449+). Expectation (attack) →
  reversal (licking) delivered through a match-wipe. Dead-pan face of the hero, big pink tongues on both cheeks
  animated on 2s (tongue slides up the cheek over ~6 frames, alternating left/right).

## 17. Every-frame sheets ef_060–ef_063 (frames 1457–1554, 60.7–64.8 s)
- **Expression change over a lick cycle (60.7–61.7)**: dead-pan half-lids → eyes squeeze shut (crow's-feet arcs)
  → mouth opens into a big laugh (dark mouth, yellow upper teeth). The change happens over ~10 frames in steps on 2s:
  neutral → squint (#1465) → smile closed (#1467) → open laugh (#1471). Tongues keep licking on 2s, alternating
  cheeks, ~8-frame stroke. Bigger acting is reserved for the emotional payoff.
- **Pull-out + tilt to top-down (62.0–62.4)**: from the laughing CU the camera pulls back hard and rotates to a
  bird's-eye view (#1488–#1497, ~10 frames, ease-in-out) = the hero lying spread-eagle on an orange floor with 8 dogs
  around him in a radial/star composition (symmetric). A warm spotlight pool (orange ellipse) with a dark vignette
  edge (navy) frames it — circular vignette = graphic spotlight.
- Top-down hold (62.4–63.4): tails wag (1–2 tails at a time), limbs twitch on 2s, a few true 2-frame holds.
- **Roll/tilt camera transition (63.4–63.7)**: the camera rotates (roll ~30°) and drops to ground level in ~6 frames
  (#1522–#1528) → a side view of the hero rolling on his back among the dogs (#1529+). Rotation in-camera.
- Side view play (63.8–64.7): dogs on their backs, paws up, hero laughing, hand with rings patting a belly; tails wave.
  Ground-level framing: orange floor bottom ~30%, blue pit wall above, torches visible at the top edge.
- Light shift at 63.9–64.1: bottom of frame darkens to blue (shadow creeping in) = foreshadow cut.

## 18. Every-frame sheets ef_064–ef_067 (frames 1555–1660, 64.8–69.2 s) — REACTION BEAT
- **Tilt-up whip to the ruler (65.42–65.75)**: #1570–#1575 vertical blur tilt up the pit wall to the ruler's balcony
  (crowd + torch + moon smear past), arrives at the ruler in a slow low-angle push (#1576). ~6 frames.
- **Long push-in to ECU (65.6–66.1)**: continuous push from full figure → face fills frame in ~12 frames, ease-out.
- **Double-take (66.2–66.9)** — the clearest acting beat in the video: half-lids (#1587) → eyes CLOSE (#1589–#1590,
  2 frames) → reopen half (#1591) → SNAP to huge round eyes (pale lilac discs, tiny black pupils) + mouth drops open
  with a row of teeth (#1593) — the snap happens in ONE frame (no in-between), lands on "eyes". Then an 8-frame
  hold (#1605–#1612, true hold) — the longest still hold in the video, on the punch line. Then back via 2s.
  → Expression swaps are POSE-TO-POSE SNAPS, not tweens. Blink before the snap = anticipation.
- **Mouth closes + pull-out (67.3–68.2)**: mouth closes over 3 holds on 2s; camera pulls back ease-in-out over
  ~14 frames to a medium-wide low angle (throne, belly, balcony rail), eyes still round.
- **Pointing gesture (68.38–68.6)**: the right arm swings DOWN into the foreground pointing at the pit: #1641 smear
  (orange streak, 1 frame) → #1642–#1645 hand settles big in the foreground (perspective: huge hand with rings).
  Arm move = 4 frames with a 1-frame smear. Then held; his mouth flaps on 2s for the quoted line.
- Quoted line "What did you do to / my dogs?" — chunk split on a line break across the hold.

## 19. Every-frame sheets ef_068–ef_071 (frames 1661–1758, 69.2–73.3 s)
- **Orbit-over-shoulder (69.6–69.9)**: the ruler leans forward pointing, the camera swings round behind him with
  blur (#1671–#1675) into an OTS looking down into the pit: hero + dogs small in the warm spotlight pool, crowd on the
  far rim, ruler's turban and fur shoulder huge + blurred in the right foreground. ~5 frames move.
- OTS hold (69.9–71.25): dogs mill around on 2s (tails wag), hero sits; foreground totally static and soft.
- **Hard cut (#1711) to the hero ECU looking up**: dogs flanking his head, warm orange RIM LIGHT on head, beard and
  dog backs (light from above-front). Eyes roll UP (pupils move to the top of the eye, 2 frames #1719–#1720) on
  "looks up." — the visual matches the word within ~2 frames.
- Speech (71.7–73.3): mouth flaps on 2s through 3–4 shapes; dogs blink occasionally; no camera move except a very
  slow push (~0.1%/frame). This is the longest calm talking head (~2 s per caption chunk).
- "for 30 years" keeps digits; "I served you" — first-person quote, no quote marks in captions.

## 20. Every-frame sheets ef_072–ef_075 (frames 1759–1854, 73.3–77.3 s)
- **Long continuous crane-up pull-out (73.9–74.8)**: from the ECU the camera pulls back and rises (#1773–#1790,
  ~18 frames, ease-in-out, NO blur at this speed) until the hero sits small in the dark pit floor; the coral-lit rim
  enters top-right as a hard diagonal (lit coral vs shadow blue, hard-edged); at 74.8 the guards/crowd on the rim
  are revealed at the top. Then the camera continues drifting back over the ruler's balcony rail (#1801–#1830): the
  gold rail and the ruler's red sleeve/turban enter in the bottom-right foreground (parallax, faster than the pit).
  "and you / threw me away / over a rumor." = one ~3-second continuous move that ENDS ON THE ACCUSED (the ruler)
  exactly as "rumor" is spoken — the camera itself makes the accusation.
- Night pit lighting: the hero and dogs keep a warm yellow-orange rim light (outline glow) in the dark pit; floor
  navy with sparse pale-blue pebble specks.
- **Reverse move (76.3–76.6)**: the camera pushes back DOWN into the pit fast (#1831–#1838, 8 frames, ease-in-out),
  landing on a MS of the hero patting a big dog's head (rings on his fingers glint) for "I served these dogs".
  Out-and-back camera = the two halves of the parallel sentence ("I served you…" / "I served these dogs…").
- Focus: background wall softly defocused in the MS; foreground dog sharp.

## 21. Every-frame sheets ef_076–ef_079 (frames 1855–1950, 77.3–81.3 s)
- Hero MS speaking (77.3–78.9): slow push-in (~0.15%/frame); smiles more broadly as the line goes on (mouth
  shapes widen to a grin with yellow teeth by #1878). Rim light bright yellow-orange on his whole silhouette.
- **Secondary character entrance (78.8–79.0)**: a dog's head rises into frame from the left and nuzzles/licks the
  hero's cheek (#1890–#1895, ~5 frames, ease-out arc up-and-in), while the camera re-frames left (tracks to keep
  both). Licks on 2s (tongue on cheek #1897, #1906, #1915, #1924, #1934 — every ~9 frames, alternating out/in).
- Expression as the line closes: eyes look UP-LEFT toward the dog/heaven, warm smile — the "wise" beat.
- **Head-turn + whip to reverse (80.7–80.9)**: the hero turns his head away (#1936–#1938, 3 frames, the head rotates
  to profile/back), the camera whips UP with heavy blur past the lit coral wall (#1938–#1940) → lands on a low-angle
  wide of the ruler standing on his balcony far above (#1941), with the hero's shoulders (rim-lit, blurred) in the
  foreground. Then a slow push-in toward the ruler (#1941–#1950) while the foreground silhouette slides out right.
  The "look" of the character motivates the whip direction (eyeline cut).
- Caption "The Sultan" fades in at #1948 (81.17 s).

## 22. Every-frame sheets ef_080–ef_083 (frames 1951–2046, 81.3–85.3 s)
- **Fast push-in that ENDS a move with an ease-out (81.25–81.6)**: wide low-angle → ECU in ~8 frames (#1950–#1957),
  strong ease-out (big steps first, tiny last), no overshoot. Then near-still.
- **Shame acting (81.9–82.4)**: lids lower over ~6 frames on 2s (#1966–#1972) to fully CLOSED, held ~14 frames.
  Then the head BOWS: the turban tips toward camera (#1986–#1989, 4 frames, accelerating ease-in) — the bow itself
  becomes the transition: the turban fills the frame → whip-blur → cut (#1990) to a side view of him reaching down
  over the balcony rail. The character's own motion carries the transition (match-on-action).
- **Hand-grab close-up (83.0–83.25)**: big foreshortened arm reaching down, gripping the hero's wrist; held ~6 frames.
- **Pull-up action (83.3–83.6)**: the hero is lifted up into frame on an arc (#1999–#2006, 8 frames, ease-out),
  ruler's arm pulls; the camera simultaneously pulls back (#2003–#2008) to a two-shot: ruler gently embraces the
  hero's shoulder, hero smiles with eyes closed. Strong warm rim light on both.
- **Head-turn whip (84.0–84.1)**: the ruler turns his head to look right (#2015–#2017, profile, scowl) → whip blur
  (#2017–#2018) → lands on the guilty rival standing among guards (#2019). Eyeline motivates the whip.
- **Lateral truck along the line-up (84.3–85.3)**: the camera trucks right past rival 1 (yellow hat, grinning but
  sweaty) to rival 2 (orange hat) — on "the men"; rivals' heads droop (shame) as the camera arrives (#2041–#2046):
  rival 2's head tilts down over ~6 frames, hat tip falls forward. Gallery-pan reused for the payoff.

## 23. Every-frame sheets ef_084–ef_089 (frames 2047–2172, 85.3–90.5 s) — ENDING
- Truck continues to rival 3 (bald topknot): he lowers his head, eyes squeeze shut in shame (#2055–#2060), held.
  Camera slowly pushes then pans right past the guard (#2067–#2073) as the rivals are led off.
- **Whip to the hero (86.3–86.6)**: #2073–#2077 sideways blur across the coral-lit arena (balcony with the ruler
  passes), a rim-lit foreground silhouette enters left (#2077) and settles into a 3/4 MCU of the hero looking down
  with eyes closed (#2078). The ruler is placed small in the background between hero and frame edge (relationship
  in one frame).
- **Head turn to profile (87.0–87.5)**: the hero turns his head right (to the ruler) over ~6 frames on 2s, eyes
  half-open, calm — the "verdict" beat on "advisor." Then he turns back toward camera (87.7–87.9) and the camera
  PULLS BACK + DROPS to a low angle (#2108–#2118, ~10 frames, ease-in-out) while he starts WALKING TOWARD CAMERA.
- **Final walk-toward-camera (88.1–90.5)**: low-angle, full figure, moon top-left, coral-lit tower right, dogs walking
  flanking him on both sides, long cast shadows over coral floor. Walk on 2s (~16-frame stride), slight bob, the
  camera tracks backward (he stays ~same size; slight push-in), steady speed, NO easing to a stop: the video ends
  MID-WALK. Rim light strong yellow on all figures. Last caption "of them go free." clears at #2170 (90.42 s) →
  final 3 frames (≈0.12 s) have no caption. No end card, no logo, no CTA, no fade to black.
- **Loop seam**: last frame = hero walking toward camera, low angle, moon, blue sky; first frame = hero MCU between
  guards, moon, blue sky (similar palette, central figure). The cut from last→first is a plain hard cut; the opening
  starts mid-motion too. Loop = continuity of subject/palette/centre, not a pixel-match.

## 24. Every-frame pass — completion
- All 90 every-frame sheets viewed (2142 unique frames of 2173). Exact holds are rare (31 duplicates in total), so
  "on 2s" in this video mostly applies to CHARACTER drawings on top of a camera that moves on 1s.
- Cut-list corrections needed vs cuts_v0 (by eye): the v0 detector merges true cuts with whip blur spans correctly
  but also flags continuous camera moves with big histogram change (e.g. 1.42 dog wipe = real cut at #49 2.04;
  62.12 = pull-out to top-down is a continuous move + hidden cut; 51.46 = continuous pull-back, not a cut).
  Will classify each transition by type in transitions.json (hard / whip / zoom-through / foreground-wipe /
  orbit / tilt / continuous-move) instead of only counting cuts.

## 25. Verified cut list (docs/measure/transitions.json, cuts.json)
- 50 detector candidates checked on boundary sheets cb_0–cb_3: 33 true cuts, 17 false (light-cycle changes at
  40–49 s, continuous push/pull moves, foreground entrances).
- 33 cuts → 34 shots. Shot length median 2.27 s, p10 1.02 s, p90 4.43 s, mean 2.66 s. First cut 2.04 s.
- Cuts per 10 s: 5,3,4,5,3,4,4,1,4,0 (hook 5; middle ~3.6; final 10 s: 0 cuts after 86.4 s — the ending is one long
  shot of 4.2 s). The 70–80 s window (emotional speech) drops to 1 cut.
- Transition mix: whip (horizontal) 11, whip_v (vertical) 4, hard 8, fg_wipe 3, orbit 3, zoom_through 2,
  mouth_wipe 1, action_whip 1 → 76% of cuts are hidden inside motion (blur / foreground / camera move); only 24%
  are plain hard cuts. Median transition span 7 frames (0.29 s).
- On top of cuts, nearly every shot has ≥1 big camera move (push-in, pull-out, crane, truck); continuous moves
  link many story beats without a cut (e.g. 51.2–52.0 pull-back reveal, 73.9–76.3 crane out-and-back).

## 26. Measurements batch 1 (docs/measure/*.json; tools: camera_residual.py, drawing_rate.py, camera.py, palette.py, captions.py)
### Drawing rate (drawing_rate.json)
- After removing camera motion: of frames with drawn motion, 66% change on 1s, 31% on 2s, 3% on 3s, 0.5% holds.
  Interpretation (checked on sheets): CHARACTER ACTING (talking mouths, gestures, licks, dog gallop, walk in the final
  shot) is on 2s (shots 24–28, 30, 34: 44–100% on 2s). The camera, lighting cycles, fire flicker, blur, and FAST
  big actions (dog leap 1.4–2.0 s, fall 57.7–58.0, whips) are on 1s. Shots that are mostly camera move read as 1s.
  → Rule: characters on 2s, everything the camera does on 1s; switch a character to 1s only for fast actions (<10 frames).
### Camera (camera.json; per-frame similarity fit, 3-frame median)
- Frames: still 8%, slow drift 39%, fast move 53%. The camera essentially never stops.
- Drift zoom rate p25/50/75 = 2.6 / 4.8 / 8.2 % per second; 66% of drifts are push-ins (34% pull-outs).
  Drift pan p50 0.63 %H/s.
- Fast moves: 59 in 90 s (6.5 per 10 s); duration p10/50/90 = 3 / 14 / 40 frames. Kinds: push 27, pull 14, pan 12,
  tilt 5, roll 1. Peak speed at the middle (median position 0.5) → symmetric ease-in-out is the default move shape.
- Verified: 7.7→9.4 s push is a 2.0× zoom in 40 frames — "slow" pushes are big (≈ +1.8%/frame).
### Palette (palette.json, k=24, caption band excluded)
- Top: #3a67b4 13.8% (wall blue), #064ca8 8.8% (night sky cobalt), #eb7b7e 6.7% (coral stone/skin), #355992 6.6%,
  #e0b5c2 5.3% (pale pink turban/light), #316f81 4.2% (teal robe), #5f6073 (chain-mail grey), #1c4c6d (shadow robe),
  #ef5d42 (red-orange costume), #938f77 / #cfc286 (dog khaki), #0d263e (deep navy pit), #8194b7 / #aec2c9 (beard
  lilac-grey), #e77352 (orange), #05180d 3.1% = OUTLINE (near-black green), #42425a (dog muzzle purple-grey),
  #c58651, #c87e8a / #bc5d77 (rose skin), #f3a848 / #ebc34b (gold/mustard), #6f583d, #763734.
- Top band (sky/background): #3866b0 33%, #064da9 26%, pale pink 12%, navy 11%, coral 10%, gold 7.5%.
- Near-black (max channel <50) share 3.6%; mean saturation 0.56; mean value 0.66 → saturated, mid-bright, cool.
### Captions (captions.json)
- On screen 86% of the time (the rest = pauses + 1-frame gaps between chunks).
- 102 chunks; words per chunk median 2 (hist 1:14, 2:41, 3:33, 4:7, 5+:3); chars p10/50/90 = 5/11/16.
- Chunk duration p10/50/90 = 0.29 / 0.71 / 1.17 s; by words: 1→0.40 s, 2→0.67, 3→0.79, 4→1.08 s.
- Position: centre y = 0.787 H (fixed, never moves), centred x; text height (fill) 3.3% H; width p10/50/90 =
  31 / 50 / 65 % W (never > ~86%: one line only, never wraps).
- Fill RGB ≈ (212,181,0) = #d4b500 mustard (full-res crops look #e0b81e-ish); thick near-black outline (~0.45% W);
  soft dark shadow. Lower-case except sentence starts + proper nouns; punctuation kept (period, comma, ?).
  Numbers: "10" → "ten" (spelled); "30", "100", "11" digits.
- Entrance: 1 empty frame, then fade-in over 3 frames (≈⅓, ⅔, 1; measured alpha noisy but monotonic over 2–3
  frames); no scale, no slide, no per-word highlight. Exit: instant cut (no fade-out).
- Lead: first faint frame is median 2.9 frames (p10 −0.6, p90 6.4) before the chunk's first word start →
  full opacity lands ≈ on the word start.
- Tail: when speech continues, the chunk is replaced ~at the next chunk's start (tail median −0.03 s vs last word
  end); when a pause >0.3 s follows, the chunk stays median +0.28 s (p90 0.52 s) after its last word, then clears.

## 27. Measurements batch 2 (motion_sync.json, easing.json, layout.json, hook_loop_blur.json)
### Motion energy
- Something moves in 97.3% of frame pairs (MAD>1). Longest true still holds: 9, 7, 5, 4, 3 frames (all on punch
  lines / gesture landings: #439–447, #1605–1612). Holds are rare and short.
- Mean optical-flow speed p25/50/75/95 = 0.14 / 0.39 / 1.09 / 2.3 %H per frame; fast elements (p90 pixel) median
  0.94 %H/frame, p95 4.9 %H/frame (whips).
### Sync (31 sentences; 76 visual events = 33 cuts + camera-move starts merged within 4 frames)
- 0.84 visual events per second; per sentence p10/50/90 = 1 / 2 / 4.
- 86% of sentence starts have a visual event within ±12 frames; median event is 2.3 frames BEFORE the sentence
  start. Cuts land median 1.9 frames before the nearest word start (p10 −8.3, p90 +5).
- Cuts relative to sentence starts: median −6.6 frames → the transition happens in the pause and the new shot is
  settled when the sentence begins. 90% of pauses >0.4 s contain a visual event (29 events / 32 pauses); motion
  during pauses (MAD 13.8) is HIGHER than average (11.6): pauses are where the camera whips, never dead air.
- Word-triggered motion: flat ±12 frames (11–13 MAD) — motion doesn't pulse per word; it changes per phrase.
### Easing (easing.json; plots in ref_stills/easing/)
- Camera drift: LINEAR constant-rate zoom (cam_long_push 44 f, +112%, linear rmse 0.017).
- Camera moves between framings: ease-in-out k≈1.5–2.2 (pullback_reveal 16 f k1.8; punch-in 8 f k2.2 +129%;
  tilt_reveal 12 f k1.5; crane_pullout 22 f S-curve; push_back_down 17 f S-curve).
- Landing moves (push to ECU, whip arrivals): ease-out k≈2–3 (push_ecu_reaction 15 f k3.0 ×6.6; pushin 10 f k≈2.5
  ×5.9; whip_in_tx 10 f k1.9; whip_in_zoom 11 f k2.3; pullout_after_take 17 f k1.3).
- Whip departures: ease-in (accelerating) for 4–6 frames into full streak blur (tracker loses it on blur).
- Overshoot: ≤4% everywhere (noise level) → NO springy overshoot; moves settle dead.
- Characters: hero_pulled_up ease-out k2.1 11 f (arc 8% of chord); keeper_reach ease-in-out 8 f with 4.6%
  anticipation; dog_head_enter ease-in-out k3.4 10 f on an arc (22% of chord); head_turn ease-in k1.7 13 f
  (accelerates then stops); arm_point_swing: 2-frame hold → 1 frame covers ~70% (smear) → ease-out tail 6 f.
- Text: caption fade-in linear over 3 frames.
### Deformation
- No squash-and-stretch on characters (rigid drawings; dog leap bbox changes are perspective, not squash).
- Smears: single-frame smear drawings on the fastest limb/head moves (arm point #1641, dog head turn #1025–1026).
- Motion blur: 7.0% of frames are blurred; 65% of those are inside transition spans (whips), the rest are rack
  focus pulls (#546–555, #790–801) and foreground objects entering out of focus. Blur runs median 4 frames, max 16.
- Line boil: NONE (edge pixels change 1.8 grey levels during true holds).
- Secondary motion: robe sleeve trails the arm ~2 frames (#904–907); ears of charging dogs lag paws ~2 frames;
  bag swings after the hand. Small, 1–3 frame lags only.
### Layout / safe zones
- The ILLUSTRATION is full-bleed: edge density in the bottom 20% = 19.2% (area 20%), right 15% = 13.6% (area 15%);
  motion likewise (22% / 16%). Nothing is kept out of the UI zones except text.
- Detail/motion centre of mass x 0.49, y 0.55–0.56 → subjects centred, slightly below middle; faces in close-ups
  sit at y 0.25–0.45.
- Captions: centre y 0.785; only 3.4% of caption pixels in the bottom 20% band and 0.1% in the right 15% band.
### Hook / ending / loop
- Frame 0 is already in motion (camera crane at frame 1); first caption visible at frame 1 (0.04 s) with word 1 at
  0.14 s; first drawn action (dog leaps in) at 1.38 s; first cut 2.04 s (hidden behind the foreground dog).
- Ending: one 4.1 s shot (the longest of the second half), hero walks toward camera flanked by the animals, slow
  push, no stop, no end card; last 3 frames caption-free.
- Loop: last vs first frame grey correlation 0.13, mean colour distance 41 RGB → NOT a seamless loop; continuity
  only of subject (hero centred), night-blue palette and moon. The video ends mid-motion and starts mid-motion.

## 28. Section 3 sheets: shots (first/mid/last ×34), onion skins O01–O25, strips S01–S28 + T01–T08
- Shot sheet confirms 34 shots; every shot's first/mid/last frame differ in framing (the camera always travels
  within a shot) — no shot is a locked-off still.
- Onion skins (stabilised, camera removed):
  · O18 dog charge (step 3): paws trace two straight vertical lanes toward the lens with spacing that GROWS each step
    (constant approach speed → perspective acceleration); the head stays centred; ears lag.
  · O20 double take: no in-between between half-lid and round-eye drawings — pure pose swap; pupils are single
    black dots centred in lilac discs.
  · O21 arm point: only 3 distinct arm positions in 11 frames (hold → smear → final) = snap pose-to-pose.
  · O08 gesture enter: the hand's trail is a vertical column below the face with decreasing spacing (ease-out).
  · O10 hands from the top: forearms translate diagonally inward, 4 frames, ease-out.
  · O12 walk (tracked): body positions overlap; feet alternate; the figure barely moves on screen (camera follows).
  · O25 walk to camera (step 3): hero centred, outline grows slowly, feet alternate on 2s; flanking dogs move in sync.
  · Camera onions (O03, O04, O05, O07, O16) show concentric radial spacing = zoom; spacing widest mid-move (S-curve)
    or at the start (landing ease-out).
- Transition strips:
  · T01 whip: outgoing push accelerates 4 f (#102–105) → 1 smear frame (#106, image stretched along motion) →
    1–2 full streak-blur frames (#107–108, cut inside) → incoming arrives blurred (#109) → sharp by #111. ≈9 f total.
  · T02 zoom-through: push accelerates 3 f with growing radial blur → cut → incoming already zoomed in, keeps
    zooming and decelerates 4–5 f (#132–136). Speed continuous across the cut.
  · T03 hard: ECU → bust, no blur, no motion match; used on the beat right after a held punch-line.
  · T04 orbit: head turns to 3/4 → profile (3 f, 2s) while the frame slides sideways; blurred back-of-head frame
    (#234) carries the cut to the OTS reverse.
  · T05 whip_v: 1 frame of vertical streak (#612: colours smeared into vertical bars), new shot slides up from
    below with blur (#613–615), sharp #616.
  · T06 fg_wipe: a body crosses the lens out of focus (#996–997) covering ~80% of frame; new framing behind it.
  · T07 mouth_wipe: lead dog's mouth grows to fill the lens (#1443–1447: face → teeth → black throat); cut inside
    black; 1 whip-blur frame; reveal.
  · T08 action_whip: the character's own head-bow fills the frame (turban tips toward lens, 4 f ease-in) → cut on
    the blur to the result of the action.
- Strip S25 double take (#1586–1597): half-lid → eyes close (2 f) → half → SNAP round eyes + mouth open (1 f) →
  teeth appear over next 3 f on 2s. Strip S26 talking ECU: mouth shapes cycle on 2s, nothing else moves.
- Strip S27 crane out (#1773–1795 s2): the hero's size drops ~6× over 22 frames, coral rim diagonal enters,
  crowd appears top: continuous reveal ease-in-out.

## 29. Full-resolution frames (24 crops, frames listed in docs/measure/fullres.txt)
### Line
- Ink = near-black green #05180d. Contour lines are hand-drawn, slightly WOBBLY, variable width: thick on the
  shadow/underside of forms (~0.35–0.45% of frame width at 1440 px ≈ 5–6 px), thin on top/light side (~2 px);
  ends TAPER to points. Contours are frequently BROKEN (gaps of 1–3% of a form) — especially on lit edges.
- Interior marks: short separate strokes (not hatching grids): wrinkles as stacked wavy dashes (forehead 6–10 rows,
  crow's feet fans), cheek/jowl creases as single arcs, stubble/5-o'clock as dense short dashes over a purple-grey
  flat (#9a86b8-ish over skin), hair/beard as hundreds of thin wavy lines in the beard colour + dark strokes at the
  bottom edge, fur as short strokes along the contour, cloth folds as 2–4 long thin lines, wood grain as long
  parallel strokes, brick/stone as rectangles with cracks drawn as dark jagged lines with small branches.
- Dashed/dotted lines for soft forms (cheek puffs, turban folds, eye bags: rows of short dashes).
### Fill
- Flat fills; NO gradients inside characters, no cel shading on faces (just the flat skin + line marks), except a
  flat darker "shadow shape" on some forms (under-chin, inside of sleeves). Skin colours: hero rose #e06e7e/#eb7b7e,
  ruler orange-red #ef6a45, villains pink-magenta #d86890, keeper pink #f08a90 with orange nose #ef8a5a.
- Eyes: almond shape outlined, sclera tinted lilac/pink (#e0b5c2, NOT white), black pupil dot or half-hidden iris
  under a heavy upper lid line; lower lid drawn as a separate thin arc + bags. Shock eyes = big lilac discs with a
  black dot. Teeth: yellowish blocks with gaps.
- Noses big and bulbous with a single nostril curl; ears large with a spiral inner line.
- Hands: long fingers, visible knuckle creases (3 short lines per knuckle), fingernails drawn, big rings = gold
  ovals with a tiny dark mark.
- Gold/ornament = mustard yellow fill with dense dark doodle filigree.
### Light / atmosphere (in backgrounds only)
- Rim light: a thin warm (#f3c060→#ffb070) glow line OUTSIDE the ink contour of figures against dark-blue
  backgrounds, ~0.3% W wide with a soft 1% W halo. Applied in night/pit scenes to every figure.
- Light shafts: soft-edged semi-transparent pale bands (white 25–40% alpha) from windows, diagonal ~60°.
- Moon: pale blue-white disc with grey crater patches + soft glow halo (glow ≈ 30% of disc radius).
- Torches: small orange-yellow flame blobs with glow.
- Background haze/gradient only at large scale (wall bottoms fading to lilac).
- Cast shadows: flat hard-edged blue (#355992/#3a67b4) shapes on coral floors, often long diagonals.
### Camera optics
- Depth of field: foreground objects (heads, shoulders, animals) Gaussian-blurred ~1–2% H; background walls in
  close-ups blurred ~0.5–1% H; subject sharp. Blur preserves flat colours (soft-edged flat shapes).
- Slight film grain/compression noise; no vignette except the spotlight scene.
### Composition
- Subjects big and centred; low angles for power (ruler from below, belly foreground), high angles / top-down for
  vulnerability (hero in the pit, radial top-down), OTS for confrontation, ECU of eyes for reactions.
- Background flat colour planes (sky cobalt, wall blue) leave clean negative space around heads.

## 30. CREATOR FINGERPRINT (ranked by how fast a viewer spots it)
1. Mustard-yellow geometric-sans captions with a thick black outline, 1–4 words, fixed at 0.79 H, fading in over
   3 frames (captions.json; ref ov_000).
2. Saturated night palette: cobalt/royal-blue sky & walls against coral-pink stone and rose/orange skin
   (palette.json top colours #3a67b4, #064ca8, #eb7b7e).
3. Ink caricature drawing: near-black wobbly tapered contours, broken lines, wrinkle-dash and stubble-dot texture,
   lilac sclera, bulbous noses, huge moustaches/beards (full-res crops §29).
4. A camera that never stops: 92% of frames have camera motion; slow linear pushes of 2–8%/s on every held shot
   (camera.json).
5. Whip-pan / streak-blur transitions hiding the cut (15 of 33 cuts; 76% of cuts hidden in motion) (transitions.json).
6. Big ease-in-out camera moves between framings (push ×2–×6, pull-backs revealing the setting) roughly every 1.5 s
   (59 fast moves / 90 s).
7. Warm rim light glow around figures in dark-blue scenes + moon with halo (§29).
8. Depth-of-field: blurred foreground heads/shoulders/animals framing a sharp subject; rack focus on key nouns.
9. Characters acting on 2s with minimal, pose-to-pose acting (lids, brows, mouth flaps on quoted speech, one gesture);
   expression changes SNAP in one frame (drawing_rate.json; strip S25).
10. Lighting cycles to show time passing on a held composition (day→dusk→night→dawn in ~1.5 s) (§12–14).
11. Visual punch-ins on the key word of a sentence; ECU reaction "double take" (round lilac eyes, dot pupils).
12. Foreground-object wipes (bodies or a mouth rushing into the lens) carrying the cut (T06, T07).
13. Callback/bookend composition (opening framing returns at the act turn; ending walks toward camera mid-step,
   no end card).
14. Flat hard-edged blue cast shadows over coral floors and long diagonal light/shadow shapes.
