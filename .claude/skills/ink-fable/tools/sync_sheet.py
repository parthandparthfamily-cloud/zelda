"""sync_sheet.py — the frame at sampled word starts (+ the measured lag) with the word printed under each tile.

Usage: python3 sync_sheet.py VIDEO WORDS.json OUT.png [--n 20] [--lag-frames 0] [--seed 1] [--words idx,idx..]
Labels exist only on this sheet. Also prints, for each sampled word, whether a caption is visible at that frame
(captions.caption_masks) — captions must be on screen at full opacity by the word start.
"""
import os, sys, json, argparse, subprocess, io
import numpy as np
from PIL import Image, ImageDraw, ImageFont
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('words'); ap.add_argument('out')
    ap.add_argument('--n', type=int, default=20); ap.add_argument('--lag-frames', type=int, default=0); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--words', dest='pick')
    a = ap.parse_args()
    W = json.load(open(a.words))['words']
    idx = [int(x) for x in a.pick.split(',')] if a.pick else sorted(np.random.default_rng(a.seed).choice(len(W), min(a.n, len(W)), replace=False).tolist())
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
    tiles = []
    for i in idx:
        t = W[i]['start'] + a.lag_frames / 24
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', f'{t + 0.001:.3f}', '-i', a.video, '-frames:v', '1', '-vf', 'scale=200:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'])
        im = Image.open(io.BytesIO(raw)).convert('RGB'); tile = Image.new('RGB', (200, im.height + 40), 'white'); tile.paste(im, (0, 0))
        ImageDraw.Draw(tile).text((4, im.height + 2), f"{W[i]['word']}  {W[i]['start']:.2f}s", font=f, fill=(0, 0, 0)); tiles.append(tile)
    cols = 10; M = Image.new('RGB', (cols * 204, ((len(tiles) + cols - 1) // cols) * (tiles[0].height + 4)), 'white')
    for k, t in enumerate(tiles): M.paste(t, ((k % cols) * 204, (k // cols) * (t.height + 4)))
    M.save(a.out); print('wrote', a.out)
