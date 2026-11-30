// b01 — HOOK (0.00–7.11): S01 MCU flanked → pull reveal → fg_wipe · S02 the old bridge → tilt to the water → whip_h ·
// S03 light-cycle years of building → whip_v · S04 a valley of bridges, pull reveal on "kingdom" → whip_h.
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, clamp01, P, SKINS, drawPerson, headAt, blinkLid, sky, moon, wall, floor, flame, castShadow,
  skyline, crowd, water, ripples, treeClump, fieldStrip, houses, line, shape, ellipsePts, shade, mixHex, dayLight, applyMultiply, fgWipeLayer, mulberry32, hash, W, H } from '../kit.js';
import { builder, builderYoung, guard } from '../cast.js';
import { bridge, bank, chopBlock, axe, spear, ropeBind, stoneBlock, mallet, chisel } from '../props.js';

// ---- shared set: the execution bank (S01, and the bookend S16 reuses it) ----
export const BLD1 = { x: 540, y: 2180, s: 1.7 };
export function executionBank(o = {}) {
  const H1 = headAt(BLD1, builder);
  return {
    H1,
    layers: (t0 = 0, light = null) => [
      { depth: 4, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 7000], color: o.skyColor || P.sky }); moon(c, 860, 520, 78, { seed: 2 }); } },
      { depth: 2.6, fn: (c, lt) => { skyline(c, -1400, 860, 3900, 380, { seed: 12, towers: 4, color: P.wallShade });
          water(c, [-2400, 1220, 6000, 1200], { t: lt, seed: 13, color: '#0a3f8c', light: { x: 860, w: 150 } });
          bridge(c, { x: -1300, y: 960, w: 3600, h: 300, arches: 7, seed: 14, torches: 5, t: lt, detail: 0.6 }); } },
      { depth: 1.5, fn: (c, lt) => { floor(c, [-2000, 1700, 5200, 1600], { color: '#7a3b45', pebbles: 140, cracks: 10, seed: 15 });
          for (const [tx, sd] of [[-380, 1], [1460, 2]]) { line(c, [[tx, 1820], [tx, 1520]], { w: 4, seed: 30 + sd, color: '#3a2416' }); flame(c, tx, 1510, 40, lt, { seed: sd }); } } },
      { depth: 1, rim: true, fn: (c, lt) => {
          const t2 = on2(lt);
          castShadow(c, [[BLD1.x - 150, BLD1.y - 6], [BLD1.x + 150, BLD1.y - 6], [BLD1.x + 520, BLD1.y + 520], [BLD1.x + 60, BLD1.y + 600]], { color: 'rgba(20,40,110,0.6)' });
          // executioner (left, axe on the shoulder) and a spearman (right): cropped flanking figures
          const ex = { ...guard(1), hat: { type: 'cone', color: '#1d1a26', h: 1.3 }, body: { build: 'broad', robe: [P.maroon, '#4a2020'] } };
          c.save(); c.translate(BLD1.x - 290, BLD1.y + 20); c.rotate(-0.32); axe(c, 980, 41); c.restore();
          drawPerson(c, ex, { x: BLD1.x - 290, y: BLD1.y + 20, s: 1.74, turn: 0.5, head: { expr: 'stern', look: [0.7, 0.1], lid: blinkLid(t2, [1.1]) ?? null }, armR: { hand: [40, -40], grip: 'fist' }, armL: { hand: [60, 220] } }, 42);
          c.save(); c.translate(BLD1.x + 330, BLD1.y + 30); spear(c, 1500, 43); c.restore();
          drawPerson(c, guard(2), { x: BLD1.x + 300, y: BLD1.y + 30, s: 1.76, turn: -0.5, head: { expr: 'sceptic', look: [-0.6, 0] }, armL: { hand: [-10, 150], grip: 'fist' } }, 44);
          drawPerson(c, builder, { ...BLD1, head: { expr: o.expr || 'weary', lid: blinkLid(t2, [0.42]) ?? (o.lid ?? 0.55), look: [0, 0.15] },
            armL: { hand: [102, 250], grip: 'relaxed' }, armR: { hand: [-102, 250], grip: 'relaxed' } }, 9);
          c.save(); c.translate(BLD1.x, BLD1.y); c.scale(BLD1.s, BLD1.s); ropeBind(c, 0, -112, 84, 45); c.restore();
        } },
      { depth: 0.75, fn: (c) => { c.save(); c.translate(BLD1.x + 250, BLD1.y + 460); chopBlock(c, 380, 230, 46); c.restore(); } },
    ],
  };
}

