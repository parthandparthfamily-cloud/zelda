"""hook_loop_blur.py — hook timing, loop seam similarity, and motion-blur/smear frame statistics.

Usage: python3 hook_loop_blur.py VIDEO CUTS.json STATS.npz [--json OUT.json]
Blur frames: Laplacian variance (sharpness) below 35% of the running shot median → a blurred (whip / smear /
fast move) frame. Reported: share of frames, share that fall inside transition spans, longest blurred run.
Loop: SSIM-like grey correlation + mean colour distance between the last and first frames; caption presence at
the start/end.
"""
import sys, os, json, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from vidcache import load_frames, video_info

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('cuts'); ap.add_argument('stats'); ap.add_argument('--json')
    a = ap.parse_args()
    fr = load_frames(a.video, 360); n = len(fr); fps = video_info(a.video)['fps']
    J = json.load(open(a.cuts)); cuts = J['cuts']; shots = J['shots']
    sharp = np.array([cv2.Laplacian(cv2.cvtColor(np.asarray(fr[i]), cv2.COLOR_RGB2GRAY), cv2.CV_32F).var() for i in range(n)])
    blur = np.zeros(n, bool)
    for s in shots:
        seg = sharp[s['start_frame']:s['end_frame']]; med = np.median(seg)
        blur[s['start_frame']:s['end_frame']] = seg < 0.35 * med
    inspan = np.zeros(n, bool)
    for c in cuts: inspan[c['span'][0]:c['span'][1] + 1] = True
    runs = []; r = 0
    for b in blur:
        if b: r += 1
        elif r: runs.append(r); r = 0
    S = np.load(a.stats)
    f0 = np.asarray(fr[0]).astype(np.float32); fl = np.asarray(fr[-1]).astype(np.float32)
    g0 = cv2.cvtColor(np.uint8(f0), cv2.COLOR_RGB2GRAY).astype(np.float32); gl = cv2.cvtColor(np.uint8(fl), cv2.COLOR_RGB2GRAY).astype(np.float32)
    corr = float(np.corrcoef(g0.ravel(), gl.ravel())[0, 1])
    res = dict(blur_frame_share=float(blur.mean()), blur_frames_in_transitions_share=float((blur & inspan).sum() / max(1, blur.sum())),
               blur_runs_p50_max=[float(np.median(runs)) if runs else 0, int(max(runs)) if runs else 0], n_blur_runs=len(runs),
               blur_frames_outside_transitions=[int(i) for i in np.nonzero(blur & ~inspan)[0]][:60],
               hook=dict(first_frame_mad_nonzero=bool(S['mad_nocap'][1] > 1), first_cut_s=cuts[0]['frame'] / fps, duration_s=n / fps),
               loop=dict(first_last_grey_corr=corr, first_last_mean_rgb_dist=float(np.linalg.norm(f0.mean((0, 1)) - fl.mean((0, 1)))),
                         first_mean_rgb=f0.mean((0, 1)).round(1).tolist(), last_mean_rgb=fl.mean((0, 1)).round(1).tolist(),
                         last_shot_dur_s=shots[-1]['dur']))
    print(json.dumps(res, indent=1))
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)

if __name__ == '__main__':
    main()
