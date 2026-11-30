// b05 — THE CROSSING (40.67–54.54): S20 low angle from the bank: the army marches onto the bridge (SC24) · S21 legs,
// shields, spears, punch on "thousand" · S22 horses + riders · S23 ox wagons of iron, rack focus wheel → iron ·
// S24 a war elephant strides at the low lens, foot lands on "elephants" · S25 under the arch: the stones dead still ·
// S26 Rival A's double take · S27 bird's-eye: the builder in the water, content.
// Morning on the river: bright cobalt sky (#3b6fc2), coral stone, long flat blue shadows (sun low from the left).
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, clamp01, rackFocus, P, CLOTH, drawPerson, drawHead, drawHand, forearm, headAt,
  sky, moon, floor, crowd, water, ripples, houses, skyline, treeClump, line, shape, dashed, ellipsePts, shade, mixHex, crack, pathFrom,
  hairStrokes, wrinkles, stubble, glint, castShadow, fgWipeLayer, dustPuff, column, mulberry32, hash, rand01, INK, W, H } from '../kit.js';
import { drawHorse, drawElephant, drawOx, drawWagon, strideOf, hitchOf } from '../../.claude/skills/ink-fable/lib/animals.js';
import { builder, rivalA, guard } from '../cast.js';
import { bridge, spear } from '../props.js';

const SKY = '#3b6fc2', HAZE = '#86a3dc', SHADOW = 'rgba(30,60,160,0.5)';
const RIVER = '#0d4796', RIVER2 = '#0a3f8c';
const withCam = (s, f) => { const cam = s.camera; s.camera = (lt, d) => f(cam(lt, d), lt, d); return s; };

// ---------------------------------------------------------------- shared drawing ----------------------------------
// flat morning clouds: long pale streaks with ink edges broken on the lit side
function clouds(c, { x0 = -2000, w = 5200, y0 = 260, h = 700, n = 9, seed = 500 } = {}) {
  const r = mulberry32(hash('cl', seed));
  for (let k = 0; k < n; k++) {
    const y = y0 + r() * h, x = x0 + r() * w, L = 380 + r() * 700, t = 18 + r() * 26, col = [P.paleRose, '#c9d6f0', P.coralLit, '#dfe6f6'][k % 4];
    const sp = shape(c, [[x, y], [x + L * 0.12, y - t * 0.8], [x + L * 0.3, y - t * 1.4], [x + L * 0.55, y - t], [x + L * 0.8, y - t * 0.9], [x + L, y], [x + L * 0.6, y + t * 0.45], [x + L * 0.2, y + t * 0.4]], col, { w: 1.6, seed: hash(seed, k), gaps: 0.45 });
    c.save(); c.clip(pathFrom(sp)); c.fillStyle = shade(col, 0.88); c.fillRect(x, y - t * 0.1, L, t); c.restore();
    for (let q = 0; q < 3; q++) line(c, [[x + L * (0.2 + q * 0.2), y - t * 0.2], [x + L * (0.35 + q * 0.2), y - t * 0.3]], { w: 1.1, seed: hash(seed, k, q), color: shade(col, 0.7), taper: 0.5 });
  }
}
// pennant on a pole: swallow-tailed banner flapping on 2s (closed form of t2); no symbols, a trim band only
function pennant(c, x, y, L, t2, { col = P.redOrange, trim = P.mustard, len = 150, h = 60, seed = 1, dir = 1 } = {}) {
  line(c, [[x, y], [x, y - L]], { w: 4, seed: hash(seed, 'pole'), color: '#4a2e1e', taper: 0.02 });
  shape(c, ellipsePts(x, y - L - 6, 8, 8, 8), P.mustard, { w: 1.4, seed: hash(seed, 'fin') });
  const top = [], bot = [], n = 7, ph = rand01(seed, 'ph');
  for (let i = 0; i <= n; i++) { const u = i / n, wv = Math.sin(6.28 * (u * 0.9 - 1.7 * t2 - ph)) * 16 * u;
    top.push([x + dir * u * len, y - L + 4 + wv + u * 8]); bot.push([x + dir * u * len, y - L + 4 + h * (1 - 0.35 * u) + wv]); }
  const tail = [x + dir * len * 0.82, y - L + 4 + h * 0.45 + Math.sin(6.28 * (0.75 - 1.7 * t2 - ph)) * 12];
  const fp = shape(c, [...top, tail, ...bot.reverse()], col, { w: 2, seed: hash(seed, 'fl'), poly: true });
  c.save(); c.clip(pathFrom(fp)); c.fillStyle = trim; c.fillRect(x - (dir < 0 ? 26 : 0), y - L - 40, 26, h + 80); c.fillStyle = shade(col, 0.78);
  c.beginPath(); bot.forEach((p, i) => (i ? c.lineTo(p[0], p[1] - h * 0.28) : c.moveTo(p[0], p[1] - h * 0.28))); c.lineTo(x, y - L + h + 40); c.closePath(); c.restore();
  for (let k = 0; k < 2; k++) { const u = 0.35 + k * 0.25, i = Math.round(u * n); line(c, [[top[i][0], top[i][1] + 6], [top[i][0] + dir * 6, top[i][1] + h * 0.5]], { w: 1.2, seed: hash(seed, 'fo', k), color: shade(col, 0.6), taper: 0.5 }); }
}
// round shield seen from the side of the march (local units, centre x,y radius r): rim, rings, studs, boss
function shield(c, x, y, r, col, seed) {
  shape(c, ellipsePts(x, y, r, r * 1.04, 20), shade(col, 0.7), { w: 3, seed: hash(seed, 'rim'), heavy: 1.2 });
  const ip = shape(c, ellipsePts(x + r * 0.02, y, r * 0.86, r * 0.9, 20), col, { w: 1.6, seed: hash(seed, 'in') });
  c.save(); c.clip(pathFrom(ip)); c.fillStyle = shade(col, 0.82); c.beginPath(); c.ellipse(x + r * 0.45, y + r * 0.35, r * 0.8, r * 0.9, 0.4, 0, 6.28); c.fill(); c.restore();
  dashed(c, ellipsePts(x, y, r * 0.62, r * 0.65, 24).concat([ellipsePts(x, y, r * 0.62, r * 0.65, 24)[0]]), { seed: hash(seed, 'ring'), w: 1.3, on: 0.04, off: 0.03 });
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.2; c.fillStyle = INK; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.96, Math.max(2, r * 0.035), 0, 6.28); c.fill(); }
  shape(c, ellipsePts(x, y, r * 0.22, r * 0.23, 12), P.slate, { w: 2.2, seed: hash(seed, 'boss') });
  line(c, [[x - r * 0.1, y - r * 0.12], [x - r * 0.02, y - r * 0.16]], { w: 1.2, seed: hash(seed, 'bh'), color: '#cfe6f7' });
  for (let k = 0; k < 3; k++) { const a = -2.2 + k * 0.35; line(c, [[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.58]], { w: 1.1, seed: hash(seed, 'sc', k), color: shade(col, 0.55), taper: 0.5 }); } // scratches
}
const ROBES = [CLOTH.slate, CLOTH.red, CLOTH.slate, CLOTH.teal, CLOTH.red, CLOTH.mustard];
const SHIELDS = [P.mustard, P.redOrange, P.teal, P.ochre, '#c8606e'];
const soldierSpec = (k) => { const g = guard(k); return { ...g, body: { ...g.body, robe: ROBES[k % ROBES.length] } }; };
// a marching spearman in side view (facing +x), shield over the near arm, a fist on the spear; feet at (x, y)
function marcher(c, k, x, y, s, ph, { banner = false, t2 = 0, shadowOnly = false } = {}) {
  if (shadowOnly) { castShadow(c, [[x - 70 * s, y - 4 * s], [x + 60 * s, y - 4 * s], [x + 760 * s, y + 70 * s], [x + 560 * s, y + 80 * s]], { color: SHADOW }); return; }
  const sp = soldierSpec(k), tr = 0.9;
  drawPerson(c, sp, { x, y, s, turn: tr, walk: ph, head: { expr: k % 3 ? 'stern' : 'neutral', look: [0.8, 0], lid: 0.45 + 0.1 * (k % 2) }, armR: { hand: [120, 130], grip: 'fist' }, armL: { hand: [-40, 220] } }, 40 + k);
  c.save(); c.translate(x, y); c.scale(s, s);
  shield(c, -6, -270, 128, SHIELDS[k % SHIELDS.length], hash(60, k));
  const hx = 150, hy = -300; // spear (or banner) in the near fist
  if (banner) { pennant(c, hx, hy + 330, 980, t2, { col: [P.redOrange, P.teal, P.mustard][k % 3], trim: [P.mustard, P.mustard, P.redOrange][k % 3], len: 230, h: 92, seed: hash(61, k), dir: -1 }); }
  else { c.save(); c.translate(hx, hy + 330); c.rotate(0.04); spear(c, 860, 5 + k); c.restore(); }
  drawHand(c, hx - 4, hy - 6, Math.PI, 'fist', sp.skin[0], 1, hash(62, k), false, 0.8);
  c.restore();
}
// a seated rider (lookdev pattern): a standing person with the waist at the seat, hips hidden by the saddle
const rider = (spec, seed) => (c, a) => drawPerson(c, spec, { x: a.x - a.dir * 10 * a.s, y: a.y + 235 * a.s * 0.85, s: a.s * 0.85, turn: a.view === 'front' ? 0 : 0.85 * a.dir,
  head: { expr: 'stern', look: [a.view === 'front' ? 0 : a.dir * 0.6, a.view === 'front' ? 0.2 : 0] }, armL: { hand: [a.dir * 95, 205], grip: 'fist' }, armR: { hand: [a.dir * 110, 195], grip: 'fist' } }, seed);
