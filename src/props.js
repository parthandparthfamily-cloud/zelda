// props.js — objects for this Short only (not in the kit). Drawn with the kit's ink rules: flat fill, ink contour
// with broken lit edges, texture marks (blocks, grain, chips), ink masses in openings. All original designs.
import { P, shape, line, dashed, ellipsePts, shade, smooth, pathFrom, inkLine, hairStrokes, INK, mulberry32, hash, noise1, flame, crack } from './kit.js';

// ---------- crown (head-local units: use spec.hat = { draw: crownHat() }) ----------
export const crownHat = ({ gold = P.mustard, tall = 1 } = {}) => (ctx, rx, ry, fx, seed) => {
  const b0 = -ry * 0.62, top = -ry * (1.7 + 0.3 * tall), ox = fx * 0.2;
  const pts = [[-rx * 0.88 + ox, b0, 'c'], [-rx * 0.95 + ox, top + ry * 0.35, 'c'], [-rx * 0.55 + ox, -ry * 1.05, 'c'], [-rx * 0.3 + ox, top, 'c'], [ox, -ry * 1.1, 'c'], [rx * 0.3 + ox, top, 'c'], [rx * 0.55 + ox, -ry * 1.05, 'c'], [rx * 0.95 + ox, top + ry * 0.35, 'c'], [rx * 0.88 + ox, b0, 'c']];
  shape(ctx, pts, gold, { w: 2.4, seed });
  ctx.save(); ctx.clip(pathFrom(smooth(pts, true))); ctx.fillStyle = shade(gold, 0.82); ctx.fillRect(rx * 0.25 + ox, top - 20, rx, -b0 + top + 40 + ry); ctx.restore(); // shade side
  shape(ctx, [[-rx * 0.97 + ox, b0 + 4, 'c'], [rx * 0.97 + ox, b0 + 4, 'c'], [rx * 0.95 + ox, b0 - ry * 0.22, 'c'], [-rx * 0.95 + ox, b0 - ry * 0.22, 'c']], shade(gold, 0.88), { w: 2.2, seed: seed + 1 });
  for (let i = 0; i < 3; i++) { const x = -rx * 0.55 + i * rx * 0.55 + ox; shape(ctx, ellipsePts(x, b0 - ry * 0.11, rx * 0.1, ry * 0.075, 10), '#2f6fb0', { w: 1.4, seed: seed + 5 + i }); }
  for (const k of [-1, 0, 1]) { const x = k * rx * 0.3 + ox, y = k === 0 ? -ry * 1.1 : top; if (k !== 0) { ctx.fillStyle = P.bone; ctx.beginPath(); ctx.arc(x, y - 4, rx * 0.07, 0, 6.28); ctx.fill(); } }
  for (let k = 0; k < 9; k++) line(ctx, [[-rx * 0.8 + k * rx * 0.2 + ox, b0 - ry * 0.24], [-rx * 0.78 + k * rx * 0.2 + ox, b0 - ry * 0.4]], { w: 1, seed: hash(seed, 'cr', k), color: shade(gold, 0.55) });
};

