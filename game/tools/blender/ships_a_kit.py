"""Extras for SHIPS-A on top of kit.py: shapely-driven armour plating, lathes, richer paint, glow pass.

Needs shapely (pip install shapely) next to bpy. Convention as in kit.py: nose = +Y, up = +Z.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from kit import _link
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box as sbox
from shapely import affinity
from shapely.ops import unary_union

DET = 1.0          # detail size: raise for sprites shown small, so wear and plating stay legible
def start(seed=1, det=1.0, fill=1.0):
    global DET; DET = det
    sc = reset(seed); sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.30, .33, .42, 1); bg.inputs[1].default_value = .8 * fill
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 3
    for o in list(sc.objects):
        if o.type == 'LIGHT' and o.data.energy == 900: o.data.energy = 1350; o.data.size = 1.6
        elif o.type == 'LIGHT' and o.data.energy == 420: o.data.energy = 900; o.data.size = 2.2
    return sc

# ---------------------------------------------------------------- materials
class G:
    """tiny node-graph helper"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.N, s.L = s.m.node_tree.nodes, s.m.node_tree.links; s.b = s.N['Principled BSDF']
    def n(s, t, inp={}, **kw):
        q = s.N.new('ShaderNode' + t)
        for k, v in kw.items(): setattr(q, k, v)
        for k, v in inp.items(): s.put(q.inputs[k], v)
        return q
    def put(s, sock, v):
        if hasattr(v, 'bl_idname') and hasattr(v, 'outputs'): v = v.outputs[0]
        if isinstance(v, bpy.types.NodeSocket): s.L.new(v, sock)
        else: sock.default_value = v
    def math(s, op, a, b=0, c=0): return s.n('Math', {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def ramp(s, f, stops):
        r = s.n('ValToRGB', {0: f}); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = c if isinstance(c, tuple) else (c, c, c, 1)
        return r.outputs[0]
    def mix(s, f, a, b, mode='MIX'): return s.n('MixRGB', {0: f, 1: a, 2: b}, blend_type=mode).outputs[0]
    def set(s, **kw):
        for k, v in kw.items(): s.put(s.b.inputs[k.replace('_', ' ')], v)

def c4(c, k=1): return (min(c[0] * k, 1), min(c[1] * k, 1), min(c[2] * k, 1), 1)

def paint(name, color, rough=.45, metallic=.35, wear=.7, panel=1.0, grime=.6, edge=None, coat=0., chips=.5, seams=1.):
    """Painted armour: rectangular plating with seams, occlusion dirt, soot streaks along the hull,
    and broken-up bare metal on edges."""
    g = G(name); c = Vector(color[:3]); d = DET
    tc = g.n('TexCoord').outputs['Object']; oi = g.n('ObjectInfo').outputs['Random']
    br = g.n('TexBrick', {'Vector': g.n('Mapping', {'Vector': tc, 'Rotation': (0, 0, math.pi / 2)}), 'Color1': c4(c, .84), 'Color2': c4(c, 1.12), 'Mortar': c4(c, .42),
                          'Scale': 1.0, 'Mortar Size': .0045 * d, 'Mortar Smooth': .3, 'Brick Width': .74 * panel * d, 'Row Height': .31 * panel * d}, offset=.37)
    col = g.mix(1 if seams else 0, c4(c), br.outputs['Color'])
    col = g.mix(1, col, g.ramp(oi, [(0, .82), (1, 1.0)]), 'MULTIPLY')
    big = g.n('TexNoise', {'Vector': tc, 'Scale': 1.7 / d, 'Detail': 6.}).outputs[0]
    st = g.n('TexNoise', {'Vector': g.n('Mapping', {'Vector': tc, 'Scale': (9 / d, 1.1 / d, 4)}), 'Scale': 1., 'Detail': 5.}).outputs[0]
    dirt = g.math('MULTIPLY', g.ramp(big, [(.3, 1.), (.62, 0.)]), .5); dirt = g.math('MAXIMUM', dirt, g.ramp(st, [(.52, 0.), (.75, .8)]))
    ao = g.n('AmbientOcclusion', {'Distance': .28 * d}, samples=4).outputs['AO']
    occ = g.ramp(ao, [(.25, 1.), (.85, 0.)]); dirt = g.math('MULTIPLY', g.math('MAXIMUM', dirt, occ), grime)
    col = g.mix(dirt, col, (*(c * .16 + Vector((.012, .009, .007))), 1))
    bev = g.n('Bevel', {'Radius': .03 * d}, samples=4).outputs[0]; geo = g.n('NewGeometry').outputs['Normal']
    dt = g.n('VectorMath', {0: bev, 1: geo}, operation='DOT_PRODUCT').outputs['Value']
    ed = g.ramp(dt, [(.80, 1.), (.985, 0.)]); fine = g.n('TexNoise', {'Vector': tc, 'Scale': 11 / d, 'Detail': 8., 'Roughness': .7}).outputs[0]
    ed = g.math('MULTIPLY', ed, g.ramp(fine, [(.36, .25), (.56, 1.)]))
    ed = g.math('MULTIPLY', ed, g.ramp(ao, [(.45, 0.), (.75, 1.)]))      # only outer edges get rubbed, not crevices
    ch = g.math('MULTIPLY', g.ramp(fine, [(.655, 0.), (.675, 1.)]), chips); ed = g.math('MULTIPLY', g.math('MAXIMUM', ed, ch), wear)
    e = edge or tuple(c * .4 + Vector((.42, .38, .33)))
    col = g.mix(ed, col, c4(e))
    ro = g.math('ADD', g.math('MULTIPLY', fine, .25), rough - .12); ro = g.math('ADD', ro, g.math('MULTIPLY', dirt, .25))
    bh = g.math('ADD', g.math('MULTIPLY', br.outputs['Fac'], -1.), g.math('MULTIPLY', fine, .12))
    g.set(Base_Color=col, Metallic=g.math('MAXIMUM', metallic, g.math('MULTIPLY', ed, .75)), Roughness=ro, Normal=g.n('Bump', {'Height': bh, 'Strength': .5 * seams + .1, 'Distance': .02 * d}))
    if coat: g.set(Coat_Weight=coat, Coat_Roughness=.12)
    return g.m

def bare(name, color, rough=.32, grime=.55, **kw):
    """gold, brass, steel: metallic, little seam work"""
    return paint(name, color, rough=rough, metallic=.85, wear=kw.pop('wear', .5), grime=grime, seams=kw.pop('seams', 0), chips=.15, edge=c4(Vector(color[:3]) * 1.15 + Vector((.16, .15, .13))), **kw)

def bone(name, color=(.66, .54, .36)):
    g = G(name); tc = g.n('TexCoord').outputs['Object']; d = DET
    n = g.n('TexNoise', {'Vector': g.n('Mapping', {'Vector': tc, 'Scale': (5, 5, 5)}), 'Detail': 8., 'Scale': 1. / d}).outputs[0]
    ao = g.n('AmbientOcclusion', {'Distance': .22 * d}, samples=4).outputs['AO']; c = Vector(color)
    col = g.ramp(n, [(.3, c4(c * .5)), (.5, c4(c)), (.7, c4(c * 1.25))]); col = g.mix(g.ramp(ao, [(.3, .9), (.85, 0.)]), col, (.06, .035, .018, 1))
    cr = g.n('TexVoronoi', {'Vector': tc, 'Scale': 6. / d}, feature='DISTANCE_TO_EDGE').outputs[0]; crk = g.ramp(cr, [(0, 1.), (.02, 0.)]); col = g.mix(g.math('MULTIPLY', crk, .45), col, (.1, .06, .03, 1))
    g.set(Base_Color=col, Roughness=.55, Normal=g.n('Bump', {'Height': n, 'Strength': .35, 'Distance': .03})); return g.m

def molten(name, scale=3., strength=7., crust=.53, hot=(1, .42, .05), mid=(1, .13, .01)):
    """liquid metal with drifting dark crust"""
    g = G(name); tc = g.n('TexCoord').outputs['Object']
    w = g.n('TexNoise', {'Vector': tc, 'Scale': scale, 'Detail': 3., 'Distortion': 1.6}).outputs[0]
    v = g.n('TexVoronoi', {'Vector': g.mix(.35, tc, g.n('TexNoise', {'Vector': tc, 'Scale': scale}).outputs['Color']), 'Scale': scale * 1.5}, feature='DISTANCE_TO_EDGE').outputs[0]
    heat = g.math('ADD', g.math('MULTIPLY', g.ramp(v, [(0, 1.), (.16, 0.)]), .6), g.ramp(w, [(crust - .08, 0.), (crust + .16, 1.)]))
    col = g.ramp(heat, [(0, (.03, .008, .004, 1)), (.25, (*(Vector(mid) * .35), 1)), (.6, (*mid, 1)), (1, (*hot, 1))])
    g.set(Base_Color=(.02, .012, .01, 1), Roughness=.6, Emission_Color=col, Emission_Strength=g.math('ADD', g.math('MULTIPLY', heat, strength), .4)); return g.m

def ember(name, hot, deep, strength=1.5, scale=7.):
    """emissive with uneven heat, so glowing parts keep their colour instead of clipping to white"""
    g = G(name); n = g.n('TexNoise', {'Vector': g.n('TexCoord').outputs['Object'], 'Scale': scale / DET, 'Detail': 4., 'Distortion': .8}).outputs[0]
    f = g.ramp(n, [(.36, 0.), (.64, 1.)]); g.set(Base_Color=c4(deep, .4), Roughness=.4, Emission_Color=g.mix(f, c4(deep), c4(hot)), Emission_Strength=g.math('ADD', g.math('MULTIPLY', f, strength * .8), strength * .45)); return g.m

def heat_y(name, base, y0, y1, strength=9, axis=1, stops=None):
    """plate that glows hotter towards y1 along an axis"""
    g = G(name); xyz = g.n('SeparateXYZ', {0: g.n('TexCoord').outputs['Object']}).outputs[axis]
    n = g.n('TexNoise', {'Vector': g.n('Mapping', {'Vector': g.n('TexCoord').outputs['Object'], 'Scale': (7, 1.4, 3)}), 'Detail': 5.}).outputs[0]
    f = g.n('MapRange', {0: g.math('ADD', xyz, g.math('MULTIPLY', g.math('SUBTRACT', n, .5), .5 * abs(y1 - y0))), 1: y0, 2: y1}).outputs[0]
    col = g.ramp(f, stops or [(0, (0, 0, 0, 1)), (.3, (.25, .012, .004, 1)), (.6, (1, .11, .012, 1)), (.85, (1, .4, .06, 1)), (1, (1, .72, .3, 1))])
    g.set(Base_Color=c4(base), Roughness=.45, Metallic=.5, Emission_Color=col, Emission_Strength=g.math('MULTIPLY', f, strength)); return g.m

def cloth(name, color, holes=.6, cy=3.):
    g = G(name); tc = g.n('TexCoord').outputs['Object']; c = Vector(color)
    n = g.n('TexNoise', {'Vector': tc, 'Scale': 4., 'Detail': 7.}).outputs[0]; fold = g.n('TexWave', {'Vector': tc, 'Scale': cy, 'Distortion': 2.5, 'Detail': 2.}).outputs[1]
    col = g.mix(g.ramp(n, [(.35, .0), (.65, 1.)]), c4(c * .45), c4(c * 1.15)); col = g.mix(g.math('MULTIPLY', fold, .35), col, c4(c * .25))
    h = g.n('TexNoise', {'Vector': tc, 'Scale': 7., 'Detail': 4.}).outputs[0]
    g.set(Base_Color=col, Roughness=.85, Alpha=g.ramp(h, [(holes, 1.), (holes + .01, 0.)]), Normal=g.n('Bump', {'Height': fold, 'Strength': .5, 'Distance': .06})); return g.m

# ---------------------------------------------------------------- 2-D shapes
def poly(pts, sym=False):
    """closed polygon; sym=True mirrors a right-hand half outline across x=0"""
    if sym: pts = list(pts) + [(-x, y) for x, y in reversed(pts) if abs(x) > 1e-6]
    p = Polygon(pts); return p if p.is_valid else p.buffer(0)
def curve(pts, n=8):
    """Catmull-Rom through points; repeat a point to make it a sharp corner"""
    P = [np.array(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        if np.allclose(b, c): continue
        if np.allclose(a, b): a = 2 * b - c
        if np.allclose(c, d): d = 2 * c - b
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(P[-2])]
def arc(r, a0, a1, n=24, c=(0, 0)): return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def sector(r0, r1, a0, a1, c=(0, 0), n=24): return Polygon(arc(r1, a0, a1, n, c) + arc(r0, a1, a0, n, c)) if r0 > 0 else Polygon(arc(r1, a0, a1, n, c) + [c])
def disc(r, c=(0, 0), n=16): return Point(c).buffer(r, n)
def grow(p, d): return p.buffer(d, join_style=2, mitre_limit=2.5)
def flip(p): return affinity.scale(p, -1, 1, origin=(0, 0))
def rot(p, a, c=(0, 0)): return affinity.rotate(p, a, origin=c)
def mov(p, x, y): return affinity.translate(p, x, y)
def cut(p, lines, gap=.03):
    """split a silhouette into plates along lines, leaving a shadow gap"""
    k = unary_union([LineString(l).buffer(gap / 2, cap_style=2) for l in lines]); return [q for q in parts(p.difference(k)) if q.area > .002]
def parts(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]

# ---------------------------------------------------------------- solids
def finish(bm, mat, bevel, name, dissolve=True, ang=.6):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if dissolve: bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=ang); o = _link(bpy.data.objects.new(name, me), mat, bevel * DET if bevel else 0)
    if bevel: o.modifiers['b'].angle_limit = ang; o.modifiers['b'].harden_normals = True
    return o

def slab(p, z, h, mat, ch=.05, slope=1., bevel=.008, sym=False, name='slab'):
    """Armour plate of any outline with a sloped shoulder: ch = shoulder width, slope = shoulder height/width."""
    if isinstance(p, (list, tuple)):
        if p and hasattr(p[0], 'geom_type'): return [slab(q, z, h, mat, ch, slope, bevel, sym, name) for q in p]
        p = poly(p)
    ps = parts(p)
    if len(ps) != 1: return [slab(q, z, h, mat, ch, slope, bevel, sym, name) for q in ps]
    p = shapely.set_precision(ps[0].simplify(.0015), 1e-5); p = parts(p)[0]; ch *= DET if ch < .2 else 1; top = grow(p, -ch) if ch else p
    while ch and top.is_empty: ch *= .6; top = grow(p, -ch)
    top = shapely.set_precision(top.simplify(.0015), 1e-5); zs, zt = z + max(h - ch * slope, h * .15), z + h
    tp = parts(top); key = lambda q: (round(q[0], 4), round(q[1], 4)); tops = {key(c) for q in tp for r in (q.exterior, *q.interiors) for c in r.coords}
    bm = bmesh.new(); V = {}
    def vert(x, y, zz):
        k = (round(x, 4), round(y, 4), round(zz, 4))
        if k not in V: V[k] = bm.verts.new((x, y, zz))
        return V[k]
    def face(vs):
        if len(set(vs)) > 2:
            try: bm.faces.new(vs)
            except ValueError: pass
    for r in (p.exterior, *p.interiors):
        cs = list(r.coords)
        for a, b in zip(cs, cs[1:]): face([vert(*a[:2], z), vert(*b[:2], z), vert(*b[:2], zs), vert(*a[:2], zs)])
    if ch:
        for t in shapely.constrained_delaunay_triangles(p.difference(top)).geoms: face([vert(*c[:2], zt if key(c) in tops else zs) for c in t.exterior.coords[:3]])
    else: zt = zs = zs
    for q in tp:
        for t in shapely.constrained_delaunay_triangles(q).geoms: face([vert(*c[:2], zt) for c in t.exterior.coords[:3]])
    o = finish(bm, mat, bevel, name); return mirror(o) if sym else o

def armor(p, z, h, mat, trim, tw=.045, ch=.045, th=None, sym=False, slope=1.):
    """trim plate with a painted plate seated inside it"""
    p = p if hasattr(p, 'geom_type') else poly(p); th = th or h * .6
    return [slab(p, z, th, trim, ch=.018, sym=sym), slab(grow(p, -tw * DET), z + th * .5, h - th * .5, mat, ch=ch, slope=slope, sym=sym)]

def lathe(prof, mat, loc=(0, 0, 0), seg=48, bevel=.006, sym=False, phase=0, ang=.6):
    """revolve [(r, z)] about Z; few segments = faceted turret bodies"""
    bm = bmesh.new(); R = []
    for r, z in prof: R.append([bm.verts.new((loc[0] + max(r, 1e-4) * math.cos((i + phase) / seg * math.tau), loc[1] + max(r, 1e-4) * math.sin((i + phase) / seg * math.tau), loc[2] + z)) for i in range(seg)])
    for A, B in zip(R, R[1:]):
        for i in range(seg): bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
    bm.faces.new(R[-1]); bm.faces.new(R[0]); o = finish(bm, mat, bevel, 'lathe', dissolve=False, ang=ang); return mirror(o) if sym else o

def ring(r, w, z, h, mat, c=(0, 0), ch=.02, sym=False, n=24): return slab(disc(r, c, n).difference(disc(r - w, c, n)), z, h, mat, ch=ch, sym=sym)

def gable(sec, mat, eave=.35, bevel=.01, sym=False, at=(0, 0, 0), ang=0):
    """pitched-roof hull along Y: sec [(y, half_width, height, base_z)]; ang rotates about `at` (degrees, 0 = +Y)"""
    bm = bmesh.new(); R = []
    for s in sec:
        y, w, h = s[:3]; b = s[3] if len(s) > 3 else 0
        R.append([bm.verts.new(v) for v in ((-w, y, b), (-w, y, b + h * eave), (0, y, b + h), (w, y, b + h * eave), (w, y, b))])
    for A, B in zip(R, R[1:]):
        for i in range(5): bm.faces.new((A[i], A[(i + 1) % 5], B[(i + 1) % 5], B[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bm.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(ang), 4, 'Z'))
    o = finish(bm, mat, bevel, 'gable', dissolve=False, ang=.35); return mirror(o) if sym else o

def spire(x, y, z, r, h, mat, cap=None, seg=4, sym=False, tiers=3):
    """stepped gothic pinnacle: reads from above as nested lit facets with a long shadow"""
    pr = []; 
    for i in range(tiers): a = 1 - i / tiers; pr += [(r * a, h * i / tiers * .8), (r * a, h * (i + .55) / tiers * .8), (r * a * .82, h * (i + .75) / tiers * .8)]
    out = [lathe(pr + [(.001, h)], mat, (x, y, z), seg, .004, sym, phase=.5, ang=.3)]
    if cap: out.append(sphere((x, y, z + h * .97), r * .2, cap, sym=sym))
    return out

def merged(items, mat, bevel=.006, sym=False):
    """many boxes in one mesh: items = [(x, y, z, sx, sy, sz, rot_deg)]"""
    bm = bmesh.new()
    for x, y, z, a, b, c, *r in items: bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(r[0] if r else 0), 4, 'Z') @ Matrix.Diagonal((a, b, c, 1)))
    me = bpy.data.meshes.new('mb'); bm.to_mesh(me); bm.free(); o = _link(bpy.data.objects.new('mb', me), mat, bevel * DET); return mirror(o) if sym else o

def along(path, step, start=0.):
    """evenly spaced (x, y, angle) along a line"""
    l = LineString(path); n = max(1, int((l.length - 2 * start) / step)); out = []
    for i in range(n + 1):
        d = start + (l.length - 2 * start) * i / n; a, b = l.interpolate(max(d - .01, 0)), l.interpolate(min(d + .01, l.length)); p = l.interpolate(d)
        out.append((p.x, p.y, math.degrees(math.atan2(b.y - a.y, b.x - a.x))))
    return out
def rim(p, d): q = grow(p, -d); q = max(parts(q), key=lambda a: a.area); return list(q.exterior.coords)
def rivets(path, z, step=.11, r=.014, mat=None, sym=False):
    bm = bmesh.new(); r *= DET
    for x, y, _ in along(path, step * DET): bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=r, matrix=Matrix.Translation((x, y, z)))
    me = bpy.data.meshes.new('rv'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = _link(bpy.data.objects.new('rv', me), mat, 0); return mirror(o) if sym else o
def lamps(path, z, step, mat, size=(.05, .022), sym=False, h=.02): return merged([(x, y, z, size[0], size[1], h, a) for x, y, a in along(path, step)], mat, 0, sym)
def louvre(x, y, w, l, z, n, mat, hot=None, sym=False, ang=0, tilt=.5):
    """recessed grille: slats over a glowing (or dark) bed"""
    o = [];  R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ang), 4, 'Z'); bm = bmesh.new()
    for i in range(n): bmesh.ops.create_cube(bm, size=1, matrix=R @ Matrix.Translation((0, l * ((i + .5) / n - .5), .03)) @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((w, l / n * .62, .022, 1)))
    me = bpy.data.meshes.new('lv'); bm.to_mesh(me); bm.free(); q = _link(bpy.data.objects.new('lv', me), mat, .004); o.append(mirror(q) if sym else q)
    if hot:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=R @ Matrix.Diagonal((w, l, .012, 1))); me = bpy.data.meshes.new('lb'); bm.to_mesh(me); bm.free()
        q = _link(bpy.data.objects.new('lb', me), hot, 0); o.append(mirror(q) if sym else q)
    return o
