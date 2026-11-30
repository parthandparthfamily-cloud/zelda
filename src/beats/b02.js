// b02 — ACCUSATION (7.11–17.61): S05 OTS whisper → push lands on "king" · S06 Rival A's accusation, the camera ends on
// Rival B's own purse · S07 the imagined new bridge cracks, hundreds on its deck · S08 low-angle king, punch to his eyes ·
// S09 "Execute him": smear point at the lens → whip_h.
import { multiKey, frame, DRIFT, FPS, on2, ease, families, lerp, clamp01, rackFocus, P, CLOTH, drawPerson, drawHead, drawHand, forearm, headAt, blinkLid, mouthAt,
  wall, floor, archWindow, lightShaft, castShadow, line, shape, dashed, shade, flame, sky, moon, water, ripples, skyline, houses, treeClump, mixHex, crack,
  ellipsePts, pathFrom, smooth, hairStrokes, glint, dayLight, applyMultiply, mulberry32, hash, rand01, INK, W, H } from '../kit.js';
import { king, rivalA, rivalB } from '../cast.js';
import { purse, bridge, bank } from '../props.js';

// ---- the king's hall (S05, S08, S09, S10–S15 reuse it) ----
export function hallBack(c, lt, { seed = 100, windows = [[90, 420], [770, 420]], glow = 1 } = {}) {
  wall(c, [-1800, -1400, 4700, 3600], { seed, color: P.wall, block: 120, cracks: 0.5 });
  for (const [x, y] of windows) { archWindow(c, x, y, 220, 420, { glow, seed: seed + x }); }
  for (const [x, y] of windows) lightShaft(c, x + 110, y + 200, 260, 1700, { angle: 0.42, alpha: 0.22 * glow });
  for (const [tx, sd] of [[-500, 1], [520, 2], [1580, 3]]) { line(c, [[tx, 1080], [tx, 990]], { w: 4, seed: seed + 40 + sd, color: '#3a2416' }); flame(c, tx, 985, 30, lt, { seed: seed + sd }); }
}
export function hallFloor(c, { seed = 110 } = {}) {
  floor(c, [-1800, 1560, 4700, 1800], { color: '#c8606e', cracks: 14, pebbles: 0, seed });
  for (let k = 0; k < 9; k++) line(c, [[-1800, 1600 + k * k * 22], [2900, 1600 + k * k * 22]], { w: 1.6, seed: seed + k, color: '#8a3a4e', taper: 0.01 }); // floor slab joints in perspective
  for (let k = -12; k < 14; k++) line(c, [[540 + k * 120, 1560], [540 + k * 420, 3400]], { w: 1.4, seed: seed + 50 + k, color: '#8a3a4e', taper: 0.01 });
  castShadow(c, [[-200, 1560], [300, 1560], [1600, 3400], [600, 3400]], { color: 'rgba(30,60,150,0.55)' }); // window light & shade bands
}


// ---------- S06: a cheap grey stone that crumbles (origin = centre) ----------
const STONE = '#9a9cab';
function cheapStone(c, x, y, r, seed) {
  const rr = mulberry32(hash('cheap', seed)), pts = [];
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + rr() * 0.3, d = r * (0.78 + rr() * 0.3); pts.push(rr() < 0.45 ? [x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.86, 'c'] : [x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.86]); }
  const sp = shape(c, pts, STONE, { w: 2.6, seed: hash(seed, 'st'), heavy: 1.1 });
  c.save(); c.clip(pathFrom(sp));
  c.fillStyle = shade(STONE, 0.76); c.beginPath(); c.moveTo(x + r * 0.2, y - r * 1.2); c.lineTo(x + r * 1.5, y - r * 0.4); c.lineTo(x + r * 1.5, y + r * 1.2); c.lineTo(x - r * 1.4, y + r * 1.2); c.lineTo(x - r * 0.9, y + r * 0.45); c.closePath(); c.fill(); // shade side
  c.fillStyle = shade(STONE, 0.45); for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse(x + (rr() - 0.5) * r * 2.2, y + (rr() - 0.5) * r * 1.8, 1.5 + rr() * 3.5, 1 + rr() * 2.2, rr() * 3, 0, 6.28); c.fill(); } // pits
  c.restore();
  for (let i = 0; i < 3; i++) crack(c, x - r * 0.5 + rr() * r, y - r * 0.5 + rr() * r * 0.6, r * (0.6 + rr() * 0.5), { seed: hash(seed, 'sc', i), width: 1.6, angle: 0.6 + rr() * 1.2 });
  for (let i = 0; i < 4; i++) { const a = rr() * 6.28; line(c, [[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.6]], { w: 1.2, seed: hash(seed, 'fc', i), taper: 0.5, color: shade(STONE, 0.5) }); } // facet edges
}
// crumbs dropping from (x,y): closed-form fall from staggered release times (t on 2s)
function crumbs(c, x, y, w, t, t0, seed, n = 12) {
  for (let k = 0; k < n; k++) { const ts = t0 + k * 0.075 + rand01(seed, 'ct', k) * 0.05; if (t < ts) continue;
    const dt = t - ts, px = x + (rand01(seed, 'cx', k) - 0.5) * w + (rand01(seed, 'cv', k) - 0.5) * 60 * dt, py = y + 0.5 * 2600 * dt * dt, s = 4 + rand01(seed, 'cs', k) * 7;
    if (py > y + 1500) continue;
    shape(c, ellipsePts(px, py, s, s * 0.8, 7, k), k % 3 ? STONE : shade(STONE, 0.75), { w: 1.4, seed: hash(seed, 'cr', k), gaps: 0 }); }
}

