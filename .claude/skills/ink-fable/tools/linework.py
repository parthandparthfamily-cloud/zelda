"""linework.py — ink line statistics of frames: stroke width distribution (px, normalised to a 1080-wide frame),
ink coverage, and line density. Used by style_distance.py.

Usage: python3 linework.py IMG_OR_VIDEO [more ...] [--every 24] [--json OUT.json]
Ink = pixels with max(R,G,B) < 70 (the near-black ink). Width = 2 x distance-transform value on the ink skeleton.
"""
import sys, os, json, argparse
import numpy as np, cv2
from skimage.morphology import skeletonize

def frame_stats(rgb):
    h, w = rgb.shape[:2]; k = 1080 / w
    ink = (rgb.max(2) < 70).astype(np.uint8)
    if ink.sum() < 50: return None
    dt = cv2.distanceTransform(ink, cv2.DIST_L2, 3)
    sk = skeletonize(ink.astype(bool))
    widths = 2 * dt[sk] * k
    return dict(coverage=float(ink.mean()), skel_density=float(sk.sum() / (h * w) * 1e3 / k), widths=widths)

def collect(paths, every):
    ws = []; cov = []; dens = []
    for p in paths:
        if p.lower().endswith(('.png', '.jpg')):
            frames = [cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB)]
        else:
            sys.path.insert(0, os.path.dirname(__file__)); from vidcache import load_frames
            fr = load_frames(p, 720); frames = [np.asarray(fr[i]) for i in range(0, len(fr), every)]
        for f in frames:
            r = frame_stats(f)
            if r: ws.append(r['widths']); cov.append(r['coverage']); dens.append(r['skel_density'])
    W = np.concatenate(ws)
    return dict(width_px_p25_50_75_95=[float(np.percentile(W, q)) for q in (25, 50, 75, 95)], ink_coverage_median=float(np.median(cov)),
                line_density_median=float(np.median(dens)), n_frames=len(cov))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('inputs', nargs='+'); ap.add_argument('--every', type=int, default=24); ap.add_argument('--json')
    a = ap.parse_args(); r = collect(a.inputs, a.every); print(json.dumps(r))
    if a.json: json.dump(r, open(a.json, 'w'), indent=1)
