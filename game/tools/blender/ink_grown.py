"""Organic modelling helpers for the Lattice and the Riftborn (used by ink_lattice.py / ink_riftborn.py).

Everything is smooth-shaded with crisp creases where the form folds (ink lines land on creases and between materials).
`with part(side) as obs:` collects the objects made inside and mirrors them for side=-1, so wings can be flap nodes.
Points are (x, y, z, r...) and are Catmull-Rom smoothed.
"""
import sys, os, contextlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import inkkit
from inkkit import *
_xf, _rec = [Matrix()], []

@contextlib.contextmanager
def part(side=1, m=None):
    obs = []; _rec.append(obs); _xf.append(_xf[-1] @ Matrix.Diagonal((side, 1, 1, 1)) @ (m or Matrix()))
    try: yield obs
    finally: _rec.pop(); _xf.pop()
at = lambda x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1: Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Scale(s, 4)
def put(bm, mat, ang=36):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    M_ = _xf[-1]; me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); me.transform(M_)
    if M_.determinant() < 0: me.flip_normals()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(ang)); me.materials.append(mat)
    o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o)
    for r in _rec: r.append(o)
    return o
def cr(pts, n):
    """Catmull-Rom through pts (any dimension), n samples per span."""
    if len(pts) < 3 or n < 2: return [tuple(p) for p in pts] if n < 2 else [tuple(a + (b - a) * i / n for a, b in zip(pts[0], pts[-1])) for i in range(n + 1)]
    P_ = [tuple(2 * a - b for a, b in zip(pts[0], pts[1]))] + list(pts) + [tuple(2 * a - b for a, b in zip(pts[-1], pts[-2]))]; out = []
    for i in range(1, len(P_) - 2):
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(*P_[i - 1:i + 3])))
    return out + [tuple(pts[-1])]
def _frames(P_, up=(0, 0, 1)):
    V = [Vector(p[:3]) for p in P_]; F = []; u = Vector(up)
    for i in range(len(V)):
        T_ = (V[min(i + 1, len(V) - 1)] - V[max(i - 1, 0)]).normalized(); s = T_.cross(u)
        if s.length < .05: s = T_.cross(Vector((0, 1, .01)))
        s.normalize(); u = s.cross(T_).normalized(); F.append((V[i], T_, s, u))
    return F
def grow(pts, mat, sides=10, n=4, flat=1, ridge=0, seg=0, amp=.25, up=(0, 0, 1), ang=36, roll=0):
    """Closed organic tube/body. pts (x,y,z,r) or (x,y,z,rx,rz). ridge>0 pinches a crease along the top; seg makes overlapping rings."""
    P_ = [p if len(p) == 5 else (*p, p[3] * flat) for p in pts]; P_ = cr(P_, n)
    if seg:   # resample as overlapping ring plates
        Q = []; L = len(P_) - 1
        def smp(t): i = min(int(t * L), L - 1); f = t * L - i; return tuple(a + (b - a) * f for a, b in zip(P_[i], P_[i + 1]))
        for k in range(seg):
            a, b = smp(k / seg), smp((k + 1) / seg); Q += [(*a[:3], a[3] * (1 - amp), a[4] * (1 - amp)), (*(x + (y - x) * .9 for x, y in zip(a[:3], b[:3])), b[3] * (1 + amp * .3), b[4] * (1 + amp * .3))]
        P_ = Q + [smp(1)]
    F = _frames(P_, up); bm = bmesh.new(); R_ = []
    for (c, T_, s, u), p in zip(F, P_):
        rg = []
        for i in range(sides):
            a = i / sides * math.tau + math.radians(roll); w, h = math.cos(a), math.sin(a)
            if ridge: w *= 1 - ridge * max(0, h) ** 2 * .8; h *= 1 + ridge * max(0, h) ** 6
            rg.append(bm.verts.new(c + s * w * max(p[3], 1e-4) + u * h * max(p[4], 1e-4)))
        R_.append(rg)
    for A, B in zip(R_, R_[1:]):
        for i in range(sides): bm.faces.new((A[i], A[(i + 1) % sides], B[(i + 1) % sides], B[i]))
    for r in (R_[0], R_[-1]): bm.faces.new(r)
    return put(bm, mat, ang)
