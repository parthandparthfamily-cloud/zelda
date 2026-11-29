"""layout.py — where detail, motion and text sit in the 9:16 frame; safe-zone usage; line boil during holds.

Usage: python3 layout.py VIDEO CUTS.json [--json OUT.json] [--png HEAT.png]
Heat maps (accumulated over all frames, 90x160 grid): edge density (Canny on the 360-wide cache),
frame-to-frame change (excluding cut spans), caption mask (captions.caption_masks).
Shares reported for the bottom 20% band and the right 15% band (where the Shorts UI sits).
Line boil: mean |diff| on edge pixels across runs of frames whose global MAD < 1 (true holds).
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames
from captions import caption_masks

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('cuts'); ap.add_argument('--json'); ap.add_argument('--png')
    a = ap.parse_args()
    fr = load_frames(a.video, 360); n, H, W = fr.shape[:3]
    skip = set()
    for c in json.load(open(a.cuts))['cuts']:
        skip.update(range(c['span'][0], c['span'][1] + 2))
    E = np.zeros((160, 90)); D = np.zeros((160, 90)); prev = None; boil = []; hold = []
    for i in range(n):
        g = cv2.cvtColor(np.asarray(fr[i]), cv2.COLOR_RGB2GRAY)
        e = cv2.Canny(g, 60, 140) > 0
        E += cv2.resize(e.astype(np.float32), (90, 160), interpolation=cv2.INTER_AREA)
        if prev is not None and i not in skip:
            d = np.abs(g.astype(np.float32) - prev)
            D += cv2.resize(d, (90, 160), interpolation=cv2.INTER_AREA)
            if d.mean() < 1.0: boil.append(float(d[e].mean()) if e.any() else 0); hold.append(i)
        prev = g.astype(np.float32)
    M, (y0, y1), _, _ = caption_masks(a.video)
    C = np.zeros((H, W)); C[y0:y1] = M.mean(0); C = cv2.resize(C, (90, 160), interpolation=cv2.INTER_AREA)
    def shares(X):
        t = X.sum(); return dict(bottom20=float(X[int(0.8 * 160):].sum() / t), right15=float(X[:, int(0.85 * 90):].sum() / t),
                                 centre_x_mean=float((X.sum(0) * np.arange(90)).sum() / t / 90), centre_y_mean=float((X.sum(1) * np.arange(160)).sum() / t / 160))
    res = dict(edges=shares(E), motion=shares(D), captions=shares(C + 1e-9),
               area_bottom20=0.2, area_right15=0.15,
               line_boil_on_holds=dict(n_hold_frames=len(boil), mean_edge_diff=float(np.mean(boil)) if boil else None, hold_frames=hold[:40]))
    print(json.dumps(res, indent=1))
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    if a.png:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        fig, ax = plt.subplots(1, 3, figsize=(9, 5.5))
        for k, (X, t) in enumerate([(E, 'edge density (detail)'), (D, 'frame change (motion)'), (C, 'captions')]):
            ax[k].imshow(X, cmap='magma'); ax[k].set_title(t, fontsize=9); ax[k].axhline(0.8 * 160, color='c'); ax[k].axvline(0.85 * 90, color='c')
            ax[k].set_xticks([]); ax[k].set_yticks([])
        plt.tight_layout(); plt.savefig(a.png, dpi=80)

if __name__ == '__main__':
    main()
