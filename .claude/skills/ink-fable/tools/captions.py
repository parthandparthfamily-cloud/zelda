"""captions.py — measure burned-in captions frame by frame (no OCR needed).

Usage: python3 captions.py VIDEO [--words words.json] [--json OUT.json] [--band 0.68 0.90]
Caption pixels = saturated yellow fill (OpenCV H 15-35, S>110, V>140) inside the band, in compact text-like rows.
Per frame: present?, bbox (fractions of W/H), fill colour, opacity proxy (fill saturation relative to the chunk's
max). Chunks = runs of frames where the bbox is stable (a new chunk starts when the bbox width or centre jumps).
Reports: share of time captioned, chunk durations, fade-in frames, gap frames between chunks, x-height/cap-height
as % H, centre y, width as % W, and (with --words, a {words:[{word,start,end}]} file) words per chunk and the lead
of the chunk's first visible frame vs. its first word start.
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames, video_info

def caption_masks(video, cy=0.786, half=0.032, fill=(212, 181, 0)):
    """Boolean caption masks per frame in the line band cy±half (fractions of H), 360-wide cache.
    Fill = pixels close to the caption fill colour; text = fill pixels within 3 px of a near-black outline pixel."""
    fr = load_frames(video, 360); n, H, W = fr.shape[:3]
    y0, y1 = int((cy - half) * H), int((cy + half) * H)
    fill = np.array(fill, np.float32); out = np.zeros((n, y1 - y0, W), bool)
    k = np.ones((7, 7), np.uint8)
    for i in range(n):
        f = np.asarray(fr[i])[y0:y1].astype(np.float32)
        m = (np.linalg.norm(f - fill, axis=2) < 70)
        dark = (f.max(2) < 60).astype(np.uint8)
        out[i] = m & cv2.dilate(dark, k).astype(bool)
    return out, (y0, y1), H, W

def iou(a, b):
    u = (a | b).sum()
    return (a & b).sum() / u if u else 1.0

def measure(video, cy=0.786):
    M, (y0, y1), H, W = caption_masks(video, cy)
    fps = video_info(video)['fps']; n = len(M)
    cnt = M.reshape(n, -1).sum(1)
    on = cnt >= 40
    # chunk boundaries: caption mask changes (low IoU between consecutive 'on' frames) or caption off
    ch = []; cur = None
    for i in range(n):
        if not on[i]:
            if cur: ch.append(cur); cur = None
            continue
        if cur is not None and iou(cv2.dilate(M[i].astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool), M[cur['ref']]) < 0.35 \
                and iou(cv2.dilate(M[cur['ref']].astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool), M[i]) < 0.35:
            ch.append(cur); cur = None
        if cur is None: cur = dict(f0=i, f1=i, ref=i, cnts=[int(cnt[i])])
        else:
            cur['f1'] = i; cur['cnts'].append(int(cnt[i]))
            if cnt[i] > cnt[cur['ref']]: cur['ref'] = i
    if cur: ch.append(cur)
    ch = [c for c in ch if c['f1'] - c['f0'] >= 3]
    for c in ch:
        m = M[c['ref']]; ys, xs = np.nonzero(m)
        c['x0'] = float(np.percentile(xs, 0.5) / W); c['x1'] = float(np.percentile(xs, 99.5) / W)
        c['w'] = c['x1'] - c['x0']; c['cx'] = (c['x0'] + c['x1']) / 2
        c['cy'] = float((np.percentile(ys, 50) + y0) / H); c['h'] = float((np.percentile(ys, 98) - np.percentile(ys, 2)) / H)
        cn = np.array(c['cnts']); c['fade_in_frames'] = int(np.argmax(cn >= 0.85 * cn.max()))
        c['t0'] = c['f0'] / fps; c['t1'] = (c['f1'] + 1) / fps; c['dur'] = c['t1'] - c['t0']
        del c['cnts'], c['ref']
    rows = [dict(i=i, on=bool(on[i])) for i in range(n)]
    return rows, fps, ch

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--words'); ap.add_argument('--json')
    
    a = ap.parse_args()
    rows, fps, ch = measure(a.video)
    on = np.array([r['on'] for r in rows])
    res = dict(share_on=float(on.mean()), n_chunks=len(ch))
    d = np.array([c['dur'] for c in ch]); res['chunk_dur_p10_50_90'] = [float(np.percentile(d, p)) for p in (10, 50, 90)]
    res['fade_in_frames_median'] = float(np.median([c['fade_in_frames'] for c in ch]))
    gaps = [ (b['f0'] - a_['f1'] - 1) for a_, b in zip(ch, ch[1:])]
    res['gap_frames_p10_50_90'] = [float(np.percentile(gaps, p)) for p in (10, 50, 90)]
    res['gap_zero_share'] = float(np.mean(np.array(gaps) <= 0))
    res['centre_y_median'] = float(np.median([c['cy'] for c in ch])); res['text_height_pctH_median'] = float(np.median([c['h'] for c in ch]) * 100)
    res['width_pctW_p10_50_90'] = [float(np.percentile([c['w'] for c in ch], p) * 100) for p in (10, 50, 90)]
    if a.words:
        words = json.load(open(a.words))['words']
        st = np.array([w['start'] for w in words]); en = np.array([w['end'] for w in words])
        # assign each word to the chunk visible at the word's midpoint (or the next chunk to start)
        per = [[] for _ in ch]
        for k, w in enumerate(words):
            mid = (w['start'] + w['end']) / 2
            j = next((j for j, c in enumerate(ch) if c['t0'] - 0.25 <= mid < c['t1'] + 0.05), None)
            if j is None: j = int(np.argmin([abs(c['t0'] - w['start']) for c in ch]))
            per[j].append(k)
        leads = []; tails = []
        for c, ws in zip(ch, per):
            c['words'] = ' '.join(words[k]['word'] for k in ws); c['n_words'] = len(ws)
            if ws:
                c['lead_s'] = round(words[ws[0]]['start'] - c['t0'], 3); leads.append(c['lead_s'])
                c['tail_s'] = round(c['t1'] - words[ws[-1]]['end'], 3); tails.append(c['tail_s'])
        res['words_per_chunk_p10_50_90'] = [float(np.percentile([c['n_words'] for c in ch], p)) for p in (10, 50, 90)]
        res['words_per_chunk_hist'] = {str(k): int(v) for k, v in zip(*np.unique([c['n_words'] for c in ch], return_counts=True))}
        res['lead_s_p10_50_90'] = [float(np.percentile(leads, p)) for p in (10, 50, 90)]
        res['tail_s_p10_50_90'] = [float(np.percentile(tails, p)) for p in (10, 50, 90)]
    res['chunks'] = [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in c.items()} for c in ch]
    print(json.dumps({k: v for k, v in res.items() if k != 'chunks'}, indent=1))
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    return res

if __name__ == '__main__':
    main()
