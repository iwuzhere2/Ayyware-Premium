"""Costume parts for the portraits: tubes, lathes, shells grown from the body, hair locks, simulated cloth, inked backdrops."""
import hashlib, pickle
from people_draw import *
from mathutils.bvhtree import BVHTree
CACHE = os.environ.get('PEOPLE_CACHE', '/tmp/claude-0/s/666842114555/scratchpad/people/cache'); os.makedirs(CACHE, exist_ok=True)
V3 = lambda *a: np.array(a, float)
def unit(a): a = np.asarray(a, float); return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
def grid_faces(n, m, cu=False, cv=False):
    F = []
    for i in range(n if cu else n - 1):
        for j in range(m if cv else m - 1): F.append((i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j))
    return F
def tube_g(path, r, n=10, prof=None, flat=1., up=None, cap=True, smooth=10, twist=0.):
    p = spline(path, smooth) if smooth and len(path) > 2 else np.asarray(path, float); m = len(p); t = unit(np.gradient(p, axis=0)); u = np.linspace(0, 1, m); R = np.full(m, float(r)) if np.isscalar(r) else np.interp(u, np.linspace(0, 1, len(r)), r)
    if prof is not None: R = R * np.interp(u, np.linspace(0, 1, len(prof)), prof)
    if up is None: 
        a = V3(0, 0, 1) if abs(t[0, 2]) < .9 else V3(1, 0, 0); U = [unit(np.cross(np.cross(t[0], a), t[0]))]
        for i in range(1, m): q = U[-1] - t[i] * (U[-1] @ t[i]); U.append(unit(q))
        U = np.array(U)
    else: U = up if np.ndim(up) == 2 else np.repeat(np.asarray(up, float)[None], m, 0); U = unit(U - t * (U * t).sum(1)[:, None])
    S = np.cross(t, U); a = np.linspace(0, 2 * np.pi, n, endpoint=False); tw = (u * twist)[:, None]; ca, sa = np.cos(a[None] + tw), np.sin(a[None] + tw); v = (p[:, None] + (S[:, None] * ca[..., None] + U[:, None] * sa[..., None] * flat) * R[:, None, None]).reshape(-1, 3); F = grid_faces(m, n, False, True)
    if cap: F += [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]
    return v, F
def tube(name, path, r, col, kind='cloth', n=10, prof=None, flat=1., up=None, smooth=10, twist=0., **k): v, F = tube_g(path, r, n, prof, flat, up, True, smooth, twist); return mesh(name, v, F, col, kind, **k)
def frame(ax, up=(0, 0, 1)):
    z = unit(ax); u = np.asarray(up, float); 
    if abs(unit(u) @ z) > .98: u = V3(0, 1, 0)
    x = unit(np.cross(u, z)); return np.stack([x, np.cross(z, x), z], 1)  # columns
def lathe(name, prof, at, ax, col, kind='metal', n=28, up=(0, 0, 1), sx=1., sy=1., **k):
    """prof: [(radius, height along ax)]"""
    M = frame(ax, up); a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = np.array([[r * np.cos(t) * sx, r * np.sin(t) * sy, h] for r, h in prof for t in a]) @ M.T + np.asarray(at, float); F = grid_faces(len(prof), n, False, True) + [tuple(range(n))[::-1], tuple(range((len(prof) - 1) * n, len(prof) * n))]; k.setdefault('sharp', 35); return mesh(name, v, F, col, kind, **k)
def loft(name, rings, col, kind='cloth', closed=True, cap=False, **k):
    r = np.array(rings, float); n, m = r.shape[:2]; F = grid_faces(n, m, False, closed)
    if cap: F += [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]
    return mesh(name, r.reshape(-1, 3), F, col, kind, **k)
def sheet(name, fn, nu, nv, col, kind='cloth', cu=False, ref_uv=True, **k):
    U, Vv = np.linspace(0, 1, nu, endpoint=not cu), np.linspace(0, 1, nv); v = np.array([fn(a, b) for a in U for b in Vv]); uv = np.array([(a, b, 0) for a in U for b in Vv]); return mesh(name, v, grid_faces(nu, nv, cu), col, kind, ref=uv if ref_uv else None, **k)
