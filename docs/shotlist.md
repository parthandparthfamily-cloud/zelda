# Shot list — "The bridge builder" (81.03 s, 1945 frames @ 24 fps)

Source: `input/words.json` (word-level, 238 words, 38 sentences; the script has no punctuation, so sentence starts
come from capitalisation after a pause — kit v0.6 rule). Captions = `chunkWords(words)` verbatim (106 chunks,
1–4 words, median 2); the script's own wording and casing, no punctuation added.
Cuts sit **6 f (0.25 s) before** the sentence they open unless noted (SYNC_GRAMMAR rule 2). Every move ENDS on its
key word (rule 4). Characters on 2s, camera/light on 1s. All characters and objects are original designs:

| cast | design (STYLE_GUIDE §5 rules) |
|---|---|
| **Builder** (protagonist) | stocky, broad; wide head, bald crown with an ash-grey temple fringe; huge drooping ash moustache + short stubbly beard; tan skin, bulb nose in rose; deep age lines; ochre work robe with a dark leather apron, rolled sleeves; big mason's hands. |
| **King** | lean, long face, narrow jaw with a black goatee and thin brush moustache; tall gold crown with three blue stones; red robe with bone-white fur collar and mustard sash; rose skin. |
| **Rival A** | antagonist caricature: very long face, hooked nose, narrow yellow eyes, crooked yellow teeth, tall slate cone hat; lilac robe; magenta skin. |
| **Rival B** | round and fat, wide head, tiny eyes, curled black moustache, flat teal cap; navy robe with a gold purse on his belt; pink skin. |
| Guards / soldiers | broad build, slate helmets + mail stipple, spears; faces varied (seeded). |
| Animals (new kit rig) | horse (khaki/ochre/slate coats), war elephant (slate grey, red-gold saddle cloth), all ink-outlined, flat fill, texture strokes. |
| Places | the old stone bridge (five arches, coral-lit stone blocks over a night-blue river), the riverbank with the execution post, the king's hall (arched windows + light shafts), the city skyline. |

