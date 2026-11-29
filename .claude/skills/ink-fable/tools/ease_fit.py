"""ease_fit.py — fit the spacing of one move (position vs frame) to the easing families used in the kit.

Usage (module): from ease_fit import fit; r = fit(positions)   # 1-D array, one value per frame
  -> dict(model, k, rmse, frames, overshoot_pct, settle_frames, anticipation_pct, all={model: rmse})
Models on u in [0,1] (u = frame / (frames-1)), p normalised so start=0, end(rest)=1:
  linear            p = u
  ease_out(k)       p = 1-(1-u)^k
  ease_in(k)        p = u^k
  ease_inout(k)     p = u<.5 ? .5(2u)^k : 1-.5(2(1-u))^k
  spring(z,w)       p = 1 - e^{-z w u}(cos(wd u) + z w/wd sin(wd u)),  wd = w sqrt(1-z^2)   (underdamped)
Overshoot = max(p)-1 (in % of the move). Anticipation = -min(p) before the main motion (in %).
CLI: python3 ease_fit.py "0,1,3,7,..."   prints the fit.
"""
import sys
import numpy as np

def _models():
    ks = np.linspace(1.2, 6, 49)
    M = [('linear', None, lambda u, k=None: u)]
    for k in ks:
        M.append(('ease_out', round(float(k), 2), lambda u, k=k: 1 - (1 - u) ** k))
        M.append(('ease_in', round(float(k), 2), lambda u, k=k: u ** k))
        M.append(('ease_inout', round(float(k), 2), lambda u, k=k: np.where(u < .5, .5 * (2 * u) ** k, 1 - .5 * (2 * (1 - u)) ** k)))
    for z in np.linspace(0.15, 0.95, 17):
        for w in np.linspace(4, 30, 27):
            wd = w * np.sqrt(1 - z * z)
            M.append(('spring', (round(float(z), 2), round(float(w), 1)),
                      lambda u, z=z, w=w, wd=wd: 1 - np.exp(-z * w * u) * (np.cos(wd * u) + z * w / wd * np.sin(wd * u))))
    return M
_M = _models()

def normalise(p):
    p = np.asarray(p, float); p = p - p[0]
    end = np.median(p[-3:]) if len(p) > 6 else p[-1]
    if abs(end) < 1e-9: return None
    return p / end

def fit(pos):
    p = normalise(pos)
    if p is None or len(p) < 4: return None
    u = np.linspace(0, 1, len(p))
    best = None; allr = {}
    for name, k, f in _M:
        e = float(np.sqrt(np.mean((f(u) - p) ** 2)))
        if name not in allr or e < allr[name][0]: allr[name] = (e, k)
        if best is None or e < best[0]: best = (e, name, k)
    over = float(max(0, p.max() - 1) * 100)
    i_main = int(np.argmax(np.abs(p) > 0.1)) if np.any(np.abs(p) > 0.1) else 0
    antic = float(max(0, -p[:max(1, i_main)].min()) * 100)
    settle = next((i for i in range(len(p)) if np.all(np.abs(p[i:] - 1) < 0.05)), len(p))
    return dict(model=best[1], k=best[2], rmse=round(best[0], 4), frames=len(p), overshoot_pct=round(over, 1),
                settle_frames=int(settle), anticipation_pct=round(antic, 1),
                all={n: dict(rmse=round(v[0], 4), k=v[1]) for n, v in allr.items()})

if __name__ == '__main__':
    print(fit([float(x) for x in sys.argv[1].split(',')]))
