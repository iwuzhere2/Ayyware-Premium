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
def ringat(P, z, rx, ry, cy=.0, tilt=0., n=12, bone='neck01', dz=None):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); p = np.stack([rx * np.sin(a), cy - ry * np.cos(a), z - tilt * np.cos(a) + (dz(a) if dz else 0)], 1); return P.bn(bone, p)
# ------------------------------------------------------------------ Vantaris
@person
def seren():
    P = Person(skin='#d6a07a', sex=.0, age=21, muscle=.55, weight=.42, race=(.62, .12, .26), ideal=.8, iris='#5fa9c9', gaze=(-4, 1),
        face={'eyes/eye-scale-incr': .75, 'cheek/cheek-bones-incr': .75, 'cheek/cheek-volume-decr': .35, 'head/head-oval': .3, 'chin/chin-width-decr': .25, 'nose/nose-scale-horiz-decr': .4, 'nose/nose-point-up': .2, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .35, 'eyes/eye-corner2-up': .45, 'neck/neck-scale-vert-incr': .2},
        expr={'eyebrows-down': .35, 'eye-slit': .10, 'mouth-compression': .12}, pose={'neck02': (0, 0, -9), 'head': (4, -5, -13)})
    Hd = Head(P)
    # flight suit neck and coat
    def suit(r, N, p): b = np.floor((r[:, 2] * 100 + .15 * np.sin(r[:, 0] * 90)) / 1.15).astype(int); return np.where((b % 2 == 0)[:, None], hexc('#33476f'), hexc('#26365a')), b % 2
    shell(P, 'suit', lambda n: AND(.655 - n[:, 2] - .25 * np.maximum(-n[:, 1] - .02, 0), n[:, 2] - .46, .17 - np.abs(n[:, 0])), .004, '#2b3b60', paint=suit, disp=lambda n: .0022 * np.sin(n[:, 2] * 545))
    def coat(r, N, p):
        ax, z = np.abs(r[:, 0]), r[:, 2]; op = .028 + (z - .40) * .22; fr = r[:, 1] < -.0; c = np.zeros(len(r), int); c[fr & (ax < op + .045)] = 1; c[fr & (ax < op + .008)] = 2; c[(ax > .165) & (ax < .176)] = 2; c[(ax > .215) & (ax < .245)] = 3; return pal(BLUE, '#e9d9b6', BRASS, '#e9d9b6')[c], c
    shell(P, 'coat', lambda n: AND(.625 - n[:, 2], n[:, 2] - .28, .60 - np.abs(n[:, 0]), OR(np.abs(n[:, 0]) - .028 - (n[:, 2] - .40) * .22, n[:, 1] + .02)), lambda n: .020 + .012 * ss(.12, .17, np.abs(n[:, 0])), BLUE, paint=coat, solid=.008)
    fur(P, ringat(P, .612, .105, .100, .012, .040, dz=lambda a: .030 * (np.cos(a / 2) ** 2 < .5)), .030, ['#f3e6cb', '#e6d3ae', '#fbf2dd'], ln=.045)
    # hair: short, wind-blown to the viewer's right, one brass-ringed braid
    hc = '#33262b'; Hd.cap('cap', lambda n: scalp(n), .006, hc); g = np.random.default_rng(4)
    for az in np.arange(-65, 66, 9):  # fringe rows from a side parting, swept across
        for el0, w in ((62, .013), (50, .012)):
            a = az + g.normal(0, 3); e1 = el0 - 14; Hd.lock([(a - 16, el0 + 14, .012), (a - 4, el0 + 2, .020), (a + 14, e1, .020), (a + 30 + g.uniform(0, 8), e1 - 12 - g.uniform(0, 8), .014 + g.uniform(0, .012))], w, hc if g.random() < .7 else '#46343a')
    for sd in (-1, 1):
        for az in np.arange(70, 176, 11):
            for el0, L in ((55, 34), (30, 38), (8, 34)):
                a = sd * az + g.normal(0, 4); Hd.lock([(a, el0 + 12, .010), (a + 4, el0 - 4, .020), (a + 10, el0 - L * .6, .020), (a + 24 + g.uniform(-6, 12), el0 - L - g.uniform(0, 8), .014 + g.uniform(0, .02))], .014, hc if g.random() < .7 else '#46343a')
    for i in range(12): a = -80 + i * 15; Hd.lock([(a, 70, .010), (a + 14, 64, .022), (a + 34, 52, .022), (a + 52, 40, .016)], .014, hc if i % 3 else '#46343a')
    # braid in front of the ear on the near side
    b0 = Hd.at(-74, 12, .012); br = [b0, b0 + V3(-.004, -.006, -.03), b0 + V3(-.006, -.012, -.07), b0 + V3(-.004, -.02, -.115)]; q = P.hp(spline(br, 8))
    for i in range(0, len(q) - 1, 3): ball(f'br{i}', q[i], .0085, hc, 'hair', sc=(1, .8, 1.25), n=10, grp=f'br{i % 2}')
    for i in (10, 19): lathe(f'ring{i}', [(.0098, -.005), (.011, 0), (.0098, .005)], q[i], q[i + 1] - q[i - 1], BRASS)
    # ear comm with a kestrel feather
    e0 = P.hp(Hd.at(-90, -7, .012))[0]; ex = P.face_rot @ V3(-1, 0, 0); lathe('comm', [(.017, -.004), (.019, 0), (.019, .006), (.012, .011), (.006, .012)], e0, ex, BRASS); lathe('comm2', [(.009, .0), (.009, .014), (.006, .016)], e0, ex, CYAN, 'glow')
    fe = P.face_rot @ np.stack([V3(0, .55, .83), V3(0, .83, -.55), V3(-1, 0, 0)], 1); plate('feather', [(0, -.006), (.05, -.012), (.105, -.008), (.135, .004), (.10, .012), (.05, .010), (0, .004)], .003, e0 + ex * .008, fe, BLUE, 'cloth'); plate('feather2', [(0, -.002), (.12, .001), (0, .002)], .003, e0 + ex * .011, fe, IVORY, 'cloth')
    cam = Cam(P.hn((0, -.03, .745))[0] + [.012, 0, -.045], .56, az=-14, el=-3, roll=-2)
    def back(b):
        b.disc(640, 330, 235, '#f6dfae', 2.4); b.fill([(-10, 640), (-10, 330), (40, 300), (60, 210), (88, 205), (100, 300), (150, 330), (165, 420), (230, 430), (250, 520), (330, 545), (340, 700)], '#c98f62'); b.hatch([(60, 210), (88, 205), (100, 300), (150, 330), (165, 420), (230, 430), (250, 520), (330, 545), (340, 700), (120, 700)], 11, 70)
        b.dunes(600, 900, ['#e0a566', '#d59555', '#e6b274', '#cf8a50'], 4, 60)
        for x, y, s in ((700, 190, 1.), (790, 245, .7), (610, 150, .55)): b.fill(np.array([(-46, 6), (-14, -8), (0, -26), (14, -8), (46, 6), (12, 4), (0, 22), (-12, 4)]) * s + [x, y], '#2f4f8a', 2, close=True)
    def strokes(C, fs, pr, k):
        for m in (False, True): fs([(3.05, 74.75), (3.2, 73.8), (3.15, 72.6), (2.95, 71.7)], 9, mirror=m, col='#2b5cae', a=.9, taper=(.1, .75), prof=[.8, 1, .8, .4])
        fs([(-1.5, 77.9), (-1.0, 77.3), (-.75, 76.7)], 2.2, col='#8c4f42')
    return go(cam, P, ('#efc98d', back), lips='#a84a48', brow=dict(col='#2a1c20', w=11, inn=-.25, arch=.1), lash=1.15, strokes=strokes, blush=.4)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; out = next((x.split('=')[1] for x in sys.argv if x.startswith('--out=')), os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/portraits')))
    for n in (list(CASTFN) if a == ['all'] else a): t = time.time(); reset(); im = CASTFN[n](); save(f'{out}/{n}.' + ('png' if DRAFT else 'webp'), im, (675, 825) if DRAFT else (900, 1100)); print(n, round(time.time() - t, 1), 's', flush=True)