def ball(name, at, r, col, kind='metal', sc=(1, 1, 1), M=np.eye(3), n=20, **k):
    a = np.linspace(-np.pi / 2, np.pi / 2, n // 2 + 1); b = np.linspace(0, 2 * np.pi, n, endpoint=False); v = np.array([[np.cos(e) * np.cos(t), np.cos(e) * np.sin(t), np.sin(e)] for e in a for t in b]) * r * np.array(sc) @ M.T + np.asarray(at, float); return mesh(name, v, grid_faces(len(a), n, False, True), col, kind, **k)
def plate(name, pts, th, at, M, col, kind='metal', bend=0., **k):
    """flat outline pts (x, y) extruded by th, M columns = x, y, normal; bend curves it around y"""
    p = np.asarray(pts, float); n = len(p); f = lambda z: np.c_[p[:, 0], p[:, 1], z - bend * p[:, 0] ** 2]; b = .82; c = p.mean(0); q = c + (p - c) * b; top = np.c_[q[:, 0], q[:, 1], th - bend * q[:, 0] ** 2]
    v = np.r_[f(-th * .5), f(th * .4), top] @ np.asarray(M).T + np.asarray(at, float); F = [tuple(range(n))[::-1], tuple(range(2 * n, 3 * n))] + [(i + a, (i + 1) % n + a, (i + 1) % n + a + n, i + a + n) for i in range(n) for a in (0, n)]; k.setdefault('smooth', False); return mesh(name, v, F, col, kind, **k)
# ---- body-based
def shell(P, name, keep, off, col, kind='cloth', disp=None, sub_=2, solid=.004, **k):
    """garment grown from the body: keep(ref xyz array) -> signed field (metres, > 0 = cloth), cut exactly at zero; off metres (or fn(ref)); disp(ref) extra offset"""
    n = neutral(); F = B.faces(); fd = np.asarray(keep(n), float); fd = np.where(fd == 0, -.001, fd); F = [f for f in F if (fd[f] > 0).any()]; u = np.unique(np.concatenate([np.array(f) for f in F])); m = -np.ones(len(n), int); m[u] = np.arange(len(u)); F = [[m[j] for j in f] for f in F]; v = P.v[u]
    N = np.zeros_like(v)
    for f in F: q = v[f]; c = np.cross(q[1] - q[0], q[2] - q[0]); N[f] += unit(c)
    N = unit(N); d = off(n[u]) if callable(off) else np.full(len(u), off)
    if disp is not None: d = d + disp(n[u])
    return mesh(name, v + N * np.asarray(d)[:, None], F, col, kind, ref=n[u], cut=fd[u], sub=sub_, solid=solid, **k)
HC = V3(0, -.01, .79)
class Head:
    """surface queries on the unposed head; az 0 = face, + = sitter's left, 180 = back; el 90 = crown. All points are rest space: use P.hp()"""
    def __init__(s, P): u, F = sub(P.v0, 'body'); s.b = BVHTree.FromPolygons(P.v0[u].tolist(), F); s.P = P; s.c = HC + (P.v0[B.group('joint-head-2')].mean(0) - neutral()[B.group('joint-head-2')].mean(0))
    def dir(s, az, el): a, e = np.radians(az), np.radians(el); return V3(np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e))
    def at(s, az, el, lift=0.):
        d = s.dir(az, el); h = s.b.ray_cast(Vector(s.c + d * .4), Vector(-d)); p = np.array(h[0]) if h[0] is not None else s.c + d * .1; return p + d * lift
    def out(s, p, lift):  # push a free point outside the head
        h = s.b.find_nearest(Vector(p)); q, n = np.array(h[0]), np.array(h[1]); d = (p - q) @ n; return p if d > lift else q + n * lift
    def lock(s, pts, w, col, prof=(.55, 1, 1, .75, .05), flat=.35, name='hair', n=8, line=.8, free=False, **k):
        """pts: (az, el, lift) triples or ('f', x, y, z) free rest-space points"""
        p = np.array([s.at(*q) if not isinstance(q[0], str) else V3(*q[1:]) if q[0] == 'v' else s.P.n2v(q[1:])[0] for q in pts]); q = spline(p, 8); q = q if free else np.array([s.out(a, .002) for a in q]); up = q - (s.c + V3(0, .01, -.02)); up[:, 2] *= .5; v, F = tube_g(q, w, n, prof, flat, up, True, 0); return mesh(name + str(len(OBJ)), s.P.hp(v), F, col, k.pop('kind', 'hair'), line=line, **k)
    def fall(s, a0, e0, a1, L, wind=(0, 0), lift=.018, w=.015, col='#33262b', e1=4, curl=0., **k):
        """lock from the parting (a0, e0) over the skull to azimuth a1, then hanging L metres, blown by wind (x, y) metres at the tip"""
        A = [s.at(a0, e0, .010), s.at(a0 + (a1 - a0) * .45, e0 + (e1 - e0) * .35, lift), s.at(a0 + (a1 - a0) * .85, e0 + (e1 - e0) * .7, lift * 1.15), s.at(a1, e1, lift)]; o = unit(s.dir(a1, 0)); b = A[-1]; W_ = V3(wind[0], wind[1], 0)
        A += [b + V3(0, 0, -L * .5) + W_ * .22 + o * curl * .5, b + V3(0, 0, -L) + W_ - o * curl]; return s.lock([('v', *q) for q in A], w, col, **k)
    def cap(s, name, keep, off, col, kind='hair', **k): return shell(s.P, name, keep, off, col, kind, **k)