def machinery(p, z, mats, step=.16, h=(.03, .12), fill=.8, sym=True):
    """orderly works under the armour: a jittered grid of housings and conduits clipped to an outline (x>=0 half)"""
    x0, y0, x1, y1 = p.bounds; x0 = max(x0, 0) if sym else x0; it = {m: [] for m in mats}; y = y0
    while y < y1:
        rh = step * random.choice((.6, 1, 1, 1.5)); x = x0
        while x < x1:
            rw = step * random.choice((.5, 1, 1.4, 2)); c = Point(x + rw / 2, y + rh / 2)
            if random.random() < fill and p.contains(c.buffer(min(rw, rh) * .4)): hh = random.uniform(*h); it[random.choice(mats)].append((c.x, c.y, z + hh / 2, rw * .86, rh * .82, hh, 0))
            x += rw
        y += rh
    return [merged(v, m, .008, sym) for m, v in it.items() if v]

def gun(x, y, z, l, r, mat, muzzle=None, hot=None, sym=False, ang=0, brake=True):
    """stepped cannon barrel starting at (x,y,z) pointing +Y (ang = degrees CCW)"""
    pr = [(r * 1.55, 0), (r * 1.55, l * .16), (r * 1.15, l * .2), (r * 1.1, l * .48), (r * .82, l * .5), (r * .78, l * .82)]
    pr += [(r * 1.25, l * .84), (r * 1.25, l * .97), (r * .9, l)] if brake else [(r * .7, l)]
    def lay(o): o.data.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ang), 4, 'Z') @ Matrix.Rotation(-math.pi / 2, 4, 'X')); return mirror(o) if sym else o
    out = [lay(lathe(pr, mat, seg=20, bevel=.004))]
    if muzzle: out.append(lay(lathe([(r * 1.62, l * .22), (r * 1.62, l * .27)], muzzle, seg=20, bevel=.004)))
    if hot: out.append(lay(lathe([(r * .7, l * .99), (r * .6, l + .012)], hot, seg=16, bevel=0)))
    return out
