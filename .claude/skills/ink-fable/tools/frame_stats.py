"""frame_stats.py — per-frame measurements used by every other analysis tool.

Usage: python3 frame_stats.py VIDEO OUT.npz [--caption-band 0.70 0.86]
Writes arrays (one value per frame i, comparing frame i with frame i-1; index 0 = 0):
  mad        mean |gray diff| (0..255) over the full frame
  mad_nocap  same, with the caption band masked out (captions change on words, not drawing)
  hist       HSV-histogram Bhattacharyya distance (cut detector)
  flow_mag   mean Farneback flow magnitude, px/frame at 180x320 analysis size
  flow_p90   90th percentile flow magnitude
  zoom       fitted global scale rate per frame (1.0 = none; >1 = push-in)
  pan_x, pan_y  fitted global translation px/frame at analysis size (+x right, +y down)
  resid      mean residual flow after removing the global (camera) fit = local/character motion
  moving_frac  fraction of pixels with residual flow > 0.5 px
Notes: analysis size is 180x320; to convert px/frame to % of frame height divide by 3.2.
"""
import sys, argparse
import numpy as np, cv2
sys.path.insert(0, __import__('os').path.dirname(__file__))
from vidcache import load_frames, video_info

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('out')
    ap.add_argument('--caption-band', nargs=2, type=float, default=[0.70, 0.86])
    a = ap.parse_args()
    fr = load_frames(a.video, 360); n = len(fr); info = video_info(a.video)
    H, W = 320, 180
    y0, y1 = int(a.caption_band[0] * 640), int(a.caption_band[1] * 640)
    cy0, cy1 = int(a.caption_band[0] * H), int(a.caption_band[1] * H)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xc, yc = xx - W / 2, yy - H / 2
    keep = np.ones((H, W), bool); keep[cy0:cy1] = False
    out = {k: np.zeros(n, np.float32) for k in ['mad', 'mad_nocap', 'hist', 'flow_mag', 'flow_p90', 'zoom', 'pan_x', 'pan_y', 'resid', 'moving_frac']}
    out['zoom'][:] = 1
    prev = prevs = prevh = None
    for i in range(n):
        f = np.asarray(fr[i]); g = cv2.cvtColor(f, cv2.COLOR_RGB2GRAY).astype(np.float32)
        s = cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA)
        hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV)
        h = cv2.calcHist([hsv], [0, 1, 2], None, [16, 8, 8], [0, 180, 0, 256, 0, 256]); cv2.normalize(h, h)
        if prev is not None:
            d = np.abs(g - prev)
            out['mad'][i] = d.mean()
            m = d.copy(); m[y0:y1] = np.nan; out['mad_nocap'][i] = np.nanmean(m)
            out['hist'][i] = cv2.compareHist(prevh, h, cv2.HISTCMP_BHATTACHARYYA)
            fl = cv2.calcOpticalFlowFarneback(prevs.astype(np.uint8), s.astype(np.uint8), None, 0.5, 3, 15, 3, 5, 1.2, 0)
            u, v = fl[..., 0], fl[..., 1]
            mag = np.hypot(u, v)
            out['flow_mag'][i] = mag[keep].mean(); out['flow_p90'][i] = np.percentile(mag[keep], 90)
            # fit u = a*xc + tx, v = a*yc + ty (scale + translation), robust-ish: 2 passes
            sel = keep.copy()
            for _ in range(2):
                A = np.concatenate([xc[sel], yc[sel]]); B = np.concatenate([u[sel], v[sel]])
                ones_x = np.concatenate([np.ones(sel.sum()), np.zeros(sel.sum())])
                ones_y = 1 - ones_x
                M = np.stack([A, ones_x, ones_y], 1)
                sol, *_ = np.linalg.lstsq(M, B, rcond=None)
                ru = u - (sol[0] * xc + sol[1]); rv = v - (sol[0] * yc + sol[2]); r = np.hypot(ru, rv)
                sel = keep & (r < max(0.3, np.percentile(r[keep], 60)))
            out['zoom'][i] = 1 + sol[0]; out['pan_x'][i] = sol[1]; out['pan_y'][i] = sol[2]
            out['resid'][i] = r[keep].mean(); out['moving_frac'][i] = (r[keep] > 0.5).mean()
        prev, prevs, prevh = g, s, h
    np.savez(a.out, fps=info['fps'], **out)
    print('wrote', a.out, n, 'frames')

if __name__ == '__main__':
    main()