// ---------- the stone bridge, side elevation ----------
// x,y = left end of the deck top; w = length; h = deck top to waterline. arches: count. Lit stone (coral) with blue
// shade under the arches, voussoir rings, block courses, parapet coping, dark arch interiors (ink masses).
export function bridge(ctx, { x = 0, y = 0, w = 2000, h = 600, arches = 5, color = P.coral, shadeCol = '#c8606e', seed = 1, t = 0, torches = 0, fresh = false, crackAt = null, crackU = 0, detail = 1 } = {}) {
  const r = mulberry32(hash('bridge', seed)), deck = h * 0.13, par = h * 0.1, pierW = w / arches * 0.2, span = (w - pierW * (arches + 1)) / arches;
  const rise = Math.min(span * 0.5, h * 0.7), springY = y + h - h * 0.02 - Math.max(0, h * 0.75 - rise) * 0.35;
  // body (spandrel + piers) as one shape with arch openings cut out
  const body = new Path2D(); body.rect(x, y, w, h + 40);
  const holes = [];
  for (let i = 0; i < arches; i++) {
    const ax0 = x + pierW * (i + 1) + span * i, cx = ax0 + span / 2, R = span / 2;
    const hp = []; hp.push([ax0, y + h + 60]); for (let k = 0; k <= 24; k++) { const a = Math.PI + (k / 24) * Math.PI; hp.push([cx + Math.cos(a) * R, springY + Math.sin(a) * rise]); } hp.push([ax0 + span, y + h + 60]);
    holes.push({ hp, cx, R, ax0 });
  }
  ctx.save(); ctx.fillStyle = fresh ? '#efc9a8' : color; ctx.fill(body);
  // parapet + deck band
  ctx.fillStyle = shade(fresh ? '#efc9a8' : color, 1.08); ctx.fillRect(x - 10, y - par, w + 20, par);
  ctx.restore();
  const base = fresh ? '#efc9a8' : color;
  // block courses (rows), staggered joints, in a darker shade of the stone
  { const rows = Math.max(3, Math.round(h / (60 / detail))), jc = shade(base, 0.55);
    for (let k = 1; k < rows; k++) { const yy = y + (k / rows) * h; line(ctx, [[x, yy + (r() - 0.5) * 3], [x + w, yy + (r() - 0.5) * 3]], { w: 1.5, color: jc, seed: hash(seed, 'row', k), taper: 0.02, minPx: 1.4 });
      const bw = 90 + r() * 40; for (let xx = x + (k % 2) * bw * 0.5; xx < x + w; xx += bw * (0.8 + r() * 0.4)) line(ctx, [[xx, yy], [xx + (r() - 0.5) * 4, yy - h / rows]], { w: 1.4, color: jc, seed: hash(seed, 'j', k, Math.round(xx)), taper: 0.05, minPx: 1.4 }); } }
  // arch openings: dark interior with a lighter far face, voussoir ring, keystone
  for (const { hp, cx, R } of holes) {
    const ring = []; for (let k = 0; k <= 24; k++) { const a = Math.PI + (k / 24) * Math.PI; ring.push([cx + Math.cos(a) * (R + 46), springY + Math.sin(a) * (rise + 46)]); }
    ctx.save(); ctx.fillStyle = shade(base, 0.9); ctx.beginPath(); ring.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.lineTo(cx + R, springY); for (let k = 24; k >= 0; k--) { const a = Math.PI + (k / 24) * Math.PI; ctx.lineTo(cx + Math.cos(a) * R, springY + Math.sin(a) * rise); } ctx.closePath(); ctx.fill(); ctx.restore();
    shape(ctx, hp, '#0b1a33', { w: 3.2, seed: hash(seed, 'arch', Math.round(cx)), poly: true, heavy: 1.2 });
    // underside of the barrel vault in blue shade (seen in perspective)
    ctx.save(); ctx.clip(pathFrom(hp)); ctx.fillStyle = shadeCol; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const a = Math.PI + (k / 24) * Math.PI; const px = cx + Math.cos(a) * R, py = springY + Math.sin(a) * rise; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    for (let k = 24; k >= 0; k--) { const a = Math.PI + (k / 24) * Math.PI; ctx.lineTo(cx + Math.cos(a) * R * 0.86, springY + Math.sin(a) * rise * 0.8 + 8); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a4a8a'; for (let k = 0; k <= 24; k++) {} ctx.restore();
    for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; line(ctx, [[cx + Math.cos(a) * R, springY + Math.sin(a) * rise], [cx + Math.cos(a) * (R + 46), springY + Math.sin(a) * (rise + 46)]], { w: 1.8, seed: hash(seed, 'vs', Math.round(cx), k), taper: 0.1 }); }
    inkLine(ctx, ring, { w: 2.2, seed: hash(seed, 'ring', Math.round(cx)), taper: 0.1, gaps: 0.3 });
    shape(ctx, [[cx - 22, springY - rise - 52], [cx + 22, springY - rise - 52], [cx + 16, springY - rise + 2], [cx - 16, springY - rise + 2]], shade(base, 1.06), { w: 2, seed: hash(seed, 'key', Math.round(cx)) });
    // cutwater / pier shade
  }
  // piers: a shade band on the right of each pier (light from the upper left)
  for (let i = 0; i <= arches; i++) { const px = x + i * (pierW + span); ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = shade(base, 0.8); ctx.fillRect(px + pierW * 0.55, springY - 10, pierW * 0.45, y + h - springY + 50); ctx.restore(); }
  // parapet coping line, deck line, outline
  line(ctx, [[x - 10, y - par], [x + w + 10, y - par]], { w: 3, seed: hash(seed, 'cop'), taper: 0.02 });
  line(ctx, [[x - 10, y], [x + w + 10, y]], { w: 2.2, seed: hash(seed, 'deck'), taper: 0.02 });
  line(ctx, [[x - 10, y + deck], [x + w + 10, y + deck]], { w: 1.6, seed: hash(seed, 'deck2'), taper: 0.02, color: shade(base, 0.5) });
  for (let xx = x; xx < x + w; xx += 70) line(ctx, [[xx, y - par], [xx + 2, y]], { w: 1.4, seed: hash(seed, 'pp', Math.round(xx)), color: shade(base, 0.5), minPx: 1.4 });
  // speckle + chips + cracks (old stone texture)
  { const n = Math.round(w * h / 1600 * detail), dk = shade(base, 0.5); ctx.save(); ctx.fillStyle = dk;
    for (let i = 0; i < n; i++) { const px = x + r() * w, py = y - par + r() * (h + par); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(px, py, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 6.28); ctx.fill(); }
    ctx.restore(); if (!fresh) for (let i = 0; i < 6 * detail; i++) crack(ctx, x + r() * w, y + r() * h * 0.5, 40 + r() * 90, { seed: hash(seed, 'crk', i), width: 1.6, angle: 1.2 + r() * 0.6, color: shade(base, 0.3) }); }
  if (crackAt && crackU > 0) { // a crack growing across the stone (u 0..1)
    const pts = []; const rr = mulberry32(hash(seed, 'bigcrack')); let px = crackAt[0], py = crackAt[1]; pts.push([px, py]);
    const n = Math.round(14 * crackU); for (let k = 0; k < n; k++) { px += 22 + rr() * 26; py += (rr() - 0.35) * 40; pts.push([px, py]); }
    if (pts.length > 1) line(ctx, pts, { w: 4.5, seed: hash(seed, 'bc'), taper: 0.25, poly: true, heavy: 1.2 });
  }
  if (fresh) { for (let i = 0; i < 4; i++) { const sx = x + (i + 0.5) * w / 4; line(ctx, [[sx, y - par], [sx, y - par - 180]], { w: 4, seed: hash(seed, 'sc', i), color: '#7a4a30' }); } }
  for (let i = 0; i < torches; i++) { const tx = x + (i + 0.5) * w / torches; line(ctx, [[tx, y - par], [tx, y - par - 70]], { w: 3, seed: hash(seed, 'tp', i) }); flame(ctx, tx, y - par - 74, 22, t, { seed: hash(seed, 'tf', i) }); }
  return { springY, holes, pierW, span, rise, deckY: y };
}

