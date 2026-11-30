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
export function wall(ctx, rect, { color = P.wall, seed = 1, rows = null, cols = null, lineW = 2.0, lit = null, block = 130, cracks = 0.3 } = {}) { // ref k13/k17: ~1/8 frame wide at zoom 1; pass block 300 for CU backdrops
  rows = rows || Math.max(2, Math.round(rect[3] / (block * 0.6))); cols = cols || Math.max(1, Math.round(rect[2] / block));
  const [x, y, w, h] = rect; ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  if (lit) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = lit.color || P.coral; ctx.beginPath(); lit.poly.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fill(); ctx.restore(); }
  blocks(ctx, rect, { rows, cols, seed, lineW: lineW * 1.25, crackP: cracks, joint: shade(color, 0.42), crackColor: shade(color, 0.15) }); // cracks near-black like the ref (k14, k29)
  // speckle + scratch texture in darker and lighter shades (ref keyframes k14, k29: stone is never a clean flat)
  { const rr = mulberry32(hash('speck', seed)); const [x, y, w, h] = rect; const n = Math.round(w * h / 1300);
    const dk = shade(color, 0.4), lt = shade(color, 1.25); ctx.save();
    for (let i = 0; i < n; i++) { ctx.fillStyle = rr() < 0.7 ? dk : lt; const px = x + rr() * w, py = y + rr() * h, r0 = 1.5 + rr() * 3.5;
      ctx.beginPath(); ctx.ellipse(px, py, r0, r0 * (0.4 + rr() * 0.6), rr() * 3, 0, 6.28); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < n / 6; i++) { const px = x + rr() * w, py = y + rr() * h, L = 10 + rr() * 26, a = rr() * 3; line(ctx, [[px, py], [px + Math.cos(a) * L, py + Math.sin(a) * L]], { w: 1.6, color: shade(color, 0.35), seed: hash(seed, 'chip', i), taper: 0.5 }); } }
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
export function floor(ctx, rect, { color = P.navyFloor, straw: st = false, pebbles = 0, seed = 3, cracks = 0 } = {}) {
  ctx.fillStyle = color; ctx.fillRect(...rect);
  if (st) { straw(ctx, rect, { n: Math.round(rect[2] * rect[3] / 260), seed, color: st === true ? P.straw : st }); straw(ctx, rect, { n: Math.round(rect[2] * rect[3] / 700), seed: seed + 1, color: shade(st === true ? P.straw : st, 0.6) }); }
  if (cracks) { const rc = mulberry32(hash('fc', seed)); for (let i = 0; i < cracks; i++) crack(ctx, rect[0] + rc() * rect[2], rect[1] + rc() * rect[3], 80 + rc() * 160, { seed: hash(seed, 'fc', i), width: 2, angle: rc() * 0.6 - 0.3, color: shade(color, 0.35) }); }
  if (pebbles) { const r = mulberry32(hash('pb', seed)); ctx.fillStyle = '#7fa6d6'; for (let i = 0; i < pebbles; i++) { ctx.beginPath(); ctx.ellipse(rect[0] + r() * rect[2], rect[1] + r() * rect[3], 3 + r() * 6, 2 + r() * 3, 0, 0, 6.28); ctx.fill(); }
    // ground scratches in a darker shade (ref k30, k03: floors carry short strokes, never a clean flat)
    const dk = shade(color, 1.9); for (let i = 0; i < pebbles * 1.5; i++) { const x = rect[0] + r() * rect[2], y = rect[1] + r() * rect[3], L = 12 + r() * 30; line(ctx, [[x, y], [x + L, y + (r() - 0.5) * 6]], { w: 1.4, color: dk, seed: hash(seed, 'sc', i), taper: 0.5 }); } }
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
export function crowd(ctx, x, y, w, { rows = 6, size = 46, seed = 5, colors = [P.redOrange, P.mustard, P.teal, P.slate, P.orange, P.paleRose, P.ochre, P.lilac, P.tealDark], skin = P.rose, density = 1, haze = P.wall } = {}) {
  // ref k21: many rows of small, varied figures; rows further back are smaller, denser and tinted toward the wall blue
  const r = mulberry32(hash('crowd', seed));
  for (let row = rows - 1; row >= 0; row--) {
    const s = size * (1 - row * 0.07), yy = y - row * s * 0.42, n = Math.round((w / (s * 0.42)) * density), fade = Math.min(0.55, row * 0.09);
    for (let i = 0; i < n; i++) {
      const xx = x + (i + r() * 0.8) * (w / n), hh = s * (0.82 + r() * 0.4), sw = s * (0.18 + r() * 0.1), col = mixHex(colors[Math.floor(r() * colors.length)], haze, fade);
      shape(ctx, [[xx - sw, yy + hh * 0.25], [xx - sw * 0.9, yy - hh * 0.4], [xx - sw * 0.4, yy - hh * 0.52], [xx + sw * 0.4, yy - hh * 0.52], [xx + sw * 0.9, yy - hh * 0.4], [xx + sw, yy + hh * 0.25]], col, { w: 1.8, seed: hash(seed, row, i), gaps: 0.1 });
      if (r() < 0.5) line(ctx, [[xx - sw * 0.2, yy - hh * 0.4], [xx - sw * 0.3, yy + hh * 0.2]], { w: 1.2, seed: hash(seed, 'cf', row, i), color: shade(col, 0.65) });
      const sk = mixHex(r() < 0.7 ? skin : P.peach, haze, fade);
      shape(ctx, ellipsePts(xx, yy - hh * 0.64, s * 0.1, s * 0.12, 10), sk, { w: 1.6, seed: hash(seed, 'h', row, i) });
      ctx.fillStyle = INK; ctx.fillRect(xx - s * 0.04, yy - hh * 0.66, s * 0.025, s * 0.025); ctx.fillRect(xx + s * 0.02, yy - hh * 0.66, s * 0.025, s * 0.025);
      const hat = r(), hc = mixHex(colors[Math.floor(r() * colors.length)], haze, fade);
      if (hat < 0.3) shape(ctx, [[xx - s * 0.1, yy - hh * 0.72], [xx, yy - hh * (1.0 + r() * 0.3)], [xx + s * 0.1, yy - hh * 0.72]], hc, { w: 1.4, seed: hash(seed, 'hat', row, i) });
      else if (hat < 0.6) shape(ctx, ellipsePts(xx, yy - hh * 0.76, s * 0.12, s * 0.07, 10), mixHex(P.bone, haze, fade), { w: 1.4, seed: hash(seed, 'tb', row, i) });
      else if (hat < 0.75) shape(ctx, ellipsePts(xx, yy - hh * 0.72, s * 0.11, s * 0.06, 10), INK, { line: false });
    }
  }
}
// mix two hex colours (u = share of b)
export function mixHex(a, b, u) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = (k) => Math.round(((A >> k) & 255) * (1 - u) + ((B >> k) & 255) * u); return '#' + [c(16), c(8), c(0)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
// distant crenellated wall + towers silhouette (ref k21, k30): flat planes, ink outlines, dark arrow-slit windows
export function skyline(ctx, x, y, w, h, { color = P.wallShade, seed = 7, towers = 3 } = {}) {
  const r = mulberry32(hash('sky', seed)); const pts = [[x, y + h, 'c'], [x, y, 'c']]; const mw = 34;
  for (let k = 0; x + k * mw * 2 < x + w; k++) { const xx = x + k * mw * 2; pts.push([xx, y - 22, 'c'], [xx + mw, y - 22, 'c'], [xx + mw, y, 'c'], [xx + mw * 2, y, 'c']); }
  pts.push([x + w, y, 'c'], [x + w, y + h, 'c']);
  shape(ctx, pts, color, { w: 2.4, seed, poly: true });
  blocks(ctx, [x, y, w, h], { rows: Math.max(2, Math.round(h / 60)), cols: Math.round(w / 90), seed: seed + 1, lineW: 1.4, crackP: 0.2, joint: shade(color, 0.7), crackColor: shade(color, 0.3) });
  for (let t = 0; t < towers; t++) { const tx = x + (t + 0.3 + r() * 0.4) * (w / towers), tw = 90 + r() * 50, th = h + 120 + r() * 140;
    shape(ctx, [[tx, y + h, 'c'], [tx, y + h - th, 'c'], [tx + tw / 2, y + h - th - 90 - r() * 60, 'c'], [tx + tw, y + h - th, 'c'], [tx + tw, y + h, 'c']], color, { w: 2.4, seed: hash(seed, 't', t) });
    for (let k = 0; k < 2; k++) shape(ctx, [[tx + tw * 0.42, y + h - th + 40 + k * 70, 'c'], [tx + tw * 0.58, y + h - th + 40 + k * 70, 'c'], [tx + tw * 0.58, y + h - th + 80 + k * 70, 'c'], [tx + tw * 0.42, y + h - th + 80 + k * 70, 'c']], '#0a1420', { w: 1.4, seed: hash(seed, 'w', t, k) }); }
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

// water surface (river, pond): flat colour + rows of short ink ripple dashes that thin out toward the horizon,
// pale highlight dashes, optional reflection band (e.g. under a moon). Ripples drift on 1s (closed form of t).
export function water(ctx, rect, { color = '#0b3f8c', t = 0, seed = 8, rows = 18, flow = 30, light = null, lines = 1 } = {}) {
  const [x, y, w, h] = rect; ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  const r = mulberry32(hash('water', seed)), dk = shade(color, 0.5), lt = shade(color, 1.6);
  if (light) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = light.color || '#cfe6f7'; for (let k = 0; k < 26; k++) { const yy = y + (k / 26) * h, ww = (light.w || 120) * (0.4 + r() * 0.8) * (0.5 + k / 26); ctx.fillRect(light.x - ww / 2 + (r() - 0.5) * 30, yy, ww, 3 + k * 0.25); } ctx.restore(); }
  for (let i = 0; i < rows; i++) {
    const v = i / rows, yy = y + Math.pow(v, 1.6) * h, n = Math.round((6 + v * 14) * lines * w / 1080), L = 18 + v * 90;
    for (let k = 0; k < n; k++) { const xx = x + ((((k + r()) / n) * w + t * flow * (0.5 + v)) % w + w) % w, yj = yy + (r() - 0.5) * (8 + v * 30);
      line(ctx, [[xx - L / 2, yj], [xx, yj - 2 - v * 3], [xx + L / 2, yj]], { w: 1.2 + v * 1.4, color: r() < 0.72 ? dk : lt, seed: hash(seed, 'rp', i, k), taper: 0.5, minPx: 1.4 }); }
  }
}
// ripple rings around something standing in water (cx, cy = waterline centre); u = phase, rings expand on 1s
export function ripples(ctx, cx, cy, rx, { t = 0, n = 3, color = '#cfe6f7', seed = 9, squash = 0.28 } = {}) {
  for (let k = 0; k < n; k++) { const ph = ((t * 0.6 + k / n) % 1), rr = rx * (1 + ph * 1.6), a = 0.7 * (1 - ph);
    line(ctx, ellipsePts(cx, cy, rr, rr * squash, 24).concat([ellipsePts(cx, cy, rr, rr * squash, 24)[0]]), { w: 1.8, color, alpha: a, seed: hash(seed, k), taper: 0.05, gaps: 0 }); }
}

// ---- landscape (v0.6): every distant surface still carries marks (edge density ≈ 0.08 of pixels) ----
// round tree clump: flat dark-teal blob, ink contour, a lit cap on the upper left, leaf dashes, a trunk stub
export function treeClump(ctx, x, y, r, { seed = 1, color = P.tealDark, lit = P.teal } = {}) {
  const rr = mulberry32(hash('tree', seed)); const pts = []; const n = 9;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 0.8 + rr() * 0.35; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.85]); }
  line(ctx, [[x, y + r * 0.6], [x + 2, y + r * 1.25]], { w: 2.4, seed: hash(seed, 'tr') });
  const p = shape(ctx, pts, color, { w: 2.2, seed, gaps: 0.2 });
  ctx.save(); ctx.clip(pathFrom(p)); ctx.fillStyle = lit; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.7, r * 0.5, -0.4, 0, 6.28); ctx.fill(); ctx.restore();
  for (let k = 0; k < 6 + r / 6; k++) { const a = rr() * 6.28, d = rr() * r * 0.7, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8; line(ctx, [[px - r * 0.12, py], [px, py - r * 0.06], [px + r * 0.12, py]], { w: 1.2, seed: hash(seed, 'lf', k), taper: 0.5, color: shade(color, 0.5) }); }
}
// ploughed field: a flat quad with furrow lines converging toward its far edge
export function fieldStrip(ctx, quad, { color = '#3e6fb8', seed = 1, rows = 9 } = {}) {
  shape(ctx, quad, color, { w: 2, seed, poly: false }); const [a, b, c, d] = quad; // a,b near edge; d,c far edge
  for (let k = 1; k < rows; k++) { const u = k / rows; line(ctx, [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]], { w: 1.2, seed: hash(seed, 'fu', k), color: shade(color, 0.6), taper: 0.1 }); }
}
// row of small houses (city on a hill, villages): blocks with pitched roofs, dark windows/doors, varied heights
export function houses(ctx, x, y, w, { h = 90, seed = 1, colors = [P.coral, P.paleRose, P.ochre, '#c8606e'], roof = P.maroon } = {}) {
  const rr = mulberry32(hash('houses', seed)); let xx = x;
  while (xx < x + w) {
    const hw = h * (0.7 + rr() * 0.8), hh = h * (0.7 + rr() * 0.9), col = colors[Math.floor(rr() * colors.length)];
    shape(ctx, [[xx, y, 'c'], [xx, y - hh, 'c'], [xx + hw, y - hh, 'c'], [xx + hw, y, 'c']], col, { w: 1.8, seed: hash(seed, 'h', xx) });
    shape(ctx, [[xx - 6, y - hh, 'c'], [xx + hw / 2, y - hh - hw * 0.45, 'c'], [xx + hw + 6, y - hh, 'c']], rr() < 0.6 ? roof : P.slateDark, { w: 1.8, seed: hash(seed, 'r', xx) });
    for (let k = 0; k < 2; k++) { const wx = xx + hw * (0.2 + k * 0.4), wy = y - hh * 0.7; shape(ctx, [[wx, wy, 'c'], [wx + hw * 0.18, wy, 'c'], [wx + hw * 0.18, wy + hh * 0.25, 'c'], [wx, wy + hh * 0.25, 'c']], '#0a1420', { w: 1.2, seed: hash(seed, 'w', xx, k) }); }
    xx += hw + rr() * h * 0.15;
  }
}
