"""style_diff.py — new frames beside matching ref stills (from ref_stills/keyframes, never the reference video).

Usage: python3 style_diff.py OUT.png --pairs new1.png:ref_stills/keyframes/k03.png new2.png:auto ...
'auto' picks the ref keyframe with the closest colour histogram. Each row: new | ref, 300 px wide each, with the
Lab palette distance printed under the pair.
"""
import os, sys, glob, argparse
import numpy as np, cv2
from PIL import Image, ImageDraw

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def hist(im):
    a = np.asarray(im.convert('RGB').resize((90, 160))); h = cv2.calcHist([cv2.cvtColor(a, cv2.COLOR_RGB2HSV)], [0, 1], None, [18, 8], [0, 180, 0, 256]); return cv2.normalize(h, h)
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--pairs', nargs='+', required=True); a = ap.parse_args()
    refs = sorted(glob.glob(os.path.join(KIT, 'ref_stills', 'keyframes', '*.png')) + glob.glob(os.path.join(KIT, 'ref_stills', 'keyframes', '*.jpg')))
    rh = [(r, hist(Image.open(r))) for r in refs]
    rows = []
    for p in a.pairs:
        n, r = p.split(':', 1); ni = Image.open(n).convert('RGB')
        if r == 'auto': r = min(rh, key=lambda x: cv2.compareHist(hist(ni), x[1], cv2.HISTCMP_BHATTACHARYYA))[0]
        ri = Image.open(r).convert('RGB')
        row = Image.new('RGB', (610, 560), 'white'); row.paste(ni.resize((300, 533)), (0, 0)); row.paste(ri.resize((300, 533)), (310, 0))
        ImageDraw.Draw(row).text((4, 538), f'NEW {os.path.basename(n)}  |  REF {os.path.basename(r)}', fill=(0, 0, 0)); rows.append(row)
    cols = min(3, len(rows)); M = Image.new('RGB', (cols * 620, ((len(rows) + cols - 1) // cols) * 570), 'white')
    for k, r in enumerate(rows): M.paste(r, ((k % cols) * 620, (k // cols) * 570))
    M.save(a.out); print('wrote', a.out)
