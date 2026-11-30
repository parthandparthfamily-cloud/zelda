// b06 — THE KING'S QUESTION (54.56–68.68): S28 track-walk: the king rides down the bank (horse walk on 2s), push lands
// on "water" → orbit · S29 OTS over the builder's blurred bald head up to the king on horseback, quoted line (flaps),
// push on "life" → hard · S30 the builder chest-deep under the arch: head lifts on "looks up" (land push ×2.5), then he
// talks (moustache/jaw flaps), gentle crane on "every bridge" → whip_h · S31 LIGHT_CYCLE (WIT 7): one held framing, each
// night swaps the bridge (timber trestle → pointed arch → round arch) and greys his hair → whip_h · S32 WIT 3: builder
// ECU talking → one continuous pull-and-push that ends on the king's face on "yours"; the king's face falls → hard.
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, clamp01, P, CLOTH, drawPerson, drawHead, drawMoustache, headAt, blinkLid, mouthAt,
  sky, moon, water, ripples, crowd, skyline, houses, treeClump, castShadow, line, shape, dashed, ellipsePts, pathFrom, smooth, shade, mixHex,
  hairStrokes, crack, dayLight, applyMultiply, mulberry32, hash, rand01, W, H } from '../kit.js';
import { drawHorse, strideOf } from '../../.claude/skills/ink-fable/lib/animals.js';
import { builder, builderYoung, king } from '../cast.js';
import { bridge, bank, stoneBlock, mallet } from '../props.js';

// ---------------- shared helpers ----------------
const DAY = '#3b6fc2';                         // morning sky: brighter blue, still the night-blue family
const RIVER = '#0a4596', RIVER_N = '#0d4796';
const softMul = (rgb, k) => 'rgb(' + rgb.slice(4, -1).split(',').map((v) => Math.round(+v + (255 - v) * k)).join(',') + ')';
const sm = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
// a framing that puts world point (wx, wy) of a layer at depth d at screen (sx, sy) with on-screen zoom z (lens 1)
const putD = (wx, wy, d, z, sx = 540, sy = 960) => { const ex = wx + (540 - sx) / z, ey = wy + (960 - sy) / z; return frame(540 + (ex - 540) * d, 960 + (ey - 960) * d, Math.pow(z, d)); };
// speaking spans (local seconds) of the words in [a, b)
const spans = (words, a, b, t0) => words.filter((w) => w.start >= a - 1e-6 && w.start < b).map((w) => [w.start - t0, w.end - t0]);

// ---- the king's horse: a pale grey with a teal-and-gold saddle cloth, gold bridle, tassels ----
const HORSE = { coat: '#d6d0e0', coatDark: '#7d7396', mane: P.lilac, saddle: { color: P.teal, trim: P.mustard }, bridle: P.mustard,
  riderLeg: '#b83a26', riderBoot: P.maroon };
// the king seated (rider callback): drawPerson standing with the waist at the seat; the rig clips the hips and draws the
// near leg. turn/head/arms come from the shot.
const kingRider = (o = {}) => (c, a) => {
  const rs = a.s * 0.85;
  c.save();
  if (o.lean) { c.translate(a.x, a.y); c.rotate(o.lean); c.translate(-a.x, -a.y); } // sit upright on a slope
  drawPerson(c, king, { x: a.x - a.dir * 10 * a.s, y: a.y + 235 * rs, s: rs, turn: o.turn ?? 0.85 * a.dir, head: o.head || { expr: 'stern' },
    armL: o.armL || { hand: [a.dir * 95, 205], grip: 'fist' }, armR: o.armR || { hand: [a.dir * 110, 195], grip: 'fist' } }, 281);
  c.restore();
};
// rider head centre in world coords (for framing): mirrors kingRider + the rig's saddle anchor (bob ignored)
const kingHeadOn = (hp, turn) => { const sx = hp.x + (hp.dir ?? 1) * hp.s * -36, sy = hp.y + hp.s * -470, rs = hp.s * 0.85;
  return headAt({ x: sx - (hp.dir ?? 1) * 10 * hp.s, y: sy + 235 * rs, s: rs, turn }, king); };
// gold tassels + studs on the saddle cloth (horse-local units → world), and the reins from the fists to the bit
function horseTrim(c, hp, res, seed) {
  const d = hp.dir ?? 1, s = hp.s, bob = hp.walk != null ? 5 * Math.cos(2 * Math.PI * 2 * hp.walk) : 0, Wp = (lx, ly) => [hp.x + d * s * lx, hp.y + s * (ly + bob)];
  for (let k = 0; k < 5; k++) { const [x, y] = Wp(-120 + k * 44, -326), sw = Math.sin(2 * Math.PI * ((hp.walk ?? 0) - 0.15) + k) * 4 * s * (hp.walk != null ? 1 : 0);
    line(c, [[x, y], [x + sw, y + 30 * s]], { w: 2, seed: hash(seed, 'ts', k), color: P.gold, taper: 0.2 });
    shape(c, ellipsePts(x + sw, y + 34 * s, 7 * s, 10 * s, 8), P.gold, { w: 1.6, seed: hash(seed, 'tb', k) }); }
  for (let k = 0; k < 4; k++) { const [x, y] = Wp(-100 + k * 48, -420); shape(c, ellipsePts(x, y, 8 * s, 8 * s, 8), P.mustard, { w: 1.4, seed: hash(seed, 'st', k) }); }
  void res;
}

