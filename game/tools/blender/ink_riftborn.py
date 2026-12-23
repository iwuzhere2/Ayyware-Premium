"""The Riftborn: things that swim through torn space. Mantas, shells, jellies.  python ink_riftborn.py name...|all"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ink_grown import *
class K: pass
def start():
    reset(5); k = K(); k.v = [P(f'v{i}', c) for i, c in enumerate(('#7d4bb8', '#8a57c4', '#7343ac'))]; k.d = P('plum', '#43265f'); k.d2 = P('plum2', '#523072'); k.p = P('shell', '#eab7c4'); k.p2 = P('shell2', '#dfa3b6'); k.p3 = P('shell3', '#f3cdd2')
    k.l = E('light', '#e3b0ff'); k.k = P('ink', '#1a1117'); k.w = P('white', '#f8ead9'); k.s = E('shine', '#ffffff'); return k
def spiral(cx, cy, r, turns, mat, mat2, hand=1, z=0, end=90, seg=20, fat=.36):
    """Ammonite: a banded coil whose mouth points along `end` degrees. Returns the mouth (x, y, radius)."""
    N = int(turns * 12); P_ = []
    for i in range(N + 1):
        t = i / N; g = r * (.1 + .9 * t ** 1.35); a = math.radians(end - 90 * hand) - hand * (1 - t) * turns * math.tau; w = g * fat + .01
        P_.append((cx + math.cos(a) * (g - w) * 1.0, cy + math.sin(a) * (g - w), z + (1 - t) * r * .22, w))
    grow(P_, mat, 10, 1, seg=seg, amp=.16); return P_[-1]

def e_riftborn_fighter():
    """A small manta: two beating wings, two head-fins, a whip tail."""
    k = start()
    grow([(0, .72, 0, .1, .05), (0, .5, .02, .22, .12), (0, 0, .06, .3, .2), (0, -.5, .02, .16, .1), (0, -.75, 0, .06)], k.v[0], 12, 4, ridge=.4)
    grow([(0, -.6, 0, .1), (.07, -1.0, .02, .08), (-.06, -1.4, .02, .05), (.05, -1.8, 0, .006)], k.d, 6, 4)
    for s in (1, -1):
        with part(s): grow([(.14, .55, .02, .12), (.32, .82, .02, .12), (.24, 1.16, 0, .015)], k.p, 7, 4); lens((.17, .36, .1), .13, k.l, 24, 60, (.5, .2, 1), rz=-20, dark=k.d)
        with part(s) as w:
            def f(u, v, m=1): # u root->tip, v lead->trail
                x = .2 + u * 1.05; ld = .5 - .1 * u - .62 * u ** 2.4; tr = -.55 + .42 * u ** .7 - .72 * u ** 3; y = ld + (tr - ld) * v; return (x, y, .1 * math.sin(v * math.pi) * (1 - u) + .12 * u * (1 - u) * 2)
            sheet(f, 9, 6, k.v[1])
            sheet(lambda u, v: (lambda q: (q[0], q[1], q[2] + .03))(f(.1 + u * .72, .32 + .42 * v + .1 * u)), 6, 1, k.p)
            sheet(lambda u, v: (lambda q: (q[0], q[1], q[2] + .02))(f(u, .86 + .14 * v)), 9, 1, k.d)
        flap('w', w, (s * .2, 0, .03), s)
    engine_at(0, -.75, 0, .06); gun_at(.24, 1.0, 0); export('e_riftborn_fighter', 4000)

def e_riftborn_diver():
    """A living drill: a spire shell of nested cups flying point first, arms streaming behind."""
    k = start(); N = 7; r = lambda t: .03 + .34 * t ** .9; y = lambda t: 1.75 - 1.95 * t ** .92
    grow([(0, 2.0, 0, .004), (0, 1.6, 0, .05)], k.d, 8, 1)
    for i in range(N):
        a, b = i / N, (i + 1) / N; grow([(0, y(a) + .06, 0, r(a) * .7), (0, y(b), 0, r(b) * 1.12), (0, y(b) - .01, 0, r(b) * .7)], (k.p, k.p2, k.p3)[i % 3], 14, 1, ang=50)
    grow([(0, -.15, 0, .26), (0, -.4, .02, .3), (0, -.62, .02, .22), (0, -.85, 0, .05)], k.d, 12, 3)
    for s in (1, -1):
        lens((.14 * s, -.42, .13), .19, k.l, 22, 58, (s * .5, 0, 1), rz=20)
        for i, (x, L, o) in enumerate([(.1, 1.4, .1), (.24, 1.05, .46)]):
            with part(s) as w: grow([(x, -.6, 0, .12), (x + o * .7, -.6 - L * .35, .03, .13), (x + o * .45, -.6 - L * .7, .03, .09), (x + o * .95, -.6 - L, 0, .008)], k.v[i], 7, 4)
            flap(f't{i}', w, (x * s, -.6, 0), s)
    engine_at(0, -.8, 0, .07); gun_at(0, 1.9, 0); export('e_riftborn_diver', 3500)

def e_riftborn_gunner():
    """Two great ammonites yoked to one soft hooded body; the shell mouths are the guns."""
    k = start()
    grow([(-.8, -.25, 0, .16), (0, -.3, .06, .24), (.8, -.25, 0, .16)], k.d, 10, 5)
    grow([(0, .5, .02, .03), (0, .2, .08, .2, .14), (0, -.2, .12, .34, .26), (0, -.6, .08, .26, .18), (0, -.85, 0, .06)], k.v[0], 12, 4, ridge=.4)
    for s in (1, -1): lens((.12 * s, .06, .13), .17, k.l, 22, 62, (s * .55, .3, 1), rz=-15, dark=k.d)
    for s in (1, -1):
        with part(s) as w:
            x, y, z, r = spiral(1.12, -.1, .86, 1.75, k.p, k.p2, hand=1, end=90, seg=15, fat=.3)
            with part(1, at(x, y + .02, z, rx=-65)): lathe([(r * .85, -.14), (r * 1.0, .1), (r * 1.35, .3), (r * 1.2, .32), (r * .8, .16)], k.v[1], seg=18); lathe([(r * .95, .22), (.001, .2)], k.k, seg=18); cap((0, 0, .16), r * .5, 0, 90, k.l, seg=12, nv=4)
            cap((1.12, -.1, .02), .2, 0, 90, k.d, seg=10, nv=3)
        flap('s', w, (s * .4, 0, 0), s); gun_at(s * x, y + .4, z, sym=False)
        for i, (x0, L, o) in enumerate([(.14, .95, .3)]):
            with part(s) as w: grow([(x0, -.6, .02, .15), (x0 + o, -.7 - L * .4, .03, .15), (x0 + o * .6, -.7 - L * .75, .03, .1), (x0 + o * 1.2, -.7 - L, 0, .008)], k.v[2 - i], 7, 4)
            flap(f't{i}', w, (s * x0, -.7, 0), s)
    engine_at(0, -.85, 0, .08); export('e_riftborn_gunner', 4000)

def e_riftborn_heavy():
    """A jelly in armour: ribbed scallop bell over a slowly turning wheel of hooked arms."""
    k = start(); n = 12
    for i in range(n):
        with part(1, at(rz=i * 30)):
            leaf([(0, .22, .56, .055), (0, .5, .5, .13), (0, .82, .3, .225), (0, 1.02, .02, .25), (0, 1.1, -.06, .12)], (k.v[0], k.v[1])[i % 2], .3, n=3)
    lathe([(1.0, -.1), (.94, .06), (.7, .3), (.001, .4)], k.d, seg=24)
    lathe([(.36, .46), (.34, .6), (.22, .68), (.001, .7)], k.d, seg=20)
    lathe([(.27, .655), (.25, .72), (.16, .74), (.14, .7)], k.l, seg=20)
    with part() as w:
        for i in range(7):
            with part(1, at(rz=i * 360 / 7)): grow([(0, .7, -.14, .2, .1), (.05, 1.12, -.14, .19, .09), (.3, 1.42, -.14, .13, .08), (.68, 1.46, -.14, .01, .01)], (k.p, k.p2)[i % 2] if i < 6 else k.p3, 7, 4, ridge=.4)
    spin('arms', w, (0, 0, 0))
    engine_at(0, -.9, -.2, .14); gun_at(.4, 1.1, 0); export('e_riftborn_heavy', 4000)

def e_riftborn_carrier():
    """A long swimmer rowing with five pairs of side-lobes, grasping arms curled in front."""
    k = start()
    grow([(0, 1.35, .02, .12, .08), (0, 1.1, .06, .34, .2), (0, .6, .1, .4, .28), (0, -.4, .1, .42, .28), (0, -1.2, .06, .24, .18), (0, -1.75, 0, .06)], k.p, 14, 4, seg=8, amp=.14)
    for i in range(5):
        y = .72 - i * .46; W_ = (.92, 1.16, 1.2, 1.02, .68)[i]
        for s in (1, -1):
            with part(s) as w: leaf([(.2, y, .1 - i * .012, .13), (W_ * .5, y - .04, .14 - i * .012, .27), (W_ * .85, y - .18, .06 - i * .012, .24), (W_ * 1.06, y - .5, .0 - i * .01, .02)], k.v[i % 3], .3, roll=-12, n=4)
            flap(f'l{i}', w, (s * .25, y, .1), s)
    for s in (1, -1):
        with part(s) as w: leaf([(.06, -1.5, .04, .08), (.3, -1.85, .08, .17), (.56, -2.25, .02, .01)], k.d2, .35); leaf([(.02, -1.6, .06, .06), (.1, -2.05, .1, .13), (.16, -2.5, .02, .01)], k.v[1], .35)
        flap('t', w, (s * .05, -1.5, 0), s)
        with part(s):
            grow([(.25, .95, .1, .07), (.5, 1.12, .14, .06)], k.d, 7, 3); cap((.58, 1.16, .17), .17, 0, 180, k.d, seg=14, nv=8); lens((.58, 1.16, .17), .17, k.l, 26, 64, (.2, .3, 1), rz=-25)
            grow([(.12, 1.2, .02, .13), (.36, 1.55, .04, .12), (.32, 1.95, .02, .09), (.08, 2.0, 0, .06), (.06, 1.78, 0, .015)], k.d2, 9, 4, seg=9, amp=.3)
    engine_at(0, -1.7, 0, .12); gun_at(.2, 2.0, 0); export('e_riftborn_carrier', 5500)

def cap_choir():
    """A dead warship worn like a hermit's shell: hard slabs astern, a singing crowd of mouths pouring out of the broken bow."""
    k = start(); h = P('dead', '#d9cdb0'); h2 = P('dead2', '#cdbf9f'); nv = P('navy', '#3b4a6e'); st = M('steel', '#7d7780'); so = P('soot', '#3a3340'); go = P('gold', '#c79a45')
    R2 = lambda a, x=0, y=0, z=0: at(x, y, z, rz=a)
    # the ship: two halves of a slab cruiser, split along the keel and knocked apart
    for s, m in ((1, R2(-7, .1, .04, 0)), (-1, R2(6, -.06, -.2, -.06))):
        with part(1, m):
            q = lambda pts: [(x * s, y) for x, y in pts]
            for pts, z, t, mt in [([(.05, .35), (.3, .62), (.42, .3), (.7, .5), (.98, .05), (1.02, -1.5), (.8, -1.95), (.05, -1.95)], -.3, .5, h), ([(.05, .1), (.36, .12), (.62, -.2), (.7, -1.45), (.5, -1.7), (.05, -1.7)], .2, .16, h2), ([(1.0, -.2), (1.36, -.75), (1.4, -1.75), (1.02, -1.5)], -.2, .3, nv)]:
                bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in q(pts)]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); top = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]
                c = sum((v.co for v in top), Vector()) / len(top)
                for v in top: v.co = Vector((c.x + (v.co.x - c.x) * .9, c.y + (v.co.y - c.y) * .94, z + t))
                put(bm, mt, 20)
            for i in range(4):   # dark windows, gold band
                y = -.45 - i * .3; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Translation((.36 * s, y, .37)) @ Matrix.Diagonal((.3, .11, .05, 1)), verts=bm.verts); put(bm, so, 20)
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Translation((.84 * s, -.85, .2)) @ Matrix.Diagonal((.1, 1.1, .08, 1)), verts=bm.verts); put(bm, go, 20)
            for x in (.32, .76):
                with part(1, at(x * s, -2.0, -.05, rx=78)): lathe([(.2, -.25), (.17, .02), (.27, .3), (.23, .32), (.1, .1)], st, seg=14); lathe([(.19, .2), (.001, .2)], so, seg=14)
    # rift flesh welling out of the keel split and the bow
    grow([(0, .8, .05, .5, .3), (0, .4, .1, .62, .36), (0, -.05, .16, .3, .3), (.03, -.6, .2, .13, .24), (-.03, -1.2, .2, .15, .22), (.02, -1.75, .1, .07, .12)], k.d, 14, 4)
    grow([(0, 1.75, 0, .1, .08), (0, 1.45, .06, .52, .26), (0, 1.0, .1, .8, .36), (0, .55, .08, .66, .34), (0, .3, .1, .3, .3)], k.v[0], 18, 4)
    # the choir: open mouths on short necks
    def mouth(x, y, z, r, rx, ry, m, lip):
        with part(1, at(x, y, z, rx=rx, ry=ry)):
            e = (1, 1.42, 1); grow([(0, 0, -.5 * r, r * .7), (0, 0, .3 * r, r * .7), (0, 0, r, r * .95, r * 1.3)], m, 14, 3, up=(0, 1, 0))
            lathe([(r * .9, r * .8), (r * 1.2, r * 1.05), (r * 1.12, r * 1.3), (r * .74, r * 1.1)], lip, seg=24, sc=e, f=lambda a, q: 1 + .07 * abs(math.cos(a * 3))); lathe([(r * .86, r * 1.12), (.001, r * 1.04)], k.k, seg=24, sc=e)
            leaf([(0, -.95 * r, 1.1 * r, .1 * r), (0, -.5 * r, 1.22 * r, .3 * r), (0, .1 * r, 1.2 * r, .22 * r), (0, .5 * r, 1.05 * r, .01)], k.l, .2, n=3)
    for i, a in enumerate([(0, 1.12, .42, .34, -14, 0), (.58, .98, .3, .24, -16, 26), (-.6, 1.06, .3, .27, -16, -26), (.27, .42, .42, .19, 0, 10), (-.29, .4, .4, .17, 0, -10), (.33, 1.62, .1, .17, -40, 14), (-.36, 1.66, .1, .15, -40, -14)]): mouth(*a, k.v[1 + i % 2], (k.p, k.p3)[i % 2])
    # grasping arms and wings
    for s in (1, -1):
        for i, (p, r) in enumerate([([(.55, 1.2, -.02), (1.15, 1.45, .06), (1.45, 1.95, .02), (1.1, 2.45, -.02)], .2), ([(.7, .85, -.05), (1.5, .85, .06), (2.0, 1.25, 0), (1.95, 1.9, -.03)], .19), ([(.25, 1.6, -.02), (.5, 2.0, .04), (.4, 2.4, .02), (.62, 2.75, 0)], .15)]):
            with part(s) as w: grow([(*p[0], r), (*p[1], r * 1.05), (*p[2], r * .75), (*p[3], .012)], (k.v[1], k.d2, k.v[2])[i], 9, 5, ridge=.35)
            flap(f'arm{i}', w, (s * p[0][0], p[0][1], 0), s)
        with part(s) as w:
            U = 1.0 if s > 0 else .86   # one wing is stunted
            def f(u, v): x = .75 + u * 1.55 * U; ld = .55 + .25 * math.sin(u * 2.2) - .75 * u ** 2; tr = -.55 - .55 * u ** 1.5 + .16 * abs(math.sin(u * math.pi * 3)); return (x, ld + (tr - ld) * v, -.12 + .16 * math.sin(v * math.pi) * (1 - u * .6) + .2 * u * (1 - u))
            sheet(f, 18, 6, k.v[2]); g = lambda q: (q[0], q[1], q[2] + .03)
            for j in range(3): sheet(lambda u, v, j=j: g(f((j + .5 + (v - .5) * .8 * math.sin(math.pi * (.06 + .8 * u))) / 3, .2 + .66 * u)), 8, 3, k.p2 if j % 2 else k.p)
            grow([g(f(t, .02)) + (.1 * (1 - t * .8),) for t in (0, .3, .6, .85, 1)], k.d, 7, 3)
        flap('w', w, (s * .75, 0, 0), s)
    # shells that have settled on the hull
    with part(1):
        x, y, z, r = spiral(.72, -1.12, .56, 1.75, k.p, k.p2, hand=1, z=.38, end=60, seg=14, fat=.3); cap((.72, -1.12, .36), .16, 0, 90, k.d, seg=10, nv=3)
        with part(1, at(x + .03, y + .03, z, rz=-30, rx=-55)): lathe([(r * .85, -.12), (r * 1.3, .12), (r * 1.15, .16), (r * .8, .06)], k.v[1], seg=16); lathe([(r * .95, .08), (.001, .06)], k.k, seg=16); cap((0, 0, .03), r * .5, 0, 90, k.l, seg=10, nv=2)
        for (bx, by, bz, br), q in (((-.62, -.12, .19, .24), 7), ((.75, -.35, .23, .2), 6)):   # breaches with flesh pushing through
            with part(1, at(bx, by, bz)): lathe([(br, .0), (br * .97, .025), (.001, .025)], k.k, seg=q * 2, f=lambda a, r, q=q: 1 + .22 * math.cos(a * q)); cap((0, 0, -.04), br * .66, 0, 90, k.v[1], seg=14, nv=4, sc=(1, 1.1, .9)); lens((0, 0, -.04), br * .66, k.l, 14, 42, (0, .1, 1), rz=20)
        for x, y, r in ((-.72, -1.2, .2), (-.5, -1.55, .15), (-.95, -1.5, .13), (-.8, -.75, .12)):
            with part(1, at(x, y, .22)): lathe([(r * 1.2, 0), (r * .9, r * .8), (r * .55, r * 1.25), (r * .45, r * 1.0)], k.p3 if r > .14 else k.p, seg=12, f=lambda a, q: 1 + .08 * math.cos(a * 6)); lathe([(r * .55, r * 1.05), (.001, r)], k.d, seg=12)
    engine_at(.32, -2.3, -.05, .16); engine_at(.76, -2.3, -.05, .16); gun_at(0, 1.6, .4); gun_at(1.1, 2.4, 0); gun_at(.55, 2.6, 0); export('cap_choir', 14000)

if __name__ == '__main__':
    ALL = [n for n in list(globals()) if n[:2] == 'e_' or n == 'cap_choir']
    for n in (ALL if 'all' in sys.argv else sys.argv[1:]): globals()[n]()
