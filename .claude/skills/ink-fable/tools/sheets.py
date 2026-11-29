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
  python3 sheets.py onion   VIDEO OUT.png --start F [--n 12] [--step 1] [--width 540] [--crop x0 y0 x1 y1] [--stabilize]
      Trails of the moving lines across N frames (blue=old -> red=new) over the last frame's lines in black.
      --stabilize removes camera motion first (use for character/object moves; omit for camera moves, where the
      trails then show the camera's spacing). crop is in fractions of the frame (0..1).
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

def _register(src, dst):
    """Similarity transform mapping src onto dst (ORB+RANSAC); identity if it fails."""
    import cv2
    g0 = cv2.cvtColor(np.uint8(src), cv2.COLOR_RGB2GRAY); g1 = cv2.cvtColor(np.uint8(dst), cv2.COLOR_RGB2GRAY)
    orb = cv2.ORB_create(2000); k0, d0 = orb.detectAndCompute(g0, None); k1, d1 = orb.detectAndCompute(g1, None)
    if d0 is None or d1 is None or len(k0) < 20 or len(k1) < 20: return None
    m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d0, d1)
    if len(m) < 15: return None
    p0 = np.float32([k0[x.queryIdx].pt for x in m]); p1 = np.float32([k1[x.trainIdx].pt for x in m])
    M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=3)
    return M if M is not None and inl.mean() > 0.25 else None

def onion(a):
    """Trails of DRAWN motion: frames stabilised onto the last frame (camera removed) when --stabilize,
    then only line pixels that are NOT in the last frame are painted, coloured by age (blue old -> red new),
    over the last frame's lines in black on a light wash."""
    import cv2
    fr = load_frames(a.video, 720); fps = video_info(a.video)['fps']
    idx = [min(len(fr) - 1, a.start + k * a.step) for k in range(a.n)]
    imgs = [np.asarray(fr[i]).astype(np.float32) for i in idx]
    H, W = imgs[0].shape[:2]
    if a.stabilize:
        out = []
        for m in imgs[:-1]:
            M = _register(m, imgs[-1])
            out.append(cv2.warpAffine(m, M, (W, H), borderMode=cv2.BORDER_REPLICATE) if M is not None else m)
        imgs = out + [imgs[-1]]
    if a.crop:
        x0, y0, x1, y1 = [int(v * s) for v, s in zip(a.crop, (W, H, W, H))]
        imgs = [m[y0:y1, x0:x1] for m in imgs]
    lum = lambda m: m.mean(2)
    line = lambda m: np.clip((120 - lum(m)) / 60, 0, 1)
    last = imgs[-1]; L = line(last)
    acc = np.full(last.shape, 255, np.float32) - (255 - last) * 0.18
    K = len(imgs)
    for k, m in enumerate(imgs[:-1]):
        ink = np.clip(line(m) - L, 0, 1)[..., None] * (0.35 + 0.65 * (k + 1) / K)
        t = k / max(1, K - 2)
        c = np.array([40 + 215 * t, 60, 255 - 215 * t], np.float32)
        acc = acc * (1 - ink) + c * ink
    acc = acc * (1 - L[..., None]) + np.array([10, 10, 10], np.float32) * L[..., None]
    im = Image.fromarray(np.clip(acc, 0, 255).astype(np.uint8))
    if im.width != a.width: im = im.resize((a.width, int(im.height * a.width / im.width)), Image.LANCZOS)
    d = ImageDraw.Draw(im); f = font(12)
    d.rectangle((0, 0, im.width, 16), fill=(0, 0, 0))
    d.text((3, 1), f'#{idx[0]}-{idx[-1]} s{a.step} {idx[0]/fps:.2f}-{idx[-1]/fps:.2f}s' + (' stab' if a.stabilize else ''), font=f, fill=(255, 255, 0))
    im.save(a.out)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('mode'); ap.add_argument('video'); ap.add_argument('out')
    ap.add_argument('--fps', type=float, default=2); ap.add_argument('--cols', type=int, default=8)
    ap.add_argument('--rows', type=int, default=2); ap.add_argument('--width', type=int, default=240)
    ap.add_argument('--from', dest='from_', type=float); ap.add_argument('--to', type=float)
    ap.add_argument('--dup', type=float, default=0.6); ap.add_argument('--cuts')
    ap.add_argument('--start', type=int, default=0); ap.add_argument('--n', type=int, default=12)
    ap.add_argument('--step', type=int, default=1); ap.add_argument('--crop', nargs=4, type=float); ap.add_argument('--stabilize', action='store_true')
    a = ap.parse_args()
    {'contact': contact, 'frames': frames, 'shots': shots, 'strip': strip, 'onion': onion}[a.mode](a)