// ---------- S07: tiny townsfolk on the new bridge's deck; faces turn down when down(rnd) → 1 ----------
const FOLK = [P.redOrange, P.mustard, P.teal, P.slate, P.orange, P.paleRose, P.ochre, P.lilac, P.tealDark, P.coral];
function townsfolk(c, x, y, w, { rows = 4, size = 80, seed = 5, down = () => 0, haze = P.wall, t = 0 } = {}) {
  const r = mulberry32(hash('folk', seed));
  for (let row = rows - 1; row >= 0; row--) {
    const s = size * (1 - row * 0.08), yy = y - row * s * 0.4, n = Math.round(w / (s * 0.44)), fade = Math.min(0.5, row * 0.1);
    for (let i = 0; i < n; i++) {
      const R = Array.from({ length: 10 }, () => r()); // fixed draw count per figure (state-free across frames)
      const xx = x + (i + R[0] * 0.8) * (w / n), hh = s * (0.82 + R[1] * 0.4), sw = s * (0.19 + R[2] * 0.1), col = mixHex(FOLK[Math.floor(R[3] * FOLK.length)], haze, fade);
      const dn = down(R[4]), bob = dn * s * 0.05;
      shape(c, [[xx - sw, yy + hh * 0.25], [xx - sw * 0.9, yy - hh * 0.4], [xx - sw * 0.4, yy - hh * 0.52], [xx + sw * 0.4, yy - hh * 0.52], [xx + sw * 0.9, yy - hh * 0.4], [xx + sw, yy + hh * 0.25]], col, { w: 1.8, seed: hash(seed, row, i), gaps: 0.1 });
      line(c, [[xx - sw * 0.2, yy - hh * 0.4], [xx - sw * 0.3, yy + hh * 0.2]], { w: 1.2, seed: hash(seed, 'cf', row, i), color: shade(col, 0.65) });
      if (R[5] < 0.14 && dn < 0.5) { const wv = Math.sin(t * 9 + i) * s * 0.06; line(c, [[xx + sw * 0.7, yy - hh * 0.42], [xx + sw * 1.1 + wv, yy - hh * 0.75], [xx + sw * 1.0 + wv, yy - hh * 0.98]], { w: 2.2, seed: hash(seed, 'arm', row, i), color: shade(col, 0.8) }); } // a waving arm
      const hx = xx, hy = yy - hh * 0.64 + bob, sk = mixHex(R[6] < 0.7 ? P.rose : P.peach, haze, fade);
      shape(c, ellipsePts(hx, hy, s * 0.1, s * 0.12, 10), sk, { w: 1.6, seed: hash(seed, 'h', row, i) });
      const ey = hy - s * 0.025 + dn * s * 0.05; c.fillStyle = INK; // eyes: up at the sky → down at the deck
      c.fillRect(hx - s * 0.045, ey, s * 0.028, s * 0.028); c.fillRect(hx + s * 0.02, ey, s * 0.028, s * 0.028);
      if (dn > 0.5 && row < 3) line(c, [[hx - s * 0.035, hy + s * 0.085], [hx, hy + s * 0.07], [hx + s * 0.035, hy + s * 0.085]], { w: 1.1, seed: hash(seed, 'fr', row, i), taper: 0.3 });
      const hc = mixHex(FOLK[Math.floor(R[7] * FOLK.length)], haze, fade);
      if (R[8] < 0.3) shape(c, [[hx - s * 0.1, hy - hh * 0.08], [hx + (dn * 0.04 - 0.01) * s, hy - hh * (0.36 + R[9] * 0.3)], [hx + s * 0.1, hy - hh * 0.08]], hc, { w: 1.4, seed: hash(seed, 'hat', row, i) });
      else if (R[8] < 0.6) shape(c, ellipsePts(hx, hy - hh * 0.12, s * 0.12, s * 0.07, 10), mixHex(P.bone, haze, fade), { w: 1.4, seed: hash(seed, 'tb', row, i) });
      else if (R[8] < 0.78) shape(c, ellipsePts(hx, hy - hh * 0.09, s * 0.11, s * 0.06, 10), INK, { line: false });
    }
  }
}
// timber scaffold tower: poles, ledgers, X braces, lashings, one plank platform
function scaffold(c, x0, x1, yTop, yBot, seed) {
  const wood = '#8a5a36', poles = [x0, (x0 + x1) / 2, x1];
  for (const [k, px] of poles.entries()) line(c, [[px, yBot], [px + (k - 1) * 6, yTop - k * 30]], { w: 6, seed: hash(seed, 'p', k), color: wood, taper: 0.02 });
  for (let y = yBot - 120, k = 0; y > yTop + 40; y -= 170, k++) {
    line(c, [[x0 - 30, y], [x1 + 30, y + 6]], { w: 4.5, seed: hash(seed, 'l', k), color: wood, taper: 0.03 });
    const [a, b] = k % 2 ? [x0, (x0 + x1) / 2] : [(x0 + x1) / 2, x1]; line(c, [[a, y], [b, y - 170]], { w: 3.4, seed: hash(seed, 'br', k), color: '#7a4a2c', taper: 0.04 });
    for (const px of poles) for (let q = 0; q < 3; q++) line(c, [[px - 9, y - 8 + q * 6], [px + 9, y - 4 + q * 6]], { w: 1.4, seed: hash(seed, 'ls', k, px, q), color: '#c9a46a' });
  }
  const py = yTop + 180; shape(c, [[x0 - 50, py, 'c'], [x1 + 50, py, 'c'], [x1 + 50, py + 24, 'c'], [x0 - 50, py + 24, 'c']], '#a8744a', { w: 2.4, seed: hash(seed, 'pl') });
  for (let k = 0; k < 4; k++) line(c, [[x0 - 40 + k * 70, py + 6], [x0 + 20 + k * 70, py + 18]], { w: 1.1, seed: hash(seed, 'gr', k), color: '#6a4026' });
}

