"""style_distance.py — run the section-2 measurement tools on a render and compare with metrics.json bands.

Usage: python3 style_distance.py VIDEO [--words WORDS.json] [--cuts CUTS.json] [--out DIR] [--md TABLE.md]
VIDEO is a render (any length >= 4 s). --words: the words.json used (for captions/sync metrics).
--cuts: a hand-verified transitions file for the render (optional; otherwise cuts.py auto-detection is used, which
for renders is exact because the timeline knows its cuts — pass timeline cuts when available).
Prints a table: metric | ref | band | value | IN/OUT. Exit code 0 always; read the table.
"""
import os, sys, json, argparse, subprocess, tempfile
import numpy as np
T = os.path.dirname(os.path.abspath(__file__)); KIT = os.path.dirname(T)
sys.path.insert(0, T)

def run(*a): subprocess.check_call([sys.executable, *a], stdout=subprocess.DEVNULL)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--words'); ap.add_argument('--cuts'); ap.add_argument('--out'); ap.add_argument('--md')
    a = ap.parse_args(); M = json.load(open(os.path.join(KIT, 'metrics.json')))
    out = a.out or tempfile.mkdtemp(prefix='sd_'); os.makedirs(out, exist_ok=True); J = lambda n: os.path.join(out, n)
    run(os.path.join(T, 'frame_stats.py'), a.video, J('stats.npz'))
    if a.cuts:
        from cuts import stats_from_manual; stats_from_manual(a.cuts, J('cuts.json'))
    else:
        run(os.path.join(T, 'cuts.py'), J('stats.npz'), J('cuts.json'))
    run(os.path.join(T, 'camera_residual.py'), a.video, J('cam.npz'), '--cuts', J('cuts.json'))
    run(os.path.join(T, 'camera.py'), J('cam.npz'), J('cuts.json'), '--json', J('camera.json'))
    run(os.path.join(T, 'drawing_rate.py'), J('cam.npz'), J('cuts.json'), '--json', J('dr.json'))
    run(os.path.join(T, 'palette.py'), a.video, '--json', J('pal.json'), '--k', '16', '--every', '6')
    run(os.path.join(T, 'layout.py'), a.video, J('cuts.json'), '--json', J('layout.json'))
    run(os.path.join(T, 'hook_loop_blur.py'), a.video, J('cuts.json'), J('stats.npz'), '--json', J('hlb.json'))
    run(os.path.join(T, 'linework.py'), a.video, '--every', '12', '--json', J('lw.json'))
    rows = []
    def chk(name, v, m):
        if v is None: rows.append((name, m['ref'], m['band'], None, 'n/a')); return
        rows.append((name, m['ref'], m['band'], v, 'IN' if m['band'][0] <= v <= m['band'][1] else 'OUT'))
    C = json.load(open(J('cuts.json')))
    st = C['stats']; dur = C['n'] / C['fps']
    chk('shot length median s', st['shot_median'] if st['n_cuts'] else dur, M['cuts']['shot_median_s'])
    chk('cuts per 10 s', st['n_cuts'] / dur * 10, M['cuts']['cuts_per_10s'])
    cam = json.load(open(J('camera.json')))
    chk('camera share moving (drift+move)', 1 - cam['share_still'], dict(ref=round(1 - M['camera']['share_still']['ref'], 3), band=[0.8, 1.0]))
    chk('camera fast moves per 10 s', cam['moves_per_10s'], M['camera']['moves_per_10s'])
    chk('drift zoom median %/s', cam['drift_zoom_rate_pct_per_s'][1], M['camera']['drift_zoom_median_pct_s'])
    dr = json.load(open(J('dr.json')))
    chk('drawn motion on 2s share', dr['overall'].get('2'), M['drawing_rate']['on2_share'])
    S = np.load(J('stats.npz')); mad = S['mad_nocap'][1:]; fl = S['flow_mag'][1:] / 3.2
    chk('moving share (MAD>1)', float((mad > 1).mean()), M['motion']['moving_share'])
    chk('flow speed median %H/f', float(np.median(fl)), M['motion']['flow_median_pctH'])
    chk('flow speed p95 %H/f', float(np.percentile(fl, 95)), M['motion']['flow_p95_pctH'])
    from vidcache import load_frames
    import cv2
    fr = load_frames(a.video); Hh = fr.shape[1]; ed = []
    for i in range(0, len(fr), 2):
        g = cv2.cvtColor(np.asarray(fr[i]), cv2.COLOR_RGB2GRAY); e = cv2.Canny(g, 60, 140) > 0; e[int(.72 * Hh):int(.84 * Hh)] = False; ed.append(e.mean())
    chk('detail (edge density) median', float(np.median(ed)), M['drawing_detail']['edge_density_median'])
    hlb = json.load(open(J('hlb.json'))); chk('blurred frame share', hlb['blur_frame_share'], M['motion']['blur_frame_share'])
    from palette import palette_distance
    pal = json.load(open(J('pal.json'))); ref_pal = [dict(lab=l, share=c['share']) for l, c in zip(M['palette']['lab'], M['palette']['top'])]
    chk('palette distance (Lab)', palette_distance(pal['palette'], ref_pal), dict(ref=0, band=[0, M['palette']['palette_distance_max']]))
    chk('mean saturation', pal['mean_saturation'], M['palette']['mean_saturation']); chk('mean value', pal['mean_value'], M['palette']['mean_value'])
    chk('near-black ink share', pal['near_black_share'], M['palette']['near_black_share'])
    lw = json.load(open(J('lw.json'))); chk('ink mean stroke width px', lw['mean_width_px'], M['linework']['mean_width_px'])
    lay = json.load(open(J('layout.json')))
    chk('detail in bottom 20%', lay['edges']['bottom20'], M['layout']['edges_bottom20_share']); chk('detail in right 15%', lay['edges']['right15'], M['layout']['edges_right15_share'])
    chk('motion centre y', lay['motion']['centre_y_mean'], M['layout']['motion_centre_y'])
    chk('captions in bottom 20%', lay['captions']['bottom20'], M['layout']['captions_bottom20_share'])
    # captions
    cargs = [os.path.join(T, 'captions.py'), a.video, '--json', J('cap.json')] + (['--words', a.words] if a.words else [])
    run(*cargs); cap = json.load(open(J('cap.json')))
    chk('captions on-screen share', cap['share_on'], M['captions']['share_on'])
    chk('caption chunk duration median s', cap['chunk_dur_p10_50_90'][1], M['captions']['chunk_dur_median_s'])
    chk('caption centre y', cap['centre_y_median'], M['captions']['centre_y'])
    chk('caption text height %H', cap['text_height_pctH_median'], M['captions']['text_height_pctH'])
    chk('caption width median %W', cap['width_pctW_p10_50_90'][1], M['captions']['width_median_pctW'])
    if a.words:
        chk('words per caption chunk median', cap['words_per_chunk_p10_50_90'][1], M['captions']['words_per_chunk_median'])
        chk('caption lead median s', cap['lead_s_p10_50_90'][1], M['captions']['lead_median_s'])
        run(os.path.join(T, 'motion_sync.py'), J('stats.npz'), J('cam.npz'), J('cuts.json'), J('camera.json'), a.words, '--json', J('ms.json'))
        ms = json.load(open(J('ms.json')))
        chk('visual events per s', ms['events_per_s'], M['sync']['events_per_s'])
        chk('sentence starts with event ±12f', ms['sentence_starts_with_event_within_12f_share'], M['sync']['sentence_event_within_12f_share'])
        chk('pauses containing an event', ms['events_inside_pauses_share_of_pauses'], M['sync']['pauses_with_event_share'])
    w = max(len(r[0]) for r in rows)
    lines = [f"| {'metric':{w}} | ref | band | value | |", '|' + '-' * (w + 2) + '|---|---|---|---|']
    for n, ref, b, v, ok in rows:
        f = lambda x: f'{x:.3g}' if isinstance(x, (int, float)) else str(x)
        lines.append(f"| {n:{w}} | {f(ref)} | {f(b[0])}–{f(b[1])} | {f(v) if v is not None else '-'} | {ok} |")
    n_in = sum(r[4] == 'IN' for r in rows); lines.append(f'\n{n_in}/{len(rows)} metrics inside the reference band.')
    txt = '\n'.join(lines); print(txt)
    if a.md: open(a.md, 'w').write(txt + '\n')
    json.dump([dict(metric=r[0], ref=r[1], band=r[2], value=r[3], status=r[4]) for r in rows], open(J('style_distance.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()
