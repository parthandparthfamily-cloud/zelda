// b04 — MORNING (30.71–40.66): S16 bookend: the opening MCU, night → dawn, big pull reveal of the crowded riverbanks ·
// S17 track-walk: the builder wades into the freezing water · S18 low angle under the huge central arch ·
// S19 gallery truck along the smiling rivals.
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, clamp01, P, drawPerson, headAt, blinkLid, sky, moon, flame, castShadow,
  crowd, water, ripples, houses, skyline, treeClump, line, shape, ellipsePts, shade, mixHex, crack, dayLight, applyMultiply, fgWipeLayer,
  mulberry32, hash, pathFrom, W, H } from '../kit.js';
import { builder, rivalA, rivalB, rivalC } from '../cast.js';
import { bridge, stoneBlock } from '../props.js';
import { executionBank, BLD1 } from './b01.js';

// multiply colour blended toward white by k (same helper as b01: keeps line contrast at night)
const softMul = (rgb, k) => 'rgb(' + rgb.slice(4, -1).split(',').map((v) => Math.round(+v + (255 - v) * k)).join(',') + ')';
const DAWN_SKY = '#2f62b8';

// ---- dawn sky: long flat cloud streaks (pale rose / coral) low over the horizon; u = 0..1 how far dawn has come ----
function dawnStreaks(c, u, { x0 = -2000, w = 5200, y0 = 700, seed = 400, n = 7, scale = 1 } = {}) {
  if (u <= 0) return;
  const r = mulberry32(hash('streak', seed)); c.save(); c.globalAlpha = u;
  c.fillStyle = mixHex(DAWN_SKY, '#8fa9de', 0.6); c.fillRect(x0, y0 + 120 * scale, w, 900 * scale); // paler band at the horizon
  for (let k = 0; k < n; k++) {
    const y = y0 + (k * 46 + r() * 20) * scale, x = x0 + r() * w * 0.7, L = (500 + r() * 900) * scale, h = (10 + r() * 14) * scale;
    const col = [P.paleRose, P.coralLit, '#f4c0a8', P.paleRose][k % 4];
    shape(c, [[x, y], [x + L * 0.2, y - h], [x + L * 0.75, y - h * 0.8], [x + L, y], [x + L * 0.7, y + h * 0.6], [x + L * 0.15, y + h * 0.5]], col, { w: 1.4, seed: hash(seed, k), gaps: 0.5 });
  }
  c.restore();
}

// ---- city on two hills behind the wall: stacked house rows, towers (wide-only: kept outside the MCU's view) ----
function cityHills(c, seed = 420) {
  const r = mulberry32(hash('hills', seed));
  for (const side of [-1, 1]) {
    const xs = side < 0 ? [-1500, 200] : [880, 2600], top = 330, mid = (xs[0] + xs[1]) / 2 + side * -250;
    const pts = side < 0 ? [[xs[0], 1300], [xs[0], top + 60], [mid, top], [xs[1], 760], [xs[1] + 120, 1300]] : [[xs[0] - 120, 1300], [xs[0], 760], [mid, top], [xs[1], top + 60], [xs[1], 1300]];
    shape(c, pts, mixHex(P.wallShade, '#6f8fd0', 0.25), { w: 2.2, seed: hash(seed, side) });
    for (let k = 0; k < 9; k++) { // rows of houses climbing the slope
      const y = 860 - k * 58, span = (xs[1] - xs[0]) * (1 - k * 0.09), cx = mid + side * 40 * k;
      houses(c, cx - span / 2, y, span, { h: 54 - k * 2, seed: hash(seed, side, k) });
    }
    for (let t = 0; t < 2; t++) { const tx = mid - 160 + t * 260 + r() * 60, th = 260 + r() * 120, tw = 70;
      shape(c, [[tx, 900, 'c'], [tx, 900 - th, 'c'], [tx + tw / 2, 900 - th - 80, 'c'], [tx + tw, 900 - th, 'c'], [tx + tw, 900, 'c']], P.coral, { w: 2, seed: hash(seed, 'tw', side, t) });
      shape(c, [[tx + 26, 900 - th + 40, 'c'], [tx + 44, 900 - th + 40, 'c'], [tx + 44, 900 - th + 80, 'c'], [tx + 26, 900 - th + 80, 'c']], '#0a1420', { w: 1.2, seed: hash(seed, 'tww', side, t) }); }
  }
}