// ---- the builder's head with a quoted-speech flap: the walrus moustache hides the mouth, so the JAW drops (lower face
// redrawn lower, dark mouth gap) and the moustache lifts a few units per open shape. Head-local units (drawHead space).
const OPEN = { talkA: 1, open: 1.3, talkO: 0.9, smallOpen: 0.55, closed: 0, shock: 1.4 };
function talkHead(c, spec, hp, seed, mouth = 'closed') {
  const sp = { ...spec, moustache: 'none' }, k = OPEN[mouth] ?? 0, jaw = 7 * k, lift = 4.5 * k;
  const g = drawHead(c, sp, { ...hp, mouth: 'closed' }, seed);
  const tr = hp.turn || 0, nx = g.fx + tr * 14, ny = g.ry * 0.3, nw = g.rx * 0.4, tilt = hp.tilt || 0;
  if (jaw > 0.5) {
    const y0 = g.mouthY - 4;
    c.save(); c.rotate(tilt); c.fillStyle = '#4a1822'; c.beginPath(); c.ellipse(nx, y0 + jaw * 0.5, g.rx * 0.46, jaw * 0.5 + 3, 0, 0, 6.28); c.fill(); c.restore();
    c.save(); c.rotate(tilt); c.beginPath(); c.rect(-300, y0 + jaw, 600, 400); c.rotate(-tilt); c.clip(); c.translate(-Math.sin(tilt) * jaw, Math.cos(tilt) * jaw);
    drawHead(c, sp, { ...hp, mouth: 'closed' }, seed); c.restore();
  }
  c.save(); c.rotate(tilt); drawMoustache(c, nx, ny + nw * 0.7 - lift, g.rx * (spec.moustacheScale || 1), 'walrus', spec.moustacheColor, hash(seed, 'mo')); c.restore();
  return g;
}
// a figure whose head is drawn by talkHead (body by drawPerson without its head). headDy lowers the head (head bowed).
function talkingFigure(c, spec, pose, seed, mouth = 'closed', headDy = 0) {
  const s = pose.s, HS = spec.headScale ?? 0.8, tr = pose.turn || 0, neckY = -470, nw = 20, sk = spec.skin[0];
  drawPerson(c, { ...spec, headScale: 0.001 }, { ...pose, head: {} }, seed);
  c.save(); c.translate(pose.x, pose.y); c.scale(s, s); c.rotate(pose.lean || 0);
  const nx0 = tr * 30 * 0.6;
  shape(c, [[nx0 - nw * 0.85, neckY - 62 * HS + headDy], [nx0 + nw * 0.85, neckY - 62 * HS + headDy], [nx0 + nw * 1.05, neckY - 14], [nx0 + nw * 1.4, neckY + 12], [nx0 - nw * 1.4, neckY + 12], [nx0 - nw * 1.05, neckY - 14]], sk, { w: 2, seed: hash(seed, 'nk'), gaps: 0.4 });
  c.save(); c.fillStyle = shade(sk, 0.82); c.fillRect(nx0 - nw * 0.85, neckY - 62 * HS + headDy, nw * 1.7, 26); c.restore();
  c.translate(nx0, neckY - 50 * HS - 14 + headDy); c.scale(HS, HS);
  talkHead(c, spec, { turn: tr, ...(pose.head || {}) }, hash(seed, 'head'), mouth);
  c.restore();
}
// mouth shape per frame for quoted speech (FLAP cycle on 2s via mouthAt)
const flap = (lt, sp, seed) => mouthAt(lt, sp, 'closed', seed);

// the builder seen from BEHIND (S29 foreground, blurred): bald crown, ash fringe round the back, ears, moustache tips
// poking out past the cheeks, ochre shoulders. (x, y) = crown-centre of the head; s = scale (head rx ≈ 52·s)
function builderBack(c, x, y, s, seed) {
  const rx = 52 * s, ry = 60 * s, sk = builder.skin[0], skD = builder.skin[1];
  shape(c, [[x - 320 * s, y + 900 * s], [x - 280 * s, y + 210 * s], [x - 150 * s, y + 120 * s], [x + 150 * s, y + 120 * s], [x + 280 * s, y + 210 * s], [x + 330 * s, y + 900 * s]], P.ochre, { w: 3, seed: hash(seed, 'sh') });
  for (let k = 0; k < 4; k++) line(c, [[x - 200 * s + k * 120 * s, y + 220 * s], [x - 230 * s + k * 135 * s, y + 600 * s]], { w: 2, seed: hash(seed, 'f', k), color: '#8a5a30', taper: 0.4 });
  shape(c, [[x - 60 * s, y + 150 * s], [x + 60 * s, y + 150 * s], [x + 44 * s, y + 40 * s], [x - 44 * s, y + 40 * s]], skD, { w: 2, seed: hash(seed, 'nk') }); // neck
  for (const sd of [-1, 1]) { // walrus tips past the cheeks
    shape(c, [[x + sd * 30 * s, y + 40 * s], [x + sd * 78 * s, y + 52 * s], [x + sd * 92 * s, y + 92 * s, 'c'], [x + sd * 50 * s, y + 70 * s]], builder.moustacheColor, { w: 1.6, seed: hash(seed, 'mt', sd) });
    shape(c, [[x + sd * rx * 0.92, y - 6 * s], [x + sd * rx * 1.3, y - 18 * s], [x + sd * rx * 1.35, y + 22 * s], [x + sd * rx * 0.95, y + 30 * s]], sk, { w: 2.2, seed: hash(seed, 'ear', sd) }); }
  const hp = shape(c, ellipsePts(x, y, rx, ry, 22), sk, { w: 2.6, seed: hash(seed, 'hd'), heavy: 1.1 });
  c.save(); c.clip(pathFrom(hp)); c.fillStyle = skD; c.beginPath(); c.ellipse(x + rx * 0.5, y + ry * 0.2, rx * 0.7, ry, 0, 0, 6.28); c.fill(); c.restore(); // shade side
  const fr = [[x - rx * 1.02, y - 4 * s], [x - rx * 0.6, y + ry * 0.5], [x, y + ry * 0.72], [x + rx * 0.6, y + ry * 0.5], [x + rx * 1.02, y - 4 * s], [x + rx * 0.9, y + ry * 0.75], [x, y + ry * 1.08], [x - rx * 0.9, y + ry * 0.75]];
  const fp = shape(c, fr, builder.hairColor, { w: 1.6, seed: hash(seed, 'fr') });
  hairStrokes(c, fp, [x - rx, y, rx * 2, ry * 1.1], { n: 60, len: 18 * s, dir: Math.PI / 2, seed: hash(seed, 'hs'), width: 1.2 });
  for (let k = 0; k < 4; k++) line(c, [[x - rx * 0.5, y - ry * 0.1 + k * 9 * s], [x, y - ry * 0.06 + k * 9 * s], [x + rx * 0.5, y - ry * 0.1 + k * 9 * s]], { w: 1.2, seed: hash(seed, 'nw', k), taper: 0.5, color: skD }); // neck folds
}

