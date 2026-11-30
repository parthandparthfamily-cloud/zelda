// b03 — THE REQUEST (17.61–30.71): S10 kneeling between guards → one finger rises (gesture insert) → orbit ·
// S11 the builder's own line, pull reveal to the bridge through the window → hard · S12 ECU, punch on "underneath" →
// hard · S13 the king laughs on his throne (low angle) → whip_v down · S14 OTS from the throne down to the kneeling
// builder, crane up / drop back (parallel sentence, WIT 4) → hard · S15 ECU "Fine", true hold → hard (bookend next).
import { multiKey, frame, DRIFT, FPS, on2, ease, families, lerp, clamp01, P, drawPerson, headAt, blinkLid, mouthAt, forearm,
  sky, moon, wall, floor, flame, castShadow, lightShaft, archWindow, skyline, houses, treeClump, water, line, shape, dashed, ellipsePts,
  pathFrom, smooth, shade, crack, mulberry32, hash, W, H } from '../kit.js';
import { builder, king, guard } from '../cast.js';
import { bridge, spear, ropeBind } from '../props.js';
import { hallBack, hallFloor } from './b02.js';

// ---------- kneeling figure (drawPerson has no kneel): the upper body is drawn `drop` units lower and clipped at the
// waist; the thighs/knees are a wide robe mound pooled on the floor. (x, y) = the floor point under the knees.
function kneel(c, spec, pose, seed, { drop = 150, clipY = -188 } = {}) {
  const s = pose.s ?? 1, [robe] = spec.body?.robe || [P.teal];
  c.save(); c.translate(pose.x, pose.y + drop * s); c.scale(s, s);
  const fl = -drop; // floor in person-local units
  const mp = shape(c, [[-132, -262], [132, -262], [146, fl - 70], [168, fl - 6, 'c'], [96, fl + 10], [30, fl + 2], [0, fl - 6], [-30, fl + 2], [-96, fl + 10], [-168, fl - 6, 'c'], [-146, fl - 70]], robe, { w: 3, seed: hash(seed, 'mound') });
  c.save(); c.clip(pathFrom(mp)); c.fillStyle = shade(robe, 0.8); c.beginPath(); c.moveTo(40, -270); c.bezierCurveTo(70, fl - 40, 120, fl - 10, 200, fl + 20); c.lineTo(200, -270); c.closePath(); c.fill(); c.restore(); // shade side
  const fc = shade(robe, 0.62);
  for (const sd of [-1, 1]) { line(c, [[sd * 40, -200], [sd * 70, fl - 40], [sd * 96, fl + 4]], { w: 1.8, seed: hash(seed, 'kf', sd), taper: 0.4 }); // the two thighs
    for (let k = 0; k < 3; k++) line(c, [[sd * (100 + k * 14), -210 + k * 10], [sd * (124 + k * 12), fl - 20 + k * 6]], { w: 2, seed: hash(seed, 'kf2', sd, k), color: fc, taper: 0.4 }); }
  dashed(c, [[-150, fl - 4], [-60, fl + 6], [0, fl - 2], [60, fl + 6], [150, fl - 4]], { seed: hash(seed, 'khem'), w: 1.2, on: 0.04, off: 0.03 });
  c.restore();
  c.save(); c.translate(pose.x, pose.y + drop * s); c.scale(s, s); c.beginPath(); c.rect(-600, -1400, 1200, 1400 + clipY); c.clip(); c.scale(1 / s, 1 / s); c.translate(-pose.x, -(pose.y + drop * s));
  drawPerson(c, spec, { ...pose, y: pose.y + drop * s }, seed);
  c.restore();
}
const kneelHead = (pose, spec, drop = 150) => headAt({ ...pose, y: pose.y + drop * (pose.s ?? 1) }, spec);
// bound wrists of a kneeling figure (hands pose [±55,150] → wrists near local (0,-229) after the drop)
function kneelRope(c, pose, seed, drop = 150) { const s = pose.s ?? 1; c.save(); c.translate(pose.x, pose.y + drop * s); c.scale(s, s); ropeBind(c, 0, -214, 96, seed); c.restore(); }
const BOUND = { armL: { hand: [62, 150], grip: 'fist' }, armR: { hand: [-62, 150], grip: 'fist' } };

// guard holding his spear upright (spear behind the fist)
function guardWithSpear(c, k, pose, side, seed, head = {}) {
  const s = pose.s ?? 1, hx = side * -10, hy = 150; // fist in front of the chest, spear on the outside
  c.save(); c.translate(pose.x + (side * (240 / 2 - 16) + (pose.turn || 0) * 30 + hx) * s, pose.y + (-379 + hy + 30) * s); spear(c, 1250, seed + 3); c.restore();
  drawPerson(c, guard(k), { ...pose, head: { expr: 'stern', ...head }, [side < 0 ? 'armL' : 'armR']: { hand: [hx, hy], grip: 'fist' }, [side < 0 ? 'armR' : 'armL']: { hand: [side * 50, 215], grip: 'relaxed' } }, seed);
}

// ---------- heavier ink in close-ups: draw the layer at 1/k resolution and scale it back up, so every stroke is k×
// wider on screen (STYLE_GUIDE §3: lines thicken in CUs, not 1:1). k follows the camera's zoom; pure function of the
// camera, the pooled canvas is fully cleared on every use (no state between frames).
const pool = new Map();
function offscreen(name, w, h) { let cv = pool.get(name); if (!cv) { cv = document.createElement('canvas'); pool.set(name, cv); } if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return cv; }
const inkK = (cam) => Math.max(1, Math.min(1.7, 0.78 + 0.16 * cam.zoom * (cam.lens || 1)));
function heavy(fn) {
  return (c, lt, info) => {
    const k = inkK(info.cam); if (k < 1.04) { fn(c, lt, info); return; }
    const w = Math.round(W / k), h = Math.round(H / k), cv = offscreen('heavy', w, h), o = cv.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.filter = 'none'; o.clearRect(0, 0, w, h);
    const m = c.getTransform(), sx = w / W, sy = h / H; o.setTransform(m.a * sx, m.b * sy, m.c * sx, m.d * sy, m.e * sx, m.f * sy);
    fn(o, lt, info);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, w, h, 0, 0, W, H); c.restore();
  };
}

