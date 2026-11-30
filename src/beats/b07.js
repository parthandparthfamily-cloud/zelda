// b07 — ENDING (68.68–81.04): S33 the king's ECU, lids lower, the bow carries an action_whip · S34 the king drags the
// two liars toward the lens · S35 gallery truck across the kneeling rivals' drooping faces → the builder standing calm ·
// S36 the builder points at the bridge (smear) → whip_h · S37 ENDING_WALK on the bridge deck, low angle, the light
// cycles day → dusk → night on "Every day", moon + halo, ends mid-step (no end card, no fade).
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, clamp01, P, drawPerson, drawHead, drawHat, drawHand, headAt, blinkLid, mouthAt,
  sky, moon, flame, castShadow, skyline, crowd, water, treeClump, houses, line, shape, ellipsePts, pathFrom, shade, mixHex,
  dayLight, applyMultiply, mulberry32, hash, dashed, crack, hairStrokes, W, H } from '../kit.js';
import { builder, king, rivalA, rivalB, rivalC } from '../cast.js';
import { bridge, bank } from '../props.js';

// ---------------- shared helpers ----------------
const DAY = '#3b6fc2';
// multiply colour blended toward white by k (k = 1: no change) — light cycles stay saturated, lines keep contrast
const softMul = (rgb, k) => 'rgb(' + rgb.slice(4, -1).split(',').map((v) => Math.round(+v + (255 - v) * k)).join(',') + ')';
const lateDay = (p, k = 0.55) => (ctx) => applyMultiply(ctx, softMul(dayLight(p).mul, k)); // afternoon warming toward dusk
const sm = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
// a hat knocked askew (rotated about the crown of the head) — the dragged rivals keep it for the rest of the beat
const askew = (spec, ang, dx = 0) => ({ ...spec, hat: { draw: (ctx, rx, ry, fx, seed) => { ctx.save(); ctx.translate(dx * rx, -ry * 0.6); ctx.rotate(ang); ctx.translate(0, ry * 0.6); drawHat(ctx, spec.hat, rx, ry, fx, seed); ctx.restore(); } } });
const rA = askew(rivalA, -0.24, -0.12), rB = askew(rivalB, 0.3, 0.18), rC = askew(rivalC, 0.16, 0.08);
// world point on a drawPerson figure (local units, lean applied) — for hands that grab collars
const ptOn = (pose, lx, ly) => { const s = pose.s ?? 1, a = pose.lean || 0; return [pose.x + s * (lx * Math.cos(a) - ly * Math.sin(a)), pose.y + s * (lx * Math.sin(a) + ly * Math.cos(a))]; };
const BUILD_SH = { lean: 170, stout: 200, broad: 240 };
const shoulderW = (spec, pose, side) => ptOn(pose, side * (BUILD_SH[spec.body.build] / 2 - 16) + (pose.turn || 0) * 30, -379);

// kneeling figure: the body is lowered by `drop` and clipped at the thigh; a robe mound folds over the knees on the
// ground line pose.y (drawPerson has no kneel). Used where legs would show; tight CUs never see the mound.
function kneel(c, spec, pose, seed, drop = 150) {
  const s = pose.s, y2 = pose.y + drop * s, cut = pose.y - 40 * s, [robe, robeD] = spec.body.robe;
  c.save(); c.beginPath(); c.rect(pose.x - 900 * s, pose.y - 1400 * s, 1800 * s, 1360 * s); c.clip();
  drawPerson(c, spec, { ...pose, y: y2 }, seed); c.restore();
  const hw = (BUILD_SH[spec.body.build] / 2 + 40) * s;
  const m = shape(c, [[pose.x - hw * 0.95, cut - 6 * s], [pose.x + hw * 0.95, cut - 6 * s], [pose.x + hw * 1.3, pose.y - 10 * s], [pose.x + hw * 1.1, pose.y + 18 * s, 'c'], [pose.x - hw * 1.1, pose.y + 18 * s, 'c'], [pose.x - hw * 1.3, pose.y - 10 * s]], robe, { w: 2.8, seed: hash(seed, 'kn') });
  c.save(); c.clip(pathFrom(m)); c.fillStyle = robeD; c.beginPath(); c.ellipse(pose.x + hw * 0.7, pose.y + 10 * s, hw * 0.7, 40 * s, 0, 0, 6.28); c.fill(); c.restore();
  for (let k = 0; k < 4; k++) line(c, [[pose.x - hw * 0.6 + k * hw * 0.4, cut], [pose.x - hw * 0.7 + k * hw * 0.46, pose.y + 6 * s]], { w: 1.6, seed: hash(seed, 'knf', k), taper: 0.4, color: shade(robe, 0.65) });
  for (const sd of [-1, 1]) dashed(c, [[pose.x + sd * hw * 0.2, cut + 8 * s], [pose.x + sd * hw * 0.55, cut + 22 * s], [pose.x + sd * hw * 0.85, cut + 12 * s]], { seed: hash(seed, 'knee', sd), w: 1.4 });
}