// ---- riverbanks in front of the bridge (depth-2.6 world): a river widening toward us, both banks packed with rows
// of tiny townsfolk, each row throwing a long flat blue shadow to the right (dawn light from the left) ----
const RIV = { y0: 1262, y1: 2000, hw0: 330, hw1: 800, cx: 540 };
const rivHW = (y) => lerp(RIV.hw0, RIV.hw1, (y - RIV.y0) / (RIV.y1 - RIV.y0));
function riverBanks(c, lt, seed = 440) {
  const g = '#e0857a';
  for (const sd of [-1, 1]) {
    const poly = [[RIV.cx + sd * RIV.hw0, RIV.y0, 'c'], [RIV.cx + sd * 3200, RIV.y0, 'c'], [RIV.cx + sd * 3200, RIV.y1 + 400, 'c'], [RIV.cx + sd * RIV.hw1, RIV.y1, 'c'], [RIV.cx + sd * RIV.hw1, RIV.y1 + 400, 'c']];
    shape(c, [[RIV.cx + sd * RIV.hw0, RIV.y0, 'c'], [RIV.cx + sd * 3200, RIV.y0, 'c'], [RIV.cx + sd * 3200, RIV.y1 + 400, 'c'], [RIV.cx + sd * (RIV.hw1 + 140), RIV.y1 + 400, 'c']], g, { w: 2.4, seed: hash(seed, 'bank', sd) });
    // embankment stone lip along the water
    line(c, [[RIV.cx + sd * (RIV.hw0 + 6), RIV.y0 + 4], [RIV.cx + sd * (RIV.hw1 + 140 + 6), RIV.y1 + 400]], { w: 4, seed: hash(seed, 'lip', sd), heavy: 1.2 });
    void poly;
  }
  // rows of townsfolk, far (small) → near (bigger); shadows first, then figures, row by row (back to front)
  let y = RIV.y0 + 14, k = 0;
  while (y < RIV.y1 + 300) {
    const u = (y - RIV.y0) / (RIV.y1 - RIV.y0), size = 22 + u * 52, hw = rivHW(y) + 40 + u * 60;
    for (const sd of [-1, 1]) {
      const xIn = RIV.cx + sd * hw, xOut = RIV.cx + sd * 3100, x0 = Math.min(xIn, xOut), w = Math.abs(xOut - xIn);
      castShadow(c, [[x0, y + size * 0.12], [x0 + w, y + size * 0.12], [x0 + w + size * 2.6, y + size * 0.5], [x0 + size * 2.6, y + size * 0.5]], { color: 'rgba(40,70,160,0.55)' });
      crowd(c, x0, y, w, { rows: 2, size, seed: hash(seed, 'row', k, sd), density: 1.05, haze: '#7f9cd8' });
    }
    y += size * 0.95; k++;
  }
}

