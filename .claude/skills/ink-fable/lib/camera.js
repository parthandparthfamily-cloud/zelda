// camera.js — camera recipes as pure functions of local shot time (lt, dur) -> camera object.
// Numbers from metrics.json "camera"/"easing": the camera never stops (92% of frames move); held shots drift
// LINEARLY at 4.0–11.7 %/s zoom (median 7.8 %/s, 66% push-ins); moves between framings are ease-in-out ×2–×6 over
// 8–22 frames; landings ease-out k2.6; no shake, no overshoot.
import { ease, tween, lerp, clamp01 } from './ease.js';
import { FPS } from './timing.js';
import { W, H } from './stage.js';

export const DRIFT = { slow: 0.04, med: 0.078, fast: 0.117 }; // lens zoom per second = ref p25/50/75 (4-frame-baseline measure)

// a framing = {x,y,zoom,roll?} (world point at screen centre, zoom); helpers mix framings
export const frame = (x, y, zoom = 1, roll = 0) => ({ x, y, zoom, roll });
const mix = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), u)), lens: Math.exp(lerp(Math.log(a.lens || 1), Math.log(b.lens || 1), u)), roll: lerp(a.roll || 0, b.roll || 0, u) });

// constant linear push/pull drift from a framing (rate +push / -pull, per second); optional linear pan (px/s world)
// drift = (1-DRIFT_DOLLY) flat lens zoom + DRIFT_DOLLY dolly (multiplane parallax: planes separate on 1s)
export const DRIFT_DOLLY = 0.5; // v0.4: half dolly — the ref's camera is perspective (multiplane separates on 1s)
export function drift(f, lt, rate = DRIFT.med, pan = [0, 0]) {
  return { ...f, lens: (f.lens || 1) * Math.exp(rate * lt * (1 - DRIFT_DOLLY)), zoom: f.zoom * Math.exp(rate * lt * DRIFT_DOLLY), x: f.x + pan[0] * lt, y: f.y + pan[1] * lt };
}
// keyed camera: keys [{t, f (framing), e (ease name for the move INTO this key), drift}] — between keys the camera
// moves with the key's ease; after a key it drifts linearly at key.drift until the next key's move begins.
// Each key move lasts key.frames (default 12) and ENDS at key.t (so the framing is settled on the word at key.t).
export function keyed(keys) {
  return (lt) => {
    let cur = drift(keys[0].f, lt - (keys[0].t || 0), keys[0].drift ?? DRIFT.med);
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i], fr = (k.frames ?? 12) / FPS, start = k.t - fr;
      if (lt < start) break;
      const prevAtStart = (() => { let c = drift(keys[0].f, start - (keys[0].t || 0), keys[0].drift ?? DRIFT.med); for (let j = 1; j < i; j++) c = drift(keys[j].f, start - keys[j].t, keys[j].drift ?? DRIFT.med); return c; })();
      const target = drift(k.f, Math.max(0, lt - k.t), k.drift ?? DRIFT.med);
      const u = (lt - start) / fr; const e = ease[k.e || 'move'];
      cur = u >= 1 ? target : mix(prevAtStart, drift(k.f, 0, 0), e(u)); // drift(k.f,0) = settled framing
    }
    return { ...cur, focus: 1, aperture: 0 };
  };
}
// rack focus: returns focus depth over time (from depth a to b over frames, ease-in-out) — used with aperture
export const rackFocus = (lt, t0, a, b, frames = 6) => lerp(a, b, ease.move((lt - t0) / (frames / FPS)));
