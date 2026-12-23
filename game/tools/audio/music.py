"""Original score. Every note goes on a circular canvas and the reverb is a circular convolution, so each stem loops
with no seam. Stems of a track share tempo, length and encoder delay, so the game can crossfade them by intensity.
usage: python music.py act1 act2 act3 boss title map dialogue haven | all        → assets/music/<track>_<a|b|c>.mp3
Vantaris motif: root, fifth, flat sixth, major third (0 7 8 4), long short short long."""
import sys, json
from syn import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/music')
PRE = .15  # seconds of loop tail written before the loop and of loop head after it
MOTIF = [(0, 0, 1.5), (1.5, 7, .5), (2, 8, 1), (3, 4, 3)]
HIJ = [0, 1, 4, 5, 7, 8, 10]
def deg(d, sc=HIJ): return sc[d % len(sc)] + 12 * (d // len(sc))
class Track:
    def __init__(s, bpm, beats, irk, seed=1):
        global_seed(seed); s.b = 60 / bpm; s.L = int(round(beats * s.b * SR)); s.ir = ir(**irk); s.c = {}; s.beats = beats
    def st(s, k): return s.c.setdefault(k, [np.zeros((2, s.L)), np.zeros((2, s.L))])
    def put(s, k, x, beat, g=1., pan=0., send=.3, hum=.004):
        d, w = s.st(k); i = int((beat * s.b + rng.normal(0, hum)) * SR) % s.L
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.2
        p = 0; n = x.shape[1]
        while p < n:
            m = min(n - p, s.L - i); d[:, i:i + m] += x[:, p:p + m] * g; w[:, i:i + m] += x[:, p:p + m] * g * send; p += m; i = 0
    def bed(s, k, x, g=1., send=.2): d, w = s.st(k); d += x * g; w += x * g * send
    def pf(s, f): dur = s.L / SR; return max(1, round(f * dur)) / dur  # nearest loop-periodic frequency
    def t(s): return np.arange(s.L) / SR
    def lfo(s, cyc, lo=0., hi=1., ph=None): return lo + (hi - lo) * (.5 + .5 * np.sin(TAU * (cyc * np.arange(s.L) / s.L + (rng.random() if ph is None else ph))))
    def pnoise(s, lo, hi, st=True):
        def one(): F = np.fft.rfftfreq(s.L, 1 / SR); q = np.fft.rfft(rng.standard_normal(s.L)) * np.exp(-.5 * (np.log((F + 1) / np.sqrt(lo * hi)) / (np.log(hi / lo) / 2)) ** 2); y = np.fft.irfft(q, s.L); return y / y.std() * .3
        return np.stack([one(), one()])
    def drone(s, m, g=1., K=14, tilt=1.1):
        """tanpura-like: each harmonic breathes on its own loop-periodic cycle"""
        o = np.zeros((2, s.L)); t = s.t()
        for k in range(1, K + 1):
            f = hz(m) * k
            if f > 5000: break
            for c in range(2): o[c] += k ** -tilt * np.sin(TAU * s.pf(f * cents((c - .5) * 5)) * t + rng.random() * 6) * s.lfo(rng.integers(3, 11), .12, 1)
        return o * .28 * g
    def segs(s, roots, lo=0, hi=99, most=2):
        """runs of equal roots as (first bar, bars, root)"""
        o = []
        for i, q in enumerate(roots):
            if not lo <= i < hi: continue
            if o and o[-1][2] == q and o[-1][0] + o[-1][1] == i and o[-1][1] < most: o[-1][1] += 1
            else: o.append([i, 1, q])
        return o
    def finish(s, name, kbps, levels, ceil=-2.5, order='abc'):
        F = np.fft.rfftfreq(s.L, 1 / SR); hpF = 1 / (1 + (32 / np.maximum(F, .1)) ** 6) * db(np.interp(np.log2(F + 1), np.log2([30, 60, 130, 300, 800, 2000, 4500, 9000, 15000]), [-4, -2, -1, -2, 1, 5, 7, 6, 3])); H = np.stack([np.fft.rfft(np.bincount(np.arange(s.ir.shape[1]) % s.L, h, s.L)) for h in s.ir]); inf = {}; mixd = 0
        for q in order:
            d, w = s.c[q]; y = np.fft.irfft((np.fft.rfft(d) + np.fft.rfft(w) * H * .9) * hpF, s.L)
            kw = np.fft.irfft(np.fft.rfft(y), s.L); l = -.691 + 10 * np.log10((kweight(np.concatenate([kw[:, -SR:], kw], 1))[:, SR:] ** 2).mean(1).sum()); y *= db(levels[q][0] - l); mono = levels[q][1]
            if mono: y = y.mean(0, keepdims=True) * 1.12
            y = limit(y, db(ceil)); mixd = mixd + (y if y.shape[0] == 2 else np.repeat(y * .84, 2, 0))
            p = int(PRE * SR); write(f'{OUT}/{name}_{q}.mp3', np.concatenate([y[:, -p:], y, y[:, :p + 4000]], 1), kbps[q], 32000)
        meta = f'{OUT}/loops.json'; J = json.load(open(meta)) if os.path.exists(meta) else {}; J[name] = dict(stems=order, len=round(s.L / SR, 6)); json.dump(J, open(meta, 'w'), indent=0)
        sys.stderr.write(f'{name}: {s.L / SR:.2f}s full-mix {-.691 + 10 * np.log10((kweight(mixd) ** 2).mean(1).sum()):.1f} LUFS peak {20 * np.log10(np.abs(mixd).max()):.1f} dB\n')
def global_seed(k):
    import syn; syn.rng = np.random.default_rng(k); globals()['rng'] = syn.rng
def limit(y, c):
    """circular look-ahead limiter: smooth gain, no distortion of the loop seam"""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = np.minimum(1, c / (np.abs(y).max(0) + 1e-9)); g = minimum_filter1d(g, 530, mode='wrap'); g = uniform_filter1d(uniform_filter1d(g, 265, mode='wrap'), 265, mode='wrap'); return y * g
def line(tr, k, inst, notes, root, start, g=1., pan=0., send=.4, leg=1.05, **kw):
    for b, n, d in notes: tr.put(k, inst(root + n, d * tr.b * leg + .12, **kw), start + b, g, pan, send)

# ------------------------------------------------------------------ ACT I: the open sand. 88 bpm, D hijaz, maqsum
def act1():
    tr = Track(88, 64, dict(t60=2.6, bright=4200, slaps=((.19, .5), (.37, .3))), 5); D = 50
    tr.bed('a', tr.drone(38), .55); tr.bed('a', tr.drone(45, K=9), .28); w = tr.pnoise(350, 1100); tr.bed('a', w * tr.lfo(5) ** 2 * .10 + tr.pnoise(1500, 5000) * tr.lfo(7) ** 3 * .035, 1, .1)
    bars = [0, 0, 5, 5] + [0, 0, 1, 0] + [0, 0, 0, 0] + [5, -2, 1, 0]  # chord roots above D
    tri = {0: (0, 7, 12), 1: (1, 8, 13), 5: (5, 8, 12), -2: (-2, 5, 10)}
    ost = [(0, 0), (.75, 7), (1.5, 12), (2, 13), (2.5, 12), (3.25, 7), (3.5, 8)]
    for b in range(16):
        r = bars[b]; B = b * 4
        for i, (o, n) in enumerate(ost):
            m = D - 12 + (n + r if n in (0, 7, 12) else n) ; m += {(5, 1): 0}.get((r, n), 0)
            if b % 4 == 3 and i >= 5: m = D + [4, 1][i - 5]
            tr.put('a', oud(m, 1.7, .5 + .3 * (o == 0) + rng.uniform(-.06, .06), .8), B + o, .62, -.28 + .12 * (i % 3), .35)
        # b: frame drums, sand, low pluck
        for o, h in ((0, 'D'), (.5, 't'), (1.5, 't'), (2, 'D'), (3, 't')) + (((3.5, 'k'), (3.75, 'k')) if b % 2 else ((2.75, 'k'),)) + (((1, 'k'), (1.25, 'k')) if b % 4 == 2 else ()):
            if h == 'D': tr.put('b', dum(82, .95 + rng.uniform(-.1, .05)), B + o, .9, 0, .22)
            else: tr.put('b', tek(385 if h == 't' else 440, (.8 if h == 't' else .42) + rng.uniform(-.07, .07)), B + o, .55, .2, .3)
        for q in range(16): tr.put('b', shaker((.25, .12, .5, .16)[q % 4] * rng.uniform(.8, 1.15), .1, 5000), B + q / 4 + (.03 if q % 2 else 0), .55, -.3, .12)
        for o, n in ((0, 0), (1.5, 0), (2.5, 7), (3.5, 0)): tr.put('b', oud(D - 24 + r + (n if r != 1 else n), 1.1, .75, .5) + .35 * np.pad(sine(hz(D - 24 + r), .5) * ad(.5, .005, .2), (0, int(1.1 * SR) - int(.5 * SR))), B + o, .7, 0, .1)
        # c: war drums, driving strings, brass
        for o, v in ((0, 1), (1.5, .6), (2.5, .8)) + (((3, .6), (3.25, .7), (3.5, .85), (3.75, 1)) if b % 4 == 3 else ()): tr.put('c', taiko(50 if o < 3 else 62, v), B + o, .85, 0, .3)
        for q in range(16):
            n = (0, 0, 12, 0, 0, 7, 0, 13, 0, 0, 12, 0, 8, 7, 4, 7)[q]; n = n + r if n in (0, 7, 12) else n
            tr.put('c', strings(D - 12 + n, .17, .008, .09), B + q / 4, .30 * (1.25 if q % 8 in (0, 3, 6) else .8), .35, .3)
        if b % 2 == 0:
            for n in (r, r + 7): tr.put('c', brass(D - 12 + n, 1.5 * tr.b, .05, .4, .75), B, .34, -.15, .45)
    line(tr, 'a', ney, [(b, n, d) for b, n, d in MOTIF], D + 12, 16, .5, .25, .7, vel=.8); line(tr, 'a', ney, [(0, 5, 1), (1, 4, .5), (1.5, 1, .5), (2, 0, 3)], D + 12, 25, .48, .25, .7)
    line(tr, 'a', ney, [(0, 10, 1.5), (1.5, 8, .5), (2, 7, .5), (2.5, 8, .5), (3, 5, 1.5), (4.5, 4, .5), (5, 5, .5), (5.5, 4, .5), (6, 1, .75), (6.75, 0, 3)], D + 12, 48, .5, .2, .7)
    for s0, g in ((32, .62),): line(tr, 'c', brass, [(b * 2, n, d * 2) for b, n, d in MOTIF], D, s0, g, .1, .5, att=.08, rel=.3, bright=.85); line(tr, 'c', brass, [(b * 2, n, d * 2) for b, n, d in MOTIF], D - 12, s0, g * .8, -.1, .4, bright=.7)
    for b, k, r in tr.segs(bars):
        for j, n in enumerate(tri[r]): tr.put('a', choir(D + n - (12 if j else 0), k * 4 * tr.b + 1.2, 'oo', 5, .9, 1.5), b * 4, .20, 0, .6)
        if b >= 4:
            for n in tri[r]: tr.put('c', choir(D + n, k * 4 * tr.b + .6, 'ah', 6, .7, .8), b * 4, .22, 0, .6)
    tr.finish('act1', dict(a=80, b=56, c=80), dict(a=(-21, 0), b=(-21.5, 1), c=(-19, 0)))

# ------------------------------------------------------------------ ACT II: the burning legion. 7/8 (3+2+2), B phrygian major, chant and anvils
def act2():
    tr = Track(196, 140, dict(t60=3.2, bright=3400, slaps=((.11, .4),)), 6); R = 47
    tr.bed('a', tr.drone(35, K=18, tilt=.95), .5); tr.bed('a', tr.drone(42, K=8), .22); f = tr.pnoise(60, 240); tr.bed('a', f * tr.lfo(9) ** 2 * .22 + tr.pnoise(700, 2600) * tr.lfo(20) ** 4 * .06, 1, .1)
    roots = [0, 0, 1, 0, 0, 0, 1, 0, -2, -2, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0]
    chant = [[(0, 0, 7), (7, 1, 3), (10, 0, 4), (14, 4, 5), (19, 5, 2), (21, 1, 3), (24, 0, 4)], [(0, 7, 7), (7, 8, 3), (10, 7, 4), (14, 5, 3), (17, 4, 2), (19, 5, 2), (21, 4, 3), (24, 1, 2), (26, 0, 2)]]
    for k, c in ((0, 0), (28, 1), (84, 0), (112, 1)):
        for b, n, d in chant[c]:
            for o, g in ((0, .6), (-12, .42), (7 if n in (0, 1, 5) else 12, .16)): tr.put('a', choir(R + n + o, d * tr.b * 1.05 + .5, 'oh' if d > 3 else 'eh', 6, .16, .45, .04), k + b, g, 0, .6)
    line(tr, 'a', ney, [(0, 5, 7), (7, 8, 3.5), (10.5, 7, 3.5), (14, 8, 3.5), (17.5, 5, 3.5), (21, 4, 7)], R + 12, 56, .40, .3, .8, vel=.7)
    for k, fq in ((0, 247), (49, 262), (98, 220)): tr.put('a', bowed(fq, 9, 4, 4), k, .5, -.4, .7)
    for b in range(20):
        B = b * 7; r = roots[b]
        for o, v in ((0, 1), (3, .62), (5, .7)): tr.put('b', dum(74, v), B + o, .95, 0, .25)
        for o, v in ((1, .35), (2, .6), (4, .75), (6, .8)) + (((6.5, .5), (4.5, .4)) if b % 2 else ()): tr.put('b', tek(330, v), B + o, .5, .25, .3)
        tr.put('b', anvil(520, .8), B + 3, .34, -.35, .5); tr.put('b', anvil(415, .55), B + 5, .30, -.3, .5)
        if b % 4 == 3: tr.put('b', anvil(640, .7), B + 6, .3, -.3, .5)
        for q in range(14): tr.put('b', shaker(.42 if q in (0, 6, 10) else .16, .09, 3600), B + q / 2, .5, .3, .1)
        for o, n in ((0, 0), (2, 0), (3, 7), (5, 0), (6, 1)): tr.put('b', strings(R - 12 + r + (n if n != 1 else 1 - r), .26, .01, .12, 4, .6), B + o, .55, 0, .15)
        for o, v in ((0, 1), (3, .75), (5, .85)) + (((6, .7), (6.5, .9)) if b % 2 else ()): tr.put('c', taiko(47, v, 1.3), B + o, .9, 0, .3)
        for o, n, d in ((0, 0, 1.6), (2, 0, .7), (3, 7, 1.3), (5, 8 - (r == 5) * 0, .8), (6, 7, .8)): tr.put('c', brass(R - 12 + r + n - (r if n == 8 else 0), d * tr.b + .1, .03, .12, .8, 3, .15), B + o, .42, -.2, .3)
        for q in range(7): tr.put('c', strings(R + 12 + (0, 7, 4, 1, 4, 0, 1)[q] + (r if q in (0,) else 0), .15, .006, .08), B + q, .22, .4, .35)
        if b % 4 == 3:
            for q in range(8): tr.put('c', dum(120, .25 + .09 * q, .3, .8), B + 3 + q * .5, .5, .15, .3)
    for k in (28, 84):
        line(tr, 'c', brass, [(b * 4.6667, n, d * 4.6667) for b, n, d in MOTIF], R, k, .6, .15, .55, att=.1, rel=.5, bright=.85); line(tr, 'c', choir, [(b * 4.6667, n, d * 4.6667) for b, n, d in MOTIF], R + 12, k, .55, 0, .6, att=.25, rel=.5)
    for b, k, n in tr.segs(roots, 8, 12) + tr.segs(roots, 16):
        for q in (0, 7, 12): tr.put('c', choir(R + n + q, k * 7 * tr.b + .6, 'ah', 6, .4, .7), b * 7, .26, 0, .6)
    tr.finish('act2', dict(a=80, b=56, c=80), dict(a=(-21, 0), b=(-21.5, 1), c=(-19, 0)))

# ------------------------------------------------------------------ ACT III: the lattice. 5/4 at 112, octatonic on C#; the motif comes back bent (0 6 7 3)
def act3():
    tr = Track(112, 80, dict(t60=4., bright=6500, slaps=((.27, .3),)), 7); R = 49; OCT = [0, 1, 3, 4, 6, 7, 9, 10]
    tr.bed('a', tr.drone(37, K=7, tilt=1.5), .6); tr.bed('a', tr.drone(43, K=6, tilt=1.6), .2); tr.bed('a', tr.pnoise(3000, 8000) * tr.lfo(16, ph=0) ** 6 * .05, 1, .4)
    roots = [0, 0, 0, 0, 3, 3, 1, 1, 6, 6, 4, 4, 1, 1, 0, 0]
    for q in range(80 * 2 // 3 + 1):  # glass in threes against five
        n = deg((q * 5) % 11 + 2, OCT); tr.put('a', glass(hz(R + 12 + n), 2.4, rng.uniform(.35, .7)), q * 1.5 if q * 1.5 < 80 else 0, .30 if q * 1.5 < 80 else 0, rng.uniform(-.8, .8), .75)
    for b in range(0, 16, 2):
        for n in (0, 6, 9): tr.put('a', choir(R + roots[b] + n, 10 * tr.b + 1.5, 'mm' if b % 4 else 'oo', 5, 2, 2), b * 5, .3, 0, .7)
    for k, fq in ((10, 311), (35, 370), (60, 294)): tr.put('a', bowed(fq, 7, 3, 3.5, 1.4), k, .55, .4, .8)
    bent = [(0, 0, 1.5), (1.5, 6, .5), (2, 7, 1), (3, 3, 3.5)]
    line(tr, 'a', ney, [(b * 1.6, n, d * 1.6) for b, n, d in bent], R + 12, 20, .42, -.2, .9, vel=.7, breath=1.8); line(tr, 'a', ney, [(b * 1.6, n, d * 1.6) for b, n, d in bent], R + 15, 60, .42, .2, .9, vel=.7, breath=1.8)
    for b in range(16):
        B = b * 5; r = roots[b]
        for o, v in ((0, 1), (.33, .55), (2.5, .85), (2.83, .5)): tr.put('b', dum(62, v, .6, .1), B + o, .95, 0, .15)  # a heart, not quite human
        for q in range(10):
            if (q * 3 + b) % 5 < 3: tr.put('b', tine(hz(R + deg((q * 3 + b * 2) % 9, OCT)), .5, .4 + .3 * (q % 5 == 0)), B + q * .5, .5, rng.uniform(-.5, .5), .4)
        for q in range(20): tr.put('b', grains(.05, 260, 3800, .4, .002), B + q * .25, .20 if q % 5 == 0 else .09, .3, .2)
        for o in (0, 1.5, 3, 4): tr.put('b', strings(R - 12 + r + (0 if o != 4 else 6), .3, .02, .16, 4, .45), B + o, .55, 0, .15)
        for o, v in ((0, 1), (2, .55), (3, .8), (4.5, .6)): tr.put('c', taiko(44, v, 1.4), B + o, .85, 0, .35)
        for q in range(15): tr.put('c', tine(hz(R + 12 + deg((q * 2 + b) % 10, OCT)), .35, .5 + .4 * (q % 3 == 0)), B + q / 3, .34, .6 * np.sin(q), .5)
        for o in (0, 1.25, 2.5, 3.75): tr.put('c', brass(R - 12 + r, .9 * tr.b, .02, .15, .6, 3, .5), B + o, .40, -.2, .35)
        if b % 2 == 0:
            for n in (0, 6, 13): tr.put('c', brass(R - 12 + r + n, 9 * tr.b, 2.2, 1.2, .8, 3, .25, 120 if b % 4 == 2 else 0), B, .30, .2, .5)
    for k, o in ((20, 0), (60, 3)):
        line(tr, 'c', choir, [(b * 3.2, n + o, d * 3.2) for b, n, d in bent], R + 12, k, .75, 0, .7, att=.3, rel=.7); line(tr, 'c', brass, [(b * 3.2, n + o, d * 3.2) for b, n, d in bent], R, k, .5, .1, .5, att=.12, rel=.4, bright=.8)
    for k in (0, 40):
        for n in (0, 1, 6, 7): tr.put('c', choir(R + 12 + n, 10 * tr.b + 1, 'ah', 5, 3.5, 1.2), k + 10, .2, 0, .7)
    tr.finish('act3', dict(a=80, b=56, c=80), dict(a=(-21, 0), b=(-21.5, 1), c=(-19, 0)))

# ------------------------------------------------------------------ BOSS: 132 bpm, D, 3+3+2
def boss():
    tr = Track(132, 96, dict(t60=2.2, bright=4600, slaps=((.17, .4),)), 8); D = 50
    tr.bed('a', tr.drone(38, K=16, tilt=.9), .42); tr.bed('a', tr.pnoise(80, 300) * tr.lfo(12) ** 2 * .16, 1, .1)
    roots = [0, 0, 1, 0, 0, 0, 1, -2, 0, 0, 1, 0, 5, 5, 1, 1, 0, 0, 1, 0, -4, -2, 1, 1]
    for b in range(24):
        B = b * 4; r = roots[b]
        for q in range(8):
            n = (0, 0, 1, 0, 0, 1, 4, 1)[q]; m = D - 12 + (r if n == 0 else n)
            tr.put('a', strings(m, .24, .01, .11, 5, .8), B + q / 2, .55 * (1.3 if q in (0, 3, 6) else .75), -.2, .22); tr.put('a', strings(m - 12, .24, .01, .11, 3, .5), B + q / 2, .4 * (1.3 if q in (0, 3, 6) else .7), .1, .15)
        if b % 4 == 0: tr.put('a', bowed(185 if b % 8 else 208, 5, 2.4, 2.2), B, .5, .4, .6)
        for n in (0, 7): tr.put('a', choir(D - 12 + r + n, 4 * tr.b + .5, 'oh', 5, .35, .5), B, .3, 0, .5)
        for o, v in ((0, 1), (1.5, .85), (3, .9)) + (((2.5, .5), (3.5, .75), (3.75, .8)) if b % 2 else ()): tr.put('b', taiko(52, v, .9), B + o, .8, 0, .2)
        for o in (1, 3): tr.put('b', dum(150, .9, .4, 1.1), B + o, .6, .1, .3); tr.put('b', tek(300, .9), B + o, .5, .1, .3)
        for q in range(16): tr.put('b', tek(430 + 40 * (q % 3), (.7, .2, .35, .55, .2, .3, .65, .25)[q % 8]), B + q / 4, .30, -.3, .15); tr.put('b', shaker(.4 if q % 4 == 2 else .15, .08), B + q / 4, .45, .35, .1)
        for o in (0, 1.5, 3): tr.put('c', brass(D - 24 + r + 12, .75 * tr.b, .02, .12, .95, 4, .2), B + o, .55, -.15, .3); tr.put('c', brass(D - 5 + r - (r == 1) * 0, .75 * tr.b, .02, .12, .9, 3), B + o, .32, .2, .3)
        tr.put('c', anvil(470, .9), B, .30, .4, .5); tr.put('c', taiko(41, 1, 1.5), B, .8, 0, .35)
        if b % 4 == 3:
            for q in range(8): tr.put('c', taiko(70 + 4 * q, .4 + .08 * q, .4), B + 2 + q / 4, .6, .3 - .08 * q, .25)
    for k, o, g in ((16, 0, .7), (64, 0, .85)):
        for inst, oc, gg, kw in ((brass, 0, 1, dict(att=.05, rel=.3, bright=.98)), (brass, -12, .8, dict(att=.05, rel=.3, bright=.8)), (choir, 12, .85, dict(att=.18, rel=.5))): line(tr, 'c', inst, [(b * 2, n, d * 2) for b, n, d in MOTIF], D + oc + o, k, g * gg, 0, .45, **kw)
    line(tr, 'c', brass, [(0, 5, 2), (2, 8, 1), (3, 7, 1), (4, 10, 2), (6, 8, 2), (8, 8, 3), (11, 5, 1), (12, 8, 2), (14, 7, 2)], D, 48, .6, .1, .5, bright=.95)
    line(tr, 'c', brass, [(0, 8, 4), (4, 10, 4), (8, 8, 2), (10, 7, 1), (11, 8, 1), (12, 5, 2), (14, 4, 2)], D, 80, .65, -.1, .5, bright=.95)
    for b, k, r in tr.segs(roots, 8):
        for n in (0, 7, 12) + ((16,) if r == 0 else ()): tr.put('c', choir(D + r + n - (12 if r + n > 13 else 0), k * 4 * tr.b + .4, 'ah', 6, .3, .5), b * 4, .24, 0, .55)
    tr.finish('boss', dict(a=80, b=56, c=80), dict(a=(-21, 0), b=(-20.5, 1), c=(-18.5, 0)))

# ------------------------------------------------------------------ TITLE: 60 bpm, the whole theme
def title():
    tr = Track(60, 64, dict(t60=4.2, bright=4800, slaps=((.31, .35),)), 9); D = 50
    tr.bed('a', tr.drone(38), .55); tr.bed('a', tr.drone(45, K=8), .25); tr.bed('a', tr.pnoise(400, 1300) * tr.lfo(4) ** 2 * .11 + tr.pnoise(2000, 6000) * tr.lfo(6) ** 3 * .03, 1, .2)
    ch = [(0, 7, 12, 16)] * 2 + [(-4, 8, 12, 15 - 3)] + [(0, 7, 12, 16)] + [(0, 7, 12, 16)] + [(5, 8, 12, 17)] + [(-2, 5, 10, 13)] + [(0, 7, 12, 16)]
    for i in range(8):
        for j, n in enumerate(ch[i]): tr.put('a', choir(D + n - (12 if j == 0 else 0), 8 + 2.4, 'oo' if i < 2 else 'ah' if 3 < i < 7 else 'oh', 6, 2.6, 2.6), i * 8, .17 + .05 * (3 < i < 7), 0, .7)
        for o, n in enumerate((0, 1, 2, 3, 2, 1, 2, 1)):
            if i >= 1: tr.put('a', oud(D + sorted(ch[i])[n], 2.6, .45 + .12 * (o == 0), .75), i * 8 + o, .5, -.35 + .1 * n, .5, .012)
        if i % 2 == 1 or i > 3: tr.put('a', taiko(46, .7, 1.6), i * 8, .6, 0, .5); tr.put('a', dum(78, .5), i * 8 + 5.5, .5, .1, .5); tr.put('a', dum(78, .35), i * 8 + 6, .5, .1, .5)
    line(tr, 'a', ney, [(b * 2, n, d * 2) for b, n, d in MOTIF], D + 12, 8, .55, .15, .8, vel=.9)
    line(tr, 'a', ney, [(0, 5, 2), (2, 4, 1), (3, 1, 1), (4, 0, 4)], D + 12, 24, .5, .15, .8)
    for inst, o, g, kw in ((brass, 0, .55, dict(att=.25, rel=.6, bright=.6)), (choir, 12, .55, dict(att=.4, rel=.9))): line(tr, 'a', inst, [(0, 0, 3), (3, 7, 1), (4, 8, 2), (6, 4, 2), (8, 8, 2), (10, 7, 2), (12, 5, 2), (14, 4, 1), (15, 1, 1.2), (16, 10, 3), (19, 8, 1), (20, 7, 1), (21, 5, 1), (22, 4, 1), (23, 1, 1), (24, 0, 6)], D + o, 32, g, 0, .6, **kw)
    for b in range(32, 60, 4): tr.put('a', strings(D - 12 + {0: 0, 1: 5, 2: -2, 3: 0}[(b - 32) // 8], 4.6, 1.2, 1.2, 5, .5), b, .35, .1, .5)
    tr.finish('title', dict(a=80), dict(a=(-18, 0)), order='a')

# ------------------------------------------------------------------ MAP: 84 bpm, thinking music. b = drums, for danger and the hunter
def map_():
    tr = Track(84, 64, dict(t60=2.8, bright=4500), 10); G = 45  # A
    tr.bed('a', tr.drone(33 + 12, K=9), .32); tr.bed('a', tr.drone(33, K=8), .3); tr.bed('a', tr.pnoise(500, 1500) * tr.lfo(6) ** 2 * .06, 1, .2)
    rt = [0, 0, 1, 1, 0, 0, 1, 0, -2, -2, 1, 1, 5, 5, 1, 0]
    pat = [(0, 0), (.5, 7), (1, 12), (1.5, 8), (2.25, 7), (2.75, 12), (3.5, 4)]
    for b in range(16):
        r = rt[b]; B = b * 4
        for i, (o, n) in enumerate(pat):
            if (b * 7 + i * 3) % 11 == 0 and i: continue
            tr.put('a', oud(G + (n + r if n in (0, 7, 12) else n) + (12 if (b // 4) % 2 and i in (2, 5) else 0), 2., .42 + .2 * (i == 0), .7), B + o, .6, (-.35, .1, .35)[i % 3], .45, .008)
        for o, v in ((0, .8), (1.5, .4), (2.5, .65)): tr.put('b', dum(76, v, .7, .2), B + o, .85, 0, .3)
        for o in (1, 2, 3, 3.5, 3.75)[: 3 + (b % 2) * 2]: tr.put('b', tek(360, .45), B + o, .4, .3, .4)
        for q in range(8): tr.put('b', shaker(.35 if q % 2 else .18), B + q / 2, .45, -.3, .15)
        for o in (0, 2.5): tr.put('b', strings(G - 12 + r, .6, .03, .3, 4, .45), B + o, .55, 0, .2)
    for b, k, r in tr.segs(rt):
        for n in (0, 7, 12): tr.put('a', choir(G + r + n, k * 4 * tr.b + 1, 'mm' if n == 0 else 'oo', 5, 1, 1.4), b * 4, .24, 0, .6)
    line(tr, 'a', ney, [(b, n, d) for b, n, d in MOTIF], G + 24, 16, .36, .2, .9, vel=.65); line(tr, 'a', ney, [(0, 10, 1), (1, 8, .5), (1.5, 7, .5), (2, 5, 1), (3, 4, 2.5)], G + 12, 40, .4, .2, .8, vel=.65)
    line(tr, 'a', strings, [(b * 2, n, d * 2) for b, n, d in MOTIF], G + 12, 0, .4, -.2, .6, att=.3, rel=.5, bright=.6)
    tr.finish('map', dict(a=80, b=48), dict(a=(-20, 0), b=(-23, 1)), order='ab')

# ------------------------------------------------------------------ DIALOGUE: 60 bpm, almost nothing. b = dread
def dialogue():
    tr = Track(60, 48, dict(t60=4., bright=3800), 12); D = 50
    tr.bed('a', tr.drone(38, K=10, tilt=1.3), .5); tr.bed('a', tr.drone(50, K=5, tilt=1.4), .16); tr.bed('a', tr.pnoise(350, 1000) * tr.lfo(4) ** 2 * .07, 1, .2)
    for i, (r, c) in enumerate((((0), (0, 7, 12)), (0, (0, 7, 14)), (1, (1, 8, 12)), (-2, (-2, 5, 12)), (5, (-7, 5, 12)), (0, (0, 7, 12)))):
        for n in c: tr.put('a', choir(D + n, 8 + 2.5, 'oo', 5, 3, 3), i * 8, .2, 0, .7)
        for o, n in ((0, c[0]), (.5, c[1]), (3, c[2]), (3.5, c[2] + 1 if i % 2 == 0 else c[1]), (4, c[2])): tr.put('a', oud(D + n, 3., .4, .65), i * 8 + o, .45, .25 - .2 * (o % 1), .6, .015)
    line(tr, 'a', strings, [(b * 2, n, d * 2) for b, n, d in MOTIF], D, 40, .38, -.15, .7, att=.5, rel=.8, bright=.55); line(tr, 'a', ney, [(0, 7, 2), (2, 5, 1), (3, 4, 3)], D + 12, 36, .3, .2, .9, vel=.6, breath=1.6)
    for k, f in ((2, 147), (17, 156), (33, 139)): tr.put('b', bowed(f, 10, 5, 4.5, 1.3), k, .6, -.3, .7); tr.put('b', bowed(f * 1.06, 9, 5, 4, 1.3), k + 1.5, .4, .4, .7)
    for b in range(0, 48, 2): tr.put('b', dum(58, .8, .7, .05), b, .7, 0, .25); tr.put('b', dum(58, .45, .7, .05), b + .4, .7, 0, .25)
    for k in (8, 24, 40):
        for n in (0, 1): tr.put('b', strings(D - 12 + n, 7, 3, 3, 4, .5), k, .4, 0, .5)
    tr.finish('dialogue', dict(a=80, b=40), dict(a=(-22, 0), b=(-24, 1)), order='ab')

# ------------------------------------------------------------------ HAVEN: 72 bpm, G; shade, water, tea. Market, haven, epilogue
def haven():
    tr = Track(72, 48, dict(t60=2., bright=5200), 13); G = 43; AEO = [0, 2, 3, 5, 7, 8, 10]
    tr.bed('a', tr.drone(43, K=8, tilt=1.3), .3); tr.bed('a', tr.pnoise(900, 3000) * tr.lfo(9) ** 3 * .03, 1, .3)
    ch = [0, 0, 5, 3, 0, 8, 10, 0, 5, 3, 10, 0]
    for b in range(12):
        r = ch[b]; B = b * 4; tri = [0, 7, 12, 15 if r in (0, 5) else 16, 19]
        for o, i in ((0, 0), (.66, 2), (1, 3), (1.66, 4), (2, 2), (2.66, 3), (3, 1), (3.33, 2), (3.66, 3)): tr.put('a', oud(G + r % 12 - (12 if r > 7 else 0) + tri[i] + (12 if r > 7 and i else 0) * 0, 1.9, .45 + .2 * (i == 0) + rng.uniform(-.05, .05), .85), B + o, .6, -.3 + .15 * i, .4, .01)
        for o, h, v in ((0, 'D', .6), (1, 't', .35), (1.66, 'k', .3), (2, 'D', .4), (3, 't', .4), (3.66, 'k', .25)): tr.put('a', dum(92, v, .5, .2) if h == 'D' else tek(400, v), B + o, .5, .15, .35)
        for q in range(6): tr.put('a', shaker(.2 if q % 2 else .3), B + q * .66, .3, -.4, .2)
        if b % 2 == 0:
            for n in (0, 7): tr.put('a', choir(G + 12 + r % 12 - (12 if r > 4 else 0) + n, 8 * tr.b + 1, 'oo', 5, 1.6, 1.6), B, .17, 0, .6)
    aeo = [(0, 0, 1.5), (1.5, 7, .5), (2, 8, 1), (3, 3, 3)]
    line(tr, 'a', ney, aeo + [(6.5, 5, .5), (7, 3, .5), (7.5, 2, .5), (8, 3, .66), (8.66, 2, .34), (9, 0, 2.5)], G + 24, 8, .4, .2, .6, vel=.75); line(tr, 'a', ney, [(0, 12, 1.5), (1.5, 10, .5), (2, 8, .66), (2.66, 7, .34), (3, 8, 1), (4, 7, 2), (6, 5, .66), (6.66, 7, .34), (7, 3, 1), (8, 2, 1), (9, 0, 3)], G + 24, 28, .4, .2, .6, vel=.75)
    tr.finish('haven', dict(a=80), dict(a=(-20, 0)), order='a')
ALL = dict(act1=act1, act2=act2, act3=act3, boss=boss, title=title, map=map_, dialogue=dialogue, haven=haven)
if __name__ == '__main__':
    for n in (ALL if 'all' in sys.argv[1:] else sys.argv[1:]): ALL[n]()