def leaf(pts, mat, fold=.3, roll=0, n=5, nv=2, bow=0, up=(0, 0, 1), thick=0, wavy=0, k=5):
    """Blade / scale / petal: pts (x,y,z,halfwidth). fold>0 roofs it (crease on the midrib), fold<0 cups it. bow curves smoothly instead."""
    P_ = cr(pts, n); F = _frames(P_, up); bm = bmesh.new(); R_ = []; cr_, sr = math.cos(math.radians(roll)), math.sin(math.radians(roll))
    for j, ((c, T_, s, u), p) in enumerate(zip(F, P_)):
        s2, u2 = s * cr_ + u * sr, u * cr_ - s * sr; rg = []; w = max(p[3], 1e-4) * (1 + wavy * math.sin(j / (len(P_) - 1) * math.pi * 2 * k))
        for i in range(-nv, nv + 1): v = i / nv; rg.append(bm.verts.new(c + s2 * v * w - u2 * (fold * abs(v) + bow * v * v) * w))
        R_.append(rg)
    for A, B in zip(R_, R_[1:]):
        for i in range(len(A) - 1): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
    if thick: bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    return put(bm, mat, 40)
def sheet(f, nu, nv, mat, ang=40, closed=False):
    """Surface from f(u, v) -> (x, y, z)."""
    bm = bmesh.new(); g = [[bm.verts.new(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            try: bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            except ValueError: pass
    return put(bm, mat, ang)
def lathe(prof, mat, loc=(0, 0, 0), seg=28, f=None, sc=(1, 1, 1), ang=36):
    """Revolve [(r, z)] about up. f(a, r) scales the radius: lobes, scallops."""
    f = f or (lambda a, r: 1); n = len(prof) - 1
    def g(u, v): r, z = prof[round(v * n)]; a = u * math.tau; k = f(a, r) * r; return (loc[0] + math.cos(a) * k * sc[0], loc[1] + math.sin(a) * k * sc[1], loc[2] + z * sc[2])
    return sheet(g, seg, n, mat, ang)
def cap(loc, r, t0, t1, mat, d=(0, 0, 1), seg=24, nv=5, sc=(1, 1, 1)):
    """Zone of a sphere looking along d. t0/t1 are polar angles in degrees, or functions of phi (0 = to the right, 90 = nose)."""
    q = Vector(d).normalized(); x = Vector((0, 1, 0)).cross(q).normalized(); y = q.cross(x); A = t0 if callable(t0) else lambda p: t0; B = t1 if callable(t1) else lambda p: t1
    def g(u, v): p = u * math.tau; t = math.radians(A(p) + (B(p) - A(p)) * v); e = x * math.cos(p) * math.sin(t) * sc[0] + y * math.sin(p) * math.sin(t) * sc[1] + q * math.cos(t) * sc[2]; return tuple(Vector(loc) + e * r)
    return sheet(g, seg, nv, mat, 50)
def almond(w, h, p=1.0, rot=0): return lambda a: 1 / ((abs(math.cos(a + rot) / w)) ** (1 + p) + (abs(math.sin(a + rot) / h)) ** (1 + p)) ** (1 / (1 + p))
def eye(loc, r, white, iris, dark, d=(0, .35, 1), ir=48, pu=22, slit=None, shine=None, ring=None, seg=24):
    """Bold cartoon eye: white, iris (with an optional dark ring), pupil (slit=(w,h) in degrees for an almond pupil), shine."""
    cap(loc, r, 0, 100, white, d, seg, 6); cap(loc, r * 1.03, 0, ir, iris, d, seg, 4)
    if ring: cap(loc, r * 1.05, ir - 9, ir + 3, ring, d, seg, 1)
    cap(loc, r * 1.07, 0, almond(*slit) if slit else pu, dark, d, seg, 3)
    if shine: q = Vector(d).normalized(); cap(Vector(loc), r * 1.1, 0, 8, shine, (q + Vector((-.36, .12, 0)) * (-1 if d[1] < 0 else 1)).normalized(), 8, 1)
def oculus(loc, r, k, d=(0, .3, 1), open=(64, 40), slit=(11, 38), lid=None, seg=24, ring=True):
    """The Lattice's eye: hooded almond lids, lit iris with a dark band, upright slit."""
    cap(loc, r, 0, 95, k.w, d, seg, 5); cap(loc, r * 1.03, 0, 50, k.g, d, seg, 3)
    if ring: cap(loc, r * 1.05, 44, 52, k.k, d, seg, 1)
    cap(loc, r * 1.06, 0, almond(*slit, p=.35), k.k, d, seg, 3)
    if lid: a = almond(*open, p=.45); cap(loc, r * 1.17, a, 118, lid, d, seg, 5); cap(loc, r * 1.17, a, lambda p: a(p) - 5, k.k, d, seg, 1)
def lens(loc, r, mat, w, h, d=(0, 0, 1), rz=0, dark=None):
    """A blind lit organ: an almond patch of light on a dark socket."""
    s = 1 if d[0] >= 0 else -1; m = almond(w, h, .35, math.radians(rz) * s)
    if dark: cap(loc, r * .97, 0, 100, dark, d, 16, 5)
    cap(loc, r * 1.05, 0, m, mat, d, 16, 3)
