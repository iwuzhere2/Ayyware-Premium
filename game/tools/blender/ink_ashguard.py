"""House Ashguard for the inked look: sunbursts, lances, lacquer.   python ink_ashguard.py name...|all  -> assets/models/<name>.glb
Every shape is a hard-edged facet: small ships get no ink from depth steps in game (they are only ~4 world units long),
so every panel edge here is a material change or a crease."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkkit import *
from inkkit import _link
from mathutils import Vector as V3
C = {}
def begin():
    reset(); C.clear(); XF[:] = [Matrix()]
    C.update(red=P('red', '#b3262b'), deep=P('deep', '#7d1a26'), lac=P('lac', '#38323f'), gold=M('gold', '#e3ae3f'), brass=P('brass', '#b97a2a'), ivory=P('ivory', '#f0e2c2'), bone=P('bone', '#dcc79c'),
             void=P('void', '#1f1820'), sun=E('sun', '#ffc93a'), ember=E('ember', '#ff8410'), flame=E('flame', '#dc3a08'), white=E('white', '#fff3c8'), mirror=P('mirror', '#a9cdd0'), sky=P('sky', '#6fa3b0'))
XF = [Matrix()]
class at:   # with at(x, y, z, turn degrees (clockwise seen from above, 0 = nose), scale, roll):
    def __init__(s, x=0, y=0, z=0, turn=0, scale=1, roll=0, pitch=0, mx=False):
        s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(-turn), 4, 'Z') @ Matrix.Rotation(math.radians(pitch), 4, 'X') @ Matrix.Rotation(math.radians(roll), 4, 'Y') @ (Matrix.Diagonal((*scale[:2], 1, 1)) if isinstance(scale, tuple) else Matrix.Scale(scale, 4))
        if mx: s.m = Matrix.Diagonal((-1, 1, 1, 1)) @ s.m
    def __enter__(s): XF.append(XF[-1] @ s.m); return s
    def __exit__(s, *e): XF.pop()
class grab:
    def __enter__(s): s.a = set(bpy.context.scene.objects); s.o = []; return s
    def __exit__(s, *e): s.o += [o for o in bpy.context.scene.objects if o not in s.a]
def both(f):
    for sx in (1, -1):
        with at(mx=sx < 0): f(sx)
def mesh(vs, fs, mat):
    bm = bmesh.new(); q = [bm.verts.new(XF[-1] @ V3(v)) for v in vs]
    for f in fs:
        try: bm.faces.new([q[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return _link(bpy.data.objects.new('m', me), mat, 0)
def rings(R, mat, caps=True):
    n = len(R[0]); vs = [v for r in R for v in r]; fs = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(R) - 1) for i in range(n)]
    if caps: fs += [tuple(range(n)), tuple(range((len(R) - 1) * n, len(R) * n))]
    return mesh(vs, fs, mat)
def inset(p, d):
    n = len(p); a = sum(p[i][0] * p[(i + 1) % n][1] - p[(i + 1) % n][0] * p[i][1] for i in range(n)); s = 1 if a > 0 else -1; o = []
    for i in range(n):
        A, B, D = V3((*p[i - 1], 0)), V3((*p[i], 0)), V3((*p[(i + 1) % n], 0)); u, v = (B - A).normalized(), (D - B).normalized(); n1, n2 = V3((-u.y, u.x, 0)) * s, V3((-v.y, v.x, 0)) * s; m = n1 + n2
        m = m / max(.35, m.dot(n1)) if m.length > 1e-6 else n1; o.append((B.x + m.x * d, B.y + m.y * d))
    return o
def slab(p, z, h, mat, ch=0, slope=1.0, drop=0):
    """Polygon plate; ch = width of the sloped rim, slope = its height as a share of ch."""
    R = [[(x, y, z - drop) for x, y in p]]
    if not ch: R += [[(x, y, z + h) for x, y in p]]
    else: R += [[(x, y, z + h - ch * slope) for x, y in p], [(x, y, z + h) for x, y in inset(p, ch)]]
    return rings(R, mat)
def leaf(st, z, mat, th=.04):
    """Ridged blade along +Y: st = [(y, half width, ridge height, x offset)]."""
    R = [[(s[3] if len(s) > 3 else 0) + 0 for s in st]]; X = R[0]
    return rings([[(X[i] - w, y, z), (X[i], y, z + r), (X[i] + w, y, z), (X[i], y, z - th)] for i, (y, w, r) in enumerate(s[:3] for s in st)], mat)
def lathe(prof, mat, n=16, ph=.5, sc=(1, 1), arc=None):
    if arc: return rings([[(r * math.sin(math.radians(arc[0] + (arc[1] - arc[0]) * i / n)) , r * math.cos(math.radians(arc[0] + (arc[1] - arc[0]) * i / n)), z) for r, z in prof] for i in range(n + 1)], mat)
    return rings([[(r * sc[0] * math.sin((i + ph) / n * math.tau), r * sc[1] * math.cos((i + ph) / n * math.tau), z) for i in range(n)] for r, z in prof], mat)
def ringband(r0, r1, z, h, mat, n=32, ch=0, arc=None):
    p = [(r1, z), (r1, z + h - ch), (r1 - ch, z + h), (r0 + ch, z + h), (r0, z + h - ch), (r0, z)]
    if arc: return lathe(p, mat, n, arc=arc)
    return rings([[(r * math.sin(i / n * math.tau), r * math.cos(i / n * math.tau), z) for r, z in p] for i in range(n)] + [[(r * math.sin(0), r * math.cos(0), z) for r, z in p]], mat, caps=False)
def dome(r, h, mat, z=0, n=16, k=5, sc=(1, 1)):
    o = lathe([(r * math.cos(i / k * math.pi / 2) + .0005, z + h * math.sin(i / k * math.pi / 2)) for i in range(k + 1)], mat, n, sc=sc)
    for p in o.data.polygons: p.use_smooth = True
    return o
def bar(st, mat, n=6, ph=.5):
    """Barrel along +Y: st = [(y, radius)]; lies at z = 0."""
    return rings([[(r * math.cos((i + ph) / n * math.tau), y, r * math.sin((i + ph) / n * math.tau)) for i in range(n)] for y, r in st], mat)
def arcpts(r, a0, a1, n, c=(0, 0)): return [(c[0] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def sym(p): return p + [(-x, y) for x, y in reversed(p) if abs(x) > 1e-6]

def pipe(pts, r, mat, k=6, n=8):   # tapered tube through a quadratic curve (respects the transform stack, unlike kit.tube)
    P = [V3(p) for p in pts]; m = len(P) - 1; Q = []
    for i in range(n + 1):
        t = i / n * m; a = min(int(t), m - 1); f = t - a; p0, p1, p2, p3 = P[max(a - 1, 0)], P[a], P[a + 1], P[min(a + 2, m)]
        Q.append((.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3), r[a] + (r[a + 1] - r[a]) * f))
    out = []
    for i, (c, q) in enumerate(Q):
        d = (Q[min(i + 1, n)][0] - Q[max(i - 1, 0)][0]).normalized(); u = d.cross(V3((0, 0, 1))); u = u.normalized() if u.length > 1e-4 else V3((1, 0, 0)); v = u.cross(d)
        out.append([tuple(c + (u * math.cos((j + .5) / k * math.tau) + v * math.sin((j + .5) / k * math.tau)) * q) for j in range(k)])
    return rings(out, mat)

def e_ashguard_fighter():
    """The Lance: a sun impaled on a spear. Needle prow, two broad straight rays a side for wings."""
    def wing(s):
        with grab() as g:
            with at(0, -.42, .05, 100): leaf([(.05, .3, .22), (.3, .27, .2), (1.0, .02, .02)], 0, C['red'], .08)
            with at(0, -.42, -.05, 146): leaf([(.05, .24, .2), (.3, .22, .18), (.92, .02, .02)], 0, C['gold'], .08)
        flap('fan', g.o, (.12 * s, -.42, 0), s)
    both(wing)
    leaf([(.0, .22, .26), (.34, .2, .24), (1.2, .035, .05)], .04, C['gold'], .16)
    leaf([(-.8, .15, .14), (-.5, .24, .22), (-.05, .34, .32), (.36, .23, .28), (.42, .02, .1)], .03, C['red'], .16)
    with at(0, -.42, .16): lathe([(.3, 0), (.3, .12), (.22, .2)], C['gold'], 10); lathe([(.19, .1), (.19, .22), (.1, .27)], C['lac'], 10)
    engine_at(0, -.8, 0, .14); gun_at(0, 1.2, .05); export('e_ashguard_fighter', 4000)

def e_ashguard_diver():
    """The Harpoon: a barbed golden head on a thin crimson shaft."""
    def half(s):
        mesh([(0, 1.25, 0), (.46, -.02, 0), (.16, .16, 0), (0, .16, .06), (0, .17, .36), (0, .3, -.1)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (0, 1, 2, 3, 5)], C['gold'])
        with grab() as g:
            with at(.05, -.72, .02, 142): leaf([(-.05, .17, .14), (.2, .16, .14), (.66, .02, .02)], 0, C['red'], .08)
        flap('tail', g.o, (.08 * s, -.7, 0), s)
    both(half)
    leaf([(-1.12, .08, .1), (-.8, .17, .22), (.0, .17, .26), (.15, .16, .27)], .06, C['red'], .14)
    with at(0, -.42, .2): slab([(-.2, -.13), (.2, -.13), (.2, .13), (-.2, .13)], -.2, .34, C['lac'], .07)
    engine_at(0, -1.12, .06, .12); export('e_ashguard_diver', 4000)

def e_ashguard_gunner():
    """The Dawn Bow: a crescent yoke carrying two great cannon, a turning sun at its heart."""
    def half(s):
        slab(arcpts(1.12, 180, 90, 7, (0, .3)) + arcpts(.72, 90, 180, 7, (0, .56)), -.08, .26, C['red'], .13, .9)
        with at(.98, .2, .1):
            slab([(-.2, -.46), (.2, -.46), (.3, -.2), (.3, .16), (.2, .3), (-.2, .3), (-.3, .16), (-.3, -.2)], -.14, .3, C['lac'], .1)
            with at(0, 0, .16): bar([(-.3, .15), (.36, .15), (.38, .12), (.6, .12), (.62, .2), (.86, .22)], C['gold'], 8); bar([(.85, .15), (.87, .15)], C['void'], 8)
    both(half)
    leaf([(-1.0, .16, .12), (-.7, .36, .26), (-.35, .42, .3), (.1, .26, .24), (.5, .012, .06)], .02, C['red'], .16)
    with at(0, -.4, .22): lathe([(.4, 0), (.4, .12), (.33, .18)], C['lac'], 16)
    with grab() as g:
        with at(0, -.4, .4):
            slab([p for i in range(8) for p in ((.4 * math.sin(i * math.tau / 8), .4 * math.cos(i * math.tau / 8)), (.2 * math.sin((i + .5) * math.tau / 8), .2 * math.cos((i + .5) * math.tau / 8)))], 0, .07, C['gold'])
            lathe([(.15, .06), (.15, .12), (.08, .16)], C['sun'], 10)
    spin('sun', g.o, (0, -.4, .4))
    engine_at(.22, -.95, 0, .12); gun_at(.98, 1.06, .26); export('e_ashguard_gunner', 4000)

def e_ashguard_heavy():
    """The Pavise: a walking wall. Four overlapping lacquer lames behind a gold-lipped brow."""
    n = 6
    def lame(y, w, d, bow, z, h, m, lip):
        f = [(w * (i / n * 2 - 1), y - bow * (i / n * 2 - 1) ** 2) for i in range(n + 1)]; b = [(x * .97, yy - d) for x, yy in reversed(f)]
        slab(f + b, z, h, C[m], .1, 1.0); l2 = [(x * 1.03, yy + .07) for x, yy in f]; slab(l2 + [(x * 1.03, yy - .035) for x, yy in reversed(f)], z - .02, h - .03, C[lip], .035)
    slab(sym([(0, .7), (.6, .6), (.86, .3), (.86, -.75), (.6, -.95), (0, -.95)]), -.3, .34, C['lac'], .08)
    for i, (y, w) in enumerate(((-.38, .7), (-.02, .8), (.36, .9), (.78, .98))): lame(y, w, .44, .26, .0 + i * .09, .16 + i * .03, 'red', 'gold')
    def half(s):
        with at(.92, -.45, 0): slab([(-.12, -.42), (.12, -.36), (.17, -.1), (.17, .3), (.05, .42), (-.12, .42)], -.2, .42, C['lac'], .09); slab([(-.05, -.22), (.09, -.2), (.09, .18), (-.05, .24)], .2, .06, C['gold'])
        with at(.42, -.98, -.02): bar([(-.16, .2), (.2, .24)], C['lac'], 8); bar([(-.17, .14), (-.15, .14)], C['ember'], 8)
    both(half)
    with at(0, .55, .5): slab(sym([(0, .2), (.34, .1), (.42, -.04), (.3, -.1), (0, -.06)]), 0, .1, C['gold'], .04); slab(sym([(0, .12), (.26, .045), (.28, -.01), (0, .02)]), .08, .04, C['white'])
    engine_at(.42, -1.15, 0, .17); gun_at(.5, .8, .2); export('e_ashguard_heavy', 4000)

def e_ashguard_carrier():
    """The Quiver: a processional barge with six lance-darts racked in echelon like arrows."""
    slab(sym([(0, 1.05), (.3, .85), (.42, .4), (.42, -.9), (.52, -1.1), (.42, -1.5), (0, -1.6)]), -.16, .34, C['lac'], .1)
    leaf([(-.95, .2, .24), (-.6, .26, .32), (.6, .26, .32), (1.0, .2, .28), (1.12, .1, .2)], .16, C['red'], .1)
    leaf([(.85, .28, .3), (1.1, .24, .28), (1.75, .03, .04)], .08, C['gold'], .16)
    def half(s):
        slab([(.3, .55), (1.75, -.5), (1.75, -.95), (.3, -.6)], -.1, .16, C['lac'], .05)
        for i in range(3):
            with at(.72 + i * .42, .1 - i * .42, .06):
                leaf([(.14, .19, .24), (.3, .18, .24), (.95, .03, .04)], .02, C['gold'], .1); leaf([(-.78, .15, .16), (-.6, .19, .24), (.16, .19, .27), (.2, .1, .2)], .02, C['red'], .1)
        with at(.33, -1.45, .02): bar([(-.3, .19), (.3, .23)], C['lac'], 8); bar([(-.31, .13), (-.29, .13)], C['ember'], 8)
    both(half)
    with at(0, -1.12, .16): lathe([(.5, 0), (.5, .12), (.42, .2)], C['lac'], 16)
    with grab() as g:
        with at(0, -1.12, .36):
            slab([p for i in range(8) for p in ((.52 * math.sin(i * math.tau / 8), .52 * math.cos(i * math.tau / 8)), (.27 * math.sin((i + .5) * math.tau / 8), .27 * math.cos((i + .5) * math.tau / 8)))], 0, .08, C['gold'])
            lathe([(.22, .06), (.22, .14), (.15, .19)], C['red'], 12); lathe([(.1, .17), (.1, .22), (.05, .25)], C['sun'], 8)
    spin('sun', g.o, (0, -1.12, .36)); engine_at(.33, -1.76, 0, .15); gun_at(0, 1.72, .1); export('e_ashguard_carrier', 6000)

def turret_ashguard():
    """Twin-lance gun house with a half-sun crest."""
    lathe([(.86, -.1), (.86, .12), (.74, .24)], C['lac'], 12); ringband(.6, .74, .2, .1, C['gold'], 24, .03)
    for a in (-72, -36, 0, 36, 72):
        with at(0, -.1, .3, 180 + a): leaf([(.2, .16, .14), (.45, .15, .14), (.88, .02, .02)], 0, C['gold'], .06)
    def half(s):
        with at(.24, 0, .42): bar([(.1, .13), (.76, .12), (.78, .17), (1.1, .18)], C['gold'], 8); bar([(1.09, .11), (1.11, .11)], C['void'], 8)
    both(half)
    slab(sym([(0, .5), (.42, .42), (.52, .1), (.44, -.32), (0, -.46)]), .22, .44, C['red'], .14)
    with at(0, -.06, .66): lathe([(.19, 0), (.19, .06), (.12, .1)], C['sun'], 10)
    gun_at(.24, .96, .42); export('turret_ashguard', 3000)

def trim(p, z, h, mat, edge, w=.1, ch=.12):   # armour plate with a visible coloured lip
    slab(p, z, h * .7, edge); slab(inset(p, w), z, h, mat, ch)
def tooth(n, r0, r1, z, h, mat): slab([p for i in range(n) for p in ((r1 * math.sin(i * math.tau / n), r1 * math.cos(i * math.tau / n)), (r0 * math.sin((i + .5) * math.tau / n), r0 * math.cos((i + .5) * math.tau / n)))], z, h, mat)

def boss_2():
    """SUNSPEAR: a battlecruiser that carries its own sunrise. One immense lance through a turning sunburst wider than the hull."""
    X, Y = 2.88, 1.64   # side turret pads (game offsets +-96, +8)
    with grab() as g:   # the wheel, r = 5.2, turning beneath the hull
        for i in range(16):
            with at(z=-.75, turn=i * 22.5):
                if i % 2: leaf([(2.7, .4, .4), (3.2, .56, .45), (3.7, .5, .42), (4.55, .06, .06)], 0, C['red'], .2)
                else: leaf([(2.7, .4, .5), (3.25, .66, .6), (3.8, .5, .5), (5.2, .07, .07)], .05, C['gold'], .2)
        ringband(2.75, 3.25, -.8, .68, C['gold'], 48, .14); ringband(2.2, 2.77, -.85, .46, C['red'], 48, .1)
        for i in range(10):
            with at(z=-.8, turn=i * 36 + 18): slab([(-.3, .5), (.3, .5), (.2, 2.3), (-.2, 2.3)], 0, .3, C['lac'], .1)
    spin('sunburst', g.o, (0, 0, -.7))
    def half(s):
        with at(X, Y, .1): leaf([(.6, .42, .46), (1.2, .4, .46), (3.3, .06, .07)], .05, C['gold'], .3)
        trim([(.6, 2.4), (1.7, 2.1), (2.1, 2.7), (3.65, 2.7), (4.05, 2.0), (3.95, .85), (3.2, .35), (2.2, .55), (1.2, -.3), (.6, -.3)], -.25, .62, C['red'], C['gold'], .13, .22)
        with at(X, Y, .35): lathe([(1.0, 0), (1.0, .14), (.86, .24)], C['lac'], 12); lathe([(.62, .2), (.62, .3), (.48, .36)], C['gold'], 8)
        with at(.78, -3.35, -.05): bar([(-1.0, .5), (-.3, .6), (.7, .6)], C['lac'], 8); bar([(-1.02, .36), (-.99, .36)], C['ember'], 8)
        slab([(1.0, -.9), (1.75, -1.5), (1.85, -2.9), (1.3, -3.3), (1.0, -3.0)], -.2, .6, C['lac'], .18)
        slab([(1.5, 1.75), (1.85, 1.62), (1.95, .9), (1.5, .35)], .3, .12, C['lac'], .04)
        for k in (0, 1, 2): slab([(.78 + k * .02, -1.05 - k * .34 - .3), (1.02 - k * .02, -.95 - k * .34 - .3), (1.0 - k * .02, -1.12 - k * .34 - .3), (.78 + k * .02, -1.22 - k * .34 - .3)], .7, .13, C['ivory'])
        slab([(X - .55, 2.5), (X + .55, 2.5), (X + .4, 2.66), (X - .4, 2.66)], .3, .12, C['ivory'])
        for y in (-1.75, -2.2, -2.65): slab([(1.3, y), (1.62, y), (1.62, y + .22), (1.3, y + .22)], .36, .1, C['sun'])
    both(half)
    trim(sym([(0, 3.3), (.8, 3.05), (1.2, 1.9), (1.45, .6), (1.4, -1.2), (1.1, -2.9), (.6, -3.4), (0, -3.4)]), -.4, 1.15, C['red'], C['gold'], .13, .34)
    # the lance: gilded edges, a core of light
    leaf([(2.6, 1.0, .5), (3.2, 1.12, .55), (4.0, .86, .5), (8.0, .06, .06)], .2, C['gold'], .4)
    leaf([(3.4, .4, .8), (4.0, .46, .8), (7.2, .03, .08)], .36, C['white'], .1)
    slab(sym([(0, 3.75), (.75, 3.45), (1.3, 2.75), (1.15, 2.45), (0, 2.75)]), -.1, 1.22, C['lac'], .2)
    # hub: the captive sun
    with at(z=.68): lathe([(1.26, 0), (1.26, .22), (1.06, .36)], C['gold'], 24); lathe([(1.03, .2), (1.03, .37)], C['void'], 24)
    with grab() as g:
        with at(z=1.03): tooth(10, .56, 1.0, 0, .09, C['ember']); lathe([(.58, .06), (.58, .15), (.42, .22)], C['sun'], 20); lathe([(.26, .2), (.26, .26)], C['white'], 16)
    spin('core', g.o, (0, 0, 1.03))
    with at(0, 2.02, .7): lathe([(.66, 0), (.66, .12), (.56, .2)], C['lac'], 8); lathe([(.36, .18), (.36, .28)], C['gold'], 8)   # forward turret pad
    slab(sym([(0, -1.4), (.5, -1.55), (.62, -2.5), (.4, -3.15), (0, -3.15)]), .7, .42, C['lac'], .14); slab(sym([(0, -1.75), (.28, -1.85), (.32, -2.35), (0, -2.55)]), 1.1, .24, C['ivory'], .1)
    engine_at(.78, -4.4, 0, .42); gun_at(0, 7.9, .2); gun_at(X, 4.9, .1); export('boss_2', 24000)

def mask(w, l, kind=0, m='ivory'):
    """A death mask lying face up, chin at +Y, brow at -Y. l = half length."""
    prof = [(0, 1), (.32, .93), (.55, .68), (.78, .3), (.93, -.15), (.95, -.55), (.72, -.86), (.35, -.99), (0, -1)]; o = sym([(x * w, y * l) for x, y in prof]); t = .32 * w
    rings([[(x, y, 0) for x, y in o], [(x, y, t * .5) for x, y in o], [(x * .84, y * .88, t) for x, y in o], [(x * .45, y * .6, t * 1.25) for x, y in o]], C[m])
    def half(s):
        E = {0: [(.16, -.06), (.62, .14), (.7, .04), (.5, -.2), (.2, -.22)], 1: [(.16, -.02), (.42, .1), (.7, -.02), (.7, -.1), (.42, 0), (.16, -.1)], 2: [(.17, .02), (.4, .12), (.62, .0), (.62, -.2), (.4, -.3), (.17, -.2)]}[kind % 3]
        slab([(x * w, y * l) for x, y in E], t * .8, t * .62, C['void'])
        slab([(x * w, y * l) for x, y in ((.06, -.28), (.3, -.34), (.8, -.1 if kind % 3 == 0 else -.26), (.8, -.26 if kind % 3 == 0 else -.4), (.3, -.5), (.06, -.42))], t * .6, t * .95, C['gold' if kind % 3 == 0 else m])
    both(half)
    leaf([(-.36 * l, .07 * w, t * .3), (.1 * l, .1 * w, t * .6), (.26 * l, .17 * w, t * .75), (.32 * l, .1 * w, .01)], t * 1.2, C[m], t * .4)
    M = {3: 0, 0: [(0, .5), (.36, .62), (.3, .5), (0, .42)], 1: [(0, .56), (.28, .5), (.28, .45), (0, .5)], 2: [(0, .8), (.2, .74), (.28, .6), (.2, .46), (0, .42)]}[kind]
    if kind == 3:   # the great mask: a mouth sewn shut with gold
        slab(sym([(0, .44), (.5, .5), (.52, .57), (0, .54)]) if 0 else sym([(x * w, y * l) for x, y in ((0, .55), (.44, .6), (.42, .51), (0, .46))]), t * .7, t * .74, C['void'])
        for i in range(-2, 3): slab([(x * w, y * l) for x, y in ((i * .16 - .03, .42), (i * .16 + .03, .42), (i * .16 + .03, .64), (i * .16 - .03, .64))], t * .7, t * .82, C['gold'])
    else: slab(sym([(x * w, y * l) for x, y in M]), t * .7, t * .72, C['void'])

def cap_ossuary():
    """OSSUARY GALLEON: a prison-reliquary whose prow is one vast weeping mask; the smaller dead line its flanks like shields."""
    slab(sym([(0, 3.6), (1.3, 2.9), (1.75, 1.2), (2.1, -.6), (2.2, -3.0), (1.75, -4.3), (0, -4.5)]), -.7, .9, C['lac'], .25)
    def half(s):
        # tattered banner-fins on bone spars
        with grab() as g:
            mesh([(1.7, -.4, -.35), (4.3, -1.5, -.15), (3.75, -2.1, -.3), (4.35, -2.9, -.15), (3.5, -3.2, -.35), (3.6, -4.3, -.2), (2.6, -3.9, -.35), (1.8, -4.0, -.4)], [(0, 1, 2), (0, 2, 3, 4), (0, 4, 5, 6), (0, 6, 7)], C['red'])
            for a, b in (((1.7, -.4), (4.55, -1.42)), ((1.75, -1.3), (4.55, -2.95)), ((1.8, -2.2), (3.75, -4.6))): pipe([(*a, -.2), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -.12), (*b, -.05)], [.13, .11, .05], C['bone'])
        flap('banner', g.o, (1.8, -2, -.3), s)
        # turret sponson at (1.94, 1.25)
        slab([(1.2, 2.2), (2.2, 2.25), (2.95, 1.6), (2.95, .8), (2.3, .15), (1.2, .15)], -.45, .62, C['red'], .16)
        with at(1.94, 1.25, .15): lathe([(.86, 0), (.86, .14), (.74, .24)], C['gold'], 12); lathe([(.62, .2), (.62, .28), (.5, .33)], C['lac'], 12)
        for i, (y, k) in enumerate(((-.75, 1), (-2.2, 2), (-3.6, 1))):
            with at(2.0, y, .22, -14, roll=24): mask(.72, .88, k, 'ivory' if i != 1 else 'bone')
        for i in range(4):   # ribs over the hold
            y = .75 - i * .82; pipe([(1.12, y - .2, .15), (.95, y - .05, .85), (.5, y + .08, 1.0), (.12, y + .12, .95)], [.17, .15, .12, .09], C['ivory'])
        with at(.75, -4.35, -.1): bar([(-.6, .34), (.3, .42)], C['lac'], 8); bar([(-.62, .24), (-.59, .24)], C['ember'], 8)
    both(half)
    slab(sym([(0, 1.5), (1.25, 1.3), (1.3, -2.5), (0, -2.5)]), .1, .16, C['gold']); slab(sym([(0, 1.35), (1.1, 1.18), (1.15, -2.38), (0, -2.38)]), .2, .1, C['void'])
    slab(sym([(0, .9), (.22, .7), (.22, -2.1), (0, -2.3)]), .25, .1, C['ember'])
    leaf([(-2.6, .1, .12), (1.3, .13, .14)], .92, C['bone'], .1)
    slab(sym([(0, -2.35), (1.25, -2.45), (1.4, -3.3), (1.15, -4.35), (0, -4.6)]), .1, .75, C['red'], .22); slab(sym([(0, -2.75), (.8, -2.85), (.9, -3.5), (.7, -4.0), (0, -4.1)]), .8, .4, C['gold'], .12)
    with at(0, -3.4, 1.18): lathe([(.55, 0), (.55, .12), (.42, .3)], C['lac'], 8); lathe([(.36, .25), (.36, .4), (.2, .55)], C['sun'], 8)
    with at(0, 3.15, .2, 0, pitch=-6): mask(1.72, 2.05, 3)
    def tears(s):
        with at(.86, 3.55, .86, 4 * s): leaf([(-.2, .03, .03), (.35, .13, .1), (.62, .1, .1), (.75, .02, .02)], -.02, C['gold'], .25)
    both(tears)
    def rays(s):   # nailed halo behind the great mask
        for a in (62, 88, 114):
            with at(0, 2.6, -.05, a): leaf([(1.2, .26, .2), (1.7, .24, .2), (2.45 if a == 62 else 2.3, .03, .03)], 0, C['gold'], .15)
    both(rays)
    engine_at(.75, -5.0, 0, .3); gun_at(1.94, 2.0, .3); export('cap_ossuary', 14000)

def cap_heliarch():
    """THE HELIARCH: a flower of mirrors round a captive iris. The six side mirrors are flap nodes."""
    from shapely.geometry import Polygon; from shapely.affinity import rotate
    def petal(a, r0, r1, w, mid, tag=None, s=1):
        P = [(-w * .42, r0), (w * .42, r0), (w, mid), (w * .62, r1 - w * .45), (0, r1), (-w * .62, r1 - w * .45), (-w, mid)]
        with grab() as g:
            with at(turn=a, z=.0, pitch=-7):
                slab(P, -.12, .2, C['gold'], .06); q = inset(P, .17); Q = Polygon(q)
                R = Polygon([(0, 0), (9, 0), (9, 9), (0, 9)]); L = Polygon([(0, 0), (-9, 0), (-9, 9), (0, 9)])
                dark_right = math.cos(math.radians(a)) > -.01   # one side of every mirror holds the dark half of the sky
                for h, m in ((R, 'sky' if dark_right else 'mirror'), (L, 'mirror' if dark_right else 'sky')):
                    z = Q.intersection(h); slab(list(z.exterior.coords)[:-1], .06, .08, C[m])
                for off, wd in ((-.18, .3), (.28, .1)):   # comic glints, all slanting the same way on screen
                    c = Polygon([(-9, off), (9, off), (9, off + wd), (-9, off + wd)]); c = rotate(c, 38 + a, origin=(0, 0)); c = Polygon([(x, y + mid + .1) for x, y in c.exterior.coords]).intersection(Q.buffer(-.02))
                    if c.geom_type == 'Polygon' and not c.is_empty: slab(list(c.exterior.coords)[:-1], .13, .03, C['white'])
        if tag:
            u = math.radians(a); flap(tag, g.o, (r0 * math.sin(u), r0 * math.cos(u), 0), s)
    for sx in (1, -1):
        for i, a in enumerate((45, 90, 135)): petal(a * sx, 1.55, 4.75 if a != 90 else 4.6, 1.38 if a != 90 else 1.2, 3.35, f'mirror{i}', sx)
        for a in (22, 67, 112, 157):
            with at(turn=a * sx, z=-.32): leaf([(1.2, .42, .3), (2.6, .5, .34), (4.5, .05, .05)], 0, C['red'], .12)
    petal(180, 1.55, 4.3, 1.2, 3.1)
    leaf([(1.2, .62, .5), (2.6, .68, .55), (3.2, .5, .5)], .05, C['red'], .25); leaf([(3.0, .56, .52), (3.4, .5, .5), (5.9, .05, .05)], .05, C['gold'], .25)
    with at(z=-.3): lathe([(1.75, 0), (1.75, .5), (1.5, .72)], C['lac'], 24)
    with grab() as g:
        with at(z=.4): tooth(16, 1.2, 1.58, 0, .12, C['gold'])
    spin('iris', g.o, (0, 0, .4))
    with at(z=.4): lathe([(1.12, 0), (1.12, .22), (.95, .36)], C['red'], 24); lathe([(.86, .3), (.86, .4)], C['void'], 24); dome(.66, .4, C['sun'], .36, 20); lathe([(.26, .6), (.26, .8)], C['white'], 12)
    engine_at(.5, -1.7, -.3, .3); gun_at(0, 5.8, .1); export('cap_heliarch', 12000)

def cap_pyresaint():
    """PYRE-SAINT ORDANE: a battering ram, literally: coiled golden horns, blunt lacquer brow, and a fire basket burning behind."""
    def horn(s):
        n = 26; R = []
        for i in range(n + 1):
            t = i / n; th = math.radians(-60 + 520 * t); r = 1.62 * (1 - t) ** .8 + .12; q = .74 * (1 - t) ** .75 + .1
            c = V3((2.55 + r * math.sin(th), 1.75 + r * math.cos(th), .25 + .75 * t)); d = V3((math.sin(th), math.cos(th), 0))
            R.append([(lambda k: tuple(c + d * math.cos(k) * q + V3((0, 0, 1)) * math.sin(k) * q))(j / 8 * math.tau) for j in range(8)])
        for i in range(0, n, 2): rings(R[i:i + 3], C['gold' if i % 4 == 0 else 'brass'])
    both(horn)
    def half(s):
        with at(1.2, -1.6, -.2, 158): leaf([(-1.4, .55, .5), (.6, .62, .55), (2.4, .05, .05)], 0, C['red'], .25)
        slab([(.5, 3.15), (.5, 3.5), (1.02, 3.95), (1.1, 3.6)], .85, .32, C['white'])
        with at(1.35, -.2, .1): slab([(-.2, -1.0), (.35, -.8), (.45, .3), (.2, .9), (-.2, .9)], -.3, .6, C['lac'], .14)
    both(half)
    slab(sym([(0, 1.6), (1.3, 1.4), (1.7, .2), (1.6, -1.3), (.9, -2.5), (0, -2.7)]), -.5, .8, C['red'], .22)
    # ram head
    slab(sym([(0, 5.0), (.95, 4.85), (1.5, 4.3), (1.45, 3.2), (1.15, 1.6), (0, 1.2)]), -.5, 1.45, C['red'], .42)
    slab(sym([(0, 5.25), (1.05, 5.08), (1.7, 4.45), (1.66, 4.0), (1.3, 4.3), (.9, 4.55), (0, 4.65)]), -.6, 1.35, C['gold'], .16)
    slab(sym([(0, 4.45), (.4, 4.2), (.5, 3.4), (.3, 2.2), (0, 1.9)]), .9, .3, C['lac'], .12)
    with at(0, 3.75, 1.18): lathe([(.24, 0), (.24, .1)], C['gold'], 8)
    # fire basket
    with at(0, -.75, .2): ringband(1.25, 1.55, 0, .5, C['gold'], 24, .08); lathe([(1.26, .05), (1.26, .16)], C['ember'], 24)
    def fire(sc, z, m, bend=0):
        o = [(-.0, 1.05), (.62, .85), (1.02, .2), (1.0, -.6), (1.25, -1.5), (.8, -1.3), (.72, -2.3), (.38, -1.9), (.12, -3.9), (-.3, -2.3), (-.62, -2.8), (-.72, -1.5), (-1.2, -1.75), (-1.0, -.5), (-1.02, .2), (-.62, .85)]
        slab([(x * sc + bend, y * sc) for x, y in o], z, .14, C[m])
    with at(0, -.95, .55): fire(1.3, 0, 'flame'); fire(.88, .2, 'ember'); fire(.5, .4, 'sun')
    for s in (1, -1):
        with grab() as g:
            with at(1.25 * s, -1.6, .3, -24 * s, (.62, .72, 1)): fire(1.1, 0, 'flame'); fire(.62, .2, 'ember')
        flap('fire', g.o, (.6 * s, -1.5, .4), s)
    engine_at(.6, -2.6, -.2, .35); gun_at(.8, 5, .2); export('cap_pyresaint', 12000)

if __name__ == '__main__':
    ALL = [k for k in list(globals()) if k.startswith(('e_ash', 'turret_', 'boss_', 'cap_'))]; a = sys.argv[1:]
    for k in ALL if a == ['all'] else a: begin(); globals()[k]()
