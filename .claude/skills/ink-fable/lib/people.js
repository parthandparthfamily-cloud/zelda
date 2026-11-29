// people.js — parametric ORIGINAL human characters in the style (STYLE_GUIDE §Characters).
// Construction (measured on ref stills): big head (~1/5 of height), bulbous nose, large ears with spiral, almond eyes
// with lilac sclera + heavy upper lid, tapered brows, flat skin with wrinkle dashes / stubble dots, huge facial hair
// as hair-stroke masses, robes with few long fold lines, long fingers with knuckle creases and gold rings.
// Units: head height = 100 local units. drawPerson(ctx, spec, pose) with pose {x,y,s} placing the FEET at (x,y).
import { P } from './palette.js';
import { shape, line, inkLine, smooth, ellipsePts, pathFrom, wrinkles, stubble, hairStrokes, dashed, tufted, INK } from './ink.js';
import { mulberry32, hash, rand01, noise1 } from './rng.js';
import { FPS, frameOf } from './timing.js';

// ---------- expressions (snap pose-to-pose; MOTION_GUIDE §Acting) ----------
export const EXPR = {
  neutral: { lid: 0.45, brow: 0, browY: 0, eyes: 'almond', mouth: 'closed' },
  weary: { lid: 0.6, brow: -0.15, browY: 2, eyes: 'almond', mouth: 'closed' },
  smug: { lid: 0.68, brow: 0.25, browY: 4, eyes: 'almond', mouth: 'smile' },
  alert: { lid: 0.18, brow: -0.25, browY: -6, eyes: 'almond', mouth: 'closed' },
  shock: { lid: 0, brow: -0.4, browY: -12, eyes: 'disc', mouth: 'shock' },
  laugh: { lid: 1, brow: -0.2, browY: -4, eyes: 'arc', mouth: 'laugh' },
  content: { lid: 1, brow: -0.1, browY: -2, eyes: 'arc', mouth: 'smile' },
  stern: { lid: 0.4, brow: 0.45, browY: 6, eyes: 'almond', mouth: 'frown' },
  sceptic: { lid: 0.5, brow: 0.4, browY: 4, browR: -0.35, browYR: -8, lidR: 0.25, eyes: 'almond', mouth: 'closed' },
  ashamed: { lid: 1, brow: -0.25, browY: 4, eyes: 'closed', mouth: 'frown' },
  grin: { lid: 0.55, brow: 0.3, browY: 2, eyes: 'almond', mouth: 'grin' },
};
// Blink: 2 frames closing, 3 closed, 3 opening (measured, ~8 frames). Returns lid override or null.
export function blinkLid(t, times = [], base = 0.45) {
  for (const b of times) { const f = (t - b) * FPS; if (f >= 0 && f < 8) { if (f < 2) return base + (1 - base) * (f + 1) / 2; if (f < 5) return 1; return 1 - (1 - base) * (f - 4) / 3; } }
  return null;
}
// Lip flap for quoted speech: shapes cycle on 2s (2–3 frames each), not phoneme-accurate. speaking: [[t0,t1],...]
const FLAP = ['talkA', 'open', 'closed', 'talkO', 'talkA', 'smallOpen'];
export function mouthAt(t, speaking = [], rest = 'closed', seed = 1) {
  for (const [a, b] of speaking) if (t >= a && t < b) { const slot = Math.floor(frameOf(t - a) / 2); return FLAP[Math.floor(rand01(seed, slot) * FLAP.length)]; }
  return rest;
}