// river bank: a sloping coral/ochre earth plane with grass tufts and stones
export function bank(ctx, poly, { color = '#b8625e', seed = 1, tufts = 60 } = {}) {
  const sp = shape(ctx, poly, color, { w: 2.6, seed, poly: false });
  const r = mulberry32(hash('bank', seed)); const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  ctx.save(); ctx.clip(pathFrom(sp)); const dk = shade(color, 0.6);
  for (let i = 0; i < tufts; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0), L = 10 + r() * 22; for (let k = -1; k <= 1; k++) line(ctx, [[px, py], [px + k * 6 + (r() - 0.5) * 4, py - L]], { w: 1.4, color: dk, seed: hash(seed, 'tf', i, k), taper: 0.6 }); }
  ctx.fillStyle = shade(color, 0.75); for (let i = 0; i < tufts / 2; i++) { ctx.beginPath(); ctx.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 4 + r() * 8, 2 + r() * 4, 0, 0, 6.28); ctx.fill(); }
  ctx.restore();
}

// rough-hewn stone block (3/4 view) with chisel marks; origin = bottom-front centre
export function stoneBlock(ctx, w = 240, h = 150, { color = '#e9a08e', seed = 1, cut = 1 } = {}) {
  const d = w * 0.28; shape(ctx, [[-w / 2, 0, 'c'], [w / 2, 0, 'c'], [w / 2, -h, 'c'], [-w / 2, -h, 'c']], color, { w: 2.8, seed });
  shape(ctx, [[-w / 2, -h, 'c'], [w / 2, -h, 'c'], [w / 2 + d, -h - d * 0.6, 'c'], [-w / 2 + d, -h - d * 0.6, 'c']], shade(color, 1.1), { w: 2.4, seed: seed + 1 });
  shape(ctx, [[w / 2, 0, 'c'], [w / 2 + d, -d * 0.6, 'c'], [w / 2 + d, -h - d * 0.6, 'c'], [w / 2, -h, 'c']], shade(color, 0.72), { w: 2.4, seed: seed + 2 });
  const r = mulberry32(hash('blk', seed));
  for (let i = 0; i < 26 * cut; i++) { const px = -w / 2 + 10 + r() * (w - 20), py = -10 - r() * (h - 20); line(ctx, [[px, py], [px + 10 + r() * 10, py - 3 - r() * 5]], { w: 1.3, seed: hash(seed, 'cm', i), taper: 0.5, color: shade(color, 0.5) }); }
}
export function mallet(ctx, L = 200, seed = 1) { // handle along +y from the head at 0,0
  shape(ctx, [[-8, 10, 'c'], [8, 10, 'c'], [6, L, 'c'], [-6, L, 'c']], '#9a6a44', { w: 2, seed });
  for (let k = 0; k < 4; k++) line(ctx, [[-3, 30 + k * L / 5], [-1, 60 + k * L / 5]], { w: 1, seed: seed + k, color: '#5a3a24' });
  shape(ctx, [[-48, -30, 'c'], [48, -30, 'c'], [48, 26, 'c'], [-48, 26, 'c']], '#7a4a30', { w: 2.6, seed: seed + 9 });
  for (let k = 0; k < 4; k++) line(ctx, [[-40, -20 + k * 13], [40, -18 + k * 13]], { w: 1.1, seed: seed + 20 + k, color: '#4a2a1c' });
}
export function chisel(ctx, L = 150, seed = 1) { // tip at 0,0 pointing down, handle up
  shape(ctx, [[-6, 0, 'c'], [6, 0, 'c'], [8, -L * 0.6, 'c'], [-8, -L * 0.6, 'c']], '#8a96a8', { w: 1.8, seed });
  shape(ctx, [[-11, -L * 0.6, 'c'], [11, -L * 0.6, 'c'], [10, -L, 'c'], [-10, -L, 'c']], '#9a6a44', { w: 2, seed: seed + 1 });
}
// heavy coin purse (hangs from its tie at 0,0)
export function purse(ctx, s = 1, seed = 1) {
  ctx.save(); ctx.scale(s, s);
  shape(ctx, [[-14, 0], [14, 0], [40, 40], [52, 90], [30, 120], [-30, 120], [-52, 90], [-40, 40]], '#c07a3a', { w: 2.6, seed });
  shape(ctx, [[-20, 2, 'c'], [20, 2, 'c'], [18, 16, 'c'], [-18, 16, 'c']], P.redOrange, { w: 2, seed: seed + 1 });
  for (let k = 0; k < 5; k++) line(ctx, [[-30 + k * 15, 22], [-38 + k * 19, 108]], { w: 1.4, seed: hash(seed, 'pf', k), color: '#7a4a24', taper: 0.4 });
  for (let k = 0; k < 3; k++) { shape(ctx, ellipsePts(-18 + k * 18, -6 - (k % 2) * 6, 13, 7, 10), P.mustard, { w: 1.6, seed: hash(seed, 'c', k) }); }
  ctx.restore();
}
// executioner's block: a squat log with a notch and axe-scars
export function chopBlock(ctx, w = 260, h = 170, seed = 1) {
  shape(ctx, [[-w / 2, 0, 'c'], [w / 2, 0, 'c'], [w / 2 - 10, -h, 'c'], [w * 0.12, -h, 'c'], [0, -h + 34], [-w * 0.12, -h, 'c'], [-w / 2 + 10, -h, 'c']], '#7a4a30', { w: 3, seed });
  shape(ctx, ellipsePts(0, -h, w / 2 - 10, 26, 18), '#c08a5a', { w: 2.4, seed: seed + 1 });
  for (let k = 0; k < 4; k++) line(ctx, ellipsePts(0, -h, (w / 2 - 20) * (k + 1) / 5, 26 * (k + 1) / 5, 16).concat([ellipsePts(0, -h, (w / 2 - 20) * (k + 1) / 5, 26 * (k + 1) / 5, 16)[0]]), { w: 1.1, seed: hash(seed, 'ring', k), color: '#7a4a30', taper: 0.05 });
  const r = mulberry32(hash('chop', seed)); for (let k = 0; k < 10; k++) { const px = -w * 0.4 + r() * w * 0.8, py = -h * 0.8 + r() * h * 0.7; line(ctx, [[px, py], [px + (r() - 0.5) * 8, py + 40 + r() * 50]], { w: 1.4, seed: hash(seed, 'g', k), color: '#4a2a1c', taper: 0.4 }); }
  for (let k = 0; k < 3; k++) line(ctx, [[-w * 0.2 + k * 50, -h + 8], [-w * 0.2 + k * 50 + 26, -h + 30]], { w: 2, seed: hash(seed, 'scar', k) });
}
// spear: shaft from (0,0) up to the head at (0,-L)
export function spear(ctx, L = 900, seed = 1) {
  line(ctx, [[0, 0], [0, -L]], { w: 5, seed, color: '#5a3a24', taper: 0.02 });
  shape(ctx, [[-14, -L], [0, -L - 70], [14, -L], [0, -L + 12]], '#aeb8c8', { w: 2, seed: seed + 1 });
  shape(ctx, [[-10, -L + 10, 'c'], [10, -L + 10, 'c'], [10, -L + 40, 'c'], [-10, -L + 40, 'c']], P.redOrange, { w: 1.6, seed: seed + 2 });
}
// rope binding wrists (drawn over crossed hands at x,y)
export function ropeBind(ctx, x, y, w = 120, seed = 1) {
  for (let k = 0; k < 4; k++) shape(ctx, [[x - w / 2, y - 18 + k * 12], [x, y - 24 + k * 12], [x + w / 2, y - 18 + k * 12], [x + w / 2, y - 8 + k * 12], [x, y - 14 + k * 12], [x - w / 2, y - 8 + k * 12]], '#c9a46a', { w: 1.8, seed: hash(seed, 'rope', k) });
  line(ctx, [[x + 10, y + 30], [x + 30, y + 140], [x + 10, y + 260]], { w: 5, seed: hash(seed, 'tail'), color: '#c9a46a', taper: 0.1 }); line(ctx, [[x + 10, y + 30], [x + 30, y + 140], [x + 10, y + 260]], { w: 1.4, seed: hash(seed, 'taili'), taper: 0.1 });
}
// executioner's axe: handle from (0,0) up to the head at (0,-L); big crescent blade facing +x
export function axe(ctx, L = 700, seed = 1) {
  line(ctx, [[0, 0], [4, -L]], { w: 6, seed, color: '#5a3a24', taper: 0.02 });
  for (let k = 0; k < 5; k++) line(ctx, [[-2, -L * (0.15 + k * 0.15)], [1, -L * (0.2 + k * 0.15)]], { w: 1.2, seed: seed + k, color: '#3a2416' });
  const by = -L + 40; shape(ctx, [[-6, by - 70], [70, by - 110], [150, by - 60], [175, by + 10], [150, by + 90], [70, by + 120], [-6, by + 60]], '#aab4c4', { w: 3, seed: seed + 9 });
  shape(ctx, [[120, by - 70], [150, by - 60], [175, by + 10], [150, by + 90], [124, by + 80], [140, by + 10]], '#dfe8f2', { w: 1.6, seed: seed + 10 }); // bright edge
  for (let k = 0; k < 3; k++) line(ctx, [[20, by - 40 + k * 40], [90, by - 50 + k * 45]], { w: 1.2, seed: seed + 20 + k, color: '#6a7488' });
}
