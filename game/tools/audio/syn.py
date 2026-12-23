"""Offline synthesis kit for The Unwritten. All sound is generated here from scratch (no samples).
Mono arrays at 44.1 kHz unless a name says stereo. Used by sfx.py and music.py."""
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 44100
rng = np.random.default_rng(11)
TAU = 2 * np.pi
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
db = lambda x: 10 ** (x / 20)
T = lambda d: np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR * .49)], 'band', fs=SR, output='sos'), x)
def ad(d, a=.002, tau=.1, hold=0.):
    """attack / hold / exponential decay, with a short safety fade at the end"""
    t = T(d); e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a - hold) / tau)
    return e * fade(len(t), .15 * d)
def fade(n, d):
    k = max(8, min(n, int(d * SR))); w = np.ones(n); w[-k:] = .5 + .5 * np.cos(np.linspace(0, np.pi, k)); return w
def swell(d, a, r, p=1.5):
    t = T(d); u = np.clip(t / a, 0, 1) ** p; v = np.clip((d - t) / r, 0, 1); return u * np.sin(v * np.pi / 2) ** 2
def curve(pts, d, log=False):
    """piecewise envelope from [(time, value)...]; log=True interpolates pitch-like"""
    t = T(d); x, y = zip(*pts); return np.exp(np.interp(t, x, np.log(y))) if log else np.interp(t, x, y)
def sine(f, d=None): f = np.full(int(d * SR), float(f)) if np.isscalar(f) else f; return np.sin(TAU * np.cumsum(f) / SR)
def drop(f0, f1, d, tau): return f1 + (f0 - f1) * np.exp(-T(d) / tau)
def slow(n, rate, lo=0., hi=1.):
    """smooth random curve, about `rate` wiggles per second"""
    k = max(4, int(n / SR * rate) + 4); y = rng.random(k); x = np.linspace(0, k - 1, n); i = np.minimum(x.astype(int), k - 2); u = x - i; u = u * u * (3 - 2 * u)
    return lo + (hi - lo) * (y[i] * (1 - u) + y[i + 1] * u)
def modal(fs, amps, taus, d, jit=.0, ph=True):
    t = T(d); y = np.zeros(len(t))
    for f, a, u in zip(fs, amps, taus):
        f *= 1 + jit * rng.standard_normal()
        if f < SR * .45: y += a * np.exp(-t / u) * np.sin(TAU * f * t + (rng.random() * TAU if ph else 0))
    return y
def sat(x, k=1.5): return np.tanh(x * k) / np.tanh(k)
def norm(x, p=1.): return x * p / (np.abs(x).max() + 1e-9)
def mix(*ls):
    """mix((sound, start seconds, gain), ...)"""
    n = max(int(o * SR) + len(x) for x, o, g in ls); y = np.zeros(n)
    for x, o, g in ls: i = int(o * SR); y[i:i + len(x)] += x * g
    return y
def grains(d, rate, f, spread=.6, tau=.004, env=None):
    """sand and debris: random tiny resonant ticks. rate per second, around f Hz"""
    n = int(d * SR); y = np.zeros(n + 4000)
    for _ in range(int(d * rate)):
        p = rng.random(); i = int(p * n)
        if env is not None and rng.random() > np.interp(p * d, *zip(*env)): continue
        ff = f * 2 ** (rng.standard_normal() * spread); u = tau * rng.uniform(.5, 1.8); k = min(4000, int(u * 7 * SR)); t = np.arange(k) / SR
        y[i:i + k] += rng.uniform(.2, 1) * np.exp(-t / u) * np.sin(TAU * min(ff, 15000) * t)
    return y[:n]