def turret(x, y, z, s, mat, trim, dark, n=2, ang=0, hot=None, sym=False, l=1.5):
    """gun house on a barbette"""
    lathe([(s * .82, -.05), (s * .82, s * .12), (s * .72, s * .2)], dark, (x, y, z), 24, .006, sym)
    hs = rot(poly([(s * .34, s * .62), (s * .6, s * .15), (s * .56, -s * .5), (s * .3, -s * .7)], True), ang); hs = mov(hs, x, y)
    slab(grow(hs, .03 * s), z + s * .16, s * .16, trim, ch=.06 * s, sym=sym); slab(hs, z + s * .24, s * .36, mat, ch=.17 * s, slope=.9, sym=sym)
    for i in range(n):
        dx = (i - (n - 1) / 2) * s * .36; a = math.radians(ang); gun(x + dx * math.cos(a) - s * .45 * math.sin(a), y + dx * math.sin(a) + s * .45 * math.cos(a), z + s * .36, s * l, s * .1, dark, trim, hot, sym, ang)

class Group:
    """collect what a block builds, so it can be turned, copied or moved together"""
    def __enter__(s): s.a = set(bpy.context.scene.objects); return s
    def __exit__(s, *e): s.o = [o for o in bpy.context.scene.objects if o not in s.a and o.name != '_origin']
    def xf(s, M):
        for o in s.o: o.data.transform(M)
        return s
    def turn(s, deg, c=(0, 0)): T = Matrix.Translation((*c, 0)); return s.xf(T @ Matrix.Rotation(math.radians(deg), 4, 'Z') @ T.inverted())
    def copies(s, degs, c=(0, 0)):
        T = Matrix.Translation((*c, 0))
        for d in degs:
            for o in s.o: q = o.copy(); q.matrix_world = T @ Matrix.Rotation(math.radians(d), 4, 'Z') @ T.inverted(); bpy.context.scene.collection.objects.link(q)
        return s
    def mirrored(s):
        for o in s.o: mirror(o)
        return s

