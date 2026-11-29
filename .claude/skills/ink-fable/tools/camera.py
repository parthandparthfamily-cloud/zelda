"""camera.py — camera statistics from camera_residual.py output.

Usage: python3 camera.py CAM.npz CUTS.json [--json OUT.json] [--plot OUT.png]
Per frame: z = log(scale) (zoom rate, + = push-in), v = |translation| in %H/frame, rot deg/frame.
States: (3-frame median smoothed) STILL |z|<0.0006 and v<0.06 ; DRIFT |z|<0.006 and v<0.6 ; MOVE otherwise (fast push/pull/pan/whip).
Moves = runs of MOVE frames (>=3 frames, gaps of 1 frame bridged). For each move: duration (frames), kind
(push/pull/pan/tilt/roll), peak speed, and the easing shape of its cumulative displacement (ease_fit.py).
"""
import sys, os, json, argparse
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))

def _med3(x):
    y = x.copy()
    for i in range(1, len(x) - 1):
        w = x[i - 1:i + 2]
        if np.all(np.isfinite(w)): y[i] = np.median(w)
    return y

def states(d):
    z = _med3(np.log(d['scale'])); v = _med3(np.hypot(d['tx'], d['ty'])); r = _med3(np.abs(d['rot']))
    st = np.full(len(z), -1)
    ok = np.isfinite(z) & np.isfinite(v)
    still = ok & (np.abs(z) < 0.0006) & (v < 0.06) & (r < 0.05)
    drift = ok & ~still & (np.abs(z) < 0.006) & (v < 0.6) & (r < 0.3)
    st[still] = 0; st[drift] = 1; st[ok & ~still & ~drift] = 2
    return st, z, v, r

def moves(st, min_len=3):
    m = (st == 2).astype(int)
    for i in range(1, len(m) - 1):
        if m[i] == 0 and m[i - 1] and m[i + 1] and st[i] != -1: m[i] = 1
    out = []; i = 0
    while i < len(m):
        if m[i]:
            j = i
            while j < len(m) and m[j]: j += 1
            if j - i >= min_len: out.append((i, j))
            i = j
        else: i += 1
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cam'); ap.add_argument('cuts'); ap.add_argument('--json'); ap.add_argument('--plot')
    a = ap.parse_args()
    d = np.load(a.cam); fps = float(d['fps'])
    st, z, v, r = states(d)
    ok = st >= 0
    res = dict(share_still=float((st[ok] == 0).mean()), share_drift=float((st[ok] == 1).mean()), share_move=float((st[ok] == 2).mean()))
    dz = z[st == 1]; dv = v[st == 1]
    if 'scale4' in d.files:  # 4-frame-baseline zoom for drift rate (see camera_residual.py)
        z4 = _med3(np.log(d['scale4'])); sel = (st == 1) & np.isfinite(z4); dz = z4[sel] if sel.sum() > 10 else dz
    res['drift_zoom_rate_pct_per_s'] = [float(np.percentile(np.abs(dz), p) * fps * 100) for p in (25, 50, 75)]
    res['drift_zoom_sign_push_share'] = float((dz > 0).mean())
    res['drift_pan_pctH_per_s'] = [float(np.percentile(dv, p) * fps) for p in (25, 50, 75)]
    mv = moves(st); items = []
    for s, e in mv:
        zz = z[s:e]; tx = d['tx'][s:e]; ty = d['ty'][s:e]; rr = d['rot'][s:e]
        tz = np.nansum(zz); ttx = np.nansum(tx); tty = np.nansum(ty); trr = np.nansum(rr)
        mag = {'zoom': abs(tz) * 60, 'pan': abs(ttx), 'tilt': abs(tty), 'roll': abs(trr) / 3}  # rough common scale
        kind = max(mag, key=mag.get)
        if kind == 'zoom': kind = 'push' if tz > 0 else 'pull'
        sp = np.hypot(tx, ty) + np.abs(zz) * 60
        items.append(dict(start=s, end=e, t=round(s / fps, 2), frames=e - s, kind=kind, total_zoom_pct=round(float((np.exp(tz) - 1) * 100), 1),
                          total_pan_pctH=round(float(ttx), 1), total_tilt_pctH=round(float(tty), 1), total_roll_deg=round(float(trr), 1),
                          peak_frame_offset=int(np.nanargmax(sp)), peak_speed=round(float(np.nanmax(sp)), 2)))
    res['moves'] = items
    res['n_moves'] = len(items); T = len(z) / fps
    res['moves_per_10s'] = round(len(items) / T * 10, 2)
    if items:
        fr = np.array([m['frames'] for m in items]); res['move_frames_p10_50_90'] = [float(np.percentile(fr, p)) for p in (10, 50, 90)]
        kinds = {}
        for m in items: kinds[m['kind']] = kinds.get(m['kind'], 0) + 1
        res['move_kinds'] = kinds
        po = np.array([m['peak_frame_offset'] / max(1, m['frames'] - 1) for m in items]); res['move_peak_position_median'] = float(np.median(po))
    print(json.dumps({k: v for k, v in res.items() if k != 'moves'}, indent=1))
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    if a.plot:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        t = np.arange(len(z)) / fps
        fig, ax = plt.subplots(3, 1, figsize=(22, 9), sharex=True)
        ax[0].plot(t, z * 100, lw=.7); ax[0].set_ylabel('zoom %/frame'); ax[0].set_ylim(-6, 6)
        ax[1].plot(t, d['tx'], lw=.7, label='tx'); ax[1].plot(t, d['ty'], lw=.7, label='ty'); ax[1].legend(); ax[1].set_ylabel('%H/frame'); ax[1].set_ylim(-8, 8)
        ax[2].scatter(t, st, s=2); ax[2].set_ylabel('state 0 still 1 drift 2 move')
        for x in ax: x.grid(alpha=.3); x.set_xticks(np.arange(0, T + 1, 2))
        for c in json.load(open(a.cuts))['cuts']:
            for x in ax: x.axvline(c['frame'] / fps, color='r', lw=.5)
        plt.tight_layout(); plt.savefig(a.plot, dpi=60)

if __name__ == '__main__':
    main()
