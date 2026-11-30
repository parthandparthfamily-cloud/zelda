"""script_to_words.py — timestamped script -> words.json (no speech recognition, ever).

Usage: python3 script_to_words.py SCRIPT [--audio VOICEOVER] [--out input/words.json]
Accepts: JSON {words:[{word,start,end}]} or [{word,start,end}] (word-level) · JSON segments [{text,start,end}] ·
SRT · VTT · lines "[mm:ss.xx] text" (line start; line end = next line start or audio end).
Word-level input: timings kept exactly. Line-level input: line start/end kept exactly; inside each line word starts
are syllable-weighted interpolations snapped to the nearest librosa onset within ±80 ms; those words get
"estimated": true. Output: {words:[{word,start,end,line,sentence_start,estimated}], lines:[...], pauses:[...],
sentences:[...], checks:{...}}. Sanity checks (no retiming): last word end vs audio length, words inside long
silences (ffmpeg silencedetect -35 dB, >= 0.5 s). If a check fails it prints WARNING — stop and ask the user.
"""
import sys, re, json, argparse, subprocess
import numpy as np

def syllables(w):
    w = re.sub(r'[^a-z]', '', w.lower())
    if not w: return 1 if re.search(r'\d', w or '') else 1
    n = len(re.findall(r'[aeiouy]+', w));
    if w.endswith('e') and n > 1 and not w.endswith('le'): n -= 1
    return max(1, n)

def ts(s):
    s = s.strip().replace(',', '.'); p = s.split(':'); p = [float(x) for x in p]
    return p[0] * 3600 + p[1] * 60 + p[2] if len(p) == 3 else p[0] * 60 + p[1] if len(p) == 2 else p[0]

def parse(path):
    txt = open(path, encoding='utf-8-sig').read()
    if path.endswith('.json') or txt.lstrip().startswith(('{', '[')):
        j = json.loads(txt); arr = j.get('words', j.get('segments', j)) if isinstance(j, dict) else j
        if arr and 'word' in arr[0]: return 'word', [dict(word=a['word'], start=float(a['start']), end=float(a['end'])) for a in arr]
        return 'line', [dict(text=a['text'].strip(), start=float(a['start']), end=float(a['end'])) for a in arr]
    blocks = re.findall(r'(\d[\d:.,]+)\s*-->\s*(\d[\d:.,]+)[^\n]*\n(.+?)(?:\n\s*\n|\Z)', txt, re.S)
    if blocks: return 'line', [dict(text=' '.join(t.split()), start=ts(a), end=ts(b)) for a, b, t in blocks]
    lines = re.findall(r'^\s*\[(\d+:\d+(?:[.:]\d+)?)\]\s*(.+)$', txt, re.M)
    if lines:
        out = [dict(text=t.strip(), start=ts(a), end=None) for a, t in lines]
        for i in range(len(out) - 1): out[i]['end'] = out[i + 1]['start']
        return 'line', out
    raise SystemExit('unrecognised script format: ' + path)

def audio_len(a): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a]))

def silences(a, db=-35, d=0.5):
    err = subprocess.run(['ffmpeg', '-i', a, '-af', f'silencedetect=noise={db}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    return list(zip(st, en + [9e9] * (len(st) - len(en))))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('script'); ap.add_argument('--audio'); ap.add_argument('--out', default='input/words.json')
    a = ap.parse_args()
    kind, items = parse(a.script); words = []
    if kind == 'word':
        for i, w in enumerate(items): words.append(dict(w, estimated=False))
    else:
        alen = audio_len(a.audio) if a.audio else None
        if items[-1]['end'] is None: items[-1]['end'] = alen or items[-1]['start'] + 3
        onsets = None
        if a.audio:
            import librosa
            y, sr = librosa.load(a.audio, sr=22050, mono=True)
            onsets = librosa.onset.onset_detect(y=y, sr=sr, units='time', backtrack=True)
        for li, L in enumerate(items):
            toks = L['text'].split(); syl = np.array([syllables(t) for t in toks], float)
            span = L['end'] - L['start']; cum = np.concatenate([[0], np.cumsum(syl)]) / syl.sum()
            for k, t in enumerate(toks):
                s = L['start'] + cum[k] * span; e = L['start'] + cum[k + 1] * span
                if onsets is not None and k > 0:
                    near = onsets[np.abs(onsets - s) <= 0.08]
                    if len(near): s = float(near[np.argmin(np.abs(near - s))])
                words.append(dict(word=t, start=round(s, 3), end=round(e, 3), line=li, estimated=k > 0))
            for k in range(len(words) - len(toks), len(words) - 1): words[k]['end'] = min(words[k]['end'], words[k + 1]['start'])
    punct = any(re.search(r'[.?!]', w['word']) for w in words)
    sent = [0]
    for i in range(1, len(words)):
        gap = words[i]['start'] - words[i - 1]['end']
        # punctuation, a long pause, or (scripts written without punctuation) a capitalised word after a short pause
        if re.search(r'[.?!]["”’\']?$', words[i - 1]['word']) or gap > 0.6 or (not punct and words[i]['word'][:1].isupper() and gap > 0.2): sent.append(i)
    for i, w in enumerate(words): w['sentence_start'] = i in sent; w.setdefault('line', None)
    pauses = [dict(after=i, start=words[i]['end'], end=words[i + 1]['start'], dur=round(words[i + 1]['start'] - words[i]['end'], 3)) for i in range(len(words) - 1) if words[i + 1]['start'] - words[i]['end'] >= 0.25]
    checks = {}
    if a.audio:
        L = audio_len(a.audio); checks['audio_len'] = L; checks['last_word_end'] = words[-1]['end']
        checks['tail_gap'] = round(L - words[-1]['end'], 3)
        if not (-0.05 <= L - words[-1]['end'] <= 2.5): print('WARNING: last word end is not close to the voiceover length — stop and ask the user.')
        sil = silences(a.audio); bad = [w['word'] for w in words for s, e in sil if s + 0.1 < (w['start'] + w['end']) / 2 < e - 0.1]
        checks['words_in_silence'] = bad
        if bad: print('WARNING: words fall inside long silences:', bad[:10], '— stop and ask the user.')
    out = dict(source=a.script, kind=kind, words=words, sentences=sent, pauses=pauses, checks=checks)
    json.dump(out, open(a.out, 'w'), indent=1); print(f'{len(words)} words ({kind}-level) -> {a.out}', json.dumps(checks)[:300])

if __name__ == '__main__':
    main()