def scalp(n, back=.70, up=0., temple=0.):  # signed hair region in neutral coordinates
    x, y, z = n.T; ax = np.abs(x); return np.minimum(z - np.interp(y, [-.14, -.115, -.09, -.05, -.02, .02, .09], [.832 + up, .826 + up, .805 + up, .782 + temple, .765, .73, back]), z - back)
AND = lambda *a: np.minimum.reduce([np.asarray(q, float) for q in a])
OR = lambda *a: np.maximum.reduce([np.asarray(q, float) for q in a])
# ---- cloth simulation (cached)
def drape(key, v, F, colliders, frames=45, pins=None, stiff=8, bend=.6, mass=.35, thick=.006, wind=None, gravity=1., shrink=None, damp=3, selfc=False, speed=1.):
    v = np.asarray(v, float); h = hashlib.md5(pickle.dumps((np.round(v, 5), len(F), [np.round(c[0], 4).sum() for c in colliders], frames, None if pins is None else np.asarray(pins).tolist(), stiff, bend, mass, thick, wind, gravity, shrink, damp, selfc))).hexdigest(); fn = f'{CACHE}/{key}_{h[:12]}.npy'
    if os.path.exists(fn): return np.load(fn)
    sc = bpy.context.scene; cur = [o for o in sc.collection.objects]; hid = [(o, o.hide_viewport) for o in cur]; made = []
    for o in cur: o.hide_viewport = True
    for i, (cv, cf) in enumerate(colliders):
        me = bpy.data.meshes.new('c'); me.from_pydata(np.asarray(cv).tolist(), [], [list(map(int, q)) for q in cf]); o = bpy.data.objects.new('col', me); sc.collection.objects.link(o); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.cloth_friction = 15; made.append(o)
    me = bpy.data.meshes.new('cl'); me.from_pydata(v.tolist(), [], [list(map(int, q)) for q in F]); o = bpy.data.objects.new('cl', me); sc.collection.objects.link(o); made.append(o); m = o.modifiers.new('cl', 'CLOTH'); s = m.settings; s.quality = 5; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff / 2; s.bending_stiffness = bend; s.air_damping = damp; s.effector_weights.gravity = gravity
    m.collision_settings.distance_min = thick; m.collision_settings.collision_quality = 2; m.collision_settings.use_self_collision = selfc; m.collision_settings.self_distance_min = thick * .6
    if pins is not None:
        g = o.vertex_groups.new(name='pin'); pn = np.asarray(pins, float)
        for i in np.nonzero(pn)[0]: g.add([int(i)], float(pn[i]), 'REPLACE')
        s.vertex_group_mass = 'pin'
    if shrink: s.shrink_min = shrink
    if wind: w = bpy.data.objects.new('w', None); sc.collection.objects.link(w); bpy.context.view_layer.update(); bpy.context.view_layer.objects.active = w; w.select_set(True); bpy.ops.object.forcefield_toggle(); w.field.type = 'WIND'; w.field.strength = wind[0]; w.field.noise = wind[2] if len(wind) > 2 else 1; w.rotation_mode = 'QUATERNION'; w.rotation_quaternion = Vector(wind[1]).to_track_quat('Z', 'Y'); made.append(w)
    sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); r = np.empty(len(v) * 3); e.vertices.foreach_get('co', r); r = r.reshape(-1, 3)
    for q in made: bpy.data.objects.remove(q)
    for q, hv in hid: q.hide_viewport = hv
    sc.frame_set(1); np.save(fn, r); return r
