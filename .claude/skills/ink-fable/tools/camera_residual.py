"""camera_residual.py — global camera motion (similarity: scale, rotation, translation) per frame by ORB+RANSAC,
and the RESIDUAL change left after compensating it (= drawn/character motion). Used by drawing_rate.py,
camera.py and style_distance.py.

Usage: python3 camera_residual.py VIDEO OUT.npz [--cuts cuts.json]
Arrays (index i compares frame i-1 -> i; at cuts values are NaN):
  scale   per-frame zoom factor (>1 push-in)      rot  degrees/frame
  tx, ty  translation as % of frame HEIGHT per frame (+x right, +y down; camera pan is the negative)
  inl     RANSAC inlier ratio (confidence)
  resid   mean |gray diff| after warping frame i-1 onto i (0..255), caption band + 4% border masked
  resid_frac  fraction of pixels with residual > 12 grey levels (= area of drawn motion)
  scale4  per-frame zoom from a 4-frame baseline (frame i-4 -> i, ^(1/4)); robust to sub-pixel drifts on flat,
          grain-free renders. camera.py uses it for drift-rate statistics.
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames, video_info

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('out'); ap.add_argument('--cuts')
    ap.add_argument('--caption-band', nargs=2, type=float, default=[0.72, 0.84])
    a = ap.parse_args()
    fr = load_frames(a.video, 360); n = len(fr); H, W = fr.shape[1:3]
    cutset = set()
    if a.cuts:
        for c in json.load(open(a.cuts))['cuts']:
            for f in range(c['span'][0], c['span'][1] + 1): cutset.add(f)
    mask = np.zeros((H, W), np.uint8); b = int(0.04 * H)
    mask[b:H - b, b:W - b] = 1; mask[int(a.caption_band[0] * H):int(a.caption_band[1] * H)] = 0
    orb = cv2.ORB_create(1500, fastThreshold=10)
    bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    keys = ['scale', 'rot', 'tx', 'ty', 'inl', 'resid', 'resid_frac', 'scale4']
    out = {k: np.full(n, np.nan, np.float32) for k in keys}
    prev = None; pk = pd = None; hist = []
    cutf = set()
    if a.cuts:
        for c in json.load(open(a.cuts))['cuts']: cutf.update(range(c['span'][0], c['span'][1] + 1))
    for i in range(n):
        g = cv2.cvtColor(np.asarray(fr[i]), cv2.COLOR_RGB2GRAY)
        k, d = orb.detectAndCompute(g, mask)
        hist.append((k, d))
        if i >= 4 and not any(j in cutf for j in range(i - 3, i + 1)):
            k4, d4 = hist[i - 4]
            if d4 is not None and d is not None and len(k4) > 20 and len(k) > 20:
                m4 = bf.match(d4, d)
                if len(m4) >= 12:
                    q0 = np.float32([k4[x.queryIdx].pt for x in m4]); q1 = np.float32([k[x.trainIdx].pt for x in m4])
                    M4, _ = cv2.estimateAffinePartial2D(q0, q1, method=cv2.RANSAC, ransacReprojThreshold=2.0, maxIters=3000)
                    if M4 is not None: out['scale4'][i] = float(np.hypot(M4[0, 0], M4[1, 0])) ** 0.25
        if i >= 6: hist[i - 6] = (None, None)
        if prev is not None and i not in cutset and pd is not None and d is not None and len(k) > 20 and len(pk) > 20:
            m = bf.match(pd, d)
            if len(m) >= 12:
                p0 = np.float32([pk[x.queryIdx].pt for x in m]); p1 = np.float32([k[x.trainIdx].pt for x in m])
                M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=2.0, maxIters=3000)
                if M is not None:
                    s = float(np.hypot(M[0, 0], M[1, 0])); r = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                    # translation of the frame centre
                    c = np.array([W / 2, H / 2]); c1 = M[:, :2] @ c + M[:, 2]
                    out['scale'][i] = s; out['rot'][i] = r
                    out['tx'][i] = (c1[0] - c[0]) / H * 100; out['ty'][i] = (c1[1] - c[1]) / H * 100
                    out['inl'][i] = inl.mean()
                    wp = cv2.warpAffine(prev, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                    dd = np.abs(wp.astype(np.float32) - g.astype(np.float32))
                    sel = mask.astype(bool)
                    out['resid'][i] = dd[sel].mean(); out['resid_frac'][i] = (dd[sel] > 12).mean()
        prev, pk, pd = g, k, d
    np.savez(a.out, fps=video_info(a.video)['fps'], **out)
    print('wrote', a.out)

if __name__ == '__main__':
    main()