// ---------- head ----------
// spec: {skin:[fill,dark], headShape:'egg'|'wide'|'long'|'round', nose:'bulb'|'long'|'hook', noseColor?, ears:1,
//        hair:'bald'|'fringe'|'cap', hairColor, beard:'long'|'short'|'none'|'goatee', beardColor,
//        moustache:'curl'|'droop'|'brush'|'none', stubble:bool, age:0..1 (wrinkles), brows:0..2, hat:{type,color,jewel}}
// pose: {turn:-1..1 (0 front), tilt (rad), look:[-1..1,-1..1], lid, brow, browY, eyes, mouth, expr}
export function drawHead(ctx, spec, pose = {}, seed = 1) {
  const ex = { ...EXPR[pose.expr || 'neutral'], ...pose };
  const [skin, skinD] = spec.skin || [P.rose, P.roseDark];
  const shp = { egg: [44, 60], wide: [52, 58], long: [38, 68], round: [48, 54] }[spec.headShape || 'egg'];
  const rx = shp[0], ry = shp[1], tr = Math.max(-1, Math.min(1, ex.turn || 0));
  const fx = tr * rx * 0.42; // face centre shift for 3/4 views
  ctx.save(); ctx.rotate(ex.tilt || 0);
  const S = (k) => hash(seed, k);
  // ears (behind skull)
  const earY = 4, earR = rx * 0.36;
  for (const side of [-1, 1]) {
    if (tr * side > 0.55) continue; // far ear hidden in 3/4
    const exx = side * rx * (1 - Math.max(0, -tr * side) * 0.1) + fx * 0.25;
    const ep = [[exx, earY - earR], [exx + side * earR * 0.85, earY - earR * 0.7], [exx + side * earR * 0.95, earY + earR * 0.2], [exx + side * earR * 0.4, earY + earR], [exx, earY + earR * 0.6]];
    shape(ctx, ep, skin, { w: 2.6, seed: S('ear' + side) });
    line(ctx, [[exx + side * earR * 0.25, earY - earR * 0.4], [exx + side * earR * 0.62, earY - earR * 0.3], [exx + side * earR * 0.55, earY + earR * 0.25], [exx + side * earR * 0.25, earY + earR * 0.2]], { w: 1.8, seed: S('earin' + side) });
  }
  // skull / face outline
  const jowl = spec.headShape === 'wide' ? 1.12 : 1;
  const sk = [[0 + fx * 0.15, -ry], [rx * 0.72, -ry * 0.86], [rx, -ry * 0.3], [rx * 0.98 * jowl, ry * 0.25], [rx * 0.8 * jowl, ry * 0.7], [rx * 0.35 + fx * 0.3, ry], [-rx * 0.35 + fx * 0.3, ry], [-rx * 0.8 * jowl, ry * 0.7], [-rx * 0.98 * jowl, ry * 0.25], [-rx, -ry * 0.3], [-rx * 0.72, -ry * 0.86]];
  const skull = shape(ctx, sk, skin, { w: 3.0, seed: S('skull'), gaps: 0.3 });
  // hair fringe (sides) for bald/fringe
  if (spec.hair === 'fringe') {
    for (const side of [-1, 1]) {
      if (tr * side > 0.6) continue;
      const base = [[side * rx * 0.97, -ry * 0.5], [side * rx * 1.08, -ry * 0.22], [side * rx * 1.04, ry * 0.12], [side * rx * 0.92, ry * 0.02], [side * rx * 0.9, -ry * 0.32]];
      const poly = tufted(smooth(base, true), { amp: 4, every: 6, seed: S('fr' + side) });
      shape(ctx, poly, spec.hairColor || P.ash, { poly: true, w: 1.7, seed: S('frl' + side), gaps: 0.2 });
      hairStrokes(ctx, poly, [side > 0 ? rx * 0.82 : -rx * 1.15, -ry * 0.55, rx * 0.35, ry * 0.8], { n: 26, len: 16, seed: S('frh' + side), dir: Math.PI / 2 + side * 0.3, width: 1.2 });
    }
  }
  // forehead wrinkles (age), crow's feet, cheek creases
  const age = spec.age ?? 0.5;
  if (age > 0.2) wrinkles(ctx, [-rx * 0.68 + fx, -ry * 0.78, rx * 1.36, ry * 0.5], { rows: Math.round(3 + age * 5), seed: S('fw'), density: 0.55 + age * 0.4, width: 1.4, dash: [0.35, 0.95], curve: 0.08 });
  // glabella creases between the brows + temple lines (ref fullres/0205)
  if (age > 0.3) for (const side of [-1, 1]) line(ctx, [[fx + side * rx * 0.08, -ry * 0.32], [fx + side * rx * 0.12, -ry * 0.2], [fx + side * rx * 0.07, -ry * 0.1]], { w: 1.5, seed: S('gl' + side), taper: 0.5 });
  // eyes
  const eyY = -ry * 0.08, sep = rx * 0.47, ew = rx * 0.42, eh = ew * 0.48;
  const look = ex.look || [0, 0];
  for (const side of [-1, 1]) {
    const far = tr * side < -0.3; const sq = far ? 1 - Math.min(0.5, Math.abs(tr) * 0.5) : 1;
    const cx = fx + side * sep * (far ? 0.8 : 1) + tr * 4, cy = eyY;
    const lid = side > 0 && ex.lidR != null ? ex.lidR : ex.lid;
    drawEye(ctx, cx, cy, ew * sq, eh, { lid, mode: ex.eyes, look, skin, side, seed: S('eye' + side), age });
    // brow
    const bAng = (side > 0 && ex.browR != null ? ex.browR : ex.brow) || 0, bY = (side > 0 && ex.browYR != null ? ex.browYR : ex.browY) || 0;
    const by = cy - eh * 1.6 + bY * 0.8, bw = ew * 1.25 * sq;
    if ((spec.brows ?? 1) > 0) {
      const thick = spec.brows === 2 ? 5.5 : 3.4;
      const inner = [cx - side * bw * 0.55, by + bAng * 10], outer = [cx + side * bw * 0.6, by - bAng * 6 - 2];
      line(ctx, [inner, [(inner[0] + outer[0]) / 2, by - 5 + bAng * 2], outer], { w: thick, heavy: 0.4, taper: 0.4, seed: S('brow' + side), color: spec.browColor || INK });
    }
    if (age > 0.35 && ex.eyes !== 'disc') { // crow's feet fan + eye bags
      for (let k = 0; k < 3; k++) line(ctx, [[cx + side * ew * 1.05, cy - 2 + k * 6], [cx + side * ew * (1.3 + 0.1 * k), cy - 6 + k * 9]], { w: 1.3, seed: S('cf' + side + k) });
      dashed(ctx, [[cx - ew * 0.8, cy + eh * 1.1], [cx, cy + eh * 1.55], [cx + ew * 0.8, cy + eh * 1.1]], { seed: S('bag' + side), w: 1.4 });
    }
  }
  // stubble (jaw) — dots over a slightly purple flat
  if (spec.stubble) { // lilac tint + small dots over the lower face (ref fullres/0860)
    const jp = smooth([[-rx * 0.86 + fx * 0.2, ry * 0.3], [-rx * 0.7 + fx * 0.3, ry * 0.78], [fx * 0.3, ry * 0.98], [rx * 0.7 + fx * 0.3, ry * 0.78], [rx * 0.86 + fx * 0.2, ry * 0.3], [rx * 0.4 + fx, ry * 0.5], [fx, ry * 0.56], [-rx * 0.4 + fx, ry * 0.5]], true);
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = P.stubble; ctx.fill(pathFrom(jp)); ctx.restore();
    stubble(ctx, jp, [-rx, ry * 0.25, rx * 2, ry * 0.8], { n: 220, seed: S('stb'), len: 3.2, width: 1.0 });
  }
  // beard (under mouth/moustache)
  const bc = spec.beardColor || P.ash;
  if (spec.beard && spec.beard !== 'none') {
    const L = spec.beard === 'long' ? ry * 2.2 : spec.beard === 'goatee' ? ry * 1.2 : ry * 1.15;
    const bw = spec.beard === 'goatee' ? rx * 0.35 : rx * 1.02;
    const bp = [[-bw + fx * 0.2, ry * 0.05], [-bw * 1.05 + fx * 0.3, ry * 0.6], [-bw * 0.75 + fx * 0.5, ry * 0.2 + L * 0.75], [fx * 0.6, ry * 0.1 + L], [bw * 0.75 + fx * 0.5, ry * 0.2 + L * 0.75], [bw * 1.05 + fx * 0.3, ry * 0.6], [bw + fx * 0.2, ry * 0.05], [fx + rx * 0.2, ry * 0.5], [fx - rx * 0.2, ry * 0.5]];
    const bpoly = tufted(smooth(bp, true), { amp: 9, every: 9, seed: S('bt'), from: 0.05, to: 0.62 });
    shape(ctx, bpoly, bc, { poly: true, w: 1.8, gaps: 0.25, seed: S('beard'), heavy: 0.5 });
    const box = [-bw * 1.15 + fx, ry * 0.0, bw * 2.3, L * 1.1];
    hairStrokes(ctx, bpoly, box, { n: Math.round(150 * (L / ry)), len: L * 0.22, seed: S('bh'), dir: Math.PI / 2, curl: 0.5, width: 1.3, color: INK, alpha: 0.9 });
    hairStrokes(ctx, bpoly, box, { n: Math.round(60 * (L / ry)), len: L * 0.2, seed: S('bh2'), dir: Math.PI / 2, curl: 0.5, width: 2.2, color: '#eef3f6', alpha: 0.55 });
  }
  // nose
  const nc = spec.noseColor || skin, nx = fx + tr * 14, ny = ry * 0.3;
  const nk = spec.nose || 'bulb', nw = rx * (nk === 'bulb' ? 0.4 : 0.28), nl = nk === 'long' ? ry * 0.62 : ry * 0.5;
  const np = [[nx - nw * 0.3 - tr * 4, ny - nl], [nx + nw * 0.35, ny - nl * 0.6], [nx + nw * 1.0 + tr * 8, ny - nl * 0.05], [nx + nw * 0.8 + tr * 10, ny + nw * 0.5], [nx + tr * 10, ny + nw * 0.75], [nx - nw * 0.8 + tr * 10, ny + nw * 0.5], [nx - nw * 1.0 + tr * 8, ny - nl * 0.05], [nx - nw * 0.4, ny - nl * 0.6]];
  // bulb: a closed, fully inked rounded shape (ref fullres/0860, 0205); bridge = two thin broken lines
  const bulb = [[nx - nw * 0.55 + tr * 6, ny - nl * 0.35], [nx + nw * 0.55 + tr * 8, ny - nl * 0.35], [nx + nw * 1.05 + tr * 10, ny + nw * 0.05], [nx + nw * 0.95 + tr * 10, ny + nw * 0.6], [nx + nw * 0.35 + tr * 10, ny + nw * 0.85], [nx + tr * 10, ny + nw * 0.62], [nx - nw * 0.35 + tr * 10, ny + nw * 0.85], [nx - nw * 0.95 + tr * 10, ny + nw * 0.6], [nx - nw * 1.05 + tr * 8, ny + nw * 0.05]];
  shape(ctx, bulb, nc, { w: 2.6, seed: S('bulb'), gaps: 0.35, heavy: 1.0 });
  for (const sd of [-1, 1]) line(ctx, [[nx + sd * nw * 0.3 + tr * 2, ny - nl], [nx + sd * nw * 0.42 + tr * 4, ny - nl * 0.6], [nx + sd * nw * 0.55 + tr * 6, ny - nl * 0.3]], { w: 1.6, seed: S('br' + sd), taper: 0.5 });
  for (const sd of [-1, 1]) line(ctx, [[nx + sd * nw * 0.62 + tr * 10, ny + nw * 0.32], [nx + sd * nw * 0.42 + tr * 10, ny + nw * 0.55], [nx + sd * nw * 0.22 + tr * 10, ny + nw * 0.45]], { w: 1.8, seed: S('nos' + sd) });
  if (nk === 'hook') line(ctx, [[nx - 2, ny - nl], [nx + nw * 0.6, ny - nl * 0.5]], { w: 2, seed: S('hk') });
  // mouth
  const my = ry * 0.66, mw = rx * 0.4;
  drawMouth(ctx, fx + tr * 8, my, mw, ex.mouth || 'closed', { skin: skinD, seed: S('m') });
  // moustache over mouth
  if (spec.moustache && spec.moustache !== 'none') drawMoustache(ctx, nx, ny + nw * 0.7, rx, spec.moustache, spec.moustacheColor || INK, S('mo'));
  // cheek creases
  for (const side of [-1, 1]) {
    line(ctx, [[nx + side * nw * 1.15, ny - nl * 0.15], [nx + side * nw * 1.75, ny + nw * 0.9], [nx + side * rx * 0.62, my + 4]], { w: 1.9, seed: S('ck' + side), taper: 0.45 });
    if (age > 0.25) line(ctx, [[fx + side * rx * 0.25, eyY + eh * 2.4], [fx + side * rx * 0.55, eyY + eh * 2.9], [fx + side * rx * 0.8, eyY + eh * 2.3]], { w: 1.4, seed: S('cb' + side), taper: 0.5 });
  }
  if (!spec.beard || spec.beard === 'none') line(ctx, [[fx - rx * 0.18, ry * 0.84], [fx, ry * 0.88], [fx + rx * 0.18, ry * 0.84]], { w: 1.5, seed: S('chin'), taper: 0.5 });
  // hat / headwear
  if (spec.hat) drawHat(ctx, spec.hat, rx, ry, fx, S('hat'));
  ctx.restore();
  return { rx, ry, fx, eyeY: eyY, mouthY: my, chinY: ry };
}
export function drawEye(ctx, cx, cy, ew, eh, { lid = 0.45, mode = 'almond', look = [0, 0], skin = P.rose, side = 1, seed = 1, age = 0.5 } = {}) {
  if (mode === 'disc') { // shock eyes: big lilac discs + dot pupil
    const r = ew * 0.78; shape(ctx, ellipsePts(cx, cy, r, r * 1.05, 16), P.lilacSclera, { w: 3, seed });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + look[0] * r * 0.3, cy + look[1] * r * 0.3, r * 0.17, 0, 6.28); ctx.fill(); return;
  }
  if (mode === 'arc' || lid >= 0.97 || mode === 'closed') { // closed: lid line (arc up for happy, flat for closed)
    const up = mode === 'arc' ? -1 : 0.4;
    line(ctx, [[cx - ew, cy + 2], [cx, cy + up * eh * 0.9], [cx + ew, cy + 2]], { w: 3.2, heavy: 0.6, seed });
    return;
  }
  const al = [[cx - ew, cy, 'c'], [cx - ew * 0.4, cy - eh], [cx + ew * 0.45, cy - eh * 0.95], [cx + ew, cy - eh * 0.05, 'c'], [cx + ew * 0.4, cy + eh * 0.75], [cx - ew * 0.45, cy + eh * 0.7]];
  const poly = smooth(al, true, 8);
  ctx.save(); ctx.fillStyle = P.lilacSclera; ctx.fill(pathFrom(poly)); ctx.clip(pathFrom(poly));
  const pr = eh * 0.62; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + look[0] * ew * 0.45, cy + eh * 0.05 + look[1] * eh * 0.4, pr, 0, 6.28); ctx.fill();
  // upper lid (skin) covering `lid` fraction from the top
  const ly = cy - eh + lid * eh * 1.8; ctx.fillStyle = skin; ctx.fillRect(cx - ew * 1.2, cy - eh * 2, ew * 2.4, ly - (cy - eh * 2));
  ctx.restore();
  // heavy lid line along the lid edge, thin lower lid
  const lidPts = []; for (let k = 0; k <= 8; k++) { const u = k / 8, x = cx - ew + u * 2 * ew; const top = cy - eh * Math.sin(Math.PI * u) * 0.98; lidPts.push([x, Math.max(top, Math.min(ly, cy + eh * 0.5))]); }
  inkLine(ctx, lidPts, { w: 4.2, heavy: 0.5, taper: 0.25, seed, gaps: 0 });
  line(ctx, [[cx - ew * 0.75, cy + eh * 0.55], [cx, cy + eh * 0.85], [cx + ew * 0.8, cy + eh * 0.45]], { w: 1.4, seed: seed + 1, taper: 0.45 });
  if (lid < 0.7) line(ctx, [[cx - ew * 0.8, cy - eh * 1.25], [cx, cy - eh * 1.5], [cx + ew * 0.8, cy - eh * 1.2]], { w: 1.4, seed: seed + 2, taper: 0.5 }); // lid crease
}
export function drawMouth(ctx, x, y, w, kind, { skin = P.roseDark, seed = 1 } = {}) {
  const dark = '#3a0f14', T = P.teeth;
  const open = (h, teethTop = true, teethBot = false, ww = w) => {
    const pts = [[x - ww, y, 'c'], [x - ww * 0.5, y - h * 0.35], [x + ww * 0.5, y - h * 0.35], [x + ww, y, 'c'], [x + ww * 0.5, y + h], [x - ww * 0.5, y + h]];
    const poly = smooth(pts, true); ctx.save(); ctx.fillStyle = dark; ctx.fill(pathFrom(poly)); ctx.clip(pathFrom(poly));
    ctx.fillStyle = T; if (teethTop) { for (let i = -3; i <= 2; i++) ctx.fillRect(x + i * ww * 0.3 + 1, y - h, ww * 0.28 - 2, h * 0.55); }
    if (teethBot) for (let i = -2; i <= 1; i++) ctx.fillRect(x + i * ww * 0.32 + 1, y + h * 0.6, ww * 0.3 - 2, h * 0.5);
    ctx.fillStyle = '#c4505a'; ctx.beginPath(); ctx.ellipse(x, y + h * 0.95, ww * 0.45, h * 0.3, 0, 0, 6.28); ctx.fill();
    ctx.restore(); inkLine(ctx, poly, { closed: true, w: 2.6, seed, gaps: 0.1 });
  };
  switch (kind) {
    case 'smile': line(ctx, [[x - w, y - 4], [x, y + 6], [x + w, y - 4]], { w: 2.6, seed }); break;
    case 'frown': line(ctx, [[x - w * 0.9, y + 5], [x, y - 2], [x + w * 0.9, y + 5]], { w: 2.6, seed }); break;
    case 'smallOpen': open(w * 0.25, false, false, w * 0.35); break;
    case 'talkO': open(w * 0.5, false, false, w * 0.4); break;
    case 'talkA': open(w * 0.35, true, false, w * 0.7); break;
    case 'open': open(w * 0.55, true, false, w * 0.6); break;
    case 'grin': open(w * 0.45, true, true, w * 1.05); break;
    case 'laugh': open(w * 0.95, true, false, w * 1.0); break;
    case 'shock': open(w * 0.8, false, true, w * 0.8); break;
    default: line(ctx, [[x - w * 0.8, y], [x, y + 2], [x + w * 0.8, y - 1]], { w: 2.4, seed });
  }
}
export function drawMoustache(ctx, x, y, rx, kind, color, seed) {
  const w = rx * (kind === 'curl' ? 1.05 : 0.75);
  for (const side of [-1, 1]) {
    const s = side;
    if (kind === 'curl') line(ctx, [[x + s * w * 0.62, y + 10], [x + s * w * 0.92, y + 4], [x + s * w * 1.02, y - 12], [x + s * w * 0.9, y - 22], [x + s * w * 0.8, y - 14]], { w: 7, taper: 0.5, heavy: 0, seed: hash(seed, 'curl', s), color });
    const pts = kind === 'curl'
      ? [[x, y - 4], [x + s * w * 0.3, y - 7], [x + s * w * 0.62, y - 2], [x + s * w * 0.8, y + 6], [x + s * w * 0.6, y + 16], [x + s * w * 0.3, y + 15], [x, y + 9]]
      : kind === 'droop'
        ? [[x, y - 4], [x + s * w * 0.45, y - 2], [x + s * w * 0.85, y + 20], [x + s * w * 0.7, y + 34], [x + s * w * 0.4, y + 14], [x, y + 8]]
        : [[x, y - 4], [x + s * w * 0.6, y - 2], [x + s * w * 0.75, y + 10], [x, y + 10]];
    const poly = shape(ctx, pts, color, { w: 2.2, seed: hash(seed, s) });
    hairStrokes(ctx, poly, [x + Math.min(0, s * w), y - 22, w, 50], { n: 28, len: 14, seed: hash(seed, 'h', s), dir: s > 0 ? 0.25 : Math.PI - 0.25, width: 0.9, color: '#3a4a40', alpha: 0.8 });
  }
}
export function drawHat(ctx, hat, rx, ry, fx, seed) {
  const c = hat.color || P.bone;
  if (hat.type === 'cap') { shape(ctx, [[-rx * 0.97, -ry * 0.5], [-rx * 0.86, -ry * 0.86], [-rx * 0.45, -ry * 1.04], [fx * 0.2, -ry * 1.08], [rx * 0.45, -ry * 1.04], [rx * 0.86, -ry * 0.86], [rx * 0.97, -ry * 0.5], [rx * 0.4, -ry * 0.6], [fx * 0.2, -ry * 0.63], [-rx * 0.4, -ry * 0.6]], c, { w: 2.4, seed }); for (let k = 0; k < 4; k++) dashed(ctx, [[-rx * 0.8 + k * rx * 0.5, -ry * 0.62], [-rx * 0.7 + k * rx * 0.48, -ry * 0.95]], { seed: hash(seed, k), w: 1.2 }); return; }
  if (hat.type === 'turban') {
    const h = ry * 1.2, poly = shape(ctx, [[-rx * 1.12, -ry * 0.5], [-rx * 1.3, -ry * 1.1], [-rx * 0.8, -ry * 0.6 - h], [fx * 0.2, -ry * 0.65 - h * 1.08], [rx * 0.8, -ry * 0.6 - h], [rx * 1.3, -ry * 1.1], [rx * 1.12, -ry * 0.5], [fx * 0.2, -ry * 0.62]], c, { w: 2.8, seed });
    for (let k = 0; k < 5; k++) dashed(ctx, [[-rx * 1.1, -ry * (0.75 + k * 0.22)], [fx * 0.2, -ry * (0.55 + k * 0.28) - 8], [rx * 1.1, -ry * (0.8 + k * 0.2)]], { seed: hash(seed, k), w: 1.5 });
    if (hat.jewel) { shape(ctx, ellipsePts(fx * 0.2, -ry * 1.15, rx * 0.2, rx * 0.26, 12), P.mustard, { w: 2, seed: seed + 5 }); shape(ctx, ellipsePts(fx * 0.2, -ry * 1.15, rx * 0.12, rx * 0.17, 12), hat.jewel, { w: 1.6, seed: seed + 6 }); }
    if (hat.tall) shape(ctx, [[-rx * 0.45 + fx * 0.2, -ry * 0.6 - h * 0.9], [-rx * 0.4 + fx * 0.2, -ry * 0.6 - h * 2.2], [fx * 0.2, -ry * 0.6 - h * 2.35], [rx * 0.4 + fx * 0.2, -ry * 0.6 - h * 2.2], [rx * 0.45 + fx * 0.2, -ry * 0.6 - h * 0.9]], c, { w: 2.4, seed: seed + 9 });
    return;
  }
  if (hat.type === 'cone') { const h = ry * (hat.h || 2.2); shape(ctx, [[-rx * 0.95, -ry * 0.45], [-rx * 0.55, -ry * 0.5 - h * 0.6], [fx * 0.2 + rx * 0.05, -ry * 0.5 - h], [rx * 0.55, -ry * 0.5 - h * 0.6], [rx * 0.95, -ry * 0.45], [fx * 0.2, -ry * 0.58]], c, { w: 2.6, seed }); for (let k = 0; k < 4; k++) line(ctx, [[-rx * 0.4 + k * rx * 0.25, -ry * 0.6], [-rx * 0.2 + k * rx * 0.15, -ry * 0.5 - h * 0.7]], { w: 1.2, seed: hash(seed, k) }); return; }
  if (hat.type === 'helmet') { shape(ctx, [[-rx * 1.08, -ry * 0.35], [-rx * 1.0, -ry * 0.95], [-rx * 0.4, -ry * 1.35], [fx * 0.15, -ry * 1.9, 'c'], [rx * 0.4, -ry * 1.35], [rx * 1.0, -ry * 0.95], [rx * 1.08, -ry * 0.35], [fx * 0.2, -ry * 0.48]], c || P.slate, { w: 2.8, seed }); line(ctx, [[-rx * 1.05, -ry * 0.48], [fx * 0.2, -ry * 0.6], [rx * 1.05, -ry * 0.48]], { w: 2.2, seed: seed + 1 }); for (let k = 0; k < 3; k++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(fx * 0.2, -ry * (0.8 + k * 0.25), 3, 0, 6.28); ctx.fill(); } }
}