def bodycol(P, grow=.004, top=None):
    nz = neutral()[:, 2]; u, F = sub(P.v, 'body', None if top is None else (lambda f: nz[f[0]] < top and nz[f[0]] > .1)); v = P.v[u]; N = np.zeros_like(v)
    for f in F: q = v[f]; N[f] += unit(np.cross(q[1] - q[0], q[2] - q[0]))
    return v + unit(N) * grow, F
def noise1(x, seed=0, f=1.):
    r = np.random.default_rng(seed); a = r.random(4) * 6.28; b = r.uniform(.6, 1.6, 4); return sum(np.sin(x * f * b[i] * (i + 1) + a[i]) / (i + 1) for i in range(4)) / 2
def hood(P, col, front=-.095, arch=.118, side=.52, depth=.62, top=.012, name='hood', n=64, m=44, flare=.16, frames=45, seed=0, fold=.010, pin=.8, extra=(), bend=.5, solid=.004, sub_=1, sim=True, split=0., tilt=0., thick=.007, **k):
    """cloth over the head: front edge over the brow, sides fall past the cheeks to chest and shoulders. side/depth = cloth length from the crown"""
    zt = .872 + top; S = np.linspace(-1, 1, n); T = np.linspace(0, 1, m); v = []
    for i, s_ in enumerate(S):
        a = abs(s_) * side; th = min(a / arch, np.pi / 2 * 1.05); x = arch * np.sin(th); dz = -arch * 1.15 * (1 - np.cos(th)); r = max(0, a - arch * np.pi / 2); x += r * flare; dz -= min(r, .10) + max(0, r - .10) * .75
        for t in T:
            d = t * depth; b = .27; y = front + min(d, b) * (1 - .25 * min(1, r / .1)); e = max(0, d - b); z = zt + dz - .10 * (min(d, b) / b) ** 2.5 - e * .95 * (1 - .9 * min(1, r / .12)); y += e * .45 + .008 * noise1(a * 40, seed + 1) * t; y -= split * min(1, r / .15) * (1 - t)
            f = fold * noise1(d * 38 + a * 6, seed) * min(1, a / .1); v.append((np.sign(s_) * (x + f + .004 * noise1(d * 90, seed + 3) * min(1, a / .1)), y, z + tilt * (y - front)))
    v = P.hn(np.array(v)); F = grid_faces(n, m); uv = np.array([(s_, t, 0) for s_ in S for t in T]); pins = np.zeros((n, m)); c = n // 2; pins[c - 7:c + 7, 0:2] = pin; pins[c - 5:c + 5, 0:8] = pin * .6
    if sim: v = drape(name, v, F, [bodycol(P)] + list(extra), frames, pins.ravel(), bend=bend, thick=thick)
    return mesh(name, v, F, col, k.pop('kind', 'cloth'), ref=uv, sub=sub_, solid=solid, **k)
def cowl(P, col, r=.158, h=.13, z=.565, name='cowl', n=72, m=16, frames=45, seed=0, cy=.005, flare=.35, bone='spine01', extra=(), bend=.4, solid=.005, front=.022, grow=.024, **k):
    """loose cloth ring dropped round the neck: crumples into natural folds on the shoulders"""
    v = []
    for i in range(n):
        a = i / n * 2 * np.pi
        for t in np.linspace(0, 1, m): R_ = r * (1 + flare * (1 - t)) * (1 + .05 * noise1(a * 3, seed) + .03 * noise1(a * 7 + t * 5, seed + 2)); v.append((R_ * np.sin(a), cy - R_ * .92 * np.cos(a) - front * max(0, np.cos(a)), z + h * t + .01 * noise1(a * 4, seed + 5)))
    v = P.bn(bone, np.array(v)); F = grid_faces(n, m, True); uv = np.array([(i / n, t, 0) for i in range(n) for t in np.linspace(0, 1, m)]); v = drape(name, v, F, [bodycol(P, grow, .64)] + list(extra), frames, None, bend=bend, thick=.006, selfc=True); return mesh(name, v, F, col, k.pop('kind', 'cloth'), ref=uv, sub=1, solid=solid, **k)
