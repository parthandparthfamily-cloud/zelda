// ink.js — the drawing core: wobbly, tapered, broken ink contours + flat fills + texture marks.
// Rules (STYLE_GUIDE.md): ink #05180d; contour width ~0.4% W on shadow side, ~0.15% W on lit side, tapered ends;
// lit edges break into gaps; interior marks are separate short strokes (wrinkle dashes, stubble dots, hair lines).
// No line boil: wobble is seeded per path and constant over time.
import { mulberry32, hash, fnoise, rand01 } from './rng.js';

export const INK = '#05180d';
export const LIGHT_DIR = [-0.45, -0.89];
// Line weight calibration (tools/linework.py on the ref: stroke width p25/50/75 = 2.9/4.1/7.0 px at 1080 wide, in CUs AND
// wide shots alike) => screen width nearly constant: w * LINE_K * scale^LINE_EXP, clamped.
export const LINE_K = 2.3, LINE_EXP = 0.12; // v0.6: 2.3 (was 1.7) after the 2-point-line fix made thin texture strokes visible // light from upper-left (normal pointing toward light = lit = thin)

// ---------- geometry ----------
// Catmull-Rom through points -> dense polyline. pts: [[x,y],...]; closed: loop. Points marked [x,y,'c'] are corners.
export function smooth(pts, closed = false, seg = 8) {
  const n = pts.length, out = [];
  // 2-point open lines are subdivided: with only 2 vertices both ends taper to 0 and the stroke has no width (bug
  // before v0.6: every straight 2-point line() — poles, chips, joints — rendered invisible)
  if (n === 2 && !closed) return Array.from({ length: seg + 1 }, (_, k) => [pts[0][0] + (pts[1][0] - pts[0][0]) * k / seg, pts[0][1] + (pts[1][1] - pts[0][1]) * k / seg]);
  if (n < 3) return pts.map((p) => [p[0], p[1]]);
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = p1[2] === 'c', c2 = p2[2] === 'c';
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      if (c1 || c2) { out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]); continue; }
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
export const ellipsePts = (cx, cy, rx, ry, n = 14, rot = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, c = Math.cos(rot), s = Math.sin(rot), x = Math.cos(a) * rx, y = Math.sin(a) * ry;
  return [cx + x * c - y * s, cy + x * s + y * c];
});
export function pathFrom(poly, closed = true) { const p = new Path2D(); poly.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (closed) p.closePath(); return p; }
function lengths(poly) { const L = [0]; for (let i = 1; i < poly.length; i++) L.push(L[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); return L; }
const ctxScale = (ctx) => { const m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; };

// ---------- the ink stroke ----------
// poly: dense polyline (use smooth()). Options:
//  w      base width in SCREEN px at 1080-wide output (clamped to [minPx,maxPx] after camera scale)
//  heavy  extra width on the shadow side (0..1.5)   taper: fraction of length tapered at each end
//  wobble amplitude in px (screen)                  gaps: 0..1 probability-ish of breaks on lit side
//  seed   stable id                                 closed: outline loop (normals computed outward for CCW/CW)
export function inkLine(ctx, poly, o = {}) {
  const { w = 3.2, heavy = 0.9, taper = 0.18, wobble = 0.9, gaps = 0.35, seed = 1, closed = false, color = INK,
    minPx = 2.4, maxPx = 12, light = LIGHT_DIR, alpha = 1, scaleWithZoom = LINE_EXP } = o;
  if (poly.length < 2) return;
  if (poly.length === 2 && !closed) poly = smooth(poly, false, 8); // a 2-vertex stroke would taper to nothing
  const s = ctxScale(ctx);
  // width in local units: screen width follows zoom only partially (ref: lines thicken in CUs but not 1:1)
  const screenW = Math.max(minPx, Math.min(maxPx, w * LINE_K * Math.pow(s, scaleWithZoom)));
  const wl = screenW / s, wob = wobble / s;
  const pts = closed ? [...poly, poly[0]] : poly;
  const L = lengths(pts), total = L[L.length - 1];
  if (total <= 0) return;
  // orientation for outward normals on closed shapes
  let area = 0; if (closed) for (let i = 0; i < pts.length - 1; i++) area += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
  const sgn = area >= 0 ? 1 : -1;
  const N = pts.length, left = [], right = [], keep = [];
  const sx = seed * 7.3;
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    let nx = ty * sgn, ny = -tx * sgn; // outward normal (for closed); for open lines "outward" is one side
    const lit = -(nx * light[0] + ny * light[1]); // >0 when the normal faces away from light (shadow side)
    const u = L[i] / total, sl = L[i] * s; // screen-space arclength for noise frequency
    let prof = 1;
    if (!closed) { const tp = Math.max(1e-6, taper); prof = Math.min(1, u / tp, (1 - u) / tp); prof = Math.pow(Math.max(0, prof), 0.65); }
    const mod = 0.82 + 0.36 * (0.5 + 0.5 * fnoise(seed + 3, sl / 55));
    const width = wl * prof * mod * (0.55 + heavy * Math.max(0, lit) * 0.9 + (closed ? 0 : 0.35));
    const off = fnoise(seed, sl / 70) * wob;
    const cx = pts[i][0] + nx * off, cy = pts[i][1] + ny * off;
    left.push([cx + nx * width / 2, cy + ny * width / 2]); right.push([cx - nx * width / 2, cy - ny * width / 2]);
    // gaps: lit side, noisy, never at the very ends of open lines
    const g = gaps > 0 && lit < 0.1 && (0.5 + 0.5 * fnoise(seed + 11, sl / 110)) < gaps * 0.45 * (1 - lit);
    keep.push(!g);
  }
  ctx.save(); ctx.fillStyle = color; ctx.globalAlpha *= alpha;
  // draw runs of kept points as separate tapered ribbons
  let i = 0;
  while (i < N) {
    while (i < N && !keep[i]) i++;
    let j = i; while (j < N && keep[j]) j++;
    if (j - i >= 2) {
      const runLen = L[j - 1] - L[i];
      const tl = Math.min(runLen * 0.3, wl * 6);
      const lp = [], rp = [];
      for (let k = i; k < j; k++) {
        let f = 1;
        if (closed && (i > 0 || j < N)) { const d0 = L[k] - L[i], d1 = L[j - 1] - L[k]; f = Math.min(1, d0 / (tl || 1), d1 / (tl || 1)); f = Math.max(0.05, f); }
        const mx = (left[k][0] + right[k][0]) / 2, my = (left[k][1] + right[k][1]) / 2;
        lp.push([mx + (left[k][0] - mx) * f, my + (left[k][1] - my) * f]); rp.push([mx + (right[k][0] - mx) * f, my + (right[k][1] - my) * f]);
      }
      ctx.beginPath(); ctx.moveTo(lp[0][0], lp[0][1]);
      for (const p of lp) ctx.lineTo(p[0], p[1]);
      for (let k = rp.length - 1; k >= 0; k--) ctx.lineTo(rp[k][0], rp[k][1]);
      ctx.closePath(); ctx.fill();
    }
    i = j;
  }
  ctx.restore();
}

