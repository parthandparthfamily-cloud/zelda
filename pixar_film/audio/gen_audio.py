"""Procedural score + SFX, mixed under the narration. Output: data/mix.wav (48 kHz stereo).
Everything is synthesised here (no third-party audio), placed on the narration's word timings."""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
DUR = 149.5
N = int(SR * DUR)
rng = np.random.default_rng(7)
words = json.load(open(os.path.join(ROOT, "data", "script.json")))["words"]


def t_(sec):
    return int(sec * SR)


def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def env_ar(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na > 0:
        e[:na] = np.linspace(0, 1, na)
    if nr > 0:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


L = np.zeros(N); R = np.zeros(N)


def add(sig, start, gain=1.0, pan=0.0):
    s = t_(start)
    e = min(N, s + len(sig))
    if e <= s:
        return
    seg = sig[:e - s] * gain
    l_ = np.cos((pan + 1) * np.pi / 4); r_ = np.sin((pan + 1) * np.pi / 4)
    L[s:e] += seg * l_ * 1.414
    R[s:e] += seg * r_ * 1.414


def note_hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def pad(midis, dur, attack=2.0, release=2.5, bright=0.3, detune=0.15):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for m in midis:
        f = note_hz(m)
        for d in (-detune, 0, detune):
            ff = f * 2 ** (d / 12)
            ph = rng.uniform(0, 6.28)
            out += np.sin(2 * np.pi * ff * t + ph) + bright * 0.5 * np.sin(4 * np.pi * ff * t + ph) + bright * 0.25 * np.sin(6 * np.pi * ff * t)
    out *= env_ar(n, attack, release) / (len(midis) * 3)
    lfo = 1 + 0.15 * np.sin(2 * np.pi * 0.2 * t)
    return lp(out * lfo, 2500)


def drone(midi, dur, attack=3, release=3):
    """Tanpura-like drone: rich harmonics with slow shimmer."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note_hz(midi)
    out = np.zeros(n)
    for h in range(1, 9):
        amp = 1.0 / h * (1 + 0.5 * np.sin(2 * np.pi * (0.07 * h) * t + h))
        out += amp * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6))
    return lp(out * env_ar(n, attack, release) * 0.18, 3000)


def pluck(midi, dur=1.6, bright=0.6):
    """Karplus-Strong plucked string (santoor-ish)."""
    f = note_hz(midi)
    n = int(dur * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * (0.996 + 0.003 * bright)
    return out * env_ar(n, 0.002, 0.3) * 0.5


def flute(midi, dur, vib=5.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note_hz(midi) * (1 + 0.006 * np.sin(2 * np.pi * vib * t) * np.clip(t / 0.4, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    breath = bp(rng.normal(0, 1, n), note_hz(midi) * 0.9, note_hz(midi) * 3) * 0.08
    return (tone + breath) * env_ar(n, 0.15, 0.4) * 0.3


def noise(dur):
    return rng.normal(0, 1, int(dur * SR))


def wind(dur, strength=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = bp(noise(dur), 200, 900)
    mod = 0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t + 1) * np.sin(2 * np.pi * 0.07 * t)
    return x * mod * env_ar(n, 1.5, 1.5) * 0.12 * strength


def thud(dur=0.8, f0=70, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 1.5 * np.exp(-t * 18))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    s += lp(noise(dur), 900) * np.exp(-t * 10) * 0.6
    return s * gain


def crash(dur=1.6, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = lp(noise(dur), 2500) * np.exp(-t * 3.0)
    for k in range(6):
        g = thud(0.5, f0=rng.uniform(55, 120), gain=0.5)
        st = int(rng.uniform(0, 0.5) * SR)
        s[st:st + len(g)] += g[:max(0, min(len(g), n - st))]
    return s * gain * 0.6


def rumble(dur, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = lp(noise(dur), 160, order=4) * 3.0
    s *= (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 2.2 * t))) * env_ar(n, 0.3, 0.2) * np.clip(t / dur * 1.5, 0.2, 1.0)
    return s * gain


def whoosh(dur=1.0, gain=1.0, rise=True):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(dur)
    out = np.zeros(n)
    blocks = 40
    for b in range(blocks):
        a, e = b * n // blocks, (b + 1) * n // blocks
        u = b / blocks
        fc = 300 + 3000 * (u if rise else 1 - u)
        out[a:e] = bp(x[a:e], fc * 0.6, fc * 1.4, 1)
    return out * np.sin(np.pi * t / dur) ** 2 * gain * 0.5


def shimmer(dur=1.5, gain=1.0, base=84):
    out = np.zeros(int(dur * SR))
    for k in range(18):
        m = base + rng.choice([0, 3, 5, 7, 10, 12, 15])
        f = note_hz(m)
        st = rng.uniform(0, dur * 0.7)
        nn = int(0.6 * SR)
        tt = np.arange(nn) / SR
        s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6) * 0.15
        a = int(st * SR)
        out[a:a + nn] += s[:max(0, min(nn, len(out) - a))]
    return out * gain


def whistle(dur=0.7, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 28 * t))  # pea-whistle trill
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.2 * bp(noise(dur), 2500, 4000)
    return s * env_ar(n, 0.02, 0.08) * gain * 0.25


def creak(dur=1.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 90 + 40 * np.sin(2 * np.pi * 0.7 * t)
    pulses = (np.sin(2 * np.pi * np.cumsum(f) / SR) > 0.97).astype(float)
    s = bp(pulses + 0.05 * noise(dur), 300, 2200) * 3
    return s * env_ar(n, 0.1, 0.2) * gain


def clang(dur=3.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f, d in [(110, 1.2), (233, 2.0), (347, 3.0), (529, 4.0), (811, 5.5), (1290, 7.0)]:
        s += np.sin(2 * np.pi * f * t) * np.exp(-t * d)
    s += lp(noise(dur), 1200) * np.exp(-t * 25) * 2
    return s * gain * 0.35


def drum(dur=0.9, f0=60, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + np.exp(-t * 25))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) + 0.3 * lp(noise(dur), 400) * np.exp(-t * 20)) * gain


def heartbeat(gain=1.0):
    out = np.zeros(int(1.0 * SR))
    for off, g in ((0.0, 1.0), (0.22, 0.7)):
        d = drum(0.4, 50, g)
        a = int(off * SR)
        out[a:a + len(d)] += d
    return out * gain


def engine(dur, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 38 + 3 * np.sin(2 * np.pi * 0.5 * t)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + lp(noise(dur), 300)
    return lp(s, 500) * env_ar(n, 0.6, 0.8) * gain * 0.4


# =============================================================== score
D = 50  # D3
# 0 - 9.5 mystery: low drone + dark pad
add(drone(D - 12, 10.5, attack=1.0, release=2.0), 0.0, 0.9)
add(pad([D, D + 3, D + 7], 10, attack=2.5, release=2.5, bright=0.2), 0.0, 0.5)
add(wind(9.5, 1.2), 0.0, 1.0, pan=-0.3)
# engine & road
add(engine(5.0), 4.5, 0.6)
# 9.5 - 16.3 reveal: bright swell
add(pad([D, D + 4, D + 7, D + 11, D + 14], 7.5, attack=2.8, release=2.0, bright=0.5), 9.4, 0.9)
add(drone(D - 12, 7.5, attack=2.0, release=2.0), 9.4, 0.6)
add(shimmer(2.0, 0.8, base=86), 10.0, 0.7)
add(whoosh(1.4, 0.5), 9.0, 1.0)
# 16.3 - 18.2 emptiness: wind only
add(wind(3.5, 1.6), 16.0, 1.0, pan=0.2)
# 18.2 - 54.8 exploration: tanpura drone + santoor plucks (D Bhupali-ish pentatonic)
add(drone(D - 12, 37.0, attack=2.5, release=3.0), 18.2, 0.55)
add(drone(D - 5, 37.0, attack=3.0, release=3.0), 18.2, 0.35)
scale = [0, 2, 4, 7, 9, 12, 14, 16]
t = 19.0
k = 0
while t < 53.5:
    if not (24.6 < t < 29.6):  # leave the board reading clean
        m = D + 12 + scale[(k * 3 + (k // 4)) % len(scale)]
        add(pluck(m, 1.6), t, 0.45, pan=rng.uniform(-0.5, 0.5))
    t += 0.75 if (k % 4) != 3 else 1.5
    k += 1
add(pad([D, D + 3, D + 7], 4.5, attack=0.4, release=1.5), 24.8, 0.55)  # dramatic sting on the warning
add(thud(1.2, 45, 0.8), 24.82, 0.6)
add(drum(1.0, 55, 0.7), 34.9, 0.5)  # comic beat on 'you laugh'
add(wind(5, 1.0), 39.5, 0.7, pan=-0.4)
# 54.85 - 91 storybook: flute melody over drone
add(whoosh(1.2, 0.6), 54.3, 1.0)
add(shimmer(2.0, 1.0, base=88), 54.7, 0.8)
add(drone(D - 12, 36.5, attack=2.0, release=3.0), 54.85, 0.6)
mel = [(0, 1.2), (2, 0.6), (4, 1.2), (7, 1.8), (4, 0.6), (2, 0.6), (0, 2.4), (-3, 1.2), (0, 1.2), (2, 2.4),
       (4, 1.2), (7, 0.6), (9, 1.2), (7, 1.2), (4, 2.4), (2, 1.2), (0, 3.0)]
t = 55.5
for st, du in mel:
    if t > 70.5:
        break
    add(flute(D + 24 + st, du * 1.05), t, 0.55, pan=0.1)
    t += du
# palace grows / shadow: rising tension
add(pad([D, D + 1, D + 7], 7.0, attack=3.0, release=1.0, bright=0.4), 71.3, 0.7)
add(rumble(2.0, 0.5), 72.4, 1.0)
add(whoosh(2.5, 0.5, rise=False), 75.0, 1.0)
# night curse: roofs fall
add(drone(D - 24, 8.0, attack=0.5, release=2.0), 77.7, 0.9)
for k_ in range(9):
    add(crash(1.4, 0.7), 79.6 + k_ * 0.28 + rng.uniform(0, 0.15), 0.5, pan=rng.uniform(-0.7, 0.7))
# even today... roof comes down
add(creak(0.9, 0.8), 84.0, 0.7)
add(crash(1.8, 1.0), 84.7, 0.8)
# tomb: soft pad
add(pad([D, D + 5, D + 9], 6.0, attack=1.5, release=2.0), 85.6, 0.5)
# 91 - 97.7 princess: romantic
add(drone(D - 12, 7, attack=1.5, release=1.0), 91.0, 0.5)
add(pad([D + 5, D + 9, D + 12, D + 16], 7.0, attack=1.5, release=1.5, bright=0.5), 91.0, 0.6)
t = 92.4
for st, du in [(9, 0.6), (12, 0.6), (14, 1.2), (12, 0.6), (9, 0.6), (7, 1.8), (5, 0.6), (7, 1.2)]:
    add(flute(D + 24 + st, du * 1.05), t, 0.5)
    t += du
for k_ in range(7):
    add(whoosh(0.7, 0.35), 95.2 + k_ * 0.21, 1.0, pan=rng.uniform(-0.6, 0.6))
# 97.7 - 122 dark magic
add(drone(D - 24, 25.0, attack=1.0, release=2.0), 97.7, 0.9)
add(pad([D, D + 1, D + 6], 12.0, attack=2.0, release=2.0, bright=0.6), 97.7, 0.6)
for tt in np.arange(98.0, 113.0, 1.2):
    add(heartbeat(0.25), tt, 0.6)
add(shimmer(1.5, 1.2, base=79), 105.3, 0.8)
add(shimmer(2.5, 1.2, base=91), 106.6, 0.7)
add(shimmer(1.5, 1.0, base=84), 111.8, 0.8)
add(rumble(2.8, 1.0), 113.3, 0.8)
add(rumble(3.0, 1.3), 114.2, 1.0)
add(thud(1.5, 40, 1.4), 116.7, 1.0)
add(crash(2.0, 1.2), 116.75, 0.8)
add(whoosh(2.2, 0.9), 119.2, 1.0)
add(shimmer(3.0, 1.2, base=75), 119.4, 0.9)
add(pad([D - 12, D - 11, D - 6], 4.0, attack=0.3, release=2.0, bright=0.7), 119.3, 0.8)
# 122.35 - 126.35 war drums
for i_, tt in enumerate(np.arange(122.35, 126.3, 0.42)):
    add(drum(0.9, 55 if i_ % 2 == 0 else 72, 1.0), tt, 0.7, pan=-0.2 if i_ % 2 else 0.2)
add(pad([D - 12, D - 9, D - 5], 4.2, attack=0.2, release=1.0, bright=0.8), 122.35, 0.6)
# 126.35 - 128.85 lament
add(flute(D + 24 + 3, 1.2), 126.5, 0.4)
add(flute(D + 24 + 2, 1.4), 127.7, 0.35)
add(drone(D - 12, 3.0, attack=0.5, release=2.0), 126.35, 0.5)
# 128.85 - 148.4 sunset tension
add(drone(D - 12, 19.0, attack=2.0, release=0.5), 128.85, 0.7)
add(pad([D, D + 3, D + 7, D + 10], 18.0, attack=4.0, release=0.4, bright=0.3), 129.5, 0.55)
add(wind(19.0, 1.0), 129.0, 0.8, pan=0.3)
for tt in np.arange(133.0, 146.2, 1.0 - 0.0):
    add(heartbeat(0.22 + (tt - 133) * 0.02), tt, 0.6)
add(whistle(0.75, 1.0), 134.24, 0.55, pan=0.2)
add(whistle(0.5, 1.0), 135.2, 0.45, pan=0.25)
add(whistle(0.6, 1.0), 141.0, 0.25, pan=-0.4)
add(creak(1.1, 1.0), 145.25, 0.8)
add(clang(3.5, 1.0), 146.35, 0.9)
add(thud(1.2, 50, 1.2), 146.36, 0.7)
add(drone(D - 24, 3.0, attack=0.05, release=2.5), 146.4, 0.6)

music = np.stack([L, R], 1)
music = hp(music.T, 30).T

# =============================================================== narration + ducking
vo_wav = "/tmp/vo_48k.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "data", "voiceover.mp3"), "-ac", "1", "-ar", str(SR), vo_wav], check=True)
from scipy.io import wavfile
_, vo = wavfile.read(vo_wav)
vo = vo.astype(np.float64) / 32768.0
voice = np.zeros(N)
voice[:min(N, len(vo))] = vo[:N]
# duck music under speech (word timings), smooth
duck = np.ones(N)
for w in words:
    a, b = t_(w["start"] - 0.08), t_(w["end"] + 0.12)
    duck[max(0, a):min(N, b)] = 0.45
k = int(0.25 * SR)
kern = np.hanning(k); kern /= kern.sum()
duck = np.convolve(duck, kern, mode='same')
music *= duck[:, None]
# normalise music bed relative to voice
vrms = np.sqrt(np.mean(voice[voice != 0] ** 2)) if np.any(voice) else 0.1
mrms = np.sqrt(np.mean(music ** 2)) + 1e-9
music *= (vrms * 0.30) / mrms
mix = music + voice[:, None]
peak = np.max(np.abs(mix))
mix = mix / peak * 0.89
wavfile.write(os.path.join(ROOT, "data", "mix_raw.wav"), SR, (mix * 32767).astype(np.int16))
# YouTube loudness target
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ROOT, "data", "mix_raw.wav"), "-af",
                "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", str(SR), os.path.join(ROOT, "data", "mix.wav")], check=True)
print("mix written", os.path.join(ROOT, "data", "mix.wav"))