const HORSES = [{ coat: P.ochre, coatDark: '#6e4e6a', mane: '#1d1a26' }, { coat: P.khaki, coatDark: '#7f7393', mane: '#2b2a3c' }, { coat: '#c9c3d6', coatDark: '#7d7396', mane: P.lilac }, { coat: '#8a5a3c', coatDark: '#4e3446', mane: '#1d1a26' }];
const SADDLES = [{ color: P.redOrange, trim: P.mustard }, { color: P.teal, trim: P.mustard }, { color: P.mustard, trim: P.redOrange }];
const ELE = { howdah: { color: P.redOrange, trim: P.mustard, canopy: P.teal } };
// iron bars stacked on a wagon bed (caller coords; b = {x, y bed top, w, s}); one bar end carries the glint
function ironLoad(c, b, seed, gl = 0) {
  const r = mulberry32(hash('iron', seed)), s = b.s, bw = b.w * 0.86, bh = 26 * s, rows = 4;
  for (let row = 0; row < rows; row++) {
    const n = 7 - row, y = b.y - (row + 1) * bh * 0.98, w0 = bw * (1 - row * 0.1);
    for (let i = 0; i < n; i++) {
      const L = w0 * (0.85 + r() * 0.15), x = b.x - w0 / 2 + (i / n) * 18 * s + r() * 10 * s, col = r() < 0.5 ? '#4a4c60' : '#5a5b6e';
      const yy = y - (i % 2) * 3 * s;
      shape(c, [[x, yy, 'c'], [x + L, yy, 'c'], [x + L, yy + bh, 'c'], [x, yy + bh, 'c']], col, { w: 2.2, seed: hash(seed, row, i), heavy: 1.1 });
      line(c, [[x + 6 * s, yy + 4 * s], [x + L * 0.7, yy + 4 * s]], { w: 1.3, seed: hash(seed, 'hl', row, i), color: '#a9b3c8', taper: 0.4 }); // lit top edge
      shape(c, [[x + L - 2, yy + 2, 'c'], [x + L + 14 * s, yy - 6 * s, 'c'], [x + L + 14 * s, yy + bh - 8 * s, 'c'], [x + L - 2, yy + bh, 'c']], '#2c2d3c', { w: 1.6, seed: hash(seed, 'end', row, i) }); // bar end
      for (let q = 0; q < 3; q++) { const px = x + r() * L; c.fillStyle = '#8a5a3c'; c.globalAlpha = 0.7; c.beginPath(); c.ellipse(px, yy + bh * (0.3 + r() * 0.5), 6 * s + r() * 8 * s, 2.5 * s, 0, 0, 6.28); c.fill(); c.globalAlpha = 1; } // rust smears
    }
  }
  if (gl > 0) glint(c, b.x + bw * 0.42, b.y - rows * bh * 0.98 + 6 * s, 26 * s, gl);
  // a chain lashing over the stack
  for (let k = 0; k < 2; k++) { const x = b.x + (k ? 0.25 : -0.3) * bw; dashed(c, [[x, b.y + 4], [x + 8 * s, b.y - rows * bh * 0.5], [x + 4 * s, b.y - rows * bh - 4 * s]], { seed: hash(seed, 'ch', k), w: 3, on: 0.03, off: 0.02 }); }
}
// heads and shoulders of spectators seen from behind (near bank foreground), no faces
function backsRow(c, x0, y, w, { size = 160, seed = 1, n = null } = {}) {
  const r = mulberry32(hash('backs', seed)), N = n ?? Math.round(w / (size * 0.85));
  const cols = [P.teal, P.redOrange, P.ochre, P.slate, P.maroon, P.mustard, P.tealDark, P.lilac];
  for (let i = 0; i < N; i++) {
    const x = x0 + (i + r() * 0.6) * (w / N), sz = size * (0.85 + r() * 0.3), yy = y + r() * size * 0.3, col = cols[Math.floor(r() * cols.length)];
    const bp = shape(c, [[x - sz * 0.8, yy + sz * 2.5], [x - sz * 0.74, yy + sz * 0.5], [x - sz * 0.35, yy + sz * 0.22], [x + sz * 0.35, yy + sz * 0.22], [x + sz * 0.74, yy + sz * 0.5], [x + sz * 0.8, yy + sz * 2.5]], col, { w: 2.6, seed: hash(seed, 'b', i) });
    for (let q = 0; q < 3; q++) line(c, [[x - sz * 0.4 + q * sz * 0.4, yy + sz * 0.45], [x - sz * 0.45 + q * sz * 0.42, yy + sz * 1.6]], { w: 1.6, seed: hash(seed, 'bf', i, q), color: shade(col, 0.7), taper: 0.4 });
    void bp;
    const sk = r() < 0.6 ? P.rose : '#e39a6a';
    shape(c, ellipsePts(x, yy, sz * 0.34, sz * 0.4, 14), sk, { w: 2.4, seed: hash(seed, 'h', i) });
    for (const sd of [-1, 1]) shape(c, ellipsePts(x + sd * sz * 0.34, yy + sz * 0.02, sz * 0.08, sz * 0.12, 8), sk, { w: 1.8, seed: hash(seed, 'ear', i, sd) });
    const hat = r();
    if (hat < 0.35) { const hp = shape(c, ellipsePts(x, yy - sz * 0.08, sz * 0.36, sz * 0.36, 14).filter((p) => p[1] < yy + sz * 0.1), '#1d1a26', { w: 2, seed: hash(seed, 'hair', i) }); hairStrokes(c, hp, [x - sz * 0.4, yy - sz * 0.5, sz * 0.8, sz * 0.6], { n: 18, seed: hash(seed, 'hs', i), color: '#3a3a52', len: sz * 0.2, width: 1 }); }
    else if (hat < 0.65) shape(c, [[x - sz * 0.38, yy - sz * 0.12], [x - sz * 0.1, yy - sz * 0.95], [x + sz * 0.05, yy - sz * 1.0], [x + sz * 0.38, yy - sz * 0.12]], cols[(i + 3) % cols.length], { w: 2.2, seed: hash(seed, 'hat', i) });
    else if (hat < 0.85) { shape(c, ellipsePts(x, yy - sz * 0.2, sz * 0.42, sz * 0.26, 14), P.bone, { w: 2.2, seed: hash(seed, 'tb', i) }); for (let q = 0; q < 3; q++) line(c, [[x - sz * 0.35, yy - sz * (0.3 - q * 0.08)], [x + sz * 0.35, yy - sz * (0.26 - q * 0.08)]], { w: 1.2, seed: hash(seed, 'tbf', i, q), color: shade(P.bone, 0.6), taper: 0.3 }); }
  }
}
// far bank seen across the river: city wall, houses, coral bank, rows of watching townsfolk, tree clumps
function farBank(c, { y = 1100, x0 = -2600, w = 6400, seed = 520, crowdSize = 40 } = {}) {
  skyline(c, x0, y - 120, w, 200, { seed: seed + 1, towers: 5, color: P.wallShade });
  houses(c, x0, y + 40, w, { h: 70, seed: seed + 2 });
  for (let k = 0; k < 14; k++) { const r = mulberry32(hash(seed, 'tr', k)); treeClump(c, x0 + k * (w / 14) + r() * 120, y + 50, 36 + r() * 18, { seed: seed + 10 + k }); }
  shape(c, [[x0, y + 60, 'c'], [x0 + w, y + 60, 'c'], [x0 + w, y + 190, 'c'], [x0, y + 190, 'c']], '#d87e78', { w: 2.2, seed: seed + 3 });
  castShadow(c, [[x0, y + 150], [x0 + w, y + 150], [x0 + w, y + 190], [x0, y + 190]], { color: 'rgba(40,70,160,0.45)' });
  crowd(c, x0, y + 160, w, { rows: 4, size: crowdSize, seed: seed + 4, haze: HAZE });
}
// a coral parapet wall in elevation (top at y, height h), coping band, block joints, chips
function parapet(c, x0, y, w, h, seed, { col = P.coral } = {}) {
  shape(c, [[x0, y, 'c'], [x0 + w, y, 'c'], [x0 + w, y + h, 'c'], [x0, y + h, 'c']], col, { w: 2.6, seed: hash(seed, 'p') });
  shape(c, [[x0 - 10, y - 18, 'c'], [x0 + w + 10, y - 18, 'c'], [x0 + w + 10, y + 8, 'c'], [x0 - 10, y + 8, 'c']], P.coralLit, { w: 2.4, seed: hash(seed, 'cop') });
  const r = mulberry32(hash('par', seed)), jc = shade(col, 0.55), rows = Math.max(1, Math.round(h / 48));
  for (let k = 1; k <= rows; k++) { const yy = y + 8 + (k / (rows + 0.001)) * (h - 8);
    if (k < rows) line(c, [[x0, yy], [x0 + w, yy + (r() - 0.5) * 3]], { w: 1.5, color: jc, seed: hash(seed, 'rw', k), taper: 0.01, minPx: 1.4 });
    for (let x = x0 + (k % 2) * 50 + r() * 40; x < x0 + w; x += 110 + r() * 50) line(c, [[x, yy - (h - 8) / rows], [x + 2, yy]], { w: 1.4, color: jc, seed: hash(seed, 'jt', k, Math.round(x)), taper: 0.05, minPx: 1.4 }); }
  c.save(); c.fillStyle = shade(col, 0.5); for (let i = 0; i < w * h / 900; i++) { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(x0 + r() * w, y + r() * h, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < w / 500; i++) crack(c, x0 + r() * w, y + 12 + r() * h * 0.5, 30 + r() * 50, { seed: hash(seed, 'ck', i), width: 1.5, angle: 1.3 + r() * 0.5, color: shade(col, 0.3) });
}
// the bridge deck seen from a low lens on it (side view of the march): sky, far bank, the far parapet, paving
function deckSet(seed) {
  return [
    { depth: 3.2, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: SKY }); clouds(c, { y0: 200, h: 650, seed: seed + 1 }); moon(c, -60, 360, 60, { seed: seed + 2, glow: 0.22 }); } },
    { depth: 2.2, fn: (c) => farBank(c, { y: 1020, seed: seed + 10, crowdSize: 46 }) },
    { depth: 1.4, fn: (c) => { parapet(c, -3000, 1240, 8000, 150, seed + 20); // the deck behind the column: coral paving with joints + flat blue shadow bands
        floor(c, [-3000, 1390, 8000, 2600], { color: '#e48a7c', cracks: 14, seed: seed + 21 });
        const jc = '#b8606a', r = mulberry32(hash('pave', seed)); for (let k = 0; k < 9; k++) { const y = 1400 + k * k * 18; line(c, [[-3000, y], [5000, y + 2]], { w: 1.5, color: jc, seed: hash(seed, 'pr', k), taper: 0.01 });
          for (let x = -3000 + r() * 100; x < 5000; x += 150 + k * 30 + r() * 60) line(c, [[x, y], [x + 2, 1400 + (k + 1) * (k + 1) * 18]], { w: 1.3, color: jc, seed: hash(seed, 'pj', k, Math.round(x)), taper: 0.05 }); }
        castShadow(c, [[-3000, 1390], [5000, 1390], [5000, 1450], [-3000, 1470]], { color: SHADOW }); } },
  ];
}

