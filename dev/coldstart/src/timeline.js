// COLD-START TEST (kit check). Built only from the kit: lib/ + docs. Neutral everyday topic, no audio.
const K = '../../../.claude/skills/ink-fable/lib/';
const { scheduleCaptions, chunkWords } = await import(K + 'captions.js');
const { pullReveal, punchIn, heldDrift, landPush, topDown, multiKey } = await import(K + 'shots.js');
const { frame, keyed, drift, DRIFT } = await import(K + 'camera.js');
const { ease, tween } = await import(K + 'ease.js');
const { P, SKINS, CLOTH } = await import(K + 'palette.js');
const { drawPerson, drawHead, drawHand, blinkLid, mouthAt, headAt } = await import(K + 'people.js');
const { sky, moon, wall, floor, crowd, archWindow, lightShaft, castShadow, flat } = await import(K + 'env.js');
const { dayLight, applyMultiply, glint } = await import(K + 'light.js');
const { shape, line, ellipsePts, dashed, stubble, smooth } = await import(K + 'ink.js');
const { loaf, table } = await import(K + 'props.js');
const { on2, FPS, findWord } = await import(K + 'timing.js');

const baker = { skin: SKINS.orange, headShape: 'wide', nose: 'bulb', noseColor: '#f0845e', hair: 'fringe', hairColor: '#2c3f6e', beard: 'none',
  moustache: 'curl', stubble: true, age: 0.55, brows: 2, hat: { type: 'cap', color: P.bone }, body: { build: 'stout', robe: CLOTH.teal, sash: P.cream } };
const passer = { skin: SKINS.pink, headShape: 'long', nose: 'long', hair: 'bald', beard: 'goatee', beardColor: P.ink, moustache: 'none', age: 0.3, hat: { type: 'cone', color: P.mustard, h: 1.8 }, body: { build: 'lean', robe: CLOTH.red } };

const street = (t0, t1, layers, o) => multiKey(t0, t1, layers, [
  { t: 0, f: o.f, drift: DRIFT.med }, { t: o.at - t0, f: o.to, e: 'move', frames: o.frames, drift: -DRIFT.med },
  { t: o.bread - t0, f: frame(540, 1500, 1.45), e: 'punch', frames: 8, drift: DRIFT.med }], o);