// the far bank seen across the river: city wall, houses, trees, a packed crowd on the embankment
function farBank(c, x, y, w, seed, { crowdRows = 4, crowdSize = 46 } = {}) {
  skyline(c, x, y - 150, w, 260, { seed: seed + 1, towers: 4, color: P.wallShade });
  houses(c, x, y + 30, w, { h: 80, seed: seed + 2 });
  for (let k = 0; k < Math.round(w / 300); k++) { const r = mulberry32(hash(seed + 3, k)); treeClump(c, x + r() * w, y + 60 + r() * 30, 30 + r() * 18, { seed: seed + 4 + k }); }
  shape(c, [[x, y + 110, 'c'], [x + w, y + 110, 'c'], [x + w, y + 300, 'c'], [x, y + 300, 'c']], '#d87e78', { w: 2.2, seed: seed + 5 });
  castShadow(c, [[x, y + 220], [x + w, y + 220], [x + w, y + 290], [x, y + 290]], { color: 'rgba(40,70,160,0.45)' });
  crowd(c, x, y + 230, w, { rows: crowdRows, size: crowdSize, seed: seed + 6, haze: '#7f9cd8' });
}
// reeds standing up from the bank / water (closed-form sway on 2s)
function reeds(c, x, y, h, seed, t2) {
  const r = mulberry32(hash('reed', seed));
  for (let k = 0; k < 7; k++) { const xx = x + (r() - 0.5) * 120, hh = h * (0.6 + r() * 0.5), sway = Math.sin(t2 * 2.1 + k + seed) * 10;
    line(c, [[xx, y], [xx + sway * 0.4 + (r() - 0.5) * 20, y - hh * 0.5], [xx + sway + (r() - 0.5) * 40, y - hh]], { w: 3.4, seed: hash(seed, 'r', k), color: k % 2 ? '#1d4a3a' : '#2a5a44', taper: 0.5 });
    if (k % 3 === 0) shape(c, ellipsePts(xx + sway + 4, y - hh - 30, 9, 34, 10), '#6f583d', { w: 1.8, seed: hash(seed, 'cat', k) }); }
}

// ---- S31: the three bridges of a working life, as one big opening framing the builder (OX, OY = opening centre-bottom)
const OX = 540, OY = 1640;
function eraBridge(c, era, lt) {
  const stone = P.coral, jc = shade(stone, 0.55), r = mulberry32(hash('era', era));
  if (era === 0) { // TIMBER TRESTLE: posts, caps, X braces, plank deck; the deep shade under the deck is the dark mass
    const wood = '#8a5a36', woodD = '#5a3a24';
    shape(c, [[-900, 520, 'c'], [2000, 520, 'c'], [2000, 700, 'c'], [-900, 700, 'c']], '#a8744a', { w: 3, seed: 3101 }); // deck stringer
    for (let k = 0; k < 30; k++) line(c, [[-900 + k * 100, 525], [-900 + k * 100 + 4, 695]], { w: 1.4, seed: hash(3102, k), color: woodD });
    shape(c, [[-900, 700, 'c'], [2000, 700, 'c'], [2000, 790, 'c'], [-900, 790, 'c']], '#0b1a33', { w: 2, seed: 3103 });  // shade under the deck
    for (let k = 0; k < 14; k++) line(c, [[-900, 730 + k * 4], [2000, 732 + k * 4]], { w: 1, seed: hash(3104, k), color: '#1a2c50', taper: 0.01 });
    for (const px of [-260, 120, 960, 1340]) { // bents: twin posts + cap + X brace
      shape(c, [[px - 36, 790, 'c'], [px + 36, 790, 'c'], [px + 40, OY + 120, 'c'], [px - 40, OY + 120, 'c']], wood, { w: 3, seed: hash(3105, px) });
      for (let q = 0; q < 8; q++) line(c, [[px - 20 + q * 5, 820], [px - 18 + q * 5, OY + 80]], { w: 1.1, seed: hash(3106, px, q), color: woodD, taper: 0.05 }); }
    for (const [a, b] of [[-260, 120], [960, 1340]]) { line(c, [[a, 860], [b, OY - 60]], { w: 16, seed: hash(3107, a), color: wood, taper: 0.02 }); line(c, [[b, 860], [a, OY - 60]], { w: 16, seed: hash(3108, a), color: woodD, taper: 0.02 }); }
    for (const [a, b] of [[120, 300], [960, 780]]) shape(c, [[a, 790], [b, 790], [a, 1010]], wood, { w: 2.6, seed: hash(3109, a) }); // knee braces into the opening
    for (let k = 0; k < 12; k++) { const px = -880 + k * 260; line(c, [[px, 515], [px, 300]], { w: 5, seed: hash(3110, k), color: wood }); } // railing posts
    line(c, [[-900, 330], [2000, 330]], { w: 7, seed: 3111, color: wood, taper: 0.01 }); line(c, [[-900, 420], [2000, 420]], { w: 5, seed: 3112, color: woodD, taper: 0.01 });
    for (let k = 0; k < 40; k++) { const px = -900 + r() * 2900; line(c, [[px, 300 + r() * 200], [px + 6, 300 + r() * 200]], { w: 1.2, seed: hash(3113, k), color: woodD }); }
    for (const [px, py] of [[-262, 1000], [1338, 1100], [118, 1300], [962, 1200]]) { for (let q = 0; q < 3; q++) line(c, [[px - 40, py + q * 8], [px + 40, py + 4 + q * 8]], { w: 2, seed: hash(3114, px, q), color: '#c9a46a' }); } // rope lashings
    return;
  }
  // STONE: one big opening — pointed (era 1) or round (era 2) — cut out of a coral block wall
  const R = 480, spring = 1060, rise = era === 1 ? 640 : 480;
  const arc = (rad, rr, n = 32) => Array.from({ length: n + 1 }, (_, k) => { const u = k / n;
    if (era === 2) { const a = Math.PI + u * Math.PI; return [OX + Math.cos(a) * rad, spring + Math.sin(a) * rr]; }
    const side = u < 0.5 ? -1 : 1, v = u < 0.5 ? u * 2 : (1 - u) * 2; // pointed: two circular arcs meeting at the apex
    const a = (Math.PI / 2) * v; return [OX + side * rad * (1 - Math.sin(a) * 0.98), spring - rr * Math.sin(a) * (0.6 + 0.4 * v)]; });
  const body = new Path2D(); body.rect(-1000, 0, 3100, 2400);
  c.save(); c.fillStyle = era === 1 ? '#e58a7a' : stone; c.fill(body); c.restore();
  for (let y = 40, k = 0; y < 2400; y += 70, k++) { line(c, [[-1000, y], [2100, y + (r() - 0.5) * 4]], { w: 1.6, color: jc, seed: hash(3120 + era, k), taper: 0.01 });
    for (let x = -1000 + (k % 2) * 80; x < 2100; x += 130 + r() * 50) line(c, [[x, y], [x + 2, y + 70]], { w: 1.4, color: jc, seed: hash(3121 + era, k, Math.round(x)), taper: 0.05 }); }
  c.save(); c.fillStyle = shade(stone, 0.5); for (let i = 0; i < 900; i++) { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-1000 + r() * 3100, r() * 2400, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 6.28); c.fill(); } c.restore();
  for (let i = 0; i < 8; i++) crack(c, -800 + r() * 2700, 100 + r() * 900, 60 + r() * 110, { seed: hash(3122 + era, i), width: 1.8, angle: 1.1 + r() * 0.8, color: shade(stone, 0.3) });
  const hole = [[OX - R, OY + 600], ...arc(R, rise), [OX + R, OY + 600]];
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(pathFrom(hole)); c.restore();
  const vIn = arc(R * 0.84, rise * 0.82).map(([x, y]) => [x, y + 30]);
  shape(c, [...arc(R, rise), ...vIn.slice().reverse()], P.coralLit, { w: 2.6, seed: 3130 + era, poly: true });          // vault underside
  for (let k = 1; k < 16; k++) line(c, [arc(R, rise)[k * 2], vIn[k * 2]], { w: 1.5, color: jc, seed: hash(3131 + era, k), taper: 0.1 });
  castShadow(c, [...vIn.slice(0, 14), ...arc(R, rise).slice(0, 14).reverse()], { color: 'rgba(40,70,160,0.42)' });
  const far = arc(R * 0.78, rise * 0.74).map(([x, y]) => [x, y + 46]);
  shape(c, [...vIn, ...far.slice().reverse()], '#0b1a33', { w: 2, seed: 3132 + era, poly: true });                       // far face: dark mass
  const ring = arc(R + 96, rise + 96);
  for (let k = 0; k <= 16; k++) line(c, [arc(R, rise, 16)[k], arc(R + 96, rise + 96, 16)[k]], { w: 2.2, seed: hash(3133 + era, k), taper: 0.1 });
  line(c, ring, { w: 2.8, seed: 3134 + era, taper: 0.03, poly: true }); line(c, arc(R, rise), { w: 3.4, seed: 3135 + era, taper: 0.03, poly: true });
  const top = arc(R + 96, rise + 96)[16]; shape(c, [[top[0] - 40, top[1] - 6], [top[0] + 40, top[1] - 6], [top[0] + 30, top[1] + 100], [top[0] - 30, top[1] + 100]], shade(stone, 1.08), { w: 2.4, seed: 3136 + era });
  castShadow(c, [[OX + R, spring - 20], [OX + R + 240, spring - 20], [OX + R + 240, 2400], [OX + R, 2400]], { color: 'rgba(40,70,160,0.4)' }); // pier face in shade
  for (let k = 0; k < 90; k++) { const x0 = -1000 + r() * 3100; if (Math.abs(x0 - OX) < R + 10) continue; line(c, [[x0, OY + 40], [x0 + 3, OY - 10 - r() * 40]], { w: 1.8, color: '#1d4a3a', seed: hash(3137 + era, k), taper: 0.6 }); } // moss at the foot
}

