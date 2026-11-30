// animals.js — parametric ORIGINAL quadrupeds + a side-view wagon in the ink-fable style (STYLE_GUIDE §5–6).
// Topic-free. Construction rules (from the ref's animals, never their designs): flat coat fill, ink contours heavier on
// the shadow side and broken on lit edges, a darker flat "mask" on the muzzle, short fur ticks along the contours and in
// small clusters (hide: wrinkle dashes + fold lines), lilac-sclera eyes under heavy lids + a thick brow stroke,
// caricatured proportions (big head, barrel body, BIG feet/hooves), dark hooves/toenails.
//
// Units: local units, ground at y = 0, body centre at x = 0, facing +x (pose.dir mirrors). At s = 1 a horse's withers
// stand ≈ 470 units (a standing person from people.js is ≈ 545), an elephant's shoulder ≈ 770, an ox's hump ≈ 470.
//
// pose: { x, y (ground point under the body centre), s (scale), dir (±1 facing), view: 'side'|'front',
//         walk: phase in CYCLES (undefined = standing), gait: 'walk'|'trot', head: { lid, look:[x,y], pitch } }
//   Walk cycle is closed form from the phase: each leg has a phase offset (walk = lateral sequence LH→LF→RH→RF, trot =
//   diagonal pairs); stance = foot planted on the ground sliding back at constant speed, swing = foot lifted on a
//   bent leg (2-bone IK: front knee forward, hind hock back) and carried forward with a smoothstep. Body bobs twice a
//   cycle, the head nods twice a cycle; ears, mane and tail are the same functions evaluated at phase − lag.
//   Feet stay planted when the caller advances x by `anchors.stride` (world px) per cycle: phase = distance / stride.
//   Quantise the phase (and x) on 2s: walk = (speed · on2(lt)) / stride.
// spec: { coat, coatDark, mane, hoof, saddle?: {color, trim}, harness?: {color, trim}, bridle?: color,
//         rider?: (ctx, anchor) => {}  — called in the CALLER's coordinates with anchor {x, y (seat point), s, dir},
//         after the saddle cloth / howdah back and before the near legs / front rail, so they hide the rider's hips,
//         tusks (elephant, default true), howdah?: {color, trim, canopy} (elephant), horns (ox, default true) }
// Every draw returns anchors in caller coordinates: { saddle:[x,y], head:[x,y], feet:[[x,y]×4], hitch:[x,y]|null,
//   top: y of the highest point, stride: world px per walk cycle (at this s) }.
import { P } from './palette.js';
import { shape, line, inkLine, smooth, ellipsePts, pathFrom, wrinkles, hairStrokes, dashed, shade, INK, LIGHT_DIR } from './ink.js';
import { mulberry32, hash } from './rng.js';
import { drawEye, ik2 } from './people.js';

const TAU = Math.PI * 2;
const frac = (x) => x - Math.floor(x);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const rot = (p, a, c = [0, 0]) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
const HOOF = '#2b2436', BONE = P.bone;

// ---------- gaits (closed form) ----------
// off: phase offset per leg (L = near side, R = far side; F front, H hind). beta: stance fraction of the cycle.
export const GAITS = {
  walk: { beta: 0.64, off: { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 }, lift: 1 },
  trot: { beta: 0.46, off: { LF: 0, RH: 0, RF: 0.5, LH: 0.5 }, lift: 1.35 },
};
// foot relative to its rest x: stance slides +stride/2 → −stride/2 linearly, swing returns with a smoothstep, lifted.
export function footPhase(p, stride, lift, beta) {
  p = frac(p);
  if (p < beta) return { dx: stride * (0.5 - p / beta), up: 0, swing: 0, u: p / beta };
  const u = (p - beta) / (1 - beta);
  return { dx: stride * (sstep(u) - 0.5), up: lift * Math.sin(Math.PI * Math.pow(u, 0.8)), swing: Math.sin(Math.PI * u), u };
}
// world distance travelled per cycle (s = 1) for planted feet
export const strideOf = (kind, gait = 'walk') => { const R = RIGS[kind]; return R.stride / GAITS[gait].beta * (gait === 'trot' ? 1.25 : 1); };

// ---------- drawing context ----------
function mk(ctx, pose, seed) {
  const outer = ctx.getTransform();
  const s = pose.s ?? 1, dir = (pose.dir ?? 1) < 0 ? -1 : 1, x = pose.x || 0, y = pose.y || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const m = ctx.getTransform(), scr = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  const light = [LIGHT_DIR[0] * dir, LIGHT_DIR[1]]; // keep the screen light upper-left when mirrored
  return {
    ctx, s, dir, x, y, seed, outer, scr, dk: clamp(scr * 1.2, 0.3, 1.7), light,
    S: (...k) => hash(seed, ...k),
    sh: (pts, fill, o = {}) => shape(ctx, pts, fill, { light, ...o }),
    ln: (pts, o = {}) => line(ctx, pts, { light, ...o }),
    fill: (pts, color) => { ctx.save(); ctx.fillStyle = color; ctx.fill(pathFrom(smooth(pts, true, 8))); ctx.restore(); },
    W: (p) => [x + dir * s * p[0], y + s * p[1]],
    call: (fn, arg, clipY = null) => { ctx.save(); ctx.setTransform(outer); if (clipY != null) { ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 1e5 + clipY); ctx.clip(); } fn(ctx, arg); ctx.restore(); },
    clip: (poly, fn) => { ctx.save(); ctx.clip(pathFrom(poly)); fn(); ctx.restore(); },
  };
}

// short fur ticks along a closed contour (start just inside, run inward at an angle), like brushed short hair
function ticks(K, poly, { every = 24, len = 15, seed = 1, from = 0, to = 1, color = INK, w = 1.15, ang = 0.75, density = 0.8 } = {}) {
  const n = poly.length, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(poly[i % n][0] - poly[i - 1][0], poly[i % n][1] - poly[i - 1][1]));
  const T = L[n]; let area = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area >= 0 ? 1 : -1, r = mulberry32(hash('tk', seed)), step = every / Math.max(0.4, K.dk);
  let i = 0;
  for (let d = r() * step; d < T; d += step * (0.6 + r() * 0.8)) {
    const u = d / T; while (i < n - 1 && L[i + 1] < d) i++;
    if (u < from || u > to || r() > density) continue;
    const p = poly[i], q = poly[(i + 1) % n]; let tx = q[0] - p[0], ty = q[1] - p[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = ty * sg, ny = -tx * sg, l = len * (0.6 + r() * 0.7), a = ang * (0.7 + r() * 0.6);
    const s0 = [p[0] - nx * 3, p[1] - ny * 3], e = [s0[0] - nx * l * Math.cos(a) - tx * l * Math.sin(a), s0[1] - ny * l * Math.cos(a) - ty * l * Math.sin(a)];
    K.ln([s0, [mix(s0, e, 0.5)[0] - nx * 1.5, mix(s0, e, 0.5)[1] - ny * 1.5], e], { w, taper: 0.5, seed: hash(seed, i, Math.round(d)), color, heavy: 0, wobble: 0.3 });
  }
}
// small clusters of 2–4 parallel short strokes inside a region (coat texture)
function clusters(K, clipPoly, [x, y, w, h], n, { len = 18, dir = 1.2, seed = 1, color = INK, lw = 1.1, k = 3 } = {}) {
  const r = mulberry32(hash('cl', seed)), N = Math.round(n * K.dk);
  K.clip(clipPoly, () => {
    for (let i = 0; i < N; i++) {
      const cx = x + r() * w, cy = y + r() * h, d = dir + (r() - 0.5) * 0.5, m = 2 + Math.floor(r() * (k - 1));
      for (let j = 0; j < m; j++) { const o = (j - m / 2) * 6, px = cx + Math.cos(d + Math.PI / 2) * o, py = cy + Math.sin(d + Math.PI / 2) * o, l = len * (0.6 + r() * 0.6);
        K.ln([[px, py], [px + Math.cos(d) * l * 0.5, py + Math.sin(d) * l * 0.5 + 1], [px + Math.cos(d) * l, py + Math.sin(d) * l]], { w: lw, taper: 0.5, seed: hash(seed, i, j), color, heavy: 0, wobble: 0.3 }); }
    }
  });
}
// thick-hide marks: short wavy dashes scattered + rows of wrinkles (clipped)
function hide(K, clipPoly, box, n, { seed = 1, color = INK, len = 22 } = {}) {
  const r = mulberry32(hash('hd', seed)), N = Math.round(n * K.dk), [x, y, w, h] = box;
  K.clip(clipPoly, () => {
    for (let i = 0; i < N; i++) {
      const px = x + r() * w, py = y + r() * h, l = len * (0.5 + r()), a = (r() - 0.5) * 0.6 + (r() < 0.3 ? Math.PI / 2 : 0), c = (r() - 0.5) * 0.5 * l;
      K.ln([[px, py], [px + Math.cos(a) * l * 0.5 - Math.sin(a) * c * 0.3, py + Math.sin(a) * l * 0.5 + Math.cos(a) * c * 0.3], [px + Math.cos(a) * l, py + Math.sin(a) * l]], { w: 1.2, taper: 0.5, seed: hash(seed, 'd', i), color, heavy: 0, wobble: 0.5 });
    }
  });
}
// a filled flat shape clipped inside another (muzzle masks, belly shade)
function inside(K, clipPoly, pts, color) { K.clip(clipPoly, () => K.fill(pts, color)); }