// ---------- gesture-insert hand: palm toward the lens, INDEX finger up on the thumb side, three fingers curled with the
// thumb folded across them (a centred lone finger reads as a rude sign — never use drawHand 'point' this big)
function pointHand(c, x, y, ang, sc, skin, seed) { // (x,y) = wrist, ang = direction the finger points
  c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2); c.scale(sc, sc);
  const dk = shade(skin, 0.82);
  shape(c, [[-36, 4], [34, 4], [42, -38], [38, -74], [-28, -78], [-40, -40]], skin, { w: 2.6, seed: hash(seed, 'palm') });
  c.save(); c.fillStyle = dk; c.beginPath(); c.ellipse(20, -30, 18, 30, 0.2, 0, 6.28); c.fill(); c.restore();
  shape(c, [[-34, -64], [-33, -150], [-24, -176, 'c'], [-12, -152], [-10, -66]], skin, { w: 2.4, seed: hash(seed, 'idx') }); // index finger
  for (const ky of [-104, -136]) line(c, [[-30, ky], [-14, ky - 2]], { w: 1.3, seed: hash(seed, 'ik', ky) });
  shape(c, ellipsePts(-22, -164, 6, 8, 10), '#f3b4b0', { w: 1, seed: hash(seed, 'nail') });
  for (let k = 0; k < 3; k++) { const yy = -74 + k * 15; // curled fingers (finger pads toward us), shortest at the bottom
    shape(c, [[-8, yy - 8], [38 - k * 3, yy - 9], [46 - k * 3, yy, 'c'], [38 - k * 3, yy + 8], [-8, yy + 8], [-12, yy, 'c']], k % 2 ? skin : shade(skin, 0.94), { w: 2, seed: hash(seed, 'cf', k) });
    line(c, [[16, yy - 6], [18, yy + 6]], { w: 1.1, seed: hash(seed, 'cfk', k) }); }
  shape(c, [[46, -6], [52, -26], [30, -46], [2, -56], [-10, -50], [-2, -40], [24, -30], [36, -14]], skin, { w: 2.4, seed: hash(seed, 'th') }); // thumb across them
  shape(c, ellipsePts(-3, -50, 6, 5, 8, 0.4), '#f3b4b0', { w: 1, seed: hash(seed, 'tn') });
  for (const [a, b] of [[[-30, -20], [10, -4]], [[-26, -44], [-6, -24]]]) line(c, [a, b], { w: 1.4, seed: hash(seed, 'pc', a[1]), taper: 0.5 }); // palm creases
  c.restore();
}
function sleeve(c, x0, y0, x1, y1, robe, w, seed) { // belled sleeve to a dark cuff opening (forearm() without its hand)
  const g = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(g), ny = Math.cos(g), cuff = w * 1.25;
  shape(c, [[x0 + nx * w, y0 + ny * w], [x1 + nx * cuff, y1 + ny * cuff, 'c'], [x1 - nx * cuff, y1 - ny * cuff, 'c'], [x0 - nx * w, y0 - ny * w]], robe, { w: 3, seed: hash(seed, 'sv') });
  const fc = shade(robe, 0.68); for (let k = 0; k < 5; k++) { const t = 0.15 + k * 0.17, o = (k % 2 ? 0.35 : -0.3) * w; line(c, [[x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o], [x0 + (x1 - x0) * (t + 0.18) + nx * o * 1.2, y0 + (y1 - y0) * (t + 0.18) + ny * o * 1.2]], { w: 2, seed: hash(seed, 'svf', k), color: fc, taper: 0.4 }); }
  shape(c, ellipsePts(x1, y1, cuff * 0.92, cuff * 0.22, 14, g + Math.PI / 2), '#1a1424', { w: 2, seed: hash(seed, 'svo') });
}
// quoted speech under a walrus moustache: the drawn mouth sits hidden behind the moustache, so the flap is drawn on
// top — a dark opening with teeth under the moustache fringe and the lower lip/chin dropping with it.
function talkMouth(c, spec, pose, kind, seed) {
  if (!kind || kind === 'closed') return;
  const h = { talkA: 8, open: 12, talkO: 11, smallOpen: 5, smile: 0, laugh: 14, grin: 9 }[kind] ?? 8; if (!h) return;
  const hd = headAt(pose, spec), sc = (pose.s ?? 1) * (spec.headScale ?? 0.8), tr = pose.turn || 0, fx = tr * 52 * 0.42 + tr * 8;
  const w = kind === 'talkO' || kind === 'smallOpen' ? 9 : 14;
  c.save(); c.translate(hd.x, hd.y); c.scale(sc, sc); c.rotate(pose.head?.tilt || 0);
  const y0 = 60, sk = spec.skin[0];
  shape(c, [[fx - w * 1.35, y0], [fx + w * 1.35, y0], [fx + w * 1.15, y0 + h + 4], [fx, y0 + h + 11], [fx - w * 1.15, y0 + h + 4]], sk, { w: 1.8, seed: hash(seed, 'chin') }); // dropped chin
  const mp = shape(c, [[fx - w, y0, 'c'], [fx + w, y0, 'c'], [fx + w * 0.7, y0 + h * 0.8], [fx, y0 + h], [fx - w * 0.7, y0 + h * 0.8]], '#3a0f14', { w: 2.2, seed: hash(seed, 'mo') });
  c.save(); c.clip(pathFrom(mp)); c.fillStyle = P.teeth; for (let i = -2; i <= 1; i++) c.fillRect(fx + i * w * 0.45 + 1, y0 - 2, w * 0.42 - 2, h * 0.35);
  c.fillStyle = '#c4505a'; c.beginPath(); c.ellipse(fx, y0 + h, w * 0.5, h * 0.3, 0, 0, 6.28); c.fill(); c.restore();
  for (let k = 0; k < 9; k++) { const px = fx - w * 1.2 + k * w * 0.3; line(c, [[px, y0 - 14], [px + 1, y0 + 2 + (k % 3) * 2]], { w: 1.6, seed: hash(seed, 'fr', k), color: spec.moustacheColor || P.ash, taper: 0.5 }); line(c, [[px + 3, y0 - 10], [px + 4, y0 + 1]], { w: 0.9, seed: hash(seed, 'fi', k), taper: 0.5 }); }
  c.restore();
}

