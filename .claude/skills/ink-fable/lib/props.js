// props.js — generic objects in the style: flat fill + ink + texture marks; precious things get glints (light.glint).
// All drawn around (0,0) in local units (~100 = a head height); place with ctx.translate/scale.
import { P } from './palette.js';
import { shape, line, dashed, ellipsePts, smooth, wrinkles, shade, pathFrom, INK } from './ink.js';
const WOOD = { shade };
import { mulberry32, hash } from './rng.js';

export function sack(ctx, { color = P.ochre, seed = 1, tie = P.brown } = {}) { // tied cloth bag
  const b = shape(ctx, [[-40, -10], [-55, 40], [-40, 80], [0, 92], [40, 80], [55, 40], [40, -10], [14, -24], [-14, -24]], color, { w: 2.8, seed });
  shape(ctx, [[-16, -30], [-24, -52], [0, -46], [24, -54], [16, -30]], color, { w: 2.4, seed: seed + 1 });
  line(ctx, [[-18, -26], [0, -22], [18, -26]], { w: 3.2, seed: seed + 2, color: tie === P.brown ? INK : tie });
  for (let k = 0; k < 4; k++) line(ctx, [[-30 + k * 18, 0], [-36 + k * 22, 60]], { w: 1.2, seed: seed + 5 + k, taper: 0.5 });
}
export function coin(ctx, { r = 18, seed = 1, tilt = 0.6 } = {}) {
  shape(ctx, ellipsePts(0, 0, r, r * tilt, 14), P.mustard, { w: 2, seed });
  shape(ctx, ellipsePts(0, 0, r * 0.62, r * tilt * 0.62, 12), null, { w: 1.2, seed: seed + 1, gaps: 0.5 });
}
export function coinPile(ctx, { n = 30, w = 160, h = 70, seed = 1 } = {}) {
  const r = mulberry32(hash('pile', seed));
  for (let i = 0; i < n; i++) { ctx.save(); const u = r(), v = r(); ctx.translate((u - 0.5) * w * (1 - v * 0.5), -v * h); coin(ctx, { r: 14 + r() * 4, seed: hash(seed, i), tilt: 0.45 + r() * 0.3 }); ctx.restore(); }
}
export function loaf(ctx, { color = '#d9944a', seed = 1 } = {}) {
  shape(ctx, [[-70, 10], [-60, -24], [-20, -40], [30, -40], [66, -22], [72, 10], [40, 22], [-40, 22]], color, { w: 2.8, seed });
  for (let k = 0; k < 4; k++) line(ctx, [[-44 + k * 28, -30], [-30 + k * 28, 4]], { w: 2, seed: seed + k + 3 });
}
export function cup(ctx, { color = P.slate, seed = 1 } = {}) {
  shape(ctx, [[-30, -40, 'c'], [30, -40, 'c'], [24, 30], [-24, 30]], color, { w: 2.6, seed });
  shape(ctx, ellipsePts(0, -40, 30, 8, 12), '#2a2030', { w: 2, seed: seed + 1 });
}
export function scroll(ctx, { color = P.cream, seed = 1, w = 140, h = 180 } = {}) {
  shape(ctx, [[-w / 2, -h / 2, 'c'], [w / 2, -h / 2, 'c'], [w / 2, h / 2, 'c'], [-w / 2, h / 2, 'c']], color, { w: 2.4, seed });
  for (const y of [-h / 2, h / 2]) shape(ctx, [[-w / 2 - 10, y - 10], [w / 2 + 10, y - 10], [w / 2 + 10, y + 10], [-w / 2 - 10, y + 10]], P.ochre, { w: 2.2, seed: seed + y });
  wrinkles(ctx, [-w * 0.38, -h * 0.35, w * 0.76, h * 0.7], { rows: 7, seed: seed + 9, curve: 0.02, density: 0.9, width: 1.4 });
}
export function table(ctx, { w = 360, h = 220, color = P.maroon, seed = 1 } = {}) { // 3/4 top view
  shape(ctx, [[-w / 2, -h * 0.5], [w / 2, -h * 0.5], [w / 2 + 20, -h * 0.2], [-w / 2 - 20, -h * 0.2]], '#8a4a44', { w: 2.6, seed });
  shape(ctx, [[-w / 2 - 20, -h * 0.2, 'c'], [w / 2 + 20, -h * 0.2, 'c'], [w / 2 + 20, -h * 0.08, 'c'], [-w / 2 - 20, -h * 0.08, 'c']], color, { w: 2.4, seed: seed + 1 });
  for (const x of [-w / 2 - 6, w / 2 - 6]) shape(ctx, [[x, -h * 0.08, 'c'], [x + 14, -h * 0.08, 'c'], [x + 14, h * 0.5, 'c'], [x, h * 0.5, 'c']], color, { w: 2.2, seed: seed + x });
  for (let k = 0; k < 5; k++) line(ctx, [[-w / 2 + 20, -h * 0.45 + k * 12], [w / 2 - 20, -h * 0.45 + k * 12 + 4]], { w: 1.1, seed: seed + 20 + k, taper: 0.4 });
}
export function chest(ctx, { w = 220, h = 140, color = '#a0503c', seed = 1, open = 1 } = {}) {
  shape(ctx, [[-w / 2, 0, 'c'], [w / 2, 0, 'c'], [w / 2, h, 'c'], [-w / 2, h, 'c']], color, { w: 2.8, seed });
  if (open > 0) { shape(ctx, [[-w / 2, 0, 'c'], [w / 2, 0, 'c'], [w / 2 - 6, -h * 0.75 * open, 'c'], [-w / 2 + 6, -h * 0.75 * open, 'c']], '#1e2a44', { w: 2.4, seed: seed + 1 }); }
  for (const x of [-w / 2, w / 2 - 18]) shape(ctx, [[x, 0, 'c'], [x + 18, 0, 'c'], [x + 18, h, 'c'], [x, h, 'c']], P.mustard, { w: 2, seed: seed + x });
  shape(ctx, [[-14, h * 0.25, 'c'], [14, h * 0.25, 'c'], [14, h * 0.55, 'c'], [-14, h * 0.55, 'c']], P.mustard, { w: 2, seed: seed + 7 });
}
export function dustPuff(ctx, x, y, r, u, { seed = 1 } = {}) { // impact dust: soft beige blobs expanding, u 0..1
  const rr = mulberry32(hash('dust', seed)); ctx.save(); ctx.globalAlpha = Math.max(0, 1 - u) * 0.85; ctx.fillStyle = '#e8d9b8';
  for (let i = 0; i < 7; i++) { const a = rr() * Math.PI - Math.PI, d = r * (0.3 + u * 1.2) * (0.5 + rr()); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * 0.5, r * (0.25 + u * 0.4) * (0.6 + rr() * 0.6), 0, 6.28); ctx.fill(); }
  ctx.restore();
}

