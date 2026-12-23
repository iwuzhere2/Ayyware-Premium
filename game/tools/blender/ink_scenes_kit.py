"""Helpers for the story vistas (ink_scenes.py): numpy signed-distance sculpting, dune fields, blocks, tiny people; GLB export
through Blender. z is up. A material is a (name, colour) pair, name = <kind>_<id>[~<stroke><scale>] (see tools/ink/vista.js)."""
import sys, os, math, numpy as np
# needs bpy, numpy, scikit-image (set INK_PYLIB to a folder holding it if it is not installed)
sys.path.append(os.environ.get('INK_PYLIB', '/tmp/claude-0/s/666842114555/scratchpad/scn/pylib'))
import bpy
from skimage.measure import marching_cubes
rng = np.random.default_rng(7); _mats = {}; _n = [0]
def begin(seed=7):
    global rng; bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear(); _n[0] = 0; rng = np.random.default_rng(seed); globals()['rng'] = rng
def R(a, b): return float(rng.uniform(a, b))
def _lin(h):
    h = h.lstrip('#'); f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
def _mat(m):
    if m in _mats: return _mats[m]
    q = bpy.data.materials.new(m[0]); q.use_nodes = True; q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*_lin(m[1]), 1); _mats[m] = q; return q
def mesh(v, f, mat, angle=35, shadow=True):
    """v (n,3), f list/array of faces. angle: creases sharper than this stay sharp; None = flat."""
    v = np.asarray(v, float); me = bpy.data.meshes.new('m')
    if isinstance(f, np.ndarray):
        k = f.shape[1]; me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); me.update(calc_edges=True)
    else: me.from_pydata(v.tolist(), [], [list(map(int, q)) for q in f]); me.update()
    me.materials.append(_mat(mat)); _n[0] += 1; o = bpy.data.objects.new(f"{'' if shadow else 'noshadow_'}{_n[0]:04d}", me); bpy.context.scene.collection.objects.link(o)
    if angle is not None:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(angle))
    return o
def export(path):
    bpy.ops.object.select_all(action='SELECT'); os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_animations=False)
    print('EXPORT', os.path.basename(path), _n[0], 'objects', os.path.getsize(path) // 1024, 'KB', flush=True)
# ---- noise
def _h(i, j, s=0):
    n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + s * 1442695041) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
def vn(x, y, s=0):
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10); a = _h(i, j, s); b = _h(i + 1, j, s); c = _h(i, j + 1, s); d = _h(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
def fbm(x, y, o=4, s=0):
    t = 0; a = .5
    for k in range(o): t = t + a * vn(x, y, s + k); x, y, a = x * 2.03 + 7.1, y * 2.03 + 3.3, a * .5
    return t
def vn3(p, s=0):
    z = p[:, 2]; k = np.floor(z); u = z - k; u = u * u * (3 - 2 * u); a = vn(p[:, 0] + k * 17.3, p[:, 1] + k * 9.1, s); b = vn(p[:, 0] + (k + 1) * 17.3, p[:, 1] + (k + 1) * 9.1, s); return a + (b - a) * u
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# ---- sdf (p is (n,3))
A = lambda *a: np.array(a, float)
def ell(p, c, r): q = (p - A(*c)) / A(*r); k = np.linalg.norm(q, axis=1); k2 = np.linalg.norm(q / A(*r), axis=1); return k * (k - 1) / np.maximum(k2, 1e-9)
def cap(p, a, b, ra, rb=None):
    a, b = A(*a), A(*b); rb = ra if rb is None else rb; ab = b - a; h = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - h[:, None] * ab, axis=1) - (ra + (rb - ra) * h)