// flat fill + ink outline. pts are control points (smoothed). opts.line=false for no outline.
export function shape(ctx, pts, fill, o = {}) {
  const poly = o.poly ? pts : smooth(pts, true, o.seg || 8);
  if (fill) { ctx.save(); ctx.fillStyle = fill; ctx.globalAlpha *= (o.fillAlpha ?? 1); ctx.fill(pathFrom(poly)); ctx.restore(); }
  if (o.line !== false) inkLine(ctx, poly, { closed: true, ...o });
  return poly;
}
export function line(ctx, pts, o = {}) { const poly = o.poly ? pts : smooth(pts, false, o.seg || 8); inkLine(ctx, poly, { closed: false, gaps: 0, ...o }); return poly; }

// ---------- texture marks ----------
// short wavy dashes in rows (wrinkles, foreheads, eye bags). box = [x,y,w,h] in local units
export function wrinkles(ctx, [x, y, w, h], { rows = 6, seed = 1, curve = 0.15, density = 0.7, width = 1.3, dash = [0.25, 0.6] } = {}) {
  const r = mulberry32(hash('wr', seed));
  for (let i = 0; i < rows; i++) {
    const yy = y + (h * (i + 0.5)) / rows + (r() - 0.5) * h / rows * 0.4;
    let xx = x + r() * w * 0.12;
    while (xx < x + w) {
      const len = w * (dash[0] + r() * (dash[1] - dash[0])) * 0.5;
      if (r() < density) {
        const pts = []; const n = 5;
        for (let k = 0; k <= n; k++) { const u = k / n; pts.push([xx + u * len, yy + Math.sin(u * Math.PI) * -curve * len * (r() < 0.5 ? 1 : -0.6) + (r() - 0.5) * 1.2]); }
        line(ctx, pts, { w: width, taper: 0.45, wobble: 0.3, heavy: 0, seed: hash(seed, i, xx) });
      }
      xx += len + w * (0.03 + r() * 0.08);
    }
  }
}
// stipple / stubble: short dashes inside a clip path
export function stubble(ctx, clipPoly, [x, y, w, h], { n = 160, seed = 2, color = INK, len = 3, width = 1.2, alpha = 0.85 } = {}) {
  const r = mulberry32(hash('st', seed));
  ctx.save(); ctx.clip(pathFrom(clipPoly)); ctx.strokeStyle = color; ctx.globalAlpha *= alpha; ctx.lineCap = 'round';
  const s = ctxScale(ctx); ctx.lineWidth = Math.max(1.0, width * LINE_K * Math.pow(s, LINE_EXP)) / s;
  const L = Math.min(len, 6 / s); // stubble marks stay small on screen (~3–6 px) at any zoom (ref fullres/0860)
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, a = 1.2 + r() * 0.8; ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * L * (0.5 + r()), py + Math.sin(a) * L * (0.5 + r())); }
  ctx.stroke(); ctx.restore();
}
// hair / beard / fur: many thin wavy strokes flowing in direction dir (radians), in a region
export function hairStrokes(ctx, clipPoly, [x, y, w, h], { n = 120, seed = 3, color = INK, len = 30, dir = Math.PI / 2, curl = 0.35, width = 1.0, alpha = 0.9, clip = true } = {}) {
  const r = mulberry32(hash('hair', seed));
  ctx.save(); if (clip && clipPoly) ctx.clip(pathFrom(clipPoly));
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, L = len * (0.5 + r() * 0.8), d = dir + (r() - 0.5) * 0.5;
    const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push([px + Math.cos(d) * L * u + Math.sin(u * 6 + i) * curl * L * 0.12, py + Math.sin(d) * L * u + Math.cos(u * 5 + i) * curl * L * 0.08]); }
    inkLine(ctx, pts, { w: width, taper: 0.5, wobble: 0.2, heavy: 0, gaps: 0, seed: hash(seed, i), color, alpha });
  }
  ctx.restore();
}
// cracks in stone: jagged dark lines with small branches
export function crack(ctx, x, y, len, { seed = 4, angle = 0.4, width = 1.8, color = INK } = {}) {
  const r = mulberry32(hash('cr', seed)); const pts = [[x, y]]; let a = angle, px = x, py = y;
  const n = 6 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { a += (r() - 0.5) * 1.1; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; pts.push([px, py]); if (r() < 0.3) inkLine(ctx, [[px, py], [px + Math.cos(a + 1.2) * len * 0.12, py + Math.sin(a + 1.2) * len * 0.12]], { w: width * 0.7, taper: 0.5, seed: hash(seed, i), gaps: 0, color }); }
  inkLine(ctx, pts, { w: width, taper: 0.35, wobble: 0.2, seed, gaps: 0, heavy: 0, color });
}
// stone/brick blocks on a plane rect; rows of irregular rectangles with ink edges + occasional cracks
// Background masonry: joints in a DARKER SHADE of the wall colour (ref keyframes k14, k29), cracks darker still.
export function blocks(ctx, [x, y, w, h], { rows = 6, cols = 4, seed = 5, fill = null, lineW = 1.6, crackP = 0.35, alpha = 1, joint = INK, crackColor = INK } = {}) {
  const r = mulberry32(hash('bl', seed)); const rh = h / rows;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  for (let i = 0; i <= rows; i++) { const yy = y + i * rh + (r() - 0.5) * rh * 0.06; line(ctx, [[x, yy], [x + w * 0.5, yy + (r() - 0.5) * rh * 0.08], [x + w, yy]], { w: lineW, seed: hash(seed, 'h', i), gaps: 0.25, wobble: 1.2, color: joint }); }
  for (let i = 0; i < rows; i++) {
    const cw = w / cols; let off = (i % 2) * cw * 0.5 + (r() - 0.5) * cw * 0.2;
    for (let j = 0; j <= cols; j++) { const xx = x + off + j * cw; if (xx <= x || xx >= x + w) continue; line(ctx, [[xx, y + i * rh], [xx + (r() - 0.5) * 3, y + (i + 1) * rh]], { w: lineW * 0.9, seed: hash(seed, i, j), wobble: 0.8, color: joint }); }
    for (let q = 0; q < Math.max(1, Math.round(cols * crackP)); q++) if (r() < 0.8) crack(ctx, x + r() * w, y + i * rh + r() * rh, rh * (0.5 + r() * 0.8), { seed: hash(seed, 'c', i, q), width: lineW * 1.1, angle: r() * 3, color: crackColor });
  }
  ctx.restore();
}
// fine straw / grass strokes on a floor rect
export function straw(ctx, [x, y, w, h], { n = 300, seed = 6, color = '#c8742c', len = 26, width = 1.1 } = {}) {
  const r = mulberry32(hash('sw', seed)); ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round';
  const s = ctxScale(ctx); ctx.lineWidth = Math.max(0.9, width * LINE_K * Math.pow(s, LINE_EXP)) / s; ctx.beginPath();
  for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, a = (r() - 0.5) * 0.9, L = len * (0.4 + r()); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * L * 0.5, py + Math.sin(a) * L * 0.5 - 3, px + Math.cos(a) * L, py + Math.sin(a) * L); }
  ctx.stroke(); ctx.restore();
}
// dashed soft-form line (cheek puffs, turban folds): a curve drawn as separated dashes
export function dashed(ctx, pts, { seed = 7, w = 1.6, on = 0.08, off = 0.06 } = {}) {
  const poly = smooth(pts, false, 10), L = lengths(poly), T = L[L.length - 1]; let s0 = 0, flip = true;
  const r = mulberry32(hash('ds', seed));
  while (s0 < T) { const seg = T * (flip ? on : off) * (0.7 + r() * 0.6); if (flip) { const part = poly.filter((_, k) => L[k] >= s0 && L[k] <= s0 + seg); if (part.length > 1) inkLine(ctx, part, { w, taper: 0.5, seed: hash(seed, s0), gaps: 0, heavy: 0 }); } s0 += seg; flip = !flip; }
}

