# STYLE_GUIDE — how it looks

Format 1080×1920, 24 fps. Everything is full-bleed illustration; only text respects the UI safe zones.
Numbers come from `metrics.json`; stills from `ref_stills/`. `lib/` implements every rule cited here.

## 1. Palette (k-means, k=24, caption band excluded — `measure_plots/palette.png`)
| use | hex (share) | lib name |
|---|---|---|
| night sky / far planes | #064ca8 (8.8%) | `P.sky` |
| stone walls, mid-ground planes | #3a67b4 (13.8%), #355992 (6.6%) shade | `P.wall`, `P.wallShade` |
| deep shadow / pit / interiors | #0d263e (3.6%) | `P.navy` |
| lit stone, warm light planes, skin A | #eb7b7e (6.7%) | `P.coral` |
| pale light, headwear, sclera tint | #e0b5c2 (5.3%) | `P.paleRose` |
| robes (cool) | #316f81 / #1c4c6d (4.2/4.0%) | `P.teal`, `P.tealDark` |
| armour / metal / neutrals | #5f6073, #42425a | `P.slate`, `P.slateDark` |
| costume accents warm | #ef5d42, #e77352, #c58651 | `P.redOrange`, `P.orange`, `P.ochre` |
| animal/fur khaki | #cfc286, #938f77 | `P.khaki`, `P.khakiDark` |
| hair/beard grey-lilac | #aec2c9, #8194b7 | `P.ash`, `P.lilac` |
| skin B (rose) | #c87e8a, #bc5d77, #e06e7e | `SKINS.*` |
| gold, ornaments | #f3a848, #ebc34b | `P.gold`, `P.mustard` |
| ink | **#05180d** (3.1%; near-black share 3.6%) | `INK` |
- Background top band is blue 60%: #3866b0 33%, #064da9 26%; then pale pink 12%, navy 11%, coral 10%, gold 7.5%.
- Rule of contrast: cool blue planes behind, ONE warm mass (skin, coral stone, red costume) in front.
- Interiors switch to warm ground (straw #c8742c / #e9a04a) under blue walls.

## 2. Backgrounds and places
- Richness target: Canny edge density median ≈ 0.08 of pixels (metrics `drawing_detail`). Flat planes need texture
  (blocks ~1/8 frame wide, speckle, chips, cracks), crowds need many small rows, distances need a skyline.
- Flat colour planes with ink-drawn stone blocks (irregular rows, joints offset), cracks = jagged ink lines with small
  branches (`ink.blocks`, `ink.crack`, `env.wall`). Brick/stone texture is always drawn, never a texture image.
- Skies are flat (no gradient) with a moon: pale disc #cfe6f7, grey crater patches, glow halo ≈ 30% of r (`env.moon`).
- Light sources: arched windows glowing white with bars; light shafts = soft semi-transparent pale bands at ~30°
  from vertical (`env.archWindow`, `env.lightShaft`); torches = orange blobs with glow that flicker on 1s (`env.flame`).
- Floors: navy with sparse pale pebble specks at night; straw = hundreds of fine orange strokes in interiors.
- Cast shadows are FLAT, hard-edged, blue (#3a67b4-ish, 75% alpha) on warm floors; long diagonals (`env.castShadow`).
- Large-scale haze is the only gradient allowed: wall bottoms fading to lilac, a radial spotlight pool with dark
  surround for the single most important moment (`light.spotlight`).
- Crowds = rows of tiny figures (robe blob + head + hat), each still ink-outlined, flat colours from the palette,
  rows further back smaller; no individual animation (`env.crowd`).

## 3. Line work (`ink.inkLine`, calibrated with `tools/linework.py`)
- Ink #05180d. Stroke width at 1080 w: mean (ink area ÷ skeleton length) 6.3 px, IQR 4.8–8.8 across frames — nearly CONSTANT on screen whatever the zoom
  (lines do not get fat in close-ups). Shadow side of a form thicker (~1.8×), lit side thin.
- Lines are hand-wobbly (seeded noise, fixed over time — **no line boil**: edge change on holds = 1.8 grey levels).
- Open strokes taper to points at both ends. Closed contours break into gaps on lit edges (`gaps` option).
- Interior marks are separate short strokes, never cross-hatching: wrinkle dashes in rows (`ink.wrinkles`),
  stubble dots over a 30% purple-grey flat (`ink.stubble`), hair/beard/fur as many thin wavy lines plus a few pale
  highlight strokes (`ink.hairStrokes`), soft-form folds as dashed lines (`ink.dashed`), cloth folds as 2–7 long thin
  lines, wood grain as long parallel strokes.

## 4. Fills and texture
- Solid near-black masses cover ~3–4% of every frame (near-black share 3.6%): hair and moustaches, dark doorways and
  openings, pit interiors, open mouths, cuff openings, pupils. Wide shots need at least one (`env.doorway`).
- Flat fills. No gradients inside characters, no cel-shade bands on faces; occasionally one flat darker shape
  (inside a sleeve, under a chin). No gloss, no specular highlights except **glints** on precious objects (4-point
  star that grows and shrinks over ~10 frames, `light.glint`).
- Slight softness/grain is fine; no paper texture overlays.

## 5. Characters (`lib/people.js`; all designs original — build new ones from these rules)
- Detail scales with on-screen size: an ECU carries several times the marks of a wide (people.js DK factor). Never
  draw a close-up face as a clean flat mask: wrinkle lines, socket creases, cheek shade masses, stubble area.
- Face contour is thin (≈ 2 px); the heavy weight is reserved for the shadow side of bodies and props.
- Stubble = a large flat lilac (#9a86b8 @ ~60%) area over the jaw, cheeks and upper lip, peppered with short dots.
- Necks: about jaw-width on stout figures, half on lean ones, shaded under the jaw, the base covered by the collar.
- Proportions: head ≈ 1/6–1/7 of standing height (`headScale` 0.8); big hands; narrow sloped shoulders; A-line robes widening to the
  hem; long wide sleeves; slippers.
- Heads: egg / wide / long / round skulls; large ears with a spiral inner line; **bulbous nose** (often a warmer or
  different colour) with one nostril curl; cheek creases as single arcs.
- Eyes: almond, outlined, **lilac/pink sclera (#dcc0d8), never white**, black pupil disc partly hidden by a **heavy
  upper lid** (default lid ≈ 45%); separate thin lower lid + dashed eye bags with age; brows thick tapered strokes.
- Shock eyes = big lilac discs with small black dot pupils (`EXPR.shock`). Closed/happy = single lid arcs.
- Mouths: thin line at rest; open shapes are dark maroon with yellowish block teeth with gaps; tongue pink.
- Facial hair is a signature: giant curled or drooping moustaches (solid ink + fine strokes), long tufted beards
  made of hundreds of strokes.
- Age = rows of forehead wrinkle dashes + crow's-feet fans + eye bags. Toughness = stubble stipple + heavy brows.
- Antagonists are caricatured further: elongated faces, huge pointed ears, tall pointed hats, crooked yellow teeth,
  narrow yellow eyes.
- Hands: long fingers with 2 knuckle creases each, nails drawn, chunky gold rings with a tiny dark mark.
- Expression set (`EXPR`): neutral, weary, smug, alert, shock, laugh, content, stern, sceptic (one brow up), ashamed,
  grin. Acting = lids, brows and mouth; bodies stay still.
- Turnarounds: front, 3/4 (`turn` ±0.5: face features shift, far ear hidden), profile for walks/turns (±1).

## 6. Objects, numbers, abstract ideas
- Objects are drawn like characters: flat fill + ink + texture marks; precious things get glints.
- Numbers are said in captions, never shown as on-screen graphics, charts or counters. The reference has **no
  on-screen text other than captions** — show quantities with objects (a sack of coins, a crowd, repeated days via
  light cycles).
- Time passing = lighting cycles on a held composition (`light.dayLight`), not clocks or calendars.
- Abstract ideas (betrayal, loyalty, shame) are shown through faces, eyelines and camera (the camera ends on whoever
  the sentence accuses).

## 7. Composition in 9:16 and safe zones
- Subjects big and centred (detail/motion centre of mass x 0.49, y 0.55). Faces in CUs sit at y 0.25–0.45.
- Illustration is full-bleed: 19% of detail in the bottom 20%, 14% in the right 15% — the picture does not avoid the
  UI. Captions do: they sit at y 0.787 (3.4% of caption pixels in the bottom 20%).
- Keep faces and key props out of y > 0.80 and x > 0.85 (phone test, `tools/phone_test.py`).
- Angles: low angle for power (belly/turban looming), high angle / top-down for vulnerability, OTS with a blurred
  foreground head for confrontation, ECU of eyes for reactions, gallery truck along a row for groups.

## 8. Camera optics
- Depth of field: foreground layers blurred 1–2% H, background blurred 0.5–1% H in close-ups, subject sharp
  (`stage.Painter` with `aperture`, `focus`). Blur keeps flat colours (soft-edged shapes).
- Motion blur ONLY when the screen speed exceeds ~1.2% H per frame (whips, snaps, fast pushes): 7% of frames.

## 9. What this style never does
- No gradients inside characters, no glow except glints, fire, moon and rim light; no drop shadows on characters.
- No camera shake, no spring/bounce overshoot, no squash-and-stretch, no line boil.
- No soft cross-dissolves between shots; no fades to black; no end cards, logos, CTAs, progress bars, emoji,
  icons, charts, or any on-screen text besides captions.
- No white sclera, no photorealism, no 3-D shading, no pastel low-saturation palettes, no pure-black outlines.
- No centred title cards on gradients; no corner labels or frame borders.
