// light.js — lighting that the style animates: time-of-day cycles on held compositions, rim light, glints, vignette.
import { P } from './palette.js';
import { W, H, buf } from './stage.js';

// time-of-day: phase in [0,1): 0 day, 0.25 dusk (warm), 0.5 night (deep blue), 0.75 dawn (cool pale), loops.
// Returns {mul: css colour for multiply overlay, shaft: 0..1 shaft opacity, window: 0..1 window glow}
const KEYS = [[0, [255, 255, 255], 1, 1], [0.25, [255, 170, 110], 0.6, 0.85], [0.5, [60, 80, 170], 0, 0.15], [0.75, [190, 205, 255], 0.8, 0.9], [1, [255, 255, 255], 1, 1]];
export function dayLight(phase) {
  phase = ((phase % 1) + 1) % 1; let i = 0; while (KEYS[i + 1][0] < phase) i++;
  const [a, ca, sa, wa] = KEYS[i], [b, cb, sb, wb] = KEYS[i + 1]; const u = (phase - a) / (b - a), s = u * u * (3 - 2 * u);
  const c = ca.map((v, k) => Math.round(v + (cb[k] - v) * s));
  return { mul: `rgb(${c})`, shaft: sa + (sb - sa) * s, window: wa + (wb - wa) * s };
}
export function applyMultiply(ctx, color) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore(); }
export function glint(ctx, x, y, r, u) { // 4-point star glint, u 0..1..0 over ~10 frames (grow+shrink)
  const k = Math.sin(Math.PI * Math.max(0, Math.min(1, u))); if (k <= 0) return;
  ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6 * k); g.addColorStop(0, 'rgba(255,250,220,0.95)'); g.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.6 * k, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(255,255,240,0.95)';
  for (const a of [0, Math.PI / 2]) { ctx.beginPath(); ctx.ellipse(x, y, r * 2.2 * k, r * 0.12 * k, a, 0, 6.28); ctx.fill(); }
  ctx.restore();
}
export function spotlight(ctx, cx, cy, rx, ry, { dark = 'rgba(8,20,50,0.85)', soft = 60 } = {}) { // radial pool + dark surround
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry), cx, cy, Math.max(rx, ry) + soft);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
