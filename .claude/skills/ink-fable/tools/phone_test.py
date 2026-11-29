"""phone_test.py — how frames read on a phone: 360 px wide, neutral grey boxes where the Shorts UI sits.

Usage: python3 phone_test.py OUT.png FRAME.png [FRAME.png ...]   (or --video V --times 1,5,9)
Grey boxes (no branding): right action column x 0.85–1.0, y 0.45–0.92; bottom title/channel band y 0.82–1.0 (left
0–0.80); top bar y 0–0.06. Captions and key action should stay clear of the boxes.
"""
import sys, argparse, subprocess
import numpy as np
from PIL import Image, ImageDraw

def ui(im):
    w, h = im.size; o = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(o)
    g = (128, 128, 128, 170)
    d.rectangle((0.85 * w, 0.45 * h, w, 0.92 * h), fill=g); d.rectangle((0, 0.82 * h, 0.80 * w, h), fill=g); d.rectangle((0, 0, w, 0.06 * h), fill=g)
    return Image.alpha_composite(im.convert('RGBA'), o).convert('RGB')

def grab(video, t):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', video, '-frames:v', '1', '-vf', 'scale=360:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'])
    import io; return Image.open(io.BytesIO(raw)).convert('RGB')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('frames', nargs='*'); ap.add_argument('--video'); ap.add_argument('--times')
    a = ap.parse_args()
    ims = [grab(a.video, float(t)) for t in a.times.split(',')] if a.video else [Image.open(f).convert('RGB').resize((360, 640), Image.LANCZOS) for f in a.frames]
    ims = [ui(i.resize((360, 640), Image.LANCZOS)) for i in ims]
    M = Image.new('RGB', (len(ims) * 364, 640), 'white')
    for k, i in enumerate(ims): M.paste(i, (k * 364, 0))
    M.save(a.out); print('wrote', a.out)