// ---------- body ----------
// spec.body: {build:'lean'|'stout'|'broad', robe:[fill,dark], sash?, sleeves:'wide'|'fitted', armor?:bool}
// pose: {x,y,s, turn, lean, head:{...head pose}, armL/armR:{hand:[x,y] (relative to shoulder, local units) | angle, grip:'relaxed'|'point'|'fist'|'open', ring}, walk: phase (cycles), bob}
const BUILD = { lean: { sh: 170, waist: 150, hem: 250, belly: 0 }, stout: { sh: 200, waist: 250, hem: 280, belly: 1 }, broad: { sh: 240, waist: 200, hem: 260, belly: 0.3 } };
export function drawPerson(ctx, spec, pose = {}, seed = 1) {
  const b = BUILD[spec.body?.build || 'lean'], [robe, robeD] = spec.body?.robe || [P.teal, P.tealDark];
  const s = pose.s ?? 1, tr = pose.turn || 0;
  ctx.save(); ctx.translate(pose.x || 0, pose.y || 0); ctx.scale(s, s); ctx.rotate(pose.lean || 0);
  const walk = pose.walk; const bob = walk != null ? -Math.abs(Math.sin(walk * Math.PI * 2)) * 8 : 0; ctx.translate(0, bob);
  const shY = -380, hemY = -28, neckY = -405, fxs = tr * 30;
  // feet (slippers) under the hem
  for (const side of [-1, 1]) {
    const step = walk != null ? Math.sin(walk * Math.PI * 2 + (side > 0 ? 0 : Math.PI)) : 0;
    const fx = side * 42 + fxs * 0.3, fy = -6 + (step > 0 ? -step * 10 : 0), fs = 1 + step * 0.12;
    shape(ctx, [[fx - 30 * fs, fy], [fx - 26 * fs, fy - 22], [fx, fy - 28], [fx + 26 * fs, fy - 20], [fx + 30 * fs, fy]], spec.shoes || P.ochre, { w: 2.4, seed: hash(seed, 'ft', side) });
  }
  const arms = [['armL', -1], ['armR', 1]];
  // back arm first if turned
  const drawArm = (key, side) => { const a = pose[key] || {}; armAt(ctx, spec, a, side * (b.sh / 2 - 14) + fxs, shY + 26, side, robe, robeD, hash(seed, key)); };
  if (tr > 0.3) drawArm('armL', -1); if (tr < -0.3) drawArm('armR', 1);
  // robe / torso
  const sw = walk != null ? Math.sin(walk * Math.PI * 2) * 10 : 0;
  const bel = b.belly;
  const torso = [[-36 + fxs, neckY + 2], [-b.sh / 2 + fxs, shY + 18], [-b.sh / 2 - 6 - bel * 40 + fxs * 0.5, -230], [-b.hem / 2 + sw, hemY, 'c'], [b.hem / 2 + sw, hemY, 'c'], [b.sh / 2 + 6 + bel * 40 + fxs * 0.5, -230], [b.sh / 2 + fxs, shY + 18], [36 + fxs, neckY + 2]];
  const tp = shape(ctx, torso, robe, { w: 3.2, seed: hash(seed, 'torso') });
  // fold lines (2–4 long thin lines), collar
  const rr = mulberry32(hash(seed, 'folds'));
  for (let k = 0; k < 7; k++) { const x0 = -b.hem * 0.42 + k * b.hem * 0.14 + (rr() - 0.5) * 20; const top = -300 + rr() * 140; line(ctx, [[x0 * 0.55 + fxs * 0.4, top], [x0 * 0.8 + sw * 0.5 + (rr() - 0.5) * 16, (top + hemY) / 2], [x0 + sw, hemY - 6 - rr() * 40]], { w: 1.6, seed: hash(seed, 'fold', k), taper: 0.4 }); }
  for (let k = 0; k < 9; k++) dashed(ctx, [[-b.sh * 0.42 + fxs, shY + 30 + k * 16], [-b.sh * 0.2 + fxs, shY + 36 + k * 16]], { seed: hash(seed, 'st', k), w: 1.1, on: 0.3, off: 0.2 });
  line(ctx, [[fxs - 4, neckY + 10], [fxs + 2, -250]], { w: 1.8, seed: hash(seed, 'placket') });
  if (spec.body?.armor) { stubble(ctx, tp, [-b.sh, shY, b.sh * 2, 300], { n: 260, len: 6, seed: hash(seed, 'mail'), width: 1.4, alpha: 0.7 }); }
  if (spec.body?.sash) { const sy = -250; shape(ctx, [[-b.sh / 2 - 12 - bel * 30, sy - 18], [b.sh / 2 + 12 + bel * 30, sy - 18], [b.sh / 2 + 14 + bel * 30, sy + 18], [-b.sh / 2 - 14 - bel * 30, sy + 18]], spec.body.sash, { w: 2.2, seed: hash(seed, 'sash') }); shape(ctx, [[fxs - 14, sy], [fxs + 18, sy], [fxs + 26 + sw, sy + 140], [fxs - 4 + sw, sy + 150]], spec.body.sash, { w: 2, seed: hash(seed, 'tail') }); }
  if (bel) dashed(ctx, [[-b.sh * 0.45, -230], [0, -150], [b.sh * 0.45, -230]], { seed: hash(seed, 'belly'), w: 1.6 });
  // head on neck
  ctx.save(); ctx.translate(fxs * 0.6, neckY - 50); const hp = { turn: tr, ...(pose.head || {}) }; drawHead(ctx, spec, hp, hash(seed, 'head')); ctx.restore();
  // front arms
  if (tr <= 0.3) drawArm('armL', -1); if (tr >= -0.3) drawArm('armR', 1);
  ctx.restore();
}
// 2-bone IK arm with a wide sleeve; a.hand = target relative to shoulder (local units). Elbow bends outward/down.
export function ik2(sx, sy, tx, ty, l1, l2, bend = 1) {
  const dx = tx - sx, dy = ty - sy; let d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const ea = a - bend * c; return [sx + Math.cos(ea) * l1, sy + Math.sin(ea) * l1];
}
function armAt(ctx, spec, a, sx, sy, side, robe, robeD, seed) {
  const l1 = 140, l2 = 135;
  const tgt = a.hand ? [sx + a.hand[0], sy + a.hand[1]] : [sx + side * 40, sy + 230];
  const [ex, ey] = ik2(sx, sy, tgt[0], tgt[1], l1, l2, a.bend ?? side);
  const [hx, hy] = (() => { const d = Math.hypot(tgt[0] - ex, tgt[1] - ey) || 1; return [ex + (tgt[0] - ex) / d * l2, ey + (tgt[1] - ey) / d * l2]; })();
  const wide = (spec.body?.sleeves || 'wide') === 'wide';
  const seg = (x0, y0, x1, y1, w0, w1, k) => { const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang); shape(ctx, [[x0 + nx * w0, y0 + ny * w0, 'c'], [x1 + nx * w1, y1 + ny * w1, 'c'], [x1 - nx * w1, y1 - ny * w1, 'c'], [x0 - nx * w0, y0 - ny * w0, 'c']], robe, { w: 2.8, seed: hash(seed, k) }); };
  ctx.save(); ctx.fillStyle = robe; ctx.beginPath(); ctx.arc(ex, ey, 25, 0, 6.28); ctx.fill(); ctx.restore();
  seg(sx, sy, ex, ey, 26, 24, 'u'); seg(ex, ey, hx, hy, 24, wide ? 40 : 22, 'l');
  { const mx = (sx + ex) / 2, my = (sy + ey) / 2, ang0 = Math.atan2(ey - sy, ex - sx); for (let k = -1; k <= 1; k += 2) line(ctx, [[mx + Math.cos(ang0 + 1.57) * 14 * k, my + Math.sin(ang0 + 1.57) * 14 * k], [ex + Math.cos(ang0 + 1.57) * 18 * k + (hx - ex) * 0.4, ey + Math.sin(ang0 + 1.57) * 18 * k + (hy - ey) * 0.4]], { w: 1.3, seed: hash(seed, 'sf', k) }); }
  const ang = Math.atan2(hy - ey, hx - ex);
  drawHand(ctx, hx + Math.cos(ang) * 6, hy + Math.sin(ang) * 6, ang, a.grip || 'relaxed', spec.skin?.[0] || P.rose, side, hash(seed, 'hand'), a.ring, 0.72);
}
// hand: palm + long fingers with knuckle creases + nails; grips: relaxed, point (index up), fist, open, hold
export function drawHand(ctx, x, y, ang, grip = 'relaxed', skin = P.rose, side = 1, seed = 1, ring = false, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2); ctx.scale(scale * side, scale);
  const palm = shape(ctx, [[-26, -6], [26, -6], [30, 34], [18, 52], [-18, 52], [-28, 32]], skin, { w: 2.6, seed });
  const fingers = grip === 'fist' ? [] : grip === 'point' ? [[-10, 0]] : [[-18, 0], [-6, 0], [6, 0], [18, 0]];
  const len = grip === 'point' ? [0, 78] : grip === 'open' ? [62, 70, 68, 56] : [52, 60, 58, 46];
  const curl = grip === 'relaxed' ? 0.35 : 0;
  (grip === 'point' ? [[-6, 1]] : fingers.map((f, i) => [f[0], i])).forEach(([fx, i]) => {
    const L = grip === 'point' ? 80 : len[i]; const x0 = fx, y0 = 48, x1 = fx + (grip === 'open' ? (fx * 0.3) : 0), y1 = 48 + L * (1 - curl * 0.3);
    shape(ctx, [[x0 - 6, y0], [x1 - 6, y1 - 6], [x1, y1 + 2], [x1 + 6, y1 - 6], [x0 + 6, y0]], skin, { w: 2.2, seed: hash(seed, 'f', i) });
    for (let k = 1; k <= 2; k++) line(ctx, [[x0 - 4 + (x1 - x0) * k / 3, y0 + (y1 - y0) * k / 3], [x0 + 4 + (x1 - x0) * k / 3, y0 + (y1 - y0) * k / 3]], { w: 1.2, seed: hash(seed, 'k', i, k) });
    shape(ctx, ellipsePts(x1, y1 - 7, 3.5, 5, 8), '#f3b4b0', { w: 1, seed: hash(seed, 'n', i) });
    if (ring && i === 1) shape(ctx, ellipsePts(x0 + (x1 - x0) * 0.33, y0 + (y1 - y0) * 0.33, 9, 6, 10), P.mustard, { w: 1.8, seed: hash(seed, 'ring') });
  });
  if (grip === 'point' || grip === 'fist') { shape(ctx, [[-24, 40], [22, 40], [24, 64], [-22, 66]], skin, { w: 2.4, seed: hash(seed, 'curl') }); for (let k = 0; k < 3; k++) line(ctx, [[-14 + k * 12, 44], [-14 + k * 12, 62]], { w: 1.3, seed: hash(seed, 'cl', k) }); }
  shape(ctx, [[side > 0 ? 26 : 26, 10], [44, 24], [46, 40], [32, 36]], skin, { w: 2.2, seed: hash(seed, 'thumb') });
  ctx.restore();
}

// World position of the head centre for a drawPerson pose (use it to frame shots: frame(headAt(pose).x, .y, zoom)).
export function headAt(pose = {}) { const s = pose.s ?? 1, tr = pose.turn || 0; return { x: (pose.x || 0) + tr * 30 * 0.6 * s, y: (pose.y || 0) - 455 * s, r: 56 * s }; }
