"""cut_boundaries.py — sheet of frames around every cut, to verify / classify transitions by eye.

Usage: python3 cut_boundaries.py VIDEO CUTS.json OUTPREFIX [--before 3] [--after 3] [--width 110] [--per 16]
Each row = one cut: frames c-before .. c+after-1, the cut frame outlined in red.
"""
import sys, os, json, argparse
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames, video_info
from sheets import tile, font

ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('cuts'); ap.add_argument('out')
ap.add_argument('--before', type=int, default=3); ap.add_argument('--after', type=int, default=3)
ap.add_argument('--width', type=int, default=110); ap.add_argument('--per', type=int, default=16)
a = ap.parse_args()
fr = load_frames(a.video); fps = video_info(a.video)['fps']; n = len(fr)
cuts = json.load(open(a.cuts))['cuts']
rows = []
for k, c in enumerate(cuts):
    ts = []
    for i in range(c['frame'] - a.before, c['frame'] + a.after):
        i = min(max(i, 0), n - 1); t = tile(fr, i, a.width, '', fps)
        if i == c['frame']: ImageDraw.Draw(t).rectangle((0, 0, t.width - 1, t.height - 1), outline=(255, 0, 0), width=3)
        ts.append(t)
    lab = Image.new('RGB', (60, ts[0].height), 'white'); ImageDraw.Draw(lab).text((4, 4), f'C{k+1}', font=font(16), fill=(0, 0, 0))
    row = Image.new('RGB', (60 + len(ts) * (a.width + 2), ts[0].height), 'white'); row.paste(lab, (0, 0))
    for j, t in enumerate(ts): row.paste(t, (60 + j * (a.width + 2), 0))
    rows.append(row)
for p in range(0, len(rows), a.per):
    chunk = rows[p:p + a.per]; cols = 2
    W = Image.new('RGB', (cols * (chunk[0].width + 10), ((len(chunk) + 1) // cols) * (chunk[0].height + 4)), 'white')
    for j, r in enumerate(chunk): W.paste(r, ((j % cols) * (r.width + 10), (j // cols) * (r.height + 4)))
    W.save(f'{a.out}_{p // a.per}.png')
print(len(rows), 'cuts')