// ---- the riverbank by the old bridge in afternoon light (S33–S36): far town, the bridge over the river, the packed bank
function bankLayers({ seed = 700, bx = -700, by = 700, bw = 3000, bh = 430, crowdY = 1330, crowdRows = 7, crowdSize = 70, far = 2.6, mid = 1.8, near = 1.35 } = {}) {
  return [
    { depth: 5, fn: (c) => { sky(c, { rect: [-6000, -6000, 13000, 9000], color: DAY }); } },
    { depth: far, fn: (c) => {
        skyline(c, bx - 600, by - 40, bw + 1200, 170, { seed: seed + 1, towers: 4, color: P.wallShade });
        houses(c, bx - 600, by + 60, bw + 1200, { h: 74, seed: seed + 2 });
        for (let k = 0; k < 26; k++) { const r = mulberry32(hash(seed + 3, k)); treeClump(c, bx - 600 + r() * (bw + 1200), by + 70 + r() * 30, 24 + r() * 16, { seed: seed + 4 + k }); } } },
    { depth: mid, fn: (c, lt) => {
        water(c, [bx - 1200, by + bh - 20, bw + 2400, 900], { t: lt, seed: seed + 5, color: '#0a4596', rows: 24, lines: 1.4 });
        const b = bridge(c, { x: bx, y: by, w: bw, h: bh, arches: 5, seed: seed + 6, torches: 0, t: lt, detail: 1.2 });
        c.save(); c.globalAlpha = 0.45; c.fillStyle = '#061a40'; for (const hh of b.holes) for (let k = 0; k < 6; k++) c.fillRect(hh.cx - hh.R * (0.8 - k * 0.08), by + bh + 20 + k * 26, hh.R * 2 * (0.8 - k * 0.08), 9); c.restore();
        // townsfolk lining the parapet: a row of tiny heads above the deck
        crowd(c, bx + 40, by - 34, bw - 80, { rows: 2, size: 34, seed: seed + 7, haze: '#c8606e' }); } },
    { depth: near, fn: (c) => {
        bank(c, [[-2400, crowdY - 120], [-600, crowdY - 150], [700, crowdY - 130], [2600, crowdY - 160], [3400, crowdY - 140], [3400, 4200], [-2400, 4200]], { color: '#b8625e', seed: seed + 8, tufts: 220 });
        crowd(c, -2200, crowdY, 5400, { rows: crowdRows, size: crowdSize, seed: seed + 9, density: 0.95 }); } },
  ];
}

