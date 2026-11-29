// ease.js — easing curves FITTED to the reference (docs: MOTION_GUIDE.md, metrics.json "easing").
// All take u in [0,1] (clamped) and return progress in [0,1]. No overshoot anywhere: the reference settles dead.
export const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
const pin = (k) => (u) => { u = clamp01(u); return Math.pow(u, k); };
const pout = (k) => (u) => { u = clamp01(u); return 1 - Math.pow(1 - u, k); };
const pinout = (k) => (u) => { u = clamp01(u); return u < 0.5 ? 0.5 * Math.pow(2 * u, k) : 1 - 0.5 * Math.pow(2 * (1 - u), k); };
export const families = { pin, pout, pinout };

export const ease = {
  linear: (u) => clamp01(u),
  drift: (u) => clamp01(u),            // held-shot camera creep: LINEAR (cam_long_push rmse .017)
  move: pinout(1.8),                    // camera between framings: pullback_reveal k1.8, tilt k1.5, punch k2.2
  punch: pinout(2.2),                   // punch-in on a key word, 8 f, no blur
  land: pout(2.6),                      // push that lands on a face: k2.5–3.0
  whipOut: pin(2.8),                    // whip departure, accelerating into streak blur
  whipIn: pout(3.2),                    // whip arrival: sharp by frame 3 (strips T01/T05); camera-fit k1.9–2.3 when a truck continues
  lift: pout(2.1),                      // character lifted / raised object (hero_pulled_up k2.1)
  reach: (u) => { // keeper_reach: ease-in-out with ~5% anticipation in the first 25%
    u = clamp01(u); const a = 0.05;
    if (u < 0.25) return -a * Math.sin((u / 0.25) * Math.PI);
    return pinout(3.0)((u - 0.25) / 0.75);
  },
  turn: pin(1.7),                       // head turn: accelerates then stops (k1.7)
  enter: pinout(3.4),                   // element entering frame on an arc (dog_head_enter k3.4)
  snap: (u) => (clamp01(u) < 1 ? 0 : 1), // pose swaps: expression changes are one-frame snaps
  // pointing / fast limb: 2-frame hold, ~70% in one (smear) frame, ease-out tail
  smearSwing: (u, frames = 10) => {
    u = clamp01(u); const f = u * (frames - 1);
    if (f < 2) return 0; if (f < 3) return 0.7 * (f - 2);
    return 0.7 + 0.3 * pout(2.0)((f - 3) / (frames - 4));
  },
};

// Closed-form damped spring (unit step), and track() = sum of springs, one per target change.
// The reference shows NO spring overshoot (all fits <=4%): use only with zeta >= 0.9 unless a new style says so.
export function spring(t, { zeta = 1.0, omega = 14 } = {}) {
  if (t <= 0) return 0;
  if (zeta >= 1) return 1 - Math.exp(-omega * t) * (1 + omega * t);
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
}
export function track(t, keys, opts) { // keys: [{t, v}] sorted; value starts at keys[0].v
  let v = keys[0].v;
  for (let i = 1; i < keys.length; i++) v += (keys[i].v - keys[i - 1].v) * spring(t - keys[i].t, opts);
  return v;
}
// tween helper: value from a->b over [t0,t1] with an ease
export const tween = (t, t0, t1, a, b, e = ease.move) => a + (b - a) * e((t - t0) / Math.max(1e-6, t1 - t0));
export const lerp = (a, b, u) => a + (b - a) * u;