// multiply colour blended toward white by k (night stays deep blue but keeps line contrast)
const softMul = (rgb, k) => 'rgb(' + rgb.slice(4, -1).split(',').map((v) => Math.round(+v + (255 - v) * k)).join(',') + ')';

export function beat(words, { at, cut, q }) {
  const c1 = q(at('bridge') - 4 / FPS), c2 = cut('For'), c3 = q(at('every') - 6 / FPS), c4 = cut('But');
  const set = executionBank(), H1 = set.H1;

  // the soldier's shoulder that carries the first cut (screen space, blurred): helmet dome + mail shoulder + spear
  const soldierWipe = (c, x) => { c.fillStyle = '#3c4058'; c.beginPath(); c.moveTo(x + 40, H); c.bezierCurveTo(x - 60, H * 0.6, x + 120, H * 0.18, x + 420, H * 0.12); c.lineTo(W * 3, H * 0.1); c.lineTo(W * 3, H); c.closePath(); c.fill();
    c.fillStyle = '#5f6073'; c.beginPath(); c.ellipse(x + 520, H * 0.1, 360, 300, 0, 0, 6.28); c.fill(); c.fillStyle = '#1d1a26'; c.fillRect(x + 140, 0, 26, H); };

  // ---------- S01 — MCU flanked; on "executed" the camera pulls back to reveal the bank, the axe and the bridge ----------
  const s01 = multiKey(0, c1, [...set.layers(), fgWipeLayer({ side: 'out', frames: 4, draw: soldierWipe })],
    [{ t: 0, f: frame(H1.x, H1.y + 20, 2.5), drift: DRIFT.med }, { t: 0.5, f: frame(H1.x, H1.y + 90, 3.3), e: 'land', frames: 12, drift: DRIFT.fast },
     { t: at('executed') + 0.3, f: frame(BLD1.x - 40, H1.y + 190, 0.86), e: 'move', frames: 17, drift: -DRIFT.med }], { bg: P.sky, out: { type: 'fg_wipe' } });

  // ---------- S02 — the old bridge from the bank; tilt down the central pier to the water, landing on "down" ----------
  const s02 = multiKey(c1, c2, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 7000] }); moon(c, 300, 420, 92, { seed: 5 }); } },
    { depth: 2.4, fn: (c) => { skyline(c, -1500, 760, 4200, 300, { seed: 21, towers: 5, color: P.wallShade }); houses(c, -1500, 900, 4200, { h: 120, seed: 25 }); } },
    { depth: 1.25, fn: (c, lt) => { water(c, [-2200, 1250, 5600, 2400], { t: lt, seed: 22, color: '#0a3f8c', rows: 46, lines: 1.7, light: { x: 300, w: 220 } });
        const b = bridge(c, { x: -1700, y: 760, w: 4400, h: 560, arches: 5, seed: 23, torches: 9, t: lt, detail: 1.6 });
        for (let k = 0; k < 46; k++) { const r = mulberry32(hash(28, k)), x0 = -1700 + r() * 4400, L = 60 + r() * 220; // ivy hanging from the parapet
          if (b.holes.some((hh) => Math.abs(x0 - hh.cx) < hh.R * 0.8)) continue;
          for (let q = 0; q < L / 14; q++) { const yy = 760 + q * 14, xx = x0 + Math.sin(q * 0.7 + k) * 6; shape(c, ellipsePts(xx + (q % 2 ? 6 : -6), yy, 7, 4.5, 8, q % 2 ? 0.5 : -0.5), q % 3 ? P.tealDark : P.teal, { w: 1.2, seed: hash(29, k, q) }); } }
        for (let k = 0; k < 120; k++) { const r = mulberry32(hash(30, k)), x0 = -1700 + r() * 4400; line(c, [[x0, 1318], [x0 + 3, 1290 - r() * 24]], { w: 1.6, seed: 31 + k, color: '#1d4a3a', taper: 0.6 }); } // moss at the waterline
        // arch reflections: dark broken bands under each opening
        c.save(); c.globalAlpha = 0.45; c.fillStyle = '#061a40'; for (const hh of b.holes) for (let k = 0; k < 8; k++) c.fillRect(hh.cx - hh.R * (0.8 - k * 0.07), 1340 + k * 34, hh.R * 2 * (0.8 - k * 0.07), 12); c.restore();
      } },
    { depth: 0.85, fn: (c, lt) => { // near bank: reeds swaying on 2s, a moored boat with its rope
        bank(c, [[-900, 1700], [200, 1640], [900, 1720], [1800, 1680], [1800, 2900], [-900, 2900]], { color: '#5a2e3c', seed: 24, tufts: 160 });
        const t2 = on2(lt);
        shape(c, [[60, 1610], [520, 1610], [470, 1680], [120, 1680]], '#7a4a30', { w: 3, seed: 26 }); for (let k = 0; k < 5; k++) line(c, [[110 + k * 80, 1615], [130 + k * 75, 1675]], { w: 1.6, seed: 27 + k, color: '#4a2a1c' });
        line(c, [[480, 1620], [620, 1690], [700, 1700]], { w: 2.2, seed: 33, color: '#c9a46a' });
        for (let k = 0; k < 40; k++) { const r = mulberry32(hash(34, k)), x = -800 + r() * 2500, sway = Math.sin(t2 * 2 + k) * 8; line(c, [[x, 1760 + r() * 60], [x + sway + 8, 1560 + r() * 80]], { w: 1.8, seed: 35 + k, color: '#2a1a24', taper: 0.6 }); } } },
    fgWipeLayer({ side: 'in', frames: 2, draw: soldierWipe }),
  ], [{ t: 0, f: frame(420, 760, 1.2), drift: -DRIFT.med },
      { t: at('down') - c1 + 0.06, f: frame(560, 1380, 1.4), e: 'move', frames: 30, drift: DRIFT.med }], { bg: P.sky, out: { type: 'whip_h', dir: 1 } });

  // ---------- S03 — LIGHT_CYCLE: the builder at a half-built arch, mallet strikes on 2s; the years pass (hair greys at night) ----------
  const B3 = { x: 430, y: 1900, s: 1.25 };
  const s03 = multiKey(c2, c3, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 7000], color: '#3b6fc2' }); } },
    { depth: 2, fn: (c) => { skyline(c, -1200, 1180, 3600, 260, { seed: 31, towers: 3, color: P.wallShade }); houses(c, -1200, 1180, 3600, { h: 70, seed: 32, colors: [P.wall, P.wallShade, '#4a6fb8'], roof: P.slateDark }); } },
    { depth: 1.3, fn: (c) => { // the arch under construction: timber centering + laid voussoirs on one side
        const cx = 760, cy = 1500, R = 520;
        for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI; line(c, [[cx, cy + 300], [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.9]], { w: 3, seed: 300 + k, color: '#7a4a30' }); }
        line(c, Array.from({ length: 25 }, (_, k) => { const a = Math.PI + k / 24 * Math.PI; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.9]; }), { w: 9, seed: 310, color: '#9a6a44', taper: 0.02 });
        for (let k = 0; k < 7; k++) { const a0 = Math.PI + k * 0.2, a1 = a0 + 0.19; shape(c, [[cx + Math.cos(a0) * R, cy + Math.sin(a0) * R * 0.9, 'c'], [cx + Math.cos(a0) * (R + 110), cy + Math.sin(a0) * (R + 110) * 0.9, 'c'], [cx + Math.cos(a1) * (R + 110), cy + Math.sin(a1) * (R + 110) * 0.9, 'c'], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R * 0.9, 'c']], k % 2 ? P.coral : P.coralLit, { w: 2.4, seed: 320 + k }); }
        for (const px of [cx - R - 60, cx + R - 60]) { shape(c, [[px, cy, 'c'], [px + 120, cy, 'c'], [px + 120, cy + 600, 'c'], [px, cy + 600, 'c']], px < cx ? P.coral : '#c8606e', { w: 2.6, seed: 330 + px }); }
        floor(c, [-1500, 1880, 4200, 1400], { color: '#b8625e', pebbles: 420, cracks: 24, seed: 34 });
        line(c, [[1300, 700], [1320, 600], [1100, 560]], { w: 7, seed: 341, color: '#6a3e28' }); shape(c, ellipsePts(1100, 580, 34, 34, 14), '#7a4a30', { w: 2.4, seed: 342 }); // pulley
        line(c, [[1100, 612], [1080, 1300]], { w: 2.4, seed: 343, color: '#c9a46a' }); c.save(); c.translate(1080, 1400); stoneBlock(c, 110, 90, { seed: 344, color: '#e9a08e', cut: 0.5 }); c.restore();
        for (let k = 0; k < 60; k++) { const r = mulberry32(hash(345, k)); shape(c, ellipsePts(-300 + r() * 1700, 1900 + r() * 140, 8 + r() * 14, 5 + r() * 8, 8), r() < 0.5 ? '#d88a80' : '#c87266', { w: 1.4, seed: 346 + k }); } // rubble and chips
        for (const px of [-120, 220, 1180, 1460]) { line(c, [[px, 1900], [px + 10, 700]], { w: 6, seed: 340 + px, color: '#6a3e28', taper: 0.02 }); }
        for (const py of [1000, 1350]) line(c, [[-160, py], [1500, py + 20]], { w: 5, seed: 350 + py, color: '#6a3e28', taper: 0.02 });
        for (let k = 0; k < 7; k++) { c.save(); c.translate(-60 + (k % 4) * 110 + Math.floor(k / 4) * 50, 1900 - Math.floor(k / 4) * 90); stoneBlock(c, 120, 80, { seed: 360 + k, color: k % 2 ? '#e9a08e' : '#d88a80', cut: 0.4 }); c.restore(); }
      } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), old = lt >= 0.66;                                  // the night of the cycle: forty years pass
        const spec = old ? builder : builderYoung;
        c.save(); c.translate(B3.x + 330, B3.y); stoneBlock(c, 380, 250, { seed: 35 }); c.restore();
        const ph = (t2 % 0.5) / 0.5, raise = ph < 0.7 ? ease.lift(ph / 0.7) : 1 - ease.whipOut((ph - 0.7) / 0.3); // slow raise, fast strike
        const hand = [120 + raise * 10, 30 - raise * 150]; // elbow stays bent: the strike comes from the forearm
        drawPerson(c, spec, { ...B3, turn: 0.55, head: { expr: 'stern', look: [0.8, 0.5], lid: 0.5 }, armR: { hand, grip: 'fist' }, armL: { hand: [190, 130], grip: 'fist' } }, 36);
        const hx = B3.x + B3.s * (104 + 0.55 * 30 + hand[0]), hy = B3.y + B3.s * (-379 + hand[1]);
        c.save(); c.translate(hx, hy); c.rotate(-1.2 + raise * 0.9); c.translate(0, -150); mallet(c, 200, 37); c.restore();
        c.save(); c.translate(B3.x + B3.s * 330, B3.y - 250 + 6); c.rotate(-0.3); chisel(c, 150, 38); c.restore();
        if (ph > 0.95 || ph < 0.12) for (let k = 0; k < 6; k++) { const a = -2.6 + k * 0.4; line(c, [[B3.x + B3.s * 330 + Math.cos(a) * 30, B3.y - 254 + Math.sin(a) * 30], [B3.x + B3.s * 330 + Math.cos(a) * 70, B3.y - 254 + Math.sin(a) * 70]], { w: 2, seed: 390 + k, color: P.bone }); }
      } },
  ], [{ t: 0, f: frame(600, 1380, 1.3), drift: DRIFT.med }, { t: at('years') - c2 + 0.1, f: frame(560, 1260, 1.75), e: 'move', frames: 12, drift: DRIFT.med }],
  { bg: '#3b6fc2', overlay: (ctx, lt) => applyMultiply(ctx, softMul(dayLight(0.05 + lt / 1.5).mul, 0.25)), out: { type: 'whip_v', dir: -1 } });

  // ---------- S04 — PULL_REVEAL: a river valley with bridge after bridge into the distance, the city on its hill ----------
  const rv = [[560, 1060], [880, 1200], [260, 1400], [960, 1680], [160, 2050], [1080, 2560], [380, 3300]]; // river centreline, far → near
  const rvAt = (i) => { const k = Math.min(rv.length - 2, Math.floor(i)), u = i - k; return [lerp(rv[k][0], rv[k + 1][0], u), lerp(rv[k][1], rv[k + 1][1], u)]; };
  const s04 = multiKey(c3, c4, [
    { depth: 5, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 9000] }); moon(c, 840, 330, 70, { seed: 7 }); } },
    { depth: 3.2, fn: (c) => { // far hills (hazed toward the sky), the city on its hill
        for (let k = 0; k < 3; k++) shape(c, [[-2400, 1110 - k * 70], [-1300, 980 - k * 90], [-200, 1060 - k * 60], [600, 940 - k * 100], [1500, 1030 - k * 50], [2400, 960 - k * 70], [3300, 1020], [3300, 2400], [-2400, 2400]], mixHex('#2e5aa8', '#7f9cd8', 0.55 - k * 0.2), { w: 2, seed: 50 + k });
        houses(c, 380, 900, 560, { h: 46, seed: 54 }); houses(c, 420, 950, 520, { h: 40, seed: 55 }); skyline(c, 470, 690, 360, 150, { seed: 53, towers: 3, color: P.coral });
        for (let k = 0; k < 30; k++) { const r = mulberry32(hash(56, k)); treeClump(c, -1500 + r() * 4200, 1000 + r() * 160, 14 + r() * 10, { seed: 57 + k, color: '#2c4f8a', lit: '#3f6bb0' }); } } },
    { depth: 1.8, fn: (c, lt) => {
        shape(c, [[-3000, 1050], [3600, 1050], [3600, 4200], [-3000, 4200]], '#2a5596', { w: 2, seed: 60 });
        // fields in perspective, both banks
        for (let k = 0; k < 14; k++) { const r = mulberry32(hash(61, k)); const y0 = 1100 + k * k * 14, h = 40 + k * 22, side = k % 2 ? 1 : -1, x0 = side > 0 ? 900 + r() * 300 + k * 40 : -900 + r() * 200 - k * 60, w = 500 + k * 90;
          fieldStrip(c, [[x0, y0 + h], [x0 + w, y0 + h], [x0 + w * 0.92, y0], [x0 + w * 0.08, y0]], { color: [P.wall, '#3e6fb8', P.wallShade, '#5a7fc4'][k % 4], seed: 62 + k, rows: 6 + (k % 4) }); }
        // the river
        const L = rv.map(([x, y], i) => [x - 30 - i * 80, y]), R = rv.map(([x, y], i) => [x + 30 + i * 80, y]);
        shape(c, [...L, ...R.reverse()], '#0a3f8c', { w: 2.6, seed: 63 });
        for (let i = 0; i < 70; i++) { const r = mulberry32(hash(64, i)); const u = r() * 5.6, [x, y] = rvAt(u), ww = 14 + u * 18; line(c, [[x - ww + (r() - 0.5) * ww * 2, y], [x + ww + (r() - 0.5) * ww * 2, y + 2]], { w: 1.4 + u * 0.3, seed: 65 + i, color: r() < 0.6 ? '#5f8fd8' : '#06265e' }); }
        // trees along the banks, bigger toward us
        for (let k = 0; k < 160; k++) { const r = mulberry32(hash(66, k)); const u = r() * 5.6, [x, y] = rvAt(u), side = r() < 0.5 ? -1 : 1, off = (60 + u * 110) * (1 + r() * 1.6);
          treeClump(c, x + side * off, y + (r() - 0.5) * 40, 10 + u * 9 + r() * 8, { seed: 67 + k }); }
        // roads to each bridge, villages, then the bridges themselves (far → near)
        for (const [u, sc, sd] of [[1.0, 0.14, 2], [2.0, 0.22, 3], [3.0, 0.34, 4], [4.0, 0.5, 5], [5.0, 0.72, 6]]) { const [x, y] = rvAt(u);
          line(c, [[x - 1200 * sc, y - 150 * sc], [x - 2400 * sc, y + 200 * sc]], { w: 3, seed: 70 + sd, color: P.ochre }); houses(c, x + 600 * sc, y - 80 * sc, 520 * sc, { h: 120 * sc, seed: 71 + sd });
          bridge(c, { x: x - 750 * sc, y: y - 200 * sc, w: 1500 * sc, h: 220 * sc, arches: 3 + (sd % 3), seed: 72 + sd * 10, detail: 0.4 + sc * 0.6, torches: sd > 3 ? 3 : 0, t: lt }); }
      } },
  ], [{ t: 0, f: frame(560, 1950, 1.9), drift: DRIFT.med }, { t: at('kingdom') - c3 + 0.12, f: frame(560, 1480, 0.9), e: 'move', frames: 26, drift: -DRIFT.slow }],
  { bg: P.sky, out: { type: 'whip_h', dir: -1 } });

  return [s01, s02, s03, s04];
}