// near bank (depth 1.5): coral ground, a stony shoreline, reeds, pebbles, the two torches burnt low, long shadows
function nearGround(c, lt, { shore = 1745, seed = 460 } = {}) {
  const g = '#e48a7c';
  shape(c, [[-3200, shore + 30, 'c'], [-1200, shore - 10], [200, shore + 20], [1400, shore - 6], [3200, shore + 24, 'c'], [3200, 4200, 'c'], [-3200, 4200, 'c']], g, { w: 3, seed });
  const r = mulberry32(hash('ng', seed));
  c.save(); c.fillStyle = shade(g, 0.78); for (let i = 0; i < 900; i++) { c.beginPath(); c.ellipse(-3000 + r() * 6200, shore + 40 + r() * 2400, 4 + r() * 10, 2 + r() * 5, 0, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < 700; i++) { const x = -3000 + r() * 6200, y = shore + 40 + r() * 2400, L = 14 + r() * 34; line(c, [[x, y], [x + L, y + (r() - 0.5) * 6]], { w: 1.4, color: shade(g, 0.55), seed: hash(seed, 'sc', i), taper: 0.5 }); }
  for (let i = 0; i < 14; i++) crack(c, -2600 + r() * 5600, shore + 200 + r() * 2000, 120 + r() * 160, { seed: hash(seed, 'ck', i), width: 1.8, angle: r() * 0.6 - 0.3, color: shade(g, 0.4) });
  for (let i = 0; i < 70; i++) { const x = -3000 + r() * 6200, y = shore + 10 + r() * 50; shape(c, ellipsePts(x, y, 14 + r() * 22, 8 + r() * 10, 9), r() < 0.5 ? '#c86f6a' : '#a85a62', { w: 1.6, seed: hash(seed, 'st', i) }); } // shoreline stones
  for (let i = 0; i < 90; i++) { const x = -3000 + r() * 6200, y = shore + 20 + r() * 40, h = 40 + r() * 90; line(c, [[x, y], [x + (r() - 0.5) * 20, y - h]], { w: 1.8, color: '#5a3a40', seed: hash(seed, 'rd', i), taper: 0.6 }); }
  { // a moored boat at the shore (left): dark hull interior = the wide's solid ink mass, rope to a post
    const bx = -560, by = shore + 120; castShadow(c, [[bx - 260, by + 10], [bx + 260, by + 10], [bx + 900, by + 230], [bx + 380, by + 230]], { color: 'rgba(40,70,160,0.55)' });
    shape(c, [[bx - 300, by - 70], [bx + 300, by - 70], [bx + 230, by + 20], [bx - 230, by + 20]], '#7a4a30', { w: 3, seed: hash(seed, 'boat') });
    shape(c, [[bx - 270, by - 70], [bx + 270, by - 70], [bx + 240, by - 40], [bx - 240, by - 40]], '#0b1a33', { w: 2, seed: hash(seed, 'hull') });
    for (let k = 0; k < 5; k++) line(c, [[bx - 220 + k * 110, by - 36], [bx - 200 + k * 100, by + 14]], { w: 1.6, seed: hash(seed, 'pl', k), color: '#4a2a1c' });
    line(c, [[bx + 290, by - 60], [bx + 430, by - 10], [bx + 520, by + 10]], { w: 2.4, seed: hash(seed, 'rope'), color: '#c9a46a' }); line(c, [[bx + 520, by + 30], [bx + 520, by - 60]], { w: 6, seed: hash(seed, 'post'), color: '#3a2416' }); }
  { // the builder's cut stones stacked on the right
    const sx = 1540, sy = shore + 330; castShadow(c, [[sx - 300, sy], [sx + 300, sy], [sx + 1100, sy + 260], [sx + 500, sy + 260]], { color: 'rgba(40,70,160,0.55)' });
    for (let k = 0; k < 6; k++) { c.save(); c.translate(sx - 220 + (k % 3) * 200 + Math.floor(k / 3) * 90, sy - Math.floor(k / 3) * 150); stoneBlock(c, 190, 150, { seed: hash(seed, 'sb', k), color: k % 2 ? '#e9a08e' : '#d88a80', cut: 0.6 }); c.restore(); } }
  { // a rope cordon on short posts keeps the crowd back: posts + sagging rope + long post shadows
    const cy = shore + 520; for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const px = 540 + sd * (420 + k * 300), py = cy + k * 40;
      castShadow(c, [[px - 7, py], [px + 7, py], [px + 420, py + 150], [px + 404, py + 158]], { color: 'rgba(40,70,160,0.55)' });
      line(c, [[px, py], [px, py - 150]], { w: 5, color: '#3a2416', seed: hash(seed, 'cp', sd, k) });
      if (k < 6) { const qx = 540 + sd * (420 + (k + 1) * 300), qy = cy + (k + 1) * 40; line(c, [[px, py - 140], [(px + qx) / 2, (py + qy) / 2 - 100], [qx, qy - 140]], { w: 2.2, color: '#c9a46a', seed: hash(seed, 'cr', sd, k) }); } } }
  for (let i = 0; i < 26; i++) { const x = -2600 + r() * 5600, y = shore + 300 + r() * 1800; // straw wisps + footprints in the dust
    for (let k = 0; k < 5; k++) line(c, [[x + k * 9, y], [x + k * 9 + 30 + r() * 20, y - 6 + r() * 12]], { w: 1.3, color: '#c8742c', seed: hash(seed, 'sw', i, k), taper: 0.5 }); }
  for (const [tx, sd] of [[-380, 1], [1460, 2]]) { // torch posts: long shadows to the lower right, flames burnt low at dawn
    castShadow(c, [[tx - 8, 1820], [tx + 8, 1820], [tx + 760, 2250], [tx + 730, 2262]], { color: 'rgba(40,70,160,0.6)' });
    line(c, [[tx, 1820], [tx, 1520]], { w: 4, seed: 30 + sd, color: '#3a2416' }); flame(c, tx, 1510, 24, lt, { seed: sd });
  }
}

