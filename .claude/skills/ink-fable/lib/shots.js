// shots.js — the SHOT_CATALOG as builders. Each returns a shot {t0,t1,camera,draw,out?,bg}. Drawing content is
// passed in as callbacks so the catalog stays topic-free. Layers: draw callbacks get (ctx, cam, lt) in world space.
//   layers: [{depth, fn(ctx, lt, info), blur?, rim?, alpha?}]  depth >1 = behind (moves less), <1 = foreground.
// IDs match SHOT_CATALOG.md.
import { keyed, frame, drift, DRIFT, rackFocus } from './camera.js';
import { ease, tween, lerp } from './ease.js';
import { FPS } from './timing.js';
import { W, H } from './stage.js';

function base(t0, t1, layers, camera, o = {}) {
  return { t0, t1, bg: o.bg || '#064ca8', out: o.out, camera, draw(S, lt, dur, info) {
    for (const L of layers) S.layer(L.depth ?? 1, (ctx, c) => L.fn(ctx, lt, { ...info, cam: c, dur }), { blur: L.blur, rim: L.rim, alpha: L.alpha, op: L.op });
    if (o.overlay) S.screen((ctx) => o.overlay(ctx, lt, dur));
  } };
}
// SC01 HELD_DRIFT — any held composition: linear push (or pull) the whole shot. Default rate = median 7.8%/s.
export const heldDrift = (t0, t1, layers, { f = frame(W / 2, H / 2, 1), rate = DRIFT.med, pan = [0, 0], ...o } = {}) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate, pan), focus: o.focus ?? 1, aperture: o.aperture ?? 0 }), o);
// SC02 PUNCH_IN — drift, then an 8-frame ease-in-out (k2.2) punch to a tighter framing that LANDS on word time `at`
export const punchIn = (t0, t1, layers, { f, to, at, frames = 8, rate = DRIFT.med, ...o }) =>
  base(t0, t1, layers, keyed([{ t: 0, f, drift: rate }, { t: at - t0, f: to, e: 'punch', frames, drift: o.after ?? DRIFT.med }]), o);
// SC03 LAND_PUSH — big push that lands on a face with ease-out k2.6 over 10–15 frames (no blur under 1.2%H/f)
export const landPush = (t0, t1, layers, { f, to, at, frames = 12, ...o }) =>
  base(t0, t1, layers, keyed([{ t: 0, f, drift: o.before ?? DRIFT.med }, { t: at - t0, f: to, e: 'land', frames, drift: o.after ?? DRIFT.med }]), o);
// SC04 PULL_REVEAL — pull back + tilt revealing the setting; ease-in-out k1.8 over 16–22 frames
export const pullReveal = (t0, t1, layers, { f, to, at, frames = 16, ...o }) =>
  base(t0, t1, layers, keyed([{ t: 0, f, drift: DRIFT.med }, { t: at - t0, f: to, e: 'move', frames, drift: o.after ?? -DRIFT.med }]), o);
// SC05 MULTI_KEY — any sequence of framings, e.g. crane out-and-back on parallel sentences
export const multiKey = (t0, t1, layers, keys, o = {}) => base(t0, t1, layers, keyed(keys), o);
// SC06 OTS_DOF — over-the-shoulder: foreground head layer at depth 0.45 blurred by aperture; subject sharp
export const ots = (t0, t1, fgLayer, layers, { f = frame(W / 2, H / 2, 1), rate = DRIFT.med, aperture = 26, ...o } = {}) =>
  base(t0, t1, [...layers, { depth: 0.45, ...fgLayer }], (lt) => ({ ...drift(f, lt, rate), focus: 1, aperture }), o);
