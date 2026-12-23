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
def J(P, n): return B.joint(P.v, n)
def cam_(P, h=.58, az=0, el=-2, roll=0, dx=0., dz=-.045, fov=17): return Cam(P.hn((0, -.03, .745))[0] + [dx, 0, dz], h, az=az, el=el, roll=roll, fov=fov)
def hoodie(P, col, rx=.098, rz=.122, zc=.775, yf=-.118, depth=.235, low=148, peak=.0, fold=.006, seed=0, brim=.012, solid=.005, lean=.05, name='hood', drop=.0, **k):
    """fitted cowl hood: rim frames the face, body closes behind the head, lower ends run into whatever is on the neck"""
    v, uv, n, m = [], [], 72, 30
    for i, q in enumerate(np.linspace(-1, 1, n)):
        ph = np.radians(q * low); lo = max(0, abs(q) - .72) / .28
        for t in np.linspace(0, 1, m):
            r = (1 - .97 * t ** 3.2) * (1 + .10 * np.sin(t * np.pi)) + brim / rx * (np.exp(-(t / .05) ** 2)); f = fold * (noise1(q * 16 + t * 3, seed) * (.4 + t) + .8 * np.sin(q * 30 + 5 * t) * t * (1 - t) * 2)
            x = (rx * r + f) * np.sin(ph); z = zc + (rz * r + f + peak * np.exp(-(q / .16) ** 2) * (1 - t)) * np.cos(ph) - .02 * lo - drop * t; y = yf + depth * np.sin(t * np.pi / 2) + lean * (1 - np.cos(ph)) * .5 * (1 - t) - peak * .8 * np.exp(-(q / .2) ** 2) * (1 - t) ** 2; v.append((x, y, z)); uv.append((q, t, 0))
    return mesh(name, P.hn(np.array(v)), grid_faces(n, m), col, k.pop('kind', 'cloth'), ref=uv, sub=1, solid=solid, **k)
def beard(P, col, L=.012, top=.0, side=1., jag=.0022, mous=True, chinL=.02, seed=2, low=.640, cheek=.0, **k):
    def f(n):
        ax, y, z = np.abs(n[:, 0]), n[:, 1], n[:, 2]; g = np.interp(ax, [0, .012, .024, .034, .048, .060, .075], [.7135 if mous else .676, .7125 if mous else .676, .704 if mous else .682, .700 + cheek, .712 + cheek, .735 * side + .70 * (1 - side), .70]); u = g + top - z; lip = np.hypot(ax / .0268, (z - .6885) / .0135) - 1; return AND(u, z - low, lip * .012, .036 - np.maximum(y + .045, 0) - .02 * 0)
    j = np.random.default_rng(seed); s_ = shell(P, 'beard', lambda n: f(n) + jag * np.sin(n[:, 0] * 900) * np.cos(n[:, 2] * 300), lambda n: .003 + L * ss(.0, .03, f(n)) + chinL * np.exp(-((n[:, 0] / .022) ** 2 + ((n[:, 2] - .655) / .014) ** 2)), col, 'hair', solid=0, paint=k.pop('paint', None) or (lambda r, N, p: (hexc(col) * np.where(np.sin(r[:, 0] * 1500 + 2.5 * np.sin(r[:, 2] * 160) + 1.5 * np.sin(r[:, 0] * 333)) > .55, .72, 1)[:, None], np.zeros(len(r)))), **k); return s_
def beardlines(fs, col, a=.8, w=1.7, n=46, seed=1, L=1.3, zmax=71.2):
    g = np.random.default_rng(seed)
    for i in range(n):
        x = g.uniform(-5.4, 5.4); z = g.uniform(65.2, 67.6) + max(0, abs(x) - 2.6) * 1.15; q = x * -.06; fs([(x, z), (x + q, z - L * .5), (x + q * 1.6, z - L * g.uniform(.7, 1.2))], w, col=col, a=a, taper=(.3, .8), tol=.03)
    for i in range(14): x = g.uniform(-2.0, 2.0); fs([(x * .7, 71.05), (x * .95, 70.6), (x * 1.15, 70.1)], w, col=col, a=a, taper=(.3, .7), tol=.03)
def dome(P, side, col, r=(.085, .088, .070), n=3, kind='metal', trim=None, off=(.0, 0, .0), th=78, seed=0, drop=.032, sp=.0, **k):
    """layered shoulder guard; side +1 = sitter's left"""
    c = J(P, ('l' if side > 0 else 'r') + '-shoulder') + V3((off[0] + .012) * side, off[1], off[2] + .022); ax = unit(V3(side * .55, -.05, .84))
    for i in range(n):
        M = frame(unit(ax + V3(side * .34 * i, 0, -.24 * i))); a = np.linspace(0, 2 * np.pi, 30, endpoint=False); e = np.radians(np.linspace(0 if i == 0 else 38, th - 6 * i, 7)); v = np.array([[r[0] * np.sin(q) * np.cos(t), r[1] * np.sin(q) * np.sin(t), r[2] * np.cos(q)] for q in e for t in a]) * (1 - .03 * i) @ M.T + c + V3(side * .012 * i, 0, -drop * i); mesh(f'dome{side}{i}', v, grid_faces(7, 30, False, True), col if i % 2 == 0 or trim is None else trim, kind, solid=.005, **k)
def collar(P, col, z=.60, h=.10, r=.082, fl=.03, gap=38, top=None, kind='cloth', cy=.004, bone='spine01', solid=.006, name='collar', ell=.95, paint=None, n=60, m=8, curl=0., **k):
    """stand-up collar open at the front by +-gap degrees; top(a deg) scales the height"""
    v, uv = [], []
    for a in np.radians(np.linspace(gap, 360 - gap, n)):
        hh = h * (top(np.degrees(a) if a < np.pi else np.degrees(a) - 360) if top else 1)
        for t in np.linspace(0, 1, m): R_ = r + fl * t + curl * t ** 4; v.append((R_ * np.sin(a), cy - R_ * ell * np.cos(a), z + hh * t)); uv.append((np.degrees(a) - 180, t, 0))
    return mesh(name, P.bn(bone, np.array(v)), grid_faces(n, m), col, kind, ref=uv, solid=solid, paint=paint, **k)
def crop(P, Hd, col, thick=.004, up=0., temple=0., back=.70, n=0, seed=1, extra=None, **k): return Hd.cap('cap', lambda q: (scalp(q, back, up, temple) if extra is None else extra(q)) + .0016 * np.sin(q[:, 0] * 700 + q[:, 2] * 500), thick, col, solid=0, **k)
def foldpaint(r, c, seed=0, k=1.):
    """drawn cloth folds radiating from the armpits and round the sleeves: a flat darker step with a tapered ink line on its edge"""
    g = np.random.default_rng(seed + 50); c = np.array(c, float); fr = r[:, 1] < .02
    for sd in (-1, 1):
        for ox, oz, ths, lo in ((.150, .515, (158, 196, 232), 1), (.205, .575, (-70, -48, -98), 1), (.170, .600, (185, 205), 0), (.245, .47, (100, 205, 240, 262), 1)):
            dx, dz = r[:, 0] * sd - ox, r[:, 2] - oz; ro = np.hypot(dx, dz); an = np.degrees(np.arctan2(dz, dx))
            for t in ths:
                L = g.uniform(.07, .15) * (1 if lo else .7); w = g.uniform(-160, 160); d = np.radians((an - t - g.uniform(-8, 8) - w * (ro - .03) + 180) % 360 - 180) * ro; u = np.clip((ro - g.uniform(.018, .060)) / L, 0, 1); q = np.abs(np.sin(np.pi * u)) ** .6 * (u > 0) * (u < 1) * fr * (np.abs(d) < .03); c = np.where(((d > 0) & (d < .013 * q * k))[:, None], c * [.80, .76, .84], c); c = np.where((np.abs(d) < .0019 * q * k)[:, None], INK, c)
    return c
def torso(P, name, off, col, field=None, z=(.26, .62), arm=.60, fold=.006, seed=0, paint=None, **k):
    def pt(r, N, p): c, q = paint(r, N, p) if paint else (np.repeat(hexc(col)[None], len(r), 0), np.zeros(len(r))); return (foldpaint(r, c, seed) if fold and k.get('kind') != 'metal' else c), q
    return shell(P, name, lambda n: AND(z[1] - n[:, 2], n[:, 2] - z[0], arm - np.abs(n[:, 0]), *([field(n)] if field else [])), off, col, disp=folds(fold, seed=seed), solid=k.pop('solid', .006), paint=pt, **k)
def stripes(col, n=9): return hexc(col)
# ---- backdrop pieces (900 x 1100 units)
def bricks(b, y0, y1, step, col='#000', a=.35):
    for y in np.arange(y0, y1, step): b.line([(-10, y), (450, y + b.r.normal(0, 3)), (910, y)], 1.4, a)
def stacks(b, xs, base, col, smoke, top=(200, 420), w=70):
    for x in xs:
        t = b.r.uniform(*top); ww = w * b.r.uniform(.7, 1.3); P0 = [(x - ww * .62, base), (x - ww * .42, t), (x + ww * .42, t), (x + ww * .62, base)]; b.disc(x + 40, t - 60, 52, smoke, 0); b.disc(x + 95, t - 105, 70, smoke, 0); b.disc(x + 175, t - 150, 88, smoke, 0); b.fill(P0, col, 2.4, close=True); b.hatch([(x + ww * .1, base), (x + ww * .08, t), (x + ww * .42, t), (x + ww * .62, base)], 9, 90, 1.2, .6); b.fill([(x - ww * .52, t + 22), (x - ww * .52, t - 6), (x + ww * .52, t - 6), (x + ww * .52, t + 22)], col, 2.2, close=True)
def arch(b, x, y, w, h, col, inner, lw=2.4, d=26):
    t = np.linspace(np.pi, 0, 24); f = lambda ww, hh: np.r_[[(x - ww, y)], np.c_[x + ww * np.cos(t), y - hh + ww * 0 - ww * np.sin(t) * 1.15], [(x + ww, y)]]; b.fill(f(w + d, h), col, lw, close=True); b.fill(f(w, h), inner, lw, close=True); return f(w, h)
def rays(b, cx, cy, r0, r1, n, col, lw=1.8, k=.5):
    for i in range(n): a = 2 * np.pi * i / n; d = np.pi / n * k; b.fill([(cx + r0 * np.cos(a - d), cy + r0 * np.sin(a - d)), (cx + r1 * np.cos(a), cy + r1 * np.sin(a)), (cx + r0 * np.cos(a + d), cy + r0 * np.sin(a + d))], col, lw, close=True)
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
    torso(P, 'coat', lambda n: .018 + .008 * ss(.12, .17, np.abs(n[:, 0])), BLUE, z=(.28, .625), field=lambda n: OR(np.abs(n[:, 0]) - .028 - (n[:, 2] - .40) * .22, n[:, 1] + .02), paint=coat, solid=.008, fold=.007)
    fur(P, ringat(P, .612, .105, .100, .012, .040, dz=lambda a: .030 * (np.cos(a / 2) ** 2 < .5)), .030, ['#f3e6cb', '#e6d3ae', '#fbf2dd'], ln=.045)
    # hair: jaw-length, parted on the right, blown by the hangar wind
    hc, h2 = '#35272d', '#4b373d'; Hd.cap('cap', lambda n: scalp(n, up=-.010, temple=-.006), .007, hc); g = np.random.default_rng(4); cc = lambda: hc if g.random() < .62 else h2
    for rw, (lf, dl) in enumerate(((.016, .0), (.027, -.012))):
        for a1 in np.arange(48, 185, 10): Hd.fall(-24 + max(0, a1 - 60) * .25 + g.normal(0, 3), 66 + rw * 8, a1 + g.normal(0, 4), .085 + dl + g.uniform(-.012, .022), (.030 + g.uniform(0, .035), .0), lf, .0165, cc(), e1=14 if a1 < 60 else 4, curl=g.uniform(-.008, .012))
        for a1 in np.arange(-66, -180, -10): Hd.fall(-30 - max(0, -a1 - 60) * .2 + g.normal(0, 3), 64 + rw * 8, a1 + g.normal(0, 4), .080 + dl + g.uniform(-.012, .02), (.012 + g.uniform(0, .02), .01), lf, .0165, cc(), curl=g.uniform(-.006, .012))
    for a1, e1, L, w, wx in ((34, 24, .05, .013, .045), (44, 20, .075, .014, .05), (22, 30, .035, .010, .05), (56, 16, .10, .013, .06)): Hd.fall(-22, 60, a1, L, (wx, -.012), .026, w, cc(), e1=e1, curl=.008)
    for a1, e1, L, w, wx in ((10, 14, .012, .013, .034), (-4, 20, .010, .011, .028), (22, 10, .028, .013, .040), (-14, 26, .010, .009, .016), (-44, 14, .05, .012, .010)): Hd.fall(-24, 56, a1, L, (wx, -.010), .016, w, cc(), e1=e1, curl=.006)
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
@person
def corran():
    P = Person(skin='#8f5a3c', sex=1., age=57, muscle=.85, weight=.62, race=(.35, .6, .05), ideal=.5, shoulders=1.06, iris='#7c5a34', gaze=(6, 0), face={'head/head-square': .5, 'chin/chin-width-incr': .4, 'chin/chin-prominent-incr': .3, 'nose/nose-hump-incr': .4, 'cheek/cheek-bones-incr': .3}, expr={'eyebrows-down': .35, 'eye-slit': .18, 'mouth-corner-puller': .12}, pose={'neck02': (0, 0, 10), 'head': (2, 4, 14)})
    Hd = Head(P); hc = '#b9b0a6'; crop(P, Hd, '#8d857f', .005, up=.006, temple=.004); beard(P, hc, .010, chinL=.016, cheek=-.004)
    torso(P, 'suit', .006, '#2b3b60', z=(.3, .650), arm=.2, fold=0); 
    def jk(r, N, p): ax, z = np.abs(r[:, 0]), r[:, 2]; c = np.zeros(len(r), int); c[np.abs(r[:, 0] - .035 - (z - .5) * .25) < .006] = 2; c[(ax > .06) & (ax < .16) & (np.abs(z - .515) < .012)] = 1; q = ((z * 100 + ax * 30) / 3.2).astype(int) % 2; return pal('#28508f', BRASS, BRASS)[c], c + (ax > .165) * 4
    torso(P, 'jacket', .020, '#28508f', z=(.28, .612), paint=jk, seed=3)
    collar(P, '#28508f', z=.592, h=.082, r=.092, fl=.022, gap=26, paint=lambda r, N, p: (np.where((r[:, 1] > .84)[:, None], hexc(BRASS), hexc('#28508f')), (r[:, 1] > .84).astype(int)))
    dome(P, -1, IVORY, n=3, trim='#28508f', off=(-.012, 0, -.004)); dome(P, 1, '#28508f', n=2, kind='cloth', off=(-.012, 0, -.006))
    # breather mask hanging under the chin
    c = P.bn('spine01', (0, -.125, .575))[0]; ax = unit(V3(.05, -1, .35)); ball('mask', c, .044, '#4a4550', 'cloth', sc=(1.15, .8, .85)); lathe('valve', [(.024, .02), (.026, .034), (.024, .046), (.015, .048), (.014, .040)], c, ax, BRASS)
    for sd in (-1, 1): lathe(f'can{sd}', [(.017, -.006), (.019, 0), (.019, .030), (.016, .034), (.010, .034)], c + V3(sd * .036, -.010, -.010), V3(sd * .75, -.6, -.2), '#6a6470'); tube(f'hose{sd}', [c + V3(sd * .06, -.02, -.02), c + V3(sd * .10, -.015, -.065), c + V3(sd * .125, .0, -.14), c + V3(sd * .13, .02, -.24)], .0095, '#4a4550', n=8)
    cam = cam_(P, .56, az=18, el=-5, dz=-.060)
    def back(b):
        for i in range(4): w = 430 - i * 85; arch(b, 330, 1110, w, 560 - i * 60, ['#5a6f96', '#6d83a8', '#8398b5', '#9fb0c0'][i], ['#4f6389', '#61779d', '#788eae', '#f0b56a'][i], d=22)
        b.disc(330, 560, 70, '#f7dc9a', 1.8); b.fill([(120, 900), (250, 760), (330, 640), (410, 760), (560, 900)], '#2f4f8a', 2.4, close=True); b.hatch([(330, 640), (410, 760), (560, 900), (330, 900)], 9, 60)
    def st(C, fs, pr, k):
        beardlines(fs, '#5f5652'); fs([(-4.6, 79.6), (-3.9, 77.9), (-3.55, 76.6)], 4.2, col='#5c2f27'); fs([(-3.35, 75.0), (-3.2, 73.9), (-2.8, 72.9)], 4.2, col='#5c2f27'); fs([(-4.75, 78.6), (-3.8, 78.35)], 1.8, col='#5c2f27')
    return go(cam, P, ('#465a82', back), lips='#74443a', liptone=.5, brow=dict(col='#a79d94', w=13, inn=-.2), lash=.25, wr=.85, blush=.2, strokes=st, shadowtint=(.46, .42, .60), rimcol='#ffc98a')
