#!/usr/bin/env node
// timeline_cuts.mjs — write a project's cut list straight from its timeline (exact; no detection) for
// style_distance.py --cuts. Usage: node timeline_cuts.mjs src/timeline.js input/words.json OUT.json [--from s] [--to s]
// Output {fps, n, cuts:[{frame, type, span:[f0,f1]}]} with frames relative to --from.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
import { TRANSITIONS } from '../lib/stage.js';
const [tlPath, wordsPath, out] = process.argv.slice(2); const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const { buildTimeline } = await import(pathToFileURL(path.resolve(tlPath)).href);
const tl = await buildTimeline(JSON.parse(fs.readFileSync(wordsPath, 'utf8')));
const fps = 24, from = arg('from', 0), to = arg('to', tl.duration), f0 = Math.round(from * fps), n = Math.floor(to * fps + 1e-6) - f0; // same frame count as render.mjs --to
const cuts = [];
for (let i = 1; i < tl.shots.length; i++) {
  const f = Math.round(tl.shots[i].t0 * fps) - f0; if (f <= 0 || f >= n) continue;
  const tr = tl.shots[i - 1].out || { type: 'hard' }, T = TRANSITIONS[tr.type] || { out: 0, in: 0 };
  cuts.push({ frame: f, type: tr.type, span: [f - (T.out || 0), f + (T.in || 0) - 1] });
}
fs.writeFileSync(out, JSON.stringify({ fps, n, cuts }, null, 1)); console.log(`${cuts.length} cuts in ${n} frames -> ${out}`);
