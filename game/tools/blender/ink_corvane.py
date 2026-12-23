"""House Corvane for the inked look: furnaces, crowns, claws, smokestacks.
    python ink_corvane.py name ... | all        -> assets/models/<name>.glb
House signature: a glowing toothed furnace mouth at the nose, iron claws, soot-black stacks leaning aft. Orange armour over iron.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkkit import *
from kit import _link
from types import SimpleNamespace as NS
V = Vector

# ---------- palette ----------
def pal():
    return NS(o=P('orange', '#d9622b'), r=P('rust', '#a03c1e'), k=P('iron', '#5a5560'), i=P('ironD', '#46424c'), s=P('soot', '#2b2830'),
              c=P('ash', '#ecd9b0'), h=E('melt', '#ffd27a'), f=E('fire', '#ff8b2e'), w=M('steel', '#a9a4a6'))

# ---------- shape helpers: everything is flat planes with wide facets ----------
def _mesh(vs, fs, mat, sym=False):
    bm = bmesh.new(); q = [bm.verts.new(v) for v in vs]
    for f in fs: bm.faces.new([q[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    o = _link(bpy.data.objects.new('m', me), mat, 0); return mirror(o) if sym else o
def rings(R, mat, sym=False, closed=False):
    n = len(R[0]); vs = [p for r in R for p in r]; fs = []; m = len(R)
    for a in range(m if closed else m - 1):
        b = (a + 1) % m
        for i in range(n): j = (i + 1) % n; fs.append((a * n + i, a * n + j, b * n + j, b * n + i))
    if not closed: fs += [tuple(range(n)), tuple(range((m - 1) * n, m * n))]
    return _mesh(vs, fs, mat, sym)
def inset(P_, d):
    """Polygon offset inwards by d (mitred)."""
    n = len(P_); A = sum(P_[i][0] * P_[(i + 1) % n][1] - P_[(i + 1) % n][0] * P_[i][1] for i in range(n)); s = 1 if A > 0 else -1; out = []
    for i in range(n):
        p, a, b = V(P_[i][:2]), V(P_[i - 1][:2]), V(P_[(i + 1) % n][:2]); e, f = (p - a).normalized(), (b - p).normalized()
        n1, n2 = V((-e.y, e.x)) * s, V((-f.y, f.x)) * s; m = n1 + n2; m = m / max(.35, m.dot(n1)) if m.length > 1e-6 else n1; out.append(tuple(p + m * d))
    return out
def slab(P_, z, h, mat, cham=.08, ch=None, sym=False):
    """Armour plate: straight sides, then a wide chamfer up to an inset flat top. ch = height of the chamfer."""
    ch = cham if ch is None else ch; t = inset(P_, cham); R = [[(x, y, z) for x, y in P_], [(x, y, z + h - ch) for x, y in P_], [(x, y, z + h) for x, y in t]]
    if h - ch < 1e-4: R.pop(1)
    return rings(R, mat, sym)
def cr(P_, n):
    """Catmull-Rom through tuples of any length."""
    if len(P_) == 2: return [tuple(a + (b - a) * k / n for a, b in zip(*P_)) for k in range(n + 1)]
    Q = [tuple(2 * a - b for a, b in zip(P_[0], P_[1]))] + list(P_) + [tuple(2 * a - b for a, b in zip(P_[-1], P_[-2]))]; out = []
    for i in range(1, len(Q) - 2):
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(*Q[i - 1:i + 3])))
    return out + [tuple(P_[-1])]
SEC = {'ridge': [(-1, 0), (0, 1), (1, 0), (0, -.5)], 'box': [(-1, -.6), (-1, .35), (-.5, 1), (.5, 1), (1, .35), (1, -.6)], 'hook': [(-1, 0), (.35, 1), (1, 0), (.2, -.5)], 'hookL': [(-1, 0), (-.35, 1), (1, 0), (-.2, -.5)]}
def horn(S, mat, sec='ridge', n=7, sym=False):
    """Claw / blade / beam swept along S = [(x, y, z, half_width, half_height)] with a crisp faceted section."""
    Q = cr(S, n); R = []
    for i, q in enumerate(Q):
        a, b = Q[max(0, i - 1)], Q[min(len(Q) - 1, i + 1)]; t = V(b[:3]) - V(a[:3]); side = V((t.y, -t.x, 0))
        if side.length < 1e-5: side = V((1, 0, 0))
        side.normalize(); up = side.cross(t).normalized(); w, h = max(.004, q[3]), max(.004, q[4]); R.append([tuple(V(q[:3]) + side * (u * w) + up * (v * h)) for u, v in SEC[sec]])
    return rings(R, mat, sym)
def pipe(a, b, r0, mat, r1=None, seg=12, sym=False):
    a, b = V(a), V(b); d = b - a; r1 = r0 if r1 is None else r1; q = d.to_track_quat('Z', 'Y'); c = lambda p, r: [tuple(p + q @ V((math.cos(t) * r, math.sin(t) * r, 0))) for t in (math.tau * i / seg for i in range(seg))]
    return rings([c(a, r0), c(b, r1)], mat, sym)
def stack(a, b, r, m, band=None, mouth=None, sym=False, flare=1.25, seg=12):
    """Smokestack from a to b: shaft, one fat collar, dark throat."""
    a, b = V(a), V(b); d = (b - a).normalized(); L = (b - a).length; at = lambda t: a + (b - a) * t
    return [pipe(a, b, r, m.i, r * .86, seg, sym), pipe(at(.42), at(.62), r * 1.12, band or m.o, r * 1.08, seg, sym), pipe(at(.82), b + d * .02, r * 1.08, m.s, r * flare, seg, sym), pipe(b + d * .02, b + d * .035, r * flare * .72, mouth or m.f, r * flare * .72, seg, sym)]
def panel(P3, th, mat, sym=False):
    """A flat 3D polygon thickened along its normal."""
    p = [V(q) for q in P3]; n = (p[1] - p[0]).cross(p[2] - p[0]).normalized(); n = -n if n.z < 0 or (abs(n.z) < 1e-4 and n.y < 0) else n
    return rings([[tuple(q - n * .02) for q in p], [tuple(q + n * th) for q in p]], mat, sym)
def mouth(x, y0, z0, w0, y1, z1, w1, n, m, bar=None, fr=.07, hot=None, frame=None, bw=.32):
    """Furnace mouth: a sloped glowing grate that faces the nose and the sky. (y0,z0,w0) = back/top edge, (y1,z1,w1) = front/lower edge."""
    out = [panel([(x - w0, y0, z0), (x + w0, y0, z0), (x + w1, y1, z1), (x - w1, y1, z1)], .01, hot or m.h)]; bar = bar or m.s; frame = frame or m.i
    zb = min(z0, z1) - .22; W0, W1 = w0 + fr * .6, w1 + fr * .6; q = lambda s, z: [(x + s * W0, y0 - fr, z or z0 - .01), (x + s * W1, y1, z or z1 - .01)] # solid jaw behind the grate
    rings([q(-1, 0) + q(-1, zb)[::-1], q(1, 0) + q(1, zb)[::-1]], frame)
    for i in range(1, n + 1):
        t = i / (n + 1) * 2 - 1; g = bw / (n + 1); out.append(panel([(x + t * w0 - w0 * g, y0, z0), (x + t * w0 + w0 * g, y0, z0), (x + t * w1 + w1 * g, y1, z1), (x + t * w1 - w1 * g, y1, z1)], fr * .7, bar))
    if fr:
        for s in (1, -1): out.append(panel([(x + s * w0, y0, z0), (x + s * (w0 + fr), y0 - fr, z0), (x + s * (w1 + fr), y1 + fr * .6, z1), (x + s * w1, y1, z1)], fr, frame))
        out.append(panel([(x - w0 - fr, y0 - fr, z0), (x + w0 + fr, y0 - fr, z0), (x + w0, y0, z0), (x - w0, y0, z0)], fr, frame)); out.append(panel([(x - w1, y1, z1), (x + w1, y1, z1), (x + w1 + fr, y1 + fr * .6, z1), (x - w1 - fr, y1 + fr * .6, z1)], fr, frame))
    return out
def tooth(x, y, z, w, l, mat, sym=False, dx=0, dz=-.1): return horn([(x, y, z, w, w * .7), (x + dx * .4, y + l * .5, z + dz * .3, w * .72, w * .5), (x + dx, y + l, z + dz, .004, .004)], mat, n=3, sym=sym)
def disc(x, y, z, r, h, mat, seg=16, sym=False, r2=None): return cyl((x, y, z + h / 2), r, h, mat, r2=r2, seg=seg, bevel=0, sym=sym)
def wheel(name, x, y, z, r, m, n=6, rim=None, hub=None, blade=None, h=.08):
    """Turbine: glowing well, fat rim, few wide blades that turn."""
    disc(x, y, z, r, .03, m.f, 24); annulus(x, y, z, r * .92, r * 1.18, h, rim or m.i); obs = [disc(x, y, z + .03, r * .3, h * 1.1, hub or m.o, 10)]
    for i in range(n):
        a = math.tau * i / n; u, v = V((math.cos(a), math.sin(a))), V((-math.sin(a), math.cos(a))); q = [u * r * .2 + v * r * .1, u * r * .9 + v * r * .22, u * r * .9 - v * r * .14, u * r * .2 - v * r * .1]
        obs.append(plate([(x + p.x, y + p.y) for p in q], z + .035, h * .5, blade or m.s, bevel=0))
    spin(name, obs, (x, y, z)); return obs
def annulus(x, y, z, r0, r1, h, mat, seg=28, sym=False, cham=.35):
    e = (r1 - r0) * cham; R = []
    for i in range(seg):
        a = math.tau * i / seg; c, s = math.cos(a), math.sin(a); R.append([(x + c * r, y + s * r, z + t) for r, t in ((r0, 0), (r0 + e, h), (r1 - e, h), (r1, h * .35), (r1, -h * .3))])
    return rings(R, mat, sym, closed=True)
def nozzle(x, y, z, r, m, l=.25, sym=True):
    pipe((x, y + l, z), (x, y, z), r * .8, m.s, r, 10, sym); pipe((x, y, z), (x, y - .015, z), r * .7, m.h, r * .7, 10, sym); engine_at(x, y, z, r, sym)

# ---------- the five regulars ----------
def e_corvane_fighter():
    """A stag-beetle: two iron mandibles round a furnace mouth."""
    m = pal()
    horn([(0, -.95, .05, .2, .2), (0, -.5, .08, .4, .32), (0, 0, .1, .42, .36), (0, .42, .02, .34, .2)], m.o, 'box', 4)
    mouth(0, .2, .54, .2, .74, -.02, .26, 2, m, fr=.09)
    for s in (1, -1):
        hs = [(s * .25, -.1, 0, .2, .16), (s * .85, -.02, .02, .25, .2), (s * 1.08, .55, .02, .2, .17), (s * .82, 1.1, 0, .11, .1), (s * .42, 1.4, -.02, .004, .004)]
        c = horn(hs, m.k, 'ridge', 6); g = slab([(s * .38, -.38), (s * .9, -.42), (s * 1.24, .02), (s * 1.08, .3), (s * .7, .2), (s * .4, .22)], .1, .2, m.o, .1)
        flap('claw', [c, g], (s * .3, -.1, 0), s)
    stack((0, -.35, .3), (0, -1.05, .72), .19, m, m.r)
    nozzle(.3, -.95, .02, .15, m); gun_at(.3, .6, 0); export('e_corvane_fighter', 4000)

def e_corvane_diver():
    """A red-hot poker: one long blade with a molten fuller, three swept tines at the tail."""
    m = pal()
    horn([(0, -.5, 0, .3, .2), (0, .3, 0, .36, .2), (0, 1.1, 0, .24, .15), (0, 2.1, -.03, .004, .004)], m.k, 'ridge', 5)
    panel([(-.07, .2, .235), (.07, .2, .235), (.05, 1.1, .185), (0, 1.62, .1), (-.05, 1.1, .185)], .02, m.h)
    slab([(-.3, -.95), (.3, -.95), (.42, -.3), (.3, .28), (0, .5), (-.3, .28), (-.42, -.3)], .0, .34, m.o, .13)
    for s in (1, -1):
        t = horn([(s * .3, .05, .05, .16, .12), (s * .62, -.45, .05, .15, .11), (s * .72, -1.35, .05, .004, .004)], m.r, 'ridge', 6); flap('tine', [t], (s * .3, 0, 0), s)
    stack((0, -.3, .3), (0, -1.15, .62), .2, m, m.c)
    nozzle(0, -1.1, .05, .2, m, sym=False); gun_at(0, 1.7, 0); export('e_corvane_diver', 4000)

def e_corvane_gunner():
    """A boiler slung crosswise between two mortars."""
    m = pal()
    pipe((-1.1, 0, .1), (1.1, 0, .1), .4, m.o, seg=10); pipe((.32, 0, .1), (.52, 0, .1), .45, m.s, seg=10, sym=True)
    for s in (1, -1): # mortars
        x = s * 1.2; horn([(x, -.62, .1, .3, .3), (x, -.2, .1, .4, .42), (x, .35, .1, .36, .36)], m.i, 'box', 2)
        pipe((x, .3, .12), (x, 1.05, .16), .25, m.k, .25, 12); pipe((x, .95, .15), (x, 1.32, .17), .3, m.o, .37, 12); pipe((x, 1.32, .17), (x, 1.34, .175), .25, m.h, .25, 12)
        stack((x, -.4, .3), (x, -.95, .75), .17, m, m.r)
    horn([(0, -.75, .05, .22, .2), (0, 0, .1, .5, .46), (0, .5, 0, .34, .26)], m.i, 'box', 3)
    wheel('fan', 0, -.12, .56, .3, m, 5, m.c); mouth(0, .34, .6, .26, .84, .02, .32, 2, m, fr=.09)
    nozzle(0, -.8, .05, .2, m, sym=False); gun_at(1.2, 1.35, .1); export('e_corvane_gunner', 4000)

def e_corvane_heavy():
    """A walking oven: a square block, a mouth as wide as itself, four chimneys."""
    m = pal()
    slab([(-1, -.95), (1, -.95), (1.12, -.6), (1.12, .55), (.85, .85), (-.85, .85), (-1.12, .55), (-1.12, -.6)], -.35, .75, m.i, .2)
    slab([(-.78, -.8), (.78, -.8), (.78, .1), (.55, .32), (-.55, .32), (-.78, .1)], .3, .32, m.o, .14)
    mouth(0, .38, .76, .62, 1.04, .08, .78, 4, m, fr=.13, frame=m.o)
    slab([(-.95, .92), (.95, .92), (.78, 1.18), (-.78, 1.18)], -.3, .3, m.i, .08)
    for x in (.22, .62): tooth(x, 1.1, -.12, .13, .32, m.c, True)
    wheel('vent', 0, -.28, .6, .34, m, 6, m.c)
    for y, L in ((-.62, .5), (.35, .22)): stack((.98, y, .2), (1.08, y - L * .6, .95), .23, m, m.r, sym=True)
    nozzle(.5, -1.1, 0, .24, m); gun_at(.6, 1.0, 0); export('e_corvane_heavy', 4000)

def e_corvane_carrier():
    """An iron spine carrying three armoured foundry-cars, a claw crown at the prow."""
    m = pal()
    horn([(0, -2.1, 0, .3, .25), (0, 0, 0, .36, .3), (0, 1.6, 0, .3, .25)], m.s, 'box', 3)
    for y, w, l, t in ((-1.35, 1.12, .96, .62), (-.3, .98, .86, .34), (.65, .8, .76, .16)):
        slab([(w * .5, y - l * .5), (w * 1.12, y - l * .5 - t), (w * 1.14, y - l * .1), (w * .8, y + l / 2), (-w * .8, y + l / 2), (-w * 1.14, y - l * .1), (-w * 1.12, y - l * .5 - t), (-w * .5, y - l * .5)], -.12, .5, m.o, .13)
        for s in (1, -1): # hangar bays: glowing slots with a hood
            slab([(s * w * .38, y - l * .3), (s * w * .86, y - l * .3), (s * w * .72, y + l * .3), (s * w * .38, y + l * .3)], .36, .08, m.i, .03); slab([(s * w * .45, y - l * .2), (s * w * .77, y - l * .2), (s * w * .66, y + l * .2), (s * w * .45, y + l * .2)], .43, .05, m.h, .01)
        stack((0, y + .1, .3), (0, y - .3, .85), .21, m, m.c)
    horn([(0, .95, .05, .42, .34), (0, 1.35, .05, .5, .36), (0, 1.75, 0, .32, .22)], m.i, 'box', 3)
    mouth(0, 1.36, .66, .26, 1.94, .12, .32, 2, m, fr=.09, frame=m.c)
    for s in (1, -1):
        c = horn([(s * .35, 1.3, 0, .18, .15), (s * .85, 1.45, 0, .22, .18), (s * .92, 2.0, 0, .15, .14), (s * .55, 2.45, 0, .004, .004)], m.k, 'ridge', 6); flap('claw', [c], (s * .35, 1.3, 0), s)
    nozzle(.4, -2.0, 0, .22, m); nozzle(0, -2.25, .05, .2, m, sym=False); gun_at(.5, 1.6, 0); export('e_corvane_carrier', 5000)

# ---------- bosses and guns ----------
def pol(a, r, z=0, c=(0, 0)):
    """Polar around c; a = degrees from straight aft, positive to starboard."""
    a = math.radians(a); return (c[0] + math.sin(a) * r, c[1] - math.cos(a) * r, z)
def turret_corvane():
    """Twin mortar on an octagonal pot: glowing sight slit, counterweight vent aft."""
    m = pal(); oct_ = [(math.cos(math.tau * (i + .5) / 8), math.sin(math.tau * (i + .5) / 8)) for i in range(8)]
    slab([(x * .95, y * .95) for x, y in oct_], 0, .28, m.s, .12)
    slab([(-.5, -.95), (.5, -.95), (.8, -.5), (.8, .2), (.52, .56), (-.52, .56), (-.8, .2), (-.8, -.5)], .24, .56, m.c, .2)
    for s in (1, -1):
        x = s * .42; pipe((x, .3, .54), (x, 1.35, .56), .19, m.i, .17, 10); pipe((x, 1.22, .56), (x, 1.62, .57), .25, m.k, .29, 10); pipe((x, 1.62, .57), (x, 1.64, .57), .19, m.h, .19, 10)
    slab([(-.98, -.12), (.98, -.12), (1.06, .28), (.62, .66), (-.62, .66), (-1.06, .28)], .5, .46, m.o, .16); slab([(-.5, .08), (.5, .08), (.5, .3), (-.5, .3)], .93, .08, m.h, .02)
    disc(0, -.52, .76, .3, .14, m.i, 8); disc(0, -.52, .88, .19, .05, m.f, 8); gun_at(.42, 1.64, .56); export('turret_corvane', 3000)

def boss_1():
    """HARROWCROWN: a crown laid on its back. Five furnace spires fan aft of a turning wheel; below it a mouth, either side a claw."""
    m = pal(); C0 = (0, -.5)
    # hull: soot keel, iron deck
    wing = [(3.05, 1.35), (3.45, .35), (3.0, -.95), (1.7, -1.75)]; full = lambda W: W + [(-x, y) for x, y in W[::-1]]
    slab(full([(1.55, 2.0)] + wing), -.75, .85, m.s, .25); slab(full([(1.4, 1.75), (2.0, 1.55), (2.85, 1.15), (3.2, .3), (2.8, -.8), (1.6, -1.5)]), .05, .42, m.k, .14)
    # crown spires
    for a, L, w in ((0, 3.45, .66), (33, 3.4, .6), (-33, 3.4, .6), (67, 3.7, .56), (-67, 3.7, .56)):
        P3 = lambda r, z: pol(a, r, z, C0); q = lambda r, z, w_, h: (*P3(r, z), w_, h)
        horn([q(.9, .5, w * .95, .5), q(1.5, .55, w * 1.08, .52), q(L * .72, .72, w * .72, .4)], m.r if abs(a) == 33 else m.o, 'box', 2)
        horn([q(L * .68, .72, w * .92, .5), q(L * .76, .74, w * .98, .54), q(L * .82, .76, w * .8, .44)], m.i, 'box', 2)
        horn([q(L * .8, .76, w * .72, .36), q(L * .88, .79, w * .62, .32), q(L * 1.12, .86, .01, .01)], m.c, 'ridge', 3)
        d = V(pol(a, 1)); u = V((d.y, -d.x, 0)); pt = lambda r, k: V(P3(r, 0)).to_2d() + u.to_2d() * k # molten window
        r0, r1 = 1.3, L * .63; slab([pt(r0, w * .3), pt(r1, w * .2), pt(r1, -w * .2), pt(r0, -w * .3)], 1.02, .08, m.h, .01)
        for t in (.36, .68): rr = r0 + (r1 - r0) * t;  slab([pt(rr - .07, w * .42), pt(rr + .07, w * .42), pt(rr + .07, -w * .42), pt(rr - .07, -w * .42)], 1.02, .16, m.s, .02)
    # stacks between the spires
    for a, L in ((16.5, 3.0), (50, 3.05)):
        for s in (1, -1): A, B = pol(a * s, 1.3, .3, C0), pol(a * s, L, 1.15, C0); stack(A, B, .25, m, m.r, seg=12)
    # the wheel
    cyl((0, -.5, .75), 1.08, .5, m.i, seg=24, bevel=0); wheel('crown', 0, -.5, 1.0, .82, m, 8, m.c, m.o, m.s, .2)
    # shoulder decks and their turbines, gun pads
    for s in (1, -1):
        slab([(s * 1.2, .3), (s * 1.62, 1.1), (s * 2.75, .98), (s * 3.05, .25), (s * 2.6, -.6), (s * 1.6, -.95)], .42, .34, m.o, .14)
        disc(s * 2.37, .27, .7, .62, .14, m.i, 8); disc(s * 1.1, 1.3, .8, .56, .16, m.i, 8)
        for x, y in ((1.95, 1.6), (2.45, 1.45), (2.92, 1.2)): pipe((s * x, y - .5, -.1), (s * x, y + .32, -.12), .15, m.i, .15, 10); pipe((s * x, y + .26, -.12), (s * x, y + .5, -.12), .2, m.k, .22, 10); pipe((s * x, y + .5, -.12), (s * x, y + .52, -.12), .14, m.h, .14, 10); gun_at(s * x, y + .5, -.12, False)
    # head: brow, bridge, mouth, fangs
    slab([(-1.55, .62), (1.55, .62), (1.76, 1.25), (1.45, 1.95), (-1.45, 1.95), (-1.76, 1.25)], -.5, 1.32, m.o, .2)
    slab([(-.4, .5), (.4, .5), (.5, 1.0), (.3, 1.6), (-.3, 1.6), (-.5, 1.0)], .75, .62, m.i, .18); panel([(-.32, 1.36, 1.44), (.32, 1.36, 1.44), (.28, 1.64, 1.2), (-.28, 1.64, 1.2)], .03, m.h)
    mouth(0, 1.78, .84, 1.12, 2.68, -.1, .9, 5, m, fr=.17, frame=m.i, bw=.36)
    slab([(-1.15, 2.5), (1.15, 2.5), (.95, 2.84), (-.95, 2.84)], -.5, .42, m.i, .1)
    for x, l in ((.3, .42), (.82, .62)): tooth(x, 2.74, -.2, .17, l, m.c, True, dx=-.03)
    # claws
    for s in (1, -1):
        c = [horn([(s * 3.0, .1, .1, .42, .36), (s * 3.75, .1, .15, .56, .46), (s * 4.12, .95, .12, .46, .4), (s * 3.95, 1.95, .05, .3, .28), (s * 3.3, 3.0, -.05, .005, .005)], m.k, 'ridge', 7),
             slab([(s * 3.05, -.5), (s * 3.8, -.62), (s * 4.45, .1), (s * 4.42, .85), (s * 3.9, .72), (s * 3.5, .55), (s * 3.1, .62)], .22, .52, m.o, .2),
             disc(s * 3.72, .02, .7, .3, .14, m.c, 12), disc(s * 3.72, .02, .82, .17, .08, m.h, 12), horn([(s * 3.95, 1.0, .5, .32, .14), (s * 4.0, 1.2, .48, .32, .14)], m.c, 'box', 1)]
        flap('claw', c, (s * 3.1, .1, .1), s)
    engine_at(1.0, -2.2, -.3, .4); engine_at(2.4, -1.6, -.3, .3); export('boss_1', 24000)

# ---------- captains ----------
def talon(x, y, z, r, a, m, mat=None):
    """Three-fingered grapple: wrist drum and hooked fingers. a = heading in degrees from the nose."""
    obs = [disc(x, y, z - r * .4, r * .62, r * .9, m.o, 10), disc(x, y, z + r * .5, r * .3, r * .12, m.h, 10)]
    for b, l in ((-62, 1), (0, 1.12), (62, 1)):
        t = math.radians(a + b); u = V((math.sin(t), math.cos(t))); n = V((u.y, -u.x)) * (-1 if b > 0 else 1 if b < 0 else 0); p = lambda k, c: V((x, y)) + (u * k + n * c) * r * l
        A, B, C = p(.4, 0), p(1.25, .12), p(2.0, .75 if b else 0); obs.append(horn([(*A, z, r * .3, r * .26), (*B, z + .02, r * .33, r * .28), (*C, z - .1, .004, .004)], mat or m.k, 'ridge', 5))
    return obs
def cap_vashti():
    """THE TITHE-TAKER: a privateer under torn cloth. Broadside decks either hand, two grapples thrown ahead."""
    m = pal()
    horn([(0, -2.2, .05, .3, .3), (0, -1.2, .1, .62, .5), (0, .6, .1, .66, .5), (0, 1.7, .05, .5, .4), (0, 2.3, 0, .3, .22)], m.s, 'box', 3)
    for y0, y1, w0, w1, z in ((-1.75, -.6, .42, .62, .5), (-.5, .55, .64, .64, .54), (.65, 1.45, .6, .48, .5)): slab([(-w0, y0), (w0, y0), (w1, y1), (-w1, y1)], z - .2, .34, m.o, .13)
    mouth(0, 1.35, .9, .34, 2.42, .16, .4, 3, m, fr=.13, frame=m.c); tooth(.2, 2.4, 0, .11, .36, m.c, True)
    slab([(-.26, -.35), (.26, -.35), (.34, .1), (.2, .42), (-.2, .42), (-.34, .1)], .62, .34, m.i, .1); panel([(-.22, .2, 1.06), (.22, .2, 1.06), (.2, .5, .8), (-.2, .5, .8)], .03, m.h)
    stack((0, -.9, .5), (0, -1.9, 1.25), .27, m, m.c)
    for s in (1, -1):
        horn([(s * .5, -.35, .1, .2, .16), (s * 1.6, -.35, .1, .2, .16)], m.k, 'box', 1); horn([(s * .5, .75, .1, .18, .16), (s * 1.6, .75, .1, .18, .16)], m.k, 'box', 1) # outrigger beams
        slab([(s * 1.4, -1.0), (s * 2.1, -1.0), (s * 2.4, -.6), (s * 2.4, 1.15), (s * 1.95, 1.85), (s * 1.4, 1.35)], -.25, .62, m.o, .16)
        slab([(s * 1.52, -.85), (s * 2.02, -.85), (s * 2.12, -.35), (s * 1.52, -.35)], .34, .16, m.c, .07); disc(s * 1.92, .34, .34, .56, .12, m.s, 8)
        for y in (-.42, .26, .94): pipe((s * 2.2, y, .02), (s * 2.75, y, .0), .17, m.k, .17, 10); pipe((s * 2.68, y, .0), (s * 3.02, y, -.01), .21, m.i, .27, 10); pipe((s * 3.02, y, -.01), (s * 3.04, y, -.01), .18, m.h, .18, 10); gun_at(s * 3.02, y, 0, False)
        # torn sails on spars, all hung from one mast root
        root = (s * .55, -.95); spar = lambda x, y, z, w: horn([(*root, .3, w, .11), ((s * .55 + s * x) / 2, (-.95 + y) / 2 + .1, .46, w * .85, .1), (s * x, y, .3, .02, .02)], m.s, 'ridge', 4); sail = [spar(3.95, -1.45, .3, .13), spar(3.2, -3.05, .3, .13), spar(1.35, -3.8, .3, .11)]
        sail += [plate([(s * x, y) for x, y in Q], z, .05, c, bevel=0) for Q, z, c in (
            ([(.7, -1.0), (2.3, -1.12), (3.85, -1.46), (3.42, -1.72), (3.62, -2.08), (3.2, -2.1), (3.44, -2.52), (3.05, -2.56), (3.1, -2.95), (1.95, -1.95)], .3, m.c),
            ([(.68, -1.1), (1.9, -2.0), (3.02, -2.98), (2.6, -2.92), (2.62, -3.32), (2.2, -3.1), (2.05, -3.6), (1.72, -3.36), (1.35, -3.7), (1.0, -2.3)], .26, m.c),
            ([(1.95, -1.1), (2.55, -1.2), (2.55, -2.45), (2.0, -1.98)], .33, m.r), ([(1.62, -1.86), (2.14, -2.26), (1.8, -3.36), (1.6, -3.42), (1.16, -2.78)], .29, m.r))]
        flap('sail', sail, (*root, .3), s)
        # grapples on jointed booms
        b = [horn([(s * .45, 1.25, .1, .17, .15), (s * .95, 1.75, .16, .16, .14), (s * 1.05, 2.3, .1, .13, .12)], m.k, 'box', 4)] + talon(s * 1.05, 2.45, .1, .36, s * 6, m); flap('grapple', b, (s * .45, 1.25, .1), s)
    nozzle(.0, -2.2, .05, .26, m, sym=False); export('cap_vashti', 14000)

def cap_slagmother():
    """THE SLAGMOTHER: one great open crucible, slowly stirred, with five brimming vats clinging to her sides."""
    m = pal(); C0 = (0, -.62)
    slab([(math.sin(t) * 2.15, -.45 + math.cos(t) * 2.15) for t in (math.tau * (i + .5) / 16 for i in range(16))], -.7, 1.0, m.s, .3)
    slab([(math.sin(t) * 1.95, -.5 + math.cos(t) * 1.95) for t in (math.tau * (i + .5) / 16 for i in range(16))], .1, .4, m.i, .16)
    # crucible
    disc(*C0, .5, 1.2, .08, m.h, 28); annulus(*C0, .5, 1.12, 1.52, .4, m.o, 28); disc(*C0, .4, 1.7, .14, m.c, 28)
    st = [cyl((*C0, .72), .3, .5, m.i, seg=10, bevel=0), cyl((*C0, 1.0), .17, .1, m.o, seg=10, bevel=0)]
    for i in range(3):
        t = math.tau * i / 3; u = V((math.cos(t), math.sin(t))); a, b = V(C0) + u * .2, V(C0) + u * .82; st.append(horn([(*a, .72, .13, .12), (*b, .62, .13, .1)], m.i, 'box', 1)); n = V((-u.y, u.x)); q = V(C0) + u * .82; st.append(horn([(*(q - n * .3), .58, .12, .14), (*(q + n * .3), .58, .12, .14)], m.s, 'box', 1))
        e = V(C0) + u * .55 - n * .45; st.append(horn([(*e, .59, .04, .03), (*(e + n * .22), .59, .11, .03), (*(e + n * .4), .59, .02, .03)], m.f, 'ridge', 2)) # stirred streak
    spin('stir', st, (*C0, .6))
    # vats
    for i, (a, r, rad) in enumerate(((58, .8, 2.3), (-58, .8, 2.3), (112, .7, 2.3), (-112, .7, 2.3))):
        x, y, _ = pol(a, rad, 0, C0); s = 1 if a > 0 else -1; o = [cyl((x, y, .1), r * .86, 1.1, m.r, r2=r, seg=14, bevel=0), annulus(x, y, .62, r * .72, r * 1.08, .2, m.k, 18), disc(x, y, .6, r * .76, .1, m.h, 18)]
        fx, fy = x + s * r * .55, y + r * .8; o.append(horn([(x + s * r * .4, y + r * .6, .62, .2, .14), (fx, fy, .5, .15, .12)], m.i, 'box', 1)); o.append(horn([(fx, fy - .05, .56, .1, .06), (fx + s * .04, fy + .28, .3, .11, .08), (fx + s * .04, fy + .62, -.2, .02, .03)], m.h, 'ridge', 3))
        horn([(*pol(a, 1.6, .3, C0), .26, .2), (*pol(a, rad - .4, .3, C0), .26, .2)], m.k, 'box', 1); flap(f'vat{i}', o, (x, y, 0), s)
    for a, L in ((0, 1.0), (28, .8), (-28, .8)): A = pol(a, 1.75, .3, C0); B = pol(a, 1.75 + L * .8, .3 + L, C0); stack(A, B, .34, m, m.c, seg=14)
    # face
    slab([(-1.1, .8), (1.1, .8), (1.25, 1.4), (.95, 2.0), (-.95, 2.0), (-1.25, 1.4)], -.4, .92, m.o, .16); disc(0, 1.2, .5, .52, .12, m.s, 8)
    mouth(0, 1.86, .52, .72, 2.5, -.2, .6, 4, m, fr=.14, frame=m.i); tooth(.24, 2.46, -.3, .14, .4, m.c, True); tooth(.58, 2.36, -.3, .14, .46, m.c, True)
    engine_at(1.0, -2.3, -.3, .35); gun_at(.0, 2.5, 0); export('cap_slagmother', 14000)

def cap_reaver():
    """HOOK AND HALTER: a lopsided raider. One arm is a hook as big as the ship; the other drags a shackle."""
    m = pal()
    horn([(.25, -1.5, .05, .3, .28), (.3, -.6, .1, .56, .44), (.34, .5, .08, .46, .36), (.36, 1.3, 0, .26, .2)], m.o, 'box', 4)
    slab([(-.02, -1.15), (.6, -1.15), (.68, -.1), (-.1, -.1)], .4, .24, m.i, .1); mouth(.35, .68, .66, .25, 1.58, .08, .31, 2, m, fr=.11, frame=m.c)
    panel([(.12, .3, .56), (.56, .3, .56), (.52, .5, .5), (.16, .5, .5)], .03, m.h)
    # the hook
    H = [horn([(-.15, -.5, .1, .4, .3), (-1.15, -.72, .14, .55, .42), (-2.05, .05, .14, .52, .42), (-2.2, 1.15, .1, .4, .34), (-1.55, 2.1, .02, .26, .22), (-.55, 2.35, -.05, .005, .005)], m.k, 'ridge', 8),
         slab([(-.35, -1.0), (-1.3, -1.45), (-2.2, -.95), (-2.72, .0), (-2.45, .32), (-1.62, .1), (-1.1, -.22), (-.35, -.15)], .3, .36, m.o, .17), disc(-1.45, -.62, .62, .3, .14, m.c, 12), disc(-1.45, -.62, .74, .17, .07, m.h, 12), horn([(-2.24, .72, .46, .36, .12), (-2.24, .95, .46, .36, .12)], m.c, 'box', 1),
         horn([(-1.72, .75, .1, .16, .14), (-1.35, 1.0, .06, .12, .1), (-1.2, 1.35, 0, .004, .004)], m.k, 'ridge', 4)]
    flap('hook', H, (-.15, -.5, .1), -1)
    # the shackle
    K = [horn([(.7, -.4, .1, .2, .18), (1.35, -.3, .12, .2, .18)], m.k, 'box', 1), annulus(1.85, .1, .05, .42, .74, .26, m.k, 20), slab([(1.12, -.62), (1.62, -.72), (1.78, -.3), (1.3, -.08)], .16, .3, m.r, .1), box((2.0, .74, .1), (.3, .34, .26), m.c, 0)]
    flap('halter', K, (.7, -.4, .1), 1)
    stack((.05, -.75, .5), (-.05, -1.6, 1.0), .2, m, m.r); stack((.52, -.75, .5), (.6, -1.6, 1.0), .2, m, m.r); nozzle(.27, -1.5, 0, .25, m, sym=False); gun_at(.35, 1.4, 0, False); export('cap_reaver', 10000)

# ---------- IRONWAKE, the war-train ----------
def serpent_head():
    """Locomotive skull: a plough of iron tines, two lamps, a crown of swept horns."""
    m = pal()
    horn([(0, -1.5, 0, .55, .4), (0, -.8, .05, .72, .55), (0, .4, .05, .68, .5), (0, .9, 0, .5, .36)], m.s, 'box', 3)
    pipe((0, -1.2, .4), (0, .45, .36), .44, m.o, .42, 10); pipe((0, -.55, .39), (0, -.3, .38), .5, m.c, .5, 10); pipe((0, .4, .36), (0, .66, .34), .52, m.i, .46, 10)
    panel([(-.3, .5, .84), (.3, .5, .84), (.36, .84, .3), (-.36, .84, .3)], .02, m.s)
    for s in (1, -1):
        disc(s * .62, .55, .2, .24, .36, m.i, 10); disc(s * .62, .55, .56, .17, .04, m.h, 10)
        flap('horn', [horn([(s * .5, -.3, .3, .26, .2), (s * 1.12, -.35, .3, .27, .21), (s * 1.4, -1.0, .3, .17, .14), (s * 1.25, -1.7, .3, .004, .004)], m.o, 'ridge', 6)], (s * .5, -.3, .3), s)
    for x, l in ((0, 1.05), (.3, .92), (.6, .72)): horn([(x * 1.35, .55, .22, .17, .15), (x * 1.15, .55 + l * .55, 0, .17, .15), (x * .55, .7 + l, -.25, .01, .01)], m.c if x != .3 else m.k, 'ridge', 4, sym=x > 0)
    stack((0, -.8, .7), (0, -1.25, 1.3), .24, m, m.r); gun_at(.3, 1.3, 0); export('serpent_head', 6000)
def car(m, w=1.0):
    horn([(0, -1.15, 0, .3, .24), (0, -.6, 0, .42, .3), (0, .6, 0, .42, .3), (0, 1.15, 0, .26, .2)], m.s, 'box', 3)
def serpent_body():
    """Armoured car: a saddle of plate with swept shoulders, furnace chevron on its back, a gun out of each side."""
    m = pal(); car(m); annulus(0, 1.12, 0, .14, .34, .2, m.k, 14); 
    for s in (1, -1):
        slab([(s * .1, .72), (s * .72, .72), (s * 1.0, .3), (s * 1.18, -.95), (s * .82, -.62), (s * .1, -.72)], .02, .46, m.o, .14)
        pipe((s * .7, .12, .06), (s * 1.24, .12, .04), .16, m.i, .16, 10); pipe((s * 1.14, .12, .04), (s * 1.36, .12, .04), .2, m.k, .25, 10); pipe((s * 1.36, .12, .04), (s * 1.38, .12, .04), .16, m.h, .16, 10); gun_at(s * 1.38, .12, .04, False)
    slab([(-.34, -.62), (0, -.36), (.34, -.62), (.34, -.1), (0, .16), (-.34, -.1)], .44, .1, m.i, .04); slab([(-.24, -.42), (0, -.22), (.24, -.42), (.24, -.2), (0, 0), (-.24, -.2)], .52, .06, m.h, .015)
    slab([(-.5, .3), (.5, .3), (.42, .62), (-.42, .62)], .42, .16, m.c, .07); export('serpent_body', 4000)
def serpent_tail():
    """Last car: the plate narrows to an anchor-barb."""
    m = pal(); car(m); annulus(0, 1.12, 0, .14, .34, .2, m.k, 14)
    slab([(-.72, .72), (.72, .72), (.92, .3), (.5, -.6), (-.5, -.6), (-.92, .3)], .02, .46, m.o, .15); slab([(-.5, .3), (.5, .3), (.42, .62), (-.42, .62)], .44, .16, m.c, .07); wheel('vent', 0, -.1, .48, .26, m, 5, m.i)
    horn([(0, -.5, .1, .32, .3), (0, -1.1, .1, .22, .2), (0, -1.9, .05, .005, .005)], m.k, 'ridge', 4)
    for s in (1, -1): flap('barb', [horn([(s * .1, -1.0, .1, .22, .18), (s * .7, -1.25, .1, .24, .19), (s * 1.05, -.75, .1, .15, .12), (s * 1.05, -.2, .1, .004, .004)], m.k, 'ridge', 6)], (s * .1, -1.0, .1), s)
    export('serpent_tail', 4000)

if __name__ == '__main__':
    ALL = [n for n, f in list(globals().items()) if n.split('_')[0] in ('e', 'turret', 'boss', 'cap', 'serpent') and callable(f) and n not in ('engine_at',)]
    for n in (ALL if sys.argv[1:] in ([], ['all']) else sys.argv[1:]): reset(); globals()[n]()