# ------------------------------------------------------------------ Qasirin
@person
def idrass():
    P = Person(skin='#a86c44', sex=1., age=46, muscle=.6, weight=.38, race=(.6, .3, .1), ideal=.5, iris='#d6a23c', gaze=(-6, -1), face={'cheek/cheek-bones-incr': .7, 'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .3, 'chin/chin-jaw-drop-incr': .3, 'head/head-rectangular': .3}, expr={'eyebrows-down': .3, 'eye-opened-up': .2}, pose={'neck02': (0, 0, -8), 'head': (6, -3, -12), 'neck01': (6, 0, 0)})
    beard(P, '#2a2022', .012, chinL=.040, cheek=-.006, jag=.003)
    # the lying mask: lacquered insect shell over brow, nose and cheekbones, eyes cut out
    def mk(n):
        ax, z = np.abs(n[:, 0]), n[:, 2]; top = np.interp(ax, [0, .012, .03, .05, .07], [.830, .815, .800, .812, .83]); bot = np.interp(ax, [0, .010, .017, .03, .045, .06, .07], [.722, .724, .735, .738, .712, .700, .712]); eye = np.hypot((ax - .0325) / .0205, (z - .7555 - (ax - .032) * .22) / .0098) - 1; return AND(top - z, z - bot, eye * .012, -.02 - n[:, 1])
    def mp(r, N, p): ax, z = np.abs(r[:, 0]), r[:, 2]; q = np.zeros(len(r), int); q[ax < .0045] = 1; q[np.abs(z - .785 - ax * .45) < .0042] = 1; q[np.abs(z - .728 - (ax - .03) * -.5) < .0035] = 1; q[(ax > .049) & (z < .775)] = 2; return pal(RUST, '#e9c98a', '#7d3322')[q], q
    shell(P, 'mask', mk, lambda n: .007 + .006 * np.exp(-(n[:, 0] / .006) ** 2), RUST, 'metal', disp=lambda n: .003 * np.exp(-((n[:, 2] - .785 - np.abs(n[:, 0]) * .45) / .005) ** 2), paint=mp, solid=.0035, crease=.8)
    for sd in (-1, 1):  # mandible-like horns at the temples
        q = P.hn([(sd * .060, -.075, .792), (sd * .082, -.095, .815), (sd * .090, -.105, .852), (sd * .078, -.115, .888)]); tube(f'horn{sd}', q, .0085, '#e9c98a', 'metal', prof=(1, .9, .6, .08), n=8)
    hoodie(P, SAND, seed=3, rx=.106, rz=.130, yf=-.092, paint=lambda r, N, p: (np.where((r[:, 1] < .055)[:, None], hexc(TEAL), hexc(SAND)), (r[:, 1] < .055).astype(int)), fold=.007)
    torso(P, 'robe', .016, '#8d4a33', z=(.26, .60), seed=2, fold=.008); cape(P, SAND, seed=8, grow=.020, paint=lambda r, N, p: ((lambda q: (pal(SAND, RUST, '#7d3322')[q], q))(np.where(np.abs(r[:, 1] - .60) < .028, 1, np.where((np.abs(r[:, 1] - .50) < .045) & (np.sin(r[:, 0] * 6.2832 * 60) > 0), 2, np.where(np.abs(r[:, 1] - .40) < .028, 1, 0)))))); cowl(P, TEAL, seed=5, grow=.036)
    cam = cam_(P, .56, az=-16, el=-7, dz=-.055)
    def back(b):
        b.fill([(-10, 1110), (-10, 200), (90, 120), (250, 60), (460, 40), (690, 90), (820, 190), (910, 260), (910, 1110)], '#b56a48', 2.4); w = arch(b, 640, 700, 150, 330, '#a35b3d', '#f3d08a', d=30); b.disc(660, 330, 60, '#fbeec4', 1.6); b.fill([(490, 640), (560, 600), (640, 620), (720, 585), (790, 620), (790, 700), (490, 700)], '#dca064', 1.8, close=True)
        for i in range(7): y = 250 + i * 120; b.line([(-10, y + 60), (160, y + 20), (330, y + 50), (480, y + 20)], 1.8, .5)
        b.hatch([(-10, 1110), (-10, 200), (90, 120), (180, 90), (260, 500), (300, 1110)], 13, 78); 
        for x, y in ((110, 520), (190, 640), (90, 760)): arch(b, x, y, 26, 40, '#93492f', '#ffd98a', d=9)
    def st(C, fs, pr, k): beardlines(fs, '#6a5550', a=.8, L=1.7)
    return go(cam, P, ('#8f4b33', back), lips='#8a4a3a', brows=False, lash=.35, lid=.6, wr=.35, blush=.1, strokes=st)
# ------------------------------------------------------------------ Corvane
@person
def draegh():
    P = Person(skin='#e0b896', sex=1., age=38, muscle=.7, weight=.25, race=(.95, 0, .05), ideal=.7, iris='#c98a2e', gaze=(5, -4), face={'cheek/cheek-bones-incr': .9, 'cheek/cheek-volume-decr': .9, 'cheek/cheek-inner-decr': .6, 'head/head-scale-horiz-decr': .35, 'chin/chin-prominent-incr': .6, 'chin/chin-cleft-incr': .4, 'chin/chin-width-incr': .45, 'head/head-rectangular': .3, 'nose/nose-scale-vert-incr': .35, 'nose/nose-hump-incr': .3, 'eyes/eye-scale-incr': .3, 'eyes/eye-corner2-up': .5}, expr={'mouth-corner-puller': .30, 'mouth-compression': .35, 'eyebrows-left-extern-up': .3, 'eyebrows-down': .3, 'eye-slit': .15}, pose={'neck02': (0, 4, 8), 'head': (-5, 5, 14)})
    Hd = Head(P); hc, h2 = '#a5401f', '#c65a2a'; crop(P, Hd, '#7a3018', .004, extra=lambda n: scalp(n, up=-.004, temple=-.012) + .016 * np.exp(-(n[:, 0] / .012) ** 2) * (n[:, 1] < 0) - .010 * np.exp(-((np.abs(n[:, 0]) - .035) / .012) ** 2) * (n[:, 1] < -.05)); g = np.random.default_rng(2)
    for rw, lf in ((0, .010), (1, .020)):  # long, centre-parted, falling behind the shoulders
        for sd in (-1, 1):
            for a1 in np.arange(66, 180, 9): Hd.fall(sd * (4 + max(0, a1 - 70) * .8), 40 + rw * 10 + max(0, a1 - 70) * .25, sd * a1 + g.normal(0, 3), .17 + g.uniform(-.02, .03), (sd * g.uniform(0, .02) + .012, .012), lf, .0155, hc if g.random() < .6 else h2, e1=2, curl=g.uniform(-.012, .012))
    beard(P, '#8a3a1e', .004, chinL=.026, side=0, cheek=-.022, jag=.002, low=.640)
    torso(P, 'under', .006, '#3a3540', z=(.3, .63), arm=.2, fold=0)
    def cp(r, N, p): ax, z = np.abs(r[:, 0]), r[:, 2]; c = np.zeros(len(r), int); op = .012 + np.maximum(.60 - z, 0) * .55; c[(r[:, 1] < 0) & (ax < op + .012)] = 1; q = np.floor(((ax - op) * 100) / 2.6).astype(int); c2 = (ax - op) * 100 % 5.2 < .5; c[c2 & (ax > op + .02) & (r[:, 1] < 0) & (ax < .15)] = 2; return pal(ORANGE, MELT, '#a5431c')[c], c
    torso(P, 'coat', .020, ORANGE, field=lambda n: OR(np.abs(n[:, 0]) - .012 - np.maximum(.60 - n[:, 2], 0) * .55, n[:, 1]), z=(.26, .60), paint=cp, seed=4)
    top = lambda a: .55 + .45 * ss(30, 110, abs(a)) + .30 * (abs(((abs(a) + 12) % 24) - 12) < 7) * ss(60, 110, abs(a))
    collar(P, '#4a4652', z=.585, h=.17, r=.092, fl=.075, gap=42, top=lambda a: .50 + .5 * ss(35, 120, abs(a)), kind='metal', paint=lambda r, N, p: (np.where((r[:, 1] < .80)[:, None], np.where((np.abs(r[:, 0]) % 24 < 3)[:, None], hexc(ORANGE), hexc('#4a4652')), hexc(MELT)), (r[:, 1] > .80) + 2 * (np.abs(r[:, 0]) % 24 < 3)))
    for a in np.arange(72, 290, 24):  # crown of claws on the collar
        t = np.radians(a); hh = .17 * (.50 + .5 * ss(35, 120, min(a, 360 - a))); R_ = .092 + .075; o = V3(np.sin(t), -np.cos(t) * .95, 0); p0 = V3(0, .004, .585 + hh) + o * R_; tube(f'claw{a}', P.bn('spine01', [p0 - V3(0, 0, .03), p0 + o * .012 + V3(0, 0, .02), p0 + V3(0, 0, .062) - o * .004]), .011, '#6a6470', 'metal', prof=(1, .8, .05), n=6)
    for sd in (1, -1): dome(P, sd, '#4a4652', n=3, trim=ORANGE, off=(-.006, 0, -.002), r=(.09, .09, .07)); [tube(f'sp{sd}{i}', [J(P, ('l' if sd > 0 else 'r') + '-shoulder') + q for q in (V3(sd * (.01 + i * .035), -.02, .055 - i * .022), V3(sd * (.03 + i * .045), -.02, .095 - i * .02), V3(sd * (.022 + i * .05), -.03, .125 - i * .02))], .012, '#8a8494', 'metal', prof=(1, .7, .05), n=6) for i in range(2)]
    cam = cam_(P, .56, az=22, el=-6, dz=-.045)
    def back(b):
        stacks(b, (120, 300, 520, 730, 860), 1110, '#8f4a30', '#c9784a', (170, 430), 90); b.fill([(-10, 1110), (-10, 700), (150, 660), (310, 720), (480, 640), (700, 700), (910, 630), (910, 1110)], '#5f3330', 2.4)
        for x in range(30, 900, 95): b.fill([(x, 860), (x, 790), (x + 38, 790), (x + 38, 860)], MELT, 1.8, close=True)
    def st(C, fs, pr, k):
        for i in range(3): fs([(5.3 - i * .55, 74.6 - i * .75), (4.6 - i * .55, 74.1 - i * .75), (3.9 - i * .5, 73.95 - i * .75)], 3.6, col='#b0401c', a=.9, taper=(.1, .8))
        fs([(4.6, 73.0), (4.0, 71.8), (3.7, 70.2)], 3.0, both=True, col='#8a4a3a', taper=(.3, .8)); fs([(1.95, 71.4), (2.5, 70.6), (2.85, 69.7)], 2.4, both=True, col='#7a3f33')
        fs([(-2.6, 68.9), (-2.95, 69.25), (-3.1, 69.8)], 2.2, col='#7a3f33'); fs([(2.6, 68.95), (2.9, 69.3), (3.05, 69.9)], 2.2, col='#7a3f33')
    return go(cam, P, ('#e5995a', back), lips='#a8574a', liptone=.55, brow=dict(col='#5a2214', w=15, arch=-.15, inn=-.30), lash=.35, thr=.34, strokes=st, blush=.12, rimcol='#ffb060', rimk=.8, shadowtint=(.47, .38, .50))
# ------------------------------------------------------------------ Lattice
@person
def lattice():
    P = Person(skin='#e9e0c8', sex=.3, age=17, muscle=.35, weight=.30, race=(.4, .2, .4), ideal=1., iris='#7fe04a', gaze=(0, 0), face={'eyes/eye-scale-incr': 1.1, 'head/head-oval': .6, 'chin/chin-width-decr': .5, 'nose/nose-scale-horiz-decr': .5, 'neck/neck-scale-vert-incr': .9, 'neck/neck-scale-horiz-decr': .5, 'forehead/forehead-scale-vert-incr': .5, 'mouth/mouth-scale-horiz-decr': .3}, pose={'head': (3, 0, 0)}, shoulders=.9)
    g = np.random.default_rng(3); Hd = Head(P)
    for m in (0,):  # grown ribs: a root crown flowing back from the brow, thickest in the middle
        for i, a in enumerate(np.linspace(-150, 150, 25)):
            L = 1.25 - .35 * abs(a) / 150 + g.uniform(-.12, .12); up = max(0, np.cos(np.radians(a * .62))); d = V3(np.sin(np.radians(a * .74)), .0, np.cos(np.radians(a * .74))); s0 = Hd.at(a * .45, 48 - abs(a) * .28, -.004); r = .13 * L; w1 = g.uniform(-.02, .02); c = V3(0, .06, .80) + (Hd.c - HC); p1 = Hd.at(a * .52, 62 - abs(a) * .34, .022); p2 = c + d * .165 + V3(0, .02, 0); p3 = c + d * (.165 + r * .75) + V3(w1, .03, 0); p4 = c + d * (.165 + r * 1.5) + V3(-w1 * 2, .01, 0)
            tube(f'rib{i}', P.hp([s0, p1, p2, p3, p4]), .0125, [VERD, '#3f8f82', '#e8dcc0'][i % 3 if i % 3 < 2 else 1], 'cloth', prof=(.5, 1, 1.05, .8, .12), n=8, line=.9)
            if i % 2 == 0: ball(f'bud{i}', P.hp(p3 + V3(0, -.012, 0)), .012, GLOW, 'glow', n=12); lathe(f'cup{i}', [(.0165, -.006), (.0175, 0), (.0165, .004), (.013, .004)], P.hp(p3 + V3(0, -.010, 0))[0], P.face_rot @ V3(0, -1, 0), DEEP, 'cloth')
    # face plates split along seams, dark grown tissue between them
    shell(P, 'crown', lambda n: AND(scalp(n, up=-.012, temple=-.010)), .005, DEEP, 'cloth', solid=0)
    torso(P, 'neck', .004, DEEP, z=(.3, .655), arm=.17, fold=0, solid=0, paint=lambda r, N, p: ((lambda q: (np.where((q == 0)[:, None], hexc(VERD), hexc(DEEP)), q))((np.floor(np.arctan2(r[:, 0], -r[:, 1]) * 5.5).astype(int) % 2))))
    torso(P, 'body', .012, BONE, z=(.26, .575), fold=.004, field=lambda n: np.abs(n[:, 0]) - .012 - .02 * np.sin(n[:, 2] * 60) ** 2, paint=lambda r, N, p: ((lambda q: (np.where((q < 1)[:, None], hexc(VERD), hexc(BONE)), q))((((np.hypot(r[:, 0], (r[:, 2] - .60)) * 100) % 4.4) > 1.2).astype(int))))
    for sd in (-1, 1):
        for i in range(5): z = .585 - i * .012; tube(f'gorget{sd}{i}', P.bn('spine01', [(sd * .02, -.085 + i * -.006, .56 - i * .018), (sd * .07, -.07, .585 - i * .012), (sd * (.12 + i * .012), -.01, .60 - i * .004), (sd * (.16 + i * .03), .05, .67 + i * .012 - .01 * i * i)]), .011, [VERD, BONE][i % 2], prof=(.4, 1, 1, .1), n=8)
    lathe('core', [(.020, -.004), (.022, .004), (.016, .008)], P.bn('spine01', (0, -.112, .525))[0], V3(0, -1, .2), DEEP, 'cloth'); ball('corel', P.bn('spine01', (0, -.116, .525))[0], .014, GLOW, 'glow')
    cam = cam_(P, .62, az=0, el=1, dz=-.012)
    def back(b):
        for i in range(6): r = 560 - i * 78; b.disc(450, 400, r, ['#1f5a55', '#2a6c65', '#377f76', '#489388', '#62a898', '#8cc4ae'][i], 2)
        for i in range(26): a = i / 26 * 6.283 + .1; w = b.r.normal(0, 40); b.C.stroke([(450 + 700 * np.cos(a), 400 + 700 * np.sin(a)), (450 + 420 * np.cos(a + .08) + w, 400 + 420 * np.sin(a + .08)), (450 + 240 * np.cos(a), 400 + 240 * np.sin(a))], 34, '#1a4743', 1, taper=(0, .8)); 
    def eye(e, a, c, n): c = c.copy(); c[:] = hexc('#173f3a'); c[a < .74] = hexc('#8be85a'); c[a < .56] = hexc('#cfff9a'); c[a < .20] = hexc('#173f3a'); c[(a > .36) & (a < .41)] = hexc('#5cb83e'); return c
    def st(C, fs, pr, k):
        ln = '#2c6a5f'; fs([(0, 82.5), (0, 79.5), (.0, 77.6), (0, 76.2)], 3.4, col=ln, taper=(0, .5)); fs([(4.9, 75.9), (5.6, 77.2), (5.7, 79.4), (5.0, 81.5)], 3, both=True, col=ln); fs([(3.1, 74.7), (3.5, 73.2), (3.3, 71.0), (3.6, 69.0), (3.1, 67.2), (2.0, 65.6)], 3.2, both=True, col=ln); fs([(0, 67.3), (0, 66.2), (0, 65.0)], 3.2, col=ln, taper=(.4, 0)); fs([(3.45, 72.0), (4.6, 72.4), (5.9, 73.8)], 2.6, both=True, col=ln)
        for x, z, r in ((0, 79.0, .62), (1.55, 80.2, .40), (-1.55, 80.2, .40), (2.9, 80.7, .28), (-2.9, 80.7, .28)):
            q, _ = pr(P.at(x / 100, z / 100)[None]); q = q[0]; R_ = r * k * 19; C.dot(q[0], q[1], R_ * 1.35, INK, ry=R_ * 1.7); C.dot(q[0], q[1], R_ * 1.05, '#8be85a', ry=R_ * 1.4); C.dot(q[0], q[1], R_ * .6, '#e4ffc0', ry=R_ * .9); C.dot(q[0], q[1], R_ * .22, '#173f3a', ry=R_ * .6)
    return go(cam, P, ('#1f5a55', back), lips='#7fb09c', liptone=.8, brows=False, lash=.3, lid=.8, blush=0, strokes=st, eyefx=eye, skinshadow=(.56, .68, .64), shadowtint=(.42, .46, .52), rimcol='#d6ffb0', rimk=.8, key=(-.35, .75, .7))
# ------------------------------------------------------------------ more parts
def strap(P, Hd, el, lift, w, col, kind='cloth', tilt=0., a0=-180, a1=180, th=.004, **k):
    """band round the head at elevation el (tilt lowers the back)"""
    v, n = [], 60
    for a in np.linspace(a0, a1, n): e = el - tilt * (1 - np.cos(np.radians(a))) * .5; p = Hd.at(a, e, lift); v += [p + V3(0, 0, -w / 2), p + V3(0, 0, w / 2)]
    return mesh(k.pop('name', 'strap'), P.hp(np.array(v)), grid_faces(n, 2), col, kind, solid=th, **k)
def eyecup(P, sd, col, lens, z=.7555, x=.0325, r=.021, L=.016, lift=.004, kind='metal', lk='glass', name='cup', up=0.):
    c = P.at(x * sd, z + up, lift); ax = P.face_rot @ V3(sd * .18, -1, .02 + up * 6); lathe(name + 'a', [(r * 1.12, -.010), (r * 1.15, L * .5), (r, L), (r * .82, L), (r * .80, L * .7)], c, ax, col, kind); lathe(name + 'b', [(r * .84, L * .3), (r * .84, L * .72), (r * .5, L * .86), (.0005, L * .92)], c, ax, lens, lk)
def necklace(P, z, rx, ry, col, n=26, r=.0065, drop=.05, a0=-120, a1=120, kind='metal', off=.024, sc=(1, 1, 1), **_):
    u, F = sub(P.v, 'body'); bv = BVHTree.FromPolygons(P.v[u].tolist(), F)
    for i, a in enumerate(np.radians(np.linspace(a0, a1, n))):
        q = P.bn('spine01', (rx * np.sin(a), -ry * np.cos(a), z - drop * max(0, np.cos(a)) ** 2))[0]; h = bv.ray_cast(Vector(q + V3(0, -.4, 0)), Vector((0, 1, 0))); q = np.array(h[0]) + np.array(h[1]) * off if h[0] is not None else q
        ball(f'bead{i}_{z}', q, r, col[i % len(col)] if isinstance(col, (list, tuple)) else col, kind, sc=sc, n=10, line=.8)
def lit_eye(P, col, core='#ffffff', which='lr', dark='#241a22'):
    def f(e, a, c, n):
        if e in which: c = c.copy(); c[:] = hexc(dark); c[a < .66] = hexc(col); c[a < .34] = hexc(core)
        return c
    return f
HAIRLINE = lambda n, k=0.: scalp(n, up=k, temple=k)
def flow(Hd, cols, g, L=.15, part=0, wind=(0, .01), rows=((0, .010), (1, .020)), a_from=62, step=9, w=.0155, e0=44, curl=.010, sides=(-1, 1), jit=.02, front=.8, e1=2, **k):
    """long hair from a parting, falling past the ears"""
    for rw, lf in rows:
        for sd in sides:
            for a1 in np.arange(a_from, 184, step): Hd.fall(part + sd * (4 + max(0, a1 - 70) * front), e0 + rw * 10 + max(0, a1 - 70) * .25, sd * a1 + g.normal(0, 3), L * g.uniform(.88, 1.12), (sd * g.uniform(0, jit) + wind[0], wind[1]), lf, w * g.uniform(.9, 1.1), cols[g.integers(len(cols))], e1=e1, curl=g.uniform(-curl, curl), **k)
def curls(Hd, cols, g, n=120, r=(.012, .022), lift=.02, emin=lambda a: 8, L=1., **k):
    """cloud of round curls over the hair region"""
    for i in range(n):
        a = g.uniform(-180, 180); lo = 34 if abs(a) < 62 else 12 if abs(a) < 95 else -18; e = np.degrees(np.arcsin(g.uniform(np.sin(np.radians(lo)), 1))); q = g.uniform(*r); ball(f'curl{i}', Hd.P.hp(Hd.at(a, e, lift * g.uniform(.5, 1.2) * L)), q, cols[g.integers(len(cols))], 'hair', sc=(1, 1, .9), n=12, line=.8, **k)
# ------------------------------------------------------------------ bounty reaver
@person
def hunter():
    P = Person(skin='#c58a68', sex=0., age=36, muscle=.85, weight=.35, race=(.4, .1, .5), ideal=.7, shoulders=.98, iris='#6b4a32', gaze=(6, -1), face={'cheek/cheek-bones-incr': .9, 'chin/chin-width-incr': .2, 'eyes/eye-scale-incr': .4, 'eyes/eye-corner2-up': .5, 'cheek/cheek-volume-decr': .5}, expr={'eyebrows-down': .3, 'eye-slit': .22, 'mouth-corner-puller': .15}, pose={'neck02': (0, 0, 14), 'head': (4, 4, 20)})
    Hd = Head(P); g = np.random.default_rng(6); wc = ['#efe6d8', '#d5c9ba']; crop(P, Hd, '#6b5a55', .0022, up=.002)
    flow(Hd, wc, g, L=.075, part=16, wind=(-.02, -.006), rows=((0, .014), (1, .026), (2, .036)), a_from=40, step=10, w=.014, e0=38, sides=(-1,), front=.5, e1=6, curl=.014)
    # steel half of the face with the glowing eye
    f = lambda n: AND(n[:, 0] - .011 - .010 * np.sin(np.clip((n[:, 2] - .70) * 40, -1.5, 1.5)), .012 * (np.hypot((n[:, 0] - .0325) / .0200, (n[:, 2] - .7555) / .0095) - 1), n[:, 2] - .705 - .35 * np.maximum(n[:, 0] - .03, 0) * -1, .815 - n[:, 2], .03 - n[:, 1])
    def mp(r, N, p): x, z = r[:, 0], r[:, 2]; q = np.zeros(len(r), int); q[np.abs(z - .737 - (x - .03) * .3) < .0018] = 1; q[(np.hypot(x - .0325, (z - .7555) * 1.7) < .0245)] = 2; q[(z > .79) & (np.abs(x - .04) < .0016)] = 1; return pal('#8d8892', '#3b343c', '#7c2230')[q], q
    shell(P, 'steel', f, .004, '#8d8892', 'metal', paint=mp, solid=.003)
    for i in range(3): tube(f'cable{i}', P.hn([(.066, -.035, .775 - i * .022), (.085, -.02, .755 - i * .02), (.082, .01, .71 - i * .015), (.07, .02, .64)]), .0055, ['#7c2230', '#4a4550', '#7c2230'][i], n=8)
    torso(P, 'under', .006, '#3b343c', z=(.3, .650), arm=.22, fold=0, paint=lambda r, N, p: ((lambda q: (np.where((q == 0)[:, None], hexc('#4a424b'), hexc('#3b343c')), q))((r[:, 2] * 100 / 1.4).astype(int) % 2)))
    torso(P, 'coat', .020, '#7c2230', z=(.26, .600), field=lambda n: OR(np.abs(n[:, 0]) - .03 - np.maximum(.60 - n[:, 2], 0) * .35, n[:, 1]), seed=7, paint=lambda r, N, p: ((lambda q: (pal('#7c2230', '#2f2a31')[q], q))((((np.abs(r[:, 0]) - .03 - np.maximum(.60 - r[:, 2], 0) * .35) < .034) & (r[:, 1] < 0)).astype(int))))
    dome(P, 1, '#8d8892', n=3, trim='#3b343c'); collar(P, '#7c2230', z=.585, h=.10, r=.098, fl=.035, gap=50, top=lambda a: .6 + .4 * ss(50, 120, abs(a)))
    for i, (x, c) in enumerate(((-.13, '#f1e4c6'), (-.10, '#2f62b5'), (-.07, '#d9622b'), (-.045, '#e3ae3f'))): p0 = P.bn('spine01', (x, -.118 + abs(x) * .15, .515 + i * .006))[0]; tube(f'troph{i}', [p0 + V3(0, 0, .012), p0 + V3(.002, -.008, -.02), p0 + V3(-.004, -.006, -.06)], .009, c, 'metal', prof=(.8, 1, .1), n=6)
    cam = cam_(P, .56, az=30, el=-4, dz=-.05)
    def back(b):
        b.disc(220, 330, 190, '#e8a878', 2); b.fill([(-10, 1110), (-10, 640), (140, 560), (300, 610), (470, 520), (640, 590), (910, 500), (910, 1110)], '#8c3f3c', 2.4)
        b.fill([(520, 90), (700, 200), (905, 150), (905, 215), (760, 262), (905, 330), (905, 372), (690, 300), (610, 420), (600, 290), (470, 260), (590, 225)], '#4a2a34', 2.6, close=True); b.hatch([(700, 200), (905, 150), (905, 215), (760, 262)], 9, 20)
    def st(C, fs, pr, k): fs([(-3.6, 72.6), (-3.1, 71.2), (-3.0, 69.8)], 3.4, col='#7c3a34'); fs([(-1.0, 70.7), (-1.25, 69.6), (-1.15, 68.2)], 3.0, col='#7c3a34')
    ey = lit_eye(P, '#ff5a3c', '#ffe3b0', 'l'); ey.hl = False
    return go(cam, P, ('#c9705a', back), lips='#8f3d3f', liptone=.7, brow=dict(col='#5a4640', w=9, inn=-.2), lash=.7, thr=.28, strokes=st, eyefx=ey, rimcol='#ffc090', shadowtint=(.46, .38, .50))
# ------------------------------------------------------------------ the frequent speakers
@person
def nahl():
    P = Person(skin='#6f4430', sex=0., age=22, muscle=.55, weight=.34, race=(.1, .9, 0), ideal=.8, shoulders=.92, iris='#8a5a2a', gaze=(8, 2), face={'eyes/eye-scale-incr': .7, 'cheek/cheek-bones-incr': .8, 'nose/nose-scale-horiz-decr': .2, 'head/head-oval': .4, 'mouth/mouth-upperlip-volume-decr': .2}, expr={'mouth-corner-puller': .45, 'mouth-compression': .2, 'eyebrows-left-extern-up': .6, 'eyebrows-right-up': .2, 'eye-slit': .06}, pose={'neck02': (0, 6, 8), 'head': (1, 8, 14)})
    Hd = Head(P); g = np.random.default_rng(8); hc = ['#2c2024', '#3b2a2c']; crop(P, Hd, '#2c2024', .006, up=.004, temple=-.004)
    for sd in (-1, 1):  # long twists tied high, spilling out over the wrap
        for a1 in np.arange(80, 180, 11): Hd.fall(sd * 14, 60, sd * a1, .16 * g.uniform(.8, 1.15), (sd * .02 + g.uniform(-.01, .03), -.01), .024, .0095, hc[g.integers(2)], e1=0, curl=g.uniform(-.01, .02), prof=(.8, 1, 1, 1, .8))
    for i in range(16): a = g.uniform(-50, 50); Hd.lock([(a, 62, .02), (a * 1.2 + g.uniform(-14, 14), 74, .055), (a * 1.6 + g.uniform(-30, 30), 62, .085 + g.uniform(0, .02)), (a * 2 + g.uniform(-40, 40), 44, .080)], .0095, hc[g.integers(2)], prof=(.8, 1, 1, 1, .8))
    for i, (e, l, c) in enumerate(((41, .016, TEAL), (48, .021, '#3aa39c'), (55, .025, TEAL))): strap(P, Hd, e, l, .026, c, tilt=38, name=f'wrap{i}', th=.006)
    for sd in (-1, 1): eyecup(P, sd, BRASS, '#e08a3c', z=.822, x=.030, r=.0215, lift=.022, L=.016, up=0)
    tube('bridge', P.hn([(-.012, -.152, .824), (0, -.156, .826), (.012, -.152, .824)]), .004, BRASS, 'metal'); 
    for sd in (-1, 1): lathe(f'hoop{sd}', [(.013, -.0015), (.015, 0), (.013, .0015), (.011, 0), (.013, -.0015)], P.hp(Hd.at(sd * 92, -22, .012) + V3(0, 0, -.012)), P.face_rot @ V3(1, .2, 0), GOLD)
    torso(P, 'robe', .012, '#b5502c', z=(.26, .60), seed=2, fold=.008, paint=lambda r, N, p: ((lambda q: (pal('#b5502c', '#dfbd84', TEAL)[q], q))(np.where(np.abs((r[:, 0] * .8 + r[:, 2] - .47)) < .018, 1, np.where(np.abs((r[:, 0] * .8 + r[:, 2] - .435)) < .008, 2, 0))))); cowl(P, SAND, seed=12, grow=.032, paint=lambda r, N, p: (np.where((np.abs(r[:, 1] - .82) < .06)[:, None], hexc(RUST), hexc(SAND)), (np.abs(r[:, 1] - .82) < .06).astype(int)))
    cam = cam_(P, .58, az=24, el=-3, roll=3, dz=-.035)
    def back(b):
        b.disc(170, 240, 90, '#fbeec4', 2); b.dunes(430, 700, ['#ecc78e', '#e3b578', '#d9a365'], 3, 50); b.fill([(560, 1110), (600, 700), (690, 420), (740, 380), (800, 470), (830, 660), (910, 720), (910, 1110)], '#4a3438', 2.6); b.hatch([(740, 380), (800, 470), (830, 660), (910, 720), (910, 1110), (760, 1110)], 11, 80); b.fill([(-10, 1110), (-10, 800), (120, 760), (300, 830), (420, 1110)], '#5a3f40', 2.4)
    def st(C, fs, pr, k):
        for x in (-1, 0, 1): fs([(x * .55, 67.0 - abs(x) * .1), (x * .55, 65.6)], 4, col='#e9c98a', taper=(.2, .4))
        for x in np.linspace(-2.2, 2.2, 5): fs([(x * .9, 79.0 - abs(x) * .2), (x * .9, 78.7 - abs(x) * .2)], 5, col='#e9c98a', taper=(0, 0))
    return go(cam, P, ('#f0c78c', back), lips='#8c463e', liptone=.6, brow=dict(col='#1a1012', w=10), lash=1.1, blush=.3, strokes=st, rimcol='#ffd9a0', rimk=.7)
@person
def ysolde():
    P = Person(skin='#e6cdbd', sex=0., age=61, muscle=.45, weight=.35, race=(.9, 0, .1), ideal=.8, shoulders=.9, iris='#8a63b8', gaze=(-5, 1), face={'cheek/cheek-bones-incr': .9, 'head/head-oval': .5, 'nose/nose-scale-vert-incr': .25, 'neck/neck-scale-vert-incr': .5, 'eyes/eye-scale-incr': .35}, expr={'eye-slit': .10, 'mouth-compression': .2}, pose={'neck02': (0, 0, -10), 'head': (5, 0, -16)})
    crop(P, Head(P), '#efe4d0', .008, up=-.022, temple=-.022); hoodie(P, VIO, rx=.084, rz=.104, yf=-.116, low=158, fold=.004, seed=2, paint=lambda r, N, p: (np.where((r[:, 1] < .075)[:, None], hexc('#e9dcc4'), hexc('#6d43a6')), (r[:, 1] < .075).astype(int)))
    v, uv = [], []  # tall pleated fan rising behind the veil
    for i, a in enumerate(np.linspace(-112, 112, 57)):
        for t in np.linspace(0, 1, 7): R_ = .085 + .135 * t * (1 - .16 * (abs(a) / 112) ** 3); z = .795 + R_ * np.cos(np.radians(a)); v.append((R_ * np.sin(np.radians(a)), .035 + .03 * t + (.006 if i % 2 else -.006), z)); uv.append((a, t, 0))
    mesh('fan', P.hn(np.array(v)), grid_faces(57, 7), PLUM, 'cloth', ref=uv, solid=.004, smooth=False, crease=.35, paint=lambda r, N, p: (np.where((r[:, 1] > .84)[:, None], hexc(GOLD), np.where((r[:, 1] > .70)[:, None], hexc('#a578d6'), hexc(PLUM))), np.where(r[:, 1] > .84, 2, r[:, 1] > .70)))
    torso(P, 'robe', .014, PLUM, z=(.26, .61), seed=2); cape(P, '#5a3390', seed=4, r=.118, grow=.020)
    necklace(P, .585, .085, .125, [GOLD, '#e9dcc4', GOLD], n=17, r=.0075, drop=.045)
    cam = cam_(P, .60, az=-26, el=0, dz=-.025)
    def back(b):
        for r_, c in ((620, '#a98fc4'), (500, '#b8a0cf'), (380, '#c8b3da'), (260, '#dac9e4')): b.disc(300, 330, r_, c, 1.8)
        for i in range(9): x = -40 + i * 118; b.fill([(x, 1110), (x + 8, 760), (x + 30, 700), (x + 52, 760), (x + 60, 1110)], '#8a6cab', 2, close=True); b.hatch([(x + 32, 1110), (x + 30, 700), (x + 52, 760), (x + 60, 1110)], 9, 90)
    def st(C, fs, pr, k):
        for z, w in ((78.6, 9), (79.6, 7), (80.45, 5)): fs([(0, z + .22), (0, z - .22)], w, col='#5b2f91', taper=(.3, .3))
        fs([(0, 68.0), (0, 66.8), (0, 65.2)], 4, col='#5b2f91', taper=(.1, .5))
    return go(cam, P, ('#9c82ba', back), lips='#6f3a5e', liptone=.9, brow=dict(col='#8d8088', w=7), lash=.9, wr=.5, blush=.15, strokes=st, rimcol='#e3c8ff')
@person
def oss():
    ex = lambda n: np.stack([n[:, 0] * -.10 * ss(.74, .80, n[:, 2]), .045 * ss(.77, .90, n[:, 2]), .060 * ss(.775, .89, n[:, 2]) ** 1.1], 1)
    P = Person(skin='#6fa9bd', sex=.6, age=58, muscle=.3, weight=.20, race=(.2, .3, .5), ideal=.6, shoulders=.85, extra=ex, iris='#d8f7ff', gaze=(0, -14), face={'eyes/eye-scale-incr': 1.2, 'neck/neck-scale-vert-incr': .9, 'nose/nose-scale-depth-decr': .6, 'nose/nose-scale-horiz-decr': .5, 'mouth/mouth-scale-horiz-decr': .4, 'cheek/cheek-volume-decr': .6, 'ears/ear-scale-decr': .8, 'chin/chin-triangle': .5}, expr={'eyebrows-left-inner-up': .7, 'eyebrows-right-inner-up': .7}, pose={'neck02': (6, 0, 5), 'head': (10, 5, 10)})
    torso(P, 'suit', .008, '#2f6f86', z=(.3, .632), fold=.002, paint=lambda r, N, p: ((lambda q: (np.where((q == 0)[:, None], hexc('#2f6f86'), hexc('#24566b')), q))((np.floor(np.hypot(r[:, 0], r[:, 2] - .64) * 100 / 1.7)).astype(int) % 2)))
    for i, (z, R_, c) in enumerate(((.585, .135, '#c98a4a'), (.612, .112, '#7a5a48'), (.636, .094, '#c98a4a'))): lathe(f'neckring{i}', [(R_ - .012, -.010), (R_, -.010), (R_ + .006, 0), (R_, .010), (R_ - .012, .010)], P.bn('neck01', (0, .0, z))[0], P.M['neck01'][:3, :3] @ V3(0, -.12, 1), c, n=40)
    # folding compass: three nested brass rings standing round the head
    for i, (R_, tx, ty) in enumerate(((.190, .35, .12), (.225, -.25, -.30), (.262, .1, .42))): c = P.hn((0, .03, .775))[0]; M = frame(unit(V3(tx, -1, ty))); a = np.linspace(0, 2 * np.pi, 73); q = np.stack([R_ * np.cos(a), R_ * np.sin(a), 0 * a], 1) @ M.T + c; tube(f'orb{i}', q, .0055, ['#d8a94c', '#b9773a', '#e9c98a'][i], 'metal', n=8, smooth=0); [ball(f'orbb{i}{j}', q[int(j)], .014 - i * .002, ['#d8a94c', '#6ff0ff'][(i + k_) % 2], ['metal', 'glow'][(i + k_) % 2], n=14) for k_, j in enumerate((8 + i * 5, 33 + i * 9))]
    for sd in (-1, 1):
        for i in range(3): tube(f'gill{sd}{i}', P.hn([(sd * .058, -.055 + i * .02, .715 - i * .004), (sd * (.075 + i * .004), -.07 + i * .02, .685), (sd * (.095 + i * .01), -.05 + i * .025, .640), (sd * .11, -.02 + i * .02, .60)]), .0065, ['#c98a4a', '#24566b', '#c98a4a'][i], n=8)
    cam = cam_(P, .62, az=8, el=2, dz=-.005)
    def back(b):
        c = ['#a9d3d8', '#8fc4cf']; t = np.linspace(0, 1, 40)
        for j in range(18): a0 = j / 18 * 6.283; f = lambda s_: [(470 + (30 + 900 * u) * np.cos(a0 + s_ + u * 1.9), 380 + (30 + 900 * u) * np.sin(a0 + s_ + u * 1.9)) for u in t]; b.fill(np.r_[f(0), f(.1745 * 1)[::-1]], c[j % 2] if j % 2 else '#cfe6df', 1.8, close=True)
        b.disc(470, 380, 60, '#f3fbf0', 2)
    ey = lambda e, a, c, n: np.where((a < .10)[:, None], hexc('#0f3a4c'), np.where((a < .62)[:, None], hexc('#e8fdff'), hexc('#58c6e6'))); 
    def st(C, fs, pr, k):
        for i in range(4): fs([(0 - .2 * i, 80.6 + i * 1.3), (1.6 + .35 * i, 81.3 + i * 1.3), (3.0 + .3 * i, 80.4 + i * 1.2)], 2.2, both=True, col='#2f6f86', a=.8)
        fs([(0, 86), (0, 82), (0, 79)], 2.4, col='#2f6f86')
    return go(cam, P, ('#8fc4cf', back), lips='#4b7f96', liptone=.8, brows=False, lash=.2, wr=.45, blush=0, strokes=st, eyefx=ey, skinshadow=(.52, .52, .72), rimcol='#e8ffff', rimk=.6)
@person
def morvaine():
    P = Person(skin='#5f3a2c', sex=1., age=48, muscle=.85, weight=.45, race=(.15, .85, 0), ideal=.7, iris='#8a5a30', gaze=(0, 0), face={'head/head-rectangular': .6, 'chin/chin-width-incr': .4, 'chin/chin-prominent-incr': .3, 'cheek/cheek-bones-incr': .7, 'cheek/cheek-volume-decr': .5, 'nose/nose-scale-horiz-decr': .2}, expr={'eyebrows-down': .35, 'eye-slit': .15, 'mouth-compression': .3}, pose={'head': (4, 0, 0)})
    torso(P, 'arm', .022, LACQ, z=(.26, .615), fold=0, crease=.8, paint=lambda r, N, p: ((lambda q: (pal(LACQ, CRIM, GOLD)[q], q + 3 * (np.floor((r[:, 2] + np.abs(r[:, 0]) * .35) * 100 / 4.2)).astype(int)))(np.where(np.abs(r[:, 0]) < .042 + np.maximum(r[:, 2] - .50, 0) * .5, 1, np.where(np.abs(r[:, 0]) < .050 + np.maximum(r[:, 2] - .50, 0) * .5, 2, 0)))))
    collar(P, CRIM, z=.588, h=.075, r=.090, fl=.020, gap=16, kind='metal', paint=lambda r, N, p: (np.where((r[:, 1] > .80)[:, None], hexc(GOLD), hexc(CRIM)), (r[:, 1] > .80).astype(int)))
    for sd in (-1, 1):
        dome(P, sd, CRIM, n=4, trim=LACQ, r=(.100, .098, .070), off=(-.008, 0, .004), drop=.03)
    c = P.hn((0, .075, .780))[0]  # sunburst standard worn behind the head
    [tube(f'halo{R_}', [c + V3(R_ * np.cos(t), .01 if R_ > .1 else 0, R_ * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 65)], w, cc, 'metal', smooth=0) for R_, w, cc in ((.143, .009, GOLD), (.120, .005, CRIM))]
    for i in range(24):
        a = 2 * np.pi * i / 24; L = .085 if i % 2 == 0 else .050
        if abs(((np.degrees(a) + 90 + 180) % 360) - 180) < 38: continue
        M = np.stack([V3(np.cos(a), 0, np.sin(a)), V3(-np.sin(a), 0, np.cos(a)), V3(0, -1, 0)], 1); plate(f'ray{i}', [(.150, -.013), (.150 + L, 0), (.150, .013)], .006, c, M, GOLD if i % 2 == 0 else CRIM, 'metal')
    for sd in (-1, 1): tube(f'post{sd}', [c + V3(sd * .10, 0, -.09), c + V3(sd * .085, .0, -.22)], .008, LACQ, 'metal')
    cam = cam_(P, .60, az=0, el=-7, dz=-.030)
    def back(b): rays(b, 450, 400, 330, 1000, 26, '#d98a4e', 2, .62); b.disc(450, 400, 340, '#eebc6c', 2.4); b.disc(450, 400, 300, '#f4cf86', 1.8); b.fill([(-10, 1110), (-10, 850), (200, 790), (450, 830), (700, 780), (910, 850), (910, 1110)], '#9a3a34', 2.4)
    def st(C, fs, pr, k): fs([(1.7, 81.5), (1.75, 79.4), (1.6, 77.9)], 5, col=GOLD, taper=(.1, .4)); fs([(-1.7, 81.5), (-1.75, 79.4), (-1.6, 77.9)], 5, col=GOLD, taper=(.1, .4)); fs([(3.3, 74.6), (3.35, 72.6), (3.0, 70.4)], 2.4, both=True, col='#371f1a', a=.8)
    return go(cam, P, ('#e8a35a', back), lips='#5f342c', liptone=.5, brow=dict(col='#1c1112', w=14, inn=-.25, arch=-.1), lash=.3, wr=.45, blush=.05, thr=.28, strokes=st, rimcol='#ffd27a', rimk=.85, key=(-.55, .65, .6), shadowtint=(.44, .36, .50))
@person
def castiel():
    P = Person(skin='#d9b08c', sex=.85, age=36, muscle=.4, weight=.36, race=(.6, .05, .35), ideal=.9, shoulders=.92, iris='#4a6a9a', gaze=(-6, 2), face={'head/head-oval': .5, 'cheek/cheek-bones-incr': .6, 'chin/chin-width-decr': .2, 'nose/nose-scale-vert-incr': .2, 'nose/nose-scale-horiz-decr': .3, 'eyes/eye-corner2-up': .4, 'eyes/eye-scale-incr': .3}, expr={'mouth-corner-puller': .5, 'mouth-compression': .3, 'eye-slit': .18, 'eyebrows-up': .25}, pose={'neck02': (0, -6, -10), 'head': (5, -6, -16)})
    Hd = Head(P); crop(P, Hd, '#2b2a3a', .003); ax = P.face_rot @ unit(V3(0, .30, 1)); up = P.face_rot @ V3(1, 0, 0)
    ax = P.face_rot @ unit(V3(0, .16, 1)); h0 = P.hn((0, -.020, .806))[0]
    lathe('hat', [(.092, .0), (.097, .002), (.097, .024), (.092, .028), (.090, .070), (.099, .118), (.099, .128), (.086, .130), (.02, .128)], h0, ax, IVORY, 'cloth', up=P.face_rot @ V3(0, 1, 0), n=48, sy=1.18, crease=.5); lathe('hatband', [(.0985, .003), (.1005, .005), (.1005, .020), (.0985, .022)], h0, ax, GOLD, up=P.face_rot @ V3(0, 1, 0), n=48, sy=1.18); lathe('hatring', [(.1005, .117), (.1025, .119), (.1025, .127), (.1005, .129)], h0, ax, NAVY, up=P.face_rot @ V3(0, 1, 0), n=48, sy=1.18)
    for i, x in enumerate((-.5, 0, .5)): ball(f'gem{i}', h0 + ax * .013 + P.face_rot @ V3(.103 * np.sin(x), -.122 * np.cos(x), 0), .012 if x == 0 else .008, NAVY if x == 0 else CRIM, 'glass', n=14)
    torso(P, 'robe', .016, IVORY, z=(.26, .615), seed=5, fold=.007, paint=lambda r, N, p: ((lambda q: (pal(IVORY, NAVY, GOLD)[q], q))(np.where(np.abs(r[:, 0]) < .030, 1, np.where(np.abs(r[:, 0]) < .037, 2, 0)))))
    collar(P, NAVY, z=.585, h=.110, r=.085, fl=.018, gap=9, top=lambda a: .72 + .28 * ss(20, 90, abs(a)), paint=lambda r, N, p: (np.where((r[:, 1] > .88)[:, None], hexc(GOLD), hexc(NAVY)), (r[:, 1] > .88).astype(int)))
    necklace(P, .575, .13, .12, [GOLD, NAVY], n=21, r=.0085, drop=.06, a0=-100, a1=100)
    cam = cam_(P, .60, az=-24, el=-3, dz=-.010)
    def back(b):
        for i in range(5): y = 1000 - i * 125; w = 560 - i * 95; b.fill([(560 - w, 1110), (560 - w, y), (560 + w, y), (560 + w, 1110)], ['#c9cfd6', '#d5d8d8', '#dedfd8', '#e6e4d8', '#eee9da'][i], 2.2, close=True); b.hatch([(560 + w * .35, 1110), (560 + w * .35, y), (560 + w, y), (560 + w, 1110)], 13, 90, 1, .4)
        b.fill([(505, 505), (505, 120), (560, 70), (615, 120), (615, 505)], '#f3ecda', 2.2, close=True); b.disc(560, 170, 32, GOLD, 2); b.disc(130, 180, 62, '#f6e2ab', 1.8); b.disc(215, 105, 24, '#f6e2ab', 1.6)
    def st(C, fs, pr, k): fs([(4.8, 75.35), (5.4, 75.7), (6.0, 76.5)], 4, both=True, col=GOLD, taper=(.2, .8)); fs([(0, 68.05), (0, 66.7), (0, 65.2)], 4, col=GOLD, taper=(.1, .5))
    return go(cam, P, ('#9fb4cb', back), lips='#a45a50', liptone=.6, brow=dict(col='#26202a', w=8.5, arch=.1), lash=.9, blush=.3, strokes=st)
@person
def rook():
    P = Person(skin='#b57f58', sex=1., age=43, muscle=.55, weight=.45, race=(.5, .15, .35), ideal=.6, iris='#6a7a3a', gaze=(-9, 1), face={'chin/chin-cleft-incr': .5, 'nose/nose-hump-incr': .3, 'nose/nose-scale-horiz-incr': .2, 'cheek/cheek-bones-incr': .5, 'eyes/eye-scale-incr': .2}, expr={'mouth-corner-puller': .7, 'mouth-compression': .1, 'eyebrows-right-extern-up': .8, 'eyebrows-left-down': .2, 'eye-slit': .2}, pose={'neck02': (0, -8, -8), 'head': (2, -8, -14)})
    Hd = Head(P); g = np.random.default_rng(4); hc = ['#4a3028', '#5f3f30']; crop(P, Hd, hc[0], .006); flow(Hd, hc, g, L=.10, wind=(-.01, 0), rows=((0, .012),), jit=.03, w=.014)
    beard(P, '#4a3028', .003, chinL=.012, side=0, cheek=-.020, jag=.002)
    for sd in (-1, 1): Hd.lock([('f', sd * .004, -.143, .7055), ('f', sd * .018, -.146, .7050), ('f', sd * .034, -.138, .7010), ('f', sd * .050, -.128, .7120)], .0075, '#5f3f30', prof=(.6, 1.2, 1, .1), flat=.7)
    c = P.hn((0, .008, .822))[0]; ax = P.face_rot @ unit(V3(.10, .20, 1)); M = frame(ax); a = np.linspace(0, 2 * np.pi, 60, endpoint=False)  # the hat he wears indoors
    rg = [[(R_ * np.cos(t), R_ * 1.12 * np.sin(t), h + bend * np.cos(t) ** 2 * (R_ - .08) * 5) for t in a] for R_, h, bend in ((.088, .004, 0), (.115, -.004, .10), (.145, -.010, .16), (.168, -.012, .20))]; loft('brim', [np.array(q) @ M.T + c for q in rg], '#5a3a34', solid=.006); lathe('crown', [(.089, .0), (.091, .03), (.086, .075), (.078, .092), (.05, .086), (.01, .074)], c, ax, '#5a3a34', 'cloth', n=48, sy=1.12, sharp=50); lathe('band', [(.0905, .006), (.093, .008), (.0925, .026), (.0905, .028)], c, ax, TEAL, 'cloth', n=48, sy=1.12)
    lathe('badge', [(.016, 0), (.018, .003), (.012, .007), (.002, .008)], c + ax * .02 + P.face_rot @ V3(-.055, -.082, 0), P.face_rot @ V3(-.5, -.9, .1), GOLD); plate('fth', [(0, -.005), (.05, -.012), (.12, -.008), (.15, .006), (.11, .012), (.05, .010), (0, .005)], .003, c + ax * .02 + P.face_rot @ V3(-.060, -.080, 0), P.face_rot @ np.stack([unit(V3(-.35, .6, .75)), unit(V3(0, .78, -.62)), V3(-1, 0, 0)], 1), '#e08a3c', 'cloth')
    torso(P, 'shirt', .008, '#e2d0a8', z=(.3, .605), arm=.2, field=lambda n: OR(np.abs(n[:, 0]) - np.maximum(n[:, 2] - .50, 0) * .5, n[:, 1] + .02), seed=1)
    torso(P, 'coat', .022, '#77604a', z=(.26, .605), field=lambda n: OR(np.abs(n[:, 0]) - .045 - np.maximum(n[:, 2] - .45, 0) * .28, n[:, 1] + .02), seed=9, fold=.009, paint=lambda r, N, p: ((lambda q: (pal('#77604a', '#a8462f', '#4f6a63')[q], q))(np.where((np.abs(r[:, 0] - .13) < .028) & (np.abs(r[:, 2] - .50) < .024), 1, np.where((np.abs(r[:, 0] + .19) < .03) & (np.abs(r[:, 2] - .53) < .04), 2, 0)))))
    collar(P, '#77604a', z=.580, h=.085, r=.098, fl=.040, gap=48, curl=.015); necklace(P, .575, .075, .115, ['#d8a94c', '#c94b3a', '#7fc4c4', '#d8a94c', '#e8dcc0'], n=17, r=.008, drop=.06, a0=-95, a1=95)
    cam = cam_(P, .60, az=-22, el=-4, roll=-3, dz=-.020)
    def back(b):
        for x, y, w, h, c in ((-20, -20, 330, 300, '#8fa08a'), (310, -20, 260, 210, '#b8a47a'), (570, -20, 360, 330, '#7f9490'), (-20, 280, 220, 420, '#c2a06a'), (200, 280, 330, 300, '#a08a68'), (530, 310, 380, 420, '#b98a5c'), (-20, 700, 440, 420, '#7f8a78'), (420, 580, 490, 540, '#9a8f70')):
            b.fill([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c, 2.6, close=True); [b.disc(q, y + 16, 5, '#5a4a40', 0) for q in np.arange(x + 22, x + w - 8, 42)]; [b.disc(x + 14, q, 5, '#5a4a40', 0) for q in np.arange(y + 50, y + h - 8, 42)]
        b.disc(715, 180, 105, '#4a3d3a', 2.6); b.disc(715, 180, 82, '#f2c98a', 2.2); b.dunes  # porthole
    def st(C, fs, pr, k):
        fs([(-3.1, 74.9), (-3.9, 73.4), (-4.5, 71.6)], 3.2, col='#7a4434'); [fs([(-3.3 - i * .45, 74.1 - i * .85), (-4.1 - i * .4, 74.3 - i * .85)], 2, col='#7a4434') for i in range(3)]; g2 = np.random.default_rng(1)
        for i in range(60): x = g2.uniform(-5, 5); z = 66.0 + abs(x) * .75 + g2.uniform(0, 2.4); fs([(x, z), (x + .05, z - .28)], 1.6, col='#4a3028', a=.55, taper=(.2, .5))
    return go(cam, P, ('#8fa08a', back), lips='#96584a', liptone=.5, brow=dict(col='#3a2520', w=12), lash=.4, wr=.55, blush=.3, strokes=st)
# ------------------------------------------------------------------ house, church, foundry
@person
def aldric():
    P = Person(skin='#cf9c78', sex=1., age=55, muscle=.6, weight=.42, race=(.75, .05, .2), ideal=.8, iris='#5b8fae', gaze=(5, 0), face={'cheek/cheek-bones-incr': .6, 'head/head-oval': .3, 'nose/nose-hump-incr': .35, 'nose/nose-scale-vert-incr': .2, 'chin/chin-prominent-incr': .3, 'eyes/eye-scale-incr': .25}, expr={'mouth-corner-puller': .55, 'mouth-compression': .3, 'eyebrows-left-inner-up': .5, 'eyebrows-right-inner-up': .5, 'eye-slit': .08}, pose={'neck02': (0, 0, 8), 'head': (5, 3, 12)})
    Hd = Head(P); g = np.random.default_rng(3); hc = ['#8f8a8c', '#b9b3ae', '#6f6a70']; crop(P, Hd, '#7d787c', .006); flow(Hd, hc, g, L=.09, part=-8, wind=(.012, .012), rows=((0, .012), (1, .022)), a_from=56, step=9, curl=.012, e0=46, jit=.012)
    beard(P, '#a39d9b', .006, chinL=.016, cheek=-.014)
    def rb(r, N, p): ax, z = np.abs(r[:, 0]), r[:, 2]; bu = (np.sin(r[:, 0] * 130 + 2 * np.sin(z * 70)) * .012 + .385 + .05 * (r[:, 0] > .02) + .14 * ss(.12, .22, r[:, 0])) ; q = np.where(z < bu, 3, np.where(ax < .032, 1, np.where(ax < .040, 2, 0))); c = pal(IVORY, BLUE, BRASS, '#5a4238')[q]; return c, q
    torso(P, 'robe', .018, IVORY, z=(.26, .618), paint=rb, seed=3, fold=.007)
    collar(P, BLUE, z=.588, h=.125, r=.088, fl=.050, gap=34, top=lambda a: .55 + .45 * ss(34, 120, abs(a)), paint=lambda r, N, p: (np.where((r[:, 1] > .90)[:, None], hexc(BRASS), hexc(BLUE)), (r[:, 1] > .90).astype(int)))
    necklace(P, .575, .125, .12, BRASS, n=19, r=.0095, drop=.065, a0=-100, a1=100, sc=(1.2, .6, 1)); c = P.bn('spine01', (0, -.178, .470))[0]
    plate('kestrel', [(-.062, .020), (-.030, .012), (-.010, .030), (0, .040), (.010, .030), (.030, .012), (.062, .020), (.030, -.012), (.012, -.010), (0, -.045), (-.012, -.010), (-.030, -.012)], .008, c, np.stack([V3(1, 0, 0), unit(V3(0, -.25, 1)), unit(V3(0, -1, -.25))], 1), BRASS)
    cam = cam_(P, .58, az=20, el=-4, dz=-.045)
    def back(b):
        for i in range(3): b.fill(spline([(-10, 620 - i * 95), (140, 470 - i * 60), (260, 560 - i * 80), (420, 360 - i * 60), (560, 520 - i * 90), (720, 330 - i * 40), (910, 540 - i * 90)], 10).tolist() + [(910, 1110), (-10, 1110)], ['#f0c070', '#ea9c4e', '#dd7a3c'][2 - i], 1.8)
        for x in (60, 300, 640, 850): b.fill([(x - 42, 1110), (x - 34, 40), (x + 34, 40), (x + 42, 1110)], '#7e93b4', 2.4, close=True); b.hatch([(x + 8, 1110), (x + 8, 40), (x + 34, 40), (x + 42, 1110)], 10, 90); b.fill([(x - 60, 60), (x - 60, -10), (x + 60, -10), (x + 60, 60)], '#93a6c2', 2.4, close=True)
    def st(C, fs, pr, k): beardlines(fs, '#625c60', n=36, L=1.1); fs([(2.2, 80.3), (3.2, 79.5), (3.7, 79.6)], 4, col='#8f3a30')
    return go(cam, P, ('#e8b070', back), lips='#96584e', liptone=.5, brow=dict(col='#6a6468', w=11, inn=.15), lash=.35, wr=.7, blush=.2, strokes=st, rimcol='#ffb870', rimk=.9)
@person
def varo():
    P = Person(skin='#cda287', sex=1., age=41, muscle=.25, weight=.08, race=(.6, .05, .35), ideal=.5, shoulders=.86, iris='#7a8f8a', gaze=(-22, 2), face={'cheek/cheek-volume-decr': 1., 'cheek/cheek-bones-incr': .8, 'cheek/cheek-inner-decr': .4, 'nose/nose-hump-incr': .4, 'chin/chin-width-decr': .5, 'eyes/eye-scale-incr': .5, 'neck/neck-scale-vert-incr': .3, 'head/head-rectangular': .3}, expr={'eyebrows-left-inner-up': .5, 'eyebrows-right-inner-up': .5, 'mouth-compression': .3}, pose={'neck02': (0, 0, -12), 'head': (-2, 0, -20)})
    Hd = Head(P); g = np.random.default_rng(2); hc = ['#2f3a4e', '#43516a']; crop(P, Hd, '#8d7468', .0018, up=.004)
    for i, e in enumerate(np.linspace(30, 178, 15)):  # mohawk, stiff blades
        az, el = (0, e) if e <= 90 else (180, 180 - e); b0 = Hd.at(az, el, .0); d = unit(b0 - Hd.c); L = .070 + .030 * np.sin(np.radians(e * .95)); ba = V3(0, .035, 0)
        for x in (-.007, .006): q = [b0 + V3(x, 0, 0) - d * .004, b0 + d * L * .5 + V3(x, 0, 0) + ba * .3, b0 + d * L * g.uniform(.9, 1.15) + V3(x * .5, 0, 0) + ba]; v, F = tube_g(q, .021, 8, (1, .95, .6, .06), .34, V3(1, 0, 0)); mesh(f'mo{i}{x}', P.hp(v), F, hc[g.integers(2)], 'hair', line=.9)
    lathe('eyering', [(.019, -.004), (.0225, 0), (.0225, .007), (.019, .010), (.0165, .006)], P.at(-.0325, .7555, .001), P.face_rot @ V3(-.12, -1, 0), '#8d8892', n=30)
    for i in range(3): lathe(f'stud{i}', [(.0045, 0), (.0045, .003), (.002, .005)], P.at(-.050 - i * .004, .772 + i * .011, .001), P.face_rot @ V3(-.6, -1, .1), '#8d8892', n=10)
    tube('lead', [P.at(-.052, .757, .003), P.hn((-.074, -.05, .765))[0], P.hn((-.084, -.01, .755))[0], P.hn((-.076, .02, .70))[0]], .0045, '#4a4550', n=8)
    torso(P, 'gown', .012, '#d9cdb4', z=(.26, .592), seed=7, fold=.007, field=lambda n: OR(np.abs(n[:, 0]) - np.maximum(n[:, 2] - .53, 0) * .9, n[:, 1]), paint=lambda r, N, p: ((lambda q: (pal('#d9cdb4', '#5e7fa8')[q], q))((np.abs(r[:, 0]) - np.maximum(r[:, 2] - .53, 0) * .9 < .016).astype(int) * (r[:, 1] < 0))))
    lathe('shackle', [(.070, -.014), (.078, -.014), (.080, 0), (.078, .014), (.070, .014)], P.bn('neck01', (0, .008, .622))[0], P.M['neck01'][:3, :3] @ V3(0, -.25, 1), '#6a6470', n=36); lathe('lock', [(.012, 0), (.013, .010), (.006, .012)], P.bn('neck01', (.02, -.075, .600))[0], V3(.2, -1, 0), '#8d8892')
    cam = cam_(P, .56, az=-66, el=-2, dz=-.020)
    def back(b):
        for i in range(5): b.fill([(-10, 230 * i - 60), (910, 230 * i - 110), (910, 230 * i + 120), (-10, 230 * i + 170)], ['#a9b8a8', '#9fb0a2'][i % 2], 2.2, close=True); [b.disc(x, 230 * i - 60 - x * .054 + 24, 6, '#5d6c66', 0) for x in range(20, 900, 46)]
        b.disc(720, 250, 130, '#e9e3c4', 2.4); b.disc(720, 250, 104, '#f6f0d4', 2)
    def ey(e, a, c, n):
        if e != 'r': return c
        c = c.copy(); c[:] = hexc('#2f2a31'); c[a < .70] = hexc('#e2902e'); c[a < .40] = hexc('#ffd98a'); c[a < .16] = hexc('#2f2a31'); return c
    ey.hl = True
    def st(C, fs, pr, k):
        fs([(-3.9, 76.2), (-3.3, 75.75), (-3.5, 75.3), (-2.7, 74.9)], 2.4, col=INK, taper=(.1, .3)); fs([(-3.3, 75.75), (-2.6, 75.95)], 1.8, col=INK)
        for j in range(4): fs([(1.6 + j * .85, 80.6 - j * .15), (1.6 + j * .85, 79.6 - j * .15)], 2.6, col='#3f5f86', taper=(.1, .1), a=.85)
        fs([(1.2, 79.8), (4.6, 80.0)], 2.2, col='#3f5f86', a=.85); fs([(3.9, 73.4), (3.5, 71.9), (3.2, 70.0)], 2.8, both=True, col='#7a4f44', a=.8)
    return go(cam, P, ('#a9b8a8', back), lips='#9a6256', liptone=.4, brow=dict(col='#2f3a4e', w=7, inn=.2), lash=.35, wr=.55, blush=.25, strokes=st, eyefx=ey)
@person
def prophet():
    P = Person(skin='#5f93b8', sex=1., age=80, muscle=.35, weight=.30, race=(.5, .4, .1), ideal=.5, shoulders=.9, iris='#1f63d8', gaze=(4, 2), face={'nose/nose-scale-vert-incr': .3, 'nose/nose-volume-incr': .3, 'cheek/cheek-bones-incr': .6, 'eyes/eye-scale-incr': .6, 'head/head-oval': .3}, expr={'mouth-corner-puller': 1., 'mouth-open': .35, 'mouth-upward-retraction': .3, 'eyebrows-up': .6, 'eye-slit': .12}, pose={'neck02': (0, 8, 6), 'head': (-4, 10, 12)})
    Hd = Head(P); g = np.random.default_rng(9); hc = ['#f0ead8', '#dcd6cc', '#c3cdd8']; crop(P, Hd, '#cfd2d2', .005, up=.022, temple=.01)
    flow(Hd, hc, g, L=.17, wind=(.03, .01), rows=((0, .016), (1, .034), (2, .050)), a_from=58, step=10, curl=.028, jit=.07, e0=52, w=.013)
    beard(P, '#dcd8cc', .012, chinL=.02, cheek=-.002, jag=.003)
    for i in range(34): x = g.uniform(-.052, .052); z0 = .672 + abs(x) * .55 + g.uniform(-.012, .006); y0 = -.118 + abs(x) * .7; L = g.uniform(.10, .19) * (1 - abs(x) * 6); Hd.lock([('f', x * .8, y0 - .012, z0), ('f', x * .9 + g.uniform(-.008, .008), y0 - .030, z0 - L * .4), ('f', x * .8 + g.uniform(-.02, .02), y0 - .028, z0 - L * .75), ('f', x * .5 + g.uniform(-.03, .03), y0 - .020, z0 - L)], .0115, hc[g.integers(3)], prof=(.4, 1, .9, .06))
    for sd in (-1, 1): Hd.lock([('f', sd * .004, -.146, .7055), ('f', sd * .020, -.150, .702), ('f', sd * .036, -.142, .690), ('f', sd * .046, -.132, .665)], .0095, hc[0], prof=(.6, 1.2, 1, .1))
    for i in range(9):  # veyl crystals grown through the brow and shoulder
        a = -40 + i * 10; b0 = Hd.at(a, 46 + 6 * np.sin(i * 2), -.004); d = unit(b0 - Hd.c + V3(0, 0, .03)); L = .03 + .03 * abs(np.sin(i * 1.7)); v, F = tube_g([b0, b0 + d * L * .7, b0 + d * L], .0085, 5, (1, 1, .05), 1, None, True, 0); mesh(f'cry{i}', P.hp(v), F, [CYAN, '#2f7fd0'][i % 2], 'glass', smooth=False)
    torso(P, 'robe', .014, '#c98a4a', z=(.26, .60), seed=2); cowl(P, '#e4c48c', seed=21, grow=.030)
    cam = cam_(P, .60, az=18, el=-3, roll=-3, dz=-.040)
    def back(b):
        for i in range(11): r = 760 - i * 68; t = np.linspace(0, 6.283, 90); w = 1 + .05 * np.sin(t * 5 + i * .8) + .03 * np.sin(t * 9 - i); b.fill(np.stack([520 + r * w * np.cos(t), 360 + r * w * np.sin(t)], 1), ['#f1c98d', '#3f86bf', '#f6dca8', '#69a9cf'][i % 4], 2, close=True)
    def st(C, fs, pr, k):
        for i in range(5): fs([(-4.2 + i * .15, 74.0 - i * .55), (-3.7 + i * .15, 73.9 - i * .55)], 6, both=True, col='#e8f6ff', taper=(0, 0))
        fs([(0, 77.4), (0, 79.8)], 4, col='#e8f6ff', taper=(.1, .5))
    return go(cam, P, ('#f1c98d', back), lips='#3f6a94', liptone=.8, brow=dict(col='#eee8da', w=15, arch=.2), lash=.2, wr=1., blush=0, strokes=st, skinshadow=(.50, .50, .72))
@person
def malvek():
    P = Person(skin='#c79a80', sex=1., age=66, muscle=.9, weight=.88, race=(.9, .05, .05), ideal=.3, shoulders=1.10, iris='#d98a2a', gaze=(0, 2), face={'head/head-fat-incr': .8, 'head/head-square': .8, 'chin/chin-width-incr': .8, 'neck/neck-double-incr': .5, 'nose/nose-volume-incr': .5, 'nose/nose-hump-incr': .4, 'eyes/eye-bag-incr': .5, 'forehead/forehead-nubian-incr': .4}, expr={'eyebrows-down': .6, 'eye-slit': .25, 'mouth-depression': .3, 'mouth-compression': .3}, pose={'head': (6, 0, 0)})
    # iron jaw bolted to the skull
    def jf(n): ax, z = np.abs(n[:, 0]), n[:, 2]; return AND(np.interp(ax, [0, .010, .026, .034, .05, .062, .075], [.6795, .680, .690, .712, .728, .745, .755]) - z, z - .630, .030 - n[:, 1])
    def jp(r, N, p): ax, z = np.abs(r[:, 0]), r[:, 2]; q = np.zeros(len(r), int); q[(np.abs(((ax * 100) % 1.5) - .75) < .28) & (z < .672) & (z > .656) & (ax < .034)] = 1; q[np.abs(ax - .046) < .0022] = 1; q[np.hypot(ax - .056, z - .722) < .0065] = 2; return pal('#6a6470', '#2b2830', ORANGE)[q], q
    shell(P, 'jaw', jf, .013, '#6a6470', 'metal', paint=jp, solid=.004)
    ax = P.face_rot @ unit(V3(0, .10, 1)); h0 = P.hn((0, -.012, .806))[0]; lathe('crown', [(.098, 0), (.106, .0), (.108, .012), (.104, .026), (.100, .030)], h0, ax, ORANGE, n=48, sy=1.18)
    for i in range(11):
        a = np.radians(-150 + i * 30); o = P.face_rot @ V3(np.sin(a) * .104, -np.cos(a) * .122, 0); L = .085 if i == 5 else .060 if i in (3, 7) else .045; q = h0 + ax * .018 + o; tube(f'stk{i}', [q, q + ax * L], .0125 if i == 5 else .0105, IRON, 'metal', prof=(1, .82), n=12, smooth=0); tube(f'stt{i}', [q + ax * L, q + ax * (L + .008)], .0125, ORANGE, 'metal', prof=(1, 1), n=12, smooth=0); ball(f'fl{i}', q + ax * (L + .010), .0085, MELT, 'glow', n=10)
    torso(P, 'coat', .024, SOOT, z=(.26, .62), seed=3, fold=.006); c0 = '#7a3a2c'
    fur(P, ringat(P, .580, .175, .160, .015, .02), .042, [c0, '#8f4a36', '#5f2c26'], n=90, rows=6, ln=.060, w=.0085, hang=.6)
    collar(P, IRON, z=.590, h=.20, r=.125, fl=.075, gap=68, top=lambda a: .45 + .55 * ss(65, 130, abs(a)), kind='metal', paint=lambda r, N, p: ((lambda q: (pal(IRON, ORANGE, SOOT)[q], q))(np.where(r[:, 1] > .88, 1, np.where((np.abs(r[:, 0]) % 18) < 2.2, 2, 0)))))
    for sd in (-1, 1): dome(P, sd, ORANGE, n=3, trim=IRON, r=(.115, .115, .085), off=(.0, 0, .0), drop=.036)
    cam = cam_(P, .60, az=0, el=-5, dz=-.030)
    def back(b):
        b.fill([(-10, -10), (910, -10), (910, 520), (-10, 520)], '#5c3330', 0, close=True)
        for x, w in ((120, 120), (780, 120), (450, 170)): b.fill([(x - w, 60), (x + w, 60), (x + w * .8, 260), (x - w * .8, 260)], '#83483a', 2.6, close=True); b.fill([(x - w * .22, 260), (x + w * .22, 260), (x + w * .16, 1110), (x - w * .16, 1110)], '#f7b54e', 2.2, close=True); b.fill([(x - w * .08, 260), (x + w * .08, 260), (x + w * .06, 1110), (x - w * .06, 1110)], '#ffe7a0', 0, close=True); b.hatch([(x + w * .3, 60), (x + w, 60), (x + w * .8, 260), (x + w * .3, 260)], 9, 90)
        b.fill([(-10, 1110), (-10, 820), (910, 820), (910, 1110)], '#e08a3c', 2.4)
    def st(C, fs, pr, k): fs([(4.9, 80.6), (4.1, 78.9), (3.9, 77.8)], 3.6, col='#7a3c30'); fs([(2.2, 73.4), (3.2, 72.2), (4.5, 71.9)], 3, both=True, col='#7a4a3c', a=.8)
    return go(cam, P, ('#7a4034', back), lips='#8a5348', liptone=.6, brow=dict(col='#d5c8bb', w=14, inn=-.35, arch=-.15), lash=.2, wr=1.0, blush=.3, thr=.30, strokes=st, rimcol='#ff9c48', rimk=1., key=(-.45, .8, .55), rim=(.85, -.05, -.25), shadowtint=(.48, .38, .50))
# ------------------------------------------------------------------ minor players
@person
def initiate():
    P = Person(skin='#e2b797', sex=0., age=19, muscle=.4, weight=.42, race=(.3, 0, .7), ideal=.9, shoulders=.86, iris='#4a5a8a', gaze=(0, -8), face={'eyes/eye-scale-incr': .7, 'head/head-oval': .4, 'head/head-round': .2, 'mouth/mouth-scale-horiz-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .2, 'nose/nose-scale-horiz-decr': .3}, expr={'eye-slit': .10, 'mouth-compression': .15}, pose={'neck02': (0, 0, 9), 'head': (9, 5, 14)})
    crop(P, Head(P), '#dfe6ee', .009, up=-.016, temple=-.014); hoodie(P, '#4f74c0', rx=.094, rz=.120, yf=-.108, low=150, fold=.008, seed=6, drop=.01, paint=lambda r, N, p: (np.where((r[:, 1] < .05)[:, None], hexc('#dfe6ee'), np.where((np.abs(r[:, 1] - .30) < .012)[:, None], hexc('#dfe6ee'), hexc('#4f74c0'))), (r[:, 1] < .05) + 2 * (np.abs(r[:, 1] - .30) < .012)))
    torso(P, 'robe', .012, '#3d5fa8', z=(.26, .60), seed=5); cowl(P, '#4f74c0', seed=31, grow=.030, h=.17)
    c = P.bn('spine01', (0, -.180, .400))[0]; M = np.stack([V3(1, 0, 0), unit(V3(0, -.55, .83)), unit(V3(0, -.83, -.55))], 1); plate('box', [(-.075, -.030), (.075, -.030), (.075, .030), (-.075, .030)], .05, c, M, '#4a3f6b', 'cloth'); plate('lid', [(-.075, .036), (.075, .036), (.075, .085), (-.075, .085)], .012, c, np.stack([V3(1, 0, 0), unit(V3(0, .1, 1)), V3(0, -1, 0)], 1), '#7d6bb0', 'cloth')
    strap(P, Head(P), 24, .016, .006, '#c79bff', 'metal', tilt=30, a0=-70, a1=70); ball('drop', P.at(0, .797, .012), .009, '#c79bff', 'glass', sc=(.8, .6, 1.3))
    cam = cam_(P, .56, az=20, el=2, dz=-.045)
    def back(b):
        for i in range(4): arch(b, 130 + i * 230, 900, 78, 480, '#b9a9d2', '#8f7cb8' if i % 2 else '#9d8bc4', d=24)
        b.disc(590, 470, 46, '#efe6c8', 1.8); b.fill([(-10, 1110), (-10, 900), (910, 900), (910, 1110)], '#a593c4', 2.4); [b.line([(x, 900), (450 + (x - 450) * 2.2, 1110)], 1.6, .5) for x in range(0, 901, 90)]
    def st(C, fs, pr, k): fs([(0, 68.0), (0, 66.9), (0, 65.4)], 3.4, col='#5b4fa0', taper=(.1, .5))
    return go(cam, P, ('#c9bbdf', back), lips='#a8584f', liptone=.65, brow=dict(col='#33262c', w=8), lash=1.05, blush=.45, strokes=st, rimcol='#e6dcff')
@person
def widow():
    P = Person(skin='#b07a55', sex=0., age=47, muscle=.65, weight=.5, race=(.5, .3, .2), ideal=.6, iris='#6a5a3a', gaze=(-4, 0), face={'chin/chin-width-incr': .3, 'cheek/cheek-bones-incr': .5, 'eyes/eye-bag-incr': .5, 'nose/nose-hump-incr': .3, 'head/head-square': .2}, expr={'eyebrows-left-inner-up': .5, 'eyebrows-right-inner-up': .5, 'eyebrows-down': .3, 'mouth-depression': .35, 'mouth-compression': .4}, pose={'neck02': (0, 0, 7), 'head': (3, -2, 12)})
    Hd = Head(P); g = np.random.default_rng(5); hc = ['#5a4038', '#7a6058', '#4a332e']; crop(P, Hd, hc[0], .006); shell(P, 'kerchief', lambda n: scalp(n, up=.002, temple=.004), .018, '#c94f35', 'cloth', solid=0, disp=lambda n: .003 * np.sin(n[:, 0] * 90 + n[:, 1] * 60)); [tube(f'knot{i}', P.hp([Hd.at(150, 6, .03), Hd.at(150 - i * 12, -4 - i * 8, .05), Hd.at(140 - i * 16, -26 - i * 12, .045)]), .014, '#c94f35', prof=(.6, 1.2, .3), flat=.4) for i in range(2)]
    for a1, L, w in ((52, .07, .012), (-54, .09, .012), (64, .12, .010), (-68, .13, .011), (-46, .04, .008)): Hd.fall(np.sign(a1) * 14, 44, a1, L, (.02 * np.sign(a1), -.006), .012, w, hc[g.integers(3)], e1=8, curl=.012)
    for i in range(10): a = 180 + g.uniform(-26, 26); ball(f'bun{i}', P.hp(Hd.at(a, 34 + g.uniform(-14, 14), .035)), .028, hc[g.integers(3)], 'hair', n=12)
    torso(P, 'shirt', .010, '#d8c7a0', z=(.3, .618), seed=1, fold=.006, paint=lambda r, N, p: ((lambda q: (pal('#d8c7a0', '#5c6f5e')[q], q))((np.abs(np.abs(r[:, 0]) - .092) < .015).astype(int))), field=lambda n: OR(np.abs(n[:, 0]) - np.maximum(n[:, 2] - .555, 0) * .7, n[:, 1] + .02))
    torso(P, 'apron', .030, '#5c6f5e', z=(.26, .60), seed=4, field=lambda n: .12 - np.abs(n[:, 0]) - np.maximum(n[:, 2] - .47, 0) * 9, paint=lambda r, N, p: ((lambda q: (pal('#5c6f5e', '#3f4d44', BRASS)[q], q))(np.where((np.abs(r[:, 0]) < .055) & (np.abs(r[:, 2] - .40) < .03), 1, np.where(np.hypot(np.abs(r[:, 0]) - .092, r[:, 2] - .478) < .010, 2, 0)))))
    tube('cord', [P.bn('spine01', q)[0] for q in ((-.055, -.075, .585), (-.03, -.125, .53), (0, -.140, .495), (.03, -.125, .53), (.055, -.075, .585))], .0028, INK); lathe('ring', [(.013, -.002), (.0155, 0), (.013, .002), (.0105, 0), (.013, -.002)], P.bn('spine01', (0, -.146, .482))[0], V3(.3, -1, 0), GOLD)
    cam = cam_(P, .56, az=18, el=-3, dz=-.045)
    def back(b):
        b.dunes(560, 820, ['#d9b98a', '#caa673'], 3, 40); b.fill([(-10, 620), (60, 470), (430, 450), (610, 520), (910, 505), (910, 640), (760, 700), (120, 720)], '#8d7a68', 2.6, close=True); b.hatch([(-10, 620), (910, 600), (760, 700), (120, 720)], 10, 80)
        for x in (110, 230, 350): b.fill([(x - 46, 460), (x - 46, 260), (x - 20, 225), (x + 20, 225), (x + 46, 260), (x + 46, 460)], '#a8917a', 2.4, close=True); b.hatch([(x + 8, 460), (x + 8, 225), (x + 46, 260), (x + 46, 460)], 9, 90)
        b.line([(610, 520), (700, 200), (880, 90)], 9, 1, '#6d5a50'); b.line([(700, 200), (760, 500)], 5, 1, '#6d5a50')
    def st(C, fs, pr, k): fs([(-2.6, 73.6), (-3.8, 73.0), (-4.7, 73.3)], 14, col='#5a4238', a=.5, taper=(.4, .7)); fs([(2.2, 80.2), (3.5, 79.6)], 10, col='#5a4238', a=.45, taper=(.4, .7))
    return go(cam, P, ('#e9cfa4', back), lips='#8f5145', liptone=.5, brow=dict(col='#46302a', w=10, inn=.1), lash=.55, wr=.6, blush=.4, strokes=st)
@person
def defector():
    P = Person(skin='#ecc3a4', sex=.1, age=33, muscle=.8, weight=.42, race=(.95, 0, .05), ideal=.7, shoulders=1.0, iris='#5f8f6a', gaze=(7, 1), face={'chin/chin-width-incr': .2, 'cheek/cheek-bones-incr': .7, 'nose/nose-hump-incr': .25, 'eyes/eye-scale-incr': .35, 'head/head-square': .2}, expr={'eyebrows-down': .3, 'mouth-compression': .4, 'eye-slit': .08}, pose={'neck02': (0, 0, -14), 'head': (0, 0, -22)})
    Hd = Head(P); g = np.random.default_rng(7); hc = ['#d9a24e', '#c48a3a', '#e8bd6e']; crop(P, Hd, '#a97a3e', .003)
    flow(Hd, hc, g, L=.055, part=-16, wind=(.018, -.006), rows=((0, .012), (1, .024), (2, .034)), a_from=36, step=9, w=.013, e0=36, sides=(1,), front=.5, e1=10, curl=.014); flow(Hd, hc, g, L=.02, part=-16, rows=((0, .008),), a_from=60, step=9, w=.011, e0=36, sides=(-1,), e1=10, curl=.004)
    torso(P, 'under', .006, '#4a424b', z=(.3, .645), arm=.2, fold=0)
    def ar(r, N, p):
        ax, z = r[:, 0], r[:, 2]; q = np.floor((z + np.abs(ax) * .3) * 100 / 4.6).astype(int); d = np.hypot(ax + .0, z - .475); c = np.where(((np.arctan2(z - .475, ax) * 8 / np.pi).astype(int) % 2 == 0) & (d < .062) | (d < .028), 1, 0); sc = (np.abs(np.sin((ax * .8 + z) * 170 + 2 * np.sin(ax * 40))) < .22) & (d < .085); c = np.where(sc, 2, c); return pal(CRIM, GOLD, '#8d8892')[c], q * 4 + c
    torso(P, 'plate', .022, CRIM, z=(.26, .605), arm=.165, fold=0, paint=ar, crease=.8); dome(P, 1, CRIM, n=3, trim=LACQ, r=(.095, .095, .07)); torso(P, 'sleeve', .010, '#4a424b', z=(.2, .60), field=lambda n: np.abs(n[:, 0]) - .15, seed=3)
    collar(P, LACQ, z=.585, h=.060, r=.098, fl=.022, gap=30, kind='metal'); dome(P, -1, '#8a7f6a', n=1, kind='cloth')
    cam = cam_(P, .56, az=-36, el=-3, dz=-.045)
    def back(b):
        for x, dy in ((90, 0), (320, 60), (600, -30), (830, 40)): b.fill([(x - 90, -10), (x + 90, -10), (x + 90, 640 + dy), (x + 40, 600 + dy), (x, 690 + dy), (x - 45, 610 + dy), (x - 90, 660 + dy)], '#a8615a', 2.4, close=True); rays(b, x, 280 + dy, 34, 74, 12, '#cfa35e', 1.6); b.disc(x, 280 + dy, 34, '#cfa35e', 1.6); b.hatch([(x - 90, 180 + dy), (x + 90, 180 + dy), (x + 90, 380 + dy), (x - 90, 380 + dy)], 15, -38, 5, .85, '#6d4a4c')
        b.fill([(-10, 1110), (-10, 850), (910, 820), (910, 1110)], '#8d7b72', 2.4)
    def st(C, fs, pr, k): fs([(-2.0, 66.2), (-3.4, 66.8), (-4.2, 68.0)], 3.4, col='#9a4a40'); fs([(3.0, 73.8), (3.9, 73.2), (4.6, 73.4)], 3, col='#9a4a40')
    return go(cam, P, ('#c9b3a0', back), lips='#a85c50', liptone=.5, brow=dict(col='#8f6430', w=10, inn=-.1), lash=.6, blush=.35, strokes=st, thr=.24)
@person
def fence():
    P = Person(skin='#a86a4c', sex=0., age=54, muscle=.4, weight=.95, race=(.4, .5, .1), ideal=.3, shoulders=.98, iris='#3f7a5a', gaze=(-7, 1), face={'head/head-round': .6, 'neck/neck-double-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .3, 'nose/nose-scale-horiz-incr': .2, 'eyes/eye-scale-incr': .5, 'cheek/cheek-volume-incr': .4}, expr={'mouth-corner-puller': .7, 'eyebrows-left-extern-up': .7, 'eyebrows-right-up': .3, 'eye-slit': .14}, pose={'neck02': (0, 7, -6), 'head': (2, 9, -10)})
    Hd = Head(P); g = np.random.default_rng(11); hc = ['#7a3a5a', '#94506e', '#5f2c48']; crop(P, Hd, hc[2], .010); curls(Hd, hc, g, n=210, r=(.013, .022), lift=.042); strap(P, Hd, 40, .040, .030, '#e0a030', tilt=46, name='band', th=.006)
    eyecup(P, 1, BRASS, '#f0c26a', z=.7555, x=.0325, r=.0165, L=.030, lift=.006); ball('knob', P.at(.052, .7555, .022), .007, BRASS); tube('arm', [P.at(.050, .757, .010), P.hn((.072, -.07, .765))[0], P.hn((.080, -.03, .772))[0]], .004, BRASS, 'metal', n=8)
    for sd in (-1, 1):
        e0 = P.hp(Hd.at(sd * 88, -24, .014))[0]; [ball(f'ear{sd}{i}', e0 - V3(0, 0, .014 + i * .021), .0105 - i * .001, [GOLD, TEAL, '#d9622b'][i], 'metal' if i == 0 else 'glass', n=12) for i in range(3)]
    torso(P, 'dress', .014, '#2f7f7a', z=(.26, .595), seed=5, field=lambda n: OR(.012 * (np.hypot(n[:, 0] / .085, (n[:, 2] - .60) / .055) - 1) * 4, n[:, 1]))
    fur(P, ringat(P, .572, .175, .155, .015, .03), .030, ['#e0a030', '#c9822a', '#efbf5a'], n=90, rows=5, ln=.045, w=.0085, hang=.6)
    for i, (z, dr, cs) in enumerate(((.605, .020, ['#e8dcc0', '#c94b3a']), (.590, .045, [GOLD]), (.575, .075, ['#7fc4c4', '#7d4bb8', '#e8dcc0']))): necklace(P, z, .075 + i * .012, .1, cs, n=19 + i * 4, r=.0075 + i * .001, drop=dr, a0=-95, a1=95, off=.012)
    cam = cam_(P, .60, az=-16, el=-2, roll=3, dz=-.030)
    def back(b):
        b.fill([(-10, -10), (910, -10), (910, 1110), (-10, 1110)], '#5f7f86', 0, close=True)
        for i, (x, y, r, c) in enumerate(((90, 170, 62, '#f2b04e'), (250, 80, 44, '#e06a4a'), (690, 110, 58, '#f2d08a'), (830, 240, 66, '#e8893c'), (60, 440, 48, '#8fd0c4'), (845, 520, 50, '#f2b04e'))): b.line([(x, -10), (x, y - r)], 2.6, 1); b.disc(x, y, r, c, 2.4, ry=r * 1.12); [b.line([(x - r * q, y - r * .9), (x - r * q * 1.5, y), (x - r * q, y + r * .9)], 1.6, .7) for q in (-.45, 0, .45)]
        for i in range(8): b.fill([(-10 + i * 120, 640), (110 + i * 120, 640), (110 + i * 120, 730), (50 + i * 120, 770), (-10 + i * 120, 730)], ['#c94f35', '#efe0bc'][i % 2], 2.2, close=True)
        b.fill([(-10, 1110), (-10, 900), (910, 900), (910, 1110)], '#8a6148', 2.4)
    def st(C, fs, pr, k): [C.dot(*pr(P.at(x / 100, z / 100)[None])[0][0], 2.6 * k, '#4a2620') for x, z in ((-1.6, 70.4), (-4.4, 72.6))]
    return go(cam, P, ('#5f7f86', back), lips='#a8323f', liptone=.95, brow=dict(col='#4a2438', w=9, arch=.2), lash=1.1, wr=.35, blush=.7, strokes=st)
@person
def deserter():
    P = Person(skin='#d9a27e', sex=1., age=20, muscle=.45, weight=.35, race=(.8, .1, .1), ideal=.5, shoulders=.95, iris='#6a7a8a', gaze=(4, 5), face={'eyes/eye-scale-incr': .8, 'nose/nose-volume-incr': .3, 'ears/ear-wing-incr': .7, 'ears/ear-scale-incr': .3, 'head/head-oval': .2, 'chin/chin-width-decr': .2}, expr={'eyebrows-left-inner-up': 1., 'eyebrows-right-inner-up': 1., 'mouth-part-later': .3, 'mouth-depression': .3, 'eye-opened-up': .3}, pose={'neck02': (6, 0, 6), 'head': (4, -6, 12)})
    Hd = Head(P); crop(P, Hd, '#6b4a34', .0035, up=.004); ax = P.face_rot @ unit(V3(0, .75, 1)); h0 = P.hn((0, .012, .815))[0]
    M = frame(unit(P.face_rot @ V3(0, -.28, 1))); e = np.radians(np.linspace(0, 88, 9)); a = np.linspace(0, 2 * np.pi, 40, endpoint=False); v = np.array([[.104 * np.sin(q) * np.cos(t), .124 * np.sin(q) * np.sin(t), .098 * np.cos(q)] for q in e for t in a]) @ M.T + h0; mesh('helm', v, grid_faces(9, 40, False, True), ORANGE, 'metal', solid=.006, paint=None)
    vz = [[h0 + M @ V3(.118 * np.sin(t) * (1 - .10 * u), -.140 * np.cos(t) * (1 - .10 * u), .020 + .085 * u) for t in np.radians(np.linspace(-72, 72, 26))] for u in np.linspace(0, 1, 5)]; loft('visor', vz, IRON, 'metal', closed=False, solid=.006, crease=.8); loft('slot', [[h0 + M @ V3(.124 * np.sin(t) * (1 - .10 * u), -.147 * np.cos(t) * (1 - .10 * u), .020 + .085 * u) for t in np.radians(np.linspace(-42, 42, 16))] for u in np.linspace(.35, .72, 3)], '#3f2f38', 'glass', closed=False, solid=.003)
    for sd in (-1, 1): lathe(f'hinge{sd}', [(.018, 0), (.019, .006), (.010, .010)], h0 + M @ V3(sd * .106, -.030, .012), M @ V3(sd, 0, 0), '#8d8892'); tube(f'chin{sd}', P.hn([(sd * .080, -.02, .79), (sd * .078, -.045, .73), (sd * .055, -.075, .672), (sd * .02, -.115, .648)]), .0045, '#3a3036', flat=.5)
    torso(P, 'suit', .012, '#6d625c', z=(.26, .605), seed=9, fold=.008); collar(P, ORANGE, z=.580, h=.055, r=.105, fl=.030, gap=22, kind='metal'); torso(P, 'harness', .020, '#4a3d3a', z=(.26, .60), fold=0, field=lambda n: OR(.016 - np.abs(np.abs(n[:, 0]) - .078), .014 - np.abs(n[:, 2] - .455))); 
    plate('tag', [(-.022, -.016), (.022, -.016), (.022, .016), (-.022, .016)], .005, P.bn('spine01', (.0, -.148, .455))[0], np.stack([V3(1, 0, 0), V3(0, 0, 1), V3(0, -1, 0)], 1), MELT)
    cam = cam_(P, .58, az=16, el=5, dz=-.030)
    def back(b):
        b.fill([(-10, -10), (910, -10), (910, 1110), (-10, 1110)], '#5a5660', 0, close=True); b.fill([(560, -10), (690, -10), (780, 1110), (420, 1110)], '#d9b27a', 2.4, close=True)
        for i in range(5): y = i * 230 - 30; b.fill([(-10, y), (330, y + 60), (330, y + 110), (-10, y + 60)], '#77717a', 2.4, close=True); b.fill([(910, y + 40), (740, y + 80), (740, y + 124), (910, y + 90)], '#77717a', 2.4, close=True)
        for x, y in ((90, 780), (200, 830), (820, 800)): b.disc(x, y, 36, '#3f3a44', 2); b.fill([(x - 80, 1110), (x - 66, y + 60), (x, y + 34), (x + 66, y + 60), (x + 80, 1110)], '#3f3a44', 2, close=True); b.disc(x - 11, y - 2, 4, '#f4d9a0', 0); b.disc(x + 11, y - 2, 4, '#f4d9a0', 0)
    def st(C, fs, pr, k):
        fs([(-4.6, 74.2), (-3.4, 73.2), (-2.4, 73.0)], 20, col='#3f3034', a=.55, taper=(.4, .6)); fs([(2.8, 71.0), (4.0, 70.2), (4.6, 71.2)], 16, col='#3f3034', a=.5, taper=(.4, .6)); fs([(-.8, 78.9), (1.2, 79.2), (2.9, 78.7)], 15, col='#3f3034', a=.5, taper=(.4, .6))
        for x, z in ((-1.9, 73.0), (-2.5, 73.5), (-1.4, 73.6), (1.8, 73.1), (2.4, 73.6), (1.5, 73.7), (3.0, 73.0)): C.dot(*pr(P.at(x / 100, z / 100)[None])[0][0], 1.7 * k, '#9a5a3c', .8)
    return go(cam, P, ('#5a5660', back), lips='#a8604f', liptone=.4, brow=dict(col='#5a3a28', w=10, inn=.25), lash=.45, blush=.5, strokes=st)
@person
def pilgrim():
    P = Person(skin='#8fb9c9', sex=.4, age=45, muscle=.2, weight=.02, race=(.4, .3, .3), ideal=.6, shoulders=.82, iris='#6ff0ff', gaze=(0, 0), face={'cheek/cheek-volume-decr': 1.1, 'cheek/cheek-bones-incr': 1., 'eyes/eye-scale-incr': .9, 'head/head-oval': .5, 'neck/neck-scale-vert-incr': .5, 'nose/nose-scale-horiz-decr': .4}, expr={'eyebrows-left-inner-up': .8, 'eyebrows-right-inner-up': .8, 'mouth-part-later': .25}, pose={'neck02': (4, 0, -6), 'head': (6, -9, -8)})
    hoodie(P, '#7c7f8c', rx=.100, rz=.126, yf=-.112, low=156, peak=.022, fold=.008, seed=8, paint=lambda r, N, p: ((lambda q: (np.where((q == 1)[:, None], hexc('#5c5f70'), hexc('#7c7f8c')), q))((np.sin(r[:, 0] * 23 + 3 * np.sin(r[:, 1] * 9)) > .72).astype(int) * (r[:, 1] > .08))))
    torso(P, 'rag', .014, '#5c5f70', z=(.26, .60), seed=6)
    Hd = Head(P); g = np.random.default_rng(5)
    for i in range(12):  # veyl frost growing along the shoulder
        x = .07 + i * .011; b0 = P.bn('spine01', (x, -.03 + g.uniform(-.03, .03), .62 - (i * .011) * .30))[0]; d = unit(V3(g.uniform(-.2, .6), g.uniform(-.5, .1), 1)); L = g.uniform(.04, .11); v, F = tube_g([b0, b0 + d * L * .75, b0 + d * L], .011, 5, (1, .9, .05), 1, None, True, 0); mesh(f'cr{i}', v, F, ['#6ff0ff', '#3fa8d8', '#bff6ff'][i % 3], 'glass', smooth=False)
    cam = cam_(P, .60, az=-10, el=-3, roll=2, dz=-.020)
    def back(b):
        g = np.random.default_rng(2)
        for i in range(8): r = 640 - i * 74; b.disc(450, 420, r, ['#2f5f94', '#3a72a8', '#4a88ba', '#5f9fc9', '#79b6d6', '#97cbe0', '#b5dde8', '#d5eef0'][i], 1.8)
        for i in range(46): a = g.uniform(0, 6.28); r = g.uniform(260, 620); b.disc(450 + r * np.cos(a), 420 + r * np.sin(a) * 1.2, g.uniform(2, 7), '#eafcff', 0)
    def st(C, fs, pr, k):
        for a in ([(-2.0, 80.8), (-2.6, 78.9), (-1.7, 77.6), (-2.3, 76.6)], [(-3.6, 74.4), (-3.1, 72.6), (-3.7, 71.0), (-2.9, 69.2)], [(-1.7, 77.6), (-.6, 78.4)], [(-3.1, 72.6), (-2.1, 72.0)]): fs(a, 4.2, col='#e2fdff', taper=(.1, .6))
        fs([(3.9, 73.4), (3.5, 71.9), (3.2, 70.0)], 3, both=True, col='#41708a')
    return go(cam, P, ('#2a5486', back), lips='#5f8aa0', liptone=.7, brow=dict(col='#4a6a80', w=7), lash=.4, wr=.5, blush=0, strokes=st, eyefx=lit_eye(P, '#6ff0ff', '#ffffff', dark='#1c4660'), skinshadow=(.48, .52, .72), rimcol='#d8fbff', rimk=.8)
@person
def broker():
    P = Person(skin='#c98f6a', sex=1., age=62, muscle=.3, weight=1., race=(.4, .1, .5), ideal=.2, shoulders=1., iris='#7a4a9a', gaze=(6, 2), face={'head/head-round': .8, 'neck/neck-double-incr': 1., 'cheek/cheek-volume-incr': .6, 'nose/nose-volume-incr': .4, 'mouth/mouth-scale-horiz-incr': .3, 'eyes/eye-bag-incr': .4}, expr={'mouth-open': .55, 'mouth-corner-puller': .7, 'eyebrows-up': .8, 'eye-opened-up': .3}, pose={'neck02': (0, -5, 10), 'head': (-3, -8, 16)})
    Hd = Head(P); ax = P.face_rot @ unit(V3(0, .10, 1)); h0 = P.hn((0, -.012, .812))[0]
    tb = [(.102, 0), (.120, .008), (.126, .026), (.116, .044), (.112, .050), (.118, .060), (.112, .080), (.094, .096), (.090, .100), (.090, .112), (.070, .126), (.02, .132)]; lathe('turban', tb, h0, ax, '#7d4bb8', 'cloth', up=P.face_rot @ V3(0, 1, 0), n=48, sy=1.14, crease=.4); lathe('tband', [(.119, .046), (.121, .050), (.119, .054)], h0, ax, GOLD, up=P.face_rot @ V3(0, 1, 0), n=48, sy=1.14)
    lathe('lampbase', [(.030, .130), (.034, .134), (.034, .142), (.028, .146)], h0, ax, BRASS, n=24); lathe('lamp', [(.024, .146), (.034, .168), (.034, .188), (.024, .208)], h0, ax, '#ffd27a', 'glow', n=20); lathe('lamptop', [(.030, .208), (.032, .212), (.016, .226), (.003, .238)], h0, ax, BRASS, n=24); [tube(f'cage{i}', [h0 + ax * .146 + frame(ax) @ V3(.026 * np.cos(t), .026 * np.sin(t), 0), h0 + ax * .178 + frame(ax) @ V3(.037 * np.cos(t), .037 * np.sin(t), 0), h0 + ax * .208 + frame(ax) @ V3(.026 * np.cos(t), .026 * np.sin(t), 0)], .0025, BRASS, 'metal', n=6) for i, t in enumerate(np.linspace(0, 6.283, 7)[:-1])]
    lathe('monocle', [(.0205, -.002), (.0225, .002), (.0205, .006), (.0185, .002), (.0205, -.002)], P.at(.0325, .7555, .007), P.face_rot @ V3(.15, -1, 0), GOLD, n=30); tube('chain', [P.at(.050, .748, .010), P.hn((.070, -.085, .70))[0], P.hn((.085, -.07, .64))[0], P.bn('spine01', (.09, -.10, .55))[0]], .0028, GOLD, 'metal', n=6)
    for sd in (-1, 1): Hd.lock([('f', sd * .003, -.146, .7065), ('f', sd * .020, -.150, .7065), ('f', sd * .040, -.142, .712), ('f', sd * .058, -.130, .728), ('f', sd * .062, -.126, .742)], .0075, '#4a3a44', prof=(.6, 1.2, 1, .7, .08))
    torso(P, 'robe', .018, '#c94f35', z=(.26, .60), seed=8, fold=.007, paint=lambda r, N, p: ((lambda q: (pal('#c94f35', GOLD, '#7d4bb8')[q], q))(np.where(np.abs(r[:, 0]) < .030, 2, np.where(np.abs(r[:, 0]) < .040, 1, np.where((np.hypot((r[:, 0] * 100 % 7) - 3.5, (r[:, 2] * 100 % 7) - 3.5) < 1.1) & (np.abs(r[:, 0]) > .05), 1, 0))))))
    for z, R_, y in ((.596, .125, 0), (.622, .108, 0)):  # stacked pleated ruff
        v, uv = [], []
        for i in range(120):
            a = i / 120 * 6.2832
            for t in np.linspace(0, 1, 6): r_ = .070 + (R_ - .035) * t; v.append((r_ * np.sin(a), .004 - r_ * .95 * np.cos(a), z + .012 * np.sin(a * 24) * t - .010 * t)); uv.append((a, t, 0))
        mesh(f'ruff{z}', P.bn('spine01', np.array(v)), grid_faces(120, 6, True), '#efe3cc', ref=uv, solid=.003, crease=.7, line=.7)
    cam = cam_(P, .64, az=20, el=-4, dz=.000)
    def back(b):
        g = np.random.default_rng(6); b.fill([(-10, -10), (910, -10), (910, 1110), (-10, 1110)], '#6b5a86', 0, close=True)
        for i in range(4): t = np.linspace(-20, 920, 40); b.C.stroke(np.c_[t, 120 + i * 190 + 60 * np.sin(t / 200 + i)], 2.4, b.ink, smooth=False)
        for i in range(4):
            for x in np.arange(40 + 60 * (i % 2), 900, 165): y = 120 + i * 190 + 60 * np.sin(x / 200 + i); r = 26 + i * 5; b.line([(x, y), (x, y + 24)], 2, 1); b.disc(x, y + 24 + r, r, ['#ffd27a', '#f2a24e', '#f7e2a8'][g.integers(3)], 2.2, ry=r * 1.15)
        b.fill([(-10, 1110), (-10, 860), (910, 860), (910, 1110)], '#4a3f63', 2.4)
    return go(cam, P, ('#6b5a86', back), lips='#a0483f', liptone=.7, brow=dict(col='#4a3a44', w=13, arch=.35), lash=.4, wr=.55, blush=.7, rimcol='#ffd98a', rimk=.8)
@person
def keeper():
    P = Person(skin='#5d3b2e', sex=0., age=76, muscle=.4, weight=.30, race=(.1, .9, 0), ideal=.7, shoulders=.88, iris='#cfd8dc', gaze=(-2, -4), face={'cheek/cheek-bones-incr': .7, 'head/head-oval': .4, 'eyes/eye-scale-incr': .5, 'neck/neck-scale-vert-incr': .4}, expr={'eyebrows-left-inner-up': .6, 'eyebrows-right-inner-up': .6, 'mouth-corner-puller': .15, 'mouth-compression': .2}, pose={'neck02': (0, 0, -8), 'head': (7, 4, -14)})
    Hd = Head(P); g = np.random.default_rng(3); hc = ['#e6dfd2', '#cbc2b6', '#f3ecdf']; crop(P, Hd, '#d5ccbf', .006, up=.004)
    for sd in (-1, 1):  # ropes of white braid, looped and hanging in front
        for k_, (a1, L) in enumerate(((72, .20), (92, .24), (112, .22))):
            pts = [Hd.at(sd * 8, 42 + k_ * 12, .008), Hd.at(sd * 40, 40 + k_ * 4, .020), Hd.at(sd * a1, 10, .024)]; o = Hd.dir(sd * a1, 0); pts += [pts[-1] + V3(0, -.018, -L * .5) + o * .012, pts[-1] + V3(-sd * .010, -.035, -L) + o * .010]; q = P.hp(spline(pts, 9))
            for i in range(0, len(q) - 1, 2): ball(f'bd{sd}{k_}{i}', q[i], .0118, hc[(i // 2) % 2], 'hair', sc=(1, .9, 1.15), n=10, line=.8, grp=f'bd{sd}{k_}{(i // 2) % 2}')
            lathe(f'cuff{sd}{k_}', [(.0125, -.008), (.0135, 0), (.0125, .008)], q[-3], q[-1] - q[-5], [TEAL, GOLD, VIO][k_])
    lathe('disc', [(.030, -.002), (.032, .002), (.020, .004), (.004, .005)], P.at(0, .806, .010), P.face_rot @ V3(0, -1, .35), GOLD, n=30); ball('stone', P.at(0, .806, .015), .010, VIO, 'glass', sc=(1, .6, 1))
    strap(P, Hd, 33, .012, .008, GOLD, 'metal', tilt=20)
    torso(P, 'robe', .014, '#e4d8c0', z=(.26, .605), seed=7, fold=.008, paint=lambda r, N, p: ((lambda q: (pal('#e4d8c0', VIO, GOLD)[q], q))(np.where(np.abs(r[:, 0]) < .022, 1, np.where(np.abs(r[:, 0]) < .028, 2, 0)))))
    necklace(P, .585, .10, .12, [VIO, GOLD, '#8a7fa0'], n=17, r=.009, drop=.07, a0=-100, a1=100)
    cam = cam_(P, .58, az=-22, el=0, dz=-.045)
    def back(b):
        g = np.random.default_rng(8)
        for i in range(6):
            for j in range(5): x, y = j * 200 - 60 + (i % 2) * 90, i * 190 - 30; b.fill([(x, y), (x + 192, y + 3), (x + 190, y + 182), (x + 2, y + 180)], ['#a99fb4', '#b5abbd', '#9f95ab'][g.integers(3)], 2.2, close=True); [b.line([(x + 22, y + 28 + r * 22), (x + 22 + g.uniform(60, 145), y + 28 + r * 22 + g.uniform(-2, 2))], 2.6, .55, taper=(.1, .1), prof=[1, .3, 1, .4, 1, .2, 1, .5, 1, .3, 1]) for r in range(7)]
        b.disc(735, 330, 120, '#f3dfae', 0); b.disc(735, 330, 74, '#fbf0cf', 0); b.fill([(700, 380), (712, 318), (735, 270), (758, 318), (770, 380)], '#ffd27a', 2.2, close=True); b.fill([(670, 380), (800, 380), (780, 430), (690, 430)], '#7a6a5a', 2.4, close=True)
    def st(C, fs, pr, k):
        for j in range(5): fs([((j - 2) * .42, 67.0), ((j - 2) * .42, 65.4 + abs(j - 2) * .25)], 3.6, col='#d8c9f0', taper=(.1, .3))
        [C.dot(*pr(P.at(sd * (.045 + i * .0055), .744 - i * .004)[None])[0][0], 3.6 * k, '#d8c9f0') for sd in (-1, 1) for i in range(3)]
    return go(cam, P, ('#a99fb4', back), lips='#6d3a38', liptone=.6, brow=dict(col='#cfc6ba', w=9), lash=.6, wr=1., blush=.1, strokes=st, rimcol='#ffe2a8', rimk=.7)
@person
def comms():
    P = Person(skin='#3a3540', sex=.5, age=30, muscle=.5, weight=.4, shoulders=.95, pose={'neck02': (0, 0, 5), 'head': (3, 0, 8)})
    c = P.hn((0, -.015, .772))[0]; R0 = P.face_rot; ball('helm', c, .132, '#8d95a0', 'metal', sc=(.90, 1.02, 1.10), M=R0, n=44)
    v = [[c + R0 @ (V3(np.sin(t) * np.cos(e), -np.cos(t) * np.cos(e) * 1.04, np.sin(e) * 1.08) * .1365 * V3(.92, 1, 1)) for t in np.radians(np.linspace(-66, 66, 34))] for e in np.radians(np.linspace(-34, 30, 16))]
    def vp(r, N, p): x, y = r[:, 0], r[:, 1]; w = .5 + .22 * np.sin(x * 34) * np.exp(-((x - .5) / .22) ** 2) + .05 * np.sin(x * 90); q = np.where(np.abs(y - w) < .035, 1, np.where((np.floor(y * 34) % 5 == 0), 2, 0)); q = np.where((x < .03) | (x > .97) | (y < .05) | (y > .95), 3, q); return pal('#1d4458', '#8ff0ff', '#27586f', '#c94f35')[q], np.where(q == 3, 3, np.where(q == 1, 1, 0))
    g_ = np.array(v); uv = np.array([(i / 33, j / 15, 0) for j in range(16) for i in range(34)]); mesh('visor', g_.reshape(-1, 3), grid_faces(16, 34), '#1d4458', 'glass', ref=uv, solid=.006, paint=vp)
    for sd in (-1, 1): lathe(f'pod{sd}', [(.036, -.01), (.040, 0), (.040, .016), (.030, .022), (.012, .024)], c + R0 @ V3(sd * .112, .0, -.010), R0 @ V3(sd, 0, 0), '#c94f35', n=30)
    tube('ant', [c + R0 @ V3(.130, 0, .01), c + R0 @ V3(.138, .01, .12), c + R0 @ V3(.150, .02, .215)], .0045, '#4a4550', 'metal', n=8); ball('tip', c + R0 @ V3(.150, .02, .220), .010, '#8ff0ff', 'glow', n=14); tube('snorkel', [c + R0 @ V3(-.05, -.115, -.095), c + R0 @ V3(-.07, -.12, -.15), c + R0 @ V3(-.11, -.06, -.21), c + R0 @ V3(-.13, .02, -.24)], .015, '#5a5661', n=10); tube('snorkel2', [c + R0 @ V3(.05, -.115, -.095), c + R0 @ V3(.07, -.12, -.15), c + R0 @ V3(.11, -.06, -.21), c + R0 @ V3(.13, .02, -.24)], .015, '#5a5661', n=10)
    lathe('mouth', [(.034, -.01), (.036, .012), (.028, .020), (.024, .014)], c + R0 @ V3(0, -.112, -.088), R0 @ V3(0, -1, -.35), '#5a5661', n=24)
    lathe('neckring', [(.095, -.012), (.112, -.012), (.116, 0), (.112, .012), (.095, .012)], P.bn('neck01', (0, 0, .610))[0], V3(0, -.12, 1), '#c94f35', n=40); torso(P, 'suit', .020, '#b9ac90', z=(.26, .61), seed=5, fold=.009, paint=lambda r, N, p: ((lambda q: (pal('#b9ac90', '#6d6a72')[q], q))((np.abs(np.abs(r[:, 0]) - .085) < .014).astype(int))))
    cam = cam_(P, .60, az=20, el=-3, dz=-.010)
    def back(b):
        for i in range(9): b.disc(640, 300, 860 - i * 96, ['#d9a070', '#e6b482'][i % 2], 2.2)
        b.fill([(600, 1110), (632, 330), (648, 330), (690, 1110)], '#7a4f42', 2.4, close=True); [b.line([(612 + i * 2, 1000 - i * 110), (672 - i * 3, 930 - i * 110)], 3, 1) for i in range(6)]; b.disc(640, 300, 34, '#c94f35', 2.4); b.fill([(-10, 1110), (-10, 900), (300, 850), (600, 910), (910, 860), (910, 1110)], '#b9784f', 2.4)
    return go(cam, P, ('#d9a070', back), face=False, rimcol='#ffe0b0')
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; out = next((x.split('=')[1] for x in sys.argv if x.startswith('--out=')), os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/portraits')))
    for n in (list(CASTFN) if a == ['all'] else a): t = time.time(); reset(); im = CASTFN[n](); save(f'{out}/{n}.' + ('png' if DRAFT else 'webp'), im, (675, 825) if DRAFT else (900, 1100)); print(n, round(time.time() - t, 1), 's', flush=True)