export function beat(words, { at, cut, q }) {
  const t33 = cut('The', 68.5), t34 = cut('He', 70), t35 = q(at('and', 72) - 2 / FPS), t36 = cut('The', 74.5), t37 = cut('Let', 76.9);

  // ---------- S33 — the king's ECU: lids lower on "ashamed", then the head bows and the bow carries the cut ----------
  const KP = { x: 540, y: 2961, s: 4.2 }, KH = headAt(KP, king); // head centre ≈ (540, 760)
  const dur33 = t34 - t33, tAsh = at('ashamed') - t33, tIs = at('is', 69) - t33, bow0 = dur33 - 8 / FPS;
  const kingECU = (c, lt) => {
    const t2 = on2(lt), b = Math.pow(clamp01((lt - bow0) / (8 / FPS)), 2); // the bow: 8 f ease-in on 1s (fast action)
    const lidU = sm((t2 - tIs) / (12 / FPS)), lid = lerp(0.5, 0.93, lidU);       // lids lower over 12 f on 2s, then hold
    const neckY = -470, nw = 14, sk = king.skin[0], HS = 0.8;
    const body = { ...KP, y: KP.y + 40 * b * KP.s };
    c.save(); c.translate(body.x, body.y); c.scale(KP.s, KP.s); // neck under the collar
    shape(c, [[-nw * 0.85, neckY - 62 * HS], [nw * 0.85, neckY - 62 * HS], [nw * 0.95, neckY - 14], [nw * 1.25, neckY + 10], [-nw * 1.25, neckY + 10], [-nw * 0.95, neckY - 14]], sk, { w: 2, seed: 331, gaps: 0.4 });
    c.save(); c.fillStyle = shade(sk, 0.85); c.fillRect(-nw * 0.85, neckY - 62 * HS, nw * 1.7, 22); c.restore(); c.restore();
    drawPerson(c, { ...king, headScale: 0.001 }, { ...body, head: {} }, 333); // body, collar, fur mantle (head drawn below)
    c.save(); c.translate(body.x, body.y); c.scale(KP.s, KP.s); // fur texture over the mantle (the ECU would show a flat plane)
    const mp = ellipsePts(0, neckY + 70, 112, 92, 24); hairStrokes(c, mp, [-112, neckY - 22, 224, 190], { n: 170, seed: 334, color: shade(P.bone, 0.62), len: 16, dir: Math.PI / 2, curl: 0.5, width: 0.9, alpha: 0.85 });
    hairStrokes(c, mp, [-112, neckY - 22, 224, 190], { n: 50, seed: 335, color: '#fffaf0', len: 12, dir: Math.PI / 2, curl: 0.4, width: 0.8, alpha: 0.8 }); c.restore();
    c.save(); c.translate(body.x, body.y); c.scale(KP.s, KP.s); c.translate(0, neckY - 50 * HS - 14 + 120 * b); c.scale(HS * (1 + 0.4 * b), HS * (1 + 0.4 * b));
    drawHead(c, king, { expr: 'ashamed', eyes: b > 0.15 ? 'closed' : 'almond', lid: blinkLid(t2, [0.12], 0.5) ?? lid, look: [0.05, 0.35 + 0.5 * lidU], tilt: 0.05 * b }, hash(333, 'head'));
    c.restore();
  };
  const s33 = multiKey(t33, t34, [
    ...bankLayers({ seed: 710, bx: -900, by: 900, crowdY: 1500, crowdSize: 90 }),
    { depth: 1, rim: { strength: 0.75 }, fn: (c, lt) => kingECU(c, lt) },
  ], [{ t: 0, f: frame(540, 900, 1.75), drift: DRIFT.fast },
      { t: tAsh, f: frame(540, 875, 2.1), e: 'land', frames: 12, drift: DRIFT.fast }],
  { bg: DAY, overlay: lateDay(0.09), out: { type: 'action_whip', dir: 1 } });
  { const cam = s33.camera; s33.camera = (lt, d) => ({ ...cam(lt, d), aperture: 14, focus: 1 }); }

  // ---------- S34 — the king hauls the two liars by their collars toward the lens; land on "forward" ----------
  const dur34 = t35 - t34, tFwd = at('forward') - t34, tDrag = at('drags') - t34;
  const pose34 = (lt) => { // closed form of the drag: steps on 2s, size grows as they come toward the lens
    const t2 = on2(lt), u = clamp01(t2 / tFwd), yank = sm((t2 - tFwd + 2 / FPS) / (6 / FPS));
    const sK = lerp(1.5, 1.86, u) + 0.06 * yank, yK = 1500 + (sK - 1.5) * 700;
    const K = { x: 540, y: yK, s: sK, walk: t2 * 0.9, turn: 0 };
    const stumble = (k) => 0.04 * Math.sin(t2 * 9.1 + k) + 0.03 * Math.sin(t2 * 15.7 + 2 * k);
    const sR = sK * 0.86, dip = (k) => (40 + 35 * Math.abs(Math.sin(t2 * 5.3 + k))) * sR; // knees buckle: bodies sink on 2s
    const A = { x: 540 - 330 * sK / 1.6, y: yK + dip(1) + 40 * yank, s: sR, lean: 0.17 + stumble(1) + 0.1 * yank, walk: t2 * 1.3 + 0.2 * Math.sin(t2 * 6), turn: 0.35 };
    const B = { x: 540 + 335 * sK / 1.6, y: yK + dip(3) + 40 * yank, s: sR, lean: -0.15 + stumble(4) - 0.1 * yank, walk: t2 * 1.25 + 0.5 + 0.2 * Math.sin(t2 * 7), turn: -0.35 };
    return { K, A, B, yank };
  };
  const s34 = multiKey(t34, t35, [
    ...bankLayers({ seed: 740, bx: -1100, by: 640, crowdY: 1260, crowdSize: 64 }),
    { depth: 1, rim: { strength: 0.75 }, fn: (c, lt) => {
        const { K, A, B, yank } = pose34(lt), t2 = on2(lt);
        const lagP = pose34(Math.max(0, lt - 2 / FPS)); // sleeves follow the body 2 f late (closed form: pose at t − lag)
        castShadow(c, [[K.x - 520, K.y - 10], [K.x + 520, K.y - 10], [K.x + 760, K.y + 600], [K.x - 300, K.y + 640]], { color: 'rgba(30,60,150,0.5)' });
        const flail = (P0, side, ph) => [side * (90 + 60 * Math.sin(ph)), 120 - 70 * Math.max(0, Math.cos(ph)) - 120 * lagP.yank];
        // the king grips both collars: hand targets = each rival's collar, converted into his shoulder's local units
        const cA = ptOn(A, 70, -440), cB = ptOn(B, -70, -440), shL = shoulderW(king, K, -1), shR = shoulderW(king, K, 1);
        drawPerson(c, king, { ...K, head: { expr: 'stern', look: [0, 0.15], lid: blinkLid(t2, [0.9]) ?? 0.42 },
          armL: { hand: [(cA[0] - shL[0]) / K.s, (cA[1] - shL[1]) / K.s], grip: 'fist' }, armR: { hand: [(cB[0] - shR[0]) / K.s, (cB[1] - shR[1]) / K.s], grip: 'fist', ring: true } }, 343);
        // the liars stumble ahead of him; his fists stay on their collars (drawn over the collar, on 2s with the bodies)
        drawPerson(c, rA, { ...A, head: { expr: 'alert', look: [0.5, 0.6], lid: 0.3, tilt: 0.1 }, armL: { hand: flail(lagP.A, -1, lagP.A.walk * 6.28), grip: 'open' }, armR: { hand: [-6, 235], grip: 'relaxed' } }, 341);
        drawPerson(c, rB, { ...B, head: { expr: 'shock', look: [-0.4, 0.4], tilt: -0.08 }, armR: { hand: flail(lagP.B, 1, lagP.B.walk * 6.28 + 1), grip: 'open' }, armL: { hand: [6, 235], grip: 'relaxed' } }, 342);
        for (const [cc, sh, sd] of [[cA, shL, -1], [cB, shR, 1]]) { const g = Math.atan2(cc[1] - sh[1], cc[0] - sh[0]), hs = 0.8 * K.s;
          drawHand(c, cc[0] - Math.cos(g) * 30 * hs, cc[1] - Math.sin(g) * 30 * hs, g, 'fist', king.skin[0], sd, hash(349, sd), sd > 0, hs); }
      } },
    { depth: 0.62, fn: (c) => { // the near crowd parts for them: a band of soft onlookers' heads and shoulders hides every leg
        const cols = [P.tealDark, P.redOrange, P.ochre, P.slate, P.teal, P.mustard, P.maroon, P.lilac];
        for (let k = 0; k < 9; k++) { const r = mulberry32(hash(345, k)), x = -420 + k * 250 + r() * 60, y = 1740 + r() * 90 + (k % 2) * 50, sz = 1 + r() * 0.25;
          shape(c, [[x - 170 * sz, 2600], [x - 160 * sz, y + 120], [x - 70 * sz, y + 60], [x + 70 * sz, y + 60], [x + 160 * sz, y + 120], [x + 170 * sz, 2600]], cols[k % cols.length], { w: 3, seed: hash(346, k) });
          shape(c, ellipsePts(x, y - 10, 78 * sz, 92 * sz, 14), [P.rose, '#e39a6a', '#f08a90', '#c87e8a'][k % 4], { w: 3, seed: hash(347, k) });
          if (r() < 0.6) shape(c, [[x - 84 * sz, y - 40], [x - 60 * sz, y - 110], [x + 60 * sz, y - 110], [x + 84 * sz, y - 40]], [P.bone, P.slateDark, P.teal][k % 3], { w: 3, seed: hash(348, k) }); } } },
  ], [{ t: 0, f: frame(540, 1000, 1.45), drift: DRIFT.med },
      { t: tFwd, f: frame(540, 990, 1.7), e: 'land', frames: 12, drift: DRIFT.med }],
  { bg: DAY, overlay: lateDay(0.11), out: { type: 'hard' } });
  { const cam = s34.camera; s34.camera = (lt, d) => ({ ...cam(lt, d), aperture: 12, focus: 1 }); }

  // ---------- S35 — GALLERY TRUCK payoff: the kneeling liars' drooping faces, ending on the builder standing calm ----------
  const dur35 = t36 - t35, tBld = at('builder', 72.5) - t35, tPun = at('punishment') - t35;
  const KA = { x: 250, y: 1700, s: 1.55, turn: 0.25 }, KB = { x: 640, y: 1720, s: 1.6, turn: 0.1 }, KC = { x: 935, y: 1690, s: 1.52, turn: -0.15 };
  const BL = { x: 1330, y: 1760, s: 1.62, turn: -0.3 };
  const hA = headAt({ ...KA, y: KA.y + 150 * KA.s }, rivalA), hB = headAt({ ...KB, y: KB.y + 150 * KB.s }, rivalB), hC = headAt({ ...KC, y: KC.y + 150 * KC.s }, rivalC), hBl = headAt(BL, builder);
  const s35 = multiKey(t35, t36, [
    ...bankLayers({ seed: 760, bx: -600, by: 560, bw: 3600, crowdY: 1180, crowdSize: 60, mid: 1.9, near: 1.4 }),
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => {
        const t2 = on2(lt), droop = (k0) => sm((t2 - k0) / (10 / FPS)); // lids sink in 10 f on 2s as the camera reaches each face
        castShadow(c, [[-300, 1690], [1900, 1690], [2200, 2400], [-100, 2400]], { color: 'rgba(58,103,180,0.7)' });
        kneel(c, rA, { ...KA, head: { expr: 'ashamed', eyes: droop(0.1) > 0.5 ? 'closed' : 'almond', lid: lerp(0.62, 0.95, droop(0.1)), look: [0.2, 0.9], tilt: 0.12 }, armL: { hand: [40, 175] }, armR: { hand: [-40, 175] } }, 351);
        kneel(c, rB, { ...KB, head: { expr: 'weary', lid: lerp(0.6, 0.9, droop(tBld - 0.2)), look: [0, 1], tilt: -0.1 }, armL: { hand: [45, 175] }, armR: { hand: [-45, 175] } }, 352);
        kneel(c, rC, { ...KC, head: { expr: 'ashamed', eyes: droop(tBld + 0.25) > 0.5 ? 'closed' : 'almond', lid: lerp(0.55, 0.95, droop(tBld + 0.25)), look: [-0.2, 0.9], tilt: -0.14 }, armL: { hand: [40, 175] }, armR: { hand: [-40, 175] } }, 353);
        drawPerson(c, builder, { ...BL, head: { expr: 'neutral', lid: blinkLid(t2, [tPun - 0.55]) ?? 0.52, look: [-0.6, 0.35] }, armL: { hand: [18, 245] }, armR: { hand: [-18, 245] } }, 354);
      } },
  ], [{ t: 0, f: frame(hA.x + 30, hA.y + 95, 3.0), drift: DRIFT.slow },
      { t: tBld + 0.04, f: frame((hB.x + hC.x) / 2 - 10, hC.y + 100, 2.6), e: 'move', frames: 8, drift: DRIFT.slow },
      { t: tPun, f: frame(hBl.x - 40, hBl.y + 130, 2.6), e: 'move', frames: 11, drift: DRIFT.med }],
  { bg: DAY, overlay: lateDay(0.13), out: { type: 'hard' } });
  { const cam = s35.camera; s35.camera = (lt, d) => { const c = cam(lt, d); return { ...c, x: c.x + 22 * lt }; }; } // the truck never stops dead: slow pan right

  // ---------- S36 — the builder MS: his arm rises and points off right (smear) on "points"; the whip follows the point ----------
  const dur36 = t37 - t36, tPts = at('points') - t36, tMan = at('man', 75) - t36;
  const BM = { x: 400, y: 2000, s: 2.0, turn: 0.45 }, hM = headAt(BM, builder);
  const sw0 = tPts - 3 / FPS; // swing frames: 0,1,2 hold (from sw0), frame 3 = smear (lands on the word), 6-f tail
  const swingAt = (lt) => ease.smearSwing((lt - sw0) / (9 / FPS), 10);
  const REST = [-15, 245], PT = [158, -150];
  const s36 = multiKey(t36, t37, [
    ...bankLayers({ seed: 780, bx: 200, by: 640, bw: 2600, crowdY: 1320, crowdSize: 66 }),
    { depth: 1, rim: { strength: 0.8 }, fn: (c, lt) => {
        const t2 = on2(lt), fr = Math.round((lt - sw0) * FPS), u = swingAt(lt);
        const look = [lerp(0, 0.85, ease.turn(clamp01((t2 - tMan) / (8 / FPS)))), 0];
        const hand = [lerp(REST[0], PT[0], u), lerp(REST[1], PT[1], u) - 60 * Math.sin(Math.PI * u)]; // rises on an arc
        if (fr === 3) { // the smear frame: the arm drawn stretched along its path, soft, under the sharp drawing
          const sh = shoulderW(builder, BM, 1); c.save(); c.filter = 'blur(6px)'; c.globalAlpha = 0.85;
          const pts = []; for (let k = 0; k <= 8; k++) { const uu = 0.7 * k / 8, h = [lerp(REST[0], PT[0], uu), lerp(REST[1], PT[1], uu) - 60 * Math.sin(Math.PI * uu)]; pts.push([sh[0] + h[0] * BM.s * 1.08, sh[1] + h[1] * BM.s * 1.08]); }
          c.fillStyle = builder.body.robe[0]; c.beginPath(); c.moveTo(sh[0], sh[1]); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); c.fill();
          c.restore(); c.save(); c.filter = 'blur(4px)'; c.globalAlpha = 0.9; const q0 = pts[4], q1 = pts[8], g = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
          c.fillStyle = builder.skin[0]; c.beginPath(); c.ellipse((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 2 + 30, 34, g, 0, 6.28); c.fill(); c.restore(); // the hand stretched along its path
        }
        drawPerson(c, builder, { ...BM, head: { expr: 'neutral', lid: blinkLid(t2, [0.3]) ?? 0.5, look, tilt: 0.03 * u },
          armR: { hand, grip: u > 0.5 ? 'point' : 'relaxed' }, armL: { hand: [15, 245], grip: 'relaxed' } }, 361);
      } },
  ], [{ t: 0, f: frame(hM.x + 150, hM.y + 330, 1.15), drift: DRIFT.med },
      { t: tPts + 0.02, f: frame(hM.x + 262, hM.y + 230, 1.27), e: 'land', frames: 12, drift: DRIFT.fast }],
  { bg: DAY, overlay: lateDay(0.15), out: { type: 'whip_h', dir: 1 } });

  // ---------- S37 — ENDING_WALK: low angle on the bridge deck, the builder walks toward us flanked by the two liars ----------
  const tLet = at('Let', 76.9) - t37, tIt = at('it', 78.2) - t37, tEv = at('Every', 78) - t37;
  const VPy = 1090, F = 2580, HC = 0.917, WD = 1.4, HP = 1.45, VC = 1.1; // perspective camera on the deck (metres)
  const pj = (X, Y, Z) => [540 + F * X / Z, VPy + F * (HC - Y) / Z];
  const sAt = (Z) => F * 1.75 / (Z * 581);
  // light cycle: afternoon → dusk → night, starting on "Every"; night (0.5) reached ~1.25 s later and held
  const phase = (lt) => 0.15 + 0.35 * clamp01((lt - tEv + 2 / FPS) / 1.25);
  const pal = (p) => { const d = p < 0.25 ? (p - 0.15) / 0.1 : 1, n = clamp01((p - 0.25) / 0.25), m3 = (a, b, cc) => (n > 0 ? mixHex(b, cc, n) : mixHex(a, b, clamp01(d)));
    return { n, sky: m3('#3f72c4', '#c27486', '#0a3f93'), deck: m3('#c8706e', '#ad5864', '#1f3a6c'), deckLine: m3('#8a3a4e', '#7a3448', '#0b1d40'),
      wall: m3(P.coral, '#d8646e', '#cf6672'), wallJ: m3('#9a4452', '#8a3a4a', '#7a2e48'), hill: m3('#2e5aa8', '#6a4a86', '#0d2a5e'), k: d < 1 ? lerp(1, 0.62, clamp01(d)) : lerp(0.62, 0.8, n) }; };
  const postsZ = (lt) => { const out = []; for (let m = -3; m < 14; m++) { const Z = 2.2 + m * 4.6 + VC * lt; if (Z > 1.2 && Z < 48) out.push({ Z, m }); } return out; };
  const walkers = (lt) => { // closed form: they approach slowly (camera tracks back almost as fast), walk on 2s
    const t2 = on2(lt), Zb = 5.4 - 0.13 * t2, ZR = Zb + 0.4;
    const at3 = (X, Z) => { const [x, y] = pj(X, 0, Z); return { x, y, s: sAt(Z) }; };
    return { t2, B: { ...at3(0, Zb), walk: t2 * 24 / 28 + 0.1 }, A: { ...at3(-0.56, ZR), walk: t2 * 24 / 24 + 0.55, turn: 0.18 }, R: { ...at3(0.58, ZR), walk: t2 * 24 / 25 + 0.3, turn: -0.18 } };
  };
  const s37 = multiKey(t37, 81.0417, [
    { depth: 4, fn: (c, lt) => { const p = pal(phase(lt)); sky(c, { rect: [-6000, -6000, 13000, 9000], color: p.sky });
        if (p.n > 0.02) { c.save(); c.globalAlpha = p.n; moon(c, 800, 420, 74, { seed: 37, glow: 0.4 }); c.restore(); } } },
    { depth: 1.6, fn: (c, lt) => { const p = pal(phase(lt)); // far bank beyond the bridge: hills, houses, trees on the horizon
        shape(c, [[-2000, VPy - 30], [-700, VPy - 90], [200, VPy - 60], [900, VPy - 110], [1800, VPy - 70], [3000, VPy - 40], [3000, VPy + 300], [-2000, VPy + 300]], p.hill, { w: 2, seed: 371 });
        houses(c, -1400, VPy - 20, 1650, { h: 48, seed: 372 }); houses(c, 820, VPy - 30, 1700, { h: 44, seed: 373 });
        for (let k = 0; k < 34; k++) { const r = mulberry32(hash(374, k)); const x = -1600 + r() * 4200; if (Math.abs(x - 540) < 260) continue; treeClump(c, x, VPy - 18 - r() * 30, 16 + r() * 12, { seed: 375 + k, color: mixHex(P.tealDark, '#0a1a3a', p.n * 0.6) }); }
        if (p.n > 0.3) for (let k = 0; k < 10; k++) { const r = mulberry32(hash(376, k)); c.save(); c.globalAlpha = (p.n - 0.3) / 0.7; c.fillStyle = P.flameCore; c.fillRect(-1300 + r() * 3300, VPy - 40 - r() * 20, 6, 8); c.restore(); } } }, // lit windows at night
    { depth: 1, fn: (c, lt) => { const p = pal(phase(lt));
        // deck: navy-coral stone in courses that flow toward the vanishing point (the camera tracks back)
        const dk = [pj(-WD, 0, 1.0), pj(WD, 0, 1.0), pj(WD, 0, 60), pj(-WD, 0, 60)]; shape(c, dk, p.deck, { line: false });
        const r0 = Math.ceil((1.1 - VC * lt) / 0.55);
        for (let j = r0; j < r0 + 26; j++) { const Z = j * 0.55 + VC * lt; if (Z > 13) break; const a = pj(-WD, 0, Z), b = pj(WD, 0, Z);
          line(c, [a, b], { w: 1.6, color: p.deckLine, seed: hash(377, j), taper: 0.02, minPx: 1.3 });
          const rr = mulberry32(hash(378, j)); for (let X = -WD + (j % 2 ? 0.25 : 0.55) + rr() * 0.1; X < WD; X += 0.55 + rr() * 0.25) line(c, [pj(X, 0, Z), pj(X, 0, Z + 0.55)], { w: 1.4, color: p.deckLine, seed: hash(379, j, Math.round(X * 10)), taper: 0.05, minPx: 1.2 });
          for (let k = 0; k < 5; k++) { const [x, y] = pj(-WD + rr() * 2 * WD, 0, Z + rr() * 0.55), rs = 22 / Z; c.fillStyle = shade(p.deck, rr() < 0.5 ? 0.6 : 1.35); c.beginPath(); c.ellipse(x, y, rs * (1 + rr()), rs * 0.45, 0, 0, 6.28); c.fill(); }
          if (rr() < 0.35) crack(c, ...pj(-WD + rr() * 2 * WD, 0, Z + 0.2), 300 / Z, { seed: hash(380, j), width: 1.4, angle: rr() * 0.5 - 0.25, color: shade(p.deck, 0.45) }); }
        // torch-light pools on the deck at night (coral on navy, ref ending)
        if (p.n > 0) for (const { Z } of postsZ(lt)) for (const sd of [-1, 1]) { const [x, y] = pj(sd * (WD - 0.5), 0, Z + 0.4); c.save(); c.globalAlpha = 0.55 * p.n; c.fillStyle = P.coral; c.beginPath(); c.ellipse(x, y, F * 0.75 / Z, F * 0.16 / Z, 0, 0, 6.28); c.fill(); c.restore(); }
        // flat blue shadows: the left parapet's band and each pier post's long diagonal (light from behind-left)
        castShadow(c, [pj(-WD, 0, 1.0), pj(-WD + 0.55, 0, 1.0), pj(-WD + 0.55, 0, 60), pj(-WD, 0, 60)], { color: 'rgba(22,48,130,0.55)' });
        for (const { Z } of postsZ(lt)) castShadow(c, [pj(-WD, 0, Z), pj(-WD, 0, Z + 0.5), pj(-WD + 2.2, 0, Z - 2.0), pj(-WD + 2.2, 0, Z - 2.6)], { color: 'rgba(22,48,130,0.6)' });
        { const { B, A, R } = walkers(lt); for (const w of [A, R, B]) castShadow(c, [[w.x - 55 * w.s, w.y - 8], [w.x + 55 * w.s, w.y - 8], [w.x + 150 * w.s, w.y + 380], [w.x + 10 * w.s, w.y + 400]], { color: 'rgba(22,48,130,0.72)' }); } // walkers' flat shadows toward us
        // parapet walls (inner faces) with block courses, joints flowing past, coping lip
        for (const sd of [-1, 1]) {
          const X = sd * WD, face = [pj(X, 0, 1.0), pj(X, HP, 1.0), pj(X, HP, 60), pj(X, 0, 60)];
          shape(c, face, sd < 0 ? shade(p.wall, 0.86) : p.wall, { w: 2.6, seed: hash(381, sd), poly: true });
          for (let k = 1; k <= 4; k++) { const Y = k * HP / 4.6; line(c, [pj(X, Y, 1.1), pj(X, Y, 40)], { w: 1.5, color: p.wallJ, seed: hash(382, sd, k), taper: 0.02, minPx: 1.3 }); }
          for (let k = 0; k < 5; k++) { const Y0 = k * HP / 4.6, Y1 = Math.min(HP - 0.1, (k + 1) * HP / 4.6), m0 = Math.ceil((1.1 - VC * lt) / 0.7);
            for (let m = m0; m < m0 + 22; m++) { const Z = m * 0.7 + (k % 2) * 0.35 + VC * lt; if (Z > 16) break; if (Z < 1.1) continue; line(c, [pj(X, Y0, Z), pj(X, Y1, Z)], { w: 1.4, color: p.wallJ, seed: hash(383, sd, k, m), taper: 0.05, minPx: 1.2 });
              const rr = mulberry32(hash(384, sd, k, m)); for (let q = 0; q < 3; q++) { const [x, y] = pj(X, Y0 + rr() * (Y1 - Y0), Z + rr() * 0.7); c.fillStyle = shade(p.wall, 0.55); c.beginPath(); c.ellipse(x, y, 30 / Z, 16 / Z, 0, 0, 6.28); c.fill(); } } }
          const lip = [pj(X, HP - 0.1, 1.0), pj(X, HP + 0.04, 1.0), pj(X, HP + 0.04, 60), pj(X, HP - 0.1, 60)]; shape(c, lip, shade(p.wall, 1.12), { w: 2.2, seed: hash(385, sd), poly: true });
        }
        // pier posts with torches, far → near
        for (const { Z, m } of postsZ(lt).sort((a, b) => b.Z - a.Z)) for (const sd of [-1, 1]) {
          const X = sd * WD, X2 = sd * (WD - 0.32), top = HP + 0.55;
          shape(c, [pj(X2, 0, Z), pj(X2, top, Z), pj(X2, top, Z + 0.5), pj(X2, 0, Z + 0.5)], shade(p.wall, sd < 0 ? 0.8 : 0.95), { w: 2.2, seed: hash(386, m, sd), poly: true }); // side face
          shape(c, [pj(X2, 0, Z), pj(X + sd * 0.3, 0, Z), pj(X + sd * 0.3, top, Z), pj(X2, top, Z)], shade(p.wall, 1.05), { w: 2.6, seed: hash(387, m, sd), poly: true }); // front face
          const [cx, cy] = pj(X2 + sd * 0.3, top * 0.55, Z - 0.01), bw = F * 0.13 / Z; shape(c, [[cx - bw, cy - bw * 1.6, 'c'], [cx + bw, cy - bw * 1.6, 'c'], [cx + bw, cy + bw, 'c'], [cx - bw, cy + bw, 'c']], '#0a1420', { w: 1.6, seed: hash(388, m, sd) }); // niche
          const [tx, ty] = pj(X2 + sd * 0.15, top, Z + 0.1); line(c, [[tx, ty], [tx, ty - F * 0.35 / Z]], { w: 3, seed: hash(389, m, sd), color: '#3a2416' });
          flame(c, tx, ty - F * 0.36 / Z, F * (0.09 + 0.06 * p.n) / Z, lt, { seed: hash(390, m, sd) });
        }
      } },
    { depth: 1, rim: true, fn: (c, lt) => {
        const { t2, B, A, R } = walkers(lt);
        const arms = (w, side, k) => { const ph = Math.sin(w.walk * Math.PI * 2 + (side > 0 ? 0 : Math.PI)); return { hand: [side * (8 + 6 * ph), 248 - 18 * Math.max(0, ph)], grip: 'relaxed' }; };
        const glanceR = t2 > tEv + 0.1 && t2 < tEv + 0.6; // one nervous glance up at the builder, then back to the stones
        drawPerson(c, rA, { ...A, head: { expr: 'alert', lid: blinkLid(t2, [1.1, 3.0]) ?? 0.4, look: [0.15, 1], tilt: 0.06 }, armL: arms(A, -1), armR: arms(A, 1) }, 371);
        drawPerson(c, rB, { ...R, head: { expr: 'weary', lid: blinkLid(t2, [2.3]) ?? 0.5, look: glanceR ? [-0.8, 0.1] : [-0.1, 1], tilt: -0.05 }, armL: arms(R, -1), armR: arms(R, 1) }, 372);
        drawPerson(c, builder, { ...B, head: { expr: 'neutral', lid: blinkLid(t2, [2.0, 3.5]) ?? 0.5, look: [0, 0.05], mouth: mouthAt(lt, [[tLet, tIt + 0.05]], 'closed', 37) }, armL: arms(B, -1), armR: arms(B, 1) }, 373);
      } },
  ], [{ t: 0, f: frame(540, 1010, 1.0), drift: 0.035 }],
  { bg: DAY, overlay: (ctx, lt) => { const p = pal(phase(lt)); applyMultiply(ctx, softMul(dayLight(phase(lt)).mul, p.k)); } });

  return [s33, s34, s35, s36, s37];
}