// ---------------------------------------------------------------- wipe bodies (screen space, blurred) -------------
const soldierWipe = (c, x) => { // a marching soldier passing the lens: shield first, mail-robed body, helmet dome, spear
  c.fillStyle = '#42425a'; c.beginPath(); c.moveTo(x + 200, H + 40); c.bezierCurveTo(x + 60, H * 0.6, x + 180, H * 0.2, x + 520, H * 0.14); c.lineTo(W * 3, H * 0.1); c.lineTo(W * 3, H + 40); c.closePath(); c.fill();
  c.fillStyle = '#5f6073'; c.beginPath(); c.ellipse(x + 760, H * 0.1, 380, 280, 0, 0, 6.28); c.fill();
  c.fillStyle = P.mustard; c.beginPath(); c.ellipse(x + 560, H * 0.58, 560, 600, 0, 0, 6.28); c.fill();
  c.strokeStyle = '#8a6a2a'; c.lineWidth = 40; c.beginPath(); c.ellipse(x + 560, H * 0.58, 520, 560, 0, 0, 6.28); c.stroke();
  c.fillStyle = '#5f6073'; c.beginPath(); c.ellipse(x + 560, H * 0.58, 110, 116, 0, 0, 6.28); c.fill();
  c.fillStyle = '#3a2416'; c.fillRect(x + 1100, -40, 34, H + 80);
};
const horseWipe = (c, x) => drawHorse(c, { ...HORSES[0], saddle: SADDLES[0] }, { x: x + 250 * 3.8, y: 2250, s: 3.8, dir: -1, walk: 0.3 }, 99); // barrel leads
const wheelWipe = (c, x) => { // a wagon wheel rolling past the lens: dark side board behind, spokes, iron tyre
  const R = 1150, cx = x + R, cy = 1000;
  c.fillStyle = '#4a2c22'; c.fillRect(x + 160, -40, W * 3, H + 80);
  c.fillStyle = '#9a5a3c'; c.fillRect(x + 160, -40, W * 3, 520);
  c.fillStyle = '#2b2436'; c.beginPath(); c.arc(cx, cy, R, 0, 6.28); c.fill();
  c.fillStyle = '#b07a48'; c.beginPath(); c.arc(cx, cy, R * 0.93, 0, 6.28); c.arc(cx, cy, R * 0.78, 0, 6.28, true); c.fill();
  c.strokeStyle = '#b07a48'; c.lineWidth = 70; for (let k = 0; k < 10; k++) { const a = k * 0.628 + x * 0.002; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); c.stroke(); }
  c.fillStyle = '#7a5434'; c.beginPath(); c.arc(cx, cy, R * 0.2, 0, 6.28); c.fill();
};
const legWipe = (c, x) => { // an elephant's leg (and the next one behind it) striding past the lens
  for (const [dx, col] of [[620, '#646580'], [0, '#8d8ca6']]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x + dx, -40); c.bezierCurveTo(x + dx - 60, H * 0.4, x + dx + 20, H * 0.75, x + dx - 30, H + 40); c.lineTo(x + dx + 1300, H + 40); c.lineTo(x + dx + 1300, -40); c.closePath(); c.fill();
    c.strokeStyle = shade(col, 0.6); c.lineWidth = 18; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + dx + 40, H * 0.5 + k * 70); c.quadraticCurveTo(x + dx + 300, H * 0.5 + k * 70 + 50, x + dx + 600, H * 0.5 + k * 70); c.stroke(); }
    c.fillStyle = P.bone; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + dx + 140 + k * 260, H - 60, 90, 70, 0, 0, 6.28); c.fill(); }
  }
};

