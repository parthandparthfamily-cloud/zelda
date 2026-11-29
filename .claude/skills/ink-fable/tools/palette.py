"""palette.py — k-means palette of a video (or a folder of frames) with frequencies.

Usage: python3 palette.py VIDEO --json OUT.json [--k 24] [--every 12] [--swatch OUT.png]
Samples every Nth frame of the 360-wide cache, excludes the caption band (0.72-0.84 H), clusters in Lab space.
Also reports: outline colour (darkest cluster that covers >1%), share of near-black line pixels, mean saturation,
and the dominant background colour (top band 0-0.25 H).
Distance helper: palette_distance(pal_a, pal_b) = frequency-weighted mean of nearest-colour Lab distances (both ways).
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))

def lab(rgb): return cv2.cvtColor(np.uint8(rgb).reshape(-1, 1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32) * [100 / 255, 1, 1] - [0, 128, 128]

def kmeans_palette(px, k):
    from sklearn.cluster import MiniBatchKMeans
    L = lab(px)
    km = MiniBatchKMeans(k, random_state=0, n_init=3, batch_size=4096).fit(L)
    cnt = np.bincount(km.labels_, minlength=k) / len(L)
    cols = []
    for j in np.argsort(-cnt):
        rgb = np.median(px[km.labels_ == j], 0).astype(int)
        cols.append(dict(hex='#%02x%02x%02x' % tuple(rgb), rgb=rgb.tolist(), share=round(float(cnt[j]), 4), lab=[round(float(x), 1) for x in km.cluster_centers_[j]]))
    return cols

def palette_distance(a, b):
    def one(p, q):
        qa = np.array([c['lab'] for c in q]); s = 0; w = 0
        for c in p:
            d = np.min(np.linalg.norm(qa - np.array(c['lab']), axis=1)); s += d * c['share']; w += c['share']
        return s / w
    return float((one(a, b) + one(b, a)) / 2)

def frames_pixels(video, every, band=(0.72, 0.84)):
    from vidcache import load_frames
    fr = load_frames(video, 360); H = fr.shape[1]
    keep = np.ones(H, bool); keep[int(band[0] * H):int(band[1] * H)] = False
    px = []; top = []
    for i in range(0, len(fr), every):
        f = np.asarray(fr[i])[::2, ::2]; kk = keep[::2]
        px.append(f[kk].reshape(-1, 3)); top.append(f[:int(0.25 * len(kk))].reshape(-1, 3))
    return np.concatenate(px), np.concatenate(top)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--json'); ap.add_argument('--k', type=int, default=24)
    ap.add_argument('--every', type=int, default=12); ap.add_argument('--swatch')
    a = ap.parse_args()
    px, top = frames_pixels(a.video, a.every)
    rng = np.random.default_rng(0); sel = rng.choice(len(px), min(len(px), 400000), replace=False)
    pal = kmeans_palette(px[sel], a.k)
    toppal = kmeans_palette(top[rng.choice(len(top), min(len(top), 100000), replace=False)], 6)
    hsv = cv2.cvtColor(px[sel].reshape(-1, 1, 3), cv2.COLOR_RGB2HSV).reshape(-1, 3)
    dark = (px[sel].max(1) < 50).mean()
    res = dict(palette=pal, background_top_band=toppal, near_black_share=round(float(dark), 4),
               mean_saturation=round(float(hsv[:, 1].mean() / 255), 3), mean_value=round(float(hsv[:, 2].mean() / 255), 3),
               outline=min([c for c in pal if c['share'] > 0.01], key=lambda c: c['lab'][0]))
    print(json.dumps({k: v for k, v in res.items() if k != 'palette'}, indent=0)[:1500])
    for c in pal: print(c['hex'], c['share'], c['lab'])
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    if a.swatch:
        from PIL import Image, ImageDraw
        im = Image.new('RGB', (100 * 6, 60 * ((len(pal) + 5) // 6)), 'white'); d = ImageDraw.Draw(im)
        for j, c in enumerate(pal):
            x, y = (j % 6) * 100, (j // 6) * 60; d.rectangle((x, y, x + 99, y + 59), fill=tuple(c['rgb']))
            d.text((x + 3, y + 3), f"{c['hex']}\n{c['share']*100:.1f}%", fill=(255, 255, 255) if c['lab'][0] < 55 else (0, 0, 0))
        im.save(a.swatch)

if __name__ == '__main__':
    main()
