"""motion_sync.py — motion energy, speed distribution, and picture-vs-voice sync statistics.

Usage: python3 motion_sync.py STATS.npz CAM.npz CUTS.json CAMERA.json WORDS.json [--json OUT.json] [--plot OUT.png]
  STATS.npz frame_stats.py · CAM.npz camera_residual.py · CUTS.json cuts.py · CAMERA.json camera.py ·
  WORDS.json {words:[{word,start,end}]} (sentence ends = words ending in . ? ! or followed by a pause > 0.6 s
  when no punctuation is present).
Reports:
  moving_share (MAD>1), still holds (runs of MAD<1) lengths, flow speed percentiles (%H/frame),
  visual events = cuts + camera-move starts; events per second of speech; per sentence;
  lag (frames) from each sentence start to the nearest following visual event (and from each event back to the
  nearest preceding word start); event-triggered mean motion around word starts; what happens in pauses >0.4 s.
"""
import json, argparse
import numpy as np

SENT_END = ('.', '?', '!')

def sentences(words, gap=0.6):
    starts = [0]
    for i in range(1, len(words)):
        prev = words[i - 1]
        if 'sentence_start' in words[i]:  # words.json from script_to_words.py carries the flags: one rule everywhere
            if words[i]['sentence_start']: starts.append(i)
            continue
        if prev['word'].rstrip('"”’\'').endswith(SENT_END) or words[i]['start'] - prev['end'] > gap or words[i]['word'][:1].isupper() and words[i]['start'] - prev['end'] > 0.2:
            starts.append(i)
    return starts

def main():
    ap = argparse.ArgumentParser()
    for k in ('stats', 'cam', 'cuts', 'camera', 'words'): ap.add_argument(k)
    ap.add_argument('--json'); ap.add_argument('--plot')
    a = ap.parse_args()
    S = np.load(a.stats); fps = float(S['fps']); mad = S['mad_nocap']; n = len(mad)
    words = json.load(open(a.words))['words']; cuts = json.load(open(a.cuts))['cuts']; cam = json.load(open(a.camera))
    words = [w for w in words if w['end'] < n / fps]  # partial renders (style-lock openings, beats): only the words inside the video
    res = {}
    res['moving_share'] = float((mad[1:] > 1).mean())
    runs = []; r = 0
    for x in mad[1:]:
        if x < 1: r += 1
        elif r: runs.append(r); r = 0
    res['still_hold_runs_frames'] = sorted(runs, reverse=True)[:10]
    fl = S['flow_mag'][1:] / 3.2; res['flow_speed_pctH_per_frame_p25_50_75_95'] = [float(np.percentile(fl, p)) for p in (25, 50, 75, 95)]
    fp = S['flow_p90'][1:] / 3.2; res['flow_p90_speed_pctH_per_frame_p50_95'] = [float(np.percentile(fp, p)) for p in (50, 95)]
    ev = sorted([c['frame'] for c in cuts] + [m['start'] for m in cam['moves']])
    # merge events closer than 4 frames
    evm = []
    for e in ev:
        if not evm or e - evm[-1] > 4: evm.append(e)
    res['visual_events'] = len(evm)
    speech = sum(w['end'] - w['start'] for w in words)
    span = words[-1]['end'] - words[0]['start']
    res['events_per_s'] = len(evm) / (n / fps); res['events_per_s_of_speech_span'] = len(evm) / span
    st = sentences(words); res['n_sentences'] = len(st)
    sent_t = [words[i]['start'] for i in st]
    bounds = sent_t + [words[-1]['end'] + 0.5]
    per_sent = [sum(1 for e in evm if bounds[k] - 0.2 <= e / fps < bounds[k + 1] - 0.2) for k in range(len(st))]
    res['events_per_sentence_p10_50_90'] = [float(np.percentile(per_sent, p)) for p in (10, 50, 90)]
    lags = []
    for t in sent_t:
        nx = [e / fps - t for e in evm if -0.5 <= e / fps - t <= 1.5]
        if nx: lags.append(min(nx, key=abs) * fps)
    res['sentence_start_to_nearest_event_frames_p10_50_90'] = [float(np.percentile(lags, p)) for p in (10, 50, 90)] if lags else None
    res['sentence_starts_with_event_within_12f_share'] = float(np.mean([abs(l) <= 12 for l in lags])) if lags else None
    cut_lags = []
    ws = np.array([w['start'] for w in words])
    for c in cuts:
        t = c['frame'] / fps; d = (t - ws); d = d[np.abs(d) < 1.0]
        if len(d): cut_lags.append(float(d[np.argmin(np.abs(d))] * fps))
    res['cut_minus_nearest_word_start_frames_p10_50_90'] = [float(np.percentile(cut_lags, p)) for p in (10, 50, 90)]
    # cuts relative to sentence starts specifically
    sl = []
    for c in cuts:
        t = c['frame'] / fps; d = np.array(sent_t) - t; d = d[np.abs(d) < 1.5]
        if len(d): sl.append(float(-d[np.argmin(np.abs(d))] * fps))
    res['cut_minus_nearest_sentence_start_frames_p10_50_90'] = [float(np.percentile(sl, p)) for p in (10, 50, 90)] if sl else None
    res['cuts_within_6f_of_a_sentence_start_share'] = float(np.mean([abs(x) <= 6 for x in sl])) if sl else None
    # pauses
    pauses = [(words[i]['end'], words[i + 1]['start']) for i in range(len(words) - 1) if words[i + 1]['start'] - words[i]['end'] > 0.4]
    pm = []; pe = 0; pw = 0
    for s, e in pauses:
        f0, f1 = int(s * fps), int(e * fps); pm.append(float(np.mean(mad[f0:f1 + 1])))
        k = sum(1 for x in evm if f0 - 2 <= x <= f1 + 2); pe += k; pw += k > 0
    res['pauses_gt_0p4'] = len(pauses); res['pause_mean_mad'] = float(np.mean(pm)) if pm else None
    res['overall_mean_mad'] = float(mad.mean()); res['events_inside_pauses'] = pe
    res['events_inside_pauses_share_of_pauses'] = pw / max(1, len(pauses))
    # event-triggered average motion around word starts
    win = np.arange(-12, 13); acc = []
    for w in words:
        f = int(round(w['start'] * fps))
        if 12 <= f < n - 12: acc.append(mad[f - 12:f + 13])
    eta = np.mean(acc, 0); res['word_triggered_mad'] = dict(zip([int(x) for x in win], [round(float(x), 2) for x in eta]))
    # hook
    res['first_change_frames'] = {'first_cut': cuts[0]['frame'], 'first_camera_move': cam['moves'][0]['start'] if cam['moves'] else None,
                                  'mad_first_24': [round(float(x), 1) for x in mad[:24]]}
    print(json.dumps(res, indent=1))
    if a.json: json.dump(dict(res, events=evm, sentence_starts=sent_t), open(a.json, 'w'), indent=1)
    if a.plot:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        t = np.arange(n) / fps
        fig, ax = plt.subplots(1, 1, figsize=(24, 4))
        ax.plot(t, mad, lw=.6, color='k'); ax.set_ylim(0, 50)
        for w in words: ax.axvspan(w['start'], w['end'], color='y', alpha=.25, lw=0)
        for s in sent_t: ax.axvline(s, color='b', lw=1)
        for e in evm: ax.axvline(e / fps, color='r', lw=.6, ls='--')
        ax.set_xticks(np.arange(0, n / fps + 1, 2)); ax.grid(alpha=.3); plt.tight_layout(); plt.savefig(a.plot, dpi=60)

if __name__ == '__main__':
    main()
