"""sheets.py — study sheets (labels exist ONLY on these sheets, never in renders).

Usage:
  python3 sheets.py contact VIDEO OUTPREFIX [--fps 2] [--cols 8] [--rows 2] [--width 240] [--from S] [--to S]
      Tiles sampled every 1/fps s; one PNG per page: OUTPREFIX_000.png ...
  python3 sheets.py frames  VIDEO OUTPREFIX --from F0 --to F1 [--cols 8] [--rows 3] [--width 240] [--dup 0.6]
      Every frame in [F0,F1) (frame indices), exact/near duplicates removed and printed as 'hold xN'.
  python3 sheets.py shots   VIDEO OUT.png --cuts CUTS.json [--width 160]
      First/middle/last frame of every shot (one row of 3 tiles per shot, 6 shots per row).
  python3 sheets.py strip   VIDEO OUT.png --start F [--n 12] [--step 1] [--width 200]
      N consecutive frames in a row (step frames apart).
  python3 sheets.py onion   VIDEO OUT.png --start F [--n 12] [--step 1] [--width 540] [--crop x0 y0 x1 y1]
      N frames composited over each other, older frames fainter (difference-from-last blending,
      so arcs + spacing show). crop is in fractions of the frame (0..1).
Duplicate test: mean |gray diff| on the 360-wide cache (caption band included) < --dup.
"""
import sys, os, json, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames, video_info

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
def font(sz):
    try: return ImageFont.truetype(FONT, sz)
    except Exception: return ImageFont.load_default()

def tile(fr, i, w, label, fps):
    im = Image.fromarray(np.asarray(fr[i])).resize((w, int(w * fr.shape[1] / fr.shape[2])), Image.LANCZOS)
    d = ImageDraw.Draw(im); f = font(max(10, w // 16))
    txt = f'#{i} {i / fps:.2f}s' + (f' {label}' if label else '')
    bb = d.textbbox((0, 0), txt, font=f); d.rectangle((0, 0, bb[2] + 6, bb[3] + 4), fill=(0, 0, 0))
    d.text((3, 1), txt, font=f, fill=(255, 255, 0))
    return im

def grid(tiles, cols, pad=2, bg=(255, 255, 255)):
    tw, th = tiles[0].size; rows = (len(tiles) + cols - 1) // cols
    W = Image.new('RGB', (cols * (tw + pad) + pad, rows * (th + pad) + pad), bg)
    for k, t in enumerate(tiles): W.paste(t, (pad + (k % cols) * (tw + pad), pad + (k // cols) * (th + pad)))
    return W

def gray(fr, i): return np.asarray(fr[i]).astype(np.float32).mean(2)

def contact(a):
    fr = load_frames(a.video); fps = video_info(a.video)['fps']; n = len(fr)
    t0 = a.from_ or 0; t1 = a.to if a.to is not None else n / fps
    idx = [min(n - 1, int(round(t * fps))) for t in np.arange(t0, t1, 1 / a.fps)]
    per = a.cols * a.rows
    for p in range(0, len(idx), per):
        grid([tile(fr, i, a.width, '', fps) for i in idx[p:p + per]], a.cols).save(f'{a.out}_{p // per:03d}.png')
    print(len(idx), 'tiles,', (len(idx) + per - 1) // per, 'pages')

def frames(a):
    fr = load_frames(a.video); fps = video_info(a.video)['fps']
    f0, f1 = int(a.from_), int(a.to)
    keep = []  # (frame, holdcount)
    for i in range(f0, f1):
        if keep and np.abs(gray(fr, i) - gray(fr, keep[-1][0])).mean() < a.dup:
            keep[-1][1] += 1
        else:
            keep.append([i, 1])
    per = a.cols * a.rows
    for p in range(0, len(keep), per):
        ts = [tile(fr, i, a.width, f'hold x{c}' if c > 1 else '', fps) for i, c in keep[p:p + per]]
        grid(ts, a.cols).save(f'{a.out}_{p // per:03d}.png')
    print(f1 - f0, 'frames,', len(keep), 'unique')
    return keep

def shots(a):
    fr = load_frames(a.video); fps = video_info(a.video)['fps']
    cuts = json.load(open(a.cuts))['shots']
    ts = []
    for s in cuts:
        f0, f1 = s['start_frame'], s['end_frame'] - 1
        for i in (f0, (f0 + f1) // 2, f1): ts.append(tile(fr, i, a.width, f"S{s['id']}", fps))
    grid(ts, 18).save(a.out)

def strip(a):
    fr = load_frames(a.video); fps = video_info(a.video)['fps']
    idx = [min(len(fr) - 1, a.start + k * a.step) for k in range(a.n)]
    grid([tile(fr, i, a.width, '', fps) for i in idx], a.n).save(a.out)

def onion(a):
    fr = load_frames(a.video, 720); fps = video_info(a.video)['fps']
    idx = [min(len(fr) - 1, a.start + k * a.step) for k in range(a.n)]
    imgs = [np.asarray(fr[i]).astype(np.float32) for i in idx]
    H, W = imgs[0].shape[:2]
    if a.crop:
        x0, y0, x1, y1 = [int(v * s) for v, s in zip(a.crop, (W, H, W, H))]
        imgs = [m[y0:y1, x0:x1] for m in imgs]
    last = imgs[-1]
    # light base = last frame washed out; each earlier frame contributes its dark lines with rising opacity
    base = 255 - (255 - last) * 0.25
    lum = lambda m: m.mean(2)
    acc = base.copy()
    for k, m in enumerate(imgs):
        alpha = 0.15 + 0.85 * (k + 1) / len(imgs)
        ink = np.clip((110 - lum(m)) / 110, 0, 1)[..., None] * alpha  # dark line mask
        # tint ink by age: old=blue, new=red
        c = np.array([255 * (k / (len(imgs) - 1)), 40, 255 * (1 - k / (len(imgs) - 1))], np.float32)
        acc = acc * (1 - ink) + c * ink
    im = Image.fromarray(np.clip(acc, 0, 255).astype(np.uint8))
    if im.width != a.width: im = im.resize((a.width, int(im.height * a.width / im.width)), Image.LANCZOS)
    d = ImageDraw.Draw(im); f = font(14)
    d.rectangle((0, 0, im.width, 18), fill=(0, 0, 0))
    d.text((4, 2), f'onion #{idx[0]}-{idx[-1]} step{a.step} ({idx[0]/fps:.2f}-{idx[-1]/fps:.2f}s) blue=old red=new', font=f, fill=(255, 255, 0))
    im.save(a.out)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('mode'); ap.add_argument('video'); ap.add_argument('out')
    ap.add_argument('--fps', type=float, default=2); ap.add_argument('--cols', type=int, default=8)
    ap.add_argument('--rows', type=int, default=2); ap.add_argument('--width', type=int, default=240)
    ap.add_argument('--from', dest='from_', type=float); ap.add_argument('--to', type=float)
    ap.add_argument('--dup', type=float, default=0.6); ap.add_argument('--cuts')
    ap.add_argument('--start', type=int, default=0); ap.add_argument('--n', type=int, default=12)
    ap.add_argument('--step', type=int, default=1); ap.add_argument('--crop', nargs=4, type=float)
    a = ap.parse_args()
    {'contact': contact, 'frames': frames, 'shots': shots, 'strip': strip, 'onion': onion}[a.mode](a)
