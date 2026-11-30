// timing.js — frame grid, drawing-rate quantising, word-grid helpers. Everything is a pure function of t.
export const FPS = 24;
export const frameOf = (t) => Math.floor(t * FPS + 1e-6);
export const tOf = (f) => f / FPS;
// Hold drawings on Ns: characters on 2s (drawing_rate.json), camera/light/blur on 1s. Anchor keeps phase per element.
export const onN = (t, n = 2, anchor = 0) => { const f = frameOf(t - anchor); return anchor + (f - (((f % n) + n) % n)) / FPS; };
export const on2 = (t, anchor = 0) => onN(t, 2, anchor);
export const on3 = (t, anchor = 0) => onN(t, 3, anchor);
// Words: words.json = {words:[{word,start,end,line?,sentence_start?,estimated?}], sentences:[...]}
export function wordIndexAt(words, t) { let lo = 0, hi = words.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (words[m].start <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
export const isSpeaking = (words, t) => { const i = wordIndexAt(words, t); return i >= 0 && t <= words[i].end + 0.06; };
export function findWord(words, text, after = 0) { const k = text.toLowerCase().replace(/[^\w']/g, ''); return words.find((w) => w.start >= after && w.word.toLowerCase().replace(/[^\w']/g, '') === k); }
// Sentence starts (word indices): punctuation, or a pause > 0.6 s (same rule as tools/motion_sync.py)
export function sentenceStarts(words) {
  const s = [0];
  for (let i = 1; i < words.length; i++) {
    const p = words[i - 1];
    if ('sentence_start' in words[i]) { if (words[i].sentence_start) s.push(i); continue; } // flags from script_to_words.py
    if (/[.?!]["”’']?$/.test(p.word) || words[i].start - p.end > 0.6 || (/^[A-Z]/.test(words[i].word) && words[i].start - p.end > 0.2)) s.push(i);
  }
  return s;
}