// tufted contour: turns a smooth closed outline into hair tufts (zig-zag points pointing outward) for beards/fur/hair
export function tufted(poly, { amp = 10, every = 14, seed = 9, from = 0, to = 1, irregular = false } = {}) {
  const L = lengths(poly), T = L[L.length - 1]; const r = mulberry32(hash('tuft', seed)); const out = [];
  let area = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area >= 0 ? 1 : -1; let next = 0, k = 0;
  for (let i = 0; i < poly.length; i++) {
    const u = L[i] / T; if (L[i] < next) continue; next = L[i] + every * (0.6 + r() * 0.8);
    const a = poly[Math.max(0, i - 1)], b = poly[Math.min(poly.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1;
    const nx = (ty / tl) * sg, ny = (-tx / tl) * sg; const inRange = u >= from && u <= to;
    const d = inRange ? (irregular ? (r() < 0.55 ? amp * (0.2 + r() * 1.1) : -amp * r() * 0.3) : (k++ % 2 ? amp * (0.5 + r() * 0.8) : -amp * 0.15)) : 0;
    out.push([poly[i][0] + nx * d, poly[i][1] + ny * d]);
  }
  return out;
}

// darker shade of a hex colour (k<1) — for joints/cracks/fold lines drawn in-colour instead of ink
export function shade(hex, k = 0.72) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
