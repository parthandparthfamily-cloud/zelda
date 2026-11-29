// stage.js — 2.5D camera, layers with parallax + depth of field, motion blur from camera velocity, transitions.
// Every frame is a pure function of t. Camera velocity is computed in closed form by evaluating camera(t - dt).
import { ease, clamp01 } from './ease.js';
import { FPS } from './timing.js';

export const W = 1080, H = 1920;
const pool = new Map();
export function buf(name, w = W, h = H) {
  let c = pool.get(name);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; pool.set(name, c); }
  return c;
}
// Pooled buffers MUST start every use from a fully reset state (rule 5: no state carried between frames)
const clear = (c) => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.filter = 'none'; x.shadowColor = 'transparent'; x.shadowBlur = 0; x.clearRect(0, 0, c.width, c.height); return x; };

// Camera: {x,y} world centre (world = 1080x1920 design space), zoom, roll (rad), focus (depth in focus),
// aperture (blur px per unit |1/d - 1/focus|), shake none (the style never shakes).
// zoom = dolly (parallax: layer at depth d scales by zoom^(1/d)); lens = flat 2-D zoom of the whole picture (drift).
// The ref's held-shot drift is a uniform 2-D zoom (diff maps change on every edge equally) → drift uses lens.
export const cam = (o = {}) => ({ x: W / 2, y: H / 2, zoom: 1, lens: 1, roll: 0, focus: 1, aperture: 0, ...o });
export function camTransform(ctx, c, depth = 1) {
  const z = Math.pow(c.zoom, 1 / depth) * (c.lens || 1);
  const ex = W / 2 + (c.x - W / 2) / depth, ey = H / 2 + (c.y - H / 2) / depth;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, H / 2); ctx.rotate(c.roll); ctx.scale(z, z); ctx.translate(-ex, -ey);
}
export const dofBlur = (c, depth) => c.aperture * Math.abs(1 / depth - 1 / c.focus);

// Painter handed to a shot's draw(): S.layer(depth, fn, opts) composites back-to-front in call order.
export class Painter {
  constructor(ctx, camera, t) { this.ctx = ctx; this.c = camera; this.t = t; this.n = 0; }
  layer(depth, fn, o = {}) {
    const b = buf('layer'); const x = clear(b);
    camTransform(x, this.c, depth); fn(x, this.c);
    const blur = (o.blur ?? 0) + dofBlur(this.c, depth);
    if (o.rim) this.rim(b, blur, o.rim === true ? {} : o.rim);
    this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (blur > 0.4) this.ctx.filter = `blur(${blur.toFixed(2)}px)`;
    if (o.alpha != null) this.ctx.globalAlpha = o.alpha;
    if (o.op) this.ctx.globalCompositeOperation = o.op;
    this.ctx.drawImage(b, 0, 0); this.ctx.restore();
  }
  // Rim light (STYLE_GUIDE §Light): thin warm line just outside the silhouette + soft halo, drawn UNDER the layer.
  rim(b, blur, { color = '#ffc46a', width = 4.2, halo = 16, strength = 1.0 } = {}) { // ref k29/k30: bright warm outline + glow
    const t = buf('rimtint'); const x = clear(t);
    x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, W, H);
    const c = this.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = strength * 0.55;
    c.filter = `blur(${(halo + blur).toFixed(1)}px)`; c.drawImage(t, 0, 0); c.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : 'none';
    c.globalAlpha = strength;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.drawImage(t, Math.cos(a) * width, Math.sin(a) * width); }
    c.restore();
  }
  screen(fn) { this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0); fn(this.ctx); this.ctx.restore(); }
}