// ---------- S08/S09: the king's throne (original design: tall pointed back, carved mustard frame, maroon velvet,
// a carved sun disc behind the head, finials; scroll-ended armrests). Low angle → the back tapers toward the top. ----------
const TH = { cx: 540, yb: 1760, w: 680, top: 700, sunY: 1110 };
function throneBack(c, seed = 800) {
  const { cx, yb, w, top, sunY } = TH, gold = P.mustard, vel = P.maroon;
  const half = (k) => [[cx - w / 2, yb + 200, 'c'], [cx - w * 0.43, top + 360, 'c'], [cx - w * 0.36, top + 200], [cx - w * 0.14, top + 95], [cx, top, 'c']];
  const out = half(); const pts = [...out, ...out.slice(0, -1).reverse().map(([x, y, q]) => [2 * cx - x, y, q])];
  const fp = shape(c, pts, gold, { w: 3.4, seed: hash(seed, 'fr'), heavy: 1.2 });
  c.save(); c.clip(pathFrom(fp)); c.fillStyle = shade(gold, 0.84); c.fillRect(cx + w * 0.3, top - 50, w, 2000); c.restore(); // shade side of the frame
  const inset = (k) => pts.map(([x, y, q]) => [cx + (x - cx) * k, top + 120 + (y - top) * (1 - 120 / (yb + 200 - top)) , q]);
  const ip = shape(c, inset(0.8), vel, { w: 2.6, seed: hash(seed, 'in') });
  line(c, inset(0.9), { w: 1.4, seed: hash(seed, 'gv'), color: shade(gold, 0.55), taper: 0.02 }); // carved groove
  const rr = mulberry32(hash('throne', seed));
  c.save(); c.clip(pathFrom(fp)); c.fillStyle = shade(gold, 0.55); // wood grain + speckle on the gilt frame
  for (let i = 0; i < 120; i++) { c.beginPath(); c.ellipse(cx - w / 2 + rr() * w, top + rr() * (yb - top + 200), 1.5 + rr() * 2.5, 1 + rr() * 1.5, rr() * 3, 0, 6.28); c.fill(); }
  for (let i = 0; i < 40; i++) { const px = cx - w / 2 + rr() * w, py = top + 100 + rr() * (yb - top); line(c, [[px, py], [px + (rr() - 0.5) * 6, py + 30 + rr() * 50]], { w: 1.2, seed: hash(seed, 'g', i), color: shade(gold, 0.5), taper: 0.5 }); }
  c.restore();
  c.save(); c.clip(pathFrom(ip)); // velvet pleats + a hard blue cast shadow of the king on the right
  for (let i = 0; i < 16; i++) { const px = cx - w * 0.4 + i * w * 0.053; line(c, [[px, top + 150], [px + (rr() - 0.5) * 10, yb + 200]], { w: 1.8, seed: hash(seed, 'pl', i), color: shade(vel, 0.62), taper: 0.1 }); }
  for (let i = 0; i < 70; i++) { c.fillStyle = shade(vel, 0.6); c.beginPath(); c.ellipse(cx - w * 0.4 + rr() * w * 0.8, top + 150 + rr() * (yb - top), 1.6, 1.2, 0, 0, 6.28); c.fill(); }
  c.fillStyle = 'rgba(25,40,120,0.5)'; c.beginPath(); c.moveTo(cx + 70, sunY + 150); c.lineTo(cx + w * 0.42, sunY + 60); c.lineTo(cx + w * 0.42, yb + 220); c.lineTo(cx + 110, yb + 220); c.closePath(); c.fill();
  c.restore();
  // carved sun disc behind the head: rays + disc + petal ring
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2 - Math.PI / 2, a0 = a - 0.09, a1 = a + 0.09, R0 = 150, R1 = k % 2 ? 228 : 262;
    shape(c, [[TH.cx + Math.cos(a0) * R0, sunY + Math.sin(a0) * R0, 'c'], [TH.cx + Math.cos(a) * R1, sunY + Math.sin(a) * R1, 'c'], [TH.cx + Math.cos(a1) * R0, sunY + Math.sin(a1) * R0, 'c']], k % 2 ? P.gold : gold, { w: 2, seed: hash(seed, 'ray', k) }); }
  shape(c, ellipsePts(cx, sunY, 160, 160, 24), shade(gold, 0.92), { w: 2.8, seed: hash(seed, 'disc') });
  dashed(c, ellipsePts(cx, sunY, 132, 132, 30).concat([ellipsePts(cx, sunY, 132, 132, 30)[0]]), { seed: hash(seed, 'dr'), w: 1.4, on: 0.03, off: 0.02 });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; line(c, [[cx + Math.cos(a) * 140, sunY + Math.sin(a) * 140], [cx + Math.cos(a) * 156, sunY + Math.sin(a) * 156]], { w: 1.6, seed: hash(seed, 'pt', k), color: shade(gold, 0.5) }); }
  // finials + gems
  for (const [fx, fy, fr] of [[cx, top - 26, 36], [cx - w * 0.43, top + 330, 30], [cx + w * 0.43, top + 330, 30]]) {
    shape(c, ellipsePts(fx, fy, fr, fr, 14), gold, { w: 2.6, seed: hash(seed, 'fn', fx) }); shape(c, ellipsePts(fx - fr * 0.1, fy, fr * 0.42, fr * 0.5, 10), '#2f6fb0', { w: 1.6, seed: hash(seed, 'gm', fx) });
    line(c, [[fx - fr * 0.3, fy - fr * 0.25], [fx - fr * 0.15, fy - fr * 0.35]], { w: 1.2, seed: hash(seed, 'gh', fx), color: '#cfe6f7' }); }
  for (let k = 0; k < 6; k++) { const a = Math.PI * (0.62 + k * 0.035), y0 = top + 150 + k * 90; for (const sd of [-1, 1]) shape(c, ellipsePts(cx + sd * w * (0.41 - k * 0.002), y0 + 260, 9, 9, 8), P.redOrange, { w: 1.4, seed: hash(seed, 'stud', k, sd) }); }
}
function armrests(c, seed = 820) {
  const { cx } = TH, y0 = 1800, gold = P.mustard;
  for (const sd of [-1, 1]) {
    const xi = cx + sd * 205, xo = cx + sd * 322;
    shape(c, [[xi, y0 + 10, 'c'], [xo, y0 + 10, 'c'], [xo + sd * 10, y0 + 900, 'c'], [xi, y0 + 900, 'c']], gold, { w: 3, seed: hash(seed, 'p', sd), heavy: 1.2 });
    shape(c, [[xi + sd * 26, y0 + 120, 'c'], [xo - sd * 24, y0 + 120, 'c'], [xo - sd * 22, y0 + 900, 'c'], [xi + sd * 26, y0 + 900, 'c']], P.maroon, { w: 2, seed: hash(seed, 'r', sd) });
    shape(c, [[xi - sd * 6, y0 - 34], [xo + sd * 14, y0 - 40], [xo + sd * 22, y0 + 6], [xi - sd * 6, y0 + 16]], P.redOrange, { w: 2.4, seed: hash(seed, 'cu', sd) }); // cushion
    for (let k = 0; k < 3; k++) line(c, [[xi + sd * (20 + k * 30), y0 - 28], [xi + sd * (26 + k * 30), y0 + 6]], { w: 1.3, seed: hash(seed, 'cf', sd, k), color: '#b83a26' });
    const vx = (xi + xo) / 2, vy = y0 + 70; // front scroll volute
    shape(c, ellipsePts(vx, vy, 50, 46, 16), gold, { w: 2.6, seed: hash(seed, 'v', sd) });
    line(c, Array.from({ length: 30 }, (_, k) => { const a = k * 0.42, rr = 40 * (1 - k / 32); return [vx + Math.cos(a) * rr * sd, vy + Math.sin(a) * rr * 0.92]; }), { w: 2, seed: hash(seed, 'sp', sd), taper: 0.2 });
    for (let k = 0; k < 6; k++) line(c, [[xi + sd * 12, y0 + 180 + k * 110], [xi + sd * 14, y0 + 240 + k * 110]], { w: 1.3, seed: hash(seed, 'g', sd, k), color: shade(gold, 0.55) });
  }
}
// the king's lap seen from below: knees toward the lens, red robe, a hanging mustard stole with dashed borders
function lap(c, seed = 840) {
  const cx = TH.cx, y0 = 1690, red = P.redOrange, rd = '#b83a26';
  const lp = shape(c, [[cx - 200, y0 - 20], [cx + 200, y0 - 20], [cx + 215, y0 + 140], [cx + 240, y0 + 330], [cx + 236, y0 + 1000, 'c'], [cx - 236, y0 + 1000, 'c'], [cx - 240, y0 + 330], [cx - 215, y0 + 140]], red, { w: 3.2, seed: hash(seed, 'l'), heavy: 1.2 });
  c.save(); c.clip(pathFrom(lp)); c.fillStyle = rd;
  c.beginPath(); c.moveTo(cx - 40, y0 + 80); c.quadraticCurveTo(cx, y0 + 260, cx - 30, y0 + 1000); c.lineTo(cx + 60, y0 + 1000); c.quadraticCurveTo(cx + 40, y0 + 260, cx + 40, y0 + 80); c.closePath(); c.fill(); // valley between the knees
  c.fillStyle = shade(red, 0.86); c.beginPath(); c.ellipse(cx + 180, y0 + 520, 120, 420, 0.05, 0, 6.28); c.fill(); // shade side
  const rw = mulberry32(hash('lapweave', seed)); for (let i = 0; i < 150; i++) { const px = cx - 240 + rw() * 480, py = y0 + rw() * 1000; line(c, [[px, py], [px + 10 + rw() * 10, py + (rw() - 0.5) * 4]], { w: 1.4, seed: hash(seed, 'wv', i), color: rd, taper: 0.4, minPx: 1.8 }); }
  for (let k = 0; k < 9; k++) { const px = cx - 220 + rw() * 440, py = y0 + 420 + rw() * 500; line(c, [[px, py], [px + (rw() - 0.5) * 30, py + 120 + rw() * 160], [px + (rw() - 0.5) * 40, py + 260 + rw() * 200]], { w: 1.8, seed: hash(seed, 'sh', k), color: rd, taper: 0.4 }); } // shin folds
  c.restore();
  for (const sd of [-1, 1]) { line(c, ellipsePts(cx + sd * 120, y0 + 300, 122, 110, 20).slice(10, 21), { w: 2.4, seed: hash(seed, 'kn', sd), taper: 0.3 }); // knee domes
    for (let k = 0; k < 4; k++) line(c, [[cx + sd * (60 + k * 40), y0 + 60 + k * 20], [cx + sd * (80 + k * 50), y0 + 180 + k * 30], [cx + sd * (70 + k * 55), y0 + 260 + k * 40]], { w: 1.6, seed: hash(seed, 'tf', sd, k), taper: 0.4, color: rd }); }
  const sp = shape(c, [[cx - 46, y0 - 30, 'c'], [cx + 46, y0 - 30, 'c'], [cx + 58, y0 + 1000, 'c'], [cx - 52, y0 + 1000, 'c']], P.mustard, { w: 2.4, seed: hash(seed, 'stole') });
  for (const sd of [-1, 1]) dashed(c, [[cx + sd * 34, y0 - 20], [cx + sd * 42, y0 + 990]], { seed: hash(seed, 'sd', sd), w: 1.2, on: 0.012, off: 0.01 });
  for (let k = 0; k < 6; k++) { const y = y0 + 60 + k * 150; shape(c, [[cx, y - 30], [cx + 22, y], [cx, y + 30], [cx - 22, y]], P.redOrange, { w: 1.6, seed: hash(seed, 'dm', k) });
    for (const sd of [-1, 1]) for (let q = 0; q < 3; q++) line(c, [[cx + sd * 10, y + 40 + q * 22], [cx + sd * 26, y + 50 + q * 22]], { w: 1.2, seed: hash(seed, 'em', k, sd, q), color: '#b8902a', taper: 0.4 }); } // embroidery ticks
  shape(c, [[cx - 215, y0 - 52], [cx + 215, y0 - 52], [cx + 220, y0 + 2], [cx - 220, y0 + 2]], P.mustard, { w: 2.6, seed: hash(seed, 'belt') }); // waist band covers the seam
  for (let k = 0; k < 2; k++) dashed(c, [[cx - 205, y0 - 40 + k * 26], [cx + 205, y0 - 40 + k * 26]], { seed: hash(seed, 'bd', k), w: 1.1, on: 0.02, off: 0.015 });
  shape(c, ellipsePts(cx, y0 - 25, 26, 22, 12), '#2f6fb0', { w: 2, seed: hash(seed, 'bg') });
}
// a foreshortened hand pointing AT the lens: fist seen from the front, index finger toward the viewer (local units)
function pointAtLens(c, x, y, sc, ang, skin, seed) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc); const sd = shade(skin, 0.84);
  shape(c, [[-44, -34], [40, -38], [50, 4], [42, 44], [-30, 50], [-50, 12]], skin, { w: 2.6, seed: hash(seed, 'fist'), heavy: 1 });
  for (let k = 0; k < 3; k++) { const yy = 2 + k * 15; shape(c, [[-6 + k * 4, yy], [40 - k * 3, yy - 2], [44 - k * 4, yy + 12], [-2 + k * 4, yy + 15]], k ? sd : skin, { w: 1.8, seed: hash(seed, 'cf', k) }); } // curled fingers
  shape(c, [[-2, 10], [-12, 34], [-6, 48], [10, 44]], sd, { line: false });
  shape(c, [[18, -24], [52, -12], [56, 8], [30, 4]], skin, { w: 2.2, seed: hash(seed, 'th') }); // thumb over the curl
  shape(c, ellipsePts(46, -2, 6, 5, 8), '#f3b4b0', { w: 1, seed: hash(seed, 'tn') });
  shape(c, ellipsePts(18, 13, 9, 6, 10), P.mustard, { w: 1.8, seed: hash(seed, 'ring') }); c.fillStyle = INK; c.fillRect(16, 11, 4, 4);
  // index finger coming at us: a short fat tube, fingertip pad toward the lens, two crease rings
  shape(c, [[-46, -2], [-12, -10], [-6, 26], [-20, 56], [-48, 54], [-60, 22]], skin, { w: 2.4, seed: hash(seed, 'ix'), heavy: 1 });
  for (let k = 0; k < 2; k++) line(c, [[-54 + k * 3, 14 + k * 14], [-30, 18 + k * 16], [-10 + k * 2, 10 + k * 14]], { w: 1.4, seed: hash(seed, 'xc', k), taper: 0.4 });
  shape(c, ellipsePts(-32, 44, 18, 15, 14), shade(skin, 1.07), { w: 2.2, seed: hash(seed, 'pad') });
  line(c, [[-40, 40], [-32, 36], [-24, 40]], { w: 1.1, seed: hash(seed, 'pl'), taper: 0.4 });
  for (let k = 0; k < 3; k++) line(c, [[-30 + k * 16, -30], [-26 + k * 18, -8]], { w: 1.2, seed: hash(seed, 'td', k), taper: 0.5 }); // tendons on the back of the hand
  c.restore();
}