// limb from a bone chain with widths; fill whole, ink only the sides below index `from` (top merges into the body)
function limb(K, chain, widths, fill, seed, { from = 1, w = 3.0, heavy = 1.1 } = {}) {
  const Lp = [], Rp = [];
  for (let i = 0; i < chain.length; i++) {
    const a = chain[Math.max(0, i - 1)], b = chain[Math.min(chain.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const hw = widths[i] / 2; Lp.push([chain[i][0] - ty * hw, chain[i][1] + tx * hw]); Rp.push([chain[i][0] + ty * hw, chain[i][1] - tx * hw]);
  }
  const poly = K.sh([...Lp, ...Rp.slice().reverse()], fill, { line: false });
  K.ln(Lp.slice(from), { w, heavy, seed: hash(seed, 'l'), taper: 0.12 }); K.ln(Rp.slice(from), { w, heavy, seed: hash(seed, 'r'), taper: 0.12 });
  return { poly, Lp, Rp };
}

// ---------- rig tables (local units, facing +x) ----------
const RIGS = {
  horse: { stride: 150, lift: 64, hoofH: 46, bob: 5, nod: 0.06, hoofW: 72,
    F: { hip: [178, -300], l: [138, 130], bend: 1, stand: 10, w: [128, 100, 72, 60, 46, 46] },
    H: { hip: [-196, -338], l: [180, 166], bend: -1, stand: -6, w: [210, 168, 98, 60, 46, 46] } },
  elephant: { stride: 120, lift: 46, hoofH: 40, bob: 6, nod: 0.03, hoofW: 168,
    F: { hip: [210, -440], l: [215, 190], bend: 1, stand: 0, w: [200, 168, 150, 140, 134, 142] },
    H: { hip: [-232, -450], l: [220, 196], bend: 1, stand: 0, w: [230, 184, 152, 140, 134, 142] } },
  ox: { stride: 128, lift: 50, hoofH: 34, bob: 4, nod: 0.05, hoofW: 66,
    F: { hip: [190, -280], l: [128, 122], bend: 1, stand: 6, w: [130, 104, 74, 62, 50, 50] },
    H: { hip: [-200, -318], l: [168, 150], bend: -1, stand: -6, w: [210, 160, 100, 62, 50, 50] } },
};
export { RIGS };

function legPose(R, name, w, gait, bob, walking) {
  const L = R[name[1]], g = GAITS[gait] || GAITS.walk, far = name[0] === 'R';
  const f = walking ? footPhase(w + g.off[name], R.stride * (gait === 'trot' ? 1.25 : 1), R.lift * g.lift, g.beta) : { dx: 0, up: 0, swing: 0 };
  const fo = far ? 16 : 0;
  const hip = [L.hip[0] + fo, L.hip[1] + bob - (far ? 5 : 0)];
  const F = [L.hip[0] + L.stand + f.dx + fo, -R.hoofH - f.up - (far ? 8 : 0)];
  const J = ik2(hip[0], hip[1], F[0], F[1], L.l[0], L.l[1], L.bend);
  const dev = Math.atan2(F[1] - J[1], F[0] - J[0]) - Math.PI / 2; // lower bone deviation from vertical
  return { name, far, hip, J, F, swing: f.swing, up: f.up, dev, ground: [F[0], F[1] + R.hoofH] };
}

// hooves / feet (drawn at the fetlock point F, rotated by ang; planted = 0)
function hoofSide(K, kind, F, ang, size, col, coat, seed, feather = null) {
  const { ctx } = K; ctx.save(); ctx.translate(F[0], F[1]); ctx.rotate(ang);
  if (kind === 'elephant') {
    const w = size, h = 44;
    K.sh([[-w * 0.47, -h * 0.5], [w * 0.47, -h * 0.5], [w * 0.53, h * 0.55], [w * 0.4, h, 'c'], [-w * 0.45, h, 'c'], [-w * 0.52, h * 0.5]], coat, { w: 2.8, heavy: 1.3, seed });
    for (let k = 0; k < 3; k++) { const nx = w * (0.08 + k * 0.15); K.sh([[nx - 15, h * 0.98], [nx - 13, h * 0.62], [nx, h * 0.5], [nx + 13, h * 0.62], [nx + 15, h * 0.98]], BONE, { w: 1.8, seed: hash(seed, 'nail', k), heavy: 0.5 }); }
    K.ln([[-w * 0.44, -h * 0.05], [0, h * 0.06], [w * 0.44, -h * 0.05]], { w: 1.4, seed: hash(seed, 'cr'), color: shade(coat, 0.55) });
  } else if (kind === 'ox') {
    const w = size, h = 34;
    K.sh([[-w * 0.42, -4], [w * 0.28, -4], [w * 0.62, h, 'c'], [-w * 0.48, h, 'c']], col, { w: 2.6, heavy: 1.3, seed });
    K.ln([[w * 0.1, h * 0.25], [w * 0.14, h]], { w: 1.6, seed: hash(seed, 'cleft'), color: shade(col, 1.9) });
    K.sh([[-w * 0.56, -6], [-w * 0.42, -14], [-w * 0.3, -4], [-w * 0.42, 6]], col, { w: 1.6, seed: hash(seed, 'dew') }); // dew claw
  } else { // horse: big dark hoof, toe forward, coronet band, growth rings, feathering above
    const w = size, h = 46;
    K.sh([[-w * 0.4, -6], [w * 0.3, -6], [w * 0.64, h, 'c'], [-w * 0.5, h, 'c']], col, { w: 2.8, heavy: 1.3, seed });
    for (let k = 0; k < 2; k++) K.ln([[-w * 0.44 - k * 2, 12 + k * 13], [w * 0.38 + k * 6, 12 + k * 13]], { w: 1.2, seed: hash(seed, 'ring', k), color: shade(col, 1.9), taper: 0.4 });
    if (feather) { const r = mulberry32(hash(seed, 'fth')); const tf = []; for (let k = 0; k <= 8; k++) { const u = k / 8; tf.push([-w * 0.5 + u * w * 0.95, (k % 2 ? 6 : -4) + r() * 6]); }
      const fp = K.sh([[-w * 0.36, -34], [w * 0.28, -34], ...tf.slice().reverse()], feather, { w: 2, seed: hash(seed, 'fp'), gaps: 0.2 });
      hairStrokes(ctx, fp, [-w * 0.5, -36, w, 44], { n: Math.round(10 * K.dk), len: 22, dir: Math.PI / 2 + 0.2, seed: hash(seed, 'fh'), width: 0.9 }); }
  }
  ctx.restore();
}

// ---------- common side drawing ----------
function sideLeg(K, R, kind, lg, fill, hoofCol, coat, feather, body = null) {
  const L = R[lg.name[1]], isH = lg.name[1] === 'H';
  if (body) { // the leg's top merges into the barrel: clip it to (body ∪ everything below the hip) so it never bulges out
    let a = 0; for (let i = 0; i < body.length; i++) { const p = body[i], q = body[(i + 1) % body.length]; a += p[0] * q[1] - q[0] * p[1]; }
    const y0 = lg.hip[1] + 10, rc = [[-3000, y0], [3000, y0], [3000, 3000], [-3000, 3000]], rect = a >= 0 ? rc : rc.slice().reverse();
    let ra = 0; for (let i = 0; i < 4; i++) { const p = rect[i], q = rect[(i + 1) % 4]; ra += p[0] * q[1] - q[0] * p[1]; }
    const path = pathFrom(body); path.addPath(pathFrom(Math.sign(ra) === Math.sign(a) ? rect : rect.slice().reverse()));
    K.ctx.save(); K.ctx.clip(path); sideLeg(K, R, kind, lg, fill, hoofCol, coat, feather, null); K.ctx.restore(); return;
  }
  const top = [lg.hip[0] + (isH ? -14 : 4), lg.hip[1] - (isH ? 96 : 70)];
  const chain = [top, lg.hip, mix(lg.hip, lg.J, 0.55), lg.J, mix(lg.J, lg.F, 0.5), lg.F];
  const sd = K.S('leg', lg.name);
  const lb = limb(K, chain, L.w, fill, sd, { from: 1, heavy: lg.far ? 0.6 : 1.2 });
  // joint marks: knee / hock crease, muscle line at the top
  if (kind === 'elephant') {
    K.clip(lb.poly, () => wrinkles(K.ctx, [lg.J[0] - 70, lg.J[1] - 40, 140, 80], { rows: 4, seed: hash(sd, 'kn'), width: 1.2, dash: [0.3, 0.7], density: 0.85 }));
    hide(K, lb.poly, [lg.hip[0] - 90, lg.hip[1], 180, -lg.hip[1]], 10, { seed: hash(sd, 'h') });
  } else {
    const kx = lg.J[0] + (isH ? -L.w[3] * 0.32 : L.w[3] * 0.3); K.ln([[kx, lg.J[1] - 14], [kx + (isH ? -6 : 6), lg.J[1]], [kx, lg.J[1] + 14]], { w: 1.5, seed: hash(sd, 'j'), taper: 0.5 });
    if (!lg.far) { const c = isH ? [[lg.hip[0] + 60, lg.hip[1] - 70], [lg.hip[0] + 64, lg.hip[1] + 10], [lg.hip[0] + 30, lg.hip[1] + 70]] : [[lg.hip[0] - 40, lg.hip[1] - 60], [lg.hip[0] - 50, lg.hip[1] + 10], [lg.hip[0] - 34, lg.hip[1] + 60]];
      K.ln(c, { w: 2.4, seed: hash(sd, 'm'), taper: 0.35, heavy: 0.8 });
      clusters(K, lb.poly, [lg.hip[0] - 60, lg.hip[1] - 40, 120, (lg.J[1] - lg.hip[1]) + 40], 4, { seed: hash(sd, 'cl'), len: 14, dir: Math.PI / 2 + 0.3 }); }
  }
  const ang = kind === 'elephant' ? lg.swing * (lg.dev * 0.3 + 0.12) : lg.swing * (lg.dev * 0.8 + (isH ? 0.55 : 1.0));
  hoofSide(K, kind, lg.F, ang, R.hoofW, hoofCol, fill, hash(sd, 'hoof'), feather);
}
// tail: tapered hair mass hanging from root, segments lag the walk phase (follow-through in closed form)
function tailMass(K, root, segs, widths, phase, amp, color, seed, { tuft = true, thin = false, w: tw = 8 } = {}) {
  const pts = [root]; let a = Math.PI / 2 + 0.35;
  for (let k = 0; k < segs.length; k++) { a += segs[k][1] + amp * (0.4 + k * 0.3) * Math.sin(TAU * (phase - 0.12 - k * 0.05)); const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * segs[k][0], p[1] + Math.sin(a) * segs[k][0]]); }
  if (thin) { // ox / elephant: thin rope tail + tuft at the end
    K.ln(pts, { w: tw, seed, color: shade(color, 0.9), taper: 0.05 }); K.ln(pts.map((p) => [p[0] - tw * 0.6, p[1]]), { w: 1.6, seed: hash(seed, 'o'), taper: 0.1 });
    const e = pts[pts.length - 1], b = pts[pts.length - 2], d = Math.atan2(e[1] - b[1], e[0] - b[0]);
    const tp = K.sh([rot([e[0] - 12, e[1] - 30], d - Math.PI / 2, e), rot([e[0] + 12, e[1] - 30], d - Math.PI / 2, e), rot([e[0] + 20, e[1] + 30], d - Math.PI / 2, e), rot([e[0] + 4, e[1] + 46], d - Math.PI / 2, e), rot([e[0] - 10, e[1] + 40], d - Math.PI / 2, e), rot([e[0] - 20, e[1] + 26], d - Math.PI / 2, e)], INK, { w: 2, seed: hash(seed, 'tuft') });
    return pts;
  }
  const Lp = [], Rp = [], r = mulberry32(hash(seed, 'tl'));
  for (let i = 0; i < pts.length; i++) { const a0 = pts[Math.max(0, i - 1)], b0 = pts[Math.min(pts.length - 1, i + 1)]; let tx = b0[0] - a0[0], ty = b0[1] - a0[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const hw = widths[i] / 2, j = i > 1 ? (r() - 0.3) * 14 : 0; Lp.push([pts[i][0] - ty * (hw + j), pts[i][1] + tx * (hw + j)]); Rp.push([pts[i][0] + ty * (hw - j * 0.5), pts[i][1] - tx * (hw - j * 0.5)]); }
  const e = pts[pts.length - 1], tipA = Math.atan2(e[1] - pts[pts.length - 2][1], e[0] - pts[pts.length - 2][0]);
  const tips = []; for (let k = 0; k < 5; k++) { const u = (k + 0.5) / 5 - 0.5; tips.push([e[0] + Math.cos(tipA) * (20 + (k % 2) * 18) - Math.sin(tipA) * u * widths[widths.length - 1], e[1] + Math.sin(tipA) * (20 + (k % 2) * 18) + Math.cos(tipA) * u * widths[widths.length - 1]]); }
  const poly = K.sh([...Lp, ...tips.reverse(), ...Rp.slice().reverse()], color, { w: 2.4, seed, gaps: 0.25 });
  hairStrokes(K.ctx, poly, [Math.min(...pts.map((p) => p[0])) - 60, root[1], 160, e[1] - root[1] + 50], { n: Math.round(26 * K.dk), len: 60, dir: Math.PI / 2 + 0.25, seed: hash(seed, 'hs'), width: 1.0 });
  hairStrokes(K.ctx, poly, [Math.min(...pts.map((p) => p[0])) - 60, root[1], 160, e[1] - root[1] + 50], { n: Math.round(8 * K.dk), len: 50, dir: Math.PI / 2 + 0.25, seed: hash(seed, 'hl'), width: 0.9, color: shade(color, 1.45) });
  return pts;
}

function anchorsOut(K, R, legs, o) {
  return { saddle: o.saddle ? K.W(o.saddle) : null, head: K.W(o.head), feet: legs.map((l) => K.W(l.ground)), hitch: o.hitch ? K.W(o.hitch) : null,
    top: K.y + K.s * o.top, stride: strideOf(o.kind, o.gait) * K.s };
}
const legsFor = (R, w, gait, bob, walking) => ['LF', 'LH', 'RF', 'RH'].map((n) => legPose(R, n, w, gait, bob, walking));

// ======================================================================================================
// HORSE
// ======================================================================================================
export function drawHorse(ctx, spec = {}, pose = {}, seed = 1) {
  return (pose.view === 'front' ? horseFront : horseSide)(ctx, spec, pose, seed);
}
function horseSide(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), R = RIGS.horse, walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, gait = pose.gait || 'walk';
  const coat = spec.coat || P.khaki, cd = spec.coatDark || '#7f7393', mane = spec.mane || '#2b2a3c', hoofC = spec.hoof || HOOF, feather = spec.feather ?? shade(coat, 0.9);
  const bob = A * R.bob * Math.cos(2 * TAU * w), nod = A * R.nod * Math.sin(2 * TAU * (w - 0.06)), hp = pose.head || {};
  const legs = legsFor(R, w, gait, bob, walking), far = shade(coat, 0.8);
  for (const lg of legs.filter((l) => l.far)) sideLeg(K, R, 'horse', lg, far, shade(hoofC, 0.85), coat, shade(feather, 0.8));
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(0, bob);
  // tail behind the near haunch's back edge
  tailMass(K, [-268, -440], [[60, -0.2], [70, 0.05], [80, 0.05], [70, 0.05]], [44, 64, 78, 70, 56], w, A * 0.12, mane, K.S('tail'));
  // barrel
  const body = [[150, -472], [60, -448], [-60, -440], [-170, -462], [-250, -448], [-292, -392], [-296, -330], [-262, -282], [-170, -258], [-40, -246], [90, -250], [190, -272], [262, -318], [288, -392], [250, -452]];
  const bp = K.sh(body, coat, { w: 3.4, heavy: 1.25, seed: K.S('body'), gaps: 0.3 });
  inside(K, bp, [[-300, -300], [-160, -290], [0, -278], [160, -292], [300, -320], [300, -200], [-300, -200]], shade(coat, 0.88));
  ticks(K, bp, { seed: K.S('btk'), every: 30, len: 16, from: 0.0, to: 0.42 });
  ticks(K, bp, { seed: K.S('btk2'), every: 40, len: 12, from: 0.5, to: 0.75, density: 0.6 });
  for (let k = 0; k < 4; k++) dashed(K.ctx, [[-30 + k * 34, -420 + k * 4], [-12 + k * 34, -350], [-36 + k * 34, -282]], { seed: K.S('rib', k), w: 1.2, on: 0.12, off: 0.1 }); // ribs
  clusters(K, bp, [-240, -440, 460, 170], 16, { seed: K.S('bcl'), len: 16, dir: Math.PI / 2 + 0.6 });
  clusters(K, bp, [-280, -320, 560, 70], 8, { seed: K.S('bcl2'), len: 12, dir: Math.PI / 2 - 0.2, color: shade(coat, 0.55) });
  K.ln([[-150, -452], [-120, -380], [-160, -300]], { w: 2.2, seed: K.S('haunch'), taper: 0.4, heavy: 0.8 }); // haunch / stifle line
  // neck (fill + open crest/throat lines; base merges into the body), mane on the crest
  const pv = [240, -430]; ctx2.save(); ctx2.translate(pv[0], pv[1]); ctx2.rotate(nod * 0.5); ctx2.translate(-pv[0], -pv[1]);
  const crest = [[120, -466], [205, -536], [290, -616], [352, -664]], throat = [[408, -604], [356, -520], [308, -420], [282, -330]];
  const np = K.sh([...crest, ...throat, [200, -340], [130, -420]], coat, { line: false });
  K.ln(throat, { w: 3.2, heavy: 1.2, seed: K.S('thr') });
  K.ln([[300, -560], [262, -470], [252, -380]], { w: 1.6, seed: K.S('nkm'), taper: 0.5 }); // neck muscle line
  clusters(K, np, [200, -620, 200, 260], 5, { seed: K.S('ncl'), len: 15, dir: 2.2 });
  // mane: crest mass falling on the near side, tufted lower edge, sways with lag
  { const top = [], bot = [], rm = mulberry32(K.S('mane'));
    const cr = smooth(crest, false, 4);
    for (let i = 0; i < cr.length; i++) { const a = cr[Math.max(0, i - 1)], b = cr[Math.min(cr.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      top.push([cr[i][0] + ty * 22, cr[i][1] - tx * 22]);
      const L = 42 + (i % 2 ? 22 : 0) + rm() * 10, sway = A * 7 * Math.sin(TAU * (w - 0.1) + i * 0.5);
      bot.push([cr[i][0] - ty * L - tx * 10 + sway, cr[i][1] + tx * L - ty * 10]); }
    const mp = K.sh([...top, ...bot.reverse()], mane, { w: 2.6, seed: K.S('mn'), gaps: 0.2 });
    hairStrokes(K.ctx, mp, [100, -700, 300, 280], { n: Math.round(40 * K.dk), len: 50, dir: 2.3, seed: K.S('mhs'), width: 1.0, color: shade(mane, 1.6) });
    hairStrokes(K.ctx, mp, [100, -700, 300, 280], { n: Math.round(30 * K.dk), len: 46, dir: 2.3, seed: K.S('mhd'), width: 1.0 }); }
  // harness / saddle (+ rider)
  const out = { kind: 'horse', gait, head: [400, -560 + bob], top: -760 + bob, saddle: null, hitch: null };
  if (spec.harness) out.hitch = [-318, -345 + bob], harnessSide(K, spec.harness, out.hitch);
  if (spec.saddle || spec.rider) {
    const sc = spec.saddle?.color || P.redOrange, tr = spec.saddle?.trim || P.mustard;
    const cl = K.sh([[-132, -452], [52, -462], [70, -330], [-138, -322]], sc, { w: 2.6, seed: K.S('sc') });
    K.clip(cl, () => { K.fill([[-150, -350], [90, -360], [90, -300], [-150, -300]], tr); });
    K.ln([[-138, -350], [68, -358]], { w: 1.6, seed: K.S('st') }); dashed(K.ctx, [[-120, -440], [44, -448]], { seed: K.S('sd'), w: 1.1 });
    for (let k = 0; k < 3; k++) K.ln([[-90 + k * 50, -440], [-94 + k * 52, -360]], { w: 1.3, seed: K.S('scf', k), color: shade(sc, 0.65), taper: 0.5 });
    out.saddle = [-36, -470 + bob];
    K.sh([[-118, -500], [-96, -468], [-20, -460], [30, -466], [48, -492], [60, -470], [40, -440], [-104, -440], [-132, -468]], P.maroon, { w: 2.6, seed: K.S('seat') });
    if (spec.rider) { // rider clipped at the seat line (hips sink into the saddle); the kit draws the near leg on the flank
      ctx2.restore(); ctx2.restore(); K.call(spec.rider, { x: K.W(out.saddle)[0], y: K.W(out.saddle)[1], s: K.s, dir: K.dir, view: 'side' }, K.W([0, -452 + bob])[1]);
      ctx2.save(); ctx2.translate(0, bob); ctx2.save(); ctx2.translate(pv[0], pv[1]); ctx2.rotate(nod * 0.5); ctx2.translate(-pv[0], -pv[1]); }
    K.sh([[54, -498], [64, -472], [44, -446], [26, -458]], P.maroon, { w: 2.2, seed: K.S('pommel') }); // pommel over the rider's hips
    K.ln([[-6, -460], [2, -334]], { w: 7, seed: K.S('gth'), color: P.brown, taper: 0.05 }); // stirrup leather
    if (spec.rider && spec.riderLeg !== null) { const lc = spec.riderLeg || P.slateDark, bc = spec.riderBoot || P.maroon; // seated near leg: thigh along the saddle, shin down the flank, boot in the stirrup
      const th = K.sh([[-70, -486], [10, -478], [56, -456], [70, -420], [44, -400], [-10, -432], [-74, -440]], lc, { w: 2.6, seed: K.S('thigh') });
      K.sh([[40, -436], [70, -420], [58, -360], [36, -330], [8, -334], [22, -380]], lc, { w: 2.6, seed: K.S('shin') });
      K.ln([[-40, -470], [20, -456], [52, -432]], { w: 1.4, seed: K.S('thf'), taper: 0.5, color: shade(lc, 0.6) });
      K.sh([[6, -350], [44, -350], [62, -326], [78, -314], [74, -300], [8, -302], [0, -326]], bc, { w: 2.4, seed: K.S('boot') }); }
    K.sh([[-16, -318], [26, -318], [20, -296], [-10, -296]], P.slate, { w: 2, seed: K.S('stp') });
  }
  ctx2.restore(); ctx2.restore();
  const bodyB = bp.map((p) => [p[0], p[1] + bob]);
  for (const lg of legs.filter((l) => !l.far)) sideLeg(K, R, 'horse', lg, coat, hoofC, coat, feather, bodyB);
  // head (in front of everything)
  ctx2.save(); ctx2.translate(0, bob); ctx2.translate(pv[0], pv[1]); ctx2.rotate(nod * 0.5); ctx2.translate(-pv[0], -pv[1]);
  ctx2.save(); ctx2.translate(352, -664); const th = 0.98 + nod + (hp.pitch || 0); ctx2.rotate(th);
  horseHead(K, { coat, cd, mane, bridle: spec.bridle ?? ((spec.saddle || spec.harness) ? (spec.saddle?.trim || spec.harness?.trim || P.mustard) : null) }, hp, th, w, A);
  ctx2.restore(); ctx2.restore();
  const res = anchorsOut(K, R, legs, out); ctx.restore(); return res;
}
function horseHead(K, c, hp, th, w, A) {
  const up = [-Math.sin(th), -Math.cos(th)], pp = [up[1], -up[0]]; // screen-up and its perpendicular, in head frame
  for (const [bx, by, k] of [[22, -36, 1], [4, -30, 0]]) { // ears (far ear first), lag the nod
    const tw = A * 0.12 * Math.sin(TAU * (w - 0.15)) + (k ? 0.12 : -0.05), u = rot(up, tw), q = rot(pp, tw), L = k ? 74 : 86;
    const e = K.sh([[bx - q[0] * 16, by - q[1] * 16], [bx + u[0] * L * 0.55 - q[0] * 18, by + u[1] * L * 0.55 - q[1] * 18], [bx + u[0] * L, by + u[1] * L, 'c'], [bx + u[0] * L * 0.5 + q[0] * 15, by + u[1] * L * 0.5 + q[1] * 15], [bx + q[0] * 16, by + q[1] * 16]], k ? shade(c.coat, 0.85) : c.coat, { w: 2.4, seed: K.S('ear', k) });
    if (!k) K.ln([[bx + u[0] * 12, by + u[1] * 12], [bx + u[0] * L * 0.55 + q[0] * 3, by + u[1] * L * 0.55 + q[1] * 3], [bx + u[0] * L * 0.85, by + u[1] * L * 0.85]], { w: 1.6, seed: K.S('earin'), taper: 0.5 });
  }
  const hd = [[-24, 24], [-10, -28], [40, -44], [120, -42], [200, -32], [252, -24], [286, 2], [282, 38], [248, 58], [206, 52], [160, 58], [108, 82], [52, 100], [6, 84]];
  const hpoly = K.sh(hd, c.coat, { w: 3, heavy: 1.2, seed: K.S('head'), gaps: 0.3 });
  inside(K, hpoly, [[196, -60], [330, -60], [330, 100], [186, 100], [174, 48], [182, 0]], c.cd); // dark muzzle mask
  K.ln([[194, -36], [180, 2], [178, 50]], { w: 1.4, seed: K.S('mz'), taper: 0.4, color: shade(c.cd, 0.6) });
  K.ln([[18, 18], [72, 34], [112, 62], [116, 84]], { w: 2.2, seed: K.S('cheek'), taper: 0.4, heavy: 0.8 }); // jowl
  ticks(K, hpoly, { seed: K.S('htk'), every: 26, len: 12, from: 0.05, to: 0.35, density: 0.7 });
  clusters(K, hpoly, [30, 20, 90, 60], 3, { seed: K.S('hcl'), len: 12, dir: 0.4 });
  // big nostril curl + mouth + chin
  K.sh([[252, -6], [266, -14], [274, 0], [268, 14], [254, 10]], '#1d1426', { w: 1.6, seed: K.S('nos') });
  K.ln([[238, -18], [262, -28], [282, -10], [282, 14]], { w: 2.0, seed: K.S('nr'), taper: 0.4 });
  K.ln([[280, 30], [250, 38], [212, 34]], { w: 2.2, seed: K.S('mth'), taper: 0.3 });
  K.ln([[246, 46], [226, 54], [206, 52]], { w: 1.4, seed: K.S('chin'), taper: 0.5 });
  // eye with heavy lid, brow, crease
  drawEye(K.ctx, 82, -12, 20, 12, { lid: hp.lid ?? 0.5, look: hp.look || [0.3, 0.1], skin: c.coat, seed: K.S('eye'), sclera: P.lilacSclera });
  K.ln([[50, -32], [84, -42], [118, -30]], { w: 5.2, heavy: 0.6, seed: K.S('brow'), taper: 0.5 });
  K.ln([[60, 12], [86, 18], [108, 10]], { w: 1.3, seed: K.S('bag'), taper: 0.5 });
  dashed(K.ctx, [[130, -30], [170, -24], [210, -24]], { seed: K.S('bridge'), w: 1.2 });
  if (c.bridle) { K.ln([[196, -40], [200, 0], [190, 52]], { w: 6, seed: K.S('nb'), color: c.bridle, taper: 0.05 }); K.ln([[40, -40], [60, 30], [100, 70]], { w: 5, seed: K.S('cb'), color: c.bridle, taper: 0.05 });
    K.sh(ellipsePts(196, 28, 9, 9, 10), P.slate, { w: 1.6, seed: K.S('bit') }); }
  // forelock tuft over the forehead
  const fl = K.sh([[-6, -42], [26, -50], [44, -30], [62, -8], [40, -16], [46, 6], [24, -10], [16, 8], [6, -18]], c.mane, { w: 2.2, seed: K.S('fl') });
  hairStrokes(K.ctx, fl, [-10, -52, 70, 60], { n: Math.round(8 * K.dk), len: 30, dir: 0.6, seed: K.S('flh'), width: 0.9, color: shade(c.mane, 1.6) });
}
function harnessSide(K, h, hitch) {
  const c = h.color || P.maroon, tr = h.trim || P.mustard;
  K.sh([[226, -470], [256, -488], [292, -440], [312, -360], [300, -310], [276, -318], [276, -370], [256, -430]], c, { w: 2.8, seed: K.S('collar') }); // padded collar
  K.ln([[246, -478], [280, -420], [296, -330]], { w: 4, seed: K.S('hame'), color: tr, taper: 0.1 });
  K.ln([[286, -340], [120, -330], [-120, -334], hitch], { w: 6, seed: K.S('trace'), color: shade(c, 0.85), taper: 0.02 }); // trace
  K.ln([[40, -446], [44, -260]], { w: 7, seed: K.S('band'), color: c, taper: 0.02 }); // belly band
  K.sh(ellipsePts(44, -334, 10, 10, 10), tr, { w: 1.6, seed: K.S('ring') });
}

function horseFront(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, g = GAITS[pose.gait || 'walk'];
  const coat = spec.coat || P.khaki, cd = spec.coatDark || '#7f7393', mane = spec.mane || '#2b2a3c', hoofC = spec.hoof || HOOF, hp = pose.head || {};
  const bob = A * 5 * Math.cos(2 * TAU * w), sway = A * 7 * Math.sin(TAU * w), nod = A * 10 * Math.sin(2 * TAU * (w - 0.06));
  const feet = [];
  // hind legs (behind, smaller, higher on screen)
  frontLegPair(K, 'H', { x: 100, top: -360, knee: -190, ground: -34, sc: 0.84, w: [130, 92, 68, 56] }, w, g, A, shade(coat, 0.8), hoofC, 'horse', feet, sway);
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(sway, bob);
  const bar = K.sh(ellipsePts(0, -380, 168, 118, 18), shade(coat, 0.92), { w: 3, seed: K.S('bar') });
  inside(K, bar, [[-200, -330], [200, -330], [200, -200], [-200, -200]], shade(coat, 0.8));
  let out = { kind: 'horse', gait: pose.gait, head: [0, -640], top: -880, saddle: [0, -500 + bob], hitch: null };
  if (spec.saddle || spec.rider) { const sc = spec.saddle?.color || P.redOrange, tr = spec.saddle?.trim || P.mustard;
    for (const sd of [-1, 1]) { const cl = K.sh([[sd * 120, -480], [sd * 176, -440], [sd * 186, -330], [sd * 140, -320]], sc, { w: 2.4, seed: K.S('scf', sd) }); K.clip(cl, () => K.fill([[sd * 100, -350], [sd * 200, -350], [sd * 200, -300], [sd * 100, -300]], tr)); }
    if (spec.rider) { ctx2.restore(); K.call(spec.rider, { x: K.W([sway, -500 + bob])[0], y: K.W([sway, -500 + bob])[1], s: K.s, dir: K.dir, view: 'front' }, K.W([0, -470 + bob])[1]); ctx2.save(); ctx2.translate(sway, bob); } }
  // chest
  const ch = K.sh([[-122, -486], [-150, -410], [-140, -330], [-92, -276], [0, -262], [92, -276], [140, -330], [150, -410], [122, -486], [60, -520], [-60, -520]], coat, { w: 3.2, heavy: 1.2, seed: K.S('chest') });
  K.ln([[0, -470], [-4, -380], [0, -290]], { w: 1.8, seed: K.S('cgr'), taper: 0.4 });
  for (const sd of [-1, 1]) K.ln([[sd * 40, -480], [sd * 110, -430], [sd * 128, -350]], { w: 2.0, seed: K.S('shm', sd), taper: 0.4 });
  ticks(K, ch, { seed: K.S('ctk'), every: 30, len: 14, from: 0.2, to: 0.8, density: 0.7 });
  clusters(K, ch, [-130, -470, 260, 180], 6, { seed: K.S('ccl'), len: 14, dir: Math.PI / 2 });
  if (spec.harness) { const hc = spec.harness.color || P.maroon; K.sh([[-96, -560], [0, -600], [96, -560], [118, -470], [80, -440], [64, -500], [0, -540], [-64, -500], [-80, -440], [-118, -470]], hc, { w: 2.6, seed: K.S('col') }); }
  ctx2.restore();
  frontLegPair(K, 'F', { x: 74, top: -300, knee: -168, ground: 0, sc: 1, w: [112, 84, 68, 58] }, w, g, A, coat, hoofC, 'horse', feet, sway, shade(coat, 0.9));
  // neck + head
  ctx2.save(); ctx2.translate(sway * 1.2, bob + nod);
  const nk = K.sh([[-72, -500], [-62, -610], [-44, -668], [44, -668], [62, -610], [72, -500]], coat, { line: false });
  for (const sd of [-1, 1]) K.ln([[sd * 44, -668], [sd * 62, -610], [sd * 72, -500]], { w: 3, heavy: 1.1, seed: K.S('nk', sd) });
  { const mp = K.sh([[40, -690], [76, -640], [92, -560], [100, -500], [86, -510], [80, -470], [66, -520], [58, -490], [52, -560]], mane, { w: 2.4, seed: K.S('fmane') });
    hairStrokes(K.ctx, mp, [30, -700, 80, 230], { n: Math.round(18 * K.dk), len: 50, dir: Math.PI / 2 + 0.2, seed: K.S('fmh'), width: 1, color: shade(mane, 1.6) }); }
  ctx2.save(); ctx2.translate(0, -540); ctx2.scale(1.14, 1.14); ctx2.translate(0, 540); // caricature: big head
  for (const sd of [-1, 1]) { const tw = A * 0.1 * Math.sin(TAU * (w - 0.15) + (sd > 0 ? 1 : 0)); const b = [sd * 36, -770];
    const ep = [[b[0] - sd * 14, b[1] + 6], rot([sd * 52, -830], tw * sd, b), rot([sd * 60, -872], tw * sd, b), rot([sd * 70, -820], tw * sd, b), [b[0] + sd * 22, b[1] + 10]];
    K.sh(ep, coat, { w: 2.4, seed: K.S('fear', sd) }); K.ln([[sd * 40, -780], rot([sd * 56, -830], tw * sd, b), rot([sd * 60, -856], tw * sd, b)], { w: 1.4, seed: K.S('feari', sd), taper: 0.5 }); }
  const hd = [[-50, -768], [-64, -720], [-58, -660], [-42, -604], [-50, -566], [-54, -522], [-32, -494], [0, -488], [32, -494], [54, -522], [50, -566], [42, -604], [58, -660], [64, -720], [50, -768], [0, -784]];
  const hpoly = K.sh(hd, coat, { w: 3, heavy: 1.1, seed: K.S('fhead') });
  inside(K, hpoly, [[-80, -600], [-40, -612], [0, -606], [40, -612], [80, -600], [80, -470], [-80, -470]], cd);
  for (const sd of [-1, 1]) { K.sh([[sd * 22, -548], [sd * 36, -560], [sd * 42, -536], [sd * 30, -522]], '#1d1426', { w: 1.6, seed: K.S('fn', sd) }); K.ln([[sd * 14, -566], [sd * 38, -574], [sd * 50, -548], [sd * 40, -520]], { w: 1.8, seed: K.S('fnr', sd), taper: 0.4 }); }
  K.ln([[-30, -504], [0, -500], [30, -504]], { w: 2, seed: K.S('fm'), taper: 0.3 });
  for (const sd of [-1, 1]) { drawEye(K.ctx, sd * 50, -700, 14, 10, { lid: hp.lid ?? 0.5, look: [sd * 0.4 + (hp.look?.[0] || 0) * 0.3, 0.1], skin: coat, seed: K.S('fe', sd), sclera: P.lilacSclera });
    K.ln([[sd * 30, -722], [sd * 52, -728], [sd * 70, -714]], { w: 4.6, heavy: 0.6, seed: K.S('fbr', sd), taper: 0.5 }); }
  const fl = K.sh([[-30, -786], [0, -800], [30, -786], [26, -740], [12, -716], [4, -738], [-8, -712], [-18, -740]], mane, { w: 2.2, seed: K.S('ffl') });
  hairStrokes(K.ctx, fl, [-30, -800, 60, 90], { n: Math.round(8 * K.dk), len: 36, dir: Math.PI / 2, seed: K.S('ffh'), width: 0.9, color: shade(mane, 1.6) });
  dashed(K.ctx, [[-20, -650], [0, -644], [20, -650]], { seed: K.S('fbd'), w: 1.2 });
  if (spec.saddle || spec.harness || spec.bridle) { const bc = spec.bridle || spec.saddle?.trim || spec.harness?.trim || P.mustard; K.ln([[-48, -600], [0, -592], [48, -600]], { w: 6, color: bc, seed: K.S('fnb'), taper: 0.05 }); }
  ctx2.restore(); ctx2.restore();
  out.head = [sway, -640 + bob + nod];
  const res = { saddle: K.W(out.saddle), head: K.W(out.head), feet, hitch: null, top: K.y - 880 * K.s, stride: strideOf('horse', pose.gait || 'walk') * K.s };
  ctx.restore(); return res;
}
// front-view leg pair: legs alternate; a lifted leg bends (knee toward the lens, sole shows), stance foot recedes a bit
function frontLegPair(K, which, o, w, g, A, fill, hoofC, kind, feet, sway, feather = null) {
  const R = RIGS[kind];
  for (const sd of [-1, 1]) {
    const name = (sd < 0 ? 'L' : 'R') + which, f = A ? footPhase(w + g.off[name], R.stride, R.lift * g.lift, g.beta) : { dx: 0, up: 0, swing: 0 };
    const depth = f.dx / R.stride, k = o.sc * (1 + depth * 0.1), x = sd * o.x + sway * (which === 'F' ? 1 : 0.6);
    const gy = o.ground + depth * 26 * o.sc, fy = gy - R.hoofH * k - f.up * o.sc * 0.8;
    const knee = [x + sd * 4, o.knee * o.sc + (f.up * 0.25) + depth * 10 + (which === 'H' ? o.ground * 0.5 : 0)];
    const top = [x, o.top * o.sc + (which === 'H' ? o.ground : 0)];
    const ww = o.w.map((v, i) => v * k * (i === 2 ? 1 + 0.35 * f.swing : 1));
    const chain = [[top[0], top[1] - 60], top, mix(top, knee, 0.55), knee, mix(knee, [x, fy], 0.5), [x, fy]];
    const lb = limb(K, chain, [ww[0] * 1.15, ww[0], ww[1], ww[2], ww[3], ww[3]], fill, K.S('fl', name), { heavy: 1 });
    if (kind === 'elephant') { K.clip(lb.poly, () => wrinkles(K.ctx, [x - 80, knee[1] - 40, 160, 80], { rows: 4, seed: K.S('fkw', name), width: 1.2, dash: [0.3, 0.7] })); hide(K, lb.poly, [x - 80, top[1], 160, fy - top[1]], 8, { seed: K.S('fkh', name) }); }
    else K.ln([[knee[0] - ww[2] * 0.25, knee[1]], [knee[0], knee[1] + 8], [knee[0] + ww[2] * 0.25, knee[1]]], { w: 1.5, seed: K.S('fkn', name), taper: 0.5 });
    hoofFront(K, kind, [x, fy], R.hoofW * k * (kind === 'elephant' ? 1 : 0.95), R.hoofH * k, f.swing, hoofC, fill, K.S('fh', name), feather);
    feet.push(K.W([x, gy]));
  }
}
function hoofFront(K, kind, F, wd, h, swing, col, coat, seed, feather) {
  const [x, y] = F;
  if (kind === 'elephant') {
    K.sh([[x - wd * 0.48, y - 6], [x + wd * 0.48, y - 6], [x + wd * 0.52, y + h * 0.7], [x + wd * 0.4, y + h, 'c'], [x - wd * 0.4, y + h, 'c'], [x - wd * 0.52, y + h * 0.7]], coat, { w: 2.8, heavy: 1.2, seed });
    for (let k = 0; k < 4; k++) { const nx = x + wd * (-0.33 + k * 0.22); K.sh([[nx - 16, y + h], [nx - 14, y + h * 0.55], [nx, y + h * 0.4], [nx + 14, y + h * 0.55], [nx + 16, y + h]], BONE, { w: 1.8, seed: hash(seed, k), heavy: 0.5 }); }
    if (swing > 0.3) K.sh(ellipsePts(x, y + h + 4, wd * 0.42, 10 * swing, 14), shade(coat, 0.6), { w: 2, seed: hash(seed, 'sole') });
    return;
  }
  if (feather) { const fp = K.sh([[x - wd * 0.42, y - 30], [x + wd * 0.42, y - 30], [x + wd * 0.5, y + 4], [x + wd * 0.2, y - 2], [x, y + 8], [x - wd * 0.2, y - 2], [x - wd * 0.5, y + 4]], feather, { w: 2, seed: hash(seed, 'fe') });
    hairStrokes(K.ctx, fp, [x - wd / 2, y - 32, wd, 40], { n: Math.round(8 * K.dk), len: 20, dir: Math.PI / 2, seed: hash(seed, 'feh'), width: 0.9 }); }
  K.sh([[x - wd * 0.36, y], [x + wd * 0.36, y], [x + wd * 0.5, y + h, 'c'], [x - wd * 0.5, y + h, 'c']], col, { w: 2.6, heavy: 1.2, seed });
  if (kind === 'ox') K.ln([[x, y + h * 0.3], [x, y + h]], { w: 1.6, seed: hash(seed, 'cl'), color: shade(col, 1.9) });
  if (swing > 0.35) { K.sh([[x - wd * 0.44, y + h * 0.75], [x + wd * 0.44, y + h * 0.75], [x + wd * 0.38, y + h + 10 * swing], [x - wd * 0.38, y + h + 10 * swing]], '#140e1c', { w: 1.8, seed: hash(seed, 'sole') });
    K.ln([[x - wd * 0.2, y + h + 2], [x, y + h - 10], [x + wd * 0.2, y + h + 2]], { w: 1.4, seed: hash(seed, 'frog'), color: shade(col, 2.2) }); }
  else K.ln([[x - wd * 0.4, y + h * 0.3], [x + wd * 0.42, y + h * 0.3]], { w: 1.2, seed: hash(seed, 'rg'), color: shade(col, 1.9), taper: 0.4 });
}

// ======================================================================================================
// ELEPHANT
// ======================================================================================================
export function drawElephant(ctx, spec = {}, pose = {}, seed = 1) {
  return (pose.view === 'front' ? elephantFront : elephantSide)(ctx, spec, pose, seed);
}
const ELE = { coat: '#8d8ca6', coatDark: '#646580' };
function elephantSide(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), R = RIGS.elephant, walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, gait = pose.gait || 'walk';
  const coat = spec.coat || ELE.coat, cd = spec.coatDark || ELE.coatDark, hp = pose.head || {}, ink2 = shade(coat, 0.45);
  const bob = A * R.bob * Math.cos(2 * TAU * w), nod = A * R.nod * Math.sin(2 * TAU * (w - 0.08));
  const legs = legsFor(R, w, gait, bob, walking);
  for (const lg of legs.filter((l) => l.far)) sideLeg(K, R, 'elephant', lg, shade(coat, 0.8), null, shade(coat, 0.8));
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(0, bob);
  tailMass(K, [-340, -640], [[90, -0.25], [90, -0.12], [70, -0.05]], null, w, A * 0.1, coat, K.S('tail'), { thin: true, w: 11 });
  const body = [[260, -700], [110, -775], [-60, -768], [-210, -735], [-322, -660], [-356, -548], [-340, -440], [-272, -372], [-130, -334], [60, -330], [210, -356], [312, -430], [336, -560], [318, -660]];
  const bp = K.sh(body, coat, { w: 3.6, heavy: 1.3, seed: K.S('body'), gaps: 0.25 });
  inside(K, bp, [[-380, -420], [-150, -390], [60, -380], [340, -420], [340, -300], [-380, -300]], cd);
  hide(K, bp, [-340, -760, 660, 420], 34, { seed: K.S('hide'), len: 26 });
  for (const [x0, k] of [[-250, 0], [-205, 1], [160, 2], [205, 3]]) K.ln([[x0, -720 + k * 6], [x0 - 14, -600], [x0 - 4, -470]], { w: 1.8, seed: K.S('fold', k), taper: 0.4 }); // skin folds at hip/shoulder
  K.clip(bp, () => wrinkles(K.ctx, [-260, -460, 480, 90], { rows: 3, seed: K.S('bw'), width: 1.2, dash: [0.15, 0.35], density: 0.7 }));
  const out = { kind: 'elephant', gait, head: [430, -650 + bob], top: -810 + bob, saddle: null, hitch: null };
  if (spec.howdah || spec.rider) out.saddle = [-30, -800 + bob], howdahSide(K, spec, out, ctx2, bob);
  ctx2.restore();
  const bodyB = bp.map((p) => [p[0], p[1] + bob]);
  for (const lg of legs.filter((l) => !l.far)) sideLeg(K, R, 'elephant', lg, coat, null, coat, null, bodyB);
  // head: far tusk, ear, dome, trunk, near tusk, eye
  ctx2.save(); ctx2.translate(0, bob); const pv = [300, -600]; ctx2.translate(pv[0], pv[1]); ctx2.rotate(nod); ctx2.translate(-pv[0], -pv[1]);
  if (spec.tusks !== false) tusk(K, [450, -505], -8, 0.9, K.S('tk2'), true);
  const hd = [[250, -700], [300, -770], [372, -812], [444, -790], [490, -720], [505, -630], [498, -560], [470, -500], [420, -478], [370, -486], [300, -520], [250, -580]];
  const hpoly = K.sh(hd, coat, { w: 3.4, heavy: 1.2, seed: K.S('head'), gaps: 0.25 });
  hide(K, hpoly, [260, -800, 240, 300], 12, { seed: K.S('hh') });
  K.clip(hpoly, () => wrinkles(K.ctx, [330, -790, 150, 70], { rows: 3, seed: K.S('fw'), width: 1.2, dash: [0.25, 0.55], curve: 0.25 }));
  // trunk: chain with follow-through swing (closed form, lag per segment)
  { const segs = 6, pts = [[472, -640]]; let a = Math.PI / 2 - 0.12;
    for (let k = 0; k < segs; k++) { a += (k >= 4 ? -0.32 : 0.02) + A * 0.07 * Math.sin(TAU * (w - 0.1 - k * 0.06)); const p = pts[k]; pts.push([p[0] + Math.cos(a) * (k ? 72 : 90), p[1] + Math.sin(a) * (k ? 72 : 90)]); }
    const wd = [130, 104, 88, 74, 62, 52, 44];
    const tb = limb(K, pts, wd, coat, K.S('trunk'), { from: 1, w: 3.2 });
    for (let i = 5; i < 26; i++) { const u = i / 26, f = u * segs, k = Math.floor(f), t = f - k, p = mix(pts[k], pts[Math.min(segs, k + 1)], t), L = mix(tb.Lp[k], tb.Lp[Math.min(segs, k + 1)], t), Rr = mix(tb.Rp[k], tb.Rp[Math.min(segs, k + 1)], t);
      const a0 = mix(L, p, 0.12), b0 = mix(Rr, p, 0.35 + (i % 3) * 0.1); K.ln([a0, [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2 + 4], b0], { w: 1.3, seed: K.S('ring', i), taper: 0.5 }); }
    const e = pts[segs]; K.sh(ellipsePts(e[0] + 6, e[1] + 6, 22, 14, 12, a), cd, { w: 2.2, seed: K.S('tip') }); K.sh(ellipsePts(e[0] + 8, e[1] + 8, 8, 5, 10, a), '#1d1426', { line: false }); }
  if (spec.tusks !== false) tusk(K, [462, -500], 0, 1, K.S('tk1'), false);
  K.ln([[420, -490], [454, -488], [470, -500]], { w: 2, seed: K.S('lip'), taper: 0.3 });
  // ear (lags the walk): big flap with an inner fold and a rolled top edge
  { const ea = A * 0.06 * Math.sin(TAU * (w - 0.14)), ec = [300, -720];
    const ep = [[312, -760], [230, -800], [140, -770], [96, -680], [92, -560], [124, -460], [176, -404], [224, -420], [262, -480], [300, -560]].map((p) => rot(p, ea, ec));
    const epo = K.sh(ep, shade(coat, 1.04), { w: 3.2, heavy: 1.2, seed: K.S('ear'), gaps: 0.2 });
    K.clip(epo, () => K.fill([[312, -762], [230, -802], [140, -772], [96, -680], [118, -680], [150, -742], [232, -770], [300, -740]].map((p) => rot(p, ea, ec)), shade(coat, 0.82)));
    K.ln([[150, -744], [120, -660], [126, -540], [170, -460]].map((p) => rot(p, ea, ec)), { w: 2.2, seed: K.S('earf'), taper: 0.3 });
    hide(K, epo, [100, -780, 200, 360], 12, { seed: K.S('eh'), len: 18 });
    for (let k = 0; k < 3; k++) K.ln([[250 - k * 30, -700 + k * 40], [220 - k * 26, -600 + k * 20], [230 - k * 20, -500 + k * 10]].map((p) => rot(p, ea, ec)), { w: 1.3, seed: K.S('earv', k), taper: 0.5 }); }
  // small deep-set eye with heavy lid + crow's feet
  drawEye(K.ctx, 416, -650, 13, 8, { lid: hp.lid ?? 0.55, look: hp.look || [0.3, 0.1], skin: coat, seed: K.S('eye'), sclera: P.lilacSclera });
  K.ln([[392, -672], [418, -682], [444, -668]], { w: 4.4, heavy: 0.5, seed: K.S('brow'), taper: 0.5 });
  for (let k = 0; k < 3; k++) K.ln([[440, -654 + k * 8], [458, -660 + k * 12]], { w: 1.2, seed: K.S('crow', k), taper: 0.5 });
  K.ln([[396, -636], [418, -630], [438, -638]], { w: 1.2, seed: K.S('bag'), taper: 0.5 });
  ctx2.restore();
  const res = anchorsOut(K, R, legs, out); ctx.restore(); return res;
}
function tusk(K, root, dy, sc, seed, far) {
  const p = [[root[0] - 12 * sc, root[1] + dy], [root[0] + 30 * sc, root[1] + 34 * sc + dy], [root[0] + 92 * sc, root[1] + 42 * sc + dy], [root[0] + 140 * sc, root[1] + 10 * sc + dy, 'c'], [root[0] + 92 * sc, root[1] + 22 * sc + dy], [root[0] + 36 * sc, root[1] + 12 * sc + dy], [root[0] + 6 * sc, root[1] - 12 * sc + dy]];
  K.sh(p, far ? shade(BONE, 0.82) : BONE, { w: 2.6, heavy: 1.1, seed });
  if (!far) { K.ln([[root[0] + 50 * sc, root[1] + 28 * sc + dy], [root[0] + 104 * sc, root[1] + 26 * sc + dy]], { w: 1.2, seed: hash(seed, 'g'), color: shade(BONE, 0.6), taper: 0.5 }); }
}
function howdahSide(K, spec, out, ctx2, bob) {
  const h = spec.howdah || {}, c = h.color || P.redOrange, tr = h.trim || P.mustard, cn = h.canopy || P.teal;
  // caparison cloth draped over the back, trim border and tassels
  const cap = K.sh([[-170, -748], [-40, -778], [110, -780], [180, -748], [190, -600], [150, -560], [-150, -556], [-196, -600]], shade(c, 0.85), { w: 2.8, seed: K.S('cap') });
  K.clip(cap, () => K.fill([[-220, -610], [220, -620], [220, -540], [-220, -540]], tr));
  K.ln([[-196, -606], [190, -614]], { w: 1.6, seed: K.S('capl') });
  for (let k = 0; k < 7; k++) { const x0 = -150 + k * 50; K.sh([[x0 - 7, -560], [x0 + 7, -560], [x0 + 9, -528], [x0, -520], [x0 - 9, -528]], tr, { w: 1.4, seed: K.S('tas', k) }); }
  for (let k = 0; k < 4; k++) K.ln([[-120 + k * 80, -760], [-126 + k * 82, -620]], { w: 1.3, color: shade(c, 0.6), seed: K.S('capf', k), taper: 0.5 });
  // box: back panel (inside), rider, near panel, posts, canopy
  K.sh([[-150, -900], [100, -900], [100, -790], [-150, -790]], shade(c, 0.55), { w: 2.4, seed: K.S('boxb') });
  if (spec.rider) { ctx2.restore(); K.call(spec.rider, { x: K.W(out.saddle)[0], y: K.W(out.saddle)[1], s: K.s, dir: K.dir, view: 'side' }, K.W([0, -846 + bob])[1]); ctx2.save(); ctx2.translate(0, bob); }
  for (const x0 of [-150, 100]) K.sh([[x0 - 9, -1040], [x0 + 9, -1040], [x0 + 9, -800], [x0 - 9, -800]], tr, { w: 2, seed: K.S('post', x0) });
  const bx = K.sh([[-166, -880], [116, -880], [116, -776], [-166, -776]], c, { w: 2.8, heavy: 1.1, seed: K.S('box') });
  K.clip(bx, () => { K.fill([[-170, -880], [120, -880], [120, -862], [-170, -862]], tr); K.fill([[-170, -794], [120, -794], [120, -776], [-170, -776]], tr); });
  for (let k = 0; k < 4; k++) { const x0 = -140 + k * 68; K.sh(ellipsePts(x0 + 24, -828, 16, 13, 12), tr, { w: 1.6, seed: K.S('med', k) }); }
  const cp = K.sh([[-200, -1040], [-110, -1100], [-30, -1124], [60, -1100], [150, -1040], [130, -1030], [-180, -1030]], cn, { w: 2.8, heavy: 1.1, seed: K.S('can') });
  for (let k = 0; k < 9; k++) { const x0 = -190 + k * 38; K.sh([[x0, -1034], [x0 + 38, -1034], [x0 + 19, -1006]], tr, { w: 1.4, seed: K.S('scal', k) }); }
  K.clip(cp, () => { for (let k = 0; k < 4; k++) K.ln([[-30, -1122], [-170 + k * 100, -1036]], { w: 1.3, seed: K.S('cr', k), color: shade(cn, 0.6) }); });
  K.sh(ellipsePts(-30, -1132, 12, 12, 10), P.gold, { w: 1.8, seed: K.S('fin') });
  out.top = -1144 + bob;
}
function elephantFront(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, g = GAITS[pose.gait || 'walk'];
  const coat = spec.coat || ELE.coat, cd = spec.coatDark || ELE.coatDark, hp = pose.head || {};
  const bob = A * 6 * Math.cos(2 * TAU * w), sway = A * 9 * Math.sin(TAU * w), feet = [];
  frontLegPair(K, 'H', { x: 160, top: -470, knee: -240, ground: -40, sc: 0.85, w: [190, 150, 140, 136] }, w, g, A, shade(coat, 0.8), null, 'elephant', feet, sway);
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(sway, bob);
  const bar = K.sh(ellipsePts(0, -580, 290, 220, 20), shade(coat, 0.9), { w: 3.2, seed: K.S('bar') });
  inside(K, bar, [[-320, -460], [320, -460], [320, -300], [-320, -300]], cd);
  hide(K, bar, [-280, -790, 560, 440], 18, { seed: K.S('bh') });
  const out = { saddle: [0, -800 + bob], top: -820 };
  if (spec.howdah || spec.rider) { const h = spec.howdah || {}, c = h.color || P.redOrange, tr = h.trim || P.mustard, cn = h.canopy || P.teal;
    K.sh([[-130, -920], [130, -920], [130, -800], [-130, -800]], shade(c, 0.55), { w: 2.4, seed: K.S('fbb') });
    if (spec.rider) { ctx2.restore(); K.call(spec.rider, { x: K.W([sway, -800 + bob])[0], y: K.W([sway, -800 + bob])[1], s: K.s, dir: K.dir, view: 'front' }, K.W([0, -866 + bob])[1]); ctx2.save(); ctx2.translate(sway, bob); }
    for (const x0 of [-140, 140]) K.sh([[x0 - 9, -1060], [x0 + 9, -1060], [x0 + 9, -820], [x0 - 9, -820]], tr, { w: 2, seed: K.S('fp', x0) });
    const bx = K.sh([[-150, -880], [150, -880], [150, -790], [-150, -790]], c, { w: 2.8, seed: K.S('fbx') });
    K.clip(bx, () => { K.fill([[-160, -880], [160, -880], [160, -864], [-160, -864]], tr); });
    for (let k = 0; k < 3; k++) K.sh(ellipsePts(-90 + k * 90, -830, 16, 12, 12), tr, { w: 1.6, seed: K.S('fmd', k) });
    K.sh([[-190, -1060], [-90, -1120], [0, -1140], [90, -1120], [190, -1060], [170, -1050], [-170, -1050]], cn, { w: 2.8, seed: K.S('fcan') });
    for (let k = 0; k < 9; k++) { const x0 = -180 + k * 40; K.sh([[x0, -1054], [x0 + 40, -1054], [x0 + 20, -1026]], tr, { w: 1.4, seed: K.S('fsc', k) }); }
    K.sh(ellipsePts(0, -1150, 12, 12, 10), P.gold, { w: 1.8, seed: K.S('ffin') }); out.top = -1160; }
  ctx2.restore();
  frontLegPair(K, 'F', { x: 128, top: -460, knee: -230, ground: 0, sc: 1, w: [176, 156, 146, 142] }, w, g, A, coat, null, 'elephant', feet, sway);
  ctx2.save(); ctx2.translate(sway * 1.1, bob);
  // ears spread (lag), head dome, eyes, tusks, trunk
  for (const sd of [-1, 1]) { const ea = A * 0.05 * Math.sin(TAU * (w - 0.14) + (sd > 0 ? Math.PI : 0)), c0 = [sd * 160, -640];
    const ep = [[sd * 150, -770], [sd * 262, -812], [sd * 372, -768], [sd * 424, -650], [sd * 404, -510], [sd * 334, -404], [sd * 244, -392], [sd * 176, -452], [sd * 150, -560]].map((p) => rot(p, ea * sd, c0));
    const epo = K.sh(ep, shade(coat, 1.04), { w: 3.2, heavy: 1.2, seed: K.S('fear', sd), gaps: 0.2 });
    K.ln([[sd * 260, -790], [sd * 360, -740], [sd * 390, -620], [sd * 350, -470], [sd * 270, -420]].map((p) => rot(p, ea * sd, c0)), { w: 2.2, seed: K.S('fearf', sd), taper: 0.3 });
    hide(K, epo, [sd > 0 ? 150 : -430, -810, 280, 420], 12, { seed: K.S('feh', sd), len: 18 }); }
  const hd = [[-176, -640], [-162, -762], [-96, -830], [-24, -818], [0, -804], [24, -818], [96, -830], [162, -762], [176, -640], [146, -548], [90, -488], [-90, -488], [-146, -548]];
  const hpoly = K.sh(hd, coat, { w: 3.4, heavy: 1.2, seed: K.S('fhead'), gaps: 0.25 });
  K.clip(hpoly, () => wrinkles(K.ctx, [-110, -800, 220, 90], { rows: 4, seed: K.S('ffw'), width: 1.2, dash: [0.2, 0.45], curve: 0.2 }));
  hide(K, hpoly, [-170, -760, 340, 260], 12, { seed: K.S('fhh') });
  for (const sd of [-1, 1]) { drawEye(K.ctx, sd * 112, -650, 13, 8, { lid: hp.lid ?? 0.55, look: [-sd * 0.2 + (hp.look?.[0] || 0) * 0.3, 0.2], skin: coat, seed: K.S('fe', sd), sclera: P.lilacSclera });
    K.ln([[sd * 88, -672], [sd * 112, -684], [sd * 138, -670]], { w: 4.4, heavy: 0.5, seed: K.S('fbr', sd), taper: 0.5 });
    for (let k = 0; k < 2; k++) K.ln([[sd * 132, -650 + k * 9], [sd * 150, -656 + k * 13]], { w: 1.2, seed: K.S('fcw', sd, k), taper: 0.5 }); }
  const tsw = A * 26 * Math.sin(TAU * (w - 0.12));
  if (spec.tusks !== false) for (const sd of [-1, 1]) K.sh([[sd * 50, -506], [sd * 92, -460], [sd * 118, -392], [sd * 112, -320, 'c'], [sd * 96, -380], [sd * 70, -440], [sd * 44, -480]], BONE, { w: 2.6, seed: K.S('ftk', sd) });
  { const pts = [[0, -600]]; for (let k = 1; k <= 6; k++) { const u = k / 6; pts.push([tsw * Math.pow(u, 1.5) + (k === 6 ? 24 : 0), -600 + u * 400 - (k === 6 ? 14 : 0)]); }
    const tb = limb(K, pts, [120, 104, 90, 76, 62, 52, 46], coat, K.S('ftr'), { from: 1, w: 3.2 });
    for (let i = 2; i < 22; i++) { const u = i / 22, y = -600 + u * 390, x = tsw * Math.pow(u, 1.5), hw = (120 - u * 74) / 2; K.ln([[x - hw * 0.8, y], [x, y + 5], [x + hw * 0.8, y]], { w: 1.3, seed: K.S('frg', i), taper: 0.5 }); }
    const e = pts[6]; K.sh(ellipsePts(e[0], e[1] + 6, 24, 16, 12), cd, { w: 2.2, seed: K.S('ftip') }); K.sh(ellipsePts(e[0] - 7, e[1] + 6, 5, 6, 8), '#1d1426', { line: false }); K.sh(ellipsePts(e[0] + 7, e[1] + 6, 5, 6, 8), '#1d1426', { line: false }); }
  ctx2.restore();
  const res = { saddle: K.W([sway, out.saddle[1]]), head: K.W([sway, -650 + bob]), feet, hitch: null, top: K.y + out.top * K.s, stride: strideOf('elephant', pose.gait || 'walk') * K.s };
  ctx.restore(); return res;
}

// ======================================================================================================
// OX
// ======================================================================================================
export function drawOx(ctx, spec = {}, pose = {}, seed = 1) {
  return (pose.view === 'front' ? oxFront : oxSide)(ctx, spec, pose, seed);
}
function oxSide(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), R = RIGS.ox, walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, gait = pose.gait || 'walk';
  const coat = spec.coat || P.ochre, cd = spec.coatDark || '#7a5a6e', hoofC = spec.hoof || HOOF, hp = pose.head || {};
  const bob = A * R.bob * Math.cos(2 * TAU * w), nod = A * R.nod * Math.sin(2 * TAU * (w - 0.06));
  const legs = legsFor(R, w, gait, bob, walking);
  for (const lg of legs.filter((l) => l.far)) sideLeg(K, R, 'ox', lg, shade(coat, 0.8), shade(hoofC, 0.85), coat);
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(0, bob);
  tailMass(K, [-282, -432], [[70, -0.25], [80, 0.12], [70, 0.06]], null, w, A * 0.12, coat, K.S('tail'), { thin: true });
  const body = [[200, -476], [120, -452], [-20, -432], [-150, -438], [-214, -456, 'c'], [-262, -432], [-302, -370], [-300, -300], [-252, -252], [-110, -228], [60, -226], [190, -246], [272, -262], [322, -300], [330, -380], [300, -448]];
  const bp = K.sh(body, coat, { w: 3.4, heavy: 1.25, seed: K.S('body'), gaps: 0.3 });
  inside(K, bp, [[-320, -290], [0, -262], [340, -300], [340, -200], [-320, -200]], shade(coat, 0.84));
  ticks(K, bp, { seed: K.S('btk'), every: 26, len: 16, from: 0.0, to: 0.45 });
  clusters(K, bp, [-250, -420, 500, 170], 11, { seed: K.S('bcl'), len: 16, dir: Math.PI / 2 + 0.4 });
  K.ln([[-214, -452], [-196, -400], [-212, -350]], { w: 1.8, seed: K.S('hipb'), taper: 0.4 }); // hip bone
  for (let k = 0; k < 4; k++) dashed(K.ctx, [[-10 + k * 34, -410], [6 + k * 34, -340], [-14 + k * 34, -268]], { seed: K.S('rib', k), w: 1.2, on: 0.12, off: 0.1 });
  // dewlap: loose skin fold under the neck with fold lines
  const dw = K.sh([[300, -330], [380, -380], [400, -300], [360, -246], [300, -226], [262, -262]], coat, { w: 2.6, seed: K.S('dew'), gaps: 0.2 });
  for (let k = 0; k < 3; k++) K.ln([[330 + k * 16, -330 + k * 6], [320 + k * 14, -280], [300 + k * 10, -240]], { w: 1.3, seed: K.S('dwf', k), taper: 0.5 });
  const out = { kind: 'ox', gait, head: [420, -360 + bob], top: -560 + bob, saddle: [-40, -440 + bob], hitch: null };
  ctx2.restore();
  const bodyB = bp.map((p) => [p[0], p[1] + bob]);
  for (const lg of legs.filter((l) => !l.far)) sideLeg(K, R, 'ox', lg, coat, hoofC, coat, null, bodyB);
  ctx2.save(); ctx2.translate(0, bob); const pv = [320, -420]; ctx2.translate(pv[0], pv[1]); ctx2.rotate(nod); ctx2.translate(-pv[0], -pv[1]);
  // thick neck (fill only), head pitched down
  K.sh([[200, -478], [300, -470], [380, -450], [392, -380], [330, -330], [260, -330]], coat, { line: false });
  K.ln([[210, -478], [300, -472], [372, -452]], { w: 3.4, heavy: 1.2, seed: K.S('crest') });
  ctx2.save(); ctx2.translate(380, -446); const th = 1.22 + (hp.pitch || 0); ctx2.rotate(th);
  if (spec.horns !== false) oxHorn(K, th, [-4, -34], 0.8, true);
  const hd = [[-26, 24], [-14, -32], [40, -46], [110, -40], [170, -36], [196, -10], [196, 36], [170, 56], [120, 54], [60, 70], [10, 66]];
  const hpoly = K.sh(hd, coat, { w: 3, heavy: 1.2, seed: K.S('head') });
  inside(K, hpoly, [[138, -60], [230, -60], [230, 80], [130, 80], [122, 20]], cd);
  K.sh([[166, -6], [182, -14], [188, 2], [176, 12]], '#1d1426', { w: 1.6, seed: K.S('nos') });
  K.ln([[192, 30], [160, 38], [132, 34]], { w: 2.2, seed: K.S('mth'), taper: 0.3 });
  clusters(K, hpoly, [-10, -40, 120, 100], 5, { seed: K.S('hcl'), len: 12, dir: 0.3 });
  K.ln([[10, 10], [60, 30], [90, 56]], { w: 2, seed: K.S('jaw'), taper: 0.4 });
  drawEye(K.ctx, 56, -10, 16, 10, { lid: hp.lid ?? 0.55, look: hp.look || [0.3, 0.1], skin: coat, seed: K.S('eye'), sclera: P.lilacSclera });
  K.ln([[30, -28], [58, -36], [86, -26]], { w: 5, heavy: 0.6, seed: K.S('brow'), taper: 0.5 });
  { const up = [-Math.sin(th), -Math.cos(th)]; const b = [10, 0]; const back = [-Math.cos(th), Math.sin(th)];
    const tip = [b[0] + back[0] * 70 + up[0] * 10, b[1] + back[1] * 70 + up[1] * 10];
    K.sh([[b[0] + up[0] * 18, b[1] + up[1] * 18], [mix(b, tip, 0.5)[0] + up[0] * 20, mix(b, tip, 0.5)[1] + up[1] * 20], tip, [mix(b, tip, 0.5)[0] - up[0] * 14, mix(b, tip, 0.5)[1] - up[1] * 14], [b[0] - up[0] * 14, b[1] - up[1] * 14]], coat, { w: 2.4, seed: K.S('ear') }); }
  if (spec.horns !== false) oxHorn(K, th, [6, -40], 1, false);
  // curly forehead tuft
  const ft = K.sh([[-4, -40], [30, -50], [60, -40], [56, -20], [34, -26], [20, -14], [6, -24]], shade(coat, 0.75), { w: 2, seed: K.S('tuft') });
  hairStrokes(K.ctx, ft, [-6, -52, 70, 40], { n: Math.round(8 * K.dk), len: 18, dir: 0.4, curl: 1.2, seed: K.S('tfh'), width: 0.9 });
  ctx2.restore();
  if (spec.harness) { const hc = spec.harness.color || P.brown, tr = spec.harness.trim || P.mustard; // yoke beam end-on (it runs across, into the screen) + oxbow
    K.ln([[318, -474], [300, -420], [322, -366], [356, -392], [362, -456]], { w: 5, seed: K.S('bow'), color: tr, taper: 0.05 });
    K.sh([[258, -528], [342, -536], [352, -496], [264, -488]], shade(hc, 0.7), { w: 2.4, seed: K.S('yokeS') });
    const yk = K.sh([[300, -534], [356, -540], [372, -520], [366, -492], [312, -486], [296, -506]], hc, { w: 2.8, heavy: 1.2, seed: K.S('yoke') });
    for (let k = 0; k < 3; k++) K.sh(ellipsePts(336, -514, 8 + k * 9, 6 + k * 7, 14), null, { w: 1.1, color: shade(hc, 0.55), seed: K.S('yr', k) });
    out.hitch = [330, -390 + bob]; }
  ctx2.restore();
  const res = anchorsOut(K, R, legs, out); ctx.restore(); return res;
}
function oxHorn(K, th, b, sc, far) {
  const up = [-Math.sin(th), -Math.cos(th)], fw = [Math.cos(th), -Math.sin(th)]; // screen forward (+x) in head frame
  const P1 = [b[0] + (up[0] * 40 + fw[0] * 30) * sc, b[1] + (up[1] * 40 + fw[1] * 30) * sc], P2 = [b[0] + (up[0] * 92 + fw[0] * 60) * sc, b[1] + (up[1] * 92 + fw[1] * 60) * sc], T = [b[0] + (up[0] * 120 + fw[0] * 40) * sc, b[1] + (up[1] * 120 + fw[1] * 40) * sc];
  const n = (p, k) => [p[0] - fw[0] * k, p[1] - fw[1] * k];
  K.sh([n(b, -16 * sc), n(P1, -12 * sc), n(P2, -7 * sc), [T[0], T[1], 'c'], n(P2, 7 * sc), n(P1, 13 * sc), n(b, 18 * sc)], far ? shade(BONE, 0.8) : BONE, { w: 2.4, seed: K.S('horn', far ? 1 : 0) });
  K.sh([n(P2, -6 * sc), [T[0], T[1], 'c'], n(P2, 6 * sc)], '#2b2436', { w: 1.6, seed: K.S('hornt', far ? 1 : 0) });
  for (let k = 0; k < 3; k++) { const q = mix(b, P1, 0.3 + k * 0.25); K.ln([n(q, -12 * sc), n(q, 12 * sc)], { w: 1.1, seed: K.S('hr', k, far ? 1 : 0), color: shade(BONE, 0.6) }); }
}
function oxFront(ctx, spec, pose, seed) {
  const K = mk(ctx, pose, seed), walking = pose.walk != null, w = walking ? pose.walk : 0, A = walking ? 1 : 0, g = GAITS[pose.gait || 'walk'];
  const coat = spec.coat || P.ochre, cd = spec.coatDark || '#7a5a6e', hoofC = spec.hoof || HOOF, hp = pose.head || {};
  const bob = A * 4 * Math.cos(2 * TAU * w), sway = A * 7 * Math.sin(TAU * w), feet = [];
  frontLegPair(K, 'H', { x: 100, top: -330, knee: -170, ground: -30, sc: 0.84, w: [118, 86, 64, 52] }, w, g, A, shade(coat, 0.8), hoofC, 'ox', feet, sway);
  const ctx2 = K.ctx; ctx2.save(); ctx2.translate(sway, bob);
  K.sh(ellipsePts(0, -360, 186, 128, 18), shade(coat, 0.92), { w: 3, seed: K.S('bar') });
  const ch = K.sh([[-140, -470], [-160, -390], [-140, -300], [-90, -260], [0, -250], [90, -260], [140, -300], [160, -390], [140, -470], [0, -500]], coat, { w: 3.2, heavy: 1.2, seed: K.S('chest') });
  clusters(K, ch, [-140, -470, 280, 200], 7, { seed: K.S('ccl'), len: 14, dir: Math.PI / 2 });
  ctx2.restore();
  frontLegPair(K, 'F', { x: 82, top: -280, knee: -150, ground: 0, sc: 1, w: [104, 74, 62, 52] }, w, g, A, coat, hoofC, 'ox', feet, sway);
  ctx2.save(); ctx2.translate(sway * 1.1, bob);
  if (spec.harness) { const hc = spec.harness.color || P.brown; const yk = K.sh([[-280, -486], [280, -486], [286, -446], [-286, -446]], hc, { w: 2.6, heavy: 1.2, seed: K.S('fyoke') });
    for (let k = 0; k < 4; k++) K.ln([[-270, -478 + k * 8], [270, -478 + k * 8]], { w: 1.1, color: shade(hc, 0.6), seed: K.S('fyg', k), gaps: 0.4 }); }
  const dw = K.sh([[-40, -400], [40, -400], [46, -300], [20, -230], [-20, -230], [-46, -300]], coat, { w: 2.4, seed: K.S('fdew') });
  for (let k = 0; k < 3; k++) K.ln([[-20 + k * 20, -380], [-14 + k * 14, -300], [-8 + k * 8, -240]], { w: 1.3, seed: K.S('fdf', k), taper: 0.5 });
  if (spec.horns !== false) for (const sd of [-1, 1]) K.sh([[sd * 56, -540], [sd * 130, -560], [sd * 190, -600], [sd * 212, -660, 'c'], [sd * 176, -620], [sd * 120, -588], [sd * 58, -576]], BONE, { w: 2.4, seed: K.S('fhorn', sd) });
  for (const sd of [-1, 1]) K.sh([[sd * 64, -500], [sd * 120, -506], [sd * 150, -486], [sd * 118, -470], [sd * 66, -476]], coat, { w: 2.2, seed: K.S('fear', sd) });
  const hd = [[-70, -556], [-74, -470], [-56, -390], [-62, -330], [-44, -300], [0, -292], [44, -300], [62, -330], [56, -390], [74, -470], [70, -556], [0, -566]];
  const hpoly = K.sh(hd, coat, { w: 3, heavy: 1.1, seed: K.S('fhead') });
  inside(K, hpoly, [[-80, -400], [80, -400], [80, -280], [-80, -280]], cd);
  for (const sd of [-1, 1]) { K.sh([[sd * 18, -344], [sd * 36, -352], [sd * 40, -330], [sd * 24, -324]], '#1d1426', { w: 1.6, seed: K.S('fn', sd) });
    drawEye(K.ctx, sd * 54, -470, 13, 9, { lid: hp.lid ?? 0.55, look: [sd * 0.3, 0.1], skin: coat, seed: K.S('fe', sd), sclera: P.lilacSclera });
    K.ln([[sd * 34, -492], [sd * 56, -500], [sd * 76, -488]], { w: 4.6, heavy: 0.6, seed: K.S('fbr', sd), taper: 0.5 }); }
  const ft = K.sh([[-50, -566], [0, -580], [50, -566], [40, -530], [14, -520], [0, -536], [-14, -520], [-40, -530]], shade(coat, 0.75), { w: 2, seed: K.S('ftuft') });
  hairStrokes(K.ctx, ft, [-50, -580, 100, 60], { n: Math.round(10 * K.dk), len: 18, curl: 1.2, dir: Math.PI / 2, seed: K.S('ftfh'), width: 0.9 });
  K.ln([[-34, -306], [0, -300], [34, -306]], { w: 2, seed: K.S('fm'), taper: 0.3 });
  ctx2.restore();
  const res = { saddle: K.W([sway, -480 + bob]), head: K.W([sway, -430 + bob]), feet, hitch: spec.harness ? K.W([0, -466]) : null, top: K.y - 660 * K.s, stride: strideOf('ox', pose.gait || 'walk') * K.s };
  ctx.restore(); return res;
}