// Wood surface seen from above or in front: long grain lines in a darker shade, knots, plank joints, nail dots.
export function woodPlanks(ctx, [x, y, w, h], { color = '#8a4a44', planks = 6, seed = 1, vertical = false } = {}) {
  const { shade } = WOOD; const r = mulberry32(hash('wood', seed)); ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  const g = shade(color, 0.5), d = shade(color, 0.35), ph = (vertical ? w : h) / planks;
  for (let p = 0; p < planks; p++) {
    const o = p * ph;
    for (let k = 0; k < 7; k++) { const off = o + ph * (0.08 + k * 0.13) + (r() - 0.5) * 6; const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(vertical ? [x + off + Math.sin(u * 7 + k) * 3, y + u * h] : [x + u * w, y + off + Math.sin(u * 7 + k) * 3]); }
      line(ctx, pts, { w: 1.4, seed: hash(seed, p, k), color: g, taper: 0.2, gaps: 0.3 }); }
    line(ctx, vertical ? [[x + o, y], [x + o, y + h]] : [[x, y + o], [x + w, y + o]], { w: 3.2, seed: hash(seed, 'j', p) }); // plank joints in ink
    if (r() < 0.5) { const kx = x + r() * w, ky = y + o + ph * (0.3 + r() * 0.4); shape(ctx, ellipsePts(kx, ky, 14, 6, 10), null, { w: 1.4, color: d, seed: hash(seed, 'kn', p) }); }
    ctx.fillStyle = d; for (const ex of [0.04, 0.96]) { ctx.beginPath(); ctx.arc(vertical ? x + o + ph / 2 : x + w * ex, vertical ? y + h * ex : y + o + ph / 2, 3.5, 0, 6.28); ctx.fill(); }
  }
  ctx.restore();
}
// Dough / soft mass: pale blob, dashed fold lines, flour dust specks around it
export function dough(ctx, x, y, rx, ry, { seed = 1, squash = 0 } = {}) {
  const r = mulberry32(hash('dough', seed));
  const body = shape(ctx, ellipsePts(x, y - squash * 10, rx * (1 + squash * 0.08), ry * (1 - squash * 0.08), 18), '#f1e2bf', { w: 3, seed });
  ctx.save(); ctx.clip(pathFrom(body)); ctx.fillStyle = '#dcc49a'; ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y + ry * 0.4, rx * 0.95, ry * 0.75, -0.3, 0, 6.28); ctx.fill(); ctx.restore(); // shade side
  for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = 0.2 + r() * 0.6; line(ctx, [[x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d], [x + Math.cos(a + 0.25) * rx * (d + 0.08), y + Math.sin(a + 0.25) * ry * (d + 0.08)]], { w: 1.2, seed: hash(seed, 'dl', k), taper: 0.5 }); } // fold/air-bubble marks
  for (let k = 0; k < 4; k++) dashed(ctx, [[x - rx * (0.6 - k * 0.1), y - ry * (0.3 - k * 0.2)], [x, y - ry * (0.45 - k * 0.25)], [x + rx * (0.55 - k * 0.1), y - ry * (0.25 - k * 0.2)]], { seed: hash(seed, k), w: 1.5 });
  ctx.save(); ctx.fillStyle = '#fff6e0'; for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 1.05 + r() * 0.5; ctx.globalAlpha = 0.5 + r() * 0.4; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 2 + r() * 5, 0, 6.28); ctx.fill(); } ctx.restore();
}
