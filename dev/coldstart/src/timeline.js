// COLD-START TEST (kit check). Built only from the kit: lib/ + docs. Neutral everyday topic, no audio.
const K = '../../../.claude/skills/ink-fable/lib/';
const { scheduleCaptions, chunkWords } = await import(K + 'captions.js');
const { pullReveal, punchIn, heldDrift, landPush, topDown, multiKey } = await import(K + 'shots.js');
const { frame, keyed, drift, DRIFT } = await import(K + 'camera.js');
const { ease, tween } = await import(K + 'ease.js');
const { P, SKINS, CLOTH } = await import(K + 'palette.js');
const { drawPerson, drawHead, drawHand, blinkLid, mouthAt, headAt, forearm } = await import(K + 'people.js');
const { sky, moon, wall, floor, crowd, archWindow, lightShaft, castShadow, flat, flame, doorway, skyline } = await import(K + 'env.js');
const { dayLight, applyMultiply, glint } = await import(K + 'light.js');
const { shape, line, ellipsePts, dashed, stubble, smooth } = await import(K + 'ink.js');
const { loaf, table, woodPlanks, dough } = await import(K + 'props.js');
const { on2, FPS, findWord } = await import(K + 'timing.js');

const baker = { skin: SKINS.orange, headShape: 'egg', nose: 'bulb', noseColor: '#f27a55', hair: 'fringe', hairColor: '#2c3f6e', beard: 'none',
  moustache: 'curl', stubble: true, age: 0.55, brows: 2, hat: { type: 'cap', color: P.bone }, body: { build: 'stout', robe: CLOTH.teal, sash: P.cream } };
const neighbourL = { skin: SKINS.pink, headShape: 'long', nose: 'hook', hair: 'bald', beard: 'short', beardColor: P.ink, moustache: 'droop', stubble: false, age: 0.6, brows: 2, hat: { type: 'cone', color: P.slate, h: 1.4 }, body: { build: 'broad', robe: CLOTH.slate, armor: true } };
const neighbourR = { skin: SKINS.magenta, headShape: 'egg', nose: 'long', hair: 'bald', beard: 'goatee', beardColor: P.ink, moustache: 'none', age: 0.45, brows: 1, hat: { type: 'cone', color: P.slateDark, h: 1.4 }, body: { build: 'broad', robe: CLOTH.slate, armor: true } };
const passer = { skin: SKINS.pink, headShape: 'long', nose: 'long', hair: 'bald', beard: 'goatee', beardColor: P.ink, moustache: 'none', age: 0.3, hat: { type: 'cone', color: P.mustard, h: 1.8 }, body: { build: 'lean', robe: CLOTH.red } };

const street = (t0, t1, layers, o) => multiKey(t0, t1, layers, [
  { t: 0, f: o.f, drift: DRIFT.med }, { t: o.at - t0, f: o.to, e: 'move', frames: o.frames, drift: -DRIFT.fast },
  { t: o.bread - t0, f: frame(540, 1500, 1.45), e: 'punch', frames: 8, drift: DRIFT.med }], o);
