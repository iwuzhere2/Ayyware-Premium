"""Inked portraits for every CAST id: python ink_people.py seren corran ... | all  [--draft] [--out DIR]
Writes assets/portraits/<id>.webp (900 x 1100). Base mesh: MakeHuman / MPFB (CC0); everything else is modelled and drawn by script."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people_kit import *
BLUE, IVORY, BRASS, CYAN = '#2f62b5', '#f1e4c6', '#d8a94c', '#46c2ee'; SAND, RUST, TEAL = '#dfbd84', '#b5502c', '#2f8f8a'; ORANGE, IRON, SOOT, MELT = '#d9622b', '#5a5661', '#37333d', '#ffd27a'
CRIM, LACQ, GOLD = '#b3262b', '#3a3540', '#e3ae3f'; NAVY = '#2a3d6b'; VERD, DEEP, BONE, GLOW = '#58b09c', '#1f5a55', '#e8dcc0', '#b6ff8a'; VIO, PLUM, PINK, LITE = '#7d4bb8', '#43265f', '#eab7c4', '#e3b0ff'
DRAFT = '--draft' in sys.argv; CASTFN = {}
def person(fn): CASTFN[fn.__name__] = fn; return fn
def go(cam, P, back, spp=None, key=(-.6, .55, .75), rim=(.8, .35, -.5), soft=1.2, **k):
    s = .75 if DRAFT else 2; W, H = int(900 * s), int(1100 * s); A = shoot(cam, W, H, key, rim, spp or (10 if DRAFT else 20), soft); b = Back(W, H, back[0]); back[1](b); im = draw(cam, P, A, W, H, b.rgb(back[2] if len(back) > 2 else .0), **k); return im
def pal(*c): return np.array([hexc(q) for q in c])
def fur(P, ring, r, cols, n=90, rows=6, ln=.045, w=.0065, seed=1, spread=(-10, 200), hang=.5, line=.45):
    """fur roll along a closed ring of points (posed space): fine overlapping tufts, lines only where depth breaks"""
    g = np.random.default_rng(seed); q = spline(ring, 12, True); c = q.mean(0); tube('furcore', np.r_[q, q[:1]], r * .85, hexc(cols[0]) * .80, n=12, smooth=0, line=line, grp='fur'); V, F, K = [[] for _ in cols], [[] for _ in cols], [0] * len(cols)
    for j in range(rows):
        for i in range(n):
            t = (i + g.random() * .9 + j * .5) / n * len(q); a = q[int(t) % len(q)]; tn = unit(q[(int(t) + 3) % len(q)] - a); o = unit((a - c) * [1, 1, 0]); th = np.radians(spread[0] + (spread[1] - spread[0]) * (j + g.random()) / rows); d = o * np.sin(th) + V3(0, 0, 1) * np.cos(th); clump = np.sin(t * .55 + j * 1.3) * .5; s_ = tn * (g.normal(.0, .18) + clump); L = ln * g.uniform(.6, 1.25)
            b = a + d * r * .55; e1 = b + (d + s_ * .4 + V3(0, 0, -hang * .2)) * L * .55; e2 = b + (d * .8 + s_ + V3(0, 0, -hang)) * L; v, f = tube_g([b, e1, e2], w * g.uniform(.7, 1.3), 5, (.8, 1, .7, .05), .4, np.cross(d, tn) + d, True, 4); z = g.integers(len(cols)); V[z].append(v); F[z] += [[m + K[z] for m in y] for y in f]; K[z] += len(v)
    for z, cc in enumerate(cols):
        if V[z]: mesh(f'fur{z}', np.concatenate(V[z]), F[z], cc, 'hair', line=line, grp='fur')
def folds(amp=.006, sx=26., sz=20., seed=0):
    """cloth folds for shells: a few travelling ridges, stronger away from the chest centre"""
    a, b, c = np.random.default_rng(seed).random(3) * 6.28
    return lambda n: amp * (np.sin(n[:, 0] * sx * 1.7 + n[:, 2] * sz * 1.9 + a + 1.6 * np.sin(n[:, 2] * sz + b)) + .7 * np.sin(-n[:, 0] * sx * 2.9 + n[:, 2] * sz * 2.3 + c + n[:, 1] * 30)) * ss(.02, .2, np.abs(n[:, 0]))
def ringat(P, z, rx, ry, cy=.0, tilt=0., n=12, bone='neck01', dz=None):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); p = np.stack([rx * np.sin(a), cy - ry * np.cos(a), z - tilt * np.cos(a) + (dz(a) if dz else 0)], 1); return P.bn(bone, p)
# ------------------------------------------------------------------ Vantaris
@person
def seren():
    P = Person(skin='#d6a07a', sex=.0, age=19, muscle=.5, weight=.40, race=(.62, .12, .26), ideal=.8, shoulders=.9, iris='#5fa9c9', gaze=(-4, 1),
        face={'eyes/eye-scale-incr': .95, 'cheek/cheek-bones-incr': .75, 'cheek/cheek-volume-decr': .35, 'head/head-oval': .3, 'chin/chin-width-decr': .35, 'head/head-scale-horiz-decr': .25, 'chin/chin-triangle': .2, 'nose/nose-scale-horiz-decr': .4, 'nose/nose-point-up': .2, 'mouth/mouth-upperlip-volume-incr': .1, 'mouth/mouth-lowerlip-volume-incr': .25, 'mouth/mouth-scale-horiz-decr': .25, 'eyes/eye-corner2-up': .45, 'neck/neck-scale-vert-incr': .2},
        expr={'eyebrows-down': .35, 'eye-slit': .10, 'mouth-compression': .12}, pose={'neck02': (0, 0, -9), 'head': (4, -5, -13)})
    Hd = Head(P)
    # flight suit neck and coat
    def suit(r, N, p): b = np.floor((r[:, 2] * 100 + .15 * np.sin(r[:, 0] * 90)) / 1.15).astype(int); return np.where((b % 2 == 0)[:, None], hexc('#33476f'), hexc('#26365a')), b % 2
    shell(P, 'suit', lambda n: AND(.655 - n[:, 2] - .25 * np.maximum(-n[:, 1] - .02, 0), n[:, 2] - .30, .17 - np.abs(n[:, 0])), .004, '#2b3b60', paint=suit, disp=lambda n: .0022 * np.sin(n[:, 2] * 545))
    def coat(r, N, p):
        ax, z = np.abs(r[:, 0]), r[:, 2]; op = .028 + (z - .40) * .22; fr = r[:, 1] < -.0; c = np.zeros(len(r), int); c[fr & (ax < op + .045)] = 1; c[fr & (ax < op + .008)] = 2; c[(ax > .165) & (ax < .176)] = 2; c[(ax > .215) & (ax < .245)] = 3; return pal(BLUE, '#e9d9b6', BRASS, '#e9d9b6')[c], c
    shell(P, 'coat', lambda n: AND(.625 - n[:, 2], n[:, 2] - .28, .60 - np.abs(n[:, 0]), OR(np.abs(n[:, 0]) - .028 - (n[:, 2] - .40) * .22, n[:, 1] + .02)), lambda n: .018 + .008 * ss(.12, .17, np.abs(n[:, 0])), BLUE, paint=coat, solid=.008, disp=folds(.007))
    fur(P, ringat(P, .612, .105, .100, .012, .040, dz=lambda a: .030 * (np.cos(a / 2) ** 2 < .5)), .030, ['#f3e6cb', '#e6d3ae', '#fbf2dd'], ln=.045)
    # hair: jaw-length, parted on the right, blown by the hangar wind
    hc, h2 = '#35272d', '#4b373d'; Hd.cap('cap', lambda n: scalp(n, up=-.010, temple=-.006), .007, hc); g = np.random.default_rng(4); cc = lambda: hc if g.random() < .62 else h2
    for rw, (lf, dl) in enumerate(((.016, .0), (.027, -.012))):
        for a1 in np.arange(48, 185, 10): Hd.fall(-24 + max(0, a1 - 60) * .25 + g.normal(0, 3), 66 + rw * 8, a1 + g.normal(0, 4), .085 + dl + g.uniform(-.012, .022), (.030 + g.uniform(0, .035), .0), lf, .0165, cc(), e1=14 if a1 < 60 else 4, curl=g.uniform(-.008, .012))
        for a1 in np.arange(-66, -180, -10): Hd.fall(-30 - max(0, -a1 - 60) * .2 + g.normal(0, 3), 64 + rw * 8, a1 + g.normal(0, 4), .080 + dl + g.uniform(-.012, .02), (.012 + g.uniform(0, .02), .01), lf, .0165, cc(), curl=g.uniform(-.006, .012))
    for a1, e1, L, w, wx in ((34, 24, .05, .013, .045), (44, 20, .075, .014, .05), (22, 30, .035, .010, .05), (56, 16, .10, .013, .06)): Hd.fall(-22, 60, a1, L, (wx, -.012), .026, w, cc(), e1=e1, curl=.008)
    for a1, e1, L, w, wx in ((8, 27, .022, .012, .030), (-6, 31, .012, .010, .022), (20, 24, .035, .012, .040), (-40, 22, .06, .010, .012)): Hd.fall(-24, 58, a1, L, (wx, -.010), .022, w, cc(), e1=e1, curl=.006)
    for a1, L, wx in ((60, .12, .085), (95, .12, .09)): Hd.fall(-20, 68, a1, L, (wx, -.01), .034, .006, hc, e1=10, line=.6, curl=.014)
    # braid in front of the ear on the near side
    b0 = Hd.at(-70, 10, .034); br = [b0, b0 + V3(-.004, -.006, -.03), b0 + V3(-.006, -.012, -.07), b0 + V3(-.004, -.02, -.115)]; q = P.hp(spline(br, 8))
    for i in range(0, len(q) - 1, 3): ball(f'br{i}', q[i], .0085, hc, 'hair', sc=(1, .8, 1.25), n=10, grp=f'br{i % 2}')
    for i in (10, 19): lathe(f'ring{i}', [(.0098, -.005), (.011, 0), (.0098, .005)], q[i], q[i + 1] - q[i - 1], BRASS)
    # ear comm with a kestrel feather
    e0 = P.hp(Hd.at(-92, 4, .040))[0]; ex = P.face_rot @ V3(-1, 0, 0); lathe('comm', [(.017, -.004), (.019, 0), (.019, .006), (.012, .011), (.006, .012)], e0, ex, BRASS); lathe('comm2', [(.009, .0), (.009, .014), (.006, .016)], e0, ex, CYAN, 'glow')
    fe = P.face_rot @ np.stack([V3(0, .55, .83), V3(0, .83, -.55), V3(-1, 0, 0)], 1); plate('feather', [(0, -.006), (.05, -.012), (.105, -.008), (.135, .004), (.10, .012), (.05, .010), (0, .004)], .003, e0 + ex * .008, fe, BLUE, 'cloth'); plate('feather2', [(0, -.002), (.12, .001), (0, .002)], .003, e0 + ex * .011, fe, IVORY, 'cloth')
    cam = Cam(P.hn((0, -.03, .745))[0] + [.012, 0, -.045], .56, az=-14, el=-3, roll=-2)
    def back(b):
        b.disc(640, 330, 235, '#f6dfae', 2.4); b.fill([(-10, 640), (-10, 330), (40, 300), (60, 210), (88, 205), (100, 300), (150, 330), (165, 420), (230, 430), (250, 520), (330, 545), (340, 700)], '#c98f62'); b.hatch([(60, 210), (88, 205), (100, 300), (150, 330), (165, 420), (230, 430), (250, 520), (330, 545), (340, 700), (120, 700)], 11, 70)
        b.dunes(600, 900, ['#e0a566', '#d59555', '#e6b274', '#cf8a50'], 4, 60)
        for x, y, s in ((700, 190, 1.), (790, 245, .7), (610, 150, .55)): b.fill(np.array([(-46, 6), (-14, -8), (0, -26), (14, -8), (46, 6), (12, 4), (0, 22), (-12, 4)]) * s + [x, y], '#2f4f8a', 2, close=True)
    def strokes(C, fs, pr, k):
        for i, (x0, L) in enumerate(((3.3, 1.5), (4.15, 1.9), (4.95, 1.5))): fs([(-x0, 73.95 + i * .12), (-x0 - .10, 73.5), (-x0 + .12, 73.95 - L)], 7.5, col='#2b5cae', a=.92, taper=(.12, .8))
        fs([(-1.5, 77.9), (-1.0, 77.3), (-.75, 76.7)], 2.2, col='#8c4f42')
    return go(cam, P, ('#efc98d', back), lips='#b4574f', liptone=.6, brow=dict(col='#2a1c20', w=11, inn=-.25, arch=.1), lash=1.15, strokes=strokes, blush=.4)
# ------------------------------------------------------------------ Qasirin
@person
def idrass():
    P = Person(skin='#8a5636', sex=1., age=48, muscle=.6, weight=.38, race=(.55, .35, .1), ideal=.5, iris='#c9a24a', gaze=(3, -1), face={'cheek/cheek-bones-incr': .7, 'nose/nose-hump-incr': .6, 'nose/nose-scale-vert-incr': .3, 'chin/chin-jaw-drop-incr': .3, 'head/head-rectangular': .3}, expr={'eyebrows-down': .3}, pose={'neck02': (0, 0, 7), 'head': (3, 3, 10)})
    Hd = Head(P)
    hood(P, SAND, seed=3); cowl(P, TEAL, seed=5)
    cam = Cam(P.hn((0, -.03, .745))[0] + [0, 0, -.05], .60, az=14, el=-6)
    def back(b): b.dunes(400, 900, ['#c98f62', '#b97a4e'], 3)
    return go(cam, P, ('#8f4b33', back), lips='#7a4035', brow=dict(col='#1d1414', w=13), lash=.4, wr=.6)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; out = next((x.split('=')[1] for x in sys.argv if x.startswith('--out=')), os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/portraits')))
    for n in (list(CASTFN) if a == ['all'] else a): t = time.time(); reset(); im = CASTFN[n](); save(f'{out}/{n}.' + ('png' if DRAFT else 'webp'), im, (675, 825) if DRAFT else (900, 1100)); print(n, round(time.time() - t, 1), 's', flush=True)
