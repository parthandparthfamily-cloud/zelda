// rng.js — deterministic randomness. NEVER use Math.random in this kit.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// stable hash of numbers/strings -> uint32
export function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    const s = typeof x === 'number' ? String(Math.round(x * 1000)) : String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= 0x9e3779b9; h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
export const rand01 = (...k) => mulberry32(hash(...k))();
// smooth 1-D value noise in [-1,1], period-free, deterministic for (seed, x)
export function noise1(seed, x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  const a = rand01(seed, i) * 2 - 1, b = rand01(seed, i + 1) * 2 - 1;
  return a + (b - a) * u;
}
// fractal (2 octaves) for organic wobble
export const fnoise = (seed, x) => noise1(seed, x) * 0.7 + noise1(seed + 17, x * 2.3) * 0.3;
// pick from array deterministically
export const pick = (arr, ...k) => arr[Math.floor(rand01(...k) * arr.length) % arr.length];
