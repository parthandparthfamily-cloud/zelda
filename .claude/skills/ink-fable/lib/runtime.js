// runtime.js — the seek(t) runtime. window.seek(t) paints frame t on #view; window.ready resolves when fonts load.
// Render mode (?render=1): no requestAnimationFrame, no timers; preview mode (?preview=1) plays with rAF.
import { W, H, buf, cam, Painter, motionBlur, applyTransition, TRANSITIONS } from './stage.js';
import { FPS, frameOf } from './timing.js';
import { drawCaptions } from './captions.js';

export async function loadFonts(base) {
  const faces = [new FontFace('InkCaption', `url(${base}/fonts/jost-latin-700-normal.woff2)`, { weight: '700' }),
    new FontFace('InkCaption', `url(${base}/fonts/jost-latin-ext-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0100-024F, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF' })];
  for (const f of faces) document.fonts.add(await f.load());
}

// timeline: {duration, shots:[{t0,t1,camera(lt,dur)->cam, draw(S,lt,dur,info), out?:{type,dir}}], captions:[...], overlay?(ctx,t)}
export function shotAt(tl, t) { const s = tl.shots; for (let i = s.length - 1; i >= 0; i--) if (t >= s[i].t0 - 1e-6) return i; return 0; }

export function paint(ctx, tl, t) {
  const f = frameOf(t), tq = f / FPS; // quantise to the frame grid
  const i = shotAt(tl, tq), sh = tl.shots[i], prev = tl.shots[i - 1];
  const dur = sh.t1 - sh.t0;
  // camera with transitions applied (closed form, so velocity can be sampled at t - dt)
  const camAt = (tt) => {
    const lt = tt - sh.t0; let c = cam(sh.camera ? sh.camera(lt, dur) : {});
    const outT = sh.out && TRANSITIONS[sh.out.type];
    if (outT && outT.out) { const fr = (sh.t1 - tt) * FPS; if (fr <= outT.out) c = applyTransition(c, sh.out, 'out', 1 - fr / outT.out, sh.out.dir || 1); }
    const inT = prev && prev.out && TRANSITIONS[prev.out.type];
    if (inT && inT.in) { const fr = lt * FPS; if (fr < inT.in) c = applyTransition(c, prev.out, 'in', fr / inT.in, prev.out.dir || 1); }
    return c;
  };
  const c = camAt(tq);
  const comp = buf('comp'); const cx = comp.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.filter = 'none';
  cx.fillStyle = sh.bg || '#064ca8'; cx.fillRect(0, 0, W, H);
  const S = new Painter(cx, c, tq - sh.t0);
  sh.draw(S, tq - sh.t0, dur, { t: tq, shot: sh, index: i, tl });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  // velocity over half a frame (shutter 180 deg)
  // velocity over half a frame (180° shutter), never sampled across a cut: backward difference inside the shot,
  // forward difference on the first frame of a shot (so a whip's first incoming frame is blurred too)
  const h = 0.5 / FPS, back = tq - h >= sh.t0 - 1e-6;
  const a = back ? camAt(tq - h) : c, b = back ? c : camAt(tq + h);
  const za = a.zoom * (a.lens || 1), zb = b.zoom * (b.lens || 1);
  const v = { vx: -(b.x - a.x) * zb * 2, vy: -(b.y - a.y) * zb * 2, vz: Math.log(zb / za) * 2, vr: (b.roll - a.roll) * 2, zoomBlur: !!(a.zoomBlur || b.zoomBlur), transBlur: !!(a.transBlur || b.transBlur), camBlur: !!(a.blur || b.blur) };
  motionBlur(comp, ctx, v);
  if (tl.overlay) tl.overlay(ctx, tq);
  if (tl.captions && !tl.noCaptions) drawCaptions(ctx, tl.captions, tq);
}

export function install(tl, { base = '..' } = {}) {
  const view = document.getElementById('view') || Object.assign(document.body.appendChild(document.createElement('canvas')), { id: 'view' });
  view.width = W; view.height = H;
  const ctx = view.getContext('2d');
  window.TIMELINE = tl;
  window.ready = loadFonts(base).then(() => true);
  window.seek = async (t) => { await window.ready; paint(ctx, tl, t); return true; };
  const q = new URLSearchParams(location.search);
  if (q.get('preview')) { // preview only: rAF playback (never used in render mode)
    const t0 = performance.now(); const loop = () => { paint(ctx, tl, ((performance.now() - t0) / 1000) % tl.duration); requestAnimationFrame(loop); };
    window.ready.then(loop);
  }
}
