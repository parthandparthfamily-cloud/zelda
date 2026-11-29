#!/usr/bin/env node
// render.mjs — deterministic render: Playwright screenshots of window.seek(t) -> PNG frames -> ffmpeg (H.264).
// Usage: node render.mjs --page <path/to/index.html> --out out.mp4 [--from 0] [--to <s>] [--workers 4]
//        [--root <dir served as />] [--fps 24] [--frames-dir dir] [--keep] [--stills t1,t2,...]
// --root defaults to the repo root (cwd). The page must call install(timeline) from lib/runtime.js.
// Encoding is identical for every segment (libx264 crf 14 preset slow, yuv420p, 1080x1920, 24 fps, closed GOP 48)
// so beats concatenate losslessly with tools/concat.sh. --stills writes PNGs only (no video).
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => { if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return a; }, []));
const root = path.resolve(args.root || process.cwd());
const page = path.resolve(args.page);
const fps = +(args.fps || 24);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/${path.relative(root, page).split(path.sep).join('/')}?render=1`;

const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb'] });
async function openPage() {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.error('PAGE ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await p.goto(url); await p.waitForFunction(() => window.seek && window.ready, null, { timeout: 60000 }); await p.evaluate(() => window.ready);
  return p;
}
const probe = await openPage();
const duration = await probe.evaluate(() => window.TIMELINE.duration);
const from = +(args.from || 0), to = Math.min(+(args.to ?? duration), duration);
const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
const shot = async (p, f, file) => {
  await p.evaluate((t) => window.seek(t), f / fps);
  const b64 = await p.evaluate(() => document.getElementById('view').toDataURL('image/png').split(',')[1]);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
};
if (args.stills) {
  const dir = args.out; fs.mkdirSync(dir, { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) await shot(probe, Math.round(t * fps), path.join(dir, `still_${t.toFixed(2)}.png`));
  await browser.close(); server.close(); process.exit(0);
}
const framesDir = args['frames-dir'] || fs.mkdtempSync(path.join(path.dirname(path.resolve(args.out)), '.frames-'));
fs.mkdirSync(framesDir, { recursive: true });
const nW = Math.max(1, +(args.workers || 4));
const pages = [probe]; for (let i = 1; i < nW; i++) pages.push(await openPage());
let next = f0, done = 0; const T0 = Date.now();
await Promise.all(pages.map(async (p) => {
  while (true) { const f = next++; if (f >= f1) break; await shot(p, f, path.join(framesDir, `f_${String(f).padStart(6, '0')}.png`)); if (++done % 48 === 0) process.stderr.write(`\r${done}/${f1 - f0} frames ${((Date.now() - T0) / done).toFixed(0)} ms/f`); }
}));
await browser.close(); server.close();
const enc = ['-y', '-framerate', String(fps), '-start_number', String(f0), '-i', path.join(framesDir, 'f_%06d.png'), '-frames:v', String(f1 - f0),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-bf', '2',
  '-x264-params', 'open-gop=0', '-r', String(fps), '-movflags', '+faststart', '-an', path.resolve(args.out)];
const r = spawnSync('ffmpeg', ['-v', 'error', ...enc], { stdio: 'inherit' });
if (!args.keep && !args['frames-dir']) fs.rmSync(framesDir, { recursive: true, force: true });
console.error(`\nrendered ${f1 - f0} frames -> ${args.out}`); process.exit(r.status || 0);
