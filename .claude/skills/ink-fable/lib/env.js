// env.js — places drawn in the style: flat colour planes, stone blocks with cracks, arches, moon, torches, floors,
// crowds of tiny figures. All seeded; draw in world units (1080x1920 design space at zoom 1).
import { P } from './palette.js';
import { shape, line, blocks, crack, straw, smooth, inkLine, ellipsePts, pathFrom, shade, INK } from './ink.js';
import { mulberry32, hash, noise1, rand01 } from './rng.js';

export function flat(ctx, color, rect = [-4000, -4000, 9000, 9000]) { ctx.fillStyle = color; ctx.fillRect(...rect); }
export function sky(ctx, { color = P.sky, rect = [-3000, -3000, 7080, 7000] } = {}) { flat(ctx, color, rect); }
// moon: pale disc, grey crater patches, soft halo (glow ~30% of radius)
export function moon(ctx, x, y, r, { seed = 1, glow = 0.32 } = {}) {
  ctx.save(); const g = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * (1 + glow * 1.6));
  g.addColorStop(0, 'rgba(200,230,255,0.55)'); g.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (1 + glow * 1.6), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.moon; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  const rr = mulberry32(hash('moon', seed)); ctx.fillStyle = 'rgba(120,150,175,0.35)';
  for (let i = 0; i < 9; i++) { const a = rr() * 6.28, d = rr() * r * 0.7; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.08 + rr() * 0.18), r * (0.06 + rr() * 0.12), rr() * 3, 0, 6.28); ctx.fill(); }
  ctx.restore();
}
// stone wall plane: flat fill + blocks + cracks; shade: optional diagonal hard-edged lit band (coral light on blue)
export function wall(ctx, rect, { color = P.wall, seed = 1, rows = null, cols = null, lineW = 2.8, lit = null, block = 300 } = {}) { // big blocks (~1/3 frame wide at zoom 1, ref k14, k29)
  rows = rows || Math.max(2, Math.round(rect[3] / (block * 0.6))); cols = cols || Math.max(1, Math.round(rect[2] / block));
  const [x, y, w, h] = rect; ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  if (lit) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = lit.color || P.coral; ctx.beginPath(); lit.poly.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fill(); ctx.restore(); }
  blocks(ctx, rect, { rows, cols, seed, lineW: lineW * 1.25, crackP: 1.0, joint: shade(color, 0.6), crackColor: shade(color, 0.18) }); // cracks near-black like the ref (k14, k29)
  // speckle + scratch texture in darker and lighter shades (ref keyframes k14, k29: stone is never a clean flat)
  { const rr = mulberry32(hash('speck', seed)); const [x, y, w, h] = rect; const n = Math.round(w * h / 2600);
    const dk = shade(color, 0.55), lt = shade(color, 1.18); ctx.save();
    for (let i = 0; i < n; i++) { ctx.fillStyle = rr() < 0.7 ? dk : lt; const px = x + rr() * w, py = y + rr() * h, r0 = 1.5 + rr() * 3.5;
      ctx.beginPath(); ctx.ellipse(px, py, r0, r0 * (0.4 + rr() * 0.6), rr() * 3, 0, 6.28); ctx.fill(); }
    ctx.restore(); }
}
// arched window with bars; glow = 0..1 (light coming through), returns the aperture centre for light shafts
export function archWindow(ctx, x, y, w, h, { glow = 1, bars = 3, frame = P.coral, seed = 2 } = {}) {
  const pts = [[x, y + h, 'c'], [x, y + w * 0.5], [x + w * 0.15, y + w * 0.12], [x + w * 0.5, y], [x + w * 0.85, y + w * 0.12], [x + w, y + w * 0.5], [x + w, y + h, 'c']];
  shape(ctx, pts.map((p) => [p[0] + (p[0] - (x + w / 2)) * 0.18, p[1] - 10, p[2]]), frame, { w: 2.4, seed });
  const lightCol = `rgb(${Math.round(30 + 225 * glow)},${Math.round(50 + 205 * glow)},${Math.round(110 + 135 * glow)})`;
  shape(ctx, pts, lightCol, { w: 2.2, seed: seed + 1 });
  for (let i = 1; i <= bars; i++) line(ctx, [[x + (w * i) / (bars + 1), y + 6], [x + (w * i) / (bars + 1), y + h]], { w: 2.4, seed: seed + 10 + i });
  return [x + w / 2, y + h / 2];
}
// soft light shaft (semi-transparent pale band), angle in radians from vertical
export function lightShaft(ctx, x, y, w, len, { angle = 0.55, alpha = 0.32, color = '255,255,255' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-angle); const g = ctx.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.filter = `blur(${Math.max(2, w * 0.08)}px)`; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w * 0.75, len); ctx.lineTo(-w * 0.75, len); ctx.closePath(); ctx.fill(); ctx.restore();
}
// floor plane with optional straw / pebbles
export function floor(ctx, rect, { color = P.navyFloor, straw: st = false, pebbles = 0, seed = 3 } = {}) {
  ctx.fillStyle = color; ctx.fillRect(...rect);
  if (st) straw(ctx, rect, { n: Math.round(rect[2] * rect[3] / 900), seed, color: st === true ? P.straw : st });
  if (pebbles) { const r = mulberry32(hash('pb', seed)); ctx.fillStyle = '#7fa6d6'; for (let i = 0; i < pebbles; i++) { ctx.beginPath(); ctx.ellipse(rect[0] + r() * rect[2], rect[1] + r() * rect[3], 3 + r() * 6, 2 + r() * 3, 0, 0, 6.28); ctx.fill(); }
    // ground scratches in a darker shade (ref k30, k03: floors carry short strokes, never a clean flat)
    const dk = shade(color, 0.7); for (let i = 0; i < pebbles * 1.5; i++) { const x = rect[0] + r() * rect[2], y = rect[1] + r() * rect[3], L = 12 + r() * 30; line(ctx, [[x, y], [x + L, y + (r() - 0.5) * 6]], { w: 1.4, color: dk, seed: hash(seed, 'sc', i), taper: 0.5 }); } }
}
// torch flame: soft orange blob + core, flickers on 1s (noise of t)
export function flame(ctx, x, y, s, t, { seed = 4 } = {}) {
  const k = 0.85 + 0.25 * noise1(seed, t * 9), sway = noise1(seed + 5, t * 6) * s * 0.18;
  ctx.save(); const g = ctx.createRadialGradient(x, y - s * 0.4, 0, x, y - s * 0.4, s * 2.2 * k);
  g.addColorStop(0, 'rgba(255,180,80,0.55)'); g.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - s * 0.4, s * 2.2 * k, 0, 6.28); ctx.fill();
  const pts = [[x - s * 0.45, y], [x - s * 0.35, y - s * 0.6], [x + sway, y - s * 1.5 * k], [x + s * 0.35, y - s * 0.6], [x + s * 0.45, y]];
  shape(ctx, pts, P.flame, { line: false }); shape(ctx, pts.map(([a, b]) => [x + (a - x) * 0.5, y + (b - y) * 0.6]), P.flameCore, { line: false });
  ctx.restore();
}
// crowd: rows of tiny figures (flat robe blob + head + hat), seeded; rows go back in depth (smaller, bluer)
export function crowd(ctx, x, y, w, { rows = 3, size = 60, seed = 5, colors = [P.redOrange, P.mustard, P.teal, P.slate, P.orange, P.paleRose, P.ochre], skin = P.rose, density = 1 } = {}) {
  const r = mulberry32(hash('crowd', seed));
  for (let row = rows - 1; row >= 0; row--) {
    const s = size * (1 - row * 0.12), yy = y - row * s * 0.55, n = Math.round((w / (s * 0.55)) * density);
    for (let i = 0; i < n; i++) {
      const xx = x + (i + r() * 0.6) * (w / n), hh = s * (0.9 + r() * 0.25), col = colors[Math.floor(r() * colors.length)];
      shape(ctx, [[xx - s * 0.24, yy + hh * 0.2], [xx - s * 0.2, yy - hh * 0.45], [xx, yy - hh * 0.55], [xx + s * 0.2, yy - hh * 0.45], [xx + s * 0.24, yy + hh * 0.2]], col, { w: 2.2, seed: hash(seed, row, i), gaps: 0.1 });
      shape(ctx, ellipsePts(xx, yy - hh * 0.68, s * 0.11, s * 0.13, 10), skin, { w: 2.0, seed: hash(seed, 'h', row, i) });
      const hat = r(); if (hat < 0.35) shape(ctx, [[xx - s * 0.1, yy - hh * 0.75], [xx, yy - hh * (1.05 + r() * 0.25)], [xx + s * 0.1, yy - hh * 0.75]], colors[Math.floor(r() * colors.length)], { w: 1.1, seed: hash(seed, 'hat', row, i) });
      else if (hat < 0.6) shape(ctx, ellipsePts(xx, yy - hh * 0.8, s * 0.12, s * 0.07, 10), P.bone, { w: 1.0, seed: hash(seed, 'tb', row, i) });
    }
  }
}
// flat hard-edged cast shadow polygon (blue on warm floors)
export function castShadow(ctx, poly, { color = 'rgba(40,70,150,0.75)' } = {}) { ctx.save(); ctx.fillStyle = color; ctx.fill(pathFrom(poly)); ctx.restore(); }
// dark arched doorway / opening: a solid near-ink mass with a lit-edge frame. The ref keeps ~3–4% of every frame
// as solid dark masses (doorways, pit interiors, mouths, hair, cuff openings) — use these in every wide shot.
export function doorway(ctx, x, y, w, h, { frame = P.coral, seed = 1, depth = '#0a1420' } = {}) {
  const pts = [[x, y + h, 'c'], [x, y + w * 0.5], [x + w * 0.12, y + w * 0.13], [x + w * 0.5, y], [x + w * 0.88, y + w * 0.13], [x + w, y + w * 0.5], [x + w, y + h, 'c']];
  shape(ctx, pts.map((p) => [p[0] + (p[0] - (x + w / 2)) * 0.16, p[1] - 14, p[2]]), frame, { w: 3, seed });
  shape(ctx, pts, depth, { w: 3, seed: seed + 1 });
  line(ctx, [[x + 6, y + h - 4], [x + w - 6, y + h - 4]], { w: 3, seed: seed + 2 });
}
