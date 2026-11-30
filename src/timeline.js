// timeline.js — the ONE global timeline of the Short. Beats return shots; captions come from words.json verbatim.
import { scheduleCaptions, chunkWords, FPS, findWord } from './kit.js';
import { beat as b01 } from './beats/b01.js';
import { beat as b02 } from './beats/b02.js';

export const DURATION = 1945 / FPS; // voiceover 81.03 s → 1945 frames

// word helpers shared by every beat: at('word', after) = start time; cut('word') = 6 frames before it, on the grid
export function wordTools(words) {
  // exact, case-sensitive match (findWord is case-insensitive: 'For' would match 'for'); `after` = search from time
  const at = (w, after = 0) => { const x = words.find((y) => y.start >= after - 1e-6 && y.word === w); if (!x) throw new Error('word not found: ' + w + ' after ' + after); return x.start; };
  const q = (t) => Math.round(t * FPS) / FPS;
  return { at, q, cut: (w, after = 0, f = 6) => q(at(w, after) - f / FPS) };
}

export function buildTimeline(wj) {
  const words = wj.words, T = wordTools(words);
  const beats = [b01, b02];
  const shots = beats.flatMap((b) => b(words, T));
  for (let i = 0; i < shots.length - 1; i++) shots[i].t1 = shots[i + 1].t0; // contiguous
  shots[shots.length - 1].t1 = Math.max(shots[shots.length - 1].t1, shots[shots.length - 1].t0 + 0.5);
  const end = Math.min(DURATION, shots[shots.length - 1].t1);
  return { duration: end, shots, captions: scheduleCaptions(chunkWords(words), { duration: DURATION }) };
}