const BAKER1 = { x: 560, y: 2050, s: 1.6 }; const H1 = headAt(BAKER1, baker);
const BAKER4 = { x: 540, y: 2620, s: 2.05 }; const H4 = headAt(BAKER4, baker);
export function buildTimeline(wj) {
  const W = wj.words, at = (w, after = 0) => findWord(W, w, after).start;
  const c1 = at('He') - 6 / FPS, c2 = at('By') - 5 / FPS, c3 = at('Nobody') - 6 / FPS, end = Math.ceil((W[W.length - 1].end + 0.65) * FPS) / FPS;
  const tWake = at('wakes'), tDough = at('dough'), tWhole = at('whole'), tThanks = at('thanks');
  const shots = [
    // 1 — SC04 pull reveal from frame 0 (hook: moving from frame 0), wake on a blink, window + moon revealed on "sun"
    multiKey(0, c1, [
      { depth: 3, fn: (c) => { sky(c, { rect: [-3000, -3000, 7000, 5200] }); moon(c, 300, 420, 70, { seed: 3 }); } },
      { depth: 1.6, fn: (c, lt) => { wall(c, [-700, 520, 1100, 760], { seed: 23, color: P.wallShade, block: 110 }); archWindow(c, 40, 720, 170, 300, { glow: 0.85, seed: 24 });
          wall(c, [880, 640, 700, 640], { seed: 25, color: P.coral, block: 110 });
          wall(c, [-1600, 1250, 4300, 1400], { seed: 21, color: P.wall, lit: { poly: [[700, 1250], [2700, 1250], [2700, 2650], [1300, 2650]], color: P.coral } });
          crowd(c, -1500, 1300, 4000, { rows: 1, size: 70, seed: 26, density: 0.35, colors: [P.slate, P.tealDark, P.wallShade] });
          for (const [tx, sd] of [[-120, 1], [1250, 2], [2300, 3]]) { line(c, [[tx, 1330], [tx, 1250]], { w: 3, seed: 200 + sd }); flame(c, tx, 1245, 26, lt, { seed: sd }); } } },
      { depth: 1, rim: true, fn: (c, lt) => {
          floor(c, [-1600, 1900, 4300, 1600], { color: P.navyFloor, pebbles: 160, seed: 27 });
          castShadow(c, [[BAKER1.x - 120, BAKER1.y - 10], [BAKER1.x + 120, BAKER1.y - 10], [BAKER1.x + 420, BAKER1.y + 700], [BAKER1.x - 60, BAKER1.y + 760]], { color: 'rgba(4,12,30,0.55)' });
          const lt2 = on2(lt), awake = lt2 >= tWake - 0.05;
          // flanking figures (the style opens on the protagonist between two others, cropped by the frame edges)
          drawPerson(c, neighbourL, { x: BAKER1.x - 330, y: BAKER1.y + 30, s: 1.72, turn: 0.45, head: { expr: 'stern', look: [0.6, 0] }, armR: { hand: [80, 180] } }, 31);
          drawPerson(c, neighbourR, { x: BAKER1.x + 340, y: BAKER1.y + 40, s: 1.74, turn: -0.5, head: { expr: 'sceptic', look: [-0.6, 0] }, armL: { hand: [-70, 190] } }, 32);
          drawPerson(c, baker, { ...BAKER1, head: { expr: awake ? 'alert' : 'weary', lid: awake ? (blinkLid(lt2, [tWake + 0.45]) ?? 0.3) : 0.82, tilt: awake ? 0 : 0.06 },
            armL: { hand: [22, 240] }, armR: { hand: [-22, 240] } }, 9);
        } },
    ], [{ t: 0, f: frame(H1.x, H1.y + 260, 1.75), drift: DRIFT.med }, { t: tWake + 0.05, f: frame(H1.x, H1.y + 90, 3.0), e: 'punch', frames: 8, drift: DRIFT.med },
        { t: at('sun.'), f: frame(H1.x - 20, H1.y + 330, 1.35), e: 'move', frames: 28, drift: -DRIFT.med }], { bg: P.sky, out: { type: 'whip_h', dir: 1 } }),
    // 2 — SC11 top-down: hands enter from the top corners (ease.enter 6 f), knead on 2s; SC02 punch-in lands on "dough"
    multiKey(c1, c2, [
      { depth: 1.5, fn: (c) => { flat(c, '#c8742c'); floor(c, [-1200, -1200, 3500, 4300], { color: '#c8742c', straw: '#8a4a1c', seed: 44 }); } },
      { depth: 1, fn: (c, lt) => {
          woodPlanks(c, [40, 400, 1000, 1080], { color: '#8a4a44', planks: 7, seed: 42 });
          castShadow(c, [[1040, 400], [1300, 700], [1300, 1700], [1040, 1480]]);
          const lt2 = on2(lt), u = ease.enter((lt2 - 0.05) * FPS / 6), kt = Math.min(Math.max(0, lt2 - 0.3), 0.5), kn = Math.sin(kt * Math.PI * 2 / 0.5); // knead 1 s then rest
          dough(c, 540, 960, 250, 170, { seed: 60, squash: kn });
        } },
      { depth: 0.95, fn: (c) => { // window light falling across the table: soft pale diagonal band + hard blue shade band (ref k11)
          c.save(); c.globalAlpha = 0.28; c.fillStyle = '#ffe6c8'; c.beginPath(); c.moveTo(-200, 200); c.lineTo(300, 200); c.lineTo(1300, 1500); c.lineTo(800, 1500); c.closePath(); c.fill();
          c.globalAlpha = 0.35; c.fillStyle = '#3a4a9a'; c.beginPath(); c.moveTo(600, -200); c.lineTo(1400, -200); c.lineTo(1400, 900); c.closePath(); c.fill(); c.restore(); } },
      { depth: 0.85, fn: (c, lt) => {
          const lt2 = on2(lt), u = ease.enter((lt2 - 0.05) * FPS / 6), kt = Math.min(Math.max(0, lt2 - 0.3), 0.5), kn = Math.sin(kt * Math.PI * 2 / 0.5);
          for (const side of [-1, 1]) { const hx = 540 + side * (190 - kn * 10), hy = -420 + u * (1250 + kn * 40);
            forearm(c, 540 + side * 330, -500, hx, hy - 60, { robe: CLOTH.teal[0], skin: SKINS.orange[0], grip: 'open', side: -side, ring: side > 0, seed: 70 + side, w: 64, handScale: 1.8 }); }
        } },
    ], [{ t: 0, f: frame(540, 980, 0.95), drift: DRIFT.med }, { t: tDough - c1, f: frame(540, 960, 1.7), e: 'punch', frames: 8, drift: DRIFT.med },
        { t: at('silence.') - c1 + 0.2, f: frame(600, 1080, 1.15, 0.05), e: 'move', frames: 22, drift: DRIFT.med }], { bg: '#c8742c', out: { type: 'zoom_through' } }),
    // 3 — SC10 light cycle dawn→noon on "By noon", then SC04 pull reveal of the street on "whole street"; fg loaves defocused
    street(c2, c3, [
      { depth: 2.2, fn: (c) => { sky(c, { rect: [-3000, -3000, 7000, 4100] }); skyline(c, -1600, 640, 4300, 360, { seed: 91, towers: 5 }); } },
      { depth: 1.4, fn: (c, lt) => {
          wall(c, [-1400, 820, 1700, 600], { seed: 81, color: P.wall, block: 95, lit: { poly: [[-1400, 820], [-200, 820], [300, 1420], [-1400, 1420]], color: P.coral } });
          wall(c, [420, 640, 900, 780], { seed: 82, block: 95, color: P.coral, lit: { poly: [[1200, 380], [2000, 380], [2000, 1420], [1500, 1420]], color: P.wallShade } });
          archWindow(c, 600, 760, 120, 190, { glow: 0.9, seed: 83, frame: P.wallShade }); archWindow(c, 1000, 760, 120, 190, { glow: 0.9, seed: 84, frame: P.wallShade });
          doorway(c, 780, 1100, 200, 320, { seed: 88, frame: P.wallShade }); doorway(c, -260, 1120, 180, 300, { seed: 89 });
          floor(c, [-1400, 1400, 3500, 1800], { color: P.coral, pebbles: 260, seed: 86, cracks: 26 }); for (let k = 0; k < 14; k++) line(c, [[-900 + k * 220, 2000], [-700 + k * 200, 2700]], { w: 1.4, seed: 87 + k, taper: 0.4 });
          castShadow(c, [[-1400, 1400], [500, 1400], [-200, 3200], [-1400, 3200]]);
          crowd(c, -900, 1580, 2700, { rows: 7, size: 95, seed: 85, density: 1.0 });
          for (const [tx, sd] of [[-500, 6], [380, 7], [1350, 8]]) { line(c, [[tx, 1240], [tx, 1150]], { w: 3, seed: 220 + sd }); flame(c, tx, 1145, 30, lt, { seed: sd }); }
        } },
      { depth: 0.5, fn: (c) => { for (let i = 0; i < 3; i++) { c.save(); c.translate(250 + i * 300, 2050 + (i % 2) * 60); c.scale(3.2, 3.2); loaf(c, { seed: 90 + i }); c.restore(); } } },
    ], { f: frame(560, 1350, 2.4), to: frame(540, 1080, 1.02), at: tWhole + 0.35, frames: 32, bg: P.sky, bread: at('bread.'),
         overlay: (ctx, lt) => { const ph = 0.74 + Math.min(1, Math.max(0, lt / 0.9)) * 0.26; applyMultiply(ctx, dayLight(ph).mul); }, out: { type: 'whip_h', dir: -1 } }),
    // 4 — SC06/SC03: OTS past a defocused passer-by, push LANDS on the baker's face on "thanks"; lids lower on 2s; rim light
    multiKey(c3, end, [
      { depth: 1.7, fn: (c, lt) => { wall(c, [-1800, -1400, 4600, 4800], { seed: 101, color: P.wall, block: 240, cracks: 1.2 });
          for (const [tx, sd] of [[60, 4], [1060, 5]]) { shape(c, [[tx - 24, 700], [tx + 24, 700], [tx + 14, 760], [tx - 14, 760]], P.ochre, { w: 2.4, seed: 210 + sd }); flame(c, tx, 698, 30, lt, { seed: sd }); } } },
      { depth: 1, rim: true, fn: (c, lt) => {
          const lt2 = on2(lt), u = Math.min(1, Math.max(0, (lt2 - (tThanks - c3)) / 0.5));
          drawPerson(c, baker, { ...BAKER4, head: { expr: u > 0.5 ? 'weary' : 'neutral', lid: 0.45 + u * 0.4, look: [-0.25, 0.05] }, armL: { hand: [-60, 240] }, armR: { hand: [60, 240] } }, 7);
          const cy = H4.y + 330; shape(c, [[-300, cy + 20], [1400, cy - 20], [1400, cy + 900], [-300, cy + 900]], '#8a4a44', { w: 3, seed: 102 });
          for (let k = 0; k < 11; k++) line(c, [[-200, cy + 50 + k * 60], [1300, cy + 30 + k * 62]], { w: 1.2, seed: 120 + k, taper: 0.3 });
          woodPlanks(c, [-300, cy + 20, 1700, 900], { color: '#8a4a44', planks: 5, seed: 103 });
          for (let i = 0; i < 2; i++) { c.save(); c.translate(180 + i * 720, cy - 10); c.scale(1.7, 1.7); loaf(c, { seed: 110 + i }); c.restore(); }
          for (const side of [-1, 1]) forearm(c, H4.x + side * 175, H4.y + 230, H4.x + side * 190, cy + 40, { robe: CLOTH.teal[0], skin: SKINS.orange[0], grip: 'relaxed', side: side, ring: side < 0, seed: 130 + side, w: 70, handScale: 1.5 });
        } },
      { depth: 0.42, fn: (c, lt) => { const x = 1250 - lt * 2600; if (x > -500) drawPerson(c, passer, { x, y: H4.y + 1500, s: 1.55, turn: 0.6, walk: on2(lt) * 2.4 }, 12); } },
    ], [{ t: 0, f: frame(H4.x + 260, H4.y + 300, 1.05), drift: DRIFT.fast }, { t: at('ever') - c3 + 0.1, f: frame(H4.x - 60, H4.y + 280, 1.15), e: 'move', frames: 22, drift: DRIFT.fast },
        { t: tThanks - c3, f: frame(H4.x, H4.y + 60, 2.2), e: 'land', frames: 13, drift: DRIFT.med }], { bg: P.wall }),
  ];
  shots.forEach((s) => { const cam = s.camera; s.camera = (lt, dur) => ({ ...cam(lt, dur), aperture: 7, focus: 1 }); });
  return { duration: end, shots, captions: scheduleCaptions(chunkWords(W)) };
}
