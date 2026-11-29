"""easing_study.py — measure + fit the spacing of a list of moves, save one plot per move.

Usage: python3 easing_study.py VIDEO CAM.npz MOVES.json OUTDIR [--json OUT.json]
MOVES.json: [{"name":..., "kind":"camera_zoom|camera_tx|camera_ty|track|track_size",
              "frames":[a,b], "roi":[x0,y0,x1,y1] (fractions, track only), "colors":["#hex",...], "tol":22,
              "axis":"y|x|path", "note":"..."}]
  camera_* : cumulative camera zoom (log) / translation from camera_residual.py
  track    : centroid of pixels within Lab distance `tol` of any listed colour inside the ROI (largest blob)
  track_size: bbox height*width sqrt of that blob (growth of an element approaching camera)
For each move: positions, fit (ease_fit.fit), squash/stretch (bbox aspect min/max vs first frame), arc
(max perpendicular deviation of the path from its chord, % of chord length) and a PNG plot (position vs frame
with the fitted curve, and the 2-D path for tracks).
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames
from ease_fit import fit, normalise
from palette import lab

def hex2rgb(h): h = h.lstrip('#'); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]

def track(fr, a, b, roi, colors, tol):
    H, W = fr.shape[1:3]; x0, y0, x1, y1 = int(roi[0] * W), int(roi[1] * H), int(roi[2] * W), int(roi[3] * H)
    cl = lab(np.array([hex2rgb(c) for c in colors]))
    pts = []
    for i in range(a, b + 1):
        f = np.asarray(fr[i])[y0:y1, x0:x1]
        L = lab(f.reshape(-1, 3)).reshape(f.shape[0], f.shape[1], 3)
        d = np.min(np.stack([np.linalg.norm(L - c, axis=2) for c in cl]), 0)
        m = (d < tol).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        nl, lbl, st, cen = cv2.connectedComponentsWithStats(m)
        if nl <= 1: pts.append([np.nan] * 5); continue
        j = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        bx, by, bw, bh, ar = st[j]
        pts.append([(cen[j][0] + x0) / H * 100, (cen[j][1] + y0) / H * 100, bw / H * 100, bh / H * 100, ar])
    return np.array(pts)  # x,y in %H units; bbox w,h in %H

def arc_dev(xy):
    p = xy[np.all(np.isfinite(xy), 1)]
    if len(p) < 3: return None
    a, b = p[0], p[-1]; ch = b - a; L = np.linalg.norm(ch)
    if L < 1e-6: return None
    nrm = np.array([-ch[1], ch[0]]) / L
    dev = (p - a) @ nrm
    return float(dev[np.argmax(np.abs(dev))] / L * 100)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('cam'); ap.add_argument('moves'); ap.add_argument('outdir'); ap.add_argument('--json')
    a = ap.parse_args(); os.makedirs(a.outdir, exist_ok=True)
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fr = load_frames(a.video, 360); C = np.load(a.cam)
    out = []
    for mv in json.load(open(a.moves)):
        f0, f1 = mv['frames']; kind = mv['kind']; extra = {}
        if kind.startswith('camera'):
            key = {'camera_zoom': 'scale', 'camera_tx': 'tx', 'camera_ty': 'ty'}[kind]
            v = C[key][f0 + 1:f1 + 1].astype(float); v = np.log(v) if key == 'scale' else v
            v = np.nan_to_num(v); pos = np.concatenate([[0], np.cumsum(v)])
            extra['total'] = float(np.exp(pos[-1]) - 1) * 100 if key == 'scale' else float(pos[-1])
            extra['unit'] = '% zoom' if key == 'scale' else '%H'
            xy = None
        else:
            P = track(fr, f0, f1, mv['roi'], mv['colors'], mv.get('tol', 22))
            ok = np.all(np.isfinite(P[:, :2]), 1)
            idx = np.arange(len(P))
            for c in range(P.shape[1]):
                P[:, c] = np.interp(idx, idx[np.isfinite(P[:, c])], P[np.isfinite(P[:, c]), c]) if np.isfinite(P[:, c]).sum() > 1 else P[:, c]
            xy = P[:, :2]
            if kind == 'track_size': pos = np.sqrt(P[:, 2] * P[:, 3]); extra['unit'] = 'size %H'
            else:
                ax_ = mv.get('axis', 'path')
                if ax_ == 'x': pos = P[:, 0]
                elif ax_ == 'y': pos = P[:, 1]
                else: pos = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(xy, axis=0), axis=1))])
                extra['unit'] = '%H'
            extra['total'] = float(pos[-1] - pos[0])
            asp = P[:, 3] / np.maximum(P[:, 2], 1e-6); extra['aspect_ratio_range_vs_first'] = [round(float(np.nanmin(asp) / asp[0]), 2), round(float(np.nanmax(asp) / asp[0]), 2)]
            extra['arc_deviation_pct_of_chord'] = arc_dev(xy)
            extra['tracked_frames_share'] = float(ok.mean())
        r = fit(pos)
        spd = np.abs(np.diff(pos)); extra['peak_speed_per_frame'] = float(spd.max()) if len(spd) else 0
        extra['peak_at'] = float(np.argmax(spd) / max(1, len(spd) - 1)) if len(spd) else 0
        item = dict(name=mv['name'], kind=kind, frames=[f0, f1], t=round(f0 / 24, 2), note=mv.get('note', ''), fit=r, **extra,
                    positions=[round(float(x), 3) for x in pos])
        out.append(item)
        fig, axs = plt.subplots(1, 2 if xy is not None else 1, figsize=(10 if xy is not None else 6, 4))
        axs = np.atleast_1d(axs)
        u = np.arange(len(pos)); pn = normalise(pos)
        if pn is not None:
            axs[0].plot(u, pn, 'ko-', ms=4, label='measured')
            if r:
                from ease_fit import _M
                f = next(ff for nn, kk, ff in _M if nn == r['model'] and kk == r['k'])
                axs[0].plot(np.linspace(0, len(pos) - 1, 100), f(np.linspace(0, 1, 100)), 'r-', label=f"{r['model']} {r['k']} rmse {r['rmse']}")
        axs[0].set_xlabel('frame'); axs[0].set_ylabel('normalised position'); axs[0].legend(fontsize=7); axs[0].grid(alpha=.3)
        axs[0].set_title(f"{mv['name']} #{f0}-{f1}", fontsize=9)
        if xy is not None:
            axs[1].plot(xy[:, 0], -xy[:, 1], 'o-', ms=4); axs[1].set_aspect('equal'); axs[1].set_title('path (screen, %H units)', fontsize=9); axs[1].grid(alpha=.3)
        plt.tight_layout(); plt.savefig(os.path.join(a.outdir, f"ease_{mv['name']}.png"), dpi=70); plt.close()
        fr_ = r or {}
        print(f"{mv['name']:28s} {kind:12s} {f1-f0+1:3d}f  {fr_.get('model')} {fr_.get('k')} rmse={fr_.get('rmse')} over={fr_.get('overshoot_pct')} antic={fr_.get('anticipation_pct')} total={extra.get('total'):.1f}{extra.get('unit')} arc={extra.get('arc_deviation_pct_of_chord')} asp={extra.get('aspect_ratio_range_vs_first')}")
    if a.json: json.dump(out, open(a.json, 'w'), indent=1)

if __name__ == '__main__':
    main()
