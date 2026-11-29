"""drawing_rate.py — share of drawn (character) motion animated on 1s / 2s / 3s, after removing camera motion.

Usage: python3 drawing_rate.py CAM.npz CUTS.json [--json OUT.json] [--min-resid 2.0] [--hold-ratio 0.65]
CAM.npz from camera_residual.py. A frame inside a moving stretch is a HELD drawing when its residual is below
hold_ratio x the larger neighbour (the camera still moves it, but the drawing didn't change). Between two
consecutive "new drawing" frames, 0 held frames = on 1s, 1 = on 2s, 2 = on 3s, >=3 = hold.
Reports overall shares and per shot.
"""
import json, argparse
import numpy as np

def classify(r, min_resid=2.0, ratio=0.65):
    n = len(r); new = np.zeros(n, bool); valid = np.zeros(n, bool)
    for i in range(1, n - 1):
        if not np.isfinite(r[i]) or not np.isfinite(r[i - 1]) or not np.isfinite(r[i + 1]): continue
        nb = max(r[i - 1], r[i + 1])
        if max(nb, r[i]) < min_resid: continue
        valid[i] = True
        new[i] = r[i] >= ratio * nb
    return new, valid

def runs(new, valid, f0, f1):
    cnt = {1: 0, 2: 0, 3: 0, 'hold': 0}
    idx = [i for i in range(f0, f1) if valid[i] and new[i]]
    for a, b in zip(idx, idx[1:]):
        if not all(valid[a:b + 1]): continue
        gap = b - a
        key = gap if gap in (1, 2, 3) else 'hold'
        cnt[key] += gap  # weight by frames covered
    return cnt

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cam'); ap.add_argument('cuts'); ap.add_argument('--json')
    ap.add_argument('--min-resid', type=float, default=2.0); ap.add_argument('--hold-ratio', type=float, default=0.65)
    a = ap.parse_args()
    d = np.load(a.cam); r = d['resid']
    shots = json.load(open(a.cuts))['shots']
    new, valid = classify(r, a.min_resid, a.hold_ratio)
    tot = runs(new, valid, 0, len(r)); s = sum(tot.values()) or 1
    res = dict(overall={str(k): round(v / s, 3) for k, v in tot.items()}, per_shot=[])
    for sh in shots:
        c = runs(new, valid, sh['start_frame'], sh['end_frame']); ss = sum(c.values())
        res['per_shot'].append(dict(id=sh['id'], start=sh['start'], frames=ss,
                                    **{f'on{k}' if k != 'hold' else 'hold': round(v / ss, 2) if ss else None for k, v in c.items()}))
    res['frames_with_drawn_motion_share'] = float(valid.mean())
    print(json.dumps(res['overall']), 'drawn-motion frames share', round(res['frames_with_drawn_motion_share'], 3))
    for p in res['per_shot']: print(p)
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)

if __name__ == '__main__':
    main()