# ---------------------------------------------------------------- render
def shoot(path, px, samples=40, glow_amt=1., sat=1.04, gain=1.0, contrast=1.06, scale=1., face='down'):
    """Beauty render + emissive-only render; the second becomes bloom. Framed like kit.render."""
    from PIL import Image, ImageFilter
    sc = bpy.context.scene; px = max(24, round(px * scale)); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE'):
            e = o.evaluated_get(dg); pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
    x0, x1 = min(p.x for p in pts), max(p.x for p in pts); y0, y1 = min(p.y for p in pts), max(p.y for p in pts); w, h = (x1 - x0) * 1.03, (y1 - y0) * 1.03
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = ((x0 + x1) / 2, (y0 + y1) / 2, 30); co.rotation_euler[2] = math.pi if face == 'down' else 0; sc.camera = co
    k = px * 1.02 / max(w, h); sc.render.resolution_x, sc.render.resolution_y = max(8, round(w * k)), max(8, round(h * k))
    L = [o for o in sc.objects if o.type == 'LIGHT']
    if face == 'down':
        for o in L: o.location = (-o.location.x, -o.location.y, o.location.z); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    def go(n, tag): sc.cycles.samples = n; f = f'{path}.{tag}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); im = Image.open(f).convert('RGBA'); im.load(); os.remove(f); return im
    a = go(samples, 'a')
    for o in L: o.hide_render = True
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; b = go(5, 'b')
    A = np.asarray(a, float) / 255; al = A[..., 3:]; rgb = A[..., :3]
    B = np.asarray(b, float) / 255; e = np.clip(B[..., :3] * B[..., 3:] - .06, 0, 1)
    lum = rgb @ np.array([.3, .59, .11]); hue = np.clip(e.max(-1) * 1.6 - .25, 0, 1)      # AgX bleaches hot colours: give emissive areas their hue back
    lum = lum * (1 - .16 * hue); rgb = np.clip(lum[..., None] + (rgb - (rgb @ np.array([.3, .59, .11]))[..., None]) * (sat + 1.5 * hue)[..., None], 0, 1); rgb = np.clip((rgb * gain - .35) * contrast + .35, 0, 1)
    ys, xs = np.where(al[..., 0] > .1); bx = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    E = Image.fromarray((e * 255).astype('uint8')); s = max(a.size); H = np.zeros_like(e)
    for r, q in ((.006, .5), (.018, .45), (.05, .4)): H += q * np.asarray(E.filter(ImageFilter.GaussianBlur(s * r)), float) / 255
    H = np.clip(H * glow_amt, 0, .95); yy, xx = np.mgrid[0:a.size[1], 0:a.size[0]]; m = np.minimum.reduce([xx - bx[0], bx[2] - xx, yy - bx[1], bx[3] - yy]) / (s * .05); H *= np.clip(m, 0, 1)[..., None] * (1 - al) + al
    ga = H.max(-1, keepdims=True) * .75; oa = al + (1 - al) * ga; pre = rgb * al; out = 1 - (1 - pre) * (1 - H * (al + (1 - al) * .75)); out = np.where(oa > 1e-3, out / np.maximum(oa, 1e-3), 0)
    im = Image.fromarray((np.clip(np.concatenate([out, oa], -1), 0, 1) * 255 + .5).astype('uint8'), 'RGBA').crop(bx)
    r, g2, b2, a2 = im.split(); c = Image.merge('RGB', (r, g2, b2)).filter(ImageFilter.UnsharpMask(1.1, 45, 2)); c.putalpha(a2); k = px / max(c.size)
    if abs(k - 1) > .002: c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
    c.save(path, quality=91, method=6); return c.size

