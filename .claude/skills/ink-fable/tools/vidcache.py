"""vidcache.py — decode a video once to a cached numpy array (N,H,W,3 uint8 RGB).

Usage (as module):  from vidcache import load_frames, video_info
    frames = load_frames('video.mp4', width=360)   # mmap'd array, height keeps aspect
    info = video_info('video.mp4')                 # dict(fps, n, w, h, duration)
CLI: python3 vidcache.py video.mp4 [--width 360]   # just builds the cache
Cache dir: $INKFABLE_CACHE or ~/.cache/ink-fable
"""
import os, sys, json, hashlib, subprocess
import numpy as np

CACHE = os.environ.get('INKFABLE_CACHE', os.path.expanduser('~/.cache/ink-fable'))

def video_info(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets',
        '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets:format=duration', '-of', 'json', path])
    j = json.loads(out); s = j['streams'][0]
    num, den = map(int, s['r_frame_rate'].split('/'))
    return dict(fps=num / den, n=int(s['nb_read_packets']), w=int(s['width']), h=int(s['height']),
                duration=float(j['format']['duration']))

def _key(path, width):
    st = os.stat(path)
    return hashlib.md5(f'{os.path.abspath(path)}|{st.st_size}|{st.st_mtime}|{width}'.encode()).hexdigest()[:16]

def load_frames(path, width=360):
    os.makedirs(CACHE, exist_ok=True)
    info = video_info(path)
    h = int(round(info['h'] * width / info['w'] / 2) * 2)
    f = os.path.join(CACHE, f'{_key(path, width)}_{width}x{h}.npy')
    if not os.path.exists(f):
        raw = f + '.raw'
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vf', f'scale={width}:{h}:flags=area',
                               '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw])
        a = np.memmap(raw, dtype=np.uint8, mode='r').reshape(-1, h, width, 3)
        np.save(f, np.asarray(a)); del a; os.remove(raw)
    return np.load(f, mmap_mode='r')

def extract_frame(path, idx, fps=None):
    """Full-resolution RGB frame by index (slow; use for stills only)."""
    fps = fps or video_info(path)['fps']
    t = (idx + 0.5) / fps
    info = video_info(path)
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', f'{t:.4f}', '-i', path, '-frames:v', '1',
                                   '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return np.frombuffer(raw, np.uint8).reshape(info['h'], info['w'], 3)

if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--width', type=int, default=360)
    a = ap.parse_args(); fr = load_frames(a.video, a.width); print(fr.shape, video_info(a.video))