// ---------- an original throne: tall teal-lacquered back with a pointed ogee crest, quilted coral panel with gold studs,
// gold finial posts, scrolled armrests. Origin = floor centre under the seat, local units (scale s).
function throneBack(c, x, y, s, seed) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const out = [[-250, -150, 'c'], [-250, -820], [-190, -930], [-90, -1000], [0, -1120], [90, -1000], [190, -930], [250, -820], [250, -150, 'c']];
  shape(c, out.map(([px, py, k]) => [px * 1.07, py - 20 * (py < -500 ? 1 : 0), k]), P.gold, { w: 3, seed: hash(seed, 'tr0') }); // gold rim
  const bp = shape(c, out, P.tealDark, { w: 3, seed: hash(seed, 'tr1') });
  c.save(); c.clip(pathFrom(bp)); c.fillStyle = shade(P.tealDark, 0.75); c.fillRect(60, -1200, 300, 1100); c.restore();
  const inner = [[-185, -240, 'c'], [-185, -790], [-130, -870], [-60, -920], [0, -1010], [60, -920], [130, -870], [185, -790], [185, -240, 'c']];
  const ip = shape(c, inner, '#c8606e', { w: 2.4, seed: hash(seed, 'tr2') });
  c.save(); c.clip(pathFrom(ip)); const r = mulberry32(hash(seed, 'quilt'));
  for (let k = -8; k <= 8; k++) { line(c, [[k * 70 - 400, -240], [k * 70 + 400, -1040]], { w: 1.4, seed: hash(seed, 'q1', k), color: '#8a3a4e', taper: 0.02 }); line(c, [[k * 70 + 400, -240], [k * 70 - 400, -1040]], { w: 1.4, seed: hash(seed, 'q2', k), color: '#8a3a4e', taper: 0.02 }); }
  c.fillStyle = shade('#c8606e', 0.85); c.fillRect(50, -1100, 200, 900);
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 12; j++) { const px = i * 70 + (j % 2) * 35, py = -270 - j * 57; shape(c, ellipsePts(px, py, 7, 7, 8), P.mustard, { w: 1.2, seed: hash(seed, 'st', i, j) }); }
  for (let k = 0; k < 30; k++) { const px = -180 + r() * 360, py = -260 - r() * 700; dashed(c, [[px, py], [px + 20, py + 6], [px + 36, py]], { seed: hash(seed, 'pf', k), w: 1.0 }); }
  c.restore();
  for (const sd of [-1, 1]) { // finial posts
    const px = sd * 280; shape(c, [[px - 24, -110, 'c'], [px + 24, -110, 'c'], [px + 22, -860, 'c'], [px - 22, -860, 'c']], P.tealDark, { w: 2.6, seed: hash(seed, 'po', sd) });
    for (let k = 0; k < 5; k++) line(c, [[px - 8 + k * 4, -150], [px - 6 + k * 4, -830]], { w: 1.1, seed: hash(seed, 'pg', sd, k), color: shade(P.tealDark, 0.6), taper: 0.05 });
    for (const by of [-300, -600]) shape(c, [[px - 30, by - 14, 'c'], [px + 30, by - 14, 'c'], [px + 30, by + 14, 'c'], [px - 30, by + 14, 'c']], P.gold, { w: 2, seed: hash(seed, 'bd', sd, by) });
    shape(c, ellipsePts(px, -900, 40, 44, 14), P.gold, { w: 2.4, seed: hash(seed, 'fb', sd) }); shape(c, [[px - 10, -940], [px, -1000], [px + 10, -940]], P.gold, { w: 2, seed: hash(seed, 'fs', sd) });
    c.save(); c.globalAlpha = 0.8; c.fillStyle = '#fff3c4'; c.beginPath(); c.ellipse(px - 14, -914, 9, 6, -0.5, 0, 6.28); c.fill(); c.restore();
  }
  shape(c, ellipsePts(0, -1040, 34, 34, 14), '#2f6fb0', { w: 2.4, seed: hash(seed, 'gem') }); // a blue stone in the crest
  c.restore();
}
function throneFront(c, x, y, s, seed) { // seat front + armrests (drawn over the sitter's lap)
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const sd of [-1, 1]) {
    const ax = sd * 230; shape(c, [[ax - 70, -250, 'c'], [ax + 70, -250, 'c'], [ax + 60, -190], [ax + 52, 0, 'c'], [ax - 52, 0, 'c'], [ax - 60, -190]], P.tealDark, { w: 2.8, seed: hash(seed, 'arm', sd) });
    shape(c, [[ax - 90, -262, 'c'], [ax + 90, -262, 'c'], [ax + 96, -236, 'c'], [ax - 96, -236, 'c']], P.gold, { w: 2.4, seed: hash(seed, 'arr', sd) });
    line(c, ellipsePts(ax + sd * 74, -248, 18, 14, 10).concat([ellipsePts(ax + sd * 74, -248, 18, 14, 10)[0]]), { w: 2, seed: hash(seed, 'scr', sd) });
    for (let k = 0; k < 4; k++) line(c, [[ax - 30 + k * 18, -220], [ax - 28 + k * 18, -20]], { w: 1.2, seed: hash(seed, 'ag', sd, k), color: shade(P.tealDark, 0.55), taper: 0.05 });
    shape(c, ellipsePts(ax, -120, 26, 26, 12), P.gold, { w: 2, seed: hash(seed, 'medal', sd) });
  }
  c.restore();
}
// seated figure: upper body from drawPerson (clipped at the hips), lap + shins as a robe skirt, slippers on the step
function seated(c, spec, pose, seed, { drop = 95 } = {}) {
  const s = pose.s ?? 1, [robe] = spec.body?.robe || [P.teal];
  c.save(); c.translate(pose.x, pose.y); c.scale(s, s);
  for (const sd of [-1, 1]) shape(c, [[sd * 50 - 32, 0], [sd * 50 - 26, -24], [sd * 50 + 4, -30], [sd * 50 + 30, -22], [sd * 50 + 34, 0]], P.mustard, { w: 2.4, seed: hash(seed, 'sl', sd) });
  const sk = shape(c, [[-150, -200], [150, -200], [176, -150], [150, -40], [140, -22, 'c'], [-140, -22, 'c'], [-150, -40], [-176, -150]], robe, { w: 3, seed: hash(seed, 'skirt') });
  c.save(); c.clip(pathFrom(sk)); c.fillStyle = shade(robe, 0.8); c.fillRect(40, -220, 200, 220); c.restore();
  for (const sd of [-1, 1]) { line(c, [[sd * 150, -150], [sd * 80, -140], [sd * 10, -150]], { w: 1.8, seed: hash(seed, 'knee', sd), taper: 0.4 });
    for (let k = 0; k < 3; k++) line(c, [[sd * (40 + k * 34), -140], [sd * (44 + k * 36), -30]], { w: 2, seed: hash(seed, 'sh', sd, k), color: shade(robe, 0.62), taper: 0.4 }); }
  c.restore();
  c.save(); c.translate(pose.x, pose.y + drop * s); c.scale(s, s); c.beginPath(); c.rect(-600, -1400, 1200, 1400 - 165); c.clip(); c.scale(1 / s, 1 / s); c.translate(-pose.x, -(pose.y + drop * s));
  drawPerson(c, spec, { ...pose, y: pose.y + drop * s }, seed);
  c.restore();
}