export function beat(words, { at, cut, q }) {
  const t20 = cut('The', 40.5), t21 = cut('A', 42), t22 = cut('Five'), t23 = cut('Wagons'), t24 = cut('Then'), t25 = cut('The', 48.4), t26 = cut('Not', 50), t27 = cut('Not', 51.9), tEnd = cut('The', 54.5);

  // ---------- S20 — SC24 low angle from the bank: the army marches onto the bridge, banners; push lands on "cross" ----------
  const D20 = 1060, S20 = 0.5, SP20 = 200, tCross = at('cross') - t20;
  const col20 = Array.from({ length: 22 }, (_, i) => ({ spacing: 175 * S20 * (i % 5 === 4 ? 1.5 : 1), stride: 280 * S20, phase: i * 0.31, banner: i % 4 === 1 }));
  const file20 = (c, lt, { y, s, from, shadow = false, units, k0 = 0 }) => column(c, lt, { units: units.map((u, i) => ({ ...u, draw: (cx, x, ph, yy) => marcher(cx, k0 + i, x, yy, s, ph, { banner: u.banner, t2: on2(lt), shadowOnly: shadow }) })), speed: SP20, y, from, q: on2, cull: [-1400, 2600] });
  const s20 = multiKey(t20, t21, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: SKY }); clouds(c, { y0: 120, h: 640, seed: 200 }); moon(c, 180, 300, 58, { seed: 201, glow: 0.22 }); } },
    { depth: 2.6, fn: (c) => { skyline(c, -2200, 980, 5600, 160, { seed: 202, towers: 4, color: P.wallShade }); houses(c, -2200, 1080, 5600, { h: 60, seed: 203 }); } },
    { depth: 1, fn: (c, lt) => { // the far file of the column (smaller, half hidden by the near file), then the bridge face
        file20(c, lt, { y: D20 - 70, s: S20 * 0.86, from: 1500, units: col20.map((u) => ({ ...u, banner: false })), k0: 7 }); } },
    { depth: 1, rim: { strength: 0.8 }, fn: (c, lt) => file20(c, lt, { y: D20 - 30, s: S20, from: 1200, units: col20 }) },
    { depth: 1, fn: (c, lt) => { // the bridge elevation in front of their legs: parapet over the feet, arches, water
        bridge(c, { x: -2400, y: D20, w: 6000, h: 620, arches: 7, seed: 204, t: lt, detail: 1.2 });
        parapet(c, -2400, D20 - 96, 6000, 96, 205);
        castShadow(c, [[-2400, D20 + 4], [3600, D20 + 4], [3600, D20 + 60], [-2400, D20 + 40]], { color: SHADOW }); } },
    { depth: 0.92, fn: (c, lt) => { water(c, [-3000, 1680, 7000, 1400], { t: lt, seed: 206, color: RIVER, rows: 18, lines: 1.5, light: { x: 300, w: 180 } });
        castShadow(c, [[-3000, 1680], [4000, 1680], [4000, 1760], [-3000, 1800]], { color: 'rgba(10,30,90,0.45)' }); } },
    { depth: 0.72, fn: (c) => { shape(c, [[-3000, 1930, 'c'], [-600, 1890], [900, 1920], [4000, 1900, 'c'], [4000, 4000, 'c'], [-3000, 4000, 'c']], '#d87e78', { w: 3, seed: 207 });
        backsRow(c, -1400, 1960, 4200, { size: 150, seed: 208 }); } },
    fgWipeLayer({ side: 'out', frames: 4, draw: soldierWipe }),
  ], [{ t: 0, f: frame(560, 1020, 1.0), drift: DRIFT.slow },
      { t: tCross, f: frame(600, 900, 1.42), e: 'move', frames: 16, drift: DRIFT.med }], { bg: SKY, out: { type: 'fg_wipe' } });
  withCam(s20, (c, lt) => ({ ...c, x: c.x - 110 * lt }));

  // ---------- S21 — close low side view: legs, shields, spears passing on 2s; punch on "thousand" ----------
  const G = 1760, tTh = at('thousand') - t21;
  const units21 = (n, s, sp, k0) => Array.from({ length: n }, (_, i) => ({ spacing: sp * s, stride: 280 * s, phase: i * 0.37 + k0 * 0.11, k: k0 + i, banner: false }));
  const fileL = (units, { speed, y, from, s, depth, rim, shadow = true, T = 0 }) => ({ depth, rim, fn: (c, lt) => {
    const mk = (sh) => units.map((u) => ({ ...u, draw: (cx, x, ph, yy) => marcher(cx, u.k, x, yy, s, ph, { banner: u.banner, t2: on2(lt + T), shadowOnly: sh }) }));
    if (shadow) column(c, lt + T, { units: mk(true), speed, y, from, q: on2, cull: [-1500, 2800] });
    column(c, lt + T, { units: mk(false), speed, y, from, q: on2, cull: [-1500, 2800] }); } });
  const s21 = multiKey(t21, t22, [
    ...deckSet(210),
    fileL(units21(18, 0.62, 200, 20), { speed: 230, y: 1395, from: 2200, s: 0.62, depth: 1.4, shadow: false }),
    fileL(units21(14, 1.25, 190, 0), { speed: 230, y: G, from: 1500, s: 1.25, depth: 1, rim: { strength: 0.8 } }),
    fileL(units21(10, 1.5, 240, 40), { speed: 250, y: 2760, from: 1700, s: 1.5, depth: 0.72, shadow: false }),
    fgWipeLayer({ side: 'in', frames: 3, draw: soldierWipe }),
    fgWipeLayer({ side: 'out', frames: 5, dir: -1, draw: horseWipe }),
  ], [{ t: 0, f: frame(560, 1330, 1.1), drift: DRIFT.med },
      { t: tTh, f: frame(620, 1250, 1.5), e: 'punch', frames: 8, drift: DRIFT.med }], { bg: SKY, out: { type: 'fg_wipe' } });
  withCam(s21, (c, lt) => ({ ...c, x: c.x - 180 * lt }));

  // ---------- S22 — horses with riders passing on 2s (manes and tails lag); push on "horses" ----------
  const tHo = at('horses') - t22, SH = 0.82, stH = strideOf('horse') * SH;
  const horseUnits = (n, s, k0) => Array.from({ length: n }, (_, i) => ({ spacing: 720 * s, stride: strideOf('horse') * s, phase: i * 0.29 + k0 * 0.07,
    draw: (c, x, ph, y) => { castShadow(c, [[x - 260 * s, y - 4], [x + 300 * s, y - 4], [x + 1000 * s, y + 60 * s], [x + 380 * s, y + 70 * s]], { color: SHADOW });
      drawHorse(c, { ...HORSES[(i + k0) % 4], saddle: SADDLES[(i + k0) % 3], bridle: P.maroon, rider: rider(soldierSpec(i + k0 + 3), 70 + i + k0) }, { x, y, s, dir: 1, walk: ph }, 11 + i + k0); } }));
  const s22 = multiKey(t22, t23, [
    ...deckSet(220),
    { depth: 1.4, fn: (c, lt) => column(c, lt, { units: horseUnits(9, 0.5, 4), speed: 240, y: 1400, from: 1800, q: on2, cull: [-1500, 2800] }) },
    { depth: 1, rim: { strength: 0.8 }, fn: (c, lt) => column(c, lt, { units: horseUnits(6, SH, 0), speed: 260, y: G, from: 1250, q: on2, cull: [-1500, 2800] }) },
    fileL(units21(10, 1.5, 240, 50), { speed: 250, y: 2760, from: 1300, s: 1.5, depth: 0.72, shadow: false }),
    fgWipeLayer({ side: 'in', frames: 3, dir: -1, draw: horseWipe }),
    fgWipeLayer({ side: 'out', frames: 4, draw: wheelWipe }),
  ], [{ t: 0, f: frame(560, 1340, 1.0), drift: DRIFT.slow },
      { t: tHo, f: frame(700, 1180, 1.38), e: 'move', frames: 14, drift: DRIFT.med }], { bg: SKY, out: { type: 'fg_wipe' } });
  withCam(s22, (c, lt) => ({ ...c, x: c.x - 180 * lt }));
  void stH;

  // ---------- S23 — ox wagons loaded with iron; wheels roll on 1s; RACK FOCUS near wheel → iron on "iron" ----------
  const tIr = at('iron') - t23, SO = 0.9, SPO = 150;
  const wagonUnits = (n, s, k0, glAt = null) => Array.from({ length: n }, (_, i) => ({ spacing: 1080 * s, stride: strideOf('ox') * s, phase: i * 0.41 + k0 * 0.1,
    draw: (c, x, ph, y, T) => { const op = { x, y, s, dir: 1, walk: ph };
      castShadow(c, [[x - 1000 * s, y - 4], [x + 320 * s, y - 4], [x + 1100 * s, y + 70 * s], [x - 500 * s, y + 80 * s]], { color: SHADOW });
      const gl = glAt != null && i === 1 ? clamp01((T - glAt) / (10 / FPS)) : 0;
      drawWagon(c, { load: (k, b) => ironLoad(k, b, hash(230, k0, i), gl) }, { x: x - 690 * s, y, s, roll: SPO * T, hitch: hitchOf('ox', op) }, 7 + i + k0);
      drawOx(c, { coat: [P.bone, P.ochre, P.khaki][(i + k0) % 3], coatDark: '#8a6f86', harness: { color: P.brown, trim: P.mustard } }, op, 17 + i + k0); } }));
  const col23 = (units, o) => (c, lt) => column(c, lt, { ...o, units: units.map((u) => ({ ...u, draw: (cx, x, ph, y) => u.draw(cx, x, ph, y, lt) })), q: on2, cull: [-2000, 3200] });
  const W23 = wagonUnits(4, SO, 0, tIr - 4 / FPS), xW = (k, T) => 1500 + SPO * T - W23.slice(0, k).reduce((a, u) => a + u.spacing, 0);
  const s23 = multiKey(t23, t24, [
    ...deckSet(240),
    { depth: 1.4, fn: col23(wagonUnits(5, 0.55, 3), { speed: 160, y: 1400, from: 2000 }) },
    { depth: 1, rim: { strength: 0.75 }, fn: col23(W23, { speed: SPO, y: G, from: 1500 }) },
    { depth: 0.62, fn: col23(wagonUnits(2, 2.2, 7), { speed: 150, y: 2900, from: 2200 }) },
    fgWipeLayer({ side: 'in', frames: 3, draw: wheelWipe }),
    fgWipeLayer({ side: 'out', frames: 4, draw: legWipe }),
  ], [{ t: 0, f: frame(xW(1, 0.8) - 690 * SO + 60, 1420, 1.25), drift: DRIFT.med }], { bg: SKY, out: { type: 'fg_wipe' } });
  withCam(s23, (c, lt) => ({ ...c, x: c.x - 90 * lt, aperture: 15, focus: rackFocus(lt, tIr - 6 / FPS, 0.62, 1, 6) }));

  // ---------- S24 — the war elephant strides along the deck at the low lens; a foot lands on "elephants" ----------
  const tEl = at('elephants') - t24, tLand = Math.floor(tEl * FPS / 2) * 2 / FPS, HZ = 1150, HC = 150, HP = 260, DW = 780;
  const sEl = (t2) => 0.84 / (1 - 0.19 * t2), phEl = (t2) => 0.75 + 0.85 * (t2 - tLand);
  const pp = (X, Y, s) => [540 + X * s, HZ + Y * s]; // deck perspective: s = f/Z
  const deck24 = (c, lt) => {
    const t2 = on2(lt), S0 = 0.13, S1 = 2.4;
    // far end: the far bank, its crowd, the city
    farBank(c, { y: HZ - 120, x0: -800, w: 2700, seed: 241, crowdSize: 30 });
    // deck paving between the parapets
    shape(c, [pp(-DW, HC, S0), pp(DW, HC, S0), pp(DW, HC, S1), pp(-DW, HC, S1)], '#e48a7c', { w: 2.2, seed: 242, poly: true });
    const jc = '#b8606a'; for (let k = 0; k < 16; k++) { const s = S0 * Math.pow(S1 / S0, k / 15); line(c, [pp(-DW, HC, s), pp(DW, HC, s)], { w: 1.3 + s * 0.6, color: jc, seed: hash(243, k), taper: 0.02 }); }
    for (let k = -4; k <= 4; k++) line(c, [pp(k * DW / 5, HC, S0), pp(k * DW / 5, HC, S1)], { w: 1.4, color: jc, seed: hash(244, k), taper: 0.02 });
    { const r = mulberry32(hash('dk', 245)); for (let i = 0; i < 260; i++) { const s = S0 * Math.pow(S1 / S0, r()), X = (r() * 2 - 1) * DW, [x, y] = pp(X, HC, s), L = (10 + r() * 20) * s; line(c, [[x, y], [x + L, y + (r() - 0.5) * 3 * s]], { w: 1.2, color: '#b8606a', seed: hash(245, i), taper: 0.5 }); }
      for (let i = 0; i < 40; i++) { const s = S0 * Math.pow(S1 / S0, r()), X = (r() * 2 - 1) * DW; for (let q = 0; q < 4; q++) { const [x, y] = pp(X + q * 9, HC, s); line(c, [[x, y], [x + 22 * s, y - 4 * s]], { w: 1.2, color: P.straw, seed: hash(246, i, q), taper: 0.5 }); } } }
    // long flat blue shadow of the left parapet across the deck (sun low on the left)
    castShadow(c, [pp(-DW, HC, S0), pp(-DW + 430, HC, S0), pp(-DW + 430, HC, S1), pp(-DW, HC, S1)], { color: SHADOW });
    // the parapets' inner faces converging on the far end, coping on top, block courses
    for (const sd of [-1, 1]) {
      const X = sd * DW, top = -HP, face = [pp(X, top, S0), pp(X, HC, S0), pp(X, HC, S1), pp(X, top, S1)];
      const fp = shape(c, face, sd < 0 ? shade(P.coral, 0.86) : P.coral, { w: 2.6, seed: hash(247, sd), poly: true, heavy: 1.1 });
      c.save(); c.clip(pathFrom(fp));
      for (let k = 1; k < 5; k++) { const Y = top + (HC - top) * k / 5; line(c, [pp(X, Y, S0), pp(X, Y, S1)], { w: 1.5, color: shade(P.coral, 0.55), seed: hash(248, sd, k), taper: 0.02 }); }
      for (let k = 0; k < 30; k++) { const s = S0 * Math.pow(S1 / S0, k / 29), o = (k % 2) * 0.5; for (let rw = 0; rw < 5; rw++) { const Y0 = top + (HC - top) * rw / 5, Y1 = top + (HC - top) * (rw + 1) / 5, ss = s * Math.pow(S1 / S0, o / 29); line(c, [pp(X, Y0, ss), pp(X, Y1, ss)], { w: 1.3, color: shade(P.coral, 0.55), seed: hash(249, sd, k, rw), taper: 0.05 }); } }
      c.restore();
      shape(c, [pp(X, top - 34, S0), pp(X, top, S0), pp(X, top, S1), pp(X, top - 34, S1)], P.coralLit, { w: 2.4, seed: hash(250, sd), poly: true });
      // pennants on posts along the parapet, receding
      for (const s of [0.24, 0.34, 0.5, 0.78, 1.3]) { const [x, y] = pp(X, top - 34, s); c.save(); c.translate(x, y); c.scale(s, s); pennant(c, 0, 0, 520, t2, { col: [P.redOrange, P.teal, P.mustard][Math.round(s * 10) % 3], len: 190, h: 76, seed: hash(251, sd, Math.round(s * 100)), dir: 1 }); c.restore(); }
    }
  };
  const ele24 = (c, lt) => {
    const t2 = on2(lt), s = sEl(t2), fy = HZ + HC * s, ex = 540;
    castShadow(c, [[ex - 230 * s, fy + 6 * s], [ex + 230 * s, fy + 6 * s], [ex + 1300 * s, fy + 80 * s], [ex + 600 * s, fy + 110 * s]], { color: SHADOW });
    drawElephant(c, { ...ELE, rider: rider(soldierSpec(2), 81) }, { x: ex, y: fy, s, view: 'front', walk: phEl(t2), head: { lid: 0.5 } }, 24);
    const u = (t2 - tLand) / 0.42; if (u >= 0 && u <= 1) { dustPuff(c, ex - 128 * s, fy + 4 * s, 110 * s, u, { seed: 241 }); dustPuff(c, ex - 100 * s, fy + 10 * s, 70 * s, Math.min(1, u * 1.3), { seed: 242 }); }
  };
  const elHead = (lt) => { const s = sEl(on2(lt)); return { x: 540, y: HZ + HC * s - 650 * s }; };
  const s24 = multiKey(t24, t25, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: SKY }); clouds(c, { y0: 100, h: 600, seed: 252 }); moon(c, 860, 300, 56, { seed: 253, glow: 0.22 }); } },
    { depth: 1, fn: (c, lt) => deck24(c, lt) },
    { depth: 1, rim: { strength: 0.85 }, fn: (c, lt) => ele24(c, lt) },
    fgWipeLayer({ side: 'in', frames: 3, draw: legWipe }),
  ], [{ t: 0, f: frame(540, 820, 0.95), drift: DRIFT.med },
      { t: tLand, f: frame(540, elHead(tLand).y + 140, 1.28), e: 'land', frames: 12, drift: DRIFT.fast }], { bg: SKY, out: { type: 'whip_v', dir: 1 } });

  // ---------- S25 — from the water under the central arch: the builder soft in front, the elephant crossing above ----------
  const tSh = at('shake') - t25, A = { cx: 540, spring: 1560, R: 470, rise: 660, deck: 600, wl: 1700, vp: [540, 1820], k: 0.8 };
  const s25 = multiKey(t25, t26, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: SKY }); clouds(c, { y0: -200, h: 700, seed: 254 }); } },
    { depth: 2.4, fn: (c, lt) => { farBank(c, { y: 1500, x0: -1800, w: 4600, seed: 255, crowdSize: 40 }); water(c, [-3000, 1690, 7000, 1400], { t: lt, seed: 256, color: RIVER2, rows: 12, light: { x: 540, w: 160 } }); } },
    { depth: 1.04, rim: { strength: 0.9 }, fn: (c, lt) => { // the procession crossing above the parapet, backlit (dark silhouettes)
        const t2 = on2(lt), es = 0.36, ex = 120 + 95 * t2, ey = A.deck - 70;
        for (let k = 0; k < 9; k++) { const x = ex + 700 + k * 110; drawPerson(c, soldierSpec(k + 3), { x, y: ey + 40, s: 0.36, turn: 0.9, walk: 0.3 * k + t2 * 0.8 }, 250 + k); c.save(); c.translate(x + 50, ey + 30); spear(c, 360, 260 + k); c.restore(); }
        drawElephant(c, { ...ELE, rider: rider(soldierSpec(2), 82) }, { x: ex, y: ey, s: es, dir: 1, walk: t2 * 95 / (strideOf('elephant') * es) }, 25);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(16,30,70,0.8)'; c.fillRect(0, 0, W, H); c.restore(); } },
    { depth: 1, fn: (c, lt) => archFace(c, lt, A) },
    { depth: 0.9, fn: (c, lt) => { water(c, [-3000, A.wl + 40, 7000, 1600], { t: lt, seed: 257, color: RIVER, rows: 18, lines: 1.6, light: { x: 540, w: 220 } });
        shape(c, [[A.cx - A.R * 0.95, A.wl + 40], [A.cx + A.R * 0.95, A.wl + 40], [A.cx + A.R * 0.7, A.wl + 260], [A.cx - A.R * 0.7, A.wl + 260]], 'rgba(8,20,50,0.55)', { line: false }); // the opening's dark reflection
        line(c, [[-3000, A.wl + 40], [4000, A.wl + 40]], { w: 2.2, seed: 258, color: '#06265e', taper: 0.01 }); } },
    { depth: 0.5, fn: (c, lt) => builderBack(c, 930, 1990, 1.0, on2(lt)) },
  ], [{ t: 0, f: frame(540, 1060, 0.86), drift: DRIFT.slow },
      { t: tSh, f: frame(540, 1000, 0.98), e: 'land', frames: 14, drift: DRIFT.slow }], { bg: SKY, out: { type: 'hard' } });
  withCam(s25, (c) => ({ ...c, aperture: 14, focus: 1 }));

  // ---------- S26 — SC15 DOUBLE_TAKE: Rival A on the bank, half-lids → blink → SNAP to disc eyes on "moves" → 8-f hold ----------
  const tSt = at('stone', 50.5) - t26, tMv = at('moves') - t26, tSnap = Math.floor(tMv * FPS / 2) * 2 / FPS, HOLD = 8 / FPS;
  const RP = { x: 540, y: 4300, s: 6.6 }, RH = headAt({ ...RP, turn: -0.12 }, rivalA);
  const lid26 = (t2) => { const f = Math.round((t2 - tSnap) * FPS); if (f >= 0) return null; if (f >= -8 && f < -6) return 0.88; if (f >= -6 && f < -4) return 1; if (f >= -4 && f < -2) return 0.86; return 0.68; };
  const s26 = multiKey(t26, t27, [
    { depth: 3.2, fn: (c, lt) => { sky(c, { rect: [-6000, -6000, 13000, 12000], color: SKY }); clouds(c, { y0: 100, h: 500, seed: 260 });
        bridge(c, { x: -1600, y: 980, w: 3800, h: 300, arches: 5, seed: 261, t: lt, detail: 0.8 });
        for (let k = 0; k < 16; k++) { const x = -1500 + k * 230 + 60 * on2(lt); drawPerson(c, soldierSpec(k), { x, y: 975, s: 0.22, turn: 0.9, walk: k * 0.3 + on2(lt) }, 262 + k); }
        water(c, [-3000, 1290, 7000, 900], { t: lt, seed: 263, color: RIVER2, rows: 10 }); } },
    { depth: 1.8, fn: (c) => { shape(c, [[-3000, 1500, 'c'], [4000, 1500, 'c'], [4000, 3200, 'c'], [-3000, 3200, 'c']], '#d87e78', { w: 2.4, seed: 264 }); crowd(c, -2400, 1760, 5600, { rows: 6, size: 96, seed: 265, haze: HAZE }); } },
    { depth: 1, rim: { strength: 0.8 }, fn: (c, lt) => { const t2 = on2(lt), snapped = t2 >= tSnap;
        drawPerson(c, rivalA, { ...RP, turn: -0.12, head: snapped ? { expr: 'shock', look: [0, 0], tilt: 0 } : { expr: 'sceptic', lid: lid26(t2), look: [-0.35, -0.2], tilt: 0.03 },
          armL: { hand: [70, 215] }, armR: { hand: [-70, 215] } }, 266); } },
  ], [{ t: 0, f: frame(RH.x, RH.y + 120, 1.0), drift: DRIFT.slow },
      { t: tSt, f: frame(RH.x - 10, RH.y + 20, 1.32), e: 'land', frames: 12, drift: DRIFT.med }], { bg: SKY, out: { type: 'whip_v', dir: -1 } });
  { const cam = s26.camera; s26.camera = (lt, d) => { const tt = lt < tSnap ? lt : lt < tSnap + HOLD ? tSnap : lt - HOLD; return { ...cam(tt, d), aperture: 12, focus: 1 }; }; } // 8-frame TRUE hold after the snap

  // ---------- S27 — SC11 TOP_DOWN: the builder in the water, ripple rings, the bridge's shadow band; he looks up, content ----------
  const tHd = at('head', 53) - t27, tDu = at('dust', 52.9) - t27, BH = { x: 540, y: 860 };
  const s27 = multiKey(t27, tEnd, [
    { depth: 1.25, fn: (c, lt) => topWater(c, lt) },
    { depth: 1.2, fn: (c) => bridgeShadow(c) },
    { depth: 1, fn: (c, lt) => { for (let k = 0; k < 4; k++) ripples(c, BH.x, BH.y + 170, 320 + k * 40, { t: lt + k * 0.4, n: 1, seed: 270 + k, squash: 0.92 }); } },
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => builderTop(c, BH, on2(lt), tDu) },
  ], [{ t: 0, f: frame(540, 980, 0.92), drift: DRIFT.slow },
      { t: tHd, f: frame(540, 900, 1.22), e: 'land', frames: 26, drift: DRIFT.slow }], { bg: RIVER, out: { type: 'whip_h', dir: 1 } });
  withCam(s27, (c, lt) => ({ ...c, roll: (c.roll || 0) + 0.02 * lt }));

  return [s20, s21, s22, s23, s24, s25, s26, s27];
}