// SC07 RACK_FOCUS — focus pulled from depth a to b at word time `at` over 6 frames, slow push continues
export const rackShot = (t0, t1, layers, { f, a = 1, b = 0.5, at, frames = 6, aperture = 22, rate = DRIFT.med, ...o }) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate), focus: rackFocus(lt, at - t0 - frames / FPS, a, b, frames), aperture }), o);
// SC08 GALLERY_TRUCK — truck sideways across a row of subjects; stops of ~20 f, moves of ~6–8 f ease-in-out
export function galleryTruck(t0, t1, layers, { stops, y = H / 2, zoom = 1, times, frames = 7, ...o }) {
  const keys = stops.map((x, i) => ({ t: i === 0 ? 0 : times[i] - t0, f: frame(x, y, zoom), e: 'move', frames, drift: DRIFT.slow }));
  return base(t0, t1, layers, keyed(keys), o);
}
// SC09 TRACK_WALK — camera travels with a walking subject (background slides); subject stays at screen x
export const trackWalk = (t0, t1, layers, { f, speed = 260, rate = DRIFT.slow, ...o }) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate, [speed, 0]), focus: 1, aperture: o.aperture ?? 0 }), o);
// SC10 LIGHT_CYCLE — held composition with slow push; lighting cycles (see light.dayLight) — drawn by caller via lt
export const lightCycle = heldDrift;
// SC11 TOP_DOWN — bird's-eye radial composition with slow rotation (roll) + push
export const topDown = (t0, t1, layers, { f = frame(W / 2, H / 2, 1), rate = DRIFT.slow, spin = 0.02, ...o } = {}) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate), roll: spin * lt, focus: 1, aperture: 0 }), o);
// SC12 CHARGE — subject approaches the lens: caller scales subject; camera pushes slightly and ends in a fg/mouth wipe
export const charge = heldDrift;
// SC13 LOW_ANGLE_POWER — low angle on a figure (caller draws foreshortened); slow push + optional punch
export const lowAngle = punchIn;
// SC14 ENDING_WALK — figure walks toward the camera; camera tracks back (subject size nearly constant) and the
// shot simply ends mid-step (no stop, no end card)
export const endingWalk = (t0, t1, layers, { f = frame(W / 2, H / 2, 1), rate = 0.02, ...o } = {}) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate), focus: 1, aperture: o.aperture ?? 0 }), o);

// fg_wipe helper (MOTION_GUIDE §3, strips T06): an out-of-focus foreground body crosses the lens and carries the cut.
// Returns a layer for the OUTGOING shot (side 'out': enters over its last `frames`) or the INCOMING shot (side 'in':
// leaves over its first `frames`). draw(ctx, x) paints the body in SCREEN space with its leading edge at x px
// (x = W: just off the right edge, x = 0: covering the frame from the left edge, x < 0: leaving). dir -1 mirrors.
export function fgWipeLayer({ side = 'out', frames = 4, blur = 16, dir = 1, draw }) {
  return { depth: 1, blur, fn: (ctx, lt, info) => {
    const fr = side === 'out' ? (info.dur - lt) * FPS : lt * FPS; // frames to the cut
    if (fr > frames + 0.01) return;
    // out: leading edge travels W → 0 accelerating (whipOut); in: it continues 0 → -1.1 W decelerating (whipIn)
    const x = side === 'out' ? W * (1 - ease.whipOut(1 - fr / frames)) : -W * 1.1 * ease.whipIn(fr / frames);
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (dir < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    draw(ctx, x);
  } };
}

// SC24 PROCESSION — a column passing (army, parade, traffic). The camera trucks sideways LINEARLY against the column
// (truck, world px/s; default −180 = toward −x while the column marches +x) plus the usual push drift, so the column
// slides across the frame faster than either alone. Draw the column with column() inside a layer; give each counted
// item of a spoken list its own framing (a key per item via multiKey, or one procession shot per item), and let the
// nearest body of the NEXT unit wipe the lens to carry the cut (a column unit on a depth ≈ 0.5 blurred layer, or
// fgWipeLayer). Timing: column speed 160–320 world px/s at s ≈ 1, units on 2s (pass q: on2), camera on 1s.
export const procession = (t0, t1, layers, { f, truck = -180, rate = DRIFT.slow, ...o }) =>
  base(t0, t1, layers, (lt) => ({ ...drift(f, lt, rate, [truck, o.rise ?? 0]), focus: o.focus ?? 1, aperture: o.aperture ?? 0 }), o);
// column: lays out a marching column. Unit i is drawn at x = from + speed·tq − dir·(sum of the spacings before it),
// with its own walk phase = phase0 + |speed|·tq / stride (stride = world px per walk cycle, e.g. anchors.stride of
// lib/animals.js, so hooves stay planted). tq = q(lt): pass q = on2 so bodies AND legs step on 2s together.
// units: [{ draw(ctx, x, phase, y), spacing = 300, stride = 240, phase = 0, y? }]. cull: [xmin, xmax] skips units
// whose x is outside (world). Draws in list order (put the leading unit last if units overlap toward the back).
// Returns [{x, phase}] per unit (plan fg wipes / framings with it).
export function column(ctx, lt, { units, speed = 200, y = 0, from = 0, q = null, cull = null } = {}) {
  const tq = q ? q(lt) : lt, dir = speed < 0 ? -1 : 1; let off = 0; const out = [];
  for (const u of units) {
    const x = from + speed * tq - dir * off; off += u.spacing ?? 300;
    const phase = (u.phase ?? 0) + Math.abs(speed) * tq / (u.stride ?? 240);
    out.push({ x, phase });
    if (cull && (x < cull[0] || x > cull[1])) continue;
    u.draw(ctx, x, phase, u.y ?? y);
  }
  return out;
}