export function beat(words, { at, cut, q }) {
  const c5 = cut('But'), c6 = cut('He', 9.4);
  const RA = { x: 300, y: 1800, s: 1.3 }, RB = { x: 700, y: 1830, s: 1.34 };
  const HA = headAt(RA, rivalA), HB = headAt(RB, rivalB);
  const tRiv = at('rivals'), tWh = at('whisper'), tKing = at('king', 8);

  // ---------- S05 — OTS: the king's blurred crown + fur shoulder in the foreground; the rivals lean in and whisper ----------
  const s05 = multiKey(c5, c6, [
    { depth: 1.35, fn: (c, lt) => hallBack(c, lt) },
    { depth: 1.15, fn: (c) => hallFloor(c) },
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => {
        const t2 = on2(lt), w = Math.min(1, Math.max(0, (t2 - (tWh - c5) + 0.3) / 0.4)), lean = ease.move(w) * 0.05; // both lean toward the king's ear as the whisper starts
        const speakA = [[tWh - c5, tWh - c5 + 0.35]], speakB = [[tKing - c5 - 0.25, tKing - c5 + 0.2]];
        castShadow(c, [[RA.x - 100, RA.y], [RB.x + 140, RB.y], [RB.x + 600, RB.y + 260], [RA.x + 200, RA.y + 300]], { color: 'rgba(30,60,150,0.6)' });
        drawPerson(c, rivalA, { ...RA, lean, turn: 0.55, head: { expr: 'smug', look: [0.9, -0.2], lid: blinkLid(t2, [0.3]) ?? 0.62, mouth: mouthAt(lt, speakA, 'smile', 5) },
          armR: { hand: [-45 + (1 - w) * 30, -62 + (1 - w) * 200], grip: 'relaxed', bend: 1 }, armL: { hand: [70, 215], grip: 'relaxed', ring: true } }, 51); // hand rises to shield the whisper
        drawPerson(c, rivalB, { ...RB, lean: lean * 0.8, turn: 0.45, head: { expr: 'grin', look: [w > 0.5 ? 0.9 : -0.6, -0.2], mouth: mouthAt(lt, speakB, 'grin', 6) },
          armR: { hand: [-40 + (1 - w) * 30, -55 + (1 - w) * 200], grip: 'relaxed', bend: 1 }, armL: { hand: [60, 200], grip: 'relaxed', ring: true } }, 52);
        c.save(); c.translate(RB.x + 95 * RB.s, RB.y - 255 * RB.s); purse(c, 0.9, 53); c.restore();
      } },
    { depth: 0.7, fn: (c, lt) => { // the king in near-profile, huge and soft in the foreground right (OTS)
        drawPerson(c, king, { x: 990, y: 2194, s: 1.45, turn: -0.95, head: { expr: 'sceptic', look: [-1, 0], lid: blinkLid(on2(lt), [1.3]) ?? 0.5 }, armL: { hand: [60, 240] }, armR: { hand: [40, 240] } }, 58);
      } },
  ], [{ t: 0, f: frame((HA.x + HB.x) / 2 + 40, HA.y + 260, 1.3), drift: DRIFT.fast, },
      { t: tKing - c5 + 0.1, f: frame(640, HA.y + 300, 1.45), e: 'land', frames: 18, drift: DRIFT.med }], { bg: P.wall, out: { type: 'hard' } });
  const cam5 = s05.camera; const tk = tKing - c5;
  s05.camera = (lt, dur) => ({ ...cam5(lt, dur), aperture: 15, focus: 1 }); // OTS: the king stays soft in the foreground (DOF); the push lands on "king"

  // camera helper: a framing that puts world point (wx, wy) at screen (sx, sy) for a depth-1 layer
  const put = (wx, wy, z, sx = 540, sy = 960) => frame(wx + (540 - sx) / z, wy + (960 - sy) / z, z);
  const c7 = cut('The', 12), c8 = cut('The', 15.2), c9 = cut('Execute');

  // ---------- S06 — Rival A's CU accusing (mouth flaps on 2s); on "stone" his fingers rise into frame holding a crumbling
  // grey stone; on "gold" the camera travels to Rival B's OWN purse and it glints (the camera accuses the accuser) ----------
  const RA6 = { x: 430, y: 2200, s: 1.65, turn: 0.15 }, RB6 = { x: 905, y: 2240, s: 1.65, turn: -0.35 };
  const HA6 = headAt(RA6, rivalA), HB6 = headAt(RB6, rivalB);
  const tSt = at('stone', 10) - c6, tGd = at('gold', 11) - c6;
  const spk6 = words.filter((w) => w.start >= c6 - 1e-6 && w.start < c7).map((w) => [w.start - c6, w.end - c6]);
  const PS6 = 1.5, PU = { x: RB6.x + 86 * RB6.s, y: RB6.y - 255 * RB6.s }; // purse tie (same belt spot as S05)
  const fA = put(HA6.x + 10, HA6.y, 3.4, 540, 0.36 * H), fP = put(PU.x, PU.y + 60 * PS6, 2.0, 600, 1250);
  const HD6 = 0.9; // the stone hand rides a nearer plane
  const handAt = (lt) => { // wrist world position on the hand's plane (depth 0.9): rises 6 f on an ease-out arc, lands on "stone"
    const ex = 540 + (fA.x - 540) / HD6, ey = 960 + (fA.y - 960) / HD6, z = Math.pow(fA.zoom, 1 / HD6);
    const end = [ex + (805 - 540) / z, ey + (1430 - 960) / z], start = [end[0] + 50, end[1] + 300];
    const u = ease.land(clamp01((lt - (tSt - 6 / FPS)) / (6 / FPS))), bow = Math.sin(Math.PI * u) * 0.14 * 300;
    return [lerp(start[0], end[0], u) + bow, lerp(start[1], end[1], u), u];
  };
  const s06 = multiKey(c6, c7, [
    { depth: 1.35, fn: (c, lt) => hallBack(c, lt, { seed: 130, windows: [[120, 780], [980, 820]] }) },
    { depth: 1.15, fn: (c) => hallFloor(c, { seed: 131 }) },
    { depth: 1, rim: { strength: 0.75 }, fn: (c, lt) => {
        const t2 = on2(lt), busted = t2 >= tGd + 0.2; // B's eyes slide to the lens a beat after the purse is caught
        drawPerson(c, rivalB, { ...RB6, head: { expr: 'grin', look: busted ? [0.15, 0.25] : [-0.8, 0.1], lid: blinkLid(t2, [0.9]) ?? (busted ? 0.42 : 0.6), mouth: 'grin' },
          armL: { hand: [60, 205], grip: 'relaxed', ring: true }, armR: { hand: [60, 150], grip: 'relaxed' } }, 61);
        c.save(); c.translate(PU.x, PU.y); purse(c, PS6, 63); c.restore();
        line(c, [[PU.x - 6 * PS6, PU.y + 2], [PU.x - 30 * PS6, PU.y - 16 * PS6]], { w: 2.4, seed: 64, color: '#7a4a24' }); // tie looped over the sash
        glint(c, PU.x + 4 * PS6, PU.y - 10 * PS6, 30, (lt - (tGd - 3 / FPS)) / (10 / FPS));
        const nod = spk6.some(([a, b]) => t2 >= a && t2 < b) ? Math.sin(Math.floor(t2 * 12) * 2.1) * 0.035 : 0; // head bobs on 2s while he speaks
        drawPerson(c, rivalA, { ...RA6, head: { expr: 'sceptic', tilt: nod, look: [-0.1, 0.05], lid: blinkLid(t2, [0.06, 1.9]) ?? 0.55, mouth: mouthAt(lt, spk6, 'closed', 7) },
          armL: { hand: [70, 215], grip: 'relaxed', ring: true }, armR: { hand: [-60, 215], grip: 'relaxed' } }, 62);
      } },
    { depth: HD6, rim: { strength: 0.6 }, fn: (c, lt) => { // the stone hand (fast gesture → 1s)
        const [wx, wy, u] = handAt(lt); if (u <= 0) return;
        const t2 = on2(lt), x0 = wx + 70, y0 = wy + 330, L = Math.hypot(wx - x0, wy - y0), dx = (wx - x0) / L, dy = (wy - y0) / L, sx = wx + dx * 92, sy = wy + dy * 92, sk = rivalA.skin[0];
        forearm(c, x0, y0, wx, wy, { robe: P.paleRose, skin: sk, grip: 'fist', ring: true, side: -1, seed: 65, w: 40, handScale: 1.3 });
        if (u > 0.5) crumbs(c, sx, sy + 30, 70, t2, tSt + 0.02, 66, 14);
        cheapStone(c, sx, sy, 34, 67);
        shape(c, [[sx - 52, sy + 34], [sx - 30, sy + 4], [sx - 12, sy + 10], [sx - 22, sy + 40], [sx - 40, sy + 56]], sk, { w: 2.2, seed: 68 }); // thumb over the stone
        shape(c, ellipsePts(sx - 24, sy + 14, 6, 8, 8, 0.6), '#f3b4b0', { w: 1, seed: 69 });
        for (const k of [0, 1, 2]) shape(c, ellipsePts(sx + 14 + k * 16, sy + 36 - k * 4, 10, 12, 10), sk, { w: 1.8, seed: hash(70, k) }); // fingertips curled round the back
      } },
  ], [{ t: 0, f: { ...fA, zoom: fA.zoom * 0.9 }, drift: DRIFT.med },
      { t: tGd, f: fP, e: 'move', frames: 14, drift: DRIFT.fast }], { bg: P.wall, out: { type: 'whip_h', dir: 1 } });
  { const cam = s06.camera; s06.camera = (lt, d) => ({ ...cam(lt, d), aperture: 12, focus: 1 }); }

  // ---------- S07 — the imagined NEW bridge (pale fresh stone, scaffold) packed with townsfolk; dusk-warm light (imagined).
  // Punch to the crack landing on "collapse"; pull reveal of the crowd landing on "hundreds"; faces turn down on "die". ----------
  const tCol = at('collapse') - c7, tHun = at('hundreds') - c7, tDie = at('die') - c7;
  const BR = { x: -1234, y: 1000, w: 2900, h: 460, arches: 4, seed: 700 }, CRK = [330, 1112];
  const crackU = (t2) => clamp01((t2 - (tCol + 0.3 - 10 / FPS)) / (10 / FPS));
  const crackPts = (() => { const rr = mulberry32(hash(BR.seed, 'bigcrack')); let px = CRK[0], py = CRK[1]; const p = [[px, py]]; for (let k = 0; k < 14; k++) { px += 22 + rr() * 26; py += (rr() - 0.35) * 40; p.push([px, py]); } return p; })();
  const dusk = (() => { const m = dayLight(0.22).mul.slice(4, -1).split(',').map(Number); return 'rgb(' + m.map((v) => Math.round(v + (255 - v) * 0.3)).join(',') + ')'; })();
  const s07 = multiKey(c7, c8, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-5000, -5000, 11000, 9000] }); moon(c, 880, 300, 66, { seed: 71 }); } },
    { depth: 2.4, fn: (c) => { // far bank: hills, a town, trees
        for (let k = 0; k < 2; k++) shape(c, [[-2600, 700 - k * 60], [-1200, 600 - k * 70], [100, 680 - k * 40], [900, 590 - k * 80], [2000, 660 - k * 50], [3400, 610], [3400, 2600], [-2600, 2600]], mixHex('#2e5aa8', '#6f8fd0', 0.45 - k * 0.25), { w: 2, seed: 72 + k });
        skyline(c, 620, 470, 420, 150, { seed: 74, towers: 2, color: P.wallShade }); houses(c, -700, 640, 1300, { h: 60, seed: 75 }); houses(c, 1300, 650, 900, { h: 54, seed: 76 });
        for (let k = 0; k < 40; k++) { const r = mulberry32(hash(77, k)); treeClump(c, -1600 + r() * 4200, 700 + r() * 90, 16 + r() * 12, { seed: 78 + k, color: '#2c4f8a', lit: '#3f6bb0' }); } } },
    { depth: 1, rim: { strength: 0.45 }, fn: (c, lt) => {
        const t2 = on2(lt);
        water(c, [-2400, 1400, 6000, 1800], { t: lt, seed: 79, color: '#0a3f8c', rows: 48, lines: 1.8, light: { x: 880, w: 160 } });
        const deck = BR.y - BR.h * 0.1;
        townsfolk(c, BR.x - 40, deck + 30, BR.w + 80, { rows: 5, size: 112, seed: 80, t: t2, down: (r) => (t2 >= tDie + r * 0.17 ? 1 : 0) });
        for (let k = 0; k < 6; k++) { const px = -420 + k * 330, wv = Math.sin(t2 * 7 + k * 1.7) * 10; // pennants on poles above the crowd
          line(c, [[px, deck + 10], [px + 4, deck - 440]], { w: 3.4, seed: hash(81, k), color: '#6a4026' });
          shape(c, [[px + 4, deck - 440, 'c'], [px + 110 + wv, deck - 416 + wv * 0.3, 'c'], [px + 4, deck - 390, 'c']], [P.redOrange, P.mustard, P.teal][k % 3], { w: 2, seed: hash(82, k) }); }
        const b = bridge(c, { ...BR, fresh: true, t: lt, detail: 1.25, crackAt: CRK, crackU: crackU(t2) });
        c.save(); c.globalAlpha = 0.4; c.fillStyle = '#061a40'; for (const hh of b.holes) for (let k = 0; k < 7; k++) c.fillRect(hh.cx - hh.R * (0.8 - k * 0.08), 1480 + k * 40, hh.R * 2 * (0.8 - k * 0.08), 13); c.restore();
        line(c, [[BR.x, BR.y + BR.h + 18], [BR.x + BR.w, BR.y + BR.h + 18]], { w: 2, seed: 83, color: '#cfe6f7', taper: 0.01 }); // waterline glint
        scaffold(c, 840, 1080, 640, BR.y + BR.h + 20, 84);
        const u = crackU(t2), n = Math.round(14 * u); // crack branches as the main crack passes, chips falling from it
        for (const [k, len, ang] of [[4, 70, 0.9], [8, 55, -0.8], [11, 80, 1.2]]) if (n > k) { const [px, py] = crackPts[k]; line(c, [[px, py], [px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5 + 6], [px + Math.cos(ang) * len, py + Math.sin(ang) * len]], { w: 2.6, seed: hash(85, k), taper: 0.3 }); }
        if (u > 0) for (let k = 0; k < 10; k++) { const p = crackPts[2 + k], ts = tCol + 0.15 + k * 0.08; if (!p || t2 < ts) continue; const dt = t2 - ts, py = p[1] + 0.5 * 2400 * dt * dt; if (py > 1470) continue;
          shape(c, ellipsePts(p[0] + (rand01(86, k) - 0.5) * 30, py, 5 + rand01(87, k) * 6, 4 + rand01(88, k) * 4, 7, k), '#efc9a8', { w: 1.4, seed: hash(89, k) }); }
      } },
    { depth: 0.8, fn: (c, lt) => { // near bank: dark earth, reeds swaying on 2s
        bank(c, [[-1200, 1860], [100, 1800], [700, 1870], [2200, 1820], [2200, 3200], [-1200, 3200]], { color: '#4a2838', seed: 90, tufts: 420 });
        const t2 = on2(lt); for (let k = 0; k < 110; k++) { const r = mulberry32(hash(91, k)), x = -900 + r() * 2900, sway = Math.sin(t2 * 2 + k) * 8; line(c, [[x, 1900 + r() * 80], [x + sway + 8, 1700 + r() * 90]], { w: 1.8, seed: 92 + k, color: '#2a1a24', taper: 0.6 }); } } },
  ], [{ t: 0, f: frame(600, 1120, 1.15), drift: DRIFT.fast },
      { t: tCol, f: put(crackPts[7][0], crackPts[7][1], 2.5, 540, 1000), e: 'punch', frames: 8, drift: DRIFT.slow },
      { t: tHun, f: frame(560, 1010, 1.12), e: 'move', frames: 18, drift: DRIFT.fast }],
  { bg: P.sky, overlay: (ctx) => applyMultiply(ctx, dusk), out: { type: 'zoom_through' } });

  // ---------- the throne set (S08, S09) ----------
  const KG = { x: 540, y: 2080, s: 1.75 }, HK = headAt(KG, king);
  const throneLayers = (kingFn, frontFn = null) => [
    { depth: 1.5, fn: (c, lt) => hallBack(c, lt, { seed: 150, windows: [[30, 700], [830, 700]] }) },
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => { throneBack(c); armrests(c); kingFn(c, lt); lap(c); if (frontFn) frontFn(c, lt); } },
    { depth: 0.72, fn: (c, lt) => { for (const [x, sd] of [[40, 1], [1040, 2]]) { // iron candle stands framing the throne (soft foreground)
        line(c, [[x, 2600], [x, 1330]], { w: 9, seed: hash(95, sd), color: '#1d1a26', taper: 0.01 });
        shape(c, [[x - 70, 1330, 'c'], [x + 70, 1330, 'c'], [x + 40, 1370, 'c'], [x - 40, 1370, 'c']], '#2a2433', { w: 2.4, seed: hash(96, sd) });
        shape(c, [[x - 18, 1330, 'c'], [x + 18, 1330, 'c'], [x + 18, 1250, 'c'], [x - 18, 1250, 'c']], P.cream, { w: 2, seed: hash(97, sd) }); flame(c, x, 1246, 34, lt, { seed: 98 + sd }); } } },
  ];

  // ---------- S08 — "The king believes them": low angle on the throne; 8-f punch to an ECU of his eyes on "believes";
  // the lids sink over 12 f on 2s (smug belief) ----------
  const tBel = at('believes') - c8;
  const eyeY = HK.y - 68 * 0.1 * 0.8 * KG.s;
  const s08 = multiKey(c8, c9, throneLayers((c, lt) => {
      const t2 = on2(lt), lid = lerp(0.5, 0.86, ease.move((t2 - tBel) / (12 / FPS)));
      drawPerson(c, king, { ...KG, turn: 0, lean: Math.sin(t2 * 5) * 0.006, head: { expr: 'smug', tilt: Math.sin(t2 * 4 + 1) * 0.02, look: [0, 0.35], lid: blinkLid(t2, [0.04]) ?? lid, mouth: 'closed' },
        armL: { hand: [-70, 225], grip: 'relaxed', ring: true }, armR: { hand: [70, 225], grip: 'relaxed', ring: true } }, 101);
    }),
    [{ t: 0, f: put(HK.x, HK.y, 1.35, 540, 0.31 * H), drift: DRIFT.fast },
     { t: tBel, f: put(HK.x, eyeY, 8.4, 540, 0.38 * H), e: 'punch', frames: 8, drift: DRIFT.med }], { bg: P.wall, out: { type: 'hard' } });
  { const cam = s08.camera; s08.camera = (lt, d) => ({ ...cam(lt, d), aperture: 10, focus: 1 }); }

  // ---------- S09 — "Execute him": king MS, low angle, quoted line (mouth on 2s); his arm swings to point AT the lens:
  // 2-f hold → 1 smear frame (~70% of the travel, stretched + blurred) → 6-f ease-out tail; land push on "Execute" ----------
  const tEx = at('Execute') - c9, tHim = at('him', 17) - c9 + 0.1;
  const KG9 = { ...KG, turn: 0.32 }, HK9 = headAt(KG9, king);
  const fSw = Math.round(tEx * FPS) - 3; // swing start frame: the smear frame (f+3) sits on the word
  const ROOT = [KG.x - 118, 1500], REST = [KG.x - 236, 1800], AIM = [KG.x - 100, 1650];
  const armAt = (u) => { const bow = Math.sin(Math.PI * clamp01(u)) * 150; return [lerp(REST[0], AIM[0], u) - bow * 0.45, lerp(REST[1], AIM[1], u) - bow, lerp(1.4, 2.9, u)]; };
  const drawSleeve = (c, u, inkOn = true) => { // cone from under the mantle to a cuff opening that turns toward the lens
    const [wx, wy, sc] = armAt(u), g = Math.atan2(wy - ROOT[1], wx - ROOT[0]), nx = -Math.sin(g), ny = Math.cos(g), cw = 42 * sc, rw = 64;
    const o = inkOn ? { w: 3, seed: 110, heavy: 1.2 } : { line: false };
    shape(c, [[ROOT[0] + nx * rw, ROOT[1] + ny * rw], [wx + nx * cw, wy + ny * cw, 'c'], [wx - nx * cw, wy - ny * cw, 'c'], [ROOT[0] - nx * rw, ROOT[1] - ny * rw]], P.redOrange, o);
    if (inkOn) { for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.17, of = (k % 2 ? 0.4 : -0.35); line(c, [[lerp(ROOT[0], wx, t) + nx * cw * of, lerp(ROOT[1], wy, t) + ny * cw * of], [lerp(ROOT[0], wx, t + 0.2) + nx * cw * of * 1.2, lerp(ROOT[1], wy, t + 0.2) + ny * cw * of * 1.2]], { w: 2, seed: hash(111, k), color: '#b83a26', taper: 0.4 }); }
      shape(c, ellipsePts(wx, wy, cw * 1.02, cw * lerp(0.35, 0.8, u), 16, g + Math.PI / 2), P.mustard, { w: 2.4, seed: 112 }); }
    shape(c, ellipsePts(wx, wy, cw * 0.86, cw * lerp(0.26, 0.66, u), 16, g + Math.PI / 2), '#1a1424', inkOn ? { w: 2, seed: 113 } : { line: false });
    return [wx, wy, sc, g];
  };
  const s09 = multiKey(c9, c8 + 99, throneLayers((c, lt) => {
      const t2 = on2(lt), f = Math.round(lt * FPS) - fSw, u = ease.smearSwing(f / 9, 10);
      drawPerson(c, king, { ...KG9, head: { expr: 'stern', look: [-0.3, 0.35], lid: 0.3, mouth: mouthAt(lt, [[tEx, tHim]], 'frown', 9) },
        armL: { hand: [70, 110], grip: 'relaxed' }, armR: { hand: [70, 225], grip: 'relaxed', ring: true } }, 101); // armL tucked behind the robe: the swinging arm is drawn in front
    }, (c, lt) => {
      const f = Math.round(lt * FPS) - fSw, u = ease.smearSwing(f / 9, 10), sk = king.skin[0];
      if (f === 3) { // the smear frame: ghosts along the arc + the stretched limb, blurred
        c.save(); c.filter = 'blur(7px)'; c.globalAlpha = 0.4; for (const g of [0.12, 0.26, 0.4, 0.54]) { const [wx, wy, sc] = drawSleeve(c, g, false); shape(c, ellipsePts(wx, wy + 30 * sc, 46 * sc, 60 * sc, 12), sk, { line: false }); }
        c.globalAlpha = 1; c.filter = 'blur(3px)'; const [wx, wy, sc, g] = drawSleeve(c, 0.7); pointAtLens(c, wx + Math.cos(g) * 20 * sc, wy + Math.sin(g) * 20 * sc, sc, g - Math.PI / 2 + 0.5, sk, 114); c.restore();
      } else if (u <= 0) { // resting on the armrest
        forearm(c, ROOT[0], ROOT[1], REST[0], REST[1], { robe: P.redOrange, skin: sk, grip: 'relaxed', ring: true, side: -1, seed: 115, w: 58, handScale: 1.4 });
      } else { const [wx, wy, sc, g] = drawSleeve(c, u); pointAtLens(c, wx + Math.cos(g) * 20 * sc, wy + Math.sin(g) * 20 * sc, sc, g - Math.PI / 2 + 0.5, sk, 114); }
    }),
    [{ t: 0, f: put(HK9.x, HK9.y, 1.05, 540, 0.27 * H), drift: DRIFT.fast },
     { t: tEx, f: put(HK9.x - 20, HK9.y, 1.42, 560, 0.27 * H), e: 'land', frames: 9, drift: DRIFT.med }], { bg: P.wall, out: { type: 'whip_h', dir: 1 } });
  { const cam = s09.camera; s09.camera = (lt, d) => ({ ...cam(lt, d), aperture: 10, focus: 1 }); }

  return [s05, s06, s07, s08, s09];
}
