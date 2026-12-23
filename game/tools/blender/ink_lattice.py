"""The Lattice: grown machines. Ribs, scales, roots, and always one open eye.  python ink_lattice.py name...|all"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ink_grown import *
class K: pass
def start():
    reset(3); k = K(); k.v = [P(f'v{i}', c) for i, c in enumerate(('#58b09c', '#4fa593', '#64bba6'))]; k.d = P('deep', '#1f5a55'); k.d2 = P('deep2', '#2a6d66'); k.b = P('bone', '#e8dcc0'); k.b2 = P('bone2', '#e2d4b4')
    k.g = E('light', '#b6ff8a'); k.k = P('ink', '#1a1117'); k.w = P('white', '#f6eeda'); k.s = E('shine', '#ffffff'); return k

def e_lattice_fighter():
    """A winged seed: one eye, two forward tines, two leaf wings."""
    k = start()
    grow([(0, .62, 0, .02), (0, .4, .02, .3, .2), (0, 0, .04, .4, .3), (0, -.45, .02, .2, .17), (0, -1.05, 0, .03)], k.v[0], 14, 4, ridge=.35)
    oculus((0, .1, .16), .31, k, lid=k.v[2])
    for s in (1, -1):
        with part(s): grow([(.2, .05, 0, .17), (.66, .32, .02, .18), (.72, .85, .02, .13), (.36, 1.22, 0, .015)], k.b, 8, 5, ridge=.4)
        with part(s) as w:
            leaf([(.22, -.05, .04, .1), (.6, -.28, .1, .27), (.98, -.62, .08, .2), (1.2, -1.02, .02, .01)], k.v[1], .35)
            leaf([(.14, -.3, 0, .06), (.36, -.66, .02, .15), (.46, -1.15, 0, .01)], k.d, .35)
        flap('w', w, (s * .2, 0, 0), s)
    engine_at(0, -1, 0, .09); gun_at(0, 1.15, 0); export('e_lattice_fighter', 4000)

def e_lattice_diver():
    """A flying backbone: needle skull and swept rib blades."""
    k = start()
    grow([(0, 1.75, 0, .01), (0, 1.2, 0, .12), (0, .72, .02, .23, .18), (0, .36, .02, .18, .14)], k.b, 10, 4, ridge=.5)
    oculus((0, .62, .1), .19, k, lid=k.b2, seg=16, ring=False)
    grow([(0, .5, 0, .15), (0, -.4, .04, .15), (0, -1.1, .02, .1), (0, -1.75, 0, .01)], k.b2, 8, 4, seg=7, amp=.4)
    for s in (1, -1):
        for i in range(4):
            with part(s) as w:
                y = .3 - i * .42; L = (.56, .6, .5, .34)[i]
                leaf([(.06, y, .04, .07), (L * .6, y - .08, .1, .15), (L, y - .36, .06, .11), (L * 1.04, y - .7, 0, .005)], k.v[1 + i % 2] if i % 2 == 0 else k.d2, .4, n=4)
            flap(f'r{i}', w, (s * .06, y, 0), s)
    engine_at(0, -1.7, 0, .05); gun_at(0, 1.7, 0); export('e_lattice_diver', 3500)

def e_lattice_gunner():
    """A bough bent like a bow, carrying two pitcher-plant guns."""
    k = start()
    grow([(-1.15, .0, 0, .13), (-.8, -.46, .06, .18), (0, -.6, .1, .26), (.8, -.46, .06, .18), (1.15, .0, 0, .13)], k.d2, 10, 5, ridge=.3)
    grow([(0, .42, .1, .02), (0, .2, .14, .3, .2), (0, -.3, .16, .42, .32), (0, -.8, .1, .2, .16), (0, -1.25, .04, .02)], k.v[0], 14, 4, ridge=.3)
    oculus((0, -.22, .26), .33, k, (0, .35, 1), lid=k.b)
    for s in (1, -1):
        with part(s) as w:
            grow([(1.12, -.85, 0, .02), (1.2, -.5, .0, .16), (1.22, -.05, .02, .31), (1.16, .38, .06, .22), (1.14, .55, .1, .24)], k.v[1], 14, 4)
            with part(1, at(1.13, .62, .14, rx=-52)): lathe([(.2, -.16), (.27, -.06), (.42, .06), (.43, .1), (.36, .1), (.27, .03)], k.b, seg=20, sc=(1, 1.1, 1)); lathe([(.29, .03), (.001, .0)], k.k, seg=20, sc=(1, 1.1, 1)); cap((0, 0, -.02), .13, 0, 90, k.g, seg=12, nv=3)
            for x in (1.02, 1.2, 1.38): grow([(x, -.42, .1 + .1 * (x < 1.3), .015), (x + .01 + (x - 1.2) * .3, -.05, .33 - abs(x - 1.2) * .5, .035), (x - .02, .3, .26 - abs(x - 1.15) * .5, .015)], k.b2, 5, 3)
        flap('g', w, (s * 1.0, 0, 0), s)
        with part(s): leaf([(.22, -.8, .06, .06), (.5, -1.05, .1, .15), (.66, -1.5, .02, .01)], k.d, .35)
        gun_at(s * 1.13, .9, .14, sym=False)
    engine_at(0, -1.15, 0, .09); export('e_lattice_gunner', 4000)

def e_lattice_heavy():
    """An armoured bud: rows of thick scales closed over one eye, four bone claws."""
    k = start(); A, B, H = 1.0, 1.15, .72; sf = lambda x, y: H * math.sqrt(max(.02, 1 - (x / A) ** 2 - ((y + .1) / B) ** 2))
    grow([(0, .95, 0, .3, .2), (0, .55, .02, .74, .42), (0, -.1, .02, .92, .62), (0, -.8, .02, .7, .42), (0, -1.15, 0, .3, .15)], k.d, 16, 4)
    for r, (y, n, sp, W_, L) in enumerate([(-.5, 4, .46, .27, .72), (-.18, 5, .41, .27, .68), (.14, 4, .44, .27, .66), (.42, 3, .5, .26, .6)]):
        for i in range(n):
            x = (i - (n - 1) / 2) * sp; y0 = y - abs(x) * .12; ty = y0 - L; q = lambda t, l: (x * (1 + .12 * t), y0 - L * t, sf(x, y0 - L * t * .75) * (1 - .1 * t) + l)
            leaf([(*q(0, .0), W_ * .6), (*q(.35, .1), W_ * 1.05), (*q(.72, .15), W_ * .85), (*q(1, .1), .01)], k.v[(i + r * 2) % 3], .28, roll=x * 40, n=3)
    oculus((0, .56, .24), .36, k, (0, .6, 1), lid=k.b)
    for s in (1, -1):
        with part(s) as w:
            grow([(.5, .55, .02, .2), (.8, .85, .06, .19), (.74, 1.2, .04, .13), (.46, 1.38, .02, .015)], k.b, 9, 4, ridge=.35)
            grow([(.8, -.1, -.05, .18), (1.2, .08, -.02, .18), (1.32, .5, -.02, .13), (1.16, .86, -.02, .015)], k.b2, 9, 4, ridge=.35)
        flap('claw', w, (s * .5, .3, 0), s)
        engine_at(s * .35, -1.15, 0, .11, sym=False)
    gun_at(.46, 1.38, .05); export('e_lattice_heavy', 4000)

def e_lattice_carrier():
    """A flying rib cage full of lit eggs."""
    k = start()
    grow([(0, 1.75, 0, .02), (0, 1.4, .04, .24, .18), (0, .98, .08, .36, .28), (0, .6, .1, .2, .2)], k.b, 12, 4, ridge=.4)
    grow([(0, .7, .34, .14), (0, 0, .48, .16), (0, -.8, .42, .14), (0, -1.5, .14, .11), (0, -2.1, 0, .015)], k.b2, 7, 2, seg=11, amp=.35)
    grow([(0, .75, -.2, .2, .1), (0, .2, -.24, .62, .14), (0, -.6, -.24, .62, .14), (0, -1.3, -.16, .3, .12), (0, -1.6, -.1, .05)], k.d, 12, 3)
    for y, x, r in [(.2, .33, .26), (-.42, .35, .29), (-1.0, .24, .21)]:
        for s in (1, -1): cap((x * s, y, .0), r, 0, 110, k.g, seg=12, nv=5)
    for s in (1, -1):
        lens((.21 * s, 1.1, .2), .17, k.g, 26, 62, (s * .5, .35, 1), dark=k.k)
        for i in range(4):
            y = .5 - i * .56; W_ = (.82, 1.06, 1.02, .72)[i]
            with part(s) as w: grow([(.05, y, .44 - .02 * i, .11), (W_ * .55, y + .03, .44, .14), (W_, y + .14, .1, .13), (W_ * .92, y + .3, -.2, .06), (W_ * .7, y + .38, -.3, .012)], k.v[i % 3], 7, 3, ridge=.3)
            flap(f'r{i}', w, (0, y, .44), s)
        with part(s) as w: leaf([(.08, -1.35, .1, .08), (.36, -1.62, .1, .2), (.62, -2.0, .04, .14), (.7, -2.35, 0, .01)], k.d2, .35)
        flap('t', w, (s * .06, -1.4, .1), s)
        with part(s): grow([(.2, 1.3, 0, .1), (.5, 1.5, .02, .1), (.48, 1.85, 0, .07), (.28, 2.08, 0, .012)], k.b2, 7, 4)
    engine_at(.0, -1.95, 0, .1); gun_at(.28, 2.05, 0); export('e_lattice_carrier', 5500)

def turret_lattice():
    """An eye in a cup of thorns, looking down its own barrel."""
    k = start()
    with part() as w:
        for i in range(7):
            with part(1, at(rz=i * 360 / 7 + 180 / 7)): leaf([(0, .3, .0, .16), (0, .62, .14, .23), (.06, .95, .2, .15), (.22, 1.25, .1, .01)], k.v[i % 3] if i % 2 else k.d2, .35, n=4)
    spin('thorns', w, (0, 0, 0))
    lathe([(.68, 0), (.66, .22), (.5, .34), (.001, .36)], k.d, seg=20)
    grow([(0, .3, .42, .26), (0, .8, .44, .2), (0, 1.3, .44, .17), (0, 1.5, .44, .22), (0, 1.56, .44, .22)], k.b, 12, 3); cyl((0, 1.57, .44), .15, .02, k.k, 'Y', seg=14, bevel=0); cap((0, 1.56, .44), .09, 0, 90, k.g, (0, 1, 0), 10, 2)
    oculus((0, -.02, .42), .5, k, (0, .25, 1), lid=k.b)
    gun_at(0, 1.6, .44); export('turret_lattice', 3500)

def root(pts, mat, tips, k, sides=9, ridge=.3):
    """A tapering root with side shoots: tips = [(index of the parent point, dx, dy, dz, r)]."""
    grow(pts, mat, sides, 5, ridge=ridge)
    for i, dx, dy, dz, r in tips:
        x, y, z = pts[i][:3]; grow([(x, y, z, r * .9), (x + dx * .45, y + dy * .6, z + dz * .5, r * .8), (x + dx, y + dy, z + dz, .012)], mat, 7, 4, ridge=ridge)

def boss_3():
    """The Lattice Heart: a grown engine shaped like a heart, arteries behind, ribs before, one vast eye."""
    k = start()
    # heart: two scaled lobes closing to a thorn
    grow([(0, 2.15, -.05, .02), (0, 1.75, 0, .22, .2), (0, 1.2, .0, .75, .34), (0, .5, -.02, 1.2, .42), (0, -.3, -.02, 1.3, .44), (0, -1.0, -.05, .9, .36), (0, -1.35, -.05, .3, .2)], k.d, 20, 4)
    for s in (1, -1):
        with part(s):
            grow([(.35, 1.4, .02, .1), (.95, .85, .06, .42, .3), (1.4, .1, .08, .56, .38), (1.3, -.7, .06, .5, .34), (.75, -1.2, .02, .3, .22), (.35, -1.3, 0, .06)], k.v[0], 14, 5, ridge=.12)
            grow([(.95, 1.05, .1, .2), (1.15, .5, .16, .6, .34), (1.2, -.2, .16, .74, .42), (1.0, -.9, .1, .52, .3), (.8, -1.25, .05, .2)], k.v[0], 16, 4)
            sf = lambda x, y: .16 + .44 * math.sqrt(max(.03, 1 - ((x - 1.17) / .8) ** 2 - ((y + .15) / 1.3) ** 2))
            for r, (y, xs, W_, L) in enumerate([(-.62, (.86, 1.3, 1.7), .3, .85), (-.2, (1.1, 1.52), .31, .8), (.2, (1.3, 1.74), .29, .78)]):
                for i, x in enumerate(xs):
                    y0 = y - (x - 1.17) ** 2 * .3; q = lambda t, l: (x + (x - 1.0) * .22 * t, y0 - L * t, sf(x, y0 - L * t * .7) * (1 - .1 * t) + l)
                    leaf([(*q(0, .0), W_ * .6), (*q(.35, .1), W_ * 1.05), (*q(.72, .14), W_ * .85), (*q(1, .06), .01)], (k.v[1], k.d2, k.v[2])[(i + r) % 3], .28, roll=(x - 1.17) * 45, n=3)
    # arteries
    root([(0, -1.0, .05, .36), (.05, -1.75, .14, .3), (-.08, -2.4, .08, .22), (.1, -3.15, 0, .012)], k.v[1], [(1, .5, -.75, 0, .17), (1, -.48, -.95, 0, .16)], k)
    for s in (1, -1):
        with part(s) as w:
            root([(.55, -1.0, .02, .32), (1.0, -1.75, .1, .27), (1.0, -2.4, .06, .2), (1.4, -3.05, 0, .012)], k.v[2], [(1, .68, -.5, -.03, .17), (2, -.38, -.7, 0, .12)], k)
        flap('a', w, (s * .5, -1, 0), s)
        with part(s) as w: root([(1.15, -.8, -.08, .29), (1.85, -1.35, 0, .25), (2.25, -1.9, 0, .17), (2.35, -2.6, 0, .012)], k.d2, [(1, .85, -.15, 0, .16), (2, .6, -.35, 0, .1)], k)
        flap('b', w, (s * 1.1, -.8, 0), s)
        # cut vessels: lit mouths between the roots
        with part(s, at(.42, -1.42, .3, rx=30)): lathe([(.17, -.4), (.18, .1), (.27, .24), (.25, .29), (.16, .22)], k.b, seg=16); lathe([(.19, .2), (.001, .2)], k.k, seg=16); cap((0, 0, .17), .1, 0, 90, k.g, seg=10, nv=2)
        # great ribs reaching round the prow
        for i, (x, y, X, Y, tx, ty, r) in enumerate([(1.0, 1.0, 1.2, 1.75, .5, 2.55, .19), (1.45, .4, 1.95, 1.5, 1.2, 2.75, .22), (1.7, -.3, 2.6, .9, 2.0, 2.6, .22)]):
            with part(s) as w: grow([(x, y, -.12, r * .9), ((x + X) / 2 + .15, (y + Y) / 2 - .25, .02, r * 1.1), (X, Y, .04, r), ((X + tx) / 2 + .08, (Y + ty) / 2 + .1, .02, r * .7), (tx, ty, 0, .012)], (k.b, k.b2)[i % 2], 9, 5, ridge=.35)
            flap(f'r{i}', w, (s * x, y, 0), s)
        gun_at(s * .5, 2.5, 0, sym=False)
    # socket, turning crown of teeth, lids, eye
    with part(1, at(0, -.12, -.03, s=1.2)):
        lathe([(1.22, .2), (1.2, .42), (1.05, .55), (.86, .55), (.8, .3)], k.d2, seg=40)
        with part() as w:
            for i in range(12):
                with part(1, at(rz=i * 30)): leaf([(0, .84, .6, .1), (0, 1.02, .68, .17), (0, 1.22, .58, .15), (0, 1.44, .44, .012)], (k.b, k.b2)[i % 2], .4, n=4)
        spin('crown', w, (0, -.12, .5))
        O = (0, 0, .3); a = almond(64, 47, .4); d = (0, .1, 1)
        cap(O, .82, 0, 90, k.w, d, 40, 5); cap(O, .835, 0, 47, k.d, d, 40, 3)
        with part() as w:
            for i in range(16):
                with part(1, at(rz=i * 22.5)): leaf([(0, .1, 1.17, .03), (0, .3, 1.125, .075), (0, .54, .98, .035)], k.g, .15, n=3)
        spin('iris', w, (0, -.12, .5))
        cap(O, .9, 0, almond(10, 38, .3), k.k, d, 24, 3)
        cap(O, 1.0, a, lambda p: a(p) - 4, k.k, d, 48, 1); cap(O, 1.0, a, lambda p: a(p) + 13, k.b, d, 48, 3); cap(O, 1.05, lambda p: a(p) + 11, 92, k.v[0], d, 48, 4)
    # prow: a small second face
    with part(1, at(0, .28, -.02)):
        grow([(0, 1.0, .3, .1), (0, 1.35, .36, .26, .16), (0, 1.8, .22, .16, .12), (0, 2.55, 0, .012)], k.b, 10, 5, ridge=.4)
        for s in (1, -1): lens((.17 * s, 1.36, .32), .17, k.g, 22, 60, (s * .6, .2, 1), rz=-15, dark=k.k); lens((.36 * s, 1.12, .24), .13, k.g, 22, 60, (s * .6, .2, 1), rz=-15, dark=k.k)
    engine_at(.5, -1.7, 0, .2); gun_at(0, 2.8, 0); gun_at(1.2, 2.7, 0); export('boss_3', 26000)

def cap_cantor():
    """A gravity engine: a torc of vertebrae round a black sun, organ pipes behind it."""
    k = start(); n = 15; R_ = 1.35
    # the torc, open at the front
    P_ = [(math.sin(a) * R_, -math.cos(a) * R_ , .0, .2 + .08 * math.cos(a / 2)) for a in [math.radians(-152 + i * 304 / 16) for i in range(17)]]
    grow(P_, k.d, 10, 2)
    for i in range(n):
        a = -150 + i * 300 / (n - 1); big = 1 - abs(a) / 150 * .3
        with part(1, at(rz=180 + a)):
            leaf([(0, 1.05, .2, .1), (0, 1.25, .36 * big, .24 * big), (0, 1.52, .34 * big, .29 * big), (0, 1.8, .16, .2 * big), (0, 2.08, .04, .01)], (k.b, k.v[0])[i % 2], .3, n=4)
    for s in (1, -1):
        with part(s) as w: grow([(.68, 1.1, .02, .24), (.5, 1.45, .04, .22), (.62, 1.9, .03, .15), (.42, 2.3, 0, .012)], k.b, 10, 5, ridge=.4); grow([(.95, .95, .0, .16), (1.15, 1.35, .02, .15), (1.1, 1.75, 0, .012)], k.b2, 8, 5, ridge=.4)
        flap('h', w, (s * .7, 1.1, 0), s)
        gun_at(s * .42, 2.25, 0, sym=False)
        with part(s) as w: root([(1.2, -.7, -.05, .2), (1.75, -.95, 0, .18), (2.05, -1.4, 0, .11), (2.0, -1.95, 0, .012)], k.d2, [(1, .55, .05, 0, .12), (2, .4, -.25, 0, .07)], k)
        flap('b', w, (s * 1.2, -.7, 0), s)
        with part(s) as w: root([(1.3, .2, -.05, .17), (1.85, .15, 0, .15), (2.15, .5, 0, .1), (2.1, 1.0, 0, .012)], k.d2, [(1, .5, -.3, 0, .1)], k)
        flap('c', w, (s * 1.2, .2, 0), s)
    # organ pipes: grown reeds with dark mouths
    for i, (x, L, r) in enumerate([(0, 1.15, .22), (.4, .95, .19), (.76, .68, .16)]):
        for s in ((1, -1) if x else (1,)):
            with part(s):
                y0 = -1.25 + x * .2; y1 = y0 - L; grow([(x, y0, .0, r * .8), (x * 1.08, (y0 + y1) / 2, .14, r), (x * 1.15, y1, .2, r * .8)], k.v[i], 12, 4, seg=5, amp=.2)
                with part(1, at(x * 1.15, y1, .2, rx=48)): lathe([(r * .8, -.12), (r * 1.4, .12), (r * 1.25, .17), (r * .9, .08)], k.b, seg=16); lathe([(r * 1.05, .09), (.001, .07)], k.k, seg=16)
    # the void
    cap((0, 0, -.1), .88, 0, 100, k.k, seg=32, nv=8, sc=(1, 1, .3))
    lathe([(.79, .06), (.85, .12), (.93, .08)], k.g, seg=40)
    with part() as w:
        for i in range(3):
            with part(1, at(rz=i * 120)): leaf([(math.cos(t) * r, math.sin(t) * r, .5 - r * .42 + .05, h) for t, r, h in [(0, .1, .01), (.7, .25, .035), (1.4, .42, .05), (2.1, .58, .04), (2.7, .68, .005)]], k.g, 0, n=5)
    spin('void', w, (0, 0, .4))
    with part() as w:
        lathe([(.92, .08), (.96, .24), (1.1, .24), (1.14, .05)], k.v[2], seg=40)
        for i in range(9):
            with part(1, at(rz=i * 40)): leaf([(0, 1.08, .24, .13), (0, .9, .32, .11), (0, .62, .3, .008)], k.v[1], .4, n=4)
    spin('teeth', w, (0, 0, .15))
    oculus((0, -1.35, .3), .32, k, (0, .3, 1), lid=k.b)
    engine_at(.5, -1.6, -.05, .14); gun_at(0, .7, .1); export('cap_cantor', 14000)

def cap_loom():
    """Eight hands, one pattern: a weaver whose belly is a spool of light."""
    k = start()
    # the spool
    grow([(0, -.45, .1, .18), (0, -.7, .12, .52, .4), (0, -.78, .12, .54, .42)], k.b, 18, 2); grow([(0, -2.0, .1, .46, .34), (0, -2.08, .1, .48, .36), (0, -2.3, .08, .2, .16), (0, -2.75, 0, .012)], k.b, 18, 2)
    n = 8
    for i in range(n): t = i / n; y = -.8 - 1.2 * t; bulge = .4 + .24 * math.sin((t + .06) * math.pi); grow([(0, y, .1, bulge * .9, bulge * .72), (0, y - .075, .1, bulge * 1.06, bulge * .85), (0, y - .15, .1, bulge * .9, bulge * .72)], (k.d, k.g)[i % 2], 18, 1)
    # body and mask
    grow([(0, .75, .06, .2, .14), (0, .4, .08, .62, .3), (0, -.05, .08, .78, .36), (0, -.5, .06, .4, .26)], k.d, 16, 4)
    for s in (1, -1):
        with part(s): leaf([(.2, .3, .36, .1), (.5, .12, .42, .27), (.92, -.1, .3, .3), (1.3, -.42, .08, .01)], k.v[1], .3); leaf([(.12, .02, .42, .08), (.32, -.3, .46, .22), (.6, -.72, .34, .2), (.78, -1.15, .1, .01)], k.v[2], .3)
    grow([(0, .3, .3, .2, .1), (0, .62, .26, .46, .24), (0, 1.0, .2, .4, .22), (0, 1.4, .1, .16, .12), (0, 1.75, .02, .012)], k.b, 14, 4, ridge=.35)
    for s in (1, -1): lens((.24 * s, 1.0, .18), .24, k.g, 20, 62, (s * .5, .3, 1), rz=-25, dark=k.k); lens((.38 * s, .66, .2), .17, k.g, 22, 60, (s * .55, .1, 1), rz=-25, dark=k.k)
    oculus((0, .62, .34), .24, k, (0, .25, 1), lid=k.v[0], seg=20)
    # the wheel
    with part() as w:
        lathe([(.56, .42), (.58, .58), (.46, .62), (.42, .5)], k.b2, seg=24)
        for i in range(4):
            with part(1, at(rz=i * 90)): leaf([(0, .02, .6, .07), (0, .25, .64, .12), (0, .75, .56, .01)], k.b, .4, n=3)
        lathe([(.43, .5), (.001, .5)], k.g, seg=20)
    [o.data.transform(Matrix.Translation((0, -.2, 0))) for o in w]; spin('wheel', w, (0, -.2, .5))
    # hands
    def hand(pts, tip, m, r):
        x, y, z = pts[-1]; grow([(*pts[0], r * 1.0), (*pts[1], r * 1.35), (*pts[2], r * .75)], m, 10, 5, ridge=.3)
        ex, ey, ez = pts[2]; grow([(ex, ey, ez, r * .95), (ex + (tip[0] - ex) * .35, ey + (tip[1] - ey) * .3, ez + .05, r * 1.0), (*tip, .012)], k.b, 9, 5, ridge=.4)
        cap((ex, ey, ez), r * 1.12, 0, 180, k.d2, seg=12, nv=6)
    A = {'f': [([(.4, .5, .05), (.95, .95, .2), (1.15, 1.55, .1)], (.5, 2.45, -.05)), ([(.6, .3, .03), (1.35, .55, .22), (1.95, 1.1, .1)], (1.6, 2.3, -.05))],
         'b': [([(.65, -.05, .03), (1.45, -.1, .22), (2.25, .15, .1)], (2.6, 1.25, -.05)), ([(.5, -.35, .03), (1.25, -.75, .2), (1.95, -1.15, .1)], (2.65, -.35, -.05))]}
    for s in (1, -1):
        for g, hs in A.items():
            with part(s) as w:
                for j, (pts, tip) in enumerate(hs): hand(pts, tip, k.v[j], .17)
                (p0, t0), (p1, t1) = hs
                for q in (.2, .55): c = [Vector(p0[2]).lerp(Vector(t0), q), Vector(p1[2]).lerp(Vector(t1), q)]; m = (c[0] + c[1]) / 2 - Vector((.1, .12, 0)); grow([(*c[0], .075), (*m, .075), (*c[1], .075)], k.g, 5, 4)
            flap(g, w, (s * .5, .2 if g == 'f' else -.2, 0), s)
        for x, y in ((.5, 2.4), (1.6, 2.25), (2.6, 1.2)): gun_at(s * x, y, 0, sym=False)
    engine_at(0, -2.5, 0, .16); export('cap_loom', 14000)

if __name__ == '__main__':
    ALL = [n for n in list(globals()) if n[:2] == 'e_' or n in ('turret_lattice', 'boss_3', 'cap_cantor', 'cap_loom')]
    for n in (ALL if 'all' in sys.argv else sys.argv[1:]): globals()[n]()