// ---------------------------------------------------------------- S25 parts ----------------------------------------
// the central arch's face seen from the water, low: parapet + deck line, spandrel blocks, voussoir ring, the vault's
// underside (soffit) converging toward the far face, the far ring in deep shade, piers with a waterline of moss
function archFace(c, lt, { cx, spring, R, rise, deck, wl, vp, k }) {
  const stone = P.coral, jc = shade(stone, 0.55);
  const arc = (rad, rr, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * Math.PI; return [cx + Math.cos(a) * rad, spring + Math.sin(a) * rr]; });
  const toFar = ([x, y]) => [vp[0] + (x - vp[0]) * k, vp[1] + (y - vp[1]) * k];
  c.save(); c.fillStyle = stone; c.fillRect(-1600, deck - 80, 4300, wl - deck + 160); c.restore();
  const r = mulberry32(hash('arch25', 3));
  for (let y = deck + 20, i = 0; y < wl + 60; y += 66, i++) { line(c, [[-1600, y], [2700, y + (r() - 0.5) * 4]], { w: 1.6, color: jc, seed: hash(3, 'c', i), taper: 0.01 });
    for (let x = -1600 + (i % 2) * 70; x < 2700; x += 125 + r() * 50) line(c, [[x, y], [x + 2, y + 66]], { w: 1.4, color: jc, seed: hash(3, 'j', i, Math.round(x)), taper: 0.05 }); }
  c.save(); c.fillStyle = shade(stone, 0.5); for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-1600 + r() * 4300, deck + r() * (wl - deck), 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < 12; i++) crack(c, -1200 + r() * 3600, deck + 80 + r() * 700, 60 + r() * 120, { seed: hash(3, 'k', i), width: 1.8, angle: 1.1 + r() * 0.8, color: shade(stone, 0.3) });
  castShadow(c, [[cx + R, spring - 40], [cx + R + 400, spring - 40], [cx + R + 400, wl + 60], [cx + R, wl + 60]], { color: 'rgba(40,70,160,0.42)' }); // pier face turned from the sun
  castShadow(c, [[-1600, deck + 20], [2700, deck + 20], [2700, deck + 90], [-1600, deck + 70]], { color: 'rgba(40,70,160,0.4)' }); // under the deck cornice
  // cut the opening (see the far bank through it)
  const hole = [[cx - R, wl + 200], ...arc(R, rise), [cx + R, wl + 200]];
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(pathFrom(hole)); c.restore();
  // soffit: band between the near intrados and the far one (pulled toward the low vanishing point)
  const nearI = arc(R, rise), farI = nearI.map(toFar), soffit = [...nearI, ...farI.slice().reverse()];
  shape(c, soffit, P.coralLit, { w: 2.6, seed: 31, poly: true });
  for (let i = 1; i < 16; i++) line(c, [nearI[i * 2], farI[i * 2]], { w: 1.6, color: jc, seed: hash(3, 'sf', i), taper: 0.1 });
  for (let q = 1; q < 4; q++) line(c, nearI.map((p, i) => [lerp(p[0], farI[i][0], q / 4), lerp(p[1], farI[i][1], q / 4)]), { w: 1.3, color: jc, seed: hash(3, 'sr', q), taper: 0.05 });
  castShadow(c, [...nearI.slice(0, 13), ...farI.slice(0, 13).reverse()], { color: 'rgba(40,70,160,0.45)' }); // the left haunch in shade
  { const farIn = arc(R * 0.92, rise * 0.9).map(toFar); shape(c, [...farI, ...farIn.slice().reverse()], '#0b1a33', { w: 2, seed: 32, poly: true }); } // far ring: dark mass
  // voussoirs + keystone
  for (let i = 0; i <= 17; i++) { const a = Math.PI + (i / 17) * Math.PI; line(c, [[cx + Math.cos(a) * R, spring + Math.sin(a) * rise], [cx + Math.cos(a) * (R + 96), spring + Math.sin(a) * (rise + 96)]], { w: 2.2, seed: hash(3, 'vs', i), taper: 0.1 }); }
  line(c, arc(R + 96, rise + 96), { w: 2.8, seed: 33, taper: 0.03, poly: true }); line(c, nearI, { w: 3.4, seed: 34, taper: 0.03, poly: true, heavy: 1.2 });
  shape(c, [[cx - 44, spring - rise - 110], [cx + 44, spring - rise - 110], [cx + 32, spring - rise + 4], [cx - 32, spring - rise + 4]], shade(stone, 1.08), { w: 2.4, seed: 35 });
  // parapet + cornice on top
  parapet(c, -1600, deck - 90, 4300, 90, 36);
  line(c, [[-1600, deck], [2700, deck]], { w: 2.6, seed: 37, taper: 0.01 });
  // moss + wet stone at the waterline
  for (let i = 0; i < 160; i++) { const x0 = -1600 + r() * 4300; if (Math.abs(x0 - cx) < R) continue; line(c, [[x0, wl + 40], [x0 + 3, wl - 10 - r() * 50]], { w: 1.8, color: '#1d4a3a', seed: hash(3, 'ms', i), taper: 0.6 }); }
  castShadow(c, [[-1600, wl - 30], [cx - R, wl - 30], [cx - R, wl + 60], [-1600, wl + 60]], { color: 'rgba(20,60,90,0.4)' });
  castShadow(c, [[cx + R, wl - 30], [2700, wl - 30], [2700, wl + 60], [cx + R, wl + 60]], { color: 'rgba(20,60,90,0.4)' });
  void lt;
}
// the builder seen from behind, low (S25 foreground): bald crown, ash fringe, ears, thick neck, ochre shoulders
function builderBack(c, x, y, s, t2) {
  const sk = builder.skin[0], sd = builder.skin[1], robe = builder.body.robe[0];
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.06);
  const sh = shape(c, [[-560, 700], [-520, 120], [-300, -20], [-120, -60], [120, -60], [300, -20], [520, 120], [560, 700]], robe, { w: 4, seed: 280 });
  c.save(); c.clip(pathFrom(sh)); c.fillStyle = shade(robe, 0.8); c.fillRect(120, -100, 600, 900); c.restore();
  for (let k = 0; k < 5; k++) line(c, [[-380 + k * 170, 60], [-400 + k * 180, 600]], { w: 2.2, seed: hash(281, k), color: shade(robe, 0.6), taper: 0.4 });
  shape(c, [[-120, -60], [120, -60], [100, -200], [-100, -200]], sk, { w: 3, seed: 282 }); // neck
  for (const e of [-1, 1]) shape(c, ellipsePts(e * 172, -300, 40, 62, 12), sk, { w: 2.6, seed: hash(283, e) });
  const hp = shape(c, ellipsePts(0, -330, 180, 200, 22), sk, { w: 3.2, seed: 284, heavy: 1.2 });
  c.save(); c.clip(pathFrom(hp)); c.fillStyle = sd; c.beginPath(); c.ellipse(90, -300, 140, 220, 0.2, 0, 6.28); c.fill(); c.restore();
  const fr = shape(c, [[-178, -320], [-150, -200], [-60, -150], [60, -150], [150, -200], [178, -320], [120, -260], [0, -230], [-120, -260]], builder.hairColor, { w: 2.4, seed: 285 });
  hairStrokes(c, fr, [-180, -330, 360, 190], { n: 70, seed: 286, color: shade(builder.hairColor, 0.55), len: 24, width: 1.2 });
  wrinkles(c, [-90, -200, 180, 40], { rows: 2, seed: 287, width: 1.6 }); // neck folds
  c.restore(); void t2;
}