# ---- wavetable voices
N = 2048
def table(fn, f, kmax=90, seed=None):
    r = np.random.default_rng(seed); k = np.arange(1, max(2, min(kmax, int(14500 / f)) + 1)); a = fn(k, k * f)
    s = np.zeros(N // 2 + 1, complex); s[k] = a * np.exp(1j * (r.random(len(k)) * TAU if seed is not None else -np.pi / 2)); w = np.fft.irfft(s) * N; return w / (np.sqrt((w ** 2).mean()) + 1e-9)
def osc(f, tab, p0=0.):
    x = ((np.cumsum(f) / SR + p0) % 1) * N; i = x.astype(int) % N; u = x - np.floor(x); return tab[i] * (1 - u) + tab[(i + 1) % N] * u
def cents(c): return 2 ** (c / 1200)
def vib(n, rate, depth, onset=.3): t = np.arange(n) / SR; return cents(depth * np.clip(t / onset, 0, 1) ** 2 * np.sin(TAU * rate * t + rng.random() * 6) + slow(n, 2, -4, 4))
VOW = dict(ah=[(660, 90, 1), (1080, 110, .6), (2600, 170, .22), (3300, 250, .12)], oh=[(430, 80, 1), (800, 90, .5), (2500, 170, .12), (3200, 250, .06)], oo=[(320, 70, 1), (640, 80, .28), (2300, 170, .05)], mm=[(250, 90, 1), (900, 150, .08), (2200, 200, .03)], eh=[(530, 80, 1), (1750, 120, .5), (2500, 170, .3)])
def formant(v): return lambda k, f: sum(g / (1 + ((f - c) / b) ** 2) for c, b, g in VOW[v]) * k ** -.45 + .012 / k
def choir(m, d, vow='ah', voices=6, att=.5, rel=.7, breath=.05):
    """stereo, d includes the release"""
    n = int(d * SR); f = hz(m); L = np.zeros(n); R = np.zeros(n); e = swell(d, att, rel, 1.3)
    for v in range(voices):
        tab = table(formant(vow), f, seed=v + m); y = osc(f * cents(rng.normal(0, 7)) * vib(n, rng.uniform(4.5, 5.7), rng.uniform(10, 22), 1.), tab, rng.random()) * slow(n, 1.5, .7, 1)
        p = (v + .5) / voices; L += y * np.cos(p * np.pi / 2); R += y * np.sin(p * np.pi / 2)
    b = sum(bp(noise(d), c - w, c + w) * g for c, w, g in VOW[vow]) * breath * 6
    return np.stack([L + b, R + b * .9]) * e / voices
def brass(m, d, att=.07, rel=.25, bright=.7, voices=3, growl=.0, fall=0):
    n = int(d * SR); f0 = hz(m); t = T(d); e = swell(d, att, rel, 1)
    e *= .72 + .28 * np.exp(-np.maximum(0, t - att) / .25); b = np.clip(e * bright * (1 + .3 * np.exp(-t / .15)), 0, .999)
    tabs = [table(lambda k, f, c=c: k ** -.55 / np.sqrt(1 + (k / c) ** 5) * (1 + .8 / (1 + ((f - 480) / 220) ** 2)), f0) * g for c, g in ((1.6, .8), (4, .95), (9, 1), (20, 1))]
    y = np.zeros(n); scoop = cents(-45 * np.exp(-t / .05) - fall * np.clip((t - d * .5) / (d * .5), 0, 1) ** 2)
    for v in range(voices):
        fr = f0 * cents((v - (voices - 1) / 2) * 7) * scoop * vib(n, 4.6, 6, .8); ph = rng.random(); x = b * 3; i = np.minimum(x.astype(int), 2); u = x - i; o = np.stack([osc(fr, q, ph) for q in tabs]); idx = np.arange(n); y += o[i, idx] * (1 - u) + o[i + 1, idx] * u
    if growl: y *= 1 - growl * (.5 + .5 * np.sin(TAU * 27 * t + 2 * np.sin(TAU * 5 * t)))
    return sat(y / voices * .5, 1.4) * e
def strings(m, d, att=.02, rel=.08, voices=4, bright=1.):
    n = int(d * SR); f = hz(m); tab = table(lambda k, q: k ** -1.0 * (1 + 1.2 / (1 + ((q - 550) / 250) ** 2) + .9 / (1 + ((q - 2300) / 700) ** 2)) / np.sqrt(1 + (q / (3200 * bright)) ** 4), f)
    y = sum(osc(f * cents(rng.normal(0, 6)) * vib(n, 5.2, 9, .5), tab, rng.random()) for _ in range(voices)) / voices
    return (y * .5 + bp(noise(d), 1500, 6000) * .035) * swell(d, att, rel, .7)
def oud(m, d=1.6, vel=.8, bright=1.):
    f = hz(m); t = T(d); K = np.arange(1, max(3, int(min(9000, 2500 + 7000 * vel) * bright / f))); y = np.zeros(len(t))
    for c in (-2.6, 2.6):
        for k in K:
            fk = f * cents(c) * k * np.sqrt(1 + 1.2e-4 * k * k)
            if fk > 14000: break
            a = abs(np.sin(np.pi * k * .137)) / k ** (1.35 - .45 * vel); u = 1.15 * (130 / f) ** .4 / (1 + .06 * k + .006 * k * k); y += a * np.exp(-t / u) * np.sin(TAU * fk * t + c)
    y = y * np.minimum(1, t / .0012); pk = bp(noise(d), 900, 5200) * np.exp(-t / .004) * .25 * vel
    y = y * .5 + pk; y = y + .5 * bp(y, 150, 430, 1); return y * fade(len(t), .35 * d) * vel
def ney(m, d, vel=.8, grace=None, breath=1.):
    n = int(d * SR); f0 = hz(m); t = T(d); c = -70 * np.exp(-t / .05)
    if grace is not None: c += np.where(t < .09, (grace - m) * 100, (grace - m) * 100 * np.exp(-(t - .09) / .012))
    f = f0 * cents(c) * vib(n, 4.9, 24, .9 * min(1, d)); tab = table(lambda k, q: np.array([1, .42, .3, .1, .06, .03] + [0.] * 90)[:len(k)], f0); e = swell(d, min(.09, d * .3), min(.3, d * .4), .8) * slow(n, 4, .82, 1)
    w = noise(d); br = bp(w, f0 * .93, f0 * 1.07, 1) * 1.3 + bp(w, 1.9 * f0, 2.1 * f0, 1) * .5 + bp(w, 3000, 8000, 1) * .10
    return (osc(f, tab) * .5 + br * .22 * breath * (1 + 1.5 * np.exp(-t / .06))) * e * vel
def bowed(f, d, att=.5, rel=.6, rough=1.):
    """bowed metal plate"""
    n = int(d * SR); y = np.zeros(n)
    for r, a in ((1, 1), (1.483, .6), (2.092, .55), (2.67, .4), (3.41, .3), (4.33, .22), (5.71, .13), (7.3, .07)):
        if f * r < 9000: y += a * sine(np.full(n, f * r * cents(rng.normal(0, 8))) * cents(slow(n, 5, -9, 9))) * slow(n, 7 * rough, .15, 1)
    y += bp(noise(d), f * 2, min(9000, f * 9), 1) * .12 * rough * slow(n, 25, 0, 1); return y * swell(d, att, rel, 1.4) * .35
# ---- percussion
MEM = np.array([1, 1.593, 2.135, 2.295, 2.653, 2.917, 3.155, 3.5])
def dum(f=84, vel=1., d=.7, buzz=.35):
    t = T(d); b = f * (1 + .22 * vel * np.exp(-t / .028)); y = np.zeros(len(t))
    for r, a, u in zip(MEM, (1, .5, .33, .25, .2, .14, .1, .08), (.30, .13, .10, .08, .07, .05, .05, .04)): y += a * np.exp(-t / u) * np.sin(TAU * np.cumsum(b * r * (1 + .006 * rng.standard_normal())) / SR)
    y += lp(noise(d), 1300) * np.exp(-t / .007) * .8; y += bp(noise(d), 350, 2600, 1) * np.abs(np.sin(TAU * f * t)) * np.exp(-t / .11) * buzz
    return sat(y * .55, 1.4) * fade(len(t), .2) * vel
def tek(f=370, vel=1., d=.22, dry=1.):
    t = T(d); y = modal(f * MEM, (.5, .8, .6, .6, .45, .4, .3, .3), np.array([.05, .045, .04, .035, .03, .028, .025, .02]) / dry, d, .01) * .4
    y += bp(noise(d), 1800, 7500, 1) * np.exp(-t / .012) * .9; return y * np.minimum(1, t / .0006) * fade(len(t), .06) * .55 * vel
def taiko(f=50, vel=1., d=1.2):
    t = T(d); p = f * (1 + .75 * np.exp(-t / .032)); y = np.sin(TAU * np.cumsum(p) / SR) * np.exp(-t / .34) + .45 * np.sin(TAU * np.cumsum(p * 1.6) / SR) * np.exp(-t / .12) + .25 * np.sin(TAU * np.cumsum(p * 2.3) / SR) * np.exp(-t / .07)
    y += lp(noise(d), 900) * np.exp(-t / .012) * 1.0 + bp(noise(d), 1500, 4500) * np.exp(-t / .005) * .5; return sat(y * .8, 1.8) * fade(len(t), .3) * vel
def shaker(vel=1., d=.11, f=5200): t = T(d); return bp(noise(d), f * .6, f * 1.7, 1) * np.minimum(1, t / .016) * np.exp(-np.maximum(0, t - .016) / .022) * .5 * vel * fade(len(t), .03)
MET = np.array([1, 1.506, 1.83, 2.37, 2.81, 3.46, 4.12, 5.21, 6.35])
def anvil(f=540, vel=1., d=.8, damp=1.):
    t = T(d); y = modal(f * MET, (1, .8, .6, .7, .5, .45, .35, .3, .2), np.array([.28, .22, .2, .16, .13, .1, .08, .06, .05]) / damp, d, .012) * .3; y += bp(noise(d), 2000, 9000) * np.exp(-t / .004) * .7
    return y * fade(len(t), .2) * vel
def glass(f, d=2., vel=1., soft=.002): t = T(d); return modal(f * np.array([1, 2.003, 2.756, 5.404, 8.93]), (1, .18, .5, .22, .1), (d * .3, d * .2, d * .16, d * .07, d * .03), d, .001) * np.minimum(1, t / soft) * .4 * vel * fade(len(t), .3 * d)
def tine(f, d=.6, vel=1.): t = T(d); return (modal(f * np.array([1, 2.9, 5.43, 9.1]), (1, .3, .22, .1), (.17, .06, .03, .015), d) * .5 + bp(noise(d), 1500, 5000) * np.exp(-t / .003) * .2) * np.minimum(1, t / .001) * vel * fade(len(t), .15)
def creak(d, f0, f1, dens0=40, dens1=90, q=.004):
    """stick-slip: accelerating pulses through resonances (wood, hull, hinge)"""
    n = int(d * SR); ph = np.cumsum(np.linspace(dens0, dens1, n) * slow(n, 9, .6, 1.4)) / SR; imp = np.diff(np.floor(ph), prepend=0) * rng.uniform(.4, 1, n)
    k = T(.05); ir = sum(np.sin(TAU * f * k) * np.exp(-k / q) * a for f, a in ((f0, 1), (f0 * 1.71, .7), (f1, .8), (f1 * 1.53, .4))); return fftconvolve(imp, ir)[:n]
# ---- space
def ir(t60=2.4, bright=5000, pre=.018, seed=3, slaps=()):
    r = np.random.default_rng(seed); n = int(t60 * 1.15 * SR); t = np.arange(n) / SR; o = []
    for ch in range(2):
        y = np.zeros(n)
        for lo, hi, k in ((90, 350, 1.0), (350, 1400, .95), (1400, bright, .62), (bright, 12000, .32)): y += bp(r.standard_normal(n), lo, hi, 1) * np.exp(-6.9 * t / (t60 * k)) * (1 if lo < 1400 else .75)
        y *= np.minimum(1, t / .012)
        for s, g in slaps: i = int((s + ch * .007) * SR); y[i:i + 200] += r.standard_normal(200) * g * 8
        p = int((pre + ch * .003) * SR); o.append(np.concatenate([np.zeros(p), y, np.zeros(400)])[:n + int(pre * SR)])
    o = np.stack(o); return o / np.sqrt((o ** 2).sum(1).mean())
_IR = {}
def room(x, wet=.2, t60=.7, bright=5000, tail=None):
    """mono short space for effects"""
    k = (t60, bright)
    if k not in _IR: _IR[k] = ir(t60, bright, .006)[0]
    tail = t60 * .8 if tail is None else tail; y = fftconvolve(x, _IR[k])[:len(x) + int(tail * SR)]; y[:len(x)] = y[:len(x)] * wet + x; y[len(x):] *= wet; return y * fade(len(y), tail * .6)
# ---- measuring and writing
def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621] # 48k coefficients; close enough at 44.1k
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=-1), axis=-1)
def loud(x, win=.05):
    """loudest `win` seconds, K-weighted, dB"""
    y = kweight(x) ** 2; y = y if y.ndim == 1 else y.sum(0); k = max(1, int(win * SR)); c = np.cumsum(np.concatenate([[0], y])); m = (c[k:] - c[:-k]).max() / k if len(y) > k else y.sum() / k; return 10 * np.log10(m + 1e-12)
def write(path, x, kbps, sr=SR, ch=None):
    x = np.atleast_2d(x); ch = ch or x.shape[0]; os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[0]), '-i', '-', '-ac', str(ch), '-ar', str(sr), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-map_metadata', '-1', '-id3v2_version', '0', path], input=x.T.astype('<f4').tobytes(), check=True)
def read(path, ch=1): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, ch).T.astype(float)