def cape(P, col, r=.125, h=.20, z=.46, flare=1.7, n=100, m=22, seed=9, frames=45, **k): return cowl(P, col, r=r, h=h, z=z, flare=flare, n=n, m=m, seed=seed, frames=frames, name=k.pop('name', 'cape'), **k)
# ---- backdrops: flat shapes + brush lines, a step paler than the figure
class Back:
    def __init__(s, W, H, sky, seed=1): s.C = Canvas(W, H); s.W, s.H, s.k = W, H, H / 1100.; s.r = np.random.default_rng(seed); s.C.C.clear(skia.Color4f(*map(float, hexc(sky)), 1)); s.C.C.scale(s.k, s.k)  # units: 900 x 1100
    ink = '#3a2630'
    def fill(s, pts, col, lw=2.2, smooth=False, shade=None, close=False, a=1):
        p = spline(pts, 10) if smooth else np.asarray(pts, float); s.C.poly(p, col, a)
        if lw: s.C.stroke(p if not close else np.r_[p, p[:1]], lw, s.ink, smooth=False, rough=.3)
    def line(s, pts, w=1.6, a=.8, col=None, **k): s.C.stroke(pts, w, col or s.ink, a, taper=k.pop('taper', (.3, .5)), rough=.25, **k)
    def disc(s, x, y, r, col, lw=2.2, ry=None):
        t = np.linspace(0, 2 * np.pi, 60, endpoint=False); s.fill(np.stack([x + r * np.cos(t), y + (ry or r) * np.sin(t)], 1), col, lw, close=True)
    def hatch(s, poly, step=9, ang=45, w=1.1, a=.5, col=None):
        c = s.C.C; c.save(); b = skia.Path(); b.addPoly([skia.Point(float(x), float(y)) for x, y in poly], True); c.clipPath(b, True); p = np.asarray(poly, float); m = p.mean(0); R_ = np.linalg.norm(p - m, axis=1).max(); d = V3(np.cos(np.radians(ang)), np.sin(np.radians(ang))); n = V3(-d[1], d[0])
        for t in np.arange(-R_, R_, step): j = s.r.normal(0, step * .12); s.C.stroke([m + d * -R_ + n * (t + j), m + n * (t + j * .5), m + d * R_ + n * (t - j)], w, col or s.ink, a, rough=.4)
        c.restore()
    def dunes(s, y0, y1, cols, n=5, amp=60, shade=.84):
        for i in range(n):
            t = i / max(n - 1, 1); y = y0 + (y1 - y0) * t ** 1.15; ph = s.r.random(4) * 6.28; X = np.linspace(-20, 920, 60); am = amp * (.35 + .65 * t); Y = y + am * (.5 * np.sin(X / 240 + ph[0]) + .3 * np.sin(X / 130 + ph[1]) + .12 * np.abs(np.sin(X / 90 + ph[2]))); c = hexc(cols[i % len(cols)]); s.C.poly(np.r_[np.c_[X, Y], [[920, 1120], [-20, 1120]]], c)
            j = np.argsort(Y)[:3]; pk = int(np.argmin(Y[8:52])) + 8; q = [(X[pk], Y[pk])] + [(X[m], Y[m] + .1) for m in range(pk, min(59, pk + 16))]; end = q[-1]; low = spline([end, ((end[0] + X[pk]) / 2 + 30, end[1] + am * .9), (X[pk] - 30, Y[pk] + am * 1.5), (X[pk], Y[pk])], 10); s.C.poly(np.r_[q, low], c * shade); s.C.stroke(np.c_[X, Y], 1.6 + 1.4 * t, s.ink, smooth=False, rough=.4)
            for w in range(4): x = s.r.uniform(40, 760); yy = np.interp(x, X, Y) + s.r.uniform(18, 70) * (.5 + t); s.line([(x, yy), (x + 50, yy + 5), (x + 120, yy + 1)], 1.2, .45)
    def rgb(s, wash=.0, to='#f3e6cb'): a = s.C.arr()[..., :3]; return mix(a, hexc(to), wash)