# ---------------------------------------------------------------- organic / heavy forms
def vault(sec, mat, n=14, bevel=.012, sym=False, at=(0, 0, 0), ang=0, sq=2.):
    """barrel-vaulted hull along Y: sec [(y, half_width, height, base_z)]; sq > 2 squares the shoulders"""
    bm = bmesh.new(); R = []
    for s in sec:
        y, w, h = s[:3]; b = s[3] if len(s) > 3 else 0; r = []
        for i in range(n + 1):
            a = math.pi * i / n; ca, sa = math.cos(a), math.sin(a); k = (abs(ca) ** sq + abs(sa) ** sq) ** (-1 / sq); r.append(bm.verts.new((ca * k * w, y, b + sa * k * h)))
        R.append(r)
    m = n + 1
    for A, B in zip(R, R[1:]):
        for i in range(m): bm.faces.new((A[i], A[(i + 1) % m], B[(i + 1) % m], B[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bm.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(ang), 4, 'Z'))
    o = finish(bm, mat, bevel, 'vault', dissolve=False, ang=.5); return mirror(o) if sym else o

def sail(p0, p1, p2, p3, mat, bulge=.18, rag=.25, sym=True, nu=48, nv=16, seed=0, scallop=4):
    """torn cloth between spar p0-p1 and the free edge p3-p2; sags between `scallop` ribs"""
    rnd = random.Random(seed); P = [Vector(p) for p in (p0, p1, p2, p3)]; cuts = [rnd.random() for _ in range(nu + 1)]; bm = bmesh.new(); G2 = []
    for i in range(nu + 1):
        u = i / nu; sc = abs(math.sin(math.pi * u * scallop)); lim = 1 - rag * (.35 * sc + .65 * cuts[i] * (.3 + .7 * sc)); row = []
        for j in range(nv + 1):
            v = j / nv * lim; q = P[0].lerp(P[1], u).lerp(P[3].lerp(P[2], u), v); q.z += bulge * math.sin(math.pi * min(v, 1) * .8) * (.25 + .75 * sc) + .02 * math.sin(u * 31 + v * 9); row.append(bm.verts.new(q))
        G2.append(row)
    for A, B in zip(G2, G2[1:]):
        for j in range(nv): bm.faces.new((A[j], A[j + 1], B[j + 1], B[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('sail'); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = True
    o = _link(bpy.data.objects.new('sail', me), mat, 0); return mirror(o) if sym else o
def spar(a, b, r, mat, sym=True): return tube([a, tuple((Vector(a) + Vector(b)) / 2), b], [r, r * .8, r * .45], mat, sym)