// ---------------------------------------------------------------- S27 parts ----------------------------------------
// river seen from straight above: flat blue, flow dashes drifting on 1s, pale glints, a pier footing and a moored hull
function topWater(c, lt) {
  c.fillStyle = RIVER; c.fillRect(-2000, -2000, 5000, 6000);
  const r = mulberry32(hash('tw', 7)), dk = shade(RIVER, 0.55), lt2 = shade(RIVER, 1.7);
  for (let i = 0; i < 520; i++) { const x0 = -1200 + r() * 3400, y0 = -1200 + r() * 4400, L = 30 + r() * 70, x = ((x0 + lt * 26 + 1200) % 3400) - 1200, col = r() < 0.7 ? dk : lt2;
    line(c, [[x - L / 2, y0], [x, y0 - 4], [x + L / 2, y0]], { w: 1.6 + r() * 1.2, color: col, seed: hash(7, 'd', i), taper: 0.5 }); }
  // the pier footing (left): coral blocks seen from above with a dark wet gap at the water
  const px = -620, pw = 520; shape(c, [[px - 400, -2000, 'c'], [px + pw, -2000, 'c'], [px + pw, 380], [px + pw - 120, 560], [px - 400, 560, 'c']], '#081a3a', { w: 2.6, seed: 271 });
  const pp = shape(c, [[px - 400, -2000, 'c'], [px + pw - 30, -2000, 'c'], [px + pw - 30, 350], [px + pw - 140, 510], [px - 400, 510, 'c']], P.coral, { w: 3, seed: 272, heavy: 1.2 });
  c.save(); c.clip(pathFrom(pp)); for (let y = -1990, k = 0; y < 520; y += 120, k++) { line(c, [[px - 400, y], [px + pw, y]], { w: 1.6, color: shade(P.coral, 0.55), seed: hash(273, k), taper: 0.01 });
    for (let x = px - 400 + (k % 2) * 90; x < px + pw; x += 180) line(c, [[x, y], [x, y + 120]], { w: 1.4, color: shade(P.coral, 0.55), seed: hash(274, k, x), taper: 0.05 }); }
  c.fillStyle = shade(P.coral, 0.5); for (let i = 0; i < 600; i++) { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(px - 400 + r() * (pw + 400), -2000 + r() * 2500, 1.5 + r() * 3, 1 + r() * 2, 0, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < 70; i++) { const y = -1800 + r() * 2300; line(c, [[px + pw - 30, y], [px + pw + 10 + r() * 20, y + 6]], { w: 1.8, color: '#1d4a3a', seed: hash(275, i), taper: 0.6 }); } // moss fringe
  for (let k = 0; k < 3; k++) ripples(c, px + pw + 30, 300 + k * 260, 60, { t: lt + k * 0.3, n: 1, seed: 276 + k, squash: 0.4 });
  // a moored boat (right, lower): dark hull interior = the solid ink mass
  const bx = 1050, by = 1520; castShadow(c, [[bx - 120, by - 300], [bx + 120, by - 300], [bx + 520, by + 260], [bx + 260, by + 320]], { color: 'rgba(8,24,70,0.5)' });
  shape(c, [[bx, by - 360], [bx + 140, by - 160], [bx + 150, by + 200], [bx, by + 360], [bx - 150, by + 200], [bx - 140, by - 160]], '#7a4a30', { w: 3, seed: 277 });
  shape(c, [[bx, by - 300], [bx + 110, by - 140], [bx + 118, by + 180], [bx, by + 300], [bx - 118, by + 180], [bx - 110, by - 140]], '#0b1a33', { w: 2, seed: 278 });
  for (let k = 0; k < 3; k++) shape(c, [[bx - 120, by - 120 + k * 150], [bx + 120, by - 120 + k * 150], [bx + 120, by - 90 + k * 150], [bx - 120, by - 90 + k * 150]], '#8a5a36', { w: 1.8, seed: hash(279, k) });
}
// the bridge's long shadow across the water, with lighter gaps under its arches (sun low on the left)
function bridgeShadow(c) {
  const band = new Path2D(); band.moveTo(-1500, -700); band.lineTo(2500, -380); band.lineTo(2500, 260); band.lineTo(-1500, -60); band.closePath();
  for (let k = -3; k < 4; k++) { const x = 540 + k * 620, y = -260 + (x + 1500) * 0.08; band.moveTo(x - 220, y + 330); band.ellipse(x, y + 330, 220, 260, 0.08, Math.PI, 0, false); band.closePath(); }
  c.save(); c.fillStyle = 'rgba(8,24,80,0.5)'; c.fill(band, 'evenodd'); c.restore();
}
// the builder from straight above, head tipped back to look up into the lens; arms folded over the chest
function builderTop(c, B, t2, tDust) {
  const robe = builder.body.robe, sk = builder.skin;
  // his own long flat shadow on the water, to the right
  castShadow(c, [[B.x + 120, B.y + 40], [B.x + 300, B.y + 260], [B.x + 1100, B.y + 520], [B.x + 1000, B.y + 220]], { color: 'rgba(8,24,80,0.5)' });
  // body below the shoulders: the robe disc where he stands in the water (waist ring)
  const wp = shape(c, ellipsePts(B.x, B.y + 230, 250, 210, 22), shade(robe[0], 0.82), { w: 3, seed: 290 });
  c.save(); c.clip(pathFrom(wp)); for (let k = 0; k < 8; k++) line(c, [[B.x - 220 + k * 60, B.y + 80], [B.x - 200 + k * 58, B.y + 420]], { w: 1.8, color: shade(robe[0], 0.6), seed: hash(291, k), taper: 0.4 }); c.restore();
  // waterline ring hugging the robe + darker wet band
  line(c, ellipsePts(B.x, B.y + 232, 262, 222, 26).concat([ellipsePts(B.x, B.y + 232, 262, 222, 26)[0]]), { w: 3, seed: 292, color: '#cfe6f7', taper: 0.05, poly: true });
  // shoulders (wide ellipse) with fold lines and patch seams
  const sp = shape(c, ellipsePts(B.x, B.y + 120, 330, 150, 26), robe[0], { w: 3.4, seed: 293, heavy: 1.2 });
  c.save(); c.clip(pathFrom(sp)); c.fillStyle = robe[1]; c.beginPath(); c.ellipse(B.x + 150, B.y + 170, 260, 140, 0.2, 0, 6.28); c.fill();
  for (let k = 0; k < 9; k++) line(c, [[B.x - 300 + k * 72, B.y + 40], [B.x - 280 + k * 70, B.y + 240]], { w: 1.6, color: shade(robe[0], 0.62), seed: hash(294, k), taper: 0.4 });
  const rw = mulberry32(hash('tw2', 9)); for (let i = 0; i < 70; i++) { const px = B.x - 320 + rw() * 640, py = B.y + rw() * 260; line(c, [[px, py], [px + 10, py + 2]], { w: 1.3, seed: hash(295, i), color: shade(robe[0], 0.72), taper: 0.4 }); }
  c.restore();
  // folded arms: two forearms crossing over the chest, fists tucked at the elbows
  forearm(c, B.x + 260, B.y + 140, B.x - 90, B.y + 250, { robe: robe[0], skin: sk[0], grip: 'fist', side: 1, seed: 296, w: 66, handScale: 1.5 });
  forearm(c, B.x - 260, B.y + 150, B.x + 90, B.y + 270, { robe: shade(robe[0], 0.94), skin: sk[0], grip: 'fist', side: -1, seed: 297, w: 66, handScale: 1.5 });
  // the head: face up into the lens (front view squashed a little — foreshortened by the tilt), crown toward the top
  const lu = clamp01((t2 - tDust) / (12 / FPS)), content = lu >= 1;
  c.save(); c.translate(B.x, B.y - 40); c.scale(2.3, 2.1);
  shape(c, ellipsePts(0, -18, 50, 46, 18), sk[0], { w: 2.4, seed: 298 }); // extra crown seen from above
  drawHead(c, builder, { expr: content ? 'content' : 'neutral', lid: content ? 1 : lerp(0.42, 0.75, lu), look: [0, -0.1], tilt: 0 }, 299);
  c.restore();
}