export function beat(words, { at, cut, q }) {
  const c28 = cut('The', 54.5), c29 = cut('Why'), c30 = cut('The', 58.5), c31 = cut('For', 63), c32 = cut('You', 66), cEnd = cut('The', 68.5);

  // ---------- S28 — TRACK_WALK: the king rides down the bank toward the water; the camera tracks; push lands on "water" ----------
  const SL = 0.12, V28 = 200, HS28 = 0.95, X28 = 250, Y28 = 1470, stride28 = strideOf('horse') * HS28;
  const gy28 = (x) => Y28 + (x - X28) * Math.tan(SL);
  const pose28 = (lt) => { const d = V28 * on2(lt); return { x: X28 + d * Math.cos(SL), y: Y28 + d * Math.sin(SL), s: HS28, dir: 1, walk: d / stride28 }; };
  const tWat = at('water') - c28;
  const s28 = multiKey(c28, c29, [
    { depth: 4, fn: (c) => { sky(c, { rect: [-5000, -5000, 11000, 9000], color: DAY }); moon(c, 820, 330, 60, { seed: 28 }); } },
    { depth: 2.6, fn: (c, lt) => { // across the river: the far bank, the old bridge spanning the water, its arches dark
        farBank(c, -1500, 690, 4400, 2800, { crowdRows: 3, crowdSize: 40 });
        water(c, [-2500, 990, 6500, 700], { t: lt, seed: 2801, color: RIVER, rows: 18, lines: 1.4, light: { x: 900, w: 120 } });
        const b = bridge(c, { x: -1300, y: 760, w: 3900, h: 270, arches: 7, seed: 2802, t: lt, detail: 0.8 });
        crowd(c, -1260, 726, 3820, { rows: 2, size: 30, seed: 2803, haze: '#c8606e' });
        c.save(); c.globalAlpha = 0.45; c.fillStyle = '#061a40'; for (const hh of b.holes) for (let k = 0; k < 5; k++) c.fillRect(hh.cx - hh.R * (0.8 - k * 0.09), 1040 + k * 22, hh.R * 2 * (0.8 - k * 0.09), 8); c.restore(); } },
    { depth: 1.5, fn: (c) => { // our bank's upper terrace: townsfolk and two guards watching the king ride down
        shape(c, [[-2400, 1120], [-400, 1100], [600, 1150], [2600, 1200], [2600, 1500], [-2400, 1500]], '#c76a64', { w: 2.4, seed: 2804 });
        crowd(c, -2300, 1190, 4600, { rows: 4, size: 58, seed: 2805, density: 0.9 });
        castShadow(c, [[-2400, 1250], [2600, 1300], [2600, 1340], [-2400, 1290]], { color: 'rgba(40,70,160,0.35)' }); } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const hp = pose28(lt), t2 = on2(lt);
        bank(c, [[-2000, gy28(-2000)], [3200, gy28(3200)], [3200, 3400], [-2000, 3400]], { color: '#b8625e', seed: 2806, tufts: 260 });
        const r = mulberry32(2807); for (let k = 0; k < 70; k++) { const x = -1500 + r() * 4200, y = gy28(x) + 30 + r() * 900; shape(c, ellipsePts(x, y, 8 + r() * 16, 5 + r() * 8, 8), r() < 0.5 ? '#d88a80' : '#9a4e50', { w: 1.4, seed: hash(2808, k) }); }
        // long flat blue shadow of horse + rider thrown down the slope (morning sun low on the left)
        castShadow(c, [[hp.x - 280, hp.y + 4], [hp.x + 300, hp.y + 40], [hp.x + 980, hp.y + 200], [hp.x + 1100, hp.y + 150], [hp.x + 420, hp.y - 6]], { color: 'rgba(40,70,160,0.55)' });
        c.save(); c.translate(hp.x, hp.y); c.rotate(SL); c.translate(-hp.x, -hp.y);
        const look = t2 >= tWat - 0.3 ? [0.9, 0.45] : [0.85, 0.1];  // eyes go down to the water as the push lands
        const res = drawHorse(c, { ...HORSE, rider: kingRider({ lean: -SL * 0.8, head: { expr: 'stern', look, lid: blinkLid(t2, [0.5]) ?? 0.42 } }) }, hp, 2809);
        horseTrim(c, hp, res, 2810);
        c.restore();
      } },
    { depth: 0.62, fn: (c, lt) => { const t2 = on2(lt); // fg reeds and a mooring post slide past faster (parallax), soft
        for (const [x, h, sd] of [[-560, 520, 1], [140, 380, 2], [980, 600, 3], [1500, 460, 4], [2200, 560, 5]]) reeds(c, x, 2240, h, 2820 + sd, t2);
        shape(c, [[1230, 2400, 'c'], [1330, 2400, 'c'], [1320, 1520, 'c'], [1240, 1520, 'c']], '#5a3a24', { w: 3, seed: 2830 });
        for (let k = 0; k < 3; k++) line(c, [[1226, 1640 + k * 16], [1334, 1650 + k * 16]], { w: 3, seed: hash(2831, k), color: '#c9a46a' }); } },
  ], [{ t: 0, f: frame(X28 + 90, 1160, 1.02), drift: DRIFT.slow },
      { t: tWat, f: frame(X28 + 70, 1010, 1.42), e: 'land', frames: 14, drift: DRIFT.med }], { bg: DAY, out: { type: 'orbit', dir: 1 } });
  { const cam = s28.camera; s28.camera = (lt, dur) => { const k = cam(lt, dur), d = V28 * lt; // track the rider on 1s (linear), DOF keeps the crowd soft
      return { ...k, x: k.x + d * Math.cos(SL), y: k.y + d * Math.sin(SL), aperture: 9, focus: 1 }; }; }

  // ---------- S29 — OTS: over the builder's blurred bald head (in the river) up to the king on horseback at the water's edge ----------
  const GY29 = 1560, H29 = { x: 760, y: GY29, s: 1.25, dir: -1 }, T29 = -0.5;
  const KH29 = kingHeadOn(H29, T29), tLife = at('life', 57) - c29, sp29 = spans(words, at('Why'), at('The', 58.5), c29);
  const s29 = multiKey(c29, c30, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-5000, -5000, 11000, 9000], color: DAY }); moon(c, 260, 300, 56, { seed: 29 });
        skyline(c, -1600, 760, 4200, 240, { seed: 2901, towers: 4, color: P.wallShade }); houses(c, -1600, 900, 4200, { h: 80, seed: 2902 }); } },
    { depth: 2, fn: (c, lt) => { // the old bridge behind the king, arches dark
        const b = bridge(c, { x: -1800, y: 820, w: 4200, h: 380, arches: 6, seed: 2903, t: lt, detail: 1 });
        crowd(c, -1760, 786, 4120, { rows: 2, size: 36, seed: 2904, haze: '#c8606e' });
        water(c, [-3000, 1200, 7000, 900], { t: lt, seed: 2905, color: RIVER, rows: 14, lines: 1.3 }); void b; } },
    { depth: 1.35, fn: (c) => { // the bank rising behind the horse, packed with watchers
        shape(c, [[-2200, 1210], [600, 1180], [2600, 1230], [2600, 2400], [-2200, 2400]], '#c76a64', { w: 2.4, seed: 2906 });
        crowd(c, -2100, 1290, 4600, { rows: 5, size: 66, seed: 2907, density: 0.95 }); } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), lid = blinkLid(t2, [0.15]) ?? 0.5;
        bank(c, [[-2000, GY29 - 40], [400, GY29 - 60], [2600, GY29 - 30], [2600, GY29 + 300], [-2000, GY29 + 300]], { color: '#b8625e', seed: 2908, tufts: 120 });
        castShadow(c, [[H29.x - 400, GY29 - 4], [H29.x + 320, GY29 - 4], [H29.x + 900, GY29 + 120], [H29.x - 100, GY29 + 140]], { color: 'rgba(40,70,160,0.55)' });
        // the gesture: on "risk" the free hand opens toward the man in the water (rises on an arc, ease-out on 2s)
        const g = ease.lift(clamp01((t2 - (sp29[3]?.[0] ?? 0.6) + 6 / FPS) / (6 / FPS)));
        const armR = { hand: [lerp(-110, -190, g), lerp(195, 90, g)], grip: g > 0.4 ? 'open' : 'fist', bend: -1 };
        const res = drawHorse(c, { ...HORSE, rider: kingRider({ turn: T29, head: { expr: 'sceptic', look: [-0.55, 0.55], lid, mouth: flap(lt, sp29, 291) }, armR }) },
          { ...H29, head: { pitch: 0.05 * Math.sin(t2 * 2.4) } }, 2909);
        horseTrim(c, H29, res, 2910);
      } },
    { depth: 1, fn: (c, lt) => { // the river at the horse's hooves
        water(c, [-2000, GY29 + 60, 5000, 1400], { t: lt, seed: 2911, color: RIVER_N, rows: 16, lines: 1.5 });
        line(c, [[-2000, GY29 + 60], [3000, GY29 + 60]], { w: 2.2, seed: 2912, color: '#06265e', taper: 0.01 }); } },
    { depth: 0.7, fn: (c, lt) => { // the builder from behind, huge and soft, the water at his shoulders
        builderBack(c, 250, 1620, 2.1, 2913);
        water(c, [-1200, 2050, 3600, 1200], { t: lt, seed: 2914, color: RIVER_N, rows: 10, lines: 1.4 });
        c.save(); c.beginPath(); c.rect(-2000, 2050, 5000, 2000); c.clip(); ripples(c, 250, 2050, 360, { t: lt, n: 3, seed: 2915, squash: 0.2 }); c.restore(); } },
  ], [{ t: 0, f: putD(KH29.x + 60, KH29.y + 200, 1, 1.18, 560, 0.33 * H + 200 * 1.18), drift: DRIFT.med },
      { t: tLife, f: putD(KH29.x + 30, KH29.y + 150, 1, 1.42, 540, 0.33 * H + 150 * 1.42), e: 'land', frames: 10, drift: DRIFT.med }], { bg: DAY, out: { type: 'hard' } });
  { const cam = s29.camera; s29.camera = (lt, d) => ({ ...cam(lt, d), aperture: 15, focus: 1 }); }

  // ---------- S30 — the builder chest-deep under the arch: head lifts on "looks up" (land push ×2.5), then he talks ----------
  const B30 = { x: 540, y: 1900, s: 1.3, turn: 0 }, WL30 = B30.y - 300 * B30.s, HD30 = headAt(B30, builder);
  const tUp = at('up', 59) - c30, tLooks = at('looks', 59) - c30, tEvery = at('every', 61) - c30;
  const sp30 = spans(words, at("I've"), at('For', 63), c30);
  const BR30 = (() => { const w = 3000, arches = 3, pierW = w / arches * 0.2, span = (w - pierW * (arches + 1)) / arches; return { x: 540 - (2 * pierW + 1.5 * span), y: 0, w, h: WL30, arches }; })();
  const lift30 = (t2) => sm((t2 - (tUp - 10 / FPS)) / (10 / FPS));
  const s30 = multiKey(c30, c31, [
    { depth: 1.6, fn: (c, lt) => { sky(c, { rect: [-5000, -5000, 11000, 9000], color: DAY }); // seen through the arch: the far side
        farBank(c, -1400, 1080, 3800, 3000, { crowdRows: 3, crowdSize: 44 });
        water(c, [-3000, 1380, 7000, 1400], { t: lt, seed: 3001, color: RIVER, rows: 18, lines: 1.4, light: { x: 540, w: 160 } }); } },
    { depth: 1.15, fn: (c, lt) => { // the old bridge, huge: the central arch frames him; the vault is a dark mass
        const b = bridge(c, { ...BR30, seed: 3002, t: lt, detail: 1.6 });
        const h = b.holes[1], far = (k) => Array.from({ length: 25 }, (_, i) => { const a = Math.PI + (i / 24) * Math.PI; return [h.cx + Math.cos(a) * h.R * k, b.springY + 60 + Math.sin(a) * b.rise * k]; });
        // looking through the barrel vault: a lit far opening inside the dark
        c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(pathFrom([[h.cx - h.R * 0.62, WL30 + 40], ...far(0.62), [h.cx + h.R * 0.62, WL30 + 40]])); c.restore();
        line(c, far(0.62), { w: 2.4, seed: 3003, taper: 0.03, poly: true });
        for (let k = 0; k < 120; k++) { const r = mulberry32(hash(3004, k)), x0 = BR30.x + r() * BR30.w; if (b.holes.some((hh) => Math.abs(x0 - hh.cx) < hh.R)) continue; line(c, [[x0, WL30], [x0 + 3, WL30 - 30 - r() * 50]], { w: 1.8, color: '#1d4a3a', seed: hash(3005, k), taper: 0.6 }); }
        water(c, [-3000, WL30, 7000, 300], { t: lt, seed: 3006, color: RIVER, rows: 6, lines: 1.5 }); } },
    { depth: 1, fn: (c, lt) => { c.save(); c.beginPath(); c.rect(-2000, 0, 5000, WL30); c.clip(); ripples(c, B30.x, WL30, 150, { t: lt, n: 3, seed: 3007, squash: 0.2 }); c.restore(); } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), u = lift30(t2), talking = t2 >= sp30[0][0] - 0.1;
        const hp = { expr: u < 0.5 ? 'weary' : 'neutral', look: [0.05, lerp(0.85, -0.55, u)], lid: blinkLid(t2, [2.35]) ?? lerp(0.72, 0.3, u), tilt: lerp(0.07, -0.03, u), browY: lerp(4, -6, u) };
        if (talking) Object.assign(hp, { expr: 'stern', look: [0.25, -0.5], lid: blinkLid(t2, [3.1]) ?? 0.38, brow: 0.2, browY: 0, tilt: -0.03 });
        talkingFigure(c, builder, { ...B30, head: hp, armL: { hand: [70, 215], grip: 'relaxed' }, armR: { hand: [-70, 215], grip: 'relaxed' } }, 3010, flap(lt, sp30, 301), lerp(16, 0, u));
      } },
    { depth: 1, fn: (c, lt) => { // water in front of his chest + reflections + front halves of the rings
        water(c, [-2000, WL30, 5000, 1400], { t: lt, seed: 3011, color: RIVER_N, rows: 18, lines: 1.6 });
        line(c, [[-2000, WL30], [3000, WL30]], { w: 2.4, seed: 3012, color: '#06265e', taper: 0.01 });
        c.save(); c.globalAlpha = 0.4; for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#8a5a30' : P.ochre; const ww = 300 - k * 34; c.beginPath(); c.ellipse(B30.x + Math.sin(on2(lt) * 3 + k) * 14, WL30 + 30 + k * 40, ww / 2, 8, 0, 0, 6.28); c.fill(); } c.restore();
        c.save(); c.beginPath(); c.rect(-2000, WL30, 5000, 3000); c.clip(); ripples(c, B30.x, WL30, 150, { t: lt, n: 3, seed: 3007, squash: 0.2 }); c.restore(); } },
    { depth: 0.6, fn: (c) => { // a pier's cutwater in the near foreground (left), soft: frames the shot, a dark mass
        shape(c, [[-900, -400], [-140, -400], [-60, 900], [-160, 2600], [-900, 2600]], '#c8606e', { w: 3, seed: 3013 });
        castShadow(c, [[-900, -400], [-300, -400], [-260, 2600], [-900, 2600]], { color: 'rgba(13,38,62,0.85)' });
        for (let k = 0; k < 14; k++) line(c, [[-900, -300 + k * 200], [-100, -280 + k * 200]], { w: 2, seed: hash(3014, k), color: '#8a3a4e', taper: 0.02 }); } },
  ], [{ t: 0, f: putD(HD30.x, HD30.y + 150, 1, 1.1, 540, 0.36 * H + 150 * 1.1), drift: DRIFT.slow },
      { t: tUp, f: putD(HD30.x, HD30.y + 20, 1, 2.75, 540, 0.38 * H + 20 * 2.75), e: 'land', frames: 12, drift: DRIFT.slow },
      { t: tEvery, f: putD(HD30.x - 20, HD30.y - 60, 1, 1.9, 540, 0.45 * H - 60 * 1.9), e: 'move', frames: 20, drift: DRIFT.slow }],
  { bg: DAY, out: { type: 'whip_h', dir: 1 } });
  { const cam = s30.camera; s30.camera = (lt, d) => ({ ...cam(lt, d), aperture: 10, focus: 1 }); }
  void tLooks;

  // ---------- S31 — LIGHT_CYCLE (WIT 7): one framing; at the darkest moment of each night the bridge and the man change ----------
  const CYC = 1.5, B31 = { x: OX, y: OY + 10, s: 1.0 }, HD31 = headAt(B31, builder), tLife31 = at('life', 65) - c31;
  const builderMid = { ...builder, hairColor: '#6c6e82', moustacheColor: '#7b8194', browColor: '#3a3a4c', age: 0.6 };
  const eraAt = (lt) => (lt < 0.5 * CYC ? 0 : lt < 1.5 * CYC ? 1 : 2);
  const s31 = multiKey(c31, c32, [
    { depth: 2.2, fn: (c, lt) => { sky(c, { rect: [-5000, -5000, 11000, 9000], color: DAY }); moon(c, 700, 640, 54, { seed: 31 });
        farBank(c, -1400, 1220, 3800, 3100, { crowdRows: 2, crowdSize: 40 });
        water(c, [-3000, 1500, 7000, 1400], { t: lt, seed: 3102, color: RIVER, rows: 16, lines: 1.4 }); } },
    { depth: 1.3, fn: (c, lt) => eraBridge(c, eraAt(lt), lt) },
    { depth: 1, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), era = eraAt(t2);
        // the footing he stands on: big squared stones, pebbles, a flat blue shadow thrown back into the arch
        shape(c, [[-1200, OY - 20, 'c'], [2300, OY - 20, 'c'], [2300, 2600, 'c'], [-1200, 2600, 'c']], '#b8625e', { w: 2.6, seed: 3110 });
        for (let k = 0; k < 7; k++) { c.save(); c.translate(-300 + k * 260, OY + 160 + (k % 2) * 60); stoneBlock(c, 220, 70, { seed: 3111 + k, color: k % 2 ? '#d88a80' : '#c87266', cut: 0.4 }); c.restore(); }
        const r = mulberry32(3120); for (let k = 0; k < 60; k++) shape(c, ellipsePts(-400 + r() * 1900, OY + 20 + r() * 500, 6 + r() * 12, 4 + r() * 7, 8), r() < 0.5 ? '#d88a80' : '#9a4e50', { w: 1.3, seed: hash(3121, k) });
        castShadow(c, [[B31.x - 110, B31.y - 4], [B31.x + 110, B31.y - 4], [B31.x + 520, B31.y - 160], [B31.x + 300, B31.y - 180]], { color: 'rgba(40,70,160,0.55)' });
        const spec = [builderYoung, builderMid, builder][era], blink = blinkLid(t2, [0.35, 1.0, 2.5]);
        if (era === 0) { // young: mallet over the shoulder, chin up, proud
          drawPerson(c, spec, { ...B31, turn: 0.15, head: { expr: 'stern', look: [0.2, -0.3], lid: blink ?? 0.4 }, armR: { hand: [40, -10], grip: 'fist', bend: -1 }, armL: { hand: [80, 215], grip: 'relaxed' } }, 3130);
          const hx = B31.x + B31.s * (-104 + 0.15 * 30 + 40), hy = B31.y + B31.s * (-379 - 10);
          c.save(); c.translate(hx, hy); c.rotate(-2.5); mallet(c, 190, 3131); c.restore();
        } else if (era === 1) { // middle years: fists on hips, sizing up the vault
          drawPerson(c, spec, { ...B31, turn: -0.2, head: { expr: 'sceptic', look: [-0.3, -0.6], lid: blink ?? 0.45 }, armR: { hand: [-150, 150], grip: 'fist', bend: 1 }, armL: { hand: [150, 150], grip: 'fist', bend: -1 } }, 3132);
        } else { // now: hands at rest, looking up at the vault he trusts
          drawPerson(c, spec, { ...B31, turn: 0, head: { expr: 'content', look: [0, -0.7], lid: blink ?? 0.4 }, armR: { hand: [-70, 215], grip: 'relaxed' }, armL: { hand: [70, 215], grip: 'relaxed' } }, 3133);
        }
      } },
    { depth: 0.7, fn: (c) => { // soft foreground rubble + a coil of rope at the bottom corners
        for (const [x, y, w, h, sd] of [[-120, 2350, 380, 200, 1], [1180, 2380, 420, 230, 2]]) { c.save(); c.translate(x, y); stoneBlock(c, w, h, { seed: 3140 + sd, color: '#c87266', cut: 0.6 }); c.restore(); }
        for (let k = 0; k < 4; k++) shape(c, ellipsePts(1000, 2250 - k * 18, 150 - k * 10, 40, 18), '#c9a46a', { w: 2.2, seed: hash(3145, k) }); } },
  ], [{ t: 0, f: putD(B31.x, HD31.y + 330, 1, 1.05, 540, 0.42 * H + 330 * 1.05), drift: DRIFT.med },
      { t: tLife31, f: putD(B31.x, HD31.y + 120, 1, 1.45, 540, 0.36 * H + 120 * 1.45), e: 'land', frames: 12, drift: DRIFT.med }],
  { bg: DAY, overlay: (ctx, lt) => applyMultiply(ctx, softMul(dayLight(lt / CYC).mul, 0.25)), out: { type: 'whip_h', dir: -1 } });

  // ---------- S32 — WIT 3: the builder's ECU talking → one continuous pull-and-push ending on the king's face on "yours" ----------
  const D_B = 0.85, D_K = 1.15;                                       // builder nearer the lens than the king (parallax in the move)
  const B32 = { x: 360, y: 2760, s: 1.7, turn: 0.35 }, HB32 = headAt(B32, builder);
  const GY32 = 1240, H32 = { x: 980, y: GY32, s: 0.9, dir: -1 }, T32 = -0.55, KH32 = kingHeadOn(H32, T32);
  const tYours = at('yours') - c32, tFor = at('for', 67.7) - c32, sp32 = spans(words, at('You', 66), at('The', 68.5), c32), MOVE = 20 / FPS;
  const fB = putD(HB32.x + 30, HB32.y + 20, D_B, 3.0, 540, 0.37 * H + 20 * 3.0), fK = putD(KH32.x - 10, KH32.y + 15, D_K, 4.6, 540, 0.36 * H + 15 * 4.6);
  const s32 = multiKey(c32, cEnd, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 11000], color: DAY }); moon(c, 300, 380, 60, { seed: 32 });
        skyline(c, -2000, 520, 5000, 260, { seed: 3201, towers: 5, color: P.wallShade }); houses(c, -2000, 700, 5000, { h: 90, seed: 3202 }); } },
    { depth: 1.8, fn: (c, lt) => { bridge(c, { x: -2400, y: 760, w: 5200, h: 380, arches: 7, seed: 3203, t: lt, detail: 1 });
        crowd(c, -2360, 726, 5120, { rows: 2, size: 34, seed: 3204, haze: '#c8606e' });
        water(c, [-4000, 1140, 9000, 900], { t: lt, seed: 3205, color: RIVER, rows: 16, lines: 1.3 }); } },
    { depth: 1.35, fn: (c) => { shape(c, [[-2400, 980], [800, 960], [3000, 1000], [3000, 1400], [-2400, 1400]], '#c76a64', { w: 2.4, seed: 3206 });
        crowd(c, -2300, 1060, 5200, { rows: 4, size: 60, seed: 3207, density: 0.95 }); } },
    { depth: D_K, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), fall = t2 >= tYours + 2 / FPS;              // the face falls a beat after the camera lands
        const lidU = sm((t2 - tFor) / (12 / FPS));
        const head = fall ? { expr: 'ashamed', eyes: 'almond', look: [-0.35, lerp(0.35, 0.75, lidU)], lid: blinkLid(t2, [tYours + 2 / FPS], 0.55) ?? lerp(0.6, 0.86, lidU), brow: -0.3, browY: 4 }
                          : { expr: 'sceptic', look: [-0.6, 0.5], lid: 0.5 };
        bank(c, [[-2400, GY32 - 30], [600, GY32 - 50], [3000, GY32 - 20], [3000, GY32 + 260], [-2400, GY32 + 260]], { color: '#b8625e', seed: 3208, tufts: 140 });
        castShadow(c, [[H32.x - 320, GY32 - 4], [H32.x + 260, GY32 - 4], [H32.x + 760, GY32 + 100], [H32.x - 80, GY32 + 120]], { color: 'rgba(40,70,160,0.55)' });
        const res = drawHorse(c, { ...HORSE, rider: kingRider({ turn: T32, head }) }, { ...H32, head: { pitch: 0.05 * Math.sin(t2 * 2.4 + 1) } }, 3209);
        horseTrim(c, H32, res, 3210);
        water(c, [-2400, GY32 + 50, 5400, 900], { t: lt, seed: 3211, color: RIVER_N, rows: 12, lines: 1.5 });
        line(c, [[-2400, GY32 + 50], [3000, GY32 + 50]], { w: 2.2, seed: 3212, color: '#06265e', taper: 0.01 }); } },
    { depth: D_B, rim: true, fn: (c, lt) => {
        const t2 = on2(lt), WL = B32.y - 300 * B32.s;
        water(c, [-1600, WL - 400, 4000, 420], { t: lt, seed: 3213, color: RIVER_N, rows: 6, lines: 1.5 });
        c.save(); c.beginPath(); c.rect(-2000, 0, 5000, WL); c.clip(); ripples(c, B32.x, WL, 200, { t: lt, n: 3, seed: 3214, squash: 0.2 }); c.restore();
        talkingFigure(c, builder, { ...B32, head: { expr: 'stern', look: [0.55, -0.45], lid: blinkLid(t2, [0.45]) ?? 0.4, brow: 0.3, tilt: -0.04 },
          armL: { hand: [70, 215], grip: 'relaxed' }, armR: { hand: [-70, 215], grip: 'relaxed' } }, 3215, flap(lt, sp32, 321));
        water(c, [-1600, WL, 4000, 1600], { t: lt, seed: 3216, color: RIVER_N, rows: 16, lines: 1.6 });
        line(c, [[-1600, WL], [2400, WL]], { w: 2.4, seed: 3217, color: '#06265e', taper: 0.01 });
        c.save(); c.beginPath(); c.rect(-2000, WL, 5000, 3000); c.clip(); ripples(c, B32.x, WL, 200, { t: lt, n: 3, seed: 3214, squash: 0.2 }); c.restore(); } },
  ], [{ t: 0, f: fB, drift: DRIFT.fast }], { bg: DAY, out: { type: 'hard' } });
  { const cam = s32.camera, m0 = tYours - MOVE;
    s32.camera = (lt, d) => { // one ease-in-out move with a pull in the middle (log zoom dips), peak speed mid-move
      const k = cam(lt, d); if (lt < m0) return { ...k, aperture: 10, focus: D_B };
      const a = cam(m0, d), u = ease.move(clamp01((lt - m0) / MOVE)), after = Math.max(0, lt - tYours);
      const lz = lerp(Math.log(a.zoom), Math.log(fK.zoom), u) - 1.1 * Math.sin(Math.PI * u), lens = lerp(a.lens || 1, 1, u) * Math.exp(DRIFT.med * after * 0.5);
      return { ...k, x: lerp(a.x, fK.x, u), y: lerp(a.y, fK.y, u), zoom: Math.exp(lz) * Math.exp(DRIFT.med * after * 0.5), lens, aperture: 10, focus: lerp(D_B, D_K, u) }; }; }

  return [s28, s29, s30, s31, s32];
}