def bx(p, c, h, r=0): q = np.abs(p - A(*c)) - (A(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rot(p, deg, ax='z', c=(0, 0, 0)):
    a = math.radians(deg); q = p - A(*c); i, j = {'z': (0, 1), 'x': (1, 2), 'y': (2, 0)}[ax]; o = q.copy(); o[:, i] = q[:, i] * math.cos(a) + q[:, j] * math.sin(a); o[:, j] = -q[:, i] * math.sin(a) + q[:, j] * math.cos(a); return o + A(*c)
def sculpt(fn, lo, hi, cell, mat, angle=38, at=(0, 0, 0), scale=1, yaw=0, tf=None):
    lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / cell).astype(int) + 1; xs = [lo[i] + np.arange(n[i]) * cell for i in range(3)]; D = np.empty(n, np.float32); yy, zz = np.meshgrid(xs[1], xs[2], indexing='ij')
    for i in range(0, n[0], 8):
        b = xs[0][i:i + 8]; P = np.stack([np.repeat(b, yy.size), np.tile(yy.ravel(), len(b)), np.tile(zz.ravel(), len(b))], 1); D[i:i + 8] = fn(P).reshape(len(b), n[1], n[2])
    D[0], D[-1] = np.maximum(D[0], cell), np.maximum(D[-1], cell); D[:, 0] = np.maximum(D[:, 0], cell); D[:, -1] = np.maximum(D[:, -1], cell); D[:, :, 0] = np.maximum(D[:, :, 0], cell); D[:, :, -1] = np.maximum(D[:, :, -1], cell)
    v, f, _, _ = marching_cubes(D, 0); v = v * cell + lo; f = f[:, ::-1]
    if tf: v = tf(v)
    if mat is None: return v, f.copy()
    return mesh(place(v, at, scale, yaw), f.copy(), mat, angle)
def place(v, at=(0, 0, 0), scale=1, yaw=0):
    v = np.asarray(v, float) * scale; a = math.radians(yaw); c, s = math.cos(a), math.sin(a); return np.stack([v[:, 0] * c - v[:, 1] * s + at[0], v[:, 0] * s + v[:, 1] * c + at[1], v[:, 2] + at[2]], 1)
# ---- solids
def block(c, d, mat, yaw=0, taper=0, pitch=0, roll=0, jit=0):
    """box centred at c with full dims d; taper shrinks the top."""
    x, y, z = d[0] / 2, d[1] / 2, d[2] / 2; t = 1 - taper; v = A((-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)).reshape(8, 3)
    if jit: v = v + rng.uniform(-jit, jit, v.shape)
    v = -rot(-v, pitch, 'x') if pitch else v; v = rot(v, roll, 'y') if roll else v
    return mesh(place(v, c, 1, yaw), [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, None)
def prism(poly, y0, y1, mat, at=(0, 0, 0), yaw=0, scale=1, pitch=0, angle=30, top=1):
    """polygon in (x, z), extruded along y from y0 to y1."""
    n = len(poly); cx = sum(p[0] for p in poly) / n; v = [(x, y0, z) for x, z in poly] + [(cx + (x - cx) * top, y1, z) for x, z in poly]; v = A(*v).reshape(-1, 3)
    if pitch: v = rot(v, pitch, 'x')
    return mesh(place(v, at, scale, yaw), [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], mat, angle)
def slab(poly, z0, z1, mat, at=(0, 0, 0), yaw=0, scale=1, taper=1, angle=30):
    """polygon in plan (x, y), from z0 up to z1."""
    n = len(poly); v = [(x, y, z0) for x, y in poly] + [(x * taper, y * taper, z1) for x, y in poly]
    return mesh(place(A(*v).reshape(-1, 3), at, scale, yaw), [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, angle)
def lathe(prof, mat, at=(0, 0, 0), seg=48, scale=1, a0=0, a1=360, angle=30, sq=None, yaw=0):
    """prof: [(radius, z)], revolved about z."""
    full = abs(a1 - a0) >= 360; m = seg if full else seg + 1; n = len(prof); v = []
    for i in range(m):
        a = math.radians(a0 + (a1 - a0) * i / seg); ca, sa = math.cos(a), math.sin(a); k = 1 if not sq else (abs(ca) ** sq + abs(sa) ** sq) ** (-1 / sq); v += [(r * ca * k, r * sa * k, z) for r, z in prof]
    f = [(i * n + j, ((i + 1) % m) * n + j, ((i + 1) % m) * n + j + 1, i * n + j + 1) for i in range(seg) for j in range(n - 1)]; return mesh(place(v, at, scale, yaw), f, mat, angle)
def tube(path, rad, mat, seg=10, flat=1, angle=40, close=True, up=(0, 0, 1)):
    """swept tube; rad scalar or list; flat squashes across `up`."""
    P = np.asarray(path, float); n = len(P); r = np.broadcast_to(np.asarray(rad, float), (n,)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; v = []
    U = A(*up); s = np.cross(T, U); bad = np.linalg.norm(s, axis=1) < 1e-3; s[bad] = (1, 0, 0); s /= np.linalg.norm(s, axis=1)[:, None]; u = np.cross(s, T)
    for i in range(n):
        for k in range(seg): a = k / seg * math.tau; v.append(P[i] + r[i] * (math.cos(a) * s[i] + math.sin(a) * u[i] * flat))
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(n - 1) for k in range(seg)]
    if close: f += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
    return mesh(v, f, mat, angle)
def sheet(fn, nu, nv, mat, angle=60, shadow=True):
    """fn(u, v) -> x, y, z arrays, u, v in 0..1: cloth, sails, walls."""
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); x, y, z = fn(u, v); P = np.stack([np.broadcast_to(np.asarray(q, float), u.shape).ravel() for q in (x, y, z)], 1); i = np.arange(nu * nv).reshape(nu, nv); return mesh(P, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), mat, angle, shadow)
def terrain(cam, fn, mat, r0=3, r1=9000, head=90, half=48, nr=420, na=420, angle=28, power=1):
    """height field on a fan that opens away from the camera: detail stays constant in screen space. head: compass of view, 90 = +y."""
    r = r0 * (r1 / r0) ** (np.linspace(0, 1, nr) ** power); a = np.radians(head + np.linspace(half, -half, na)); rr, aa = np.meshgrid(r, a, indexing='ij'); x = cam[0] + rr * np.cos(aa); y = cam[1] + rr * np.sin(aa); z = fn(x, y); i = np.arange(nr * na).reshape(nr, na)
    return mesh(np.stack([x.ravel(), y.ravel(), z.ravel()], 1), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), mat, angle)