// a bridge pier stone, out of focus, carried across the lens (fg_wipe S17 → S18), drawn in screen space
const pierWipe = (c, x) => {
  c.fillStyle = '#d4706f'; c.fillRect(x, -40, W * 3, H + 80);
  c.fillStyle = '#b25a66'; c.fillRect(x, -40, 90, H + 80);
  c.strokeStyle = '#7a3348'; c.lineWidth = 10; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x, k * 300 + 120); c.lineTo(x + W * 3, k * 300 + 140); c.stroke(); }
  for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x + 260 + (k % 2) * 220, k * 300 + 120); c.lineTo(x + 262 + (k % 2) * 220, k * 300 + 420); c.stroke(); }
  c.fillStyle = '#05180d'; c.fillRect(x - 10, -40, 18, H + 80);
};

// reeds sticking out of the water (foreground, S17)
function reeds(c, x, y, h, seed, t2) {
  const r = mulberry32(hash('reed', seed));
  for (let k = 0; k < 11; k++) { const dx = (r() - 0.5) * 160, hh = h * (0.6 + r() * 0.5), sway = Math.sin(t2 * 2.2 + k + seed) * 12, bw = 9 + r() * 6; // flat blades: filled, ink-edged
    shape(c, [[x + dx - bw, y], [x + dx + sway * 0.4 - bw * 0.4, y - hh * 0.55], [x + dx + sway, y - hh], [x + dx + sway * 0.4 + bw * 0.5, y - hh * 0.5], [x + dx + bw, y]], k % 3 ? '#1d4a3a' : '#2c6a50', { w: 1.8, seed: hash(seed, 'r', k) });
    if (k % 4 === 0) shape(c, ellipsePts(x + dx + sway, y - hh - 26, 12, 34, 10), '#6f4a30', { w: 1.8, seed: hash(seed, 'cat', k) }); }
}
// breath puff (pale cloud of 3 blobs), u = age 0..1
function puff(c, x, y, u, seed) {
  if (u < 0 || u > 1) return; const s = 14 + u * 34, a = 0.9 * (1 - u * 0.7);
  c.save(); c.globalAlpha = a;
  for (let k = 0; k < 3; k++) shape(c, ellipsePts(x + u * 70 + k * s * 0.7, y - u * 26 - (k % 2) * s * 0.4, s * (0.7 + k * 0.12), s * 0.55, 10), '#e8eef8', { w: 1.2, seed: hash(seed, k), gaps: 0.5 });
  c.restore();
}

