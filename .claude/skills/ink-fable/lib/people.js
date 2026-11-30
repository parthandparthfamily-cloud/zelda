// people.js — parametric ORIGINAL human characters in the style (STYLE_GUIDE §Characters).
// Construction (measured on ref stills): big head (~1/5 of height), bulbous nose, large ears with spiral, almond eyes
// with lilac sclera + heavy upper lid, tapered brows, flat skin with wrinkle dashes / stubble dots, huge facial hair
// as hair-stroke masses, robes with few long fold lines, long fingers with knuckle creases and gold rings.
// Units: head height = 100 local units. drawPerson(ctx, spec, pose) with pose {x,y,s} placing the FEET at (x,y).
import { P } from './palette.js';
import { shape, line, inkLine, smooth, ellipsePts, pathFrom, wrinkles, stubble, hairStrokes, dashed, tufted, shade, INK } from './ink.js';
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
  // skull with anatomy (ref fullres 0205/0860): crown, temple dip, cheekbone bulge, jaw corner, jowl, chin
  const J = jowl, sk = [[fx * 0.15, -ry], [rx * 0.6, -ry * 0.92], [rx * 0.93, -ry * 0.55], [rx * 0.9, -ry * 0.28], [rx * 1.0, ry * 0.02], [rx * 0.97 * J, ry * 0.34],
    [rx * 0.86 * J, ry * 0.62, 'c'], [rx * 0.62 * J, ry * 0.84], [rx * 0.3 + fx * 0.3, ry * 0.99], [fx * 0.3, ry * 1.02], [-rx * 0.3 + fx * 0.3, ry * 0.99], [-rx * 0.62 * J, ry * 0.84],
    [-rx * 0.86 * J, ry * 0.62, 'c'], [-rx * 0.97 * J, ry * 0.34], [-rx * 1.0, ry * 0.02], [-rx * 0.9, -ry * 0.28], [-rx * 0.93, -ry * 0.55], [-rx * 0.6, -ry * 0.92]];
  const skull = shape(ctx, sk, skin, { w: 2.0, heavy: 0.7, seed: S('skull'), gaps: 0.35 }); // thin face contour (ref k16, 0205)
  // hair fringe (sides) for bald/fringe
  if (spec.hair === 'fringe') {
    for (const side of [-1, 1]) {
      if (tr * side > 0.6) continue;
      const base = [[side * rx * 0.96, -ry * 0.56], [side * rx * 1.1, -ry * 0.28], [side * rx * 1.07, ry * 0.1], [side * rx * 0.93, ry * 0.0], [side * rx * 0.9, -ry * 0.36]];
      const poly = tufted(smooth(base, true), { amp: 3, every: 5, seed: S('fr' + side) });
      shape(ctx, poly, spec.hairColor || P.ash, { poly: true, line: false });
      const box = [side > 0 ? rx * 0.86 : -rx * 1.14, -ry * 0.6, rx * 0.3, ry * 0.72];
      hairStrokes(ctx, poly, box, { n: 34, len: 22, seed: S('frh' + side), dir: Math.PI / 2 + side * 0.35, width: 1.1, curl: 0.5 });
      hairStrokes(ctx, poly, box, { n: 16, len: 18, seed: S('frw' + side), dir: Math.PI / 2 + side * 0.3, width: 1.6, color: '#f2f6f8', alpha: 0.6 });
    }
  }
  // forehead wrinkles (age), crow's feet, cheek creases
  const age = spec.age ?? 0.5;
  ctx.save(); ctx.clip(pathFrom(skull)); // every face mark stays inside the skull outline
  // detail scales with on-screen size (ref: ECUs carry hundreds of marks, wides a few): screen px per head unit
  const scr = Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d)) || 1, DK = Math.max(1, Math.min(1.6, scr / 3));
  if (age > 0.2) wrinkles(ctx, [-rx * 0.75 + fx, -ry * 0.82, rx * 1.5, ry * 0.58], { rows: Math.round((5 + age * 9) * Math.min(1.8, DK)), seed: S('fw'), density: 0.75 + age * 0.25, width: 1.5, dash: [0.7, 1.6], curve: 0.06 }); // long continuous wavy lines
  // glabella creases between the brows + temple lines (ref fullres/0205)
  if (age > 0.3) for (const side of [-1, 1]) line(ctx, [[fx + side * rx * 0.08, -ry * 0.32], [fx + side * rx * 0.12, -ry * 0.2], [fx + side * rx * 0.07, -ry * 0.1]], { w: 1.5, seed: S('gl' + side), taper: 0.5 });
  // eyes
  const eyY = -ry * 0.1, sep = rx * 0.45, ew = rx * 0.34, eh = ew * 0.5; // deep-set, smaller (ref 0205, k16)
  const look = ex.look || [0, 0];
  for (const side of [-1, 1]) {
    const far = tr * side < -0.3; const sq = far ? 1 - Math.min(0.5, Math.abs(tr) * 0.5) : 1;
    const cx = fx + side * sep * (far ? 0.8 : 1) + tr * 4, cy = eyY;
    const lid = side > 0 && ex.lidR != null ? ex.lidR : ex.lid;
    drawEye(ctx, cx, cy, ew * sq, eh, { lid, mode: ex.eyes, look, skin, side, seed: S('eye' + side), age, sclera: spec.sclera || P.lilacSclera }); // antagonists: spec.sclera yellow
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
  // skin detail (ref fullres 0205/0860/0300): sparse pores/freckle dots, cheek-puff dashes, doubled eye bags,
  // temple lines — interior marks are what make faces read as ink illustration rather than cartoon
  { const rr = mulberry32(hash(seed, 'pores')); ctx.save(); ctx.fillStyle = INK; ctx.globalAlpha = 0.75;
    const np = Math.round((30 + age * 40) * DK);
    for (let i = 0; i < np; i++) { const a = rr() * Math.PI * 2, d = Math.sqrt(rr()); const px = fx + Math.cos(a) * rx * 0.85 * d, py = -ry * 0.1 + Math.sin(a) * ry * 0.75 * d;
      if (Math.abs(px - fx) < rx * 0.28 && py > -ry * 0.25 && py < ry * 0.6) continue; // keep the nose clear
      const sc = Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d)) || 1, rd = (1.0 + rr() * 0.9) / sc; ctx.beginPath(); ctx.ellipse(px, py, rd, rd * 0.75, rr() * 3, 0, 6.28); ctx.fill(); } // 1–2 px on screen
    ctx.restore(); }
  for (const side of [-1, 1]) { // cheek/jowl mass: one flat darker shape on the side away from the light
    if (side > 0 || age > 0.3) { const sx = fx + side * rx * 0.62;
      ctx.save(); ctx.fillStyle = shade(skin, side > 0 ? 0.86 : 0.93); ctx.globalAlpha = 0.9;
      ctx.fill(pathFrom(smooth([[sx - side * rx * 0.1, eyY + eh * 2.6], [sx + side * rx * 0.3, ry * 0.25], [sx + side * rx * 0.2, ry * 0.72], [sx - side * rx * 0.08, ry * 0.8], [sx - side * rx * 0.2, ry * 0.45]], true))); ctx.restore(); }
  }
  { // face marks: short arcs following the face's curvature (concentric about the nose), density by age (ref 0205)
    const rr = mulberry32(hash(seed, 'fmarks')), nm = Math.round((26 + age * 70) * DK);
    for (let i = 0; i < nm; i++) {
      const a = rr() * Math.PI * 2, d = 0.3 + Math.sqrt(rr()) * 0.62; const px = fx + Math.cos(a) * rx * d, py = ry * 0.15 + Math.sin(a) * ry * 0.85 * d;
      if (Math.abs(py - eyY) < eh * 1.3 && Math.abs(Math.abs(px - fx) - sep) < ew * 1.2) continue; // keep eyes clear
      if (py < -ry * 0.82) continue;
      const tang = a + Math.PI / 2, L = rx * (0.06 + rr() * 0.1), bend = rx * 0.02 * (rr() < 0.5 ? 1 : -1);
      line(ctx, [[px - Math.cos(tang) * L, py - Math.sin(tang) * L], [px + Math.cos(a) * bend, py + Math.sin(a) * bend], [px + Math.cos(tang) * L, py + Math.sin(tang) * L]], { w: 0.8, seed: hash(seed, 'fm', i), taper: 0.6, alpha: 0.8 });
    }
  }
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) line(ctx, [[fx + side * rx * (0.52 + k * 0.06), ry * (0.02 + (k % 2) * 0.05)], [fx + side * rx * (0.47 + k * 0.06), ry * (0.16 + (k % 2) * 0.05)]], { w: 1.1, seed: S('hatch' + side + k), taper: 0.5 });
  for (const side of [-1, 1]) {
    dashed(ctx, [[fx + side * rx * 0.5, ry * 0.12], [fx + side * rx * 0.78, ry * 0.32], [fx + side * rx * 0.7, ry * 0.62]], { seed: S('puff' + side), w: 1.4, on: 0.12, off: 0.08 });
    if (age > 0.45) line(ctx, [[fx + side * rx * 0.86, -ry * 0.62], [fx + side * rx * 0.95, -ry * 0.4], [fx + side * rx * 0.9, -ry * 0.2]], { w: 1.3, seed: S('tmp' + side), taper: 0.5 });
  }
  // age lines (ref fullres/0205: dozens of wavy lines) — concentric rings round the eyes, stacked bags, mouth
  // brackets, crepe dashes on the cheeks; count scales with age
  if (age > 0.55) {
    const k = (age - 0.55) / 0.45;
    for (const side of [-1, 1]) {
      const cx = fx + side * sep, cy = eyY;
      for (let r = 0; r < 1 + Math.round(k * 2); r++) dashed(ctx, [[cx - ew * (0.9 + r * 0.15), cy + eh * (1.2 + r * 0.55)], [cx, cy + eh * (1.75 + r * 0.6)], [cx + ew * (0.95 + r * 0.15), cy + eh * (1.1 + r * 0.5)]], { seed: S('bag2' + side + r), w: 1.3, on: 0.16, off: 0.06 });
      for (let r = 0; r < 2 + Math.round(k * 2); r++) line(ctx, [[cx + side * ew * (1.15 + r * 0.18), cy - eh * (0.9 - r * 0.2)], [cx + side * ew * (1.35 + r * 0.2), cy + eh * (0.2 + r * 0.25)], [cx + side * ew * (1.2 + r * 0.15), cy + eh * (1.3 + r * 0.3)]], { w: 1.2, seed: S('ring' + side + r), taper: 0.5 });
      wrinkles(ctx, [fx + (side > 0 ? rx * 0.3 : -rx * 0.85), ry * 0.15, rx * 0.55, ry * 0.4], { rows: 2 + Math.round(k * 3), seed: S('crepe' + side), density: 0.6, width: 1.1, dash: [0.25, 0.55], curve: 0.12 });
      line(ctx, [[fx + side * rx * 0.5, ry * 0.66 - 10], [fx + side * rx * 0.56, ry * 0.66 + 6], [fx + side * rx * 0.48, ry * 0.66 + 20]], { w: 1.3, seed: S('brk' + side), taper: 0.5 });
    }
  }
  ctx.restore(); // end face-mark clip
  if (spec.stubble) { // lilac tint + small dots over the lower face (ref fullres/0860)
    const jp = smooth([[-rx * 0.95 + fx * 0.2, ry * 0.05], [-rx * 0.9 + fx * 0.25, ry * 0.5], [-rx * 0.62 + fx * 0.3, ry * 0.86], [fx * 0.3, ry * 1.02], [rx * 0.62 + fx * 0.3, ry * 0.86], [rx * 0.9 + fx * 0.25, ry * 0.5], [rx * 0.95 + fx * 0.2, ry * 0.05], [rx * 0.5 + fx, ry * 0.22], [fx + rx * 0.3, ry * 0.5], [fx, ry * 0.42], [fx - rx * 0.3, ry * 0.5], [-rx * 0.5 + fx, ry * 0.22]], true); // jaw + cheeks + upper lip
    ctx.save(); ctx.clip(pathFrom(skull)); ctx.globalAlpha = 0.62; ctx.fillStyle = P.stubble; ctx.fill(pathFrom(jp)); ctx.restore();
    { const sc2 = Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d)) || 1; stubble(ctx, jp, [-rx, ry * 0.25, rx * 2, ry * 0.8], { n: Math.round(520 * Math.max(1, Math.min(3, sc2 / 2.2))), seed: S('stb'), len: 4.5, width: 1.1 }); }
  }
  // beard (under mouth/moustache)
  const bc = spec.beardColor || P.ash;
  if (spec.beard && spec.beard !== 'none') {
    const L = spec.beard === 'long' ? ry * 2.2 : spec.beard === 'goatee' ? ry * 1.25 : ry * 1.15;
    const top = spec.beard === 'goatee' ? ry * 0.62 : ry * 0.05;
    const bw = spec.beard === 'goatee' ? rx * 0.35 : rx * 1.02;
    const bp = [[-bw + fx * 0.2, top], [-bw * 1.05 + fx * 0.3, Math.max(top + 10, ry * 0.6)], [-bw * 0.75 + fx * 0.5, ry * 0.2 + L * 0.75], [fx * 0.6, ry * 0.1 + L], [bw * 0.75 + fx * 0.5, ry * 0.2 + L * 0.75], [bw * 1.05 + fx * 0.3, Math.max(top + 10, ry * 0.6)], [bw + fx * 0.2, top], [fx + rx * 0.2, ry * 0.5], [fx - rx * 0.2, ry * 0.5]];
    const bpoly = tufted(smooth(bp, true), { amp: 12, every: 11, seed: S('bt'), from: 0.05, to: 0.62, irregular: true });
    shape(ctx, bpoly, bc, { poly: true, w: 1.8, gaps: 0.25, seed: S('beard'), heavy: 0.5 });
    const box = [-bw * 1.15 + fx, ry * 0.0, bw * 2.3, L * 1.1];
    hairStrokes(ctx, bpoly, box, { n: Math.round(240 * (L / ry)), len: L * 0.2, seed: S('bh'), dir: Math.PI / 2, curl: 0.55, width: 1.15, color: INK, alpha: 0.85 });
    hairStrokes(ctx, bpoly, [box[0], box[1] + box[3] * 0.55, box[2], box[3] * 0.5], { n: Math.round(90 * (L / ry)), len: L * 0.16, seed: S('bh3'), dir: Math.PI / 2, curl: 0.4, width: 1.5, color: INK, alpha: 0.9 });
    hairStrokes(ctx, bpoly, box, { n: Math.round(110 * (L / ry)), len: L * 0.18, seed: S('bh2'), dir: Math.PI / 2, curl: 0.5, width: 1.8, color: '#eef3f6', alpha: 0.6 });
  }
  // nose
  const nc = spec.noseColor || skin, nx = fx + tr * 14, ny = ry * 0.3;
  const nk = spec.nose || 'bulb', nw = rx * (nk === 'bulb' ? 0.4 : 0.28), nl = nk === 'long' ? ry * 0.62 : ry * 0.5;
  const np = [[nx - nw * 0.3 - tr * 4, ny - nl], [nx + nw * 0.35, ny - nl * 0.6], [nx + nw * 1.0 + tr * 8, ny - nl * 0.05], [nx + nw * 0.8 + tr * 10, ny + nw * 0.5], [nx + tr * 10, ny + nw * 0.75], [nx - nw * 0.8 + tr * 10, ny + nw * 0.5], [nx - nw * 1.0 + tr * 8, ny - nl * 0.05], [nx - nw * 0.4, ny - nl * 0.6]];
  // bulb: a closed, fully inked rounded shape (ref fullres/0860, 0205); bridge = two thin broken lines
  const bulb = [[nx - nw * 0.55 + tr * 6, ny - nl * 0.35], [nx + nw * 0.55 + tr * 8, ny - nl * 0.35], [nx + nw * 1.05 + tr * 10, ny + nw * 0.05], [nx + nw * 0.95 + tr * 10, ny + nw * 0.6], [nx + nw * 0.35 + tr * 10, ny + nw * 0.85], [nx + tr * 10, ny + nw * 0.62], [nx - nw * 0.35 + tr * 10, ny + nw * 0.85], [nx - nw * 0.95 + tr * 10, ny + nw * 0.6], [nx - nw * 1.05 + tr * 8, ny + nw * 0.05]];
  shape(ctx, bulb, nc === skin ? null : nc, { w: 2.2, seed: S('bulb'), gaps: 0.55, heavy: 1.2 });
  for (const sd of [-1, 1]) line(ctx, [[nx + sd * nw * 0.3 + tr * 2, ny - nl], [nx + sd * nw * 0.42 + tr * 4, ny - nl * 0.6], [nx + sd * nw * 0.55 + tr * 6, ny - nl * 0.3]], { w: 1.6, seed: S('br' + sd), taper: 0.5 });
  for (const sd of [-1, 1]) line(ctx, [[nx + sd * nw * 0.62 + tr * 10, ny + nw * 0.32], [nx + sd * nw * 0.42 + tr * 10, ny + nw * 0.55], [nx + sd * nw * 0.22 + tr * 10, ny + nw * 0.45]], { w: 2.4, seed: S('nos' + sd), heavy: 0.8 });
  if (nk === 'hook') line(ctx, [[nx - 2, ny - nl], [nx + nw * 0.6, ny - nl * 0.5]], { w: 2, seed: S('hk') });
  // mouth
  const my = ry * 0.66, mw = rx * 0.4;
  drawMouth(ctx, fx + tr * 8, my, mw, ex.mouth || 'closed', { skin: skinD, seed: S('m') });
  // moustache over mouth
  if (spec.moustache && spec.moustache !== 'none') drawMoustache(ctx, nx, ny + nw * 0.7, rx * (spec.moustacheScale || 1), spec.moustache, spec.moustacheColor || INK, S('mo'));
  // cheek creases
  for (const side of [-1, 1]) {
    line(ctx, [[nx + side * nw * 1.15, ny - nl * 0.15], [nx + side * nw * 1.75, ny + nw * 0.9], [nx + side * rx * 0.62, my + 4]], { w: 1.9, seed: S('ck' + side), taper: 0.45 });
    if (age > 0.25) line(ctx, [[fx + side * rx * 0.25, eyY + eh * 2.4], [fx + side * rx * 0.55, eyY + eh * 2.9], [fx + side * rx * 0.8, eyY + eh * 2.3]], { w: 1.4, seed: S('cb' + side), taper: 0.5 });
  }
  if (!spec.beard || spec.beard === 'none') {
    line(ctx, [[fx - rx * 0.18, ry * 0.84], [fx, ry * 0.88], [fx + rx * 0.18, ry * 0.84]], { w: 1.5, seed: S('chin'), taper: 0.5 });
    for (const side of [-1, 1]) line(ctx, [[fx + side * rx * 0.86, ry * 0.42], [fx + side * rx * 0.74, ry * 0.7], [fx + side * rx * 0.5, ry * 0.86]], { w: 1.4, seed: S('jaw' + side), taper: 0.5 }); // jowl line
  }
  for (const side of [-1, 1]) line(ctx, [[fx + side * rx * 0.88, -ry * 0.5], [fx + side * rx * 0.82, -ry * 0.3]], { w: 1.3, seed: S('tdip' + side), taper: 0.5 }); // temple
  // hat / headwear
  if (spec.hat) drawHat(ctx, spec.hat, rx, ry, fx, S('hat'));
  ctx.restore();
  return { rx, ry, fx, eyeY: eyY, mouthY: my, chinY: ry };
}
export function drawEye(ctx, cx, cy, ew, eh, { lid = 0.45, mode = 'almond', look = [0, 0], skin = P.rose, side = 1, seed = 1, age = 0.5, sclera = P.lilacSclera } = {}) {
  if (mode === 'disc') { // shock eyes: big lilac discs + dot pupil
    const r = ew * 0.78; shape(ctx, ellipsePts(cx, cy, r, r * 1.05, 16), sclera, { w: 3, seed });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + look[0] * r * 0.3, cy + look[1] * r * 0.3, r * 0.17, 0, 6.28); ctx.fill(); return;
  }
  if (mode === 'arc' || lid >= 0.97 || mode === 'closed') { // closed: lid line (arc up for happy, flat for closed)
    const up = mode === 'arc' ? -1 : 0.4;
    line(ctx, [[cx - ew, cy + 2], [cx, cy + up * eh * 0.9], [cx + ew, cy + 2]], { w: 3.2, heavy: 0.6, seed });
    return;
  }
  const al = [[cx - ew, cy, 'c'], [cx - ew * 0.4, cy - eh], [cx + ew * 0.45, cy - eh * 0.95], [cx + ew, cy - eh * 0.05, 'c'], [cx + ew * 0.4, cy + eh * 0.75], [cx - ew * 0.45, cy + eh * 0.7]];
  const poly = smooth(al, true, 8);
  ctx.save(); ctx.fillStyle = sclera; ctx.fill(pathFrom(poly)); ctx.clip(pathFrom(poly));
  const pr = eh * 0.62; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + look[0] * ew * 0.45, cy + eh * 0.05 + look[1] * eh * 0.4, pr, 0, 6.28); ctx.fill();
  // upper lid (skin) covering `lid` fraction from the top
  const ly = cy - eh + lid * eh * 1.8; ctx.fillStyle = skin; ctx.fillRect(cx - ew * 1.2, cy - eh * 2, ew * 2.4, ly - (cy - eh * 2));
  ctx.restore();
  // heavy lid line along the lid edge, thin lower lid
  const lidPts = []; for (let k = 0; k <= 8; k++) { const u = k / 8, x = cx - ew + u * 2 * ew; const top = cy - eh * Math.sin(Math.PI * u) * 0.98; lidPts.push([x, Math.max(top, Math.min(ly, cy + eh * 0.5))]); }
  inkLine(ctx, lidPts, { w: 4.2, heavy: 0.5, taper: 0.25, seed, gaps: 0 });
  line(ctx, [[cx - ew * 0.75, cy + eh * 0.55], [cx, cy + eh * 0.85], [cx + ew * 0.8, cy + eh * 0.45]], { w: 1.4, seed: seed + 1, taper: 0.45 });
  line(ctx, [[cx - ew * 1.0, cy - eh * 1.15], [cx, cy - eh * 1.75], [cx + ew * 1.05, cy - eh * 1.1]], { w: 1.6, seed: seed + 2, taper: 0.5 }); // socket + lid crease (deep-set eyes)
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
  if (kind === 'walrus') { // overlapping tapered LOCKS sweeping down and out from under the nose (strands follow each lock)
    const w = rx * 0.78, r = mulberry32(hash(seed, 'walrus')), dk = shade(color, 0.72), lt = shade(color, 1.12);
    { // the mass under the locks: a smooth lobed shape, darker underside
      const mass = [[x, y - 6], [x + w * 0.5, y - 9], [x + w * 0.92, y + 8], [x + w * 1.08, y + 34], [x + w * 1.0, y + 52, 'c'], [x + w * 0.7, y + 36], [x + w * 0.35, y + 30], [x, y + 34], [x - w * 0.35, y + 30], [x - w * 0.7, y + 36], [x - w * 1.0, y + 52, 'c'], [x - w * 1.08, y + 34], [x - w * 0.92, y + 8], [x - w * 0.5, y - 9]];
      const mp = shape(ctx, mass, color, { w: 2.0, gaps: 0.3, seed: hash(seed, 'wm'), heavy: 0.9 });
      ctx.save(); ctx.clip(pathFrom(mp)); ctx.fillStyle = dk; ctx.fill(pathFrom(smooth([[x - w * 1.2, y + 24], [x, y + 20], [x + w * 1.2, y + 24], [x + w * 1.2, y + 80], [x - w * 1.2, y + 80]], true)));
      for (const sd of [-1, 1]) hairStrokes(ctx, null, [x + Math.min(0, sd * w * 1.05), y - 8, w * 1.05, 60], { n: 70, len: 20, seed: hash(seed, 'wms', sd), dir: Math.PI / 2 + sd * 0.7, curl: 0.4, width: 0.9, color: INK, alpha: 0.7, clip: false }); ctx.restore(); }
    const locks = [];
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const u = k / 5; // u 0 = inner/top lock, 1 = outer/lowest
      locks.push({ s, u, x0: x + s * w * (0.04 + 0.22 * u + r() * 0.05), y0: y - 4 + u * 10, x1: x + s * w * (0.42 + 0.62 * u + r() * 0.08), y1: y + 26 + u * 22 + r() * 6, wd: w * (0.3 + 0.08 * (1 - u)), col: k % 3 === 2 ? lt : k % 3 === 0 ? dk : color }); }
    locks.sort((a, b) => b.u - a.u); // outer, lower locks first; the top locks overlap them
    for (const L of locks) {
      const { s, x0, y0, x1, y1, wd } = L, mx = (x0 + x1) / 2 + s * wd * 0.2, my = Math.min(y0, y1) + (y1 - y0) * 0.25; // belly of the curve bulges outward-up
      const pts = [[x0 - s * wd * 0.5, y0], [mx - s * wd * 0.1, my - wd * 0.55], [x1 + s * wd * 0.08, y1 - wd * 0.2], [x1, y1, 'c'], [mx - s * wd * 0.35, my + wd * 0.45], [x0 + s * wd * 0.5, y0 + wd * 0.5]];
      const poly = shape(ctx, pts, L.col, { w: 1.5, gaps: 0.3, seed: hash(seed, 'lk', L.u, s), heavy: 0.6 });
      for (let q = 0; q < 3; q++) { const o = (q - 1) * wd * 0.22; line(ctx, [[x0 + s * o * 0.4, y0 + 2 + q * 2], [mx + s * o * 0.3, my + o * 0.5 + 4], [x1 - s * wd * 0.15 * (q + 1) * 0.5, y1 - 4 - q * 3]], { w: 0.9, taper: 0.5, seed: hash(seed, 'st', L.u, s, q), color: q === 1 ? '#f4f7f8' : INK, alpha: q === 1 ? 0.6 : 0.75 }); }
    }
    return;
  }
  const w = rx * (kind === 'curl' ? 1.05 : 0.75);
  for (const side of [-1, 1]) {
    const s = side;
    const pts = kind === 'curl'
      ? [[x, y - 4], [x + s * w * 0.3, y - 7], [x + s * w * 0.62, y - 2], [x + s * w * 0.8, y + 6], [x + s * w * 0.6, y + 16], [x + s * w * 0.3, y + 15], [x, y + 9]]
      : kind === 'droop'
        ? [[x, y - 4], [x + s * w * 0.45, y - 2], [x + s * w * 0.85, y + 20], [x + s * w * 0.7, y + 34], [x + s * w * 0.4, y + 14], [x, y + 8]]
        : [[x, y - 4], [x + s * w * 0.6, y - 2], [x + s * w * 0.75, y + 10], [x, y + 10]];
    const poly = shape(ctx, pts, color, { w: 2.2, seed: hash(seed, s) });
    hairStrokes(ctx, poly, [x + Math.min(0, s * w), y - 22, w, 50], { n: 36, len: 14, seed: hash(seed, 'h', s), dir: s > 0 ? 0.25 : Math.PI - 0.25, width: 0.9, color: '#5a6a60', alpha: 0.8 });
    if (kind === 'curl') { // filled crescent curling up and inward at each tip (ref k06: tips curl into a loop)
      const C = (u, r) => { const a = -0.4 + u * 3.6; return [x + s * (w * 0.88 + Math.cos(a) * r * s * 0 + Math.sin(a) * r), y - 6 - Math.cos(a) * r * 1.1]; };
      const R = w * 0.2, outer = [], inner = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10, rr = R * (1 - u * 0.55), th = (1 - u) * 7 + 1.5; outer.push(C(u, rr + th / 2)); inner.push(C(u, rr - th / 2)); }
      shape(ctx, [[x + s * w * 0.6, y + 14], ...outer, ...inner.reverse(), [x + s * w * 0.6, y + 2]], color, { w: 1.6, seed: hash(seed, 'curl', s), poly: false });
    }
  }
}
export function drawHat(ctx, hat, rx, ry, fx, seed) {
  if (typeof hat.draw === 'function') { hat.draw(ctx, rx, ry, fx, seed); return; } // project-specific headwear (keeps the kit topic-free)
  const c = hat.color || P.bone;
  if (hat.type === 'cap') { shape(ctx, [[-rx * 0.97, -ry * 0.5], [-rx * 0.86, -ry * 0.86], [-rx * 0.45, -ry * 1.04], [fx * 0.2, -ry * 1.08], [rx * 0.45, -ry * 1.04], [rx * 0.86, -ry * 0.86], [rx * 0.97, -ry * 0.5], [rx * 0.4, -ry * 0.6], [fx * 0.2, -ry * 0.63], [-rx * 0.4, -ry * 0.6]], c, { w: 2.4, seed }); for (let k = 0; k < 4; k++) dashed(ctx, [[-rx * 0.8 + k * rx * 0.5, -ry * 0.62], [-rx * 0.7 + k * rx * 0.48, -ry * 0.95]], { seed: hash(seed, k), w: 1.2 }); return; }
  if (hat.type === 'turban') { // tall wrapped dome; wraps = long arcs in a darker shade + dashed folds (ref k04)
    const h = ry * 1.45;
    shape(ctx, [[-rx * 1.1, -ry * 0.45], [-rx * 1.3, -ry * 0.95], [-rx * 1.15, -ry * 0.6 - h * 0.75], [-rx * 0.6, -ry * 0.6 - h * 1.05], [fx * 0.2, -ry * 0.62 - h * 1.12], [rx * 0.6, -ry * 0.6 - h * 1.05], [rx * 1.15, -ry * 0.6 - h * 0.75], [rx * 1.3, -ry * 0.95], [rx * 1.1, -ry * 0.45], [fx * 0.2, -ry * 0.58]], c, { w: 2.8, seed });
    const wrap = shade(c, 0.78);
    for (let k = 0; k < 6; k++) { const yy = -ry * (0.72 + k * 0.27); const tilt = (k % 2 ? 1 : -1) * ry * 0.12;
      line(ctx, [[-rx * 1.2 + k * 3, yy + tilt], [fx * 0.2, yy - ry * 0.12], [rx * 1.2 - k * 3, yy - tilt]], { w: 2.2, seed: hash(seed, 'wr', k), color: wrap, taper: 0.3 });
      dashed(ctx, [[-rx * 0.9, yy + tilt * 0.6 + 6], [fx * 0.2, yy - ry * 0.05], [rx * 0.9, yy - tilt * 0.6 + 6]], { seed: hash(seed, 'wd', k), w: 1.1 }); }
    if (hat.jewel) { shape(ctx, ellipsePts(fx * 0.2, -ry * 1.25, rx * 0.2, rx * 0.27, 12), P.mustard, { w: 2, seed: seed + 5 }); shape(ctx, ellipsePts(fx * 0.2, -ry * 1.25, rx * 0.12, rx * 0.18, 12), hat.jewel, { w: 1.6, seed: seed + 6 }); }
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
  const shY = -445, hemY = -28, neckY = -470, fxs = tr * 30, HS = spec.headScale ?? 0.8; // head ≈ 1/6.5 of height (ref k30, k01)
  // feet (slippers) under the hem
  for (const side of [-1, 1]) {
    const step = walk != null ? Math.sin(walk * Math.PI * 2 + (side > 0 ? 0 : Math.PI)) : 0;
    const fx = side * 42 + fxs * 0.3, fy = -6 + (step > 0 ? -step * 10 : 0), fs = 1 + step * 0.12;
    shape(ctx, [[fx - 30 * fs, fy], [fx - 26 * fs, fy - 22], [fx, fy - 28], [fx + 26 * fs, fy - 20], [fx + 30 * fs, fy]], spec.shoes || P.ochre, { w: 2.4, seed: hash(seed, 'ft', side) });
  }
  const arms = [['armL', -1], ['armR', 1]];
  // back arm first if turned
  const drawArm = (key, side) => { const a = pose[key] || {}; armAt(ctx, spec, a, side * (b.sh / 2 - 16) + fxs, shY + 66, side, robe, robeD, hash(seed, key)); }; // sloped shoulders
  if (tr > 0.3) drawArm('armL', -1); if (tr < -0.3) drawArm('armR', 1);
  // robe / torso
  const sw = walk != null ? Math.sin(walk * Math.PI * 2) * 10 : 0;
  const bel = b.belly;
  const torso = [[-34 + fxs, neckY + 2], [-b.sh * 0.36 + fxs, neckY + 24], [-b.sh / 2 + fxs, shY + 62], [-b.sh / 2 - 6 - bel * 40 + fxs * 0.5, -230], [-b.hem / 2 + sw, hemY, 'c'], [b.hem / 2 + sw, hemY, 'c'], [b.sh / 2 + 6 + bel * 40 + fxs * 0.5, -230], [b.sh / 2 + fxs, shY + 62], [b.sh * 0.36 + fxs, neckY + 24], [34 + fxs, neckY + 2]];
  const tp = shape(ctx, torso, robe, { w: 3.2, seed: hash(seed, 'torso') });
  clothTexture(ctx, tp, [-b.hem / 2 - 20, neckY, b.hem + 40, hemY - neckY], robe, hash(seed, 'cloth'), tr, Math.PI / 2, 1.4);
  // fold lines (2–4 long thin lines), collar
  const rr = mulberry32(hash(seed, 'folds'));
  for (let k = 0; k < 4; k++) { const x0 = -b.hem * 0.36 + k * b.hem * 0.24 + (rr() - 0.5) * 20; const top = -300 + rr() * 140; line(ctx, [[x0 * 0.55 + fxs * 0.4, top], [x0 * 0.8 + sw * 0.5 + (rr() - 0.5) * 16, (top + hemY) / 2], [x0 + sw, hemY - 6 - rr() * 40]], { w: 1.6, seed: hash(seed, 'fold', k), taper: 0.4 }); }
  for (let k = 0; k < 0; k++) { const u = (k + 0.5) / 7, xb = -b.hem / 2 + u * b.hem + (rr() - 0.5) * 14, xt = (-b.sh / 2 + u * b.sh) * 0.9 + fxs * 0.5; const top = shY + 60 + rr() * 200, len = 0.45 + rr() * 0.5;
    line(ctx, [[xt + (xb - xt) * 0.0, top], [xt + (xb - xt) * 0.5 + (rr() - 0.5) * 8, top + (hemY - top) * len * 0.5], [xt + (xb - xt) * len + sw * len, top + (hemY - top) * len]], { w: 1.5, seed: hash(seed, 'tf', k), taper: 0.45 }); }
  { const fc = shade(robe, 0.68); for (let k = 0; k < 6; k++) { const x0 = -b.hem * 0.38 + k * b.hem * 0.15 + (rr() - 0.5) * 30; line(ctx, [[x0 * 0.5 + fxs * 0.4, -330 + rr() * 80], [x0 * 0.85 + sw * 0.5, -150], [x0 + sw * 0.9, hemY - 20]], { w: 2.2, seed: hash(seed, 'sfold', k), color: fc, taper: 0.4 }); }
    // (neckline drawn with the neck, below)
    for (let k = 0; k < 2; k++) dashed(ctx, [[-b.hem / 2 + sw + 8, hemY - 14 - k * 9], [sw, hemY - 10 - k * 9], [b.hem / 2 + sw - 8, hemY - 14 - k * 9]], { seed: hash(seed, 'hem', k), w: 1.1, on: 0.04, off: 0.03 }); }
  line(ctx, [[fxs - 4, neckY + 40], [fxs + 2, -250]], { w: 1.6, seed: hash(seed, 'placket') });
  { // robe structure (ref k01/k29/k30): chest folds from the collar, armpit pulls, shoulder seams, hem band, coarse weave
    const sh = shade(robe, 0.74), rw = mulberry32(hash(seed, 'weave'));
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 3; k++) line(ctx, [[fxs + sd * (40 + k * 14), neckY + 50 + k * 8], [fxs + sd * (b.sh * 0.3 + k * 8), shY + 96 + k * 18], [fxs * 0.5 + sd * (b.sh * 0.44 - k * 4), shY + 140 + k * 34]], { w: 1.7, seed: hash(seed, 'chf', sd, k), taper: 0.5 }); // drape from the collar toward the armpits
      for (let k = 0; k < 3; k++) line(ctx, [[sd * (b.sh / 2 - 6) + fxs * 0.8, shY + 96 + k * 18], [sd * (b.sh * 0.36 - k * 6) + fxs * 0.6, shY + 150 + k * 26], [sd * (b.sh * 0.3 - k * 10) + fxs * 0.5, shY + 200 + k * 34]], { w: 1.4, seed: hash(seed, 'pit', sd, k), taper: 0.5 });
      dashed(ctx, [[fxs + sd * 40, neckY + 18], [fxs + sd * b.sh * 0.3, neckY + 34], [sd * (b.sh / 2 - 4) + fxs, shY + 64]], { seed: hash(seed, 'seam', sd), w: 1.1, on: 0.05, off: 0.05 });
    }
    ctx.save(); ctx.clip(pathFrom(tp));
    ctx.fillStyle = shade(robe, 0.86); ctx.beginPath(); ctx.moveTo(-b.hem, hemY - 40); ctx.quadraticCurveTo(sw, hemY - 30, b.hem, hemY - 40); ctx.lineTo(b.hem, hemY + 10); ctx.lineTo(-b.hem, hemY + 10); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 60; i++) { const px = -b.hem / 2 + rw() * b.hem, py = neckY + 40 + rw() * (hemY - neckY - 40); line(ctx, [[px, py], [px + 8 + rw() * 8, py + (rw() - 0.5) * 3]], { w: 1.4, seed: hash(seed, 'wv', i), color: sh, taper: 0.4, minPx: 1.8 }); }
    ctx.restore();
    dashed(ctx, [[-b.hem / 2 + sw + 10, hemY - 38], [sw, hemY - 30], [b.hem / 2 + sw - 10, hemY - 38]], { seed: hash(seed, 'hemst'), w: 1.2, on: 0.04, off: 0.03 });
    for (let pi = 0; pi < (spec.body?.patches || 0); pi++) { const rp = mulberry32(hash(seed, 'patch', pi)), px = -b.hem * 0.3 + rp() * b.hem * 0.5, py = -320 + rp() * 200, pw = 40 + rp() * 30, ph = 34 + rp() * 26;
      shape(ctx, [[px, py, 'c'], [px + pw, py + 3, 'c'], [px + pw - 2, py + ph, 'c'], [px - 3, py + ph - 2, 'c']], shade(robe, pi % 2 ? 1.12 : 0.82), { w: 1.8, seed: hash(seed, 'pt', pi) });
      dashed(ctx, [[px + 5, py + 5], [px + pw - 5, py + 7], [px + pw - 7, py + ph - 5], [px + 2, py + ph - 6], [px + 5, py + 5]], { seed: hash(seed, 'pst', pi), w: 1, on: 0.03, off: 0.03 }); }
  }
  if (spec.body?.armor) { stubble(ctx, tp, [-b.sh, shY, b.sh * 2, 300], { n: 260, len: 6, seed: hash(seed, 'mail'), width: 1.4, alpha: 0.7 }); }
  if (spec.body?.sash) { // flat wrapped band with tucked ends + a narrow hanging tail, folds in the sash shade (ref k01)
    const sy = -250, sc = spec.body.sash, sf = shade(sc, 0.72), hw = b.sh / 2 + 4 + bel * 34;
    shape(ctx, [[-hw, sy - 13], [-hw * 0.4, sy - 16], [hw * 0.4, sy - 16], [hw, sy - 13], [hw + 2, sy + 13], [hw * 0.4, sy + 15], [-hw * 0.4, sy + 15], [-hw - 2, sy + 13]], sc, { w: 2.2, seed: hash(seed, 'sash') });
    for (let k = 0; k < 3; k++) line(ctx, [[-hw * 0.9, sy - 8 + k * 8], [hw * 0.9, sy - 9 + k * 8]], { w: 1.3, seed: hash(seed, 'sl', k), color: sf, taper: 0.3 });
    shape(ctx, [[fxs - 18, sy - 4], [fxs + 14, sy - 4], [fxs + 20 + sw, sy + 120], [fxs + 4 + sw, sy + 132], [fxs - 12 + sw, sy + 118]], sc, { w: 2, seed: hash(seed, 'tail') });
    line(ctx, [[fxs - 2, sy + 10], [fxs + 4 + sw, sy + 115]], { w: 1.3, seed: hash(seed, 'tl'), color: sf, taper: 0.4 });
  }
  if (spec.body?.apron) { // work apron / tabard: flat panel from chest to knee with a neck strap, stains and grain (worker trades)
    const ac = spec.body.apron, af = shade(ac, 0.7), aw = b.sh * 0.27 + bel * 30;
    const ap = shape(ctx, [[-aw * 0.7 + fxs * 0.5, shY + 40], [aw * 0.7 + fxs * 0.5, shY + 40], [aw + fxs * 0.3 + sw * 0.3, -250], [aw * 1.25 + sw * 0.7, -70, 'c'], [-aw * 1.25 + sw * 0.7, -70, 'c'], [-aw + fxs * 0.3 + sw * 0.3, -250]], ac, { w: 2.6, seed: hash(seed, 'apron') });
    for (const sd of [-1, 1]) line(ctx, [[sd * aw * 0.55 + fxs * 0.5, shY + 42], [sd * 26 + fxs * 0.6, neckY + 16]], { w: 4, seed: hash(seed, 'strap', sd), color: af });
    const ra = mulberry32(hash(seed, 'apst')); ctx.save(); ctx.clip(pathFrom(ap));
    for (let k = 0; k < 9; k++) { const x0 = -aw + ra() * aw * 2, y0 = shY + 80 + ra() * 300; line(ctx, [[x0, y0], [x0 + (ra() - 0.5) * 10, y0 + 60 + ra() * 120]], { w: 1.3, seed: hash(seed, 'ag', k), color: af, taper: 0.5 }); }
    ctx.fillStyle = shade(ac, 0.8); for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(-aw * 0.8 + ra() * aw * 1.6, -330 + ra() * 230, 10 + ra() * 22, 6 + ra() * 12, ra() * 3, 0, 6.28); ctx.fill(); }
    ctx.restore(); line(ctx, [[-aw * 0.9 + sw * 0.3, -240], [aw * 0.9 + sw * 0.3, -240]], { w: 2, seed: hash(seed, 'apb'), color: af });
  }
  if (bel) dashed(ctx, [[-b.sh * 0.45, -230], [0, -150], [b.sh * 0.45, -230]], { seed: hash(seed, 'belly'), w: 1.6 });
  // head on neck
  { // neck: skin column with tendon lines (head no longer sits straight on the collar)
    const nw = (spec.body?.build === 'stout' ? 24 : spec.body?.build === 'broad' ? 20 : 14), sk = spec.skin?.[0] || P.rose; // stout: neck ≈ jaw width (jowls flow in) // ~half the head width
    const cx0 = fxs * 0.6, top = neckY - 62 * HS; // neck flares into the shoulders (concave sides), chin overlaps it
    shape(ctx, [[cx0 - nw * 0.85, top], [cx0 + nw * 0.85, top], [cx0 + nw * 0.95, neckY - 14], [cx0 + nw * 1.25, neckY + 10], [cx0 - nw * 1.25, neckY + 10], [cx0 - nw * 0.95, neckY - 14]], sk, { w: 2.0, seed: hash(seed, 'neck'), gaps: 0.4 });
    ctx.save(); ctx.fillStyle = shade(sk, 0.85); ctx.fill(pathFrom(smooth([[cx0 - nw * 0.85, top], [cx0 + nw * 0.85, top], [cx0 + nw * 0.7, neckY - 30], [cx0 - nw * 0.7, neckY - 30]], true))); ctx.restore(); // shadow under the jaw
    for (let k = 0; k < 2; k++) line(ctx, [[cx0 - nw * (0.7 - k * 0.1), neckY - 34 + k * 16], [cx0, neckY - 26 + k * 16], [cx0 + nw * (0.7 - k * 0.1), neckY - 34 + k * 16]], { w: 1.2, seed: hash(seed, 'nf', k), taper: 0.5 });
    shape(ctx, [[cx0 - nw * 1.9, neckY - 2], [cx0 - nw * 0.9, neckY + 2], [cx0, neckY + 14], [cx0 + nw * 0.9, neckY + 2], [cx0 + nw * 1.9, neckY - 2], [cx0 + nw * 2.1, neckY + 22], [cx0, neckY + 40], [cx0 - nw * 2.1, neckY + 22]], robe, { w: 2.0, seed: hash(seed, 'collar') }); // robe collar band overlaps the neck base
  }
  if (spec.body?.mantle) { // shoulder mantle / fur collar: scalloped lobes, a shaded under-band, fur clumps, ermine tails
    const mc = spec.body.mantle, fur = spec.body.mantleFur ?? true, mw = b.sh * 0.62 + bel * 20, cx0 = fxs * 0.6, rm = mulberry32(hash(seed, 'ermine'));
    const top = [[cx0 + 40, neckY - 4], [cx0 + mw * 0.85, neckY + 14], [cx0 + mw * 1.04, shY + 70]], bot = [];
    const nL = 9; for (let k = 0; k <= nL; k++) { const u = k / nL, a = Math.PI * u; bot.push([cx0 + Math.cos(a) * mw * 0.98, shY + 96 + Math.sin(a) * 52]); }
    const pts = []; top.forEach((p) => pts.push(p));
    for (let k = 0; k < nL; k++) { const a = bot[k], c = bot[k + 1], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + (fur ? 16 + rm() * 8 : 0)]; pts.push(a, m); } // lobes hang between points
    pts.push(bot[nL], [cx0 - mw * 1.04, shY + 70], [cx0 - mw * 0.85, neckY + 14], [cx0 - 40, neckY - 4], [cx0, neckY + 20]);
    const mp = shape(ctx, pts, mc, { w: 2.4, seed: hash(seed, 'mantle'), gaps: 0.25 });
    ctx.save(); ctx.clip(pathFrom(mp)); ctx.fillStyle = shade(mc, 0.84); ctx.beginPath(); for (let k = 0; k <= nL; k++) { const p = bot[k]; k ? ctx.lineTo(p[0], p[1] - 22) : ctx.moveTo(p[0], p[1] - 22); } ctx.lineTo(cx0 - mw * 1.2, shY + 220); ctx.lineTo(cx0 + mw * 1.2, shY + 220); ctx.closePath(); ctx.fill(); ctx.restore();
    if (fur) { for (let k = 0; k < nL; k++) { const a = bot[k], c = bot[k + 1]; for (let q = 0; q < 4; q++) { const u = (q + 0.5) / 4, px = a[0] + (c[0] - a[0]) * u, py = a[1] + (c[1] - a[1]) * u + 10; line(ctx, [[px, py - 34], [px + (rm() - 0.5) * 8, py - 14], [px + (rm() - 0.5) * 6, py + 8]], { w: 1.1, seed: hash(seed, 'fc', k, q), taper: 0.6, color: shade(mc, 0.5) }); } }
      for (let k = 0; k < 11; k++) { const a = Math.PI * (0.08 + k * 0.077 + (rm() - 0.5) * 0.04), r0 = mw * (0.5 + rm() * 0.4), tx = cx0 + Math.cos(a) * r0, ty = neckY + 30 + Math.sin(a) * (60 + rm() * 30); // ermine tails: small black teardrops, scattered (never a regular arc: it reads as a face)
        const ek = Math.min(1, 2.4 / (Math.sqrt(Math.abs(ctx.getTransform().a * ctx.getTransform().d)) || 1)); // a tail is at most ~45 px on screen: in an ECU they stay small marks, not drops
        shape(ctx, [[tx, ty - 6 * ek], [tx + 3.5 * ek, ty - ek], [tx + 2 * ek, ty + 6 * ek], [tx, ty + 12 * ek, 'c'], [tx - 2 * ek, ty + 6 * ek], [tx - 3.5 * ek, ty - ek]], INK, { line: false }); } }
  }
  ctx.save(); ctx.translate(fxs * 0.6, neckY - 50 * HS - 14); ctx.scale(HS, HS); const hp = { turn: tr, ...(pose.head || {}) }; drawHead(ctx, spec, hp, hash(seed, 'head')); ctx.restore();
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
  // Sleeve = one continuous tapered-then-belled shape (shoulder → elbow → wide cuff), a dark inner opening at the cuff,
  // 2–3 fold lines in the cloth's darker shade + one ink fold at the elbow; hand emerges from the opening (ref k13, k17)
  const l1 = 140, l2 = 140;
  const tgt = a.hand ? [sx + a.hand[0], sy + a.hand[1]] : [sx - side * 22, sy + 245]; // rest: hands toward the hips
  const [ex, ey] = ik2(sx, sy, tgt[0], tgt[1], l1, l2, a.bend ?? side);
  const d = Math.hypot(tgt[0] - ex, tgt[1] - ey) || 1, ux = (tgt[0] - ex) / d, uy = (tgt[1] - ey) / d;
  const hx = ex + ux * l2, hy = ey + uy * l2;
  const wide = (spec.body?.sleeves || 'wide') === 'wide', cuff = wide ? 46 : 24;
  const n1 = (x0, y0, x1, y1) => { const g = Math.atan2(y1 - y0, x1 - x0); return [-Math.sin(g), Math.cos(g)]; };
  const [ax, ay] = n1(sx, sy, ex, ey), [bx, by] = n1(ex, ey, hx, hy);
  const cx0 = hx - ux * 10, cy0 = hy - uy * 10; // cuff centre
  const mxu = (sx + ex) / 2, myu = (sy + ey) / 2; // upper sleeve puffs out, pinches a little at the elbow, bells to the cuff
  const outline = [[sx + ax * 28, sy + ay * 28], [mxu + ax * 36, myu + ay * 36], [ex + (ax + bx) * 15, ey + (ay + by) * 15], [cx0 + bx * cuff, cy0 + by * cuff, 'c'], [cx0 - bx * cuff, cy0 - by * cuff, 'c'], [ex - (ax + bx) * 13, ey - (ay + by) * 13], [mxu - ax * 30, myu - ay * 30], [sx - ax * 26, sy - ay * 26]];
  const slvPoly = shape(ctx, outline, robe, { w: 2.8, seed: hash(seed, 'slv') });
  { const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]); const bx0 = Math.min(...xs), by0 = Math.min(...ys);
    clothTexture(ctx, slvPoly, [bx0, by0, Math.max(...xs) - bx0, Math.max(...ys) - by0], robe, hash(seed, 'slvt'), 0, Math.atan2(uy, ux), 0.5); }
  const fold = shade(robe, 0.7);
  for (let k = 0; k < 3; k++) { const t = 0.3 + k * 0.22; line(ctx, [[ex + (hx - ex) * t + bx * cuff * 0.5 * (k - 1), ey + (hy - ey) * t + by * cuff * 0.5 * (k - 1)], [ex + (hx - ex) * (t + 0.25) + bx * cuff * 0.6 * (k - 1), ey + (hy - ey) * (t + 0.25) + by * cuff * 0.6 * (k - 1)]], { w: 1.8, seed: hash(seed, 'sf', k), color: fold, taper: 0.4 }); }
  // elbow: a fan of 3 ink creases on the inside of the bend + one on the upper sleeve
  for (let k = 0; k < 3; k++) { const o = (k - 1) * 9; line(ctx, [[ex - (ax + bx) * (4 + k * 3) + ux * o, ey - (ay + by) * (4 + k * 3) + uy * o], [ex + ux * (16 + k * 4) - (ax + bx) * (-2 + k * 2), ey + uy * (16 + k * 4) - (ay + by) * (-2 + k * 2)]], { w: 1.5, seed: hash(seed, 'elb', k), taper: 0.5 }); }
  line(ctx, [[mxu + ax * 10, myu + ay * 10], [mxu + (ex - sx) * 0.18 - ax * 6, myu + (ey - sy) * 0.18 - ay * 6]], { w: 1.4, seed: hash(seed, 'upf'), taper: 0.5 });
  { // cuff band: a darker turned-back strip just above the opening, with a stitch line
    const c1 = [cx0 + bx * cuff * 0.98 - ux * 26, cy0 + by * cuff * 0.98 - uy * 26], c2 = [cx0 - bx * cuff * 0.98 - ux * 26, cy0 - by * cuff * 0.98 - uy * 26];
    shape(ctx, [[cx0 + bx * cuff, cy0 + by * cuff, 'c'], [cx0 - bx * cuff, cy0 - by * cuff, 'c'], [c2[0], c2[1], 'c'], [c1[0], c1[1], 'c']], shade(robe, 0.8), { w: 2.0, seed: hash(seed, 'cuff') });
    dashed(ctx, [[c1[0] + ux * 13, c1[1] + uy * 13], [c2[0] + ux * 13, c2[1] + uy * 13]], { seed: hash(seed, 'cst'), w: 1.1, on: 0.07, off: 0.06 }); }
  // dark opening of the cuff
  shape(ctx, ellipsePts(cx0 + ux * 4, cy0 + uy * 4, cuff * 0.85, 11, 12, Math.atan2(by, bx)), '#1a1424', { w: 1.8, seed: hash(seed, 'open') });
  const ang = Math.atan2(uy, ux);
  drawHand(ctx, cx0 + ux * 2, cy0 + uy * 2, ang, a.grip || 'relaxed', spec.skin?.[0] || P.rose, side, hash(seed, 'hand'), a.ring, spec.handScale ?? 0.8); // v0.6: big hands (STYLE_GUIDE §5), was 0.62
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
  // back-of-hand detail (ref k01/k17): tendon lines fanning to the knuckles, knuckle bumps, a vein
  for (let k = 0; k < 3; k++) line(ctx, [[-10 + k * 10, 8], [-14 + k * 14, 40]], { w: 1.1, seed: hash(seed, 'tend', k), taper: 0.5 });
  for (let k = 0; k < 4; k++) line(ctx, [[-22 + k * 13, 46], [-17 + k * 13, 50]], { w: 1.3, seed: hash(seed, 'knb', k), taper: 0.4 });
  line(ctx, [[18, 4], [10, 20], [16, 34]], { w: 1.0, seed: hash(seed, 'vein'), taper: 0.5 });
  ctx.restore();
}

