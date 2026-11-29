# Creator fingerprint — ranked by how fast a viewer spots it

Every one of these must be visible in any Short made with this kit. Numbers: `metrics.json`; stills: `ref_stills/`.

| # | trait | evidence |
|---|---|---|
| 1 | **Mustard-yellow geometric-sans captions** with a thick near-black outline and soft shadow, 1–4 words (median 2), one line, fixed at **y = 0.787 H**, centred, fading in over 3 frames and cut out instantly. | captions.* in metrics; `fullres/0790_*`, every contact sheet |
| 2 | **Saturated night palette**: cobalt/royal-blue sky and walls (#064ca8, #3a67b4) against coral-pink stone (#eb7b7e) and warm rose/orange skin. Mean saturation 0.56. | palette.*; `measure_plots/palette.png` |
| 3 | **Ink caricature drawing**: near-black green ink (#05180d), wobbly variable-width tapered contours (mean 6.3 px at 1080 w, tools/linework.py), broken on lit edges; wrinkle dashes, stubble dots, hair-stroke masses; lilac sclera; bulbous noses; enormous moustaches/beards; flat fills. | linework.*; `fullres/` |
| 4 | **A camera that never stops**: 92% of frames have camera motion; every held shot creeps with a LINEAR push/pull of 4.0–11.7 %/s (median 7.8, 66% push-ins). | camera.* ; `measure_plots/camera.png` |
| 5 | **Whip-pan / streak-blur transitions** that hide the cut (15 of 33 cuts; 76% of all cuts are hidden in motion), ~9 frames: ease-in 4 f → 1 smear → 1–2 streak frames (cut inside) → ease-out 3–5 f. | transitions; `strips/T01, T05` |
| 6 | **Big ease-in-out camera moves between framings** (push ×2–×6, pull-back reveals, crane out-and-back) — 6.5 fast moves per 10 s, median 14 frames, peak speed mid-move. | camera.moves; `easing/` |
| 7 | **Warm rim light** around figures against dark blue + **moon with halo** + soft window light shafts. | `fullres/1880_*`, `fullres/2160_*`, `fullres/0990_*` |
| 8 | **Depth of field**: blurred foreground heads/shoulders/animals framing a sharp subject (OTS); **rack focus** onto the key noun. | `keyframes/k14, k15, k28` |
| 9 | **Pose-to-pose acting on 2s**, minimal: lids, brows, mouth flaps only on quoted speech, one gesture per ~10 s; expression changes SNAP in one frame (blink first as anticipation). | drawing_rate; `strips/S25`, `everyframe/ef_066` |
| 10 | **Lighting cycles to show time passing** on a held composition: day → dusk → night → dawn in ~1.5 s per cycle. | `everyframe/ef_041`, `strips/S17` |
| 11 | **Punch-in / landing push on the sentence's key word**; ECU **double take** (round lilac eyes, dot pupils, dropped jaw) on reversals. | `keyframes/k06, k26` |
| 12 | **Foreground-object wipes**: a body or an open mouth rushing into the lens carries the cut. | `strips/T06, T07` |
| 13 | **Bookends**: the opening composition returns at the turn; the end is a long single shot of the protagonist walking toward camera, mid-step, no end card. | hook_loop; `keyframes/k01, k30` |
| 14 | **Flat hard-edged blue cast shadows** over warm coral floors; long diagonal light/shadow shapes. | `keyframes/k11, k17, k21` |