// ---------- S11: an open arched window (hole cut in the wall layer) and the night outside ----------
function archPts(x, y, w, h) { return [[x, y + h, 'c'], [x, y + w * 0.5], [x + w * 0.15, y + w * 0.12], [x + w * 0.5, y], [x + w * 0.85, y + w * 0.12], [x + w, y + w * 0.5], [x + w, y + h, 'c']]; }
function openWindow(c, x, y, w, h, seed) {
  const pts = archPts(x, y, w, h);
  // thick coral reveal + voussoirs around the opening
  const outer = pts.map((p) => [p[0] + (p[0] - (x + w / 2)) * 0.2, p[1] - 34, p[2]]); outer[0][1] += 34; outer[6][1] += 34;
  shape(c, outer, P.coral, { w: 2.6, seed });
  for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI, cx = x + w / 2, cy = y + w * 0.5; line(c, [[cx + Math.cos(a) * w * 0.5, cy + Math.sin(a) * w * 0.5], [cx + Math.cos(a) * (w * 0.5 + w * 0.2), cy + Math.sin(a) * (w * 0.5 + 34)]], { w: 1.6, seed: hash(seed, 'vs', k), color: shade(P.coral, 0.45) }); }
  for (const sd of [0, 1]) for (let k = 0; k < 6; k++) { const yy = y + w * 0.5 + k * (h - w * 0.5) / 6; const xx = sd ? x + w : x - w * 0.2; line(c, [[xx, yy], [xx + w * 0.2, yy]], { w: 1.5, seed: hash(seed, 'jt', sd, k), color: shade(P.coral, 0.45) }); }
  // inner reveal (the wall's thickness seen at an angle): a shaded band on the left
  shape(c, [[x, y + h, 'c'], [x, y + w * 0.5], [x + w * 0.15, y + w * 0.12], [x + w * 0.2, y + w * 0.2], [x + w * 0.09, y + w * 0.5], [x + w * 0.09, y + h - 10, 'c']], '#c8606e', { w: 1.6, seed: seed + 3 });
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(pathFrom(smooth(archPts(x + w * 0.09, y + w * 0.06, w * 0.91, h - w * 0.06), true))); c.restore(); // the hole
  shape(c, [[x - w * 0.24, y + h, 'c'], [x + w * 1.24, y + h, 'c'], [x + w * 1.28, y + h + 46, 'c'], [x - w * 0.28, y + h + 46, 'c']], P.coralLit, { w: 2.6, seed: seed + 4 }); // sill
  line(c, [[x + w * 0.55, y + w * 0.08], [x + w * 0.55, y + h]], { w: 7, seed: seed + 5, color: '#1d1a26' }); // one iron mullion
  for (let k = 1; k <= 3; k++) line(c, [[x + w * 0.1, y + w * 0.5 + k * (h - w * 0.5) / 4], [x + w, y + w * 0.5 + k * (h - w * 0.5) / 4]], { w: 3.4, seed: hash(seed, 'bar', k), color: '#1d1a26' });
}