// ---- motion blur (closed form from camera velocity) ----
// screen velocity of the subject plane between t-dt and t; zoom rate; roll rate
function camVelocity(camAt, t, dt) {
  const a = camAt(t - dt), b = camAt(t);
  // screen displacement of the frame centre = -(world shift)*zoom
  const vx = -(b.x - a.x) * b.zoom, vy = -(b.y - a.y) * b.zoom;
  const vz = Math.log(b.zoom / a.zoom);
  return { vx, vy, vz, vr: b.roll - a.roll };
}
// Streak / radial blur applied to the composed frame. Reference (hook_loop_blur: 65% of blurred frames are inside
// transitions): linear streaks only above 2.5% H/frame (whips, fast trucks); RADIAL blur only inside zoom-through
// transitions (v.zoomBlur) — ordinary punch-ins/pull-reveals never blur, even at 10–15 %/frame (strip S07, S27).
export function motionBlur(srcCanvas, dstCtx, v) {
  const sp = Math.hypot(v.vx, v.vy), zr = Math.abs(v.vz);
  // v.transBlur: inside a transition; v.camBlur: shot opted in (fast gallery trucks). Ordinary moves never blur.
  const lin = (v.transBlur || v.camBlur) && sp > 0.025 * H ? sp * 0.9 : 0, rad = v.zoomBlur && zr > 0.04 ? zr * 0.9 : 0;
  dstCtx.save(); dstCtx.setTransform(1, 0, 0, 1, 0, 0);
  if (!lin && !rad) { dstCtx.drawImage(srcCanvas, 0, 0); dstCtx.restore(); return 0; }
  const N = Math.min(64, Math.max(8, Math.ceil(Math.max(lin, rad * H * 0.55) / 3))); // ≤3 px between samples: no stepping
  dstCtx.globalAlpha = 1; dstCtx.drawImage(srcCanvas, 0, 0); // define every pixel first: shifted copies leave edges (rule 5)
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1) - 0.5;
    dstCtx.globalAlpha = 1 / (i + 1);
    dstCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (rad) { const s = Math.exp(u * rad * (v.vz > 0 ? -1 : 1)); dstCtx.translate(W / 2, H / 2); dstCtx.scale(s, s); dstCtx.translate(-W / 2, -H / 2); }
    if (lin) dstCtx.translate(-u * lin * v.vx / sp, -u * lin * v.vy / sp);
    dstCtx.drawImage(srcCanvas, 0, 0);
  }
  dstCtx.restore();
  return lin || rad;
}

// ---- transitions (MOTION_GUIDE.md §Transitions; measured spans: whip ~9 f, zoom-through ~8 f, orbit ~6 f) ----
// A transition modifies the camera of the outgoing shot in its last `out` frames and of the incoming shot in its
// first `in` frames; the cut itself is a single frame boundary hidden inside the blur.
export const TRANSITIONS = {
  hard: { out: 0, in: 0 },
  // measured: whip out = ease-in ~6 f into streak blur; whip in = ease-out k1.9 over 10 f covering ~47% H (easing/whip_*)
  whip_h: { out: 6, in: 7, distOut: 0.9, distIn: 0.32, pushOut: 1.15 }, whip_v: { out: 5, in: 8, distOut: 0.8, distIn: 0.4 }, zoom_through: { out: 3, in: 5 },
  orbit: { out: 3, in: 3 }, fg_wipe: { out: 2, in: 2 }, dark_wipe: { out: 4, in: 2 }, action_whip: { out: 3, in: 4 },
};
export function applyTransition(c, tr, side, u, dir = 1) {
  // side 'out': u 0->1 over the last frames of the outgoing shot; side 'in': u 0->1 over the first frames
  if (!tr) return c; const k = tr.type; const o = { ...c, transBlur: true };
  const span = (side === 'out') ? ease.whipOut(u) : 1 - ease.whipIn(u);
  const sgn = side === 'out' ? 1 : -1;
  const T = TRANSITIONS[k] || {};
  const dist = side === 'out' ? (T.distOut ?? 0.6) : (T.distIn ?? 0.4);
  if (k === 'whip_h') { o.x += sgn * dir * span * H * dist / o.zoom; if (side === 'out' && T.pushOut) o.zoom *= 1 + (T.pushOut - 1) * span; }
  else if (k === 'orbit') { o.x += sgn * dir * span * W * 0.35 / o.zoom; o.roll += sgn * dir * span * 0.06; }
  else if (k === 'whip_v' || k === 'action_whip') { o.y += sgn * dir * span * H * dist / o.zoom; }
  else if (k === 'zoom_through') { o.zoom *= side === 'out' ? 1 + 1.6 * span : 1 / (1 + 0.6 * span); o.zoomBlur = true; }
  else if (k === 'dark_wipe' && side === 'in') { o.x += -dir * span * W * 0.5 / o.zoom; }
  return o;
}