export function beat(words, { at, cut, q }) {
  const c16 = cut('Morning'), c17 = cut('The', 34.2), c18 = cut('and', 36.6, 2), c19 = cut('His', 38.9);

  // ---------- S16 — BOOKEND: the opening MCU again, night turns to dawn, then a big pull reveal of the crowded banks ----------
  const set = executionBank({ expr: 'neutral', lid: 0.5 }), H1 = set.H1, L = set.layers();
  const dawnU = (lt) => ease.move(clamp01(lt / 1.0));
  const s16 = multiKey(c16, c17, [
    L[0],
    { depth: 4, fn: (c, lt) => dawnStreaks(c, dawnU(lt), { y0: 640, seed: 401 }) },
    { depth: 3.2, fn: (c) => cityHills(c) },
    L[1],
    { depth: 2.6, fn: (c, lt) => { crowd(c, -1300, 934, 3600, { rows: 3, size: 34, seed: 450, haze: '#7f9cd8' }); // townsfolk lining the bridge parapet
        crowd(c, -1400, 832, 3900, { rows: 2, size: 26, seed: 451, haze: '#7f9cd8', density: 0.8 }); // and the city wall walk
        riverBanks(c, lt); } },
    { depth: 1.5, fn: (c, lt) => nearGround(c, lt) },
    { depth: 1, fn: (c) => { // long flat dawn shadows of the builder, the executioner and the guard (light low from the left)
        for (const [x, w] of [[BLD1.x - 290, 140], [BLD1.x, 170], [BLD1.x + 300, 150]]) castShadow(c, [[x - w / 2, BLD1.y + 20], [x + w / 2, BLD1.y + 20], [x + w / 2 + 1500, BLD1.y + 360], [x - w / 2 + 1500, BLD1.y + 420]], { color: 'rgba(40,70,160,0.58)' }); } },
    L[3], L[4],
  ], [{ t: 0, f: frame(H1.x, H1.y + 90, 3.3), drift: DRIFT.med },
      { t: at('crowds') - c16, f: frame(540, 640, 0.28), e: 'move', frames: 30, drift: -DRIFT.slow }],
  { bg: P.sky, overlay: (ctx, lt) => applyMultiply(ctx, softMul(dayLight(0.5 + 0.3 * dawnU(lt)).mul, 0.35)), out: { type: 'whip_h', dir: 1 } });

  // ---------- S17 — TRACK_WALK: side view, the builder wades thigh-deep into the freezing river ----------
  const V17 = 80, X17 = 300, B17 = { y: 2000, s: 1.3 }, yW = B17.y - 262 * B17.s, tFr = at('freezing') - c17;
  const bx17 = (lt) => X17 + V17 * on2(lt);
  const s17 = multiKey(c17, c18, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 7000], color: DAWN_SKY }); moon(c, 820, 360, 64, { seed: 17 }); dawnStreaks(c, 1, { y0: 700, seed: 402 }); } },
    { depth: 2.6, fn: (c, lt) => { // the far bank: the city wall, houses, rows of townsfolk watching, tree clumps
        skyline(c, -1600, 980, 4200, 280, { seed: 171, towers: 4, color: P.wallShade });
        houses(c, -1600, 1200, 4200, { h: 90, seed: 172 });
        shape(c, [[-1600, 1200, 'c'], [2600, 1200, 'c'], [2600, 1420, 'c'], [-1600, 1420, 'c']], '#d87e78', { w: 2.2, seed: 173 });
        castShadow(c, [[-1600, 1318], [2600, 1318], [2600, 1392], [-1600, 1392]], { color: 'rgba(40,70,160,0.45)' });
        crowd(c, -1600, 1320, 4200, { rows: 5, size: 56, seed: 174, haze: '#7f9cd8' });
        for (let k = 0; k < 12; k++) { const r = mulberry32(hash(175, k)); treeClump(c, -1500 + k * 360 + r() * 100, 1190, 40 + r() * 20, { seed: 176 + k }); } } },
    { depth: 1.6, fn: (c, lt) => water(c, [-3000, 1380, 7000, 1400], { t: lt, seed: 177, color: '#0a3f8c', rows: 26, lines: 1.4, light: { x: 900, w: 140 } }) },
    { depth: 1, fn: (c, lt) => { // water surface right behind him + the back halves of his ripple rings
        water(c, [-1000, yW - 120, 4000, 140], { t: lt, seed: 178, color: '#0d4796', rows: 4, lines: 1.6 });
        const x = bx17(lt); c.save(); c.beginPath(); c.rect(-2000, 0, 6000, yW); c.clip(); ripples(c, x, yW, 120, { t: lt, n: 3, seed: 179, squash: 0.22 }); c.restore(); } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), x = bx17(lt), shiver = (Math.floor(t2 * FPS / 2) % 2 ? 1 : -1) * 2.2 / 1.4;
        const hug = clamp01((t2 - (tFr - 0.45)) / 0.34); // on "freezing" he pulls his fists in tight to his chest
        drawPerson(c, builder, { x: x + shiver, y: B17.y, s: B17.s, turn: 1, walk: t2 * 0.75, lean: 0.04,
          head: { expr: 'stern', look: [1, 0.1], lid: blinkLid(t2, [0.9]) ?? 0.42, tilt: 0.04 },
          armR: { hand: [lerp(40, 20, hug), lerp(150, 100, hug)], grip: 'fist', bend: -1 }, armL: { hand: [lerp(70, 50, hug), lerp(170, 120, hug)], grip: 'fist', bend: -1 } }, 170);
      } },
    { depth: 1, fn: (c, lt) => { const t2 = on2(lt), hd = headAt({ x: bx17(lt), y: B17.y, s: B17.s, turn: 1 }, builder); // breath puffs on 2s
        for (let k = 0; k < 3; k++) puff(c, hd.x + 64 * B17.s, hd.y + 34 * B17.s, (t2 - 0.15 - k * 0.85) / 0.7, hash(180, k)); } },
    { depth: 1, fn: (c, lt) => { // the water in FRONT of his legs: he stands thigh-deep; front halves of the rings; his broken reflection
        const x = bx17(lt);
        water(c, [-1000, yW, 4000, 1600], { t: lt, seed: 181, color: '#0d4796', rows: 22, lines: 1.5 });
        line(c, [[-1000, yW], [4000, yW]], { w: 2.4, seed: 182, color: '#06265e', taper: 0.01 });
        c.save(); c.globalAlpha = 0.4; for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#8a5a30' : P.ochre; const ww = 190 - k * 22; c.beginPath(); c.ellipse(x + Math.sin(on2(lt) * 3 + k) * 12, yW + 26 + k * 34, ww / 2, 7, 0, 0, 6.28); c.fill(); } c.restore();
        c.save(); c.beginPath(); c.rect(-2000, yW, 6000, 3000); c.clip(); ripples(c, x, yW, 120, { t: lt, n: 3, seed: 179, squash: 0.22 }); c.restore(); } },
    { depth: 0.6, blur: 3, fn: (c, lt) => { const t2 = on2(lt); for (let k = 0; k < 7; k++) reeds(c, -300 + k * 380 + (k % 2) * 90, 2600, 360 + (k % 3) * 110, 190 + k, t2); } },
    fgWipeLayer({ side: 'out', frames: 4, draw: pierWipe }),
  ], [{ t: 0, f: frame(X17 + 40, 1540, 1.35), drift: DRIFT.slow }], { bg: DAWN_SKY, out: { type: 'fg_wipe' } });
  { const cam = s17.camera; s17.camera = (lt, dur) => { // track: linear pan with the wader; small push on "freezing"
      const c = cam(lt, dur), u = ease.land(clamp01((lt - (tFr - 10 / FPS)) / (10 / FPS)));
      return { ...c, x: c.x + V17 * lt, y: c.y - 110 * u, zoom: c.zoom * (1 + 0.2 * u) }; }; }

  // ---------- S18 — low angle from the water: the huge central arch towering over the tiny builder ----------
  const tArch = at('arch', 38) - c18, A = { cx: 540, spring: 1286, R: 470, rise: 782, deck: 380, wl: 1440 }, F18 = { y: 1763, s: 0.42 };
  const s18 = multiKey(c18, c19, [
    { depth: 5, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: DAWN_SKY }); dawnStreaks(c, 1, { y0: 900, seed: 403 }); moon(c, 760, 760, 84, { seed: 18 }); } },
    { depth: 3, fn: (c, lt) => { // seen through the arch: the far bank and its crowd
        skyline(c, -1400, 950, 3800, 200, { seed: 181, towers: 3, color: P.wallShade }); houses(c, -1400, 1150, 3800, { h: 80, seed: 182 });
        shape(c, [[-1400, 1150, 'c'], [2400, 1150, 'c'], [2400, 1240, 'c'], [-1400, 1240, 'c']], '#d87e78', { w: 2, seed: 183 });
        crowd(c, -1400, 1225, 3800, { rows: 3, size: 38, seed: 184, haze: '#7f9cd8' });
        water(c, [-3000, 1236, 7000, 1400], { t: lt, seed: 185, color: '#0a3f8c', rows: 16, light: { x: 760, w: 160 } }); } },
    { depth: 1.5, fn: (c, lt) => drawArch(c, lt, A) },
    { depth: 1.15, fn: (c, lt) => water(c, [-3000, 1500, 7000, 2000], { t: lt, seed: 186, color: '#0d4796', rows: 20, lines: 1.5, light: { x: 540, w: 200 } }) },
    { depth: 1, rim: true, fn: (c, lt) => { const t2 = on2(lt), s = F18.s, fy = F18.y, wl = fy - 262 * s;
        c.save(); c.beginPath(); c.rect(-2000, 0, 5000, wl); c.clip(); ripples(c, 540, wl, 70, { t: lt, n: 3, seed: 187, squash: 0.2 }); c.restore();
        drawPerson(c, builder, { x: 540, y: fy, s, turn: 0.1, head: { expr: 'neutral', look: [0, -0.6], lid: blinkLid(t2, [1.2]) ?? 0.3 },
          armL: { hand: [-60, 230], grip: 'relaxed' }, armR: { hand: [60, 230], grip: 'relaxed' } }, 188); } },
    { depth: 1, fn: (c, lt) => { const wl = F18.y - 262 * F18.s;
        water(c, [-2000, wl, 5000, 1400], { t: lt, seed: 189, color: '#0d4796', rows: 16, lines: 1.6 });
        line(c, [[-2000, wl], [3000, wl]], { w: 2, seed: 190, color: '#06265e', taper: 0.01 });
        c.save(); c.beginPath(); c.rect(-2000, wl, 5000, 3000); c.clip(); ripples(c, 540, wl, 70, { t: lt, n: 3, seed: 187, squash: 0.2 }); c.restore(); } },
    fgWipeLayer({ side: 'in', frames: 2, draw: pierWipe }),
  ], [{ t: 0, f: frame(540, 1640, 1.6), drift: DRIFT.med },
      { t: tArch, f: frame(540, 1300, 0.95), e: 'move', frames: 22, drift: -DRIFT.slow }], { bg: DAWN_SKY, out: { type: 'whip_h', dir: 1 } });

  // ---------- S19 — GALLERY_TRUCK: the three rivals in a row on the bank at dawn, grinning; lands on Rival B on "smiling" ----------
  const tSm = at('smiling') - c19, ROW = { y: 2150, s: 1.15 };
  const RA = { ...ROW, x: 180 }, RB = { ...ROW, x: 660, s: 1.2 }, RC = { ...ROW, x: 430, y: 2060 }; // C stands a step back, between them
  const hA = headAt({ ...RA, turn: 0.3 }, rivalA), hB = headAt({ ...RB, turn: -0.15 }, rivalB);
  const s19 = multiKey(c19, at('The', 40.5) - 6 / FPS, [
    { depth: 3, fn: (c, lt) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: DAWN_SKY }); dawnStreaks(c, 1, { y0: 760, seed: 404 });
        bridge(c, { x: -1200, y: 940, w: 3400, h: 320, arches: 6, seed: 191, detail: 0.6, t: lt });
        water(c, [-3000, 1260, 7000, 1200], { t: lt, seed: 192, color: '#0a3f8c', rows: 14 }); } },
    { depth: 1.7, fn: (c) => { shape(c, [[-3000, 1380, 'c'], [4000, 1380, 'c'], [4000, 3200, 'c'], [-3000, 3200, 'c']], '#d87e78', { w: 2.4, seed: 193 });
        crowd(c, -2400, 1640, 5600, { rows: 6, size: 92, seed: 194, haze: '#7f9cd8' }); } },
    { depth: 1.3, rim: { strength: 0.6 }, fn: (c, lt) => drawPerson(c, rivalC, { ...RC, turn: 0.2, head: { expr: 'smug', look: [0.3, 0.1], lid: blinkLid(on2(lt), [1.0]) ?? 0.7 }, armL: { hand: [70, 215] }, armR: { hand: [-70, 215], ring: true } }, 196) },
    { depth: 1, rim: { strength: 0.8 }, fn: (c, lt) => { const t2 = on2(lt);
        const lidB = lerp(0.55, 0.78, clamp01((t2 - tSm) / 0.5)); // smug lids lower after the landing (on 2s)
        drawPerson(c, rivalA, { ...RA, turn: 0.3, head: { expr: 'grin', look: [0.6, 0.2], lid: blinkLid(t2, [0.3]) ?? 0.6 }, armL: { hand: [60, 215], ring: true }, armR: { hand: [-70, 215] } }, 195);
        drawPerson(c, rivalB, { ...RB, turn: -0.15, head: { expr: 'grin', mouth: 'laugh', look: [-0.2, 0.2], lid: blinkLid(t2, [tSm - 0.35]) ?? lidB }, armL: { hand: [60, 200], ring: true }, armR: { hand: [-60, 200], ring: true } }, 197);
      } },
  ], [{ t: 0, f: frame(hA.x + 60, hA.y + 72, 2.9), drift: DRIFT.slow },
      { t: tSm, f: frame(hB.x - 20, hB.y + 60, 3.4), e: 'move', frames: 7, drift: DRIFT.med }], { bg: DAWN_SKY, out: { type: 'whip_h', dir: 1 } });
  { const cam = s19.camera; s19.camera = (lt, dur) => ({ ...cam(lt, dur), aperture: 12, focus: 1, blur: true }); }

  return [s16, s17, s18, s19];
}

