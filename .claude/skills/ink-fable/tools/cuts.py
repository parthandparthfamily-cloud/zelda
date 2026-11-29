"""cuts.py — cut / transition list + shot-length stats.

Usage: python3 cuts.py STATS.npz OUT.json [--hist 0.22] [--mad 24] [--merge 3] [--force F1,F2,..] [--drop F1,..]
  STATS.npz from frame_stats.py. A frame i is a cut candidate when hist[i] > --hist and mad_nocap[i] > 0.5*--mad,
  or mad_nocap[i] > 2*--mad. Candidates within --merge frames are one transition (span recorded: a whip/blur
  transition is a span > 1 frame). --force/--drop add or remove cut frames found by eye on every-frame sheets.
Output: {fps, n, cuts:[{frame, t, span}], shots:[{id,start_frame,end_frame,start,end,dur}], stats:{...}}
"""
import json, argparse
import numpy as np

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('stats'); ap.add_argument('out')
    ap.add_argument('--hist', type=float, default=0.22); ap.add_argument('--mad', type=float, default=24)
    ap.add_argument('--merge', type=int, default=3); ap.add_argument('--force', default=''); ap.add_argument('--drop', default='')
    a = ap.parse_args()
    d = np.load(a.stats); fps = float(d['fps']); h = d['hist']; m = d['mad_nocap']; n = len(h)
    cand = [i for i in range(1, n) if (h[i] > a.hist and m[i] > 0.5 * a.mad) or m[i] > 2 * a.mad]
    force = [int(x) for x in a.force.split(',') if x]; drop = set(int(x) for x in a.drop.split(',') if x)
    cand = sorted(set(c for c in cand if c not in drop) | set(force))
    groups = []
    for c in cand:
        if groups and c - groups[-1][-1] <= a.merge: groups[-1].append(c)
        else: groups.append([c])
    cuts = []
    for g in groups:
        if any(x in drop for x in g): continue
        k = max(g, key=lambda x: h[x])  # the frame with the biggest histogram jump = the cut frame
        cuts.append(dict(frame=int(k), t=round(k / fps, 3), span=[int(g[0]), int(g[-1])]))
    bounds = [0] + [c['frame'] for c in cuts] + [n]
    shots = [dict(id=i + 1, start_frame=bounds[i], end_frame=bounds[i + 1], start=round(bounds[i] / fps, 3),
                  end=round(bounds[i + 1] / fps, 3), dur=round((bounds[i + 1] - bounds[i]) / fps, 3)) for i in range(len(bounds) - 1)]
    durs = np.array([s['dur'] for s in shots])
    T = n / fps
    per10 = [int(sum(1 for c in cuts if s <= c['t'] < s + 10)) for s in np.arange(0, T, 10)]
    stats = dict(n_cuts=len(cuts), n_shots=len(shots), shot_median=float(np.median(durs)), shot_p10=float(np.percentile(durs, 10)),
                 shot_p90=float(np.percentile(durs, 90)), shot_mean=float(durs.mean()), cuts_per_10s=per10,
                 cuts_per_10s_hook_0_10=per10[0], cuts_per_10s_mid=float(np.mean(per10[1:-1])) if len(per10) > 2 else None,
                 cuts_per_10s_last=per10[-1], multi_frame_transitions=sum(1 for c in cuts if c['span'][1] > c['span'][0]))
    json.dump(dict(fps=fps, n=n, cuts=cuts, shots=shots, stats=stats), open(a.out, 'w'), indent=1)
    print(json.dumps(stats, indent=1))
    print(' '.join(f"{c['t']:.2f}{'*' if c['span'][1] > c['span'][0] else ''}" for c in cuts))

if __name__ == '__main__':
    main()

def stats_from_manual(path, out):
    """Shot stats from a hand-verified transitions.json ({fps,n,cuts:[{frame,type,span}]})."""
    j = json.load(open(path)); fps = j['fps']; n = j['n']
    bounds = [0] + [c['frame'] for c in j['cuts']] + [n]
    shots = [dict(id=i + 1, start_frame=bounds[i], end_frame=bounds[i + 1], start=round(bounds[i] / fps, 3),
                  end=round(bounds[i + 1] / fps, 3), dur=round((bounds[i + 1] - bounds[i]) / fps, 3)) for i in range(len(bounds) - 1)]
    durs = np.array([s['dur'] for s in shots]); T = n / fps
    per10 = [int(sum(1 for c in j['cuts'] if s <= c['frame'] / fps < s + 10)) for s in np.arange(0, T, 10)]
    types = {}
    for c in j['cuts']: types[c['type']] = types.get(c['type'], 0) + 1
    spans = [c['span'][1] - c['span'][0] + 1 for c in j['cuts'] if c['type'] != 'hard']
    st = dict(n_cuts=len(j['cuts']), n_shots=len(shots), shot_median=float(np.median(durs)), shot_p10=float(np.percentile(durs, 10)),
              shot_p90=float(np.percentile(durs, 90)), shot_mean=float(durs.mean()), cuts_per_10s=per10, transition_types=types,
              transition_span_frames_median=float(np.median(spans)) if spans else 0, first_cut_s=j['cuts'][0]['frame'] / fps)
    json.dump(dict(j, shots=shots, stats=st), open(out, 'w'), indent=1)
    return st
