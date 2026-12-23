"""Facet helpers on top of inkkit for the M1 models (players, Throne, specialists, pickups, captains).
Big planes, one crease each: that is what the ink pass draws well."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import inkkit
from inkkit import *
from kit import _link

def mesh(vs, fs, mats, idx=None, smooth=False):
    """faces with a material index each"""
    mats = mats if isinstance(mats, (list, tuple)) else [mats]
    me = bpy.data.meshes.new('f'); me.from_pydata([tuple(v) for v in vs], [], [tuple(f) for f in fs])
    o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    if idx:
        for p, i in zip(me.polygons, idx): p.material_index = i
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def hull(secs, mat, prof=((0, 1), (1, 0), (.55, -1)), pick=None, x=0, z=0, s=1):
    """Faceted body along Y. secs: (y, half width, top, bottom[, x offset, z offset]). prof: right half of the section, top to
    bottom, as fractions of width and of top/bottom height. pick(i, j) -> material index for segment i, band j (0 = roof)."""
    n = len(prof); vs = []; fs = []; ix = []; first = prof[0][0] == 0; last = prof[-1][0] == 0
    ring = [(a, b) for a, b in prof] + [(-a, b) for a, b in reversed(prof) if a > 0]; m = len(ring)
    for q in secs:
        y, w, t, b = q[:4]; ox = q[4] if len(q) > 4 else 0; oz = q[5] if len(q) > 5 else 0
        for a, c in ring: vs.append((s * (x + ox) + a * w, y, z + oz + (c * t if c > 0 else -c * -b)))
    for i in range(len(secs) - 1):
        for j in range(m):
            k = (j + 1) % m; fs.append((i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j)); jj = min(j, (m - 1 if first else m) - 1 - j) if not (j == m - 1 and not first) else 0
            ix.append(pick(i, max(0, jj)) if pick else 0)
    fs.append(tuple(range(m))); fs.append(tuple((len(secs) - 1) * m + j for j in range(m))); ix += [pick(0, 9) if pick else 0, pick(len(secs) - 2, 9) if pick else 0]
    return mesh(vs, fs, mat, ix)

def inset(pts, d):
    """offset a polygon inwards by d (mitred); keeps the vertex count"""
    n = len(pts); A = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n)); sg = 1 if A > 0 else -1; out = []
    for i in range(n):
        p, q, r = Vector(pts[i - 1][:2]), Vector(pts[i][:2]), Vector(pts[(i + 1) % n][:2]); a = (q - p).normalized(); b = (r - q).normalized()
        na, nb = Vector((-a.y, a.x)) * sg, Vector((-b.y, b.x)) * sg; m = na + nb; k = d / max(.3, 1 + na.dot(nb)); out.append(tuple(q + m * k))
    return out

def slab(pts, z0, z1, ch, mat, top=None, s=1, sym=False):
    """Plate with a wide chamfer (ch wide, ch*0.8 deep). top = second material for the upper face."""
    pts = [(p[0] * s, p[1]) for p in pts]; n = len(pts); d = min(ch * .9, (z1 - z0) * .8); I = inset(pts, ch) if ch else pts
    vs = [(x, y, z0) for x, y in pts] + [(x, y, z1 - d) for x, y in pts] + [(x, y, z1) for x, y in I]; fs = [tuple(range(n)), tuple(range(2 * n, 3 * n))]; ix = [0, 1 if top else 0]
    for r in (0, 1):
        for i in range(n): j = (i + 1) % n; fs.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i)); ix.append(0)
    o = mesh(vs, fs, [mat, top] if top else mat, ix); return mirror(o) if sym else o

def wing(st, mats, s=1, ridge=.34, sym=False):
    """Lifting surface from stations (x, y_front, y_back, z, height): front plane mats[0], rear plane mats[-1], ridge between."""
    mats = mats if isinstance(mats, (list, tuple)) else [mats]; vs = []; fs = []; ix = []; b = len(mats) - 1
    for x, yf, yb, z, h in st: yr = yf + (yb - yf) * ridge; vs += [(s * x, yf, z), (s * x, yr, z + h), (s * x, yb, z), (s * x, yr, z - h * .5)]
    for i in range(len(st) - 1):
        for j, m in ((0, 0), (1, b), (2, b), (3, 0)): k = (j + 1) % 4; fs.append((i * 4 + j, i * 4 + k, i * 4 + 4 + k, i * 4 + 4 + j)); ix.append(m)
    fs += [(0, 1, 2, 3), tuple(range(len(vs) - 4, len(vs)))]; ix += [0, 0]; o = mesh(vs, fs, mats, ix); return mirror(o) if sym else o

def blade(root, tip, w, z0, z1, h, mats, s=1, at=.35, rw=.55, cut=None, bend=0, sym=False):
    """Feather / fin: a pointed ridged vane from root to tip, widest at `at`. mats: [body] or [body, tip colour] with cut = where it changes."""
    a, b = Vector((root[0] * s, root[1])), Vector((tip[0] * s, tip[1])); d = b - a; nn = Vector((-d.y, d.x)).normalized() * s
    mats = mats if isinstance(mats, (list, tuple)) else [mats]; ts = [(0, rw), (at, 1)] + ([(cut, max(.12, 1 - max(0, cut - at) / (1 - at) * .55))] if cut else []) + [(.88 if not cut or cut < .8 else .95, .42 if not cut or cut < .8 else .25)]
    vs = []; fs = []; ix = []
    for t, k in ts:
        p = a + d * t + nn * bend * math.sin(t * math.pi); z = z0 + (z1 - z0) * t; q = nn * w * k / 2; vs += [(*(p - q), z), (*p, z + h * (1 - .5 * t)), (*(p + q), z), (*p, z - h * .5)]
    e = len(vs); vs.append((*b, z1))
    for i in range(len(ts) - 1):
        m = len(mats) - 1 if cut and ts[i][0] >= cut else 0
        for j in range(4): k = (j + 1) % 4; fs.append((i * 4 + j, i * 4 + k, i * 4 + 4 + k, i * 4 + 4 + j)); ix.append(m)
    for j in range(4): fs.append((e - 4 + j, e - 4 + (j + 1) % 4, e)); ix.append(len(mats) - 1 if cut else 0)
    fs.append((0, 1, 2, 3)); ix.append(0); o = mesh(vs, fs, mats, ix); return mirror(o) if sym else o

def revolve(prof, loc, mat, seg=20, axis='Z', smooth=False, a0=0, a1=360, pick=None, sym=False):
    """(r, z) profile turned about an axis; open arcs allowed"""
    full = a1 - a0 >= 360; n = seg if full else seg + 1; vs = []; fs = []; ix = []; m = len(prof)
    for i in range(n):
        a = math.radians(a0 + (a1 - a0) * i / seg)
        for r, z in prof: vs.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        k = (i + 1) % n
        for j in range(m - 1): fs.append((i * m + j, k * m + j, k * m + j + 1, i * m + j + 1)); ix.append(pick(i, j) if pick else 0)
    o = mesh(vs, fs, mat, ix, smooth); R = {'Z': Matrix(), 'Y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y')}[axis]
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.data.transform(Matrix.Translation(loc) @ R); return mirror(o) if sym else o

def ring(loc, r, w, h, mat, seg=28, axis='Z', a0=0, a1=360, sym=False):
    """flat band with a chamfered top: outer radius r, width w, height h"""
    p = [(r - w, -h / 2), (r - w, h * .2), (r - w * .72, h / 2), (r - w * .28, h / 2), (r, h * .2), (r, -h / 2)]; p.append(p[0])
    return revolve(p, loc, mat, seg, axis, a0=a0, a1=a1, sym=sym)
def ball(loc, r, mat, sq=1, seg=20, sym=False):
    p = [(r * math.sin(a), -r * math.cos(a) * sq) for a in (i / 10 * math.pi for i in range(11))]; p[0] = (0, p[0][1]); p[-1] = (0, p[-1][1]); return revolve(p, loc, mat, seg, smooth=True, sym=sym)
def barrel(x, y0, y1, z, r, mat, seg=10, r2=None, muzzle=None, sym=True):
    """gun tube along +Y with an optional muzzle collar"""
    r2 = r2 or r; o = [revolve([(0, y0), (r, y0), (r2, y1), (0, y1)], (x, 0, z), mat, seg, 'Y', sym=sym)]
    if muzzle: o.append(revolve([(0, y1 - r * 1.2), (r2 * 1.6, y1 - r * 1.2), (r2 * 1.6, y1 + r * .8), (0, y1 + r * .8)], (x, 0, z), muzzle, seg, 'Y', sym=sym))
    return o
def nozzle(x, y, z, r, mat, hot, l=.3, seg=12, sym=True):
    """engine bell facing aft, with a glowing throat; adds the flame marker"""
    revolve([(0, y + l), (r * .7, y + l), (r, y), (r * .72, y), (r * .6, y + l * .3)], (x, 0, z), mat, seg, 'Y', sym=sym); revolve([(0, y + l * .2), (r * .74, y + l * .2)], (x, 0, z), hot, seg, 'Y', sym=sym); engine_at(x, y, z, r, sym)
def move(o, loc=(0, 0, 0), rot=(0, 0, 0), k=1, sc=(1, 1, 1)):
    """transform the mesh data (degrees)"""
    from mathutils import Euler
    o.data.transform(Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*(k * v for v in sc), 1))); return o
def ngon(n, r, a0=0, ry=None, c=(0, 0)): return [(c[0] + r * math.cos(math.radians(a0 + i * 360 / n)), c[1] + (ry or r) * math.sin(math.radians(a0 + i * 360 / n))) for i in range(n)]
def sides(name, f, pivot):
    """f(s) -> objects for side s (+1 right, -1 left); makes a flap pair"""
    for s in (1, -1): flap(name, f(s), (pivot[0] * s, pivot[1], pivot[2]), s)

def panel(pts, th, mat, s=1, sym=False):
    """Flat plate through 3D points (x, y, z), th thick downwards. Tilt it with the z values."""
    n = len(pts); vs = [(p[0] * s, p[1], p[2]) for p in pts] + [(p[0] * s, p[1], p[2] - th) for p in pts]
    fs = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; o = mesh(vs, fs, mat); return mirror(o) if sym else o
def vane(a, b, c, d, th, mats, cuts=(), s=1, sym=False):
    """Louvre plate: root edge a-b, tip edge d-c (a, d on the front side), split into colour bands at the fractions in cuts."""
    a, b, c, d = map(Vector, (a, b, c, d)); t = [0, *cuts, 1]; mats = mats if isinstance(mats, (list, tuple)) else [mats]
    return [panel([a.lerp(d, t[i]), b.lerp(c, t[i]), b.lerp(c, t[i + 1]), a.lerp(d, t[i + 1])], th, mats[i % len(mats)], s, sym) for i in range(len(t) - 1)]

REG = {}
def model(tris, **kw):
    def d(f): REG[f.__name__] = (f, tris); return f
    return d
def main(reg):
    names = sys.argv[1:]; names = list(reg) if names == ['all'] or not names else names
    for n in names:
        if n in reg: reset(); reg[n][0](); export(n, reg[n][1])