def dunes(x, y, lam=120, h=.1, ang=20, warp=.9, s=0, sharp=.70, sub=.18):
    """crescent dunes: long windward slope, sharp crest, short slip face."""
    a = math.radians(ang); u = (x * math.cos(a) + y * math.sin(a)) / lam; w = (-x * math.sin(a) + y * math.cos(a)) / lam; u = u + (fbm(u * .45, w * .55, 2, s) - .5) * warp * 3.2; f = u - np.floor(u); i = np.floor(u)
    t = np.where(f < sharp, f / sharp, (1 - f) / (1 - sharp)); t = np.where(f < sharp, t ** 1.5, t ** .85); amp = .35 + 1.1 * vn(w * .6 + i * 3.7, i * 1.3, s + 5)
    z = lam * h * t * amp
    if sub: z = z + dunes(x, y, lam * .29, h * .8, ang + 24, warp, s + 11, sharp, 0) * sub * 2
    return z
# ---- people. Tiny, read by silhouette: a cloak, a head, a gesture.
def person(at, mat, skin=None, h=1.8, yaw=0, wind=.5, staff=None, arm=None, walk=.0, cell=.045, hood=True, seed=0):
    """yaw 0 looks along +y. wind: how far the cloak streams to local +x."""
    def f(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; t = np.clip(z / 1.45, 0, 1); q = p.copy(); q[:, 0] = x - wind * .5 * (1 - t) ** 1.3 * sstep(-.2, .35, x) * 1.0 - wind * .10 * (1 - t); th = np.arctan2(q[:, 1], q[:, 0]); w = .40 - .24 * t ** .8 + .035 * np.sin(th * 5 + z * 2 + seed) * (1 - t)
        body = (np.sqrt(q[:, 0] ** 2 + (q[:, 1] * 1.35) ** 2) - w) * .75; body = np.maximum(body, np.maximum(z - 1.5, .10 + .12 * np.sin(q[:, 0] * 7 + seed) * wind - z)); sh = ell(p, (0, 0, 1.42), (.25, .15, .13)); d = smin(body, sh, .08); d = smin(d, ell(p, (0, .03, 1.66), (.115, .135, .16) if hood else (.09, .10, .125)), .05 if hood else .025)
        for sx in (-1, 1): d = np.minimum(d, cap(p, (sx * .09, walk * sx * .22, 0.03), (sx * .07, 0, .6), .055, .07))
        if arm: d = smin(d, cap(p, (.2 if arm[0] > 0 else -.2, 0, 1.4), arm, .06, .04), .05)
        return d
    k = h / 1.8; o = sculpt(f, (-.75, -.6, 0), (1.35, .75 if not arm else .95, 1.9 if not arm else 2.3), cell, mat, 50, at, k, yaw)
    if staff: tube(place([(-.36, .22, 0), (-.34, .2, staff)], at, k, yaw), .022 * k, staff_mat, 5)
    return o
staff_mat = ('p_staff', '#3a2a28')

_pc = {}
def crowd(spots, mats, h=1.8, wind=.4, yaw=0, cell=.09, arms=.0, variants=3, dyaw=40):
    """many small people as one mesh per colour. spots: [(x, y, z)]; arms: share with an arm raised."""
    def var(k, up):
        key = (k, up, wind, cell)
        if key not in _pc: _pc[key] = _pv(k, up, wind, cell)
        return _pc[key]
    b = {}
    for p in spots:
        m = mats[int(rng.integers(len(mats)))]; v, f = var(int(rng.integers(variants)), bool(rng.random() < arms)); L = b.setdefault(m, ([], [], [0])); L[0].append(place(v, p, h / 1.8 * R(.88, 1.1), yaw + R(-dyaw, dyaw))); L[1].append(f + L[2][0]); L[2][0] += len(v)
    for m, (v, f, _) in b.items(): mesh(np.concatenate(v), np.concatenate(f), m, 60)
def _pv(k, up, wind, cell):
    def f(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; t = np.clip(z / 1.45, 0, 1); q = p.copy(); q[:, 0] = x - wind * .45 * (1 - t) ** 1.3 * sstep(-.2, .35, x); d = (np.sqrt(q[:, 0] ** 2 + (q[:, 1] * 1.3) ** 2) - (.37 - .20 * t ** .8)) * .75; d = np.maximum(d, np.maximum(z - 1.5, .02 - z)); d = smin(d, ell(p, (0, 0, 1.42), (.25, .16, .13)), .06); d = np.minimum(d, ell(p, (0, .02, 1.68 - .03 * k), (.13, .14, .17)))
        if up: d = np.minimum(d, cap(p, (.2, 0, 1.4), (.34 + .1 * k, .05, 2.05), .075, .06))
        if k == 1: d = np.minimum(d, cap(p, (-.34, .1, 0), (-.34, .1, 2.2), .05))
        return d
    return sculpt(f, (-.6, -.5, 0), (.9, .5, 2.3), cell, None)
def puffs(path, rad, mat, n=40, jit=.5, cell=None, s=3, grow=1, squash=1):
    """billowing smoke: hard-creased union of balls along a path; rad: [start, end]."""
    P = np.asarray(path, float); t = np.sort(rng.random(n)); k = t * (len(P) - 1); i = np.minimum(k.astype(int), len(P) - 2); c = P[i] + (P[i + 1] - P[i]) * (k - i)[:, None]; r = (rad[0] + (rad[1] - rad[0]) * t ** grow) * rng.uniform(.55, 1.1, n); c = c + rng.normal(0, 1, (n, 3)) * r[:, None] * jit
    lo, hi = (c - r[:, None] * 1.1).min(0), (c + r[:, None] * 1.1).max(0); cell = cell or max(hi - lo) / 110
    def f(p):
        d = np.full(len(p), 1e9)
        for q, a in zip(c, r): d = np.minimum(d, np.linalg.norm((p - q) * A(1, 1, squash), axis=1) - a)
        return d
    return sculpt(f, lo, hi, cell, mat, 45)
