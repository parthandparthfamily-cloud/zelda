// captions.js — caption chunker + renderer exactly as measured (CAPTIONS.md, metrics.json "captions").
// Mustard fill, thick near-black outline, soft shadow, Jost 700, fixed centre y = 0.787 H, centred, one line.
// Timing: fade in over 3 frames (1/3, 2/3, 1) reaching full opacity on the first word's start; 1 empty frame
// before the next chunk; when a pause > 0.3 s follows, hold 0.28 s after the last word then clear. Exit = cut.
import { W, H } from './stage.js';
import { FPS } from './timing.js';

export const CAP = {
  fill: '#dcb80a', stroke: '#0b0f0c', centerY: 0.787, fontPx: 0.0473 * H, strokePx: 0.0122 * W, // size calibrated with tools/captions.py: text height 3.3% H
  shadow: { blur: 0.004 * H, dy: 0.0016 * H, color: 'rgba(0,0,0,0.55)' }, maxWidth: 0.86 * W,
  fadeFrames: 3, leadFrames: 3, gapFrames: 1, pauseHold: 0.28, pauseGap: 0.3,
  maxWords: 4, targetChars: 10, maxChars: 18,
};
const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function captionText(w) { // numbers 0–10 spelled out, >=11 as digits (ref: "ten days", "30 years", "Day 11")
  const m = w.match(/^(\D*)(\d+)(\D*)$/);
  if (m && +m[2] <= 10) return m[1] + SMALL[+m[2]] + m[3];
  return w;
}
const endsClause = (w) => /[.,!?;:]["”’']?$/.test(w);
const endsSentence = (w) => /[.!?]["”’']?$/.test(w);
// Greedy phrase chunker: break after punctuation, at pauses >= 0.25 s, and when the chunk would exceed limits.
// Prefers 2–3 words (~11 chars); never more than 4 words or 18 chars. Avoids leaving a lone short word if it can.
export function chunkWords(words) {
  const chunks = []; let cur = [];
  const len = (arr) => arr.map((w) => captionText(w.word)).join(' ').length;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]; cur.push(i);
    const next = words[i + 1];
    const curWords = cur.map((k) => words[k]);
    const pause = next ? next.start - w.end : 9;
    let brk = !next || endsClause(w.word) || pause >= 0.25 || cur.length >= CAP.maxWords || !!next.sentence_start; // never run a chunk across a sentence start
    if (!brk && next) {
      const withNext = len([...curWords, next]);
      const after = words[i + 2], nextIsTail = !after || after.start - next.end >= 0.25 || !!after.sentence_start || endsClause(next.word);
      const shortTail = nextIsTail && captionText(next.word).length <= 3;
      if (withNext > CAP.maxChars + (shortTail ? 2 : 0)) brk = true;
      else if (len(curWords) >= CAP.targetChars && cur.length >= 2 && !(nextIsTail && captionText(next.word).length <= 3 && cur.length < CAP.maxWords)) brk = true; // never strand a short tail word ("it") alone
    }
    if (brk) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((ix) => ({ idx: ix, text: ix.map((k) => captionText(words[k].word)).join(' '), start: words[ix[0]].start, end: words[ix[ix.length - 1]].end, sentenceEnd: endsSentence(words[ix[ix.length - 1]].word) }));
}
// Visible intervals in frames
export function scheduleCaptions(chunks, { duration = null } = {}) { // duration: the Short's length — its last 3 frames carry no caption
  const out = [];
  for (let k = 0; k < chunks.length; k++) {
    const c = chunks[k], n = chunks[k + 1];
    const fullF = Math.round(c.start * FPS); const f0 = Math.max(0, fullF - (CAP.leadFrames - 1));
    let f1; // exclusive
    const nextF0 = n ? Math.max(0, Math.round(n.start * FPS) - (CAP.leadFrames - 1)) : Infinity;
    if (n && n.start - c.end <= CAP.pauseGap) f1 = nextF0 - CAP.gapFrames;
    else f1 = Math.min(Math.round((c.end + CAP.pauseHold) * FPS), nextF0 - CAP.gapFrames);
    if (duration != null) f1 = Math.min(f1, Math.round(duration * FPS) - 3);
    out.push({ ...c, f0, fullF: f0 + CAP.fadeFrames - 1, f1: Math.max(f0 + 2, f1) });
  }
  return out;
}
export function drawCaptions(ctx, sched, t) {
  const f = Math.floor(t * FPS + 1e-6);
  const c = sched.find((s) => f >= s.f0 && f < s.f1); if (!c) return;
  const a = Math.min(1, (f - c.f0 + 1) / CAP.fadeFrames);
  drawCaptionText(ctx, c.text, a);
}
export function drawCaptionText(ctx, text, alpha = 1) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha;
  let px = CAP.fontPx; ctx.font = `700 ${px}px InkCaption`;
  const wTxt = ctx.measureText(text).width; if (wTxt > CAP.maxWidth) { px *= CAP.maxWidth / wTxt; ctx.font = `700 ${px}px InkCaption`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  const m = ctx.measureText('xg'); const y = CAP.centerY * H + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + px * 0.06;
  const x = W / 2;
  ctx.shadowColor = CAP.shadow.color; ctx.shadowBlur = CAP.shadow.blur; ctx.shadowOffsetY = CAP.shadow.dy;
  ctx.lineWidth = CAP.strokePx * (px / CAP.fontPx); ctx.strokeStyle = CAP.stroke; ctx.strokeText(text, x, y);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = CAP.fill; ctx.fillText(text, x, y);
  ctx.restore();
}
