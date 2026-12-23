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
def torso(P, name, off, col, field=None, z=(.26, .62), arm=.60, fold=.006, seed=0, **k): return shell(P, name, lambda n: AND(z[1] - n[:, 2], n[:, 2] - z[0], arm - np.abs(n[:, 0]), *( [field(n)] if field else [])), off, col, disp=folds(fold, seed=seed), solid=k.pop('solid', .006), **k)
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
    shell(P, 'coat', lambda n: AND(.625 - n[:, 2], n[:, 2] - .28, .60 - np.abs(n[:, 0]), OR(np.abs(n[:, 0]) - .028 - (n[:, 2] - .40) * .22, n[:, 1] + .02)), lambda n: .018 + .008 * ss(.12, .17, np.abs(n[:, 0])), BLUE, paint=coat, solid=.008, disp=folds(.007))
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
    torso(P, 'robe', .016, '#8d4a33', z=(.26, .60), seed=2, fold=.008); cape(P, SAND, seed=8, grow=.020); cowl(P, TEAL, seed=5, grow=.036)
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
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; out = next((x.split('=')[1] for x in sys.argv if x.startswith('--out=')), os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/portraits')))
    for n in (list(CASTFN) if a == ['all'] else a): t = time.time(); reset(); im = CASTFN[n](); save(f'{out}/{n}.' + ('png' if DRAFT else 'webp'), im, (675, 825) if DRAFT else (900, 1100)); print(n, round(time.time() - t, 1), 's', flush=True)