// ---- the central arch from below (S18): voussoir ring, the vault's coral-lit underside, blocky piers, spandrels,
// parapet with townsfolk looking down; dark interior shade only along the soffit edge ----
function drawArch(c, lt, { cx, spring, R, rise, deck, wl }) {
  const top = spring - rise, stone = P.coral, shadeS = '#c8606e', jc = shade(stone, 0.55);
  const arc = (rad, rr, n = 32) => Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI + (k / n) * Math.PI; return [cx + Math.cos(a) * rad, spring + Math.sin(a) * rr]; });
  // the whole elevation with the opening cut out
  const body = new Path2D(); body.rect(-1400, deck - 160, 3900, 2400);
  const hole = [[cx - R, spring + 900], ...arc(R, rise), [cx + R, spring + 900]];
  c.save(); c.fillStyle = stone; c.fill(body); c.restore();
  // block courses on the spandrel and piers
  const r = mulberry32(hash('archblk', 7));
  for (let y = deck - 150, k = 0; y < spring + 900; y += 64, k++) { line(c, [[-1400, y], [2500, y + (r() - 0.5) * 4]], { w: 1.6, color: jc, seed: hash(7, 'ac', k), taper: 0.01 });
    for (let x = -1400 + (k % 2) * 70; x < 2500; x += 120 + r() * 50) line(c, [[x, y], [x + 2, y + 64]], { w: 1.4, color: jc, seed: hash(7, 'aj', k, Math.round(x)), taper: 0.05 }); }
  c.save(); c.fillStyle = shade(stone, 0.5); for (let i = 0; i < 1600; i++) { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-1400 + r() * 3900, deck - 160 + r() * 2400, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < 12; i++) crack(c, -1200 + r() * 3500, deck + r() * 1200, 60 + r() * 120, { seed: hash(7, 'crk', i), width: 1.8, angle: 1.1 + r() * 0.8, color: shade(stone, 0.3) });
  // pier shade: the faces turned away from the dawn light
  castShadow(c, [[cx + R, spring - 40], [cx + R + 260, spring - 40], [cx + R + 260, spring + 900], [cx + R, spring + 900]], { color: 'rgba(40,70,160,0.45)' });
  // the opening: see through to the far side; the vault's underside band (coral-lit) along the top of the opening
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(pathFrom(hole)); c.restore();
  const soffitOut = arc(R, rise), soffitIn = arc(R * 0.86, rise * 0.8).map(([x, y]) => [x, y + 18]);
  const soffit = [...soffitOut, ...soffitIn.slice().reverse()];
  shape(c, soffit, P.coralLit, { w: 2.6, seed: 71, poly: true });
  for (let k = 1; k < 16; k++) { const i = k * 2; line(c, [soffitOut[i], soffitIn[i]], { w: 1.6, color: jc, seed: hash(7, 'sf', k), taper: 0.1 }); } // vault courses converge
  for (let q = 1; q < 3; q++) line(c, soffitOut.map((p, i) => [lerp(p[0], soffitIn[i][0], q / 3), lerp(p[1], soffitIn[i][1], q / 3)]), { w: 1.3, color: jc, seed: hash(7, 'sr', q), taper: 0.05 });
  castShadow(c, [...soffitIn.slice(0, 12), ...soffitOut.slice(0, 12).reverse()], { color: 'rgba(40,70,160,0.4)' }); // the left haunch is in shade
  inkLine2(c, soffitIn, 2.4, 72);
  // the far face of the arch (dark rim inside the opening): a near-black mass
  const farOut = soffitIn, farIn = arc(R * 0.8, rise * 0.74).map(([x, y]) => [x, y + 26]);
  shape(c, [...farOut, ...farIn.slice().reverse()], '#0b1a33', { w: 2, seed: 73, poly: true });
  // voussoir ring + keystone
  const ring = arc(R + 90, rise + 90);
  for (let k = 0; k <= 16; k++) { const a = Math.PI + (k / 16) * Math.PI; line(c, [[cx + Math.cos(a) * R, spring + Math.sin(a) * rise], [cx + Math.cos(a) * (R + 90), spring + Math.sin(a) * (rise + 90)]], { w: 2.2, seed: hash(7, 'vs', k), taper: 0.1 }); }
  inkLine2(c, ring, 2.8, 74); inkLine2(c, arc(R, rise), 3.4, 75);
  shape(c, [[cx - 40, top - 100], [cx + 40, top - 100], [cx + 30, top + 4], [cx - 30, top + 4]], shade(stone, 1.08), { w: 2.4, seed: 76 });
  // parapet + deck line + townsfolk leaning over to look down
  shape(c, [[-1400, deck - 150, 'c'], [2500, deck - 150, 'c'], [2500, deck - 60, 'c'], [-1400, deck - 60, 'c']], shade(stone, 1.06), { w: 2.6, seed: 77 });
  line(c, [[-1400, deck], [2500, deck]], { w: 2.4, seed: 78, taper: 0.01 });
  crowd(c, -1400, deck - 150, 3900, { rows: 2, size: 64, seed: 79, haze: '#7f9cd8' });
  // moss and wet stone at the waterline
  for (let k = 0; k < 140; k++) { const x0 = -1400 + r() * 3900; if (Math.abs(x0 - cx) < R) continue; line(c, [[x0, wl], [x0 + 3, wl - 30 - r() * 40]], { w: 1.8, color: '#1d4a3a', seed: hash(7, 'ms', k), taper: 0.6 }); }
  void lt;
}
const inkLine2 = (c, pts, w, seed) => line(c, pts, { w, seed, taper: 0.03, poly: true });