// World position of the head centre for a drawPerson pose (use it to frame shots: frame(headAt(pose).x, .y, zoom)).
export function headAt(pose = {}, spec = {}) { const s = pose.s ?? 1, tr = pose.turn || 0, hs = spec.headScale ?? 0.8; return { x: (pose.x || 0) + tr * 30 * 0.6 * s, y: (pose.y || 0) - (470 + 50 * hs + 14) * s, r: 56 * hs * s }; }

// Close-up forearm (SC11 hands-from-the-top, hands on a table/counter): a belled sleeve from (x0,y0) to the wrist at
// (x1,y1) with shade-colour folds + dark cuff opening, then a hand. Units are world px; `w` = sleeve half-width.
export function forearm(ctx, x0, y0, x1, y1, { robe = P.teal, skin = P.rose, grip = 'open', ring = false, side = 1, seed = 1, w = 70, handScale = 1.9 } = {}) {
  const g = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(g), ny = Math.cos(g), cuff = w * 1.25;
  shape(ctx, [[x0 + nx * w, y0 + ny * w], [x1 + nx * cuff, y1 + ny * cuff, 'c'], [x1 - nx * cuff, y1 - ny * cuff, 'c'], [x0 - nx * w, y0 - ny * w]], robe, { w: 3, seed: hash(seed, 'fa') });
  const fc = shade(robe, 0.68), L = Math.hypot(x1 - x0, y1 - y0);
  for (let k = 0; k < 5; k++) { const t = 0.15 + k * 0.17, o = (k % 2 ? 0.35 : -0.3) * w; line(ctx, [[x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o], [x0 + (x1 - x0) * (t + 0.18) + nx * o * 1.2, y0 + (y1 - y0) * (t + 0.18) + ny * o * 1.2]], { w: 2, seed: hash(seed, 'faf', k), color: fc, taper: 0.4 }); }
  for (let k = 0; k < 3; k++) dashed(ctx, [[x0 + (x1 - x0) * 0.1 - nx * w * 0.8, y0 + (y1 - y0) * (0.1 + k * 0.08)], [x0 + (x1 - x0) * 0.1 + nx * w * 0.8, y0 + (y1 - y0) * (0.12 + k * 0.08)]], { seed: hash(seed, 'fad', k), w: 1.2 });
  shape(ctx, ellipsePts(x1, y1, cuff * 0.92, cuff * 0.22, 14, g + Math.PI / 2), '#1a1424', { w: 2, seed: hash(seed, 'fao') });
  drawHand(ctx, x1 + Math.cos(g) * 8, y1 + Math.sin(g) * 8, g, grip, skin, side, hash(seed, 'fah'), ring, handScale);
}