// world point that sits at screen (sx, sy) for a layer at depth d when the camera has settled on framing F
const wpos = (F, d, sx, sy) => { const z = Math.pow(F.zoom, 1 / d); return [540 + (F.x - 540) / d + (sx - 540) / z, 960 + (F.y - 960) / d + (sy - 960) / z, z]; };
export function beat(words, { at, cut, q }) {
  const c10 = cut('The', 17.5), c11 = cut('Before'), c12 = cut('And', 24.5), c13 = cut('The', 26.4), c14 = cut('If'), c15 = cut('Fine'), c16 = cut('Morning');

  // ================= S10 — the builder kneeling between two guards; one finger rises =================
  const DX = 170, B10 = { x: 540 + DX, y: 1840, s: 1.42 }, G10a = { x: 175 + DX, y: 1800, s: 1.38, turn: 0.45 }, G10b = { x: 905 + DX, y: 1800, s: 1.38, turn: -0.45 };
  const H10 = kneelHead(B10, builder);
  const tBld = at('builder'), tArg = at('argue'), tOne = at('one', 20);
  const s10 = multiKey(c10, c11, [
    { depth: 1.35, fn: (c, lt) => hallBack(c, lt) },
    { depth: 1.15, fn: (c) => hallFloor(c) },
    { depth: 1, fn: (c) => { // flat blue cast shadows of the three on the coral floor (light from the upper left windows)
        for (const [x, y, w] of [[G10a.x, G10a.y, 110], [B10.x, B10.y, 150], [G10b.x, G10b.y, 110]]) castShadow(c, [[x - w, y - 8], [x + w, y - 8], [x + w + 520, y + 300], [x - w + 420, y + 330]], { color: 'rgba(30,60,150,0.55)' }); } },
    { depth: 1, rim: true, fn: heavy((c, lt) => {
        const t2 = on2(lt);
        guardWithSpear(c, 0, G10a, 1, 61, { look: [0.6, 0.2], lid: blinkLid(t2, [1.4], 0.4) ?? 0.4 });
        guardWithSpear(c, 3, G10b, -1, 62, { look: [-0.6, 0.2], lid: blinkLid(t2, [2.3], 0.4) ?? 0.4, expr: 'sceptic' });
        kneel(c, builder, { ...B10, head: { expr: 'weary', look: [0, 0.1], lid: blinkLid(t2, [tArg - c10 - 0.05], 0.6) ?? 0.6 }, ...BOUND }, 9);
        kneelRope(c, B10, 63);
      }) },
    { depth: 1, fn: (c, lt) => { // GESTURE_INSERT: his own bound hands rise from the bottom edge, ONE finger up (screen space, perspective-large)
        const fr = 6 / FPS, u = clamp01((lt - (tOne - c10 - fr)) / fr); if (u <= 0) return;
        const e = families.pout(3)(u), grow = 1 + 0.035 * Math.max(0, lt - (tOne - c10)); // ease-out arc; then creeps with the camera
        c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W * 0.7, H); c.scale(grow, grow); c.translate(-W * 0.7, -H);
        const P0 = [940, 2620], P1 = [790, 1660], C = [1060, 2000]; // gentle arc (control point off the chord)
        const wx = (1 - e) * (1 - e) * P0[0] + 2 * e * (1 - e) * C[0] + e * e * P1[0], wy = (1 - e) * (1 - e) * P0[1] + 2 * e * (1 - e) * C[1] + e * e * P1[1];
        const a = lerp(0.55, 0.12, e); // forearm swings upright as it rises
        const ex = wx + Math.sin(a) * 700, ey = wy + Math.cos(a) * 700, g = Math.atan2(wy - ey, wx - ex);
        const [rb, rd] = builder.body.robe, sk = builder.skin[0];
        forearm(c, ex - 150, ey + 30, wx - 105, wy + 75, { robe: rd, skin: sk, grip: 'fist', side: -1, seed: 71, w: 95, handScale: 2.7 }); // the other bound hand, behind
        sleeve(c, ex, ey, wx, wy, rb, 105, 72);
        pointHand(c, wx + Math.cos(g) * 10, wy + Math.sin(g) * 10, g, 4.1, sk, 73);
        const nx = -Math.sin(g), ny = Math.cos(g);
        for (let k = 0; k < 3; k++) { const bx = wx + Math.cos(g) * (2 - k * 22) - 50 * nx, by = wy + Math.sin(g) * (2 - k * 22) - 50 * ny; // rope turns round both wrists
          shape(c, [[bx - nx * 140, by - ny * 140], [bx + nx * 150, by + ny * 150], [bx + nx * 150 - Math.cos(g) * 18, by + ny * 150 - Math.sin(g) * 18], [bx - nx * 140 - Math.cos(g) * 18, by - ny * 140 - Math.sin(g) * 18]], k % 2 ? '#c9a46a' : '#b8925a', { w: 2.4, seed: hash(74, k) });
          for (let q2 = 0; q2 < 5; q2++) line(c, [[bx - nx * (110 - q2 * 55), by - ny * (110 - q2 * 55)], [bx - nx * (92 - q2 * 55) - Math.cos(g) * 16, by - ny * (92 - q2 * 55) - Math.sin(g) * 16]], { w: 1.2, seed: hash(75, k, q2), color: '#6a4a2a' }); }
      } },
  ], [{ t: 0, f: frame(B10.x, 1260, 1.22), drift: DRIFT.med },
      { t: tBld - c10, f: frame(H10.x, H10.y + 130, 2.15), e: 'land', frames: 22, drift: DRIFT.med },
      { t: tOne - c10, f: frame(H10.x + 40, H10.y + 70, 3.0), e: 'move', frames: 28, drift: DRIFT.med }], { bg: P.wall, out: { type: 'orbit', dir: 1 } });
  { const cam = s10.camera; s10.camera = (lt, d) => ({ ...cam(lt, d), aperture: 9, focus: 1 }); } // soft hall behind (DOF)

  // ================= S11 — "Before you kill me march your army across my bridge" =================
  const F11 = frame(560, 1330, 1.22);                       // the framing the pull reveal lands on ("bridge")
  const [hx11, hy11] = wpos(F11, 1, 300, 880);              // the builder's head, lower left
  const B11 = { x: hx11 - 0.4 * 18 * 1.5, y: hy11 + 529 * 1.5 - 150 * 1.5, s: 1.5, turn: 0.4 };
  const [wx0, wy0, wz] = wpos(F11, 1.3, 575, 230), [wx1, wy1] = wpos(F11, 1.3, 1010, 960); // open window, upper right
  const WIN = [wx0, wy0, wx1 - wx0, wy1 - wy0];
  const [mxw, myw, mz] = wpos(F11, 3.2, 900, 400), [bxw, byw] = wpos(F11, 3.2, 560, 760), [bx2] = wpos(F11, 3.2, 1060, 760);
  const sp11 = [[at('Before') - c11, at('me', 22) + 0.1 - c11], [at('march') - c11, at('bridge', 24) + 0.3 - c11]];
  const tBr = at('bridge', 24), H11 = kneelHead(B11, builder);
  const s11 = multiKey(c11, c12, [
    { depth: 3.2, fn: (c, lt) => { // the night outside: moon, far roofs, the old bridge over the river
        sky(c, { rect: [-3000, -3000, 8000, 7000] }); moon(c, mxw, myw, 70 / mz, { seed: 31 });
        const bw = bx2 - bxw, bh = bw * 0.16;
        skyline(c, bxw - bw * 0.6, byw - bh * 0.2, bw * 2.2, bh * 1.4, { seed: 32, towers: 3, color: P.wallShade }); houses(c, bxw - bw * 0.5, byw + bh * 0.1, bw * 2, { h: bh * 0.35, seed: 33 });
        water(c, [bxw - bw, byw + bh * 0.9, bw * 3, 1200], { t: lt, seed: 36, color: '#0a3f8c', rows: 22, light: { x: mxw, w: 60 } });
        bridge(c, { x: bxw, y: byw, w: bw, h: bh, arches: 5, seed: 37, torches: 5, t: lt, detail: 0.8 });
      } },
    { depth: 1.3, fn: (c, lt) => { hallBack(c, lt, { windows: [[-560, 420]], seed: 120 }); openWindow(c, ...WIN, 121); } },
    { depth: 1.12, fn: (c) => { hallFloor(c, { seed: 130 }); castShadow(c, [[B11.x - 160, B11.y - 6], [B11.x + 160, B11.y - 6], [B11.x + 700, B11.y + 300], [B11.x + 300, B11.y + 330]], { color: 'rgba(30,60,150,0.55)' }); } },
    { depth: 1, rim: { strength: 1.1 }, fn: heavy((c, lt) => {
        const t2 = on2(lt), m = mouthAt(t2, sp11, 'closed', 11);
        const pose = { ...B11, head: { expr: 'weary', look: [0.6, -0.15], lid: blinkLid(t2, [1.05]) ?? 0.55, brow: 0.05 }, ...BOUND };
        kneel(c, builder, pose, 9); kneelRope(c, B11, 64);
        talkMouth(c, builder, { ...pose, y: B11.y + 150 * B11.s }, m, 11);
      }) },
  ], [{ t: 0, f: frame(H11.x + 70, H11.y + 110, 2.4), drift: DRIFT.med },
      { t: at('kill') - c11, f: frame(H11.x + 40, H11.y + 80, 3.1), e: 'land', frames: 18, drift: DRIFT.med },
      { t: tBr - c11, f: F11, e: 'move', frames: 22, drift: -DRIFT.med }], { bg: P.wall, out: { type: 'hard' } });
  { const cam = s11.camera; s11.camera = (lt, d) => ({ ...cam(lt, d), aperture: 7, focus: 1 }); }

  // ================= S12 — ECU "And let me stand underneath it" (3/4, window light behind) =================
  const B12 = { x: 540, y: 2300, s: 1.6, turn: -0.35 }, H12 = kneelHead(B12, builder);
  const sp12 = [[at('And', 24.5) - c12, at('it', 26) + 0.08 - c12]];
  const s12 = multiKey(c12, c13, [
    { depth: 1.6, fn: (c, lt) => hallBack(c, lt, { windows: [[620, 600]], seed: 140 }) },
    { depth: 1, rim: { strength: 0.9 }, fn: heavy((c, lt) => {
        const t2 = on2(lt), pose = { ...B12, head: { expr: 'neutral', lid: blinkLid(t2, [0.25]) ?? 0.52, brow: 0, look: [-0.45, -0.05] }, ...BOUND };
        kneel(c, builder, pose, 9);
        talkMouth(c, builder, { ...pose, y: B12.y + 150 * B12.s }, mouthAt(t2, sp12, 'closed', 12), 12);
      }) },
  ], [{ t: 0, f: frame(H12.x + 60, H12.y + 110, 2.9), drift: DRIFT.med },
      { t: at('stand') - c12, f: frame(H12.x + 20, H12.y + 70, 3.6), e: 'move', frames: 14, drift: DRIFT.fast },
      { t: at('underneath') - c12, f: frame(H12.x - 10, H12.y + 30, 6.0), e: 'punch', frames: 8, drift: DRIFT.med }], { bg: P.wall, out: { type: 'hard' } });
  { const cam = s12.camera; s12.camera = (lt, d) => ({ ...cam(lt, d), aperture: 12, focus: 1 }); }

  // ================= S13 — the king laughs (low angle, throne) =================
  const TH = { x: 540, y: 1760, s: 1.05 }, K13 = { x: 540, y: 1760 - 6, s: 1.2 };
  const tLaugh = at('laughs'), lA = tLaugh - c13;
  const K13h = headAt({ ...K13, y: K13.y + 95 * K13.s }, king);
  const s13 = multiKey(c13, c14, [
    { depth: 1.5, fn: (c, lt) => hallBack(c, lt, { windows: [[-60, 330], [920, 330]], seed: 150 }) },
    { depth: 1.08, fn: (c) => throneBack(c, TH.x, TH.y, TH.s, 151) },
    { depth: 1, rim: true, fn: heavy((c, lt) => {
        const t2 = on2(lt), st = t2 < lA - 0.27 ? 0 : t2 < lA - 0.13 ? 1 : t2 < lA - 0.01 ? 2 : 3; // laugh built in 2s steps: neutral → squint → closed smile → open laugh
        const head = [{ expr: 'smug', lid: blinkLid(t2, [0.15], 0.6) ?? 0.6, look: [0, 0.3], tilt: 0 },
          { expr: 'smug', lid: 0.84, look: [0, 0.2], mouth: 'closed', tilt: -0.03 },
          { expr: 'content', tilt: -0.07 },
          { expr: 'laugh', tilt: -0.11 - 0.02 * Math.min(2, Math.floor((t2 - lA) / 0.17)), mouth: Math.floor((t2 - lA) * FPS / 4) % 2 ? 'open' : 'laugh' }][st];
        seated(c, king, { ...K13, turn: 0, head, armL: { hand: [58, 162], grip: 'relaxed', ring: true }, armR: { hand: [-58, 166], grip: 'relaxed', ring: true } }, 58);
        throneFront(c, TH.x, TH.y, TH.s, 152);
      }) },
    { depth: 0.8, fn: (c) => { // dais steps under the throne, seen from below (low angle)
        for (let k = 0; k < 3; k++) { const y0 = 1770 + k * 150, x0 = -700 - k * 200, x1 = 1780 + k * 200;
          shape(c, [[x0, y0, 'c'], [x1, y0, 'c'], [x1, y0 + 150, 'c'], [x0, y0 + 150, 'c']], k % 2 ? P.coral : P.coralLit, { w: 3, seed: hash(153, k) });
          for (let j = 0; j < 14; j++) line(c, [[x0 + j * (x1 - x0) / 14 + (k % 2) * 60, y0 + 6], [x0 + j * (x1 - x0) / 14 + (k % 2) * 60 + 3, y0 + 146]], { w: 1.6, seed: hash(154, k, j), color: shade(P.coral, 0.45) });
          const r = mulberry32(hash(155, k)); for (let j = 0; j < 4; j++) crack(c, x0 + r() * (x1 - x0), y0 + 20 + r() * 100, 60 + r() * 60, { seed: hash(156, k, j), width: 1.6, color: shade(P.coral, 0.3) });
          c.save(); c.fillStyle = 'rgba(30,60,150,0.55)'; c.fillRect(x0, y0 + 110, x1 - x0, 40); c.restore(); }
      } },
  ], [{ t: 0, f: frame(540, K13h.y + 330, 1.2), drift: DRIFT.med },
      { t: lA, f: frame(K13h.x, K13h.y + 80, 2.9), e: 'land', frames: 20, drift: DRIFT.med }], { bg: P.wall, out: { type: 'whip_v', dir: 1 } });

  // ================= S14 — OTS from the throne down to the kneeling builder; crane up, then drop back down =================
  const B14 = { x: 560, y: 1150, s: 0.78 }, H14 = kneelHead(B14, builder), SQ = 0.84; // figures squashed: seen from above
  const F14a = frame(560, 1240, 1.7), F14b = frame(600, 1120, 1.08);
  const [kx14, ky14] = wpos(F14a, 0.68, 880, 1090); // the king's head (fg, soft) at the right at the start
  const K14 = { x: kx14 + 0.92 * 18 * 1.8, y: ky14 + 524 * 1.8, s: 1.8, turn: -0.92 };
  const sp14 = [[at('If') - c14, at('falls', 28) + 0.34 - c14], [at('it', 28.6) - c14, at('you', 29) + 0.14 - c14]];
  const s14 = multiKey(c14, c15, [
    { depth: 1.2, fn: (c, lt) => { // the hall floor seen from above: staggered slabs in steep perspective, window light with bar shadows
        floor(c, [-2400, -1600, 6000, 5600], { color: '#c8606e', cracks: 30, pebbles: 260, seed: 160 });
        const r = mulberry32(161);
        for (let k = 0; k < 22; k++) { const y0 = -1500 + k * k * 9.6 + k * 60, y1 = -1500 + (k + 1) * (k + 1) * 9.6 + (k + 1) * 60, sw = 150 + k * 9;
          line(c, [[-2400, y0], [3600, y0]], { w: 1.5, seed: hash(162, k), color: '#8a3a4e', taper: 0.01 });
          for (let xx = -2400 + (k % 2) * sw * 0.5; xx < 3600; xx += sw * (0.8 + r() * 0.4)) line(c, [[xx, y0], [xx + (xx - 540) * 0.04, y1]], { w: 1.4, seed: hash(163, k, Math.round(xx)), color: '#8a3a4e', taper: 0.05 }); }
        for (const [lx, ly] of [[-620, 560], [260, 700]]) {
          c.save(); c.fillStyle = 'rgba(255,214,190,0.34)'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 420, ly - 40); c.lineTo(lx + 760, ly + 820); c.lineTo(lx + 300, ly + 880); c.closePath(); c.fill();
          c.fillStyle = 'rgba(30,60,150,0.4)'; for (let b = 1; b < 4; b++) { const u = b / 4; c.beginPath(); c.moveTo(lx + 420 * u - 8, ly - 40 * u); c.lineTo(lx + 420 * u + 8, ly - 40 * u); c.lineTo(lx + 300 + 460 * u + 14, ly + 880 - 60 * u); c.lineTo(lx + 300 + 460 * u - 14, ly + 880 - 60 * u); c.closePath(); c.fill(); }
          c.restore(); }
        for (const [tx, ty] of [[-420, 300], [1500, 360]]) { shape(c, ellipsePts(tx, ty, 90, 60, 14), P.slateDark, { w: 2.4, seed: hash(164, tx) }); flame(c, tx, ty - 10, 46, lt, { seed: hash(165, tx) }); } // floor braziers
        // the top step of the dais at the bottom of the view, its edge in blue shade
        shape(c, [[-2400, 1900], [3600, 1760], [3600, 3600], [-2400, 3600]], P.coralLit, { w: 3, seed: 166 });
        c.save(); c.fillStyle = 'rgba(30,60,150,0.5)'; c.beginPath(); c.moveTo(-2400, 1900); c.lineTo(3600, 1760); c.lineTo(3600, 1720); c.lineTo(-2400, 1860); c.closePath(); c.fill(); c.restore();
        for (let k = 0; k < 16; k++) line(c, [[-2400 + k * 380, 1905 - k * 9], [-2380 + k * 380, 3600]], { w: 1.4, seed: hash(167, k), color: shade(P.coral, 0.5), taper: 0.02 });
      } },
    { depth: 1, fn: (c) => { for (const [x, y, w] of [[B14.x - 230, B14.y - 6, 90], [B14.x, B14.y, 120], [B14.x + 230, B14.y - 6, 90]]) castShadow(c, [[x - w, y], [x + w, y], [x + w + 330, y + 240], [x - w + 260, y + 260]], { color: 'rgba(30,60,150,0.6)' }); } },
    { depth: 1, rim: true, fn: heavy((c, lt) => {
        const t2 = on2(lt);
        c.translate(0, B14.y); c.scale(1, SQ); c.translate(0, -B14.y);
        guardWithSpear(c, 1, { x: B14.x - 230, y: B14.y - 6, s: 0.8, turn: 0.4 }, 1, 81, { look: [0.5, 0.4] });
        guardWithSpear(c, 2, { x: B14.x + 230, y: B14.y - 6, s: 0.8, turn: -0.4 }, -1, 82, { look: [-0.5, 0.4] });
        kneel(c, builder, { ...B14, head: { expr: 'weary', look: [0.1, -1], lid: blinkLid(t2, [0.9], 0.3) ?? 0.3 }, ...BOUND }, 9);
        kneelRope(c, B14, 65);
      }) },
    { depth: 0.68, fn: (c, lt) => { // the king in the foreground, soft: crown + fur mantle, profile, looking down; his mouth moves (quoted line)
        const t2 = on2(lt);
        drawPerson(c, king, { ...K14, head: { expr: 'smug', look: [-1, 0.6], tilt: 0.12, mouth: mouthAt(t2, sp14, 'smile', 14) }, armL: { hand: [60, 240] }, armR: { hand: [40, 240] } }, 58);
      } },
  ], [{ t: 0, f: F14a, drift: DRIFT.med },
      { t: at('falls', 28) + 0.1 - c14, f: F14b, e: 'move', frames: 14, drift: -DRIFT.med },
      { t: at('you', 29) - c14, f: frame(H14.x, B14.y - 370 * B14.s * SQ, 4.4), e: 'land', frames: 20, drift: DRIFT.med }], { bg: '#c8606e', out: { type: 'hard' } });
  { const cam = s14.camera; s14.camera = (lt, d) => ({ ...cam(lt, d), aperture: 14, focus: 1 }); }

  // ================= S15 — ECU "Fine" (frontal, eyes band), then a true hold =================
  const B15 = { x: 540, y: 2320, s: 1.6 }, H15 = kneelHead(B15, builder);
  const sp15 = [[at('Fine') - c15, at('Fine') + 0.3 - c15]];
  const s15 = multiKey(c15, c16, [
    { depth: 1.7, fn: (c, lt) => hallBack(c, lt, { windows: [[300, 560]], seed: 170 }) },
    { depth: 1, rim: { strength: 0.9 }, fn: heavy((c, lt) => {
        const t2 = on2(lt), pose = { ...B15, head: { expr: 'weary', lid: 0.58, look: [0, 0] }, ...BOUND };
        kneel(c, builder, pose, 9);
        talkMouth(c, builder, { ...pose, y: B15.y + 150 * B15.s }, mouthAt(t2, sp15, 'closed', 15), 15);
      }) },
  ], [{ t: 0, f: frame(H15.x, H15.y + 30, 6.2), drift: DRIFT.slow }], { bg: P.wall, out: { type: 'hard' } });
  { const cam = s15.camera; s15.camera = (lt, d) => ({ ...cam(lt, d), aperture: 12, focus: 1 }); }

  return [s10, s11, s12, s13, s14, s15];
}