const BAKER4 = { x: 540, y: 2620, s: 2.05 }; const H4 = headAt(BAKER4);
export function buildTimeline(wj) {
  const W = wj.words, at = (w, after = 0) => findWord(W, w, after).start;
  const c1 = at('He') - 6 / FPS, c2 = at('By') - 5 / FPS, c3 = at('Nobody') - 6 / FPS, end = Math.ceil((W[W.length - 1].end + 0.65) * FPS) / FPS;
  const tWake = at('wakes'), tDough = at('dough'), tWhole = at('whole'), tThanks = at('thanks');
  const shots = [
    // 1 — SC04 pull reveal from frame 0 (hook: moving from frame 0), wake on a blink, window + moon revealed on "sun"
    pullReveal(0, c1, [
      { depth: 1, fn: (c, lt) => {
          wall(c, [-1400, -1400, 3900, 4600], { seed: 21, color: P.wallShade });
          archWindow(c, 700, 330, 250, 420, { glow: 0.1, seed: 22 }); moon(c, 820, 470, 58, { seed: 3 });
          // bed: pillow + blanket
          shape(c, [[100, 900], [980, 870], [1010, 1160], [70, 1190]], P.paleRose, { w: 3, seed: 23 });
          const lt2 = on2(lt), awake = lt2 >= tWake;
          c.save(); c.translate(540, 1000); c.scale(3.0, 3.0); c.rotate(awake ? -0.04 : -0.2);
          drawHead(c, baker, { expr: awake ? 'alert' : 'ashamed', lid: awake ? (blinkLid(lt2, [tWake + 0.5]) ?? 0.3) : 1 }, 9); c.restore();
          shape(c, [[-200, 1250], [400, 1205], [1300, 1260], [1300, 2600], [-200, 2600]], P.teal, { w: 3.2, seed: 24 });
          for (let k = 0; k < 12; k++) line(c, [[40 + k * 95, 1270 + (k % 3) * 30], [20 + k * 100, 1650], [50 + k * 92, 2300]], { w: 1.5, seed: 30 + k, taper: 0.4 });
          for (let k = 0; k < 9; k++) dashed(c, [[-100, 1500 + k * 120], [500, 1470 + k * 124], [1200, 1510 + k * 118]], { seed: 40 + k, w: 1.2, on: 0.05, off: 0.04 });
        } },
    ], { f: frame(540, 960, 1.9), to: frame(640, 740, 1.0), at: at('sun.'), frames: 20, bg: P.navy, out: { type: 'whip_h', dir: 1 } }),
    // 2 — SC11 top-down: hands enter from the top corners (ease.enter 6 f), knead on 2s; SC02 punch-in lands on "dough"
    punchIn(c1, c2, [
      { depth: 1, fn: (c, lt) => {
          flat(c, '#c8742c'); floor(c, [-800, -800, 2700, 3600], { color: '#c8742c', straw: '#8a4a1c', seed: 44 }); c.save(); c.translate(540, 1000); c.scale(2.4, 2.4); table(c, { w: 400, h: 520, seed: 41 }); c.restore();
          shape(c, [[60, 450], [1020, 420], [1060, 1400], [20, 1440]], '#8a4a44', { w: 3, seed: 42 });
          for (let k = 0; k < 9; k++) line(c, [[80, 520 + k * 100], [1000, 500 + k * 104]], { w: 1.3, seed: 50 + k, taper: 0.3 });
          castShadow(c, [[1060, 420], [1300, 700], [1300, 1700], [1060, 1400]]);
          const lt2 = on2(lt), u = ease.enter((lt2 - 0.05) * FPS / 6), kt = Math.min(Math.max(0, lt2 - 0.3), 1.0), kn = Math.sin(kt * Math.PI * 2 / 0.5); // knead 1 s (two pushes) then rest
          // dough squashes with the push (shape change only, drawn on 2s)
          shape(c, ellipsePts(540, 960 - kn * 10, 250 + kn * 18, 170 - kn * 12, 18), '#f1e2bf', { w: 3, seed: 60 });
          dashed(c, [[380, 940], [540, 900 - kn * 10], [700, 940]], { seed: 61, w: 1.6 }); dashed(c, [[420, 1020], [560, 1050], [680, 1010]], { seed: 62, w: 1.4 });
          c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff6e0'; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 260 + (i % 7) * 22; c.beginPath(); c.arc(540 + Math.cos(a) * r, 960 + Math.sin(a) * r * 0.7, 4 + (i % 3) * 2, 0, 6.28); c.fill(); } c.restore();
          for (const side of [-1, 1]) { const hx = 540 + side * (200 - kn * 10), hy = -420 + u * (1300 + kn * 40);
            shape(c, [[hx - side * 40 - 70, -600], [hx - 70, hy - 130], [hx + 70, hy - 130], [hx - side * 40 + 70, -600]], P.teal, { w: 3, seed: 70 + side });
            drawHand(c, hx, hy - 40, Math.PI / 2 + side * 0.2, 'open', SKINS.orange[0], -side, 80 + side, side > 0, 1.9); }
        } },
    ], { f: frame(540, 980, 0.95), to: frame(540, 960, 1.7), at: tDough, frames: 8, bg: '#c8742c', out: { type: 'zoom_through' } }),
    // 3 — SC10 light cycle dawn→noon on "By noon", then SC04 pull reveal of the street on "whole street"; fg loaves defocused
    street(c2, c3, [
      { depth: 2.2, fn: (c) => { sky(c, { rect: [-3000, -3000, 7000, 4100] }); } },
      { depth: 1.4, fn: (c) => {
          wall(c, [-1400, 300, 1700, 1120], { seed: 81, color: P.wall, lit: { poly: [[-1400, 300], [-200, 300], [300, 1420], [-1400, 1420]], color: P.coral } });
          wall(c, [300, 200, 1700, 1220], { seed: 82, color: P.coral, lit: { poly: [[1200, 380], [2000, 380], [2000, 1420], [1500, 1420]], color: P.wallShade } });
          archWindow(c, 560, 640, 160, 250, { glow: 0.9, seed: 83, frame: P.wallShade }); archWindow(c, -700, 700, 160, 250, { glow: 0.9, seed: 84 });
          floor(c, [-1400, 1400, 3500, 1800], { color: P.coral, pebbles: 260, seed: 86 }); for (let k = 0; k < 14; k++) line(c, [[-900 + k * 220, 2000], [-700 + k * 200, 2700]], { w: 1.4, seed: 87 + k, taper: 0.4 });
          castShadow(c, [[-1400, 1400], [500, 1400], [-200, 3200], [-1400, 3200]]);
          crowd(c, -900, 1560, 2700, { rows: 4, size: 170, seed: 85, density: 0.85 });
        } },
      { depth: 0.5, fn: (c) => { for (let i = 0; i < 3; i++) { c.save(); c.translate(250 + i * 300, 2050 + (i % 2) * 60); c.scale(3.2, 3.2); loaf(c, { seed: 90 + i }); c.restore(); } } },
    ], { f: frame(560, 1350, 2.4), to: frame(540, 1080, 1.02), at: tWhole + 0.35, frames: 18, bg: P.sky, bread: at('bread.'),
         overlay: (ctx, lt) => { const ph = 0.74 + Math.min(1, Math.max(0, lt / 0.9)) * 0.26; applyMultiply(ctx, dayLight(ph).mul); }, out: { type: 'whip_h', dir: -1 } }),
    // 4 — SC06/SC03: OTS past a defocused passer-by, push LANDS on the baker's face on "thanks"; lids lower on 2s; rim light
    landPush(c3, end, [
      { depth: 2.4, fn: (c) => { wall(c, [-1800, -1400, 4600, 4800], { seed: 101, color: P.wall }); } },
      { depth: 1, rim: true, fn: (c, lt) => {
          const lt2 = on2(lt), u = Math.min(1, Math.max(0, (lt2 - (tThanks - c3)) / 0.5));
          drawPerson(c, baker, { ...BAKER4, head: { expr: u > 0.5 ? 'weary' : 'neutral', lid: 0.45 + u * 0.4, look: [-0.25, 0.05] }, armL: { hand: [-60, 240] }, armR: { hand: [60, 240] } }, 7);
          const cy = H4.y + 560; shape(c, [[-300, cy + 20], [1400, cy - 20], [1400, cy + 900], [-300, cy + 900]], '#8a4a44', { w: 3, seed: 102 });
          for (let k = 0; k < 11; k++) line(c, [[-200, cy + 50 + k * 60], [1300, cy + 30 + k * 62]], { w: 1.2, seed: 120 + k, taper: 0.3 });
          for (let i = 0; i < 2; i++) { c.save(); c.translate(250 + i * 580, cy - 10); c.scale(1.7, 1.7); loaf(c, { seed: 110 + i }); c.restore(); }
        } },
      { depth: 0.42, fn: (c, lt) => { const x = 1250 - lt * 2600; if (x > -500) drawPerson(c, passer, { x, y: H4.y + 1500, s: 1.55, turn: 0.6, walk: on2(lt) * 2.4 }, 12); } },
    ], { f: frame(H4.x, H4.y + 300, 1.05), to: frame(H4.x, H4.y + 60, 2.2), at: tThanks, frames: 13, bg: P.wall }),
  ];
  shots.forEach((s) => { const cam = s.camera; s.camera = (lt, dur) => ({ ...cam(lt, dur), aperture: 11, focus: 1 }); });
  return { duration: end, shots, captions: scheduleCaptions(chunkWords(W)) };
}
