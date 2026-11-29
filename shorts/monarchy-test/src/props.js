// Project props for this Short only (not in the kit). Drawn with the kit's ink rules.
const K = '../../../.claude/skills/ink-fable/lib/';
const { P } = await import(K + 'palette.js');
const { shape, line, dashed, ellipsePts, shade, pathFrom, smooth, INK } = await import(K + 'ink.js');
const { mulberry32, hash } = await import(K + 'rng.js');

// crown in HEAD-LOCAL units (use as spec.hat = { draw: crownHat({...}) })
export const crownHat = ({ gold = P.mustard, jewel = P.redOrange, tall = 1 } = {}) => (ctx, rx, ry, fx, seed) => {
  const b0 = -ry * 0.6, b1 = -ry * 0.95, top = -ry * (1.55 + 0.25 * tall);
  const pts = [[-rx * 0.9, b0, 'c']];
  const n = 5; for (let i = 0; i <= n; i++) { const x = -rx * 0.9 + (i / n) * rx * 1.8; pts.push([x, i % 2 ? b1 : top, 'c']); }
  pts.push([rx * 0.9, b0, 'c']);
  shape(ctx, pts.map((p) => [p[0] + fx * 0.2, p[1], 'c']), gold, { w: 2.4, seed });
  shape(ctx, [[-rx * 0.95 + fx * 0.2, b0 + 2, 'c'], [rx * 0.95 + fx * 0.2, b0 + 2, 'c'], [rx * 0.95 + fx * 0.2, b0 - ry * 0.18, 'c'], [-rx * 0.95 + fx * 0.2, b0 - ry * 0.18, 'c']], shade(gold, 0.85), { w: 2.2, seed: seed + 1 });
  for (let i = 0; i < 3; i++) { const x = -rx * 0.55 + i * rx * 0.55 + fx * 0.2; shape(ctx, ellipsePts(x, b0 - ry * 0.09, rx * 0.09, ry * 0.07, 10), i === 1 ? jewel : '#2f6fb0', { w: 1.4, seed: seed + 5 + i }); }
  for (let i = 0; i <= n; i += 2) { const x = -rx * 0.9 + (i / n) * rx * 1.8 + fx * 0.2; ctx.fillStyle = '#f3efe0'; ctx.beginPath(); ctx.arc(x, top - 4, rx * 0.06, 0, 6.28); ctx.fill(); }
  for (let k = 0; k < 8; k++) line(ctx, [[-rx * 0.8 + k * rx * 0.22 + fx * 0.2, b0 - ry * 0.2], [-rx * 0.76 + k * rx * 0.22 + fx * 0.2, b0 - ry * 0.32]], { w: 1, seed: hash(seed, 'cr', k), color: shade(gold, 0.6) });
};
// loose crown object (world units, centre at 0,0, width w)
export function crown(ctx, w = 120, seed = 1, gold = P.mustard) { ctx.save(); const rx = w / 1.9, ry = rx * 1.1; ctx.translate(0, ry * 1.1); crownHat({ gold })(ctx, rx, ry, 0, seed); ctx.restore(); }
export function cushion(ctx, w = 300, seed = 1) {
  shape(ctx, [[-w / 2, -w * 0.32], [0, -w * 0.4], [w / 2, -w * 0.32], [w * 0.56, 0], [w / 2, w * 0.32], [0, w * 0.4], [-w / 2, w * 0.32], [-w * 0.56, 0]], '#b8283a', { w: 3, seed });
  for (const [x, y] of [[-w / 2, -w * 0.32], [w / 2, -w * 0.32], [w / 2, w * 0.32], [-w / 2, w * 0.32]]) shape(ctx, [[x, y], [x + (x > 0 ? 18 : -18), y + 30], [x + (x > 0 ? 6 : -6), y + 36]], P.mustard, { w: 1.6, seed: seed + x });
  for (let k = 0; k < 5; k++) dashed(ctx, [[-w * 0.42, -w * 0.2 + k * w * 0.1], [0, -w * 0.24 + k * w * 0.1], [w * 0.42, -w * 0.2 + k * w * 0.1]], { seed: hash(seed, k), w: 1.2 });
}
export function throne(ctx, w = 300, h = 620, seed = 1, cloth = '#b8283a') { // origin = seat front centre
  shape(ctx, [[-w / 2, 0, 'c'], [-w / 2, -h, 'c'], [-w * 0.3, -h - 70], [0, -h - 120], [w * 0.3, -h - 70], [w / 2, -h, 'c'], [w / 2, 0, 'c']], P.mustard, { w: 3, seed });
  shape(ctx, [[-w * 0.38, -40, 'c'], [-w * 0.38, -h + 40, 'c'], [0, -h - 40], [w * 0.38, -h + 40, 'c'], [w * 0.38, -40, 'c']], cloth, { w: 2.6, seed: seed + 1 });
  for (let k = 0; k < 6; k++) line(ctx, [[-w * 0.3 + k * w * 0.12, -h + 30], [-w * 0.3 + k * w * 0.12, -60]], { w: 1.2, seed: hash(seed, 'tf', k), color: shade(cloth, 0.7) });
  shape(ctx, [[-w * 0.6, 0, 'c'], [w * 0.6, 0, 'c'], [w * 0.6, 80, 'c'], [-w * 0.6, 80, 'c']], shade(P.mustard, 0.85), { w: 2.6, seed: seed + 2 });
  for (const sx of [-1, 1]) shape(ctx, [[sx * w * 0.6, -170, 'c'], [sx * w * 0.42, -170, 'c'], [sx * w * 0.42, 0, 'c'], [sx * w * 0.6, 0, 'c']], P.mustard, { w: 2.4, seed: seed + 3 + sx });
  for (let k = 0; k < 14; k++) dashed(ctx, [[-w * 0.45 + (k % 7) * w * 0.15, -h + 20 + Math.floor(k / 7) * 40], [-w * 0.4 + (k % 7) * w * 0.15, -h + 40 + Math.floor(k / 7) * 40]], { seed: hash(seed, 'fl', k), w: 1.2 });
  shape(ctx, ellipsePts(0, -h - 60, 22, 26, 10), P.redOrange, { w: 1.8, seed: seed + 9 });
}
export function sceptre(ctx, L = 420, seed = 1) { // along +y from the top ornament at 0,0
  shape(ctx, [[-9, 30, 'c'], [9, 30, 'c'], [7, L, 'c'], [-7, L, 'c']], P.mustard, { w: 2.2, seed });
  for (let k = 1; k < 5; k++) line(ctx, [[-9, 30 + k * L / 5], [9, 30 + k * L / 5]], { w: 1.6, seed: seed + k });
  shape(ctx, ellipsePts(0, 0, 30, 34, 12), P.mustard, { w: 2.4, seed: seed + 6 }); shape(ctx, ellipsePts(0, 0, 16, 20, 10), '#2f6fb0', { w: 1.8, seed: seed + 7 });
  line(ctx, [[0, -34], [0, -64]], { w: 3, seed: seed + 8 }); line(ctx, [[-14, -52], [14, -52]], { w: 3, seed: seed + 9 });
}
export function quill(ctx, L = 300, seed = 1) { // nib at 0,0 pointing down-left, feather up-right
  shape(ctx, [[0, 0], [L * 0.25, -L * 0.3], [L * 0.85, -L * 0.95], [L * 0.6, -L * 0.6], [L * 0.75, -L * 0.75]], '#f3efe0', { w: 2.2, seed });
  line(ctx, [[0, 0], [L * 0.9, -L * 0.95]], { w: 1.8, seed: seed + 1 });
  for (let k = 0; k < 9; k++) { const u = 0.3 + k * 0.07; line(ctx, [[L * u, -L * u], [L * u + 26, -L * u + 6]], { w: 1, seed: hash(seed, 'b', k) }); }
}
export function ballotBox(ctx, w = 240, h = 200, seed = 1) {
  shape(ctx, [[-w / 2, 0, 'c'], [w / 2, 0, 'c'], [w / 2, h, 'c'], [-w / 2, h, 'c']], '#8a4a44', { w: 3, seed });
  shape(ctx, [[-w / 2, 0, 'c'], [-w / 2 + 30, -40, 'c'], [w / 2 + 30, -40, 'c'], [w / 2, 0, 'c']], shade('#8a4a44', 1.2), { w: 2.6, seed: seed + 1 });
  shape(ctx, [[-30, -16, 'c'], [40, -16, 'c'], [36, -24, 'c'], [-26, -24, 'c']], '#140c10', { w: 1.6, seed: seed + 2 });
  for (let k = 0; k < 5; k++) line(ctx, [[-w / 2 + 14, 30 + k * 34], [w / 2 - 14, 28 + k * 34]], { w: 1.2, seed: hash(seed, 'g', k), color: shade('#8a4a44', 0.6) });
}
export function ballot(ctx, seed = 1) { shape(ctx, [[-26, -36, 'c'], [26, -36, 'c'], [26, 36, 'c'], [-26, 36, 'c']], P.cream, { w: 1.8, seed }); line(ctx, [[-10, 0], [-2, 10], [14, -14]], { w: 2.4, seed: seed + 1 }); }
export function scaffold(ctx, x0, y0, w, seed = 1) { // timber platform: planks + posts + braces
  shape(ctx, [[x0, y0, 'c'], [x0 + w, y0, 'c'], [x0 + w, y0 + 60, 'c'], [x0, y0 + 60, 'c']], '#7a4a30', { w: 3, seed });
  for (let k = 0; k < Math.round(w / 90); k++) line(ctx, [[x0 + k * 90, y0], [x0 + k * 90 + 4, y0 + 60]], { w: 2, seed: hash(seed, 'p', k) });
  for (let k = 0; k <= 3; k++) { const px = x0 + 40 + k * (w - 80) / 3; shape(ctx, [[px - 18, y0 + 60, 'c'], [px + 18, y0 + 60, 'c'], [px + 18, y0 + 700, 'c'], [px - 18, y0 + 700, 'c']], '#6a3e28', { w: 2.6, seed: hash(seed, 'post', k) }); }
  for (let k = 0; k < 3; k++) { const a = x0 + 40 + k * (w - 80) / 3, b = a + (w - 80) / 3; line(ctx, [[a, y0 + 80], [b, y0 + 520]], { w: 6, seed: hash(seed, 'br', k), color: '#4a2a1c' }); }
}
