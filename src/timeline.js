// timeline.js — the ONE global timeline of the Short. Beats return shots; captions come from words.json verbatim.
// Beats load independently: a beat that fails to import (work in progress) is replaced by a flat stub for its range,
// so one broken file never stops the others from rendering.
import { scheduleCaptions, chunkWords, FPS, heldDrift, frame, P } from './kit.js';

export const DURATION = 1945 / FPS; // voiceover 81.03 s → 1945 frames

// word helpers shared by every beat: at('word', after) = start time; cut('word') = 6 frames before it, on the grid
export function wordTools(words) {
  // exact, case-sensitive match (findWord is case-insensitive: 'For' would match 'for'); `after` = search from time
  const at = (w, after = 0) => { const x = words.find((y) => y.start >= after - 1e-6 && y.word === w); if (!x) throw new Error('word not found: ' + w + ' after ' + after); return x.start; };
  const q = (t) => Math.round(t * FPS) / FPS;
  return { at, q, cut: (w, after = 0, f = 6) => q(at(w, after) - f / FPS) };
}

// beat files and the cut that opens each (shot list): the first shot of a beat MUST start at this time
export const BEATS = [
  { file: './beats/b01.js', start: () => 0 },
  { file: './beats/b02.js', start: (T) => T.cut('But') },          //  7.11 S05–S09
  { file: './beats/b03.js', start: (T) => T.cut('The', 17.5) },    // 17.61 S10–S15
  { file: './beats/b04.js', start: (T) => T.cut('Morning') },      // 30.71 S16–S19
  { file: './beats/b05.js', start: (T) => T.cut('The', 40.5) },    // 40.66 S20–S27
  { file: './beats/b06.js', start: (T) => T.cut('The', 54.5) },    // 54.56 S28–S32
  { file: './beats/b07.js', start: (T) => T.cut('The', 68.5) },    // 68.68 S33–S37
];

export async function buildTimeline(wj) {
  const words = wj.words, T = wordTools(words);
  const shots = [];
  for (let i = 0; i < BEATS.length; i++) {
    const t0 = BEATS[i].start(T), t1 = i + 1 < BEATS.length ? BEATS[i + 1].start(T) : DURATION;
    let part;
    try { const m = await import(BEATS[i].file); part = m.beat(words, T); }
    catch (e) { console.error('beat failed, stubbed:', BEATS[i].file, e.message); part = [heldDrift(t0, t1, [], { f: frame(540, 960, 1), bg: P.navy })]; }
    shots.push(...part);
  }
  for (let i = 0; i < shots.length - 1; i++) shots[i].t1 = shots[i + 1].t0; // contiguous
  shots[shots.length - 1].t1 = DURATION;
  return { duration: DURATION, shots, captions: scheduleCaptions(chunkWords(words), { duration: DURATION }) };
}