// Cloth texture (ref k29/k17/k13): a flat darker shade on the side away from the light + many thin tapered fold
// strokes running along the drape direction, clipped to the garment. density 1 ≈ 30 strokes per garment.
export function clothTexture(ctx, poly, [x, y, w, h], color, seed, turn = 0, dir = Math.PI / 2, density = 1) {
  ctx.save(); ctx.clip(pathFrom(poly));
  ctx.fillStyle = shade(color, 0.8); ctx.beginPath(); const sx = x + w * (0.66 - turn * 0.15);
  ctx.moveTo(sx, y); ctx.bezierCurveTo(sx - w * 0.08, y + h * 0.4, sx + w * 0.05, y + h * 0.7, sx - w * 0.04, y + h); ctx.lineTo(x + w + 50, y + h); ctx.lineTo(x + w + 50, y); ctx.closePath(); ctx.fill();
  const r = mulberry32(hash('cl', seed)), n = Math.round(8 * density); // v0.6: fewer, bolder folds (ref k01/k29: robes carry a handful of long lines, not hatching)
  for (let i = 0; i < n; i++) {
    // folds in groups: pick a group centre, strokes fan slightly from it; long (35–85% of the garment) and directed
    const g = Math.floor(r() * 7), gx = x + (g + 0.5) / 7 * w, px = gx + (r() - 0.5) * w * 0.09, py = y + r() * h * 0.35, L = h * (0.35 + r() * 0.5),
      d = dir + (gx - (x + w / 2)) / w * 0.25 + (r() - 0.5) * 0.08, bend = (r() - 0.5) * 0.15;
    const pts = []; for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push([px + Math.cos(d + bend * u) * L * u, py + Math.sin(d + bend * u) * L * u]); }
    inkLine(ctx, pts, { w: 1.6 + r() * 1.0, taper: 0.45, wobble: 0.3, heavy: 0, gaps: 0, seed: hash(seed, i), minPx: 2.4 });
  }
  ctx.restore();
}