// ======================================================================================================
// WAGON (side view). Wheels turn on 1s with pose.roll (distance rolled, world px), so pass the CONTINUOUS
// distance while the animals walk on 2s. spec: { color (planks), wheel, rails: bool, load?: (ctx, {x, y (bed top),
// w, s, dir}) => {} drawn on the bed between the back and the near side board, tongue: bool } ;
// pose: { x, y (ground under the bed centre), s, dir, roll, hitch?: [x, y] caller coords (tongue end) }
// ======================================================================================================
export function drawWagon(ctx, spec = {}, pose = {}, seed = 1) {
  const K = mk(ctx, pose, seed), wood = spec.color || '#9a5a3c', wd = shade(wood, 0.62), wheelC = spec.wheel || '#b07a48', roll = (pose.roll || 0) / K.s;
  const W0 = [[-150, 122], [160, 104]]; // [x, r] rear, front
  for (const [x0, r] of W0) wheel(K, x0 + 18, -r - 4, r * 0.97, roll / r, shade(wheelC, 0.75), K.S('wf', x0), true);
  // bed: back inner board (darker), load, near boards with grain, iron straps
  K.sh([[-246, -330], [250, -330], [250, -250], [-246, -250]], shade(wood, 0.55), { w: 2.4, seed: K.S('bk') });
  if (spec.load) K.call(spec.load, { x: K.W([0, -250])[0], y: K.W([0, -250])[1], w: 480 * K.s, s: K.s, dir: K.dir });
  const bed = K.sh([[-256, -262], [262, -262], [258, -176], [-252, -176]], wood, { w: 3, heavy: 1.2, seed: K.S('bed') });
  K.clip(bed, () => { const r = mulberry32(K.S('grain')); for (let p = 0; p < 2; p++) { K.ln([[-256, -219 + p * 0], [262, -219]], { w: 2.4, seed: K.S('pj', p) });
    for (let k = 0; k < 5; k++) { const y0 = -258 + p * 43 + 6 + k * 7 + r() * 3; K.ln([[-250 + r() * 30, y0], [0, y0 + (r() - 0.5) * 4], [250 - r() * 40, y0 + (r() - 0.5) * 3]], { w: 1.1, color: wd, seed: K.S('gr', p, k), taper: 0.3, gaps: 0.3 }); }
    for (let q = 0; q < 2; q++) { const kx = -200 + r() * 400, ky = -250 + p * 43 + 12 + r() * 18; K.sh(ellipsePts(kx, ky, 12, 5, 10), null, { w: 1.2, color: wd, seed: K.S('kn', p, q) }); } } });
  if (spec.rails !== false) { for (const x0 of [-240, -120, 0, 120, 244]) K.sh([[x0 - 9, -350], [x0 + 9, -350], [x0 + 9, -262], [x0 - 9, -262]], wood, { w: 2.2, seed: K.S('post', x0) });
    K.sh([[-256, -356], [262, -356], [262, -334], [-256, -334]], wood, { w: 2.4, seed: K.S('rail') });
    K.ln([[-250, -345], [256, -345]], { w: 1.1, color: wd, seed: K.S('rg'), gaps: 0.3 }); }
  for (const x0 of [-180, 180]) { K.sh([[x0 - 10, -262], [x0 + 10, -262], [x0 + 10, -176], [x0 - 10, -176]], P.slate, { w: 2, seed: K.S('strap', x0) }); for (const yy of [-246, -192]) { K.ctx.fillStyle = INK; K.ctx.beginPath(); K.ctx.arc(x0, yy, 3.2, 0, TAU); K.ctx.fill(); } }
  // axles / undercarriage
  K.sh([[-200, -180], [200, -180], [200, -160], [-200, -160]], wd, { w: 2, seed: K.S('axle') });
  // tongue to the hitch
  let hitch = [520, -250];
  if (pose.hitch) hitch = [(pose.hitch[0] - K.x) / K.s * K.dir, (pose.hitch[1] - K.y) / K.s];
  if (spec.tongue !== false) { const a = [250, -196]; K.ln([a, mix(a, hitch, 0.5), hitch], { w: 9, color: wood, seed: K.S('tng'), taper: 0.02 }); K.ln([[a[0], a[1] - 5], [hitch[0], hitch[1] - 5]], { w: 1.4, seed: K.S('tngi'), taper: 0.05 }); }
  for (const [x0, r] of W0) wheel(K, x0, -r, r, roll / r, wheelC, K.S('wn', x0), false);
  const res = { hitch: K.W(hitch), bed: K.W([0, -262]), wheels: W0.map(([x0, r]) => K.W([x0, -r])), top: K.y - 360 * K.s };
  ctx.restore(); return res;
}
function wheel(K, cx, cy, r, ang, col, seed, far) {
  const { ctx } = K, ir = r * 0.76, ring = (rr) => ellipsePts(cx, cy, rr, rr, 28);
  // spokes (rotate with ang), hub
  for (let k = 0; k < 10; k++) { const a = ang + k * TAU / 10, c = Math.cos(a), s = Math.sin(a), n = [-s, c];
    K.sh([[cx + c * r * 0.18 + n[0] * 7, cy + s * r * 0.18 + n[1] * 7], [cx + c * ir + n[0] * 4.5, cy + s * ir + n[1] * 4.5], [cx + c * ir - n[0] * 4.5, cy + s * ir - n[1] * 4.5], [cx + c * r * 0.18 - n[0] * 7, cy + s * r * 0.18 - n[1] * 7]], col, { w: 1.6, seed: hash(seed, 'sp', k), heavy: 0.6, poly: true }); }
  // felloe ring (annulus) + iron tyre
  ctx.save(); ctx.fillStyle = col; const p = new Path2D(pathFrom(ring(r * 0.92))); p.addPath(pathFrom(ring(ir).reverse())); ctx.fill(p, 'evenodd'); ctx.restore();
  ctx.save(); ctx.fillStyle = far ? '#2b2436' : P.slateDark; const q = new Path2D(pathFrom(ring(r))); q.addPath(pathFrom(ring(r * 0.92).reverse())); ctx.fill(q, 'evenodd'); ctx.restore();
  inkLine(ctx, smooth(ring(r), true), { closed: true, w: 2.8, heavy: 1.2, seed: hash(seed, 'o'), light: K.light });
  inkLine(ctx, smooth(ring(ir), true), { closed: true, w: 2, seed: hash(seed, 'i'), light: K.light });
  if (!far) inkLine(ctx, smooth(ring(r * 0.92), true), { closed: true, w: 1.2, seed: hash(seed, 'm'), light: K.light, gaps: 0.3 });
  for (let k = 0; k < 5; k++) { const a = ang + k * TAU / 5 + 0.3, c = Math.cos(a), s = Math.sin(a); K.ln([[cx + c * ir, cy + s * ir], [cx + c * r * 0.92, cy + s * r * 0.92]], { w: 1.6, seed: hash(seed, 'j', k) });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + Math.cos(a + 0.3) * r * 0.96, cy + Math.sin(a + 0.3) * r * 0.96, 2.4, 0, TAU); ctx.fill(); }
  K.sh(ellipsePts(cx, cy, r * 0.2, r * 0.2, 14), shade(col, 0.7), { w: 2.2, seed: hash(seed, 'hub') });
  K.sh(ellipsePts(cx, cy, r * 0.08, r * 0.08, 10), P.slate, { w: 1.6, seed: hash(seed, 'nut') });
}
// hitch point (caller coords) without drawing — so a cart drawn BEFORE its animal can aim its tongue/shafts at it.
// ox: the yoke under the neck; horse: the trace end behind the rump. (Ignores the ±5-unit walk bob.)
export function hitchOf(kind, pose = {}) { const p = kind === 'ox' ? [330, -390] : [-318, -345], s = pose.s ?? 1, d = (pose.dir ?? 1) < 0 ? -1 : 1; return [(pose.x || 0) + d * s * p[0], (pose.y || 0) + s * p[1]]; }