Legend: **T** = transition into the NEXT shot. Fingerprint traits (FINGERPRINT.md #1–14) in the last column.

## Beat 1 — hook (0.00–7.11)
| shot | time | words | catalog | drawn | camera (move · ease) | T out | traits |
|---|---|---|---|---|---|---|---|
| S01 | 0.00–1.58 | He's about to be executed | SC01→SC04 | Builder MCU, wrists bound, flanked by two cropped guards (left helmet + spear, right shoulder); night sky, moon w/ halo, torches; the bridge far behind | frame 0 already pushing (crane-down settle 0–0.5 s); on "executed" (0.88) ease-in-out pull ×0.55 + tilt (16 f) revealing the riverbank, executioner's block, bridge | **fg_wipe**: a passing guard's blurred shoulder rises into the lens 1.50–1.58 | 1,2,3,4,6,7,9,12 |
| S02 | 1.58–3.63 | for a bridge that hasn't fallen down | SC04 + SC01 | the old bridge from the bank, five arches, coral-lit blocks, cracks, torches on the parapet, river with ripple lines, moon | held drift (pull); on "fallen down" tilt down the central pier to the water, ease-in-out 18 f landing on "down" (3.06) | **whip_h** → | 2,3,4,6,7,14 |
| S03 | 3.63–5.49 | For 40 years he's built | SC10 LIGHT_CYCLE | Builder (younger → older over the shot) chiselling a stone block at a half-built arch; day→dusk→night→dawn ≈ 1.5 s/cycle; mallet strikes on 2s | slow linear push; key push on "years" | **whip_v** (up) → | 9,10 |
| S04 | 5.49–7.11 | every bridge in the kingdom | SC04 PULL_REVEAL | high wide: a river valley winding into the distance with many stone bridges, the city on a hill, moon | arrives from the whip already high; pull ×0.5 + tilt landing on "kingdom" (6.56), then slow pull | **whip_h** → | 4,5,6 |

## Beat 2 — accusation (7.11–17.61)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S05 | 7.11–9.31 | But his rivals whisper to the king | SC06 OTS_DOF | king's hall: blurred fg = king's crown + fur shoulder (depth 0.45, right); Rival A + B lean in to whisper, hands at mouths; arched windows, light shafts, flat blue floor shadows | drift; on "rivals" (7.72) truck from A to B (8 f); on "king" (8.88) small land push | **hard** | 2,7,8,14 |
| S06 | 9.31–11.93 | He used cheap stone and kept the gold | SC18 + SC16 + "camera accuses" | Rival A CU talking (mouth flaps on 2s); his fingers rise into frame crumbling a grey stone (dust on 2s) on "stone"; Rival B beside, his gold purse at his belt | drift; gesture rises 6 f ease-out arc on "stone" (10.40); on "gold" (11.50) ease-in-out move lands on **Rival B's own purse** + glint (WIT 3) | **whip_h** → | 3,9,11 |
| S07 | 11.93–15.15 | The new bridge will collapse / and hundreds will die | SC04 + SC22 | the imagined new bridge (pale fresh stone, scaffolding) packed with tiny townsfolk; a crack grows across the arch on "collapse"; on "die" the crowd's faces turn down | punch toward the crack ending on "collapse" (13.12); pull reveal of the crowd on the deck landing on "hundreds" (14.06) | **zoom_through** → | 6,11 |
| S08 | 15.15–16.57 | The king believes them | SC13 + SC14 | King on throne, low angle, red/mustard against blue walls, windows | low-angle push; 8-f punch to ECU eyes on "believes" (15.84); lids lower 12 f on 2s (smug belief, WIT 6) | **hard** | 9,11 |
| S09 | 16.57–17.61 | Execute him | SC18 + smear point | King MS, quoted line → mouth flaps; pointing arm swings to camera (2-f hold, 1 smear frame, 6-f tail) | land push on "Execute" | **whip_h** → | 9,12 |

## Beat 3 — the request (17.61–30.71)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S10 | 17.61–21.25 | The old builder doesn't argue / He asks for one thing | SC01 + SC16 GESTURE_INSERT | Builder kneeling in chains between guards in the hall, dead-pan; a big fg hand (his own, perspective) rises from the bottom edge with ONE finger on "one" | drift; land push on "builder" (18.30); push on the face while the finger rises (arc, ease-out 6 f) ending on "one" (20.72) | **orbit** → | 9,11 |
| S11 | 21.25–24.61 | Before you kill me march your army across my bridge | SC18 + SC04 | Builder CU talking (flaps on 2s), rim light; behind him an arched window with the bridge outside | slow push while talking; on "army" crane out/pull reveal (22 f) landing on "bridge" (24.22) framed through the window | **hard** | 7,9 |
| S12 | 24.61–26.33 | And let me stand underneath it | SC14 ECU | Builder ECU, quoted line, calm; lids level | punch-in to ECU on "underneath" (25.80) | **hard** (reaction pair) | 9,11 |
| S13 | 26.33–27.55 | The king laughs | SC03 + laugh | King low angle: neutral → squint → closed smile → open laugh in 2s steps (~10 f) | land push on "laughs" (27.02) | **whip_v** (down) → | 9 |
| S14 | 27.55–29.65 | If it falls / it falls on you | SC05 CRANE_OUT_AND_BACK | OTS from behind the king (blurred crown, high angle) down to the small kneeling builder; king's quoted line | out on "If it falls" (crane up, 14 f); on "it falls on you" a land push DROPS onto the builder, landing on "you" (29.30) (WIT 4) | **hard** | 8,11 |
| S15 | 29.65–30.71 | Fine | SC14 + true hold | Builder ECU: dead-pan, mouth "Fine", then an **8-f true hold** | slow drift; hold lands the punch line | **hard** → bookend | 9 |

## Beat 4 — morning (30.71–40.66)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S16 | 30.71–34.13 | Morning comes / The whole city crowds the riverbank | SC20 BOOKEND + SC04 + SC22 | the **opening composition** again (builder MCU flanked by guards) as night turns to dawn (light on 1s); then big pull reveal: both riverbanks packed with rows of tiny townsfolk, the bridge, long flat blue shadows on coral ground | hard cut in; dawn light 0–1.0 s; pull reveal ×0.35 + tilt 30 f landing on "city"/"crowds" (32.91), then slow pull | **whip_h** → | 2,10,13,14 |
| S17 | 34.13–36.72 | The old man wades into the freezing water | SC09 TRACK_WALK | side view: builder wading thigh-deep, ripples rings, breath puff, shiver on 2s; fg reeds pass faster (parallax) | camera tracks with him; small push on "freezing" | **fg_wipe** (a pier stone passes the lens) | 3,9 |
| S18 | 36.72–38.86 | and stands right under the center arch | SC04 low angle | from the water downstream: the huge central arch towering, the builder tiny beneath it, coral-lit underside, moon behind | tilt up + pull ×0.6 (22 f) landing on "arch" (38.55) | **whip_h** → | 4,6,7 |
| S19 | 38.86–40.66 | His rivals are smiling | SC08 GALLERY_TRUCK | Rival A, Rival B and a third rival in a row on the bank, smug grins, yellow crooked teeth | stops ~20 f; 7-f truck between faces, landing on B on "smiling" (40.05) | **whip_h** → | 3,9,11 |

## Beat 5 — the crossing (40.66–54.56)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S20 | 40.66–42.42 | The army starts to cross | **SC24 PROCESSION** (new) | low angle from the bank up at the bridge deck: a column of helmeted soldiers with spears marching onto it on 2s, banners | truck against the column; ease-in-out push on "cross" (41.93) | **fg_wipe** (soldier's body) | 4,12 |
| S21 | 42.42–43.96 | A thousand soldiers | SC24 | close low side view: marching legs/shields/spears passing on 2s | truck; punch on "thousand" | **fg_wipe** (horse's chest) | 9,12 |
| S22 | 43.96–45.38 | Five hundred horses | SC24 | horses + riders passing, hooves on 2s, manes lag 1–2 f | truck; push on "horses" | **fg_wipe** (wagon wheel) | 9,12 |
| S23 | 45.38–46.86 | Wagons full of iron | SC24 + SC07 | ox-wagons loaded with iron bars (glint); wheels turn on 1s | truck; rack focus wheel → iron on "iron" (46.57) | **fg_wipe** (elephant's leg) | 8,12 |
| S24 | 46.86–48.26 | Then the war elephants | SC12 CHARGE-style | a war elephant striding onto the bridge toward the low lens, saddle cloth, rider; foot lands on "elephants" | low-angle push; land on "elephants" (47.81) | **whip_v** (down) → | 6,9 |
| S25 | 48.26–49.92 | The bridge doesn't shake | SC01 low angle | under the arch from the water: the builder's head + shoulders soft in fg (DOF), the elephant's silhouette crossing above the parapet; stones dead still | slow push; land on "shake" (49.49) | **hard** | 8 |
| S26 | 49.92–51.78 | Not one stone moves | SC15 DOUBLE_TAKE | Rival A ECU: half-lids → blink → 1-f snap to disc eyes + dropped jaw → 8-f true hold | land push on "stone"; snap on "moves" (51.13) | **whip_v** (up) → | 11 |
| S27 | 51.78–54.56 | Not one grain of dust falls on his head | SC11 TOP_DOWN | bird's-eye: the builder in the water, radial ripple rings, arch shadow band across; he looks up into the lens, content; no dust | slow push + tiny roll; push lands on "head" (54.07) | **whip_h** → | 9,14 |

## Beat 6 — the king's question (54.56–68.68)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S28 | 54.56–56.62 | The king rides down to the water | SC09 TRACK_WALK | side view: the king on a horse riding down the bank (gait on 2s), crowd behind, rim light | track; ease push on "water" | **orbit** → | 7,9 |
| S29 | 56.62–58.52 | Why would you risk your life like that | SC06 OTS + SC18 | OTS over the builder's blurred bald head (fg) up to the king on horseback; mouth flaps | drift; small push on "life" | **hard** | 8,9 |
| S30 | 58.52–63.00 | The old man looks up / I've stood under every bridge I ever built | SC03 + SC18 | Builder in the water: head lifts on 2s on "looks up", then talks (flaps), rim light, arch behind | land push ×2.5 on "up" (59.89); slow push; move on "every bridge" | **whip_h** → | 7,9,11 |
| S31 | 63.00–66.00 | For 40 years I trusted my work with my life | SC10 LIGHT_CYCLE | one held composition: the builder standing under an arch; each light cycle (≈1.5 s) shows a different bridge and his hair darker → grey (WIT 7) | slow push 1s; push on "life" | **whip_h** → | 10 |
| S32 | 66.00–68.68 | You couldn't trust me with yours for one day | WIT 3 camera accuses | builder ECU talking → continuous move to the king's face, which falls | ease-in-out pan/pull ending on the king on "yours" (67.43) | **hard** | 6,11 |

## Beat 7 — ending (68.68–81.04)
| shot | time | words | catalog | drawn | camera | T out | traits |
|---|---|---|---|---|---|---|---|
| S33 | 68.68–70.16 | The king is ashamed | SC14 + action_whip | King ECU, lids lower (ashamed), head bows | push; the bow carries the cut | **action_whip** → | 5,9 |
| S34 | 70.16–72.12 | He drags the liars forward | SC17-style two-shot | the king hauls Rivals A + B by their collars toward the lens; rivals stumble on 2s, sleeves lag | push following the drag; land on "forward" (71.55) | **hard** | 9 |
| S35 | 72.12–74.52 | and tells the builder to choose their punishment | SC08 GALLERY_TRUCK payoff | the rivals kneel on the bank; the same truck as S19 shows each face drooping (WIT 9), ending on the builder | truck stops ~20 f; land on "punishment" (73.87) | **hard** | 9,11 |
| S36 | 74.52–76.76 | The old man just points at the bridge | SC16 + smear point | Builder MS: arm points off right (2-f hold, smear frame, 6-f tail) on "points" (75.75) | push; whip in the pointing direction | **whip_h** → | 5,9 |
| S37 | 76.76–81.04 | Let them walk home across it / Every day / Until they believe in it too | SC21 ENDING_WALK + SC10 | low angle on the bridge deck: the builder walks toward camera flanked by the two rivals who glance down at the stones; light cycles day → dusk → night on "Every day"; ends at night, moon, mid-step; last 3 f caption-free | slow linear push, no stop; no end card | — | 2,7,10,13,14 |

## Totals
37 shots → 36 cuts = 4.4 cuts / 10 s (band 2.4–5); hidden in motion (whips, wipes, orbit, zoom-through,
action-whip): 24 of 36 = 67%. Planned eased fast moves ≈ 55 → visual events ≈ 0.85 /s (band 0.6–1.15).
True holds: S15 "Fine" (8 f), S26 double take (8 f). Longest shot of the second half: S37 (4.3 s).

## Fingerprint coverage
| # | trait | shots |
|---|---|---|
| 1 | mustard captions | all |
| 2 | night palette | all (S16 dawn returns to night by S17; S37 ends on night) |
| 3 | ink caricature | all; rivals = caricatured antagonists |
| 4 | camera never stops | all |
| 5 | whip / streak transitions | S02, S03, S04, S06, S09, S13, S16, S18, S19, S24, S26, S27, S30, S31, S33, S36 |
| 6 | big eased moves | S01, S02, S04, S07, S11, S14, S16, S18, S32 |
| 7 | rim light, moon, window shafts | S01, S02, S05, S11, S18, S28, S30, S37 |
| 8 | DOF / OTS / rack focus | S05, S14, S23, S25, S29 |
| 9 | pose-to-pose on 2s | all acting |
| 10 | lighting cycles | S03, S16, S31, S37 |
| 11 | punch-in on key word / double take | S06, S07, S08, S12, S14, S19, S26, S30 |
| 12 | foreground wipes | S01, S17, S20–S23 |
| 13 | bookends + ending walk | S16 (returns to S01), S37 |
| 14 | flat blue cast shadows | S02, S05, S16, S27, S37 |

## New kit work this script needs
- **SC24 PROCESSION** (S20–S23): a column of units crosses the frame on 2s while the camera trucks against it; each
  counted item in a list gets its own framing; the nearest body of the next unit wipes the lens to carry the cut.
- **Quadruped rig** (`lib/animals.js`: horse, elephant, ox) for S20–S24, S28, S29.
- **Water** (`env.water`, ripple rings) for S02, S17, S18, S25, S27, S30.
