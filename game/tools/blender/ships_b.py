"""SHIPS-B: player hulls, Lattice, Riftborn, specialists. Original designs, built on kit.py.

  bl/bin/python ships_b.py name [name...] [--draft] [--out DIR]     ('all' or a prefix like 'e_lattice*' also work)
"""
import sys, os, fnmatch, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from kit import _link
from mathutils.bvhtree import BVHTree
from mathutils import noise as mnoise

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/hd/ships2'))
DRAFT = False
DETAIL = 1.0          # wear/bevel scale: smaller for bosses, whose pixels cover less hull
SHIPS = {}
def ship(px, face='down', bank=False, **kw):
    def d(f): SHIPS[f.__name__] = (f, px, face, bank, kw); return f
    return d

# ------------------------------------------------------------------ materials
class NT:
    """Terse shader-node builder."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True
        s.N, s.L = s.m.node_tree.nodes, s.m.node_tree.links; s.b = s.N['Principled BSDF']
        s.obj = s.N.new('ShaderNodeTexCoord').outputs['Object']
    def n(s, kind, ins=None, **props):
        q = s.N.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(q, k, v)
        for k, v in (ins or {}).items(): s.put(q.inputs[k], v)
        return q
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.L.new(v, sock)
        elif isinstance(v, (tuple, list, Vector)) and sock.type == 'RGBA' and len(v) == 3: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def math(s, op, a, b=0, c=0, clamp=False):
        q = s.N.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b, c)): s.put(q.inputs[i], v)
        return q.outputs[0]
    def mix(s, f, a, b, blend='MIX'):
        q = s.N.new('ShaderNodeMixRGB'); q.blend_type = blend
        for i, v in enumerate((f, a, b)): s.put(q.inputs[i], v)
        return q.outputs[0]
    def ramp(s, f, lo, hi, a=0., b=1.):
        q = s.N.new('ShaderNodeMapRange'); q.clamp = True; q.interpolation_type = 'SMOOTHSTEP'
        for i, v in enumerate((f, lo, hi, a, b)): s.put(q.inputs[i], v)
        return q.outputs[0]
    def mapv(s, scale=(1, 1, 1), rot=0, loc=(0, 0, 0)):
        return s.n('Mapping', {'Vector': s.obj, 'Scale': scale, 'Rotation': (0, 0, rot), 'Location': loc}).outputs[0]
    def noise(s, scale, detail=6, vec=None, dist=0):
        return s.n('TexNoise', {'Vector': vec or s.obj, 'Scale': scale, 'Detail': detail, 'Distortion': dist}).outputs[0]
    def ao(s, dist):
        return s.n('AmbientOcclusion', {"Distance": dist}, samples=3).outputs['AO']
    def edge(s, r):
        """0 on flats, 1 on sharp convex/concave edges."""
        bv = s.n('Bevel', {'Radius': r}, samples=3).outputs[0]; g = s.n('NewGeometry').outputs['Normal']
        d = s.n('VectorMath', {0: bv, 1: g}, operation='DOT_PRODUCT').outputs['Value']
        return s.ramp(d, .985, .86)
    def to(s, **kw):
        for k, v in kw.items(): s.put(s.b.inputs[k.replace('_', ' ')], v)
        return s.m

def paint(name, c, wear=.7, metallic=.25, rough=.46, plate=1.6, rot=0, under=None, grime=.5, tone=.16, coat=.25):
    """Painted armour: brick-laid plating, seams, chipped edges showing `under`, soot in the recesses."""
    s = NT(name); c = Vector(c[:3]); under = under or (.46, .43, .40)
    def bricks(sc, wd, ht, off, sq):
        q = s.n('TexBrick', {'Vector': s.mapv((1, 1, 1), rot + math.pi / 2, (.13, .07, 0)), 'Color1': (0, 0, 0), 'Color2': (1, 1, 1), 'Mortar': (.5, .5, .5), 'Scale': sc, 'Mortar Size': .0075 * DETAIL, 'Mortar Smooth': .1, 'Brick Width': wd, 'Row Height': ht}, offset=off, offset_frequency=3, squash=sq, squash_frequency=2)
        return s.n('SeparateColor', {0: q.outputs['Color']}).outputs[0], q.outputs['Fac']
    # big plates; about a third of them are split again into small hatches
    va, sa = bricks(plate * .8, .95, .42, .37, .55); vb, sb = bricks(plate * .8, .95 / 4, .42 / 2, 0, .55)
    gate = s.ramp(va, .74, .76); seam = s.math('MAXIMUM', sa, s.math('MULTIPLY', sb, s.math('MULTIPLY', gate, .7)))
    val = s.math('ADD', s.math('MULTIPLY', va, .75), s.math('MULTIPLY', s.math('MULTIPLY', vb, gate), .3))
    base = s.mix(val, c * (1 - tone), c * (1 + tone))
    big = s.noise(1.3, 3); base = s.mix(s.ramp(big, .35, .7), base, tuple(min(1, x * .72 + .015) for x in c))
    base = s.mix(s.math('MULTIPLY', seam, .75), base, c * .18)
    streak = s.math('MAXIMUM', s.ramp(s.noise(5, 7, s.mapv((2.8, .4, 1))), .5, .74), s.math('MULTIPLY', s.ramp(s.noise(2.2, 10), .5, .68), .8))
    cav = s.ramp(s.ao(.22 * DETAIL), .85, .3)
    dirt = s.math('MAXIMUM', s.math('MULTIPLY', streak, grime * .85), s.math('MULTIPLY', cav, .92), clamp=True)
    base = s.mix(dirt, base, c * .16 + Vector((.012, .009, .007)))
    e = s.edge(.032 * DETAIL); chip = s.ramp(s.noise(9 / DETAIL, 9), .44, .54)
    w = s.math('MULTIPLY', s.math('MULTIPLY', e, s.math('MULTIPLY_ADD', chip, .65, .35)), wear, clamp=True)
    spot = s.math('MULTIPLY', s.ramp(s.noise(8, 12, dist=.4), .64, .67), s.ramp(s.noise(1.9, 3), .48, .62)); w = s.math('MAXIMUM', w, s.math('MULTIPLY', spot, min(1, wear * .75)))
    hl = s.mix(chip, c * .45 + Vector((.42, .41, .39)), under)
    base = s.mix(w, base, hl)
    bump = s.n('Bump', {'Strength': .5, 'Distance': .015 * DETAIL, 'Height': s.math('MULTIPLY_ADD', seam, -1, s.math('MULTIPLY', s.noise(16, 4), .12))}).outputs[0]
    rg = s.math('ADD', rough - .1, s.math('MULTIPLY', s.noise(6, 6), .3))
    return s.to(Base_Color=base, Metallic=s.math('MULTIPLY_ADD', w, .5, metallic), Roughness=rg, Normal=bump, Coat_Weight=coat, Coat_Roughness=.25)

def bare(name, c, rough=.34, wear=.6, grime=.6, brushed=True):
    """Bare metal (brass, steel, iron): anisotropic scratches, tarnish in the cavities, bright edges."""
    s = NT(name); c = Vector(c[:3])
    n = s.noise(7, 8); base = s.mix(s.ramp(n, .4, .72), c, c * .62)
    cav = s.ramp(s.ao(.16 * DETAIL), .9, .3)
    base = s.mix(s.math('MULTIPLY', cav, grime + .3, clamp=True), base, c * .13)
    w = s.math('MULTIPLY', s.edge(.02 * DETAIL), wear); base = s.mix(w, base, c * .5 + Vector((.5, .48, .44)))
    sc = s.noise(30, 3, s.mapv((3, .25, 1))) if brushed else s.noise(20, 5)
    bump = s.n('Bump', {'Strength': .12, 'Distance': .01, 'Height': sc}).outputs[0]
    return s.to(Base_Color=base, Metallic=.88, Roughness=s.math('MULTIPLY_ADD', n, .3, rough - .1), Normal=bump)

def lit(name, c, strength=6, core=.0):
    """Emissive that keeps its hue: whiter where it faces us, deeper at the rim."""
    s = NT(name); f = s.n('LayerWeight', {'Blend': .35}).outputs['Facing']
    c = Vector(x ** 1.7 for x in c[:3]); col = s.mix(f, c * (1 - core) + Vector((1, 1, 1)) * core, c)
    return s.to(Base_Color=c * .3, Emission_Color=col, Emission_Strength=strength * .36, Roughness=.3)

def canopy(name, c, amb=.5):
    s = NT(name); f = s.n('LayerWeight', {'Blend': .4}).outputs['Facing']; c = Vector(c)
    return s.to(Base_Color=c * .5, Metallic=.3, Roughness=.05, Coat_Weight=1., Emission_Color=s.mix(f, c, c * .25), Emission_Strength=amb)

def chitin(name, dark, light, vein=(.6, .2, 1), veinamt=1.0, ribs=0, scale=2.2, gloss=.25, strength=5):
    """Living shell: pigment pooled in hollows, pale ridges, growth-ring bump, light leaking from cracks."""
    s = NT(name); dark, light = Vector(dark), Vector(light)
    pt = s.n('NewGeometry').outputs['Pointiness']; n = s.noise(scale * 1.6, 8, dist=.6)
    f = s.n('LayerWeight', {'Blend': .45}).outputs['Facing']
    m = s.math('ADD', s.ramp(n, .3, .72, 0, .75), s.math('MULTIPLY', s.edge(.05 * DETAIL), .7), clamp=True)
    base = s.mix(m, dark, light); base = s.mix(s.math('MULTIPLY', f, .55), base, Vector(vein) * .35 + light * .25)
    cav = s.ramp(s.ao(.25 * DETAIL), .85, .25); base = s.mix(s.math('MULTIPLY', cav, .85), base, dark * .3)
    warp = s.n('VectorMath', {0: s.obj, 1: s.n('VectorMath', {0: s.n('TexNoise', {'Vector': s.obj, 'Scale': 3.}).outputs['Color'], 'Scale': .35}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    v = s.n('TexVoronoi', {'Vector': warp, 'Scale': scale}, feature='DISTANCE_TO_EDGE').outputs[0]
    crack = s.ramp(v, .035, .006); gate = s.ramp(s.noise(1.7, 2), .5, .62)
    em = s.math('MULTIPLY', crack, s.math('MULTIPLY', gate, veinamt))
    h = s.math('ADD', s.math('MULTIPLY', s.ramp(v, 0, .09), .8), s.math('MULTIPLY', s.noise(18, 4), .25))
    if ribs:
        w = s.n('TexWave', {'Vector': s.obj, 'Scale': ribs, 'Distortion': 1.6, 'Detail': 2.}, bands_direction='Y').outputs[1]; h = s.math('ADD', h, s.math('MULTIPLY', w, .9))
    bump = s.n('Bump', {'Strength': .55, 'Distance': .03 * DETAIL, 'Height': h}).outputs[0]
    return s.to(Base_Color=base, Roughness=s.math('MULTIPLY_ADD', n, .35, gloss), Coat_Weight=.6, Coat_Roughness=.15, Normal=bump, Metallic=.1,
                Emission_Color=vein, Emission_Strength=s.math('MULTIPLY', em, strength), Subsurface_Weight=.12, Subsurface_Radius=(.1, .05, .15))

def patina(name, green=(.16, .42, .35), metal=(.36, .2, .1), amt=.62, rough=.5):
    """Grown bronze gone verdigris: crusted green over brown metal, bright on the rubbed ridges."""
    s = NT(name); green, metal = Vector(green), Vector(metal)
    n = s.noise(3.2, 9, dist=.5); fine = s.noise(14, 6); k = s.ramp(s.math('ADD', n, s.math('MULTIPLY', fine, .3)), .92 - amt * .5, 1.02 - amt * .5)
    g = s.mix(s.ramp(fine, .35, .65), green * .7, green * 1.35 + Vector((.03, .05, .05))); base = s.mix(k, metal, g)
    cav = s.ramp(s.ao(.2 * DETAIL), .88, .25); base = s.mix(s.math('MULTIPLY', cav, .85), base, Vector((.012, .022, .018)))
    e = s.math('MULTIPLY', s.edge(.03 * DETAIL), .65); base = s.mix(e, base, Vector((.62, .66, .5)))
    st = s.n('TexWave', {'Vector': s.obj, 'Scale': 5., 'Distortion': 9., 'Detail': 3., 'Detail Scale': 1.5}).outputs[1]
    bump = s.n('Bump', {'Strength': .5, 'Distance': .02 * DETAIL, 'Height': s.math('ADD', fine, s.math('MULTIPLY', st, .35))}).outputs[0]
    return s.to(Base_Color=base, Metallic=s.math('MULTIPLY_ADD', k, -.6, .8), Roughness=s.math('MULTIPLY_ADD', k, .22, rough - .12), Normal=bump)

def bone(name, c=(.74, .66, .5), dark=(.2, .13, .07)):
    s = NT(name); c, dark = Vector(c), Vector(dark)
    n = s.noise(5, 9, s.mapv((2, .7, 1)), .4); base = s.mix(s.ramp(n, .45, .8), c, c * .6 + dark * .3)
    cav = s.ramp(s.ao(.2 * DETAIL), .9, .3); base = s.mix(s.math('MULTIPLY', cav, .9), base, dark)
    por = s.noise(26, 4); bump = s.n('Bump', {'Strength': .4, 'Distance': .015 * DETAIL, 'Height': s.math('ADD', n, s.math('MULTIPLY', por, .4))}).outputs[0]
    return s.to(Base_Color=base, Roughness=.5, Normal=bump, Subsurface_Weight=.15, Subsurface_Radius=(.12, .07, .04), Coat_Weight=.15)

def membrane(name, c, vein, alpha=.8, glowamt=.0, scale=3.):
    """Thin wing skin: veined, slightly see-through."""
    s = NT(name); c, vein = Vector(c), Vector(vein)
    v = s.n('TexVoronoi', {'Vector': s.obj, 'Scale': scale}, feature='DISTANCE_TO_EDGE').outputs[0]; k = s.ramp(v, .05, .015)
    n = s.noise(4, 6); base = s.mix(s.ramp(n, .3, .7), c * .7, c * 1.15); base = s.mix(k, base, vein)
    base = s.mix(s.math('MULTIPLY', s.ramp(s.ao(.15), .9, .3), .8), base, c * .15)
    return s.to(Base_Color=base, Roughness=.42, Alpha=s.math('MAXIMUM', k, alpha, clamp=True), Coat_Weight=.3, Emission_Color=vein, Emission_Strength=s.math('MULTIPLY', k, glowamt),
                Normal=s.n('Bump', {'Strength': .5, 'Distance': .02, 'Height': k}).outputs[0])

# ------------------------------------------------------------------ geometry
def cr(P, t):
    """Catmull-Rom through tuples P, t in 0..1."""
    n = len(P) - 1; f = min(max(t, 0), 1) * n; i = min(int(f), n - 1); u = f - i
    a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n)]
    return tuple(.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3) for p, q, r, s in zip(a, b, c, d))
def ln(P, t):
    n = len(P) - 1; f = min(max(t, 0), 1) * n; i = min(int(f), n - 1); u = f - i
    return tuple(p + (q - p) * u for p, q in zip(P[i], P[i + 1]))

def mesh(rings, mat, closed=True, caps=True, smooth=40, bevel=0, sym=False, name='m'):
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in r] for r in rings]; k = len(R[0])
    for A, B in zip(R, R[1:]):
        for i in range(k if closed else k - 1):
            try: bm.faces.new((A[i], A[(i + 1) % k], B[(i + 1) % k], B[i]))
            except ValueError: pass
    if caps and closed:
        bm.faces.new(R[0]); bm.faces.new(R[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return fin(me, mat, smooth, bevel, sym)
def fin(me, mat, smooth=40, bevel=0, sym=False):
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(smooth))
    o = _link(bpy.data.objects.new(me.name, me), mat, bevel)
    if bevel: o.modifiers['b'].angle_limit = math.radians(max(30, smooth)); o.modifiers['b'].harden_normals = bool(smooth)
    return mirror(o) if sym else o

def hull(sec, mat, sides=40, power=2.4, n=48, sym=False, smooth=45, chine=0, lin=False, bevel=0):
    """Smooth body along Y; sec = [(y, half_w, half_h, x, z[, power])]. chine>0 pinches the waterline outward into an edge."""
    S = [tuple(s) + (0,) * (5 - len(s)) + ((power,) if len(s) < 6 else ()) if len(s) < 6 else tuple(s) for s in sec]; rings = []
    if lin: n = len(S) - 1
    for j in range(n + 1):
        y, w, h, x, z, p = (ln if lin else cr)(S, j / n); w, h = max(w, .002), max(h, .002); r = []
        for i in range(sides):
            a = i / sides * math.tau; ca, sa = math.cos(a), math.sin(a); k = (abs(ca) ** p + abs(sa) ** p) ** (-1 / p)
            px = ca * k * (1 + chine * abs(ca) ** 8); r.append((x + px * w, y, z + sa * k * h))
        rings.append(r)
    return mesh(rings, mat, smooth=smooth, sym=sym, bevel=bevel)

def wing(sec, mat, n=28, chord=14, sym=True, belly=.35, peak=.35, lin=False, smooth=50):
    """Airfoil wing; sec = [(x, y_lead, y_trail, z, thick)] root to tip."""
    rings = []
    for j in range(n + 1):
        x, yl, yt, z, th = (ln if lin else cr)(sec, j / n); r = []; th = max(th, .004)
        prof = lambda u: (u / peak) ** .55 if u < peak else (1 - (u - peak) / (1 - peak)) ** .9
        for i in range(chord + 1): u = i / chord; r.append((x, yl + (yt - yl) * u, z + th * max(prof(u), .06)))
        for i in range(chord, -1, -1): u = i / chord; r.append((x, yl + (yt - yl) * u, z - th * belly * max(prof(u), .06)))
        rings.append(r)
    return mesh(rings, mat, smooth=smooth, sym=sym)

BLADE = [(0, .45), (.15, .8), (.4, 1), (.7, .8), (.9, .42), (1, .03)]
CLAW = [(0, 1), (.3, .85), (.6, .55), (.85, .25), (1, .02)]
LEAF = [(0, .15), (.2, .7), (.45, 1), (.75, .7), (1, .03)]
FEATHER = [(0, .55), (.3, .85), (.65, 1), (.86, .85), (.96, .5), (1, .1)]
def leaf(spine, width, thick, mat, prof=BLADE, n=22, ridge=.5, sharp=True, sym=False, twist=0, belly=.3, round_=False, bevel=0):
    """Ridged blade / feather / claw / petal along a 3D spine. ridge = where the crest sits across the width; twist rolls it."""
    def pw(t):
        for (a, u), (b, v) in zip(prof, prof[1:]):
            if t <= b: k = (t - a) / (b - a); return u + (v - u) * k
        return prof[-1][1]
    rings = []
    for j in range(n + 1):
        t = j / n; p = Vector(cr(spine, t)); q = Vector(cr(spine, min(t + .01, 1))) - Vector(cr(spine, max(t - .01, 0))); q.normalize()
        side = q.cross(Vector((0, 0, 1))); side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0)); up = side.cross(q).normalized()
        tw = math.radians(twist); side, up = side * math.cos(tw) + up * math.sin(tw), up * math.cos(tw) - side * math.sin(tw)
        w = width * pw(t); h = thick * (.25 + .75 * pw(t)) if pw(t) > .05 else thick * pw(t)
        if round_: P = [(math.cos(a / 14 * math.tau) * w, max(math.sin(a / 14 * math.tau), -belly) * h) for a in range(14)]
        else:
            c = (ridge - .5) * 2 * w; P = [(-w, 0), (-w * .5 + c * .5, h * .62), (c, h), (w * .5 + c * .5, h * .62), (w, 0), (w * .5, -h * belly), (-w * .5, -h * belly)]
        rings.append([tuple(p + side * a + up * b) for a, b in P])
    return mesh(rings, mat, smooth=(24 if sharp and not round_ else 70), sym=sym, bevel=bevel)

def lathe(prof, loc, mat, axis='Z', seg=56, arc=(0, 360), sym=False, smooth=35, closed=False, scale=(1, 1, 1)):
    """Revolve [(r, h)] about an axis through loc. closed=True joins profile end to start (rings)."""
    full = abs(arc[1] - arc[0]) >= 360; rings = []
    for j in range(seg + (0 if full else 1)):
        a = math.radians(arc[0] + (arc[1] - arc[0]) * j / seg); ca, sa = math.cos(a), math.sin(a); r = []
        for q, h in prof:
            v = {'Z': (ca * q, sa * q, h), 'Y': (ca * q, h, sa * q), 'X': (h, ca * q, sa * q)}[axis]; r.append(tuple(l + c * s for l, c, s in zip(loc, v, scale)))
        rings.append(r)
    if full: rings.append(rings[0])
    return mesh(rings, mat, closed=closed, caps=not full, smooth=smooth, sym=sym)
def ringof(R, w, h, loc, mat, arc=(0, 360), seg=72, cut=.25, **kw):
    """Ring with a chamfered-box section: radius R, half width w, half height h."""
    c = min(w, h) * cut * 2; P = [(R - w, -h + c), (R - w, h - c), (R - w + c, h), (R + w - c, h), (R + w, h - c), (R + w, -h + c), (R + w - c, -h), (R - w + c, -h)]
    return lathe(P, loc, mat, arc=arc, seg=seg, closed=True, **kw)
def dome(r, h, loc, mat, sym=False, scale=(1, 1, 1), n=10):
    return lathe([(r * math.cos(i / n * math.pi / 2) + 1e-4, h * math.sin(i / n * math.pi / 2)) for i in range(n + 1)], loc, mat, sym=sym, smooth=60, scale=scale)
def barrel(x, z, prof, mat, sym=True, seg=28):
    """Turned gun along +Y. prof=[(y, r)]."""
    P = [(1e-4, prof[0][0])] + [(r, y) for y, r in prof] + [(1e-4, prof[-1][0])]; return lathe(P, (x, 0, z), mat, 'Y', seg=seg, sym=sym)

def _bvh(on):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); V, F = [], []
    for o in on:
        e = o.evaluated_get(dg); me = e.to_mesh(); k = len(V); V += [e.matrix_world @ v.co for v in me.vertices]; F += [tuple(i + k for i in p.vertices) for p in me.polygons]; e.to_mesh_clear()
    return BVHTree.FromPolygons(V, F)
def _drop(bv, x, y, fallback=0.):
    h = bv.ray_cast(Vector((x, y, 50)), Vector((0, 0, -1)))[0]
    if h is None:
        h = bv.find_nearest(Vector((x, y, fallback)))[0]
    return h.z if h else fallback
def skin(points, on, mat, thick=.035, lift=.0, sym=True, step=.07, bevel=.012, curve=False):
    """Armour plate cut to an (x,y) outline and laid over the surface of `on`, casting real shadows at its rim."""
    bv = _bvh(on if isinstance(on, (list, tuple)) else [on])
    if curve: points = [cr(list(points) + [points[0]], i / (len(points) * 7)) for i in range(len(points) * 7)]
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in points])
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    for ax, lo, hi in ((0, min(xs), max(xs)), (1, min(ys), max(ys))):
        k = lo + step
        while k < hi - step * .3:
            co, no = [0, 0, 0], [0, 0, 0]; co[ax] = k; no[ax] = 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no); k += step
    if bm.faces and sum(f.normal.z if f.normal.length else 0 for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    for v in bm.verts: v.co.z = _drop(bv, v.co.x, v.co.y) + lift
    me = bpy.data.meshes.new('skin'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat)
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = thick; so.offset = 1; so.use_even_offset = False
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(55); b.harden_normals = True
    return mirror(o) if sym else o
def ribbon(path, w, on, mat, thick=.012, lift=0, sym=True, n=24, taper=False, close=False):
    """Conformal stripe / seam / inlay along an (x,y) path."""
    P = [cr(path + ([path[0]] if close else []), i / n) for i in range(n + 1)]; a, b = [], []
    for i, p in enumerate(P):
        q, r = P[max(i - 1, 0)], P[min(i + 1, n)]; d = Vector((r[0] - q[0], r[1] - q[1])); d = d.normalized() if d.length else Vector((0, 1)); k = w * (1 - .85 * i / n if taper else 1)
        a.append((p[0] - d.y * k, p[1] + d.x * k)); b.append((p[0] + d.y * k, p[1] - d.x * k))
    return skin(a + b[::-1], on, mat, thick, lift, sym, step=.09, bevel=0)

def vine(P, r, mat, sym=False, res=6):
    """Smooth organic tube through every point; r = radius or list."""
    n = (len(P) - 1) * res; R = r if isinstance(r, (list, tuple)) else [r] * len(P); rings = []; up = Vector((0, 0, 1)); k = 12
    for j in range(n + 1):
        t = j / n; p = Vector(cr(P, t)); q = (Vector(cr(P, min(t + .01, 1))) - Vector(cr(P, max(t - .01, 0)))).normalized()
        a = q.cross(up); a = a.normalized() if a.length > .05 else q.cross(Vector((1, 0, 0))).normalized(); b = a.cross(q); rad = max(ln([(x,) for x in R], t)[0], .002)
        rings.append([tuple(p + (a * math.cos(i / k * math.tau) + b * math.sin(i / k * math.tau)) * rad) for i in range(k)])
    return mesh(rings, mat, smooth=80, sym=sym)

def fuse(obs, mat, voxel=.03, smooth=6, disp=.0, dscale=.35, disp2=0., sub=False):
    """Weld parts into one grown body: voxel remesh, relax, displace. Consumes obs."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); bm = bmesh.new()
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm.from_mesh(me)
    me = bpy.data.meshes.new('fuse'); bm.to_mesh(me); bm.free()
    for o in obs: bpy.data.objects.remove(o)
    o = bpy.data.objects.new('fuse', me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    for k, (d, ds) in enumerate(((disp, dscale), (disp2, dscale * .3))):
        if d:
            tx = bpy.data.textures.new('d%d' % k, 'CLOUDS'); tx.noise_scale = ds; tx.noise_depth = 3
            m = o.modifiers.new('d%d' % k, 'DISPLACE'); m.texture = tx; m.strength = d; m.mid_level = .5; m.texture_coords = 'LOCAL'
    dg.update(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    for p in me2.polygons: p.use_smooth = True
    me2.materials.clear(); o = bpy.data.objects.new('grown', me2); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat); return o
def ball(p, r, s=(1, 1, 1), sym=False, mat=None): return sphere(p, r, mat, s, sym)
def sy(P): return [(-p[0],) + tuple(p[1:]) for p in P]

def nozzle(x, y, z, r, shell, dark, hot, sym=True, length=.42, fins=0):
    """Engine: banded housing, petalled bell, light in the throat and in top cooling slots."""
    L = length
    lathe([(1e-4, y + L * .5), (r * .7, y + L * .5), (r * .98, y + L * .3), (r, y + L * .05), (r * .94, y + L * .02), (r * .94, y - L * .05), (r, y - L * .08), (r * .98, y - L * .18), (r * .8, y - L * .22)], (x, 0, z), shell, 'Y', sym=sym)
    lathe([(r * .8, y - L * .2), (r * .9, y - L * .3), (r * .66, y - L * .62), (r * .56, y - L * .62), (r * .6, y - L * .35), (1e-4, y - L * .3)], (x, 0, z), dark, 'Y', sym=sym)
    lathe([(r * .5, y - L * .5), (r * .46, y - L * .68), (r * .3, y - L * .9), (1e-4, y - L * 1.08)], (x, 0, z), hot, 'Y', sym=sym)
    lathe([(r * 1.005, y - L * .035), (r * .96, y - L * .035), (r * .96, y + L * .0), (r * 1.005, y)], (x, 0, z), hot, 'Y', sym=sym)

def rivets(path, on, mat, n=10, r=.014, sym=True):
    bv = _bvh(on if isinstance(on, (list, tuple)) else [on])
    for i in range(n): x, y = cr(path, i / max(1, n - 1))[:2]; dome(r, r * .8, (x, y, _drop(bv, x, y)), mat, sym=sym, n=3)

# ------------------------------------------------------------------ output
def shoot(name, px, face, bank=False, bloom=0, exposure=.3, samples=44, rot=0, sat=1.22):
    from PIL import Image, ImageFilter
    import numpy as np
    sc = bpy.context.scene; bpy.context.view_layer.update()
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.exposure = exposure
    sc.cycles.samples = 12 if DRAFT else samples; sc.cycles.max_bounces = 5; ss = 1 if DRAFT else 1.25
    # a broad soft overhead fill so paint colours read over dark space
    l = bpy.data.lights.new('fill', 'AREA'); l.energy = 70; l.size = 9; l.color = (.95, .95, 1); fo = bpy.data.objects.new('fill', l); fo.location = (-1, 1, 11); sc.collection.objects.link(fo)
    for o in sc.objects:
        if o.type == 'LIGHT' and o.data.energy > 800: o.data.energy = 1500; o.data.size = 1.6
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = .5
    sc.view_settings.look = 'AgX - High Contrast'
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    obs = [o for o in sc.objects if o.type in ('MESH', 'CURVE') and not o.parent and not o.hide_render]
    for o in obs: o.parent = root
    if '_origin' in bpy.data.objects: bpy.data.objects['_origin'].parent = root          # mirror planes must bank with the hull
    root.rotation_euler[2] = math.radians(rot); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); hx = 0; y0, y1 = 9e9, -9e9; x0, x1 = 9e9, -9e9
    for o in obs:
        e = o.evaluated_get(dg)
        for c in e.bound_box: p = e.matrix_world @ Vector(c); x0, x1, y0, y1 = min(x0, p.x), max(x1, p.x), min(y0, p.y), max(y1, p.y)
    if bank or abs(x0 + x1) < .12: hx = max(-x0, x1); x0, x1 = -hx, hx
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = ((x0 + x1) / 2, (y0 + y1) / 2, 30); sc.camera = co
    if face == 'down':
        co.rotation_euler[2] = math.pi
        for o in sc.objects:
            if o.type == 'LIGHT': o.location = (-o.location.x, -o.location.y, o.location.z); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    pad = 1.05 if not bloom else 1.12; w, h = (x1 - x0) * pad, (y1 - y0) * pad; cam.ortho_scale = max(w, h); k = px * ss / max(w, h)
    sc.render.resolution_x, sc.render.resolution_y = round(w * k), round(h * k); os.makedirs(OUT, exist_ok=True); ims = []
    for suf, roll in ((('_l', -24), ('', 0), ('_r', 24)) if bank else (('', 0),)):
        root.rotation_mode = 'XYZ'; root.rotation_euler[1] = math.radians(roll)
        tmp = os.path.join(OUT, '.%s%s.png' % (name, suf)); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = Image.open(tmp).convert('RGBA'); im.load(); os.remove(tmp)
        if bloom:
            a = np.asarray(im).astype('f4') / 255; rgb, al = a[..., :3], a[..., 3:]
            br = np.clip((rgb.max(-1, keepdims=True) - .62) / .38, 0, 1) * np.clip((rgb.max(-1, keepdims=True) - rgb.min(-1, keepdims=True)) * 2.2, 0, 1) * al
            def bl(x, s): return np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(s))).astype('f4') / 255
            g = bl(rgb * br, px * .012) * .7 + bl(rgb * br, px * .035) * .9; g *= bloom; ga = g.max(-1, keepdims=True).clip(0, 1); na = al + ga * (1 - al)
            col = (rgb * al + g).clip(0, 1) / np.maximum(na, 1e-3); im = Image.fromarray((np.concatenate([col.clip(0, 1), na], -1) * 255).astype('u1'))
        a = np.asarray(im).astype('f4') / 255; g = a[..., :3] @ np.array([.3, .59, .11], 'f4'); c = g[..., None] + (a[..., :3] - g[..., None]) * sat
        c = c.clip(0, 1); c = c * (1 - .22) + .22 * (c * c * (3 - 2 * c)); im = Image.fromarray((np.concatenate([c, a[..., 3:]], -1) * 255 + .5).astype('u1'))
        ims.append((suf, im))
    bb = [im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for _, im in ims]; W, H = ims[0][1].size
    box_ = [min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)]
    if hx: m = min(box_[0], W - box_[2]); box_[0], box_[2] = m, W - m          # keep the keel on the canvas centre
    for suf, im in ims:
        im = im.crop(box_); f = px / max(im.size); im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
        im.save(os.path.join(OUT, name + suf + '.webp'), quality=92, method=6)
    return im.size

# ================================================================== PLAYERS
@ship(420, 'up', True)
def p_kestrel():
    """Vantaris falcon in a stoop: brass beak-prow, ivory hood, swept wings built from overlapping blade-feathers."""
    blue = paint('blue', (.022, .09, .36), plate=1.5, rot=.5, tone=.22); blue2 = paint('blue2', (.035, .16, .52), plate=1.5, rot=.7); deep = paint('deep', (.018, .04, .15), plate=1.6, rot=.4)
    ivory = paint('ivory', (.74, .64, .46), under=(.25, .2, .15), plate=1.7, wear=.6, tone=.1); brass = bare('brass', (.8, .46, .14)); iron = bare('iron', (.17, .18, .22), .4)
    hot = lit('hot', (.02, .55, 1), 3.2, .08); gl = canopy('gl', (.05, .42, .7), .55)
    # primaries: six long pointed blades fanned under the arm, each stepped below its neighbour
    for i in range(6):
        t = i / 5; bx, by = .6 + .98 * t, .0 - .5 * t; L = 1.62 - .1 * t - .42 * t * t; a = math.radians(-86 + 17 * t); ca, sa = math.cos(a), math.sin(a); z = -.02 - .03 * i
        f = leaf([(bx, by, z), (bx + ca * L * .5 + .05, by + sa * L * .5, z + .02), (bx + ca * L, by + sa * L, z - .07)], .17 - .035 * t, .075, blue if i % 2 else deep, [(0, .7), (.4, 1), (.7, .92), (.86, .6), (1, .02)], ridge=.3, sym=True)
        leaf([(bx + ca * L * .66 + .035, by + sa * L * .66, z + .02), (bx + ca * L * .85 + .02, by + sa * L * .85, z - .015), (bx + ca * L * 1.01, by + sa * L * 1.01, z - .065)], .125 - .025 * t, .075, ivory if i < 5 else brass, [(0, .02), (.3, .75), (.45, .8), (1, .02)], ridge=.3, sym=True)
    # wing arm
    w = wing([(.18, .7, -.66, .03, .2), (.6, .55, -.5, .07, .19), (1.1, .2, -.5, .08, .14), (1.55, -.32, -.72, .05, .09), (1.88, -.98, -1.18, .0, .045), (1.98, -1.42, -1.46, -.03, .02)], blue, smooth=60)
    # coverts: shorter second tier
    for i in range(5):
        t = i / 4; bx, by = .52 + .86 * t, .16 - .36 * t - .1 * t * t; L = .78 - .16 * t; a = math.radians(-88 + 22 * t); ca, sa = math.cos(a), math.sin(a); z = .2 - .035 * i
        leaf([(bx, by, z), (bx + ca * L * .5 + .02, by + sa * L * .5, z + .015), (bx + ca * L, by + sa * L, z - .09)], .15 - .03 * t, .06, blue2, [(0, .6), (.45, 1), (.72, .85), (1, .02)], ridge=.3, sym=True)
    # brass leading edge, ivory shoulder shield with house stripe
    skin([(.36, .69), (.62, .56), (.88, .4), (1.12, .19), (1.36, -.08), (1.56, -.32), (1.89, -.98), (1.99, -1.4), (1.84, -1.0), (1.48, -.4), (1.26, -.14), (1.02, .08), (.8, .23), (.58, .36), (.36, .46)], w, brass, .045)
    sh = skin([(.36, .4), (.6, .3), (.84, .15), (1.08, -.06), (1.2, -.22), (1.08, -.26), (.9, -.12), (.66, .02), (.36, .1)], w, ivory, .07, lift=.03)
    ribbon([(.44, .22), (.7, .13), (.94, -.04), (1.08, -.17)], .022, sh, blue, .012)
    rivets([(.42, .56), (.7, .42), (1.12, .08), (1.5, -.36), (1.82, -.92)], w, iron, 12, .02)
    # tail: two long blades and a short keel
    for q, (x, L, a, wd, m) in enumerate(((.12, 1.0, -97, .1, deep), (.2, 1.08, -76, .13, blue), (.17, .72, -84, .1, ivory))):
        a = math.radians(a); leaf([(x, -1.0, .04 + .05 * q), (x + math.cos(a) * L * .5, -1.0 + math.sin(a) * L * .5, .06 + .05 * q), (x + math.cos(a) * L, -1.0 + math.sin(a) * L, -.05)], wd, .08, m, [(0, .6), (.5, 1), (.75, .8), (1, .02)], ridge=.35, sym=True)
    # fuselage
    b = hull([(-1.3, .1, .1, 0, .06), (-1.0, .23, .2, 0, .08), (-.4, .32, .32, 0, .09), (.25, .33, .33, 0, .1), (.8, .25, .28, 0, .1), (1.3, .17, .2, 0, .08), (1.75, .1, .12, 0, .03), (2.05, .03, .04, 0, -.03)], blue, chine=.18)
    skin([(0, 1.98), (.05, 1.86), (.1, 1.66), (.15, 1.38), (.2, 1.12), (.24, .86), (.2, .6), (.13, .84), (.09, 1.2), (.0, 1.34)], b, ivory, .045)
    hull([(1.62, .115, .1, 0, .1), (1.86, .085, .09, 0, .06), (2.12, .04, .06, 0, -.01), (2.3, .006, .02, 0, -.07)], brass, chine=.15)
    ribbon([(.06, 1.62), (.1, 1.42), (.145, 1.16), (.17, .95)], .014, b, deep, .056)
    skin([(.155, 1.3), (.185, 1.16), (.2, 1.02), (.17, 1.08)], b, hot, .062, bevel=0)
    # canopy set in a brass coaming
    hull([(.05, .1, .06, 0, .36), (.34, .185, .1, 0, .35), (.7, .165, .1, 0, .31), (1.06, .075, .06, 0, .25), (1.2, .015, .03, 0, .22)], brass, power=2.2)
    hull([(.16, .04, .05, 0, .4), (.38, .145, .16, 0, .37), (.7, .13, .15, 0, .33), (1.0, .055, .07, 0, .27), (1.1, .01, .02, 0, .25)], gl, power=2)
    for y, r, z in ((.44, .16, .37), (.74, .138, .33)): lathe([(r, y - .014), (r * 1.08, y - .014), (r * 1.08, y + .014), (r, y + .014)], (0, 0, z), brass, 'Y', arc=(0, 180), closed=True)
    # dorsal armour, stepped down toward the tail
    for i, (y, wd) in enumerate(((.0, .23), (-.36, .21), (-.7, .17))):
        skin([(0, y), (wd * .6, y + .1), (wd, y - .04), (wd * .8, y - .3), (0, y - .46)], b, (ivory, blue2, ivory)[i], .06, lift=.045 - .015 * i)
    leaf([(0, -.05, .46), (0, -.6, .5), (0, -1.36, .22)], .032, .12, brass, LEAF)
    # engines
    nozzle(.45, -.82, .13, .17, deep, iron, hot, length=.62)
    e = leaf([(.45, .3, .16), (.45, -.2, .33), (.45, -.76, .25)], .165, .12, blue, LEAF, round_=True, sym=True)
    skin([(.45, .02), (.53, -.12), (.52, -.42), (.45, -.52), (.38, -.42), (.37, -.12)], e, brass, .02)
    skin([(.45, -.08), (.485, -.16), (.48, -.38), (.45, -.44), (.42, -.38), (.415, -.16)], e, iron, .03)
    # wing-root cannons
    barrel(.56, .05, [(.2, .07), (.66, .07), (.67, .05), (1.06, .04), (1.07, .058), (1.2, .058), (1.21, .03)], iron); barrel(.56, .05, [(.6, .078), (.68, .078)], brass)

@ship(420, 'up', True)
def p_strider():
    """Qasirin dune skimmer: dragonfly hull, four canvas-and-spar wings, twin amber eyes, long banded tail."""
    sand = paint('sand', (.56, .33, .12), under=(.3, .2, .13), plate=1.9, rot=.2, grime=.7, tone=.2); rust = paint('rust', (.36, .07, .018), under=(.55, .4, .25), plate=1.7, rot=.5, grime=.6, tone=.25)
    iron = bare('iron', (.2, .17, .15), .42); brass = bare('brass', (.72, .42, .15)); cloth = membrane('cloth', (.62, .4, .17), (.4, .22, .08), .97, scale=1.2); cloth2 = membrane('cloth2', (.36, .075, .02), (.2, .05, .02), .97, scale=1.2)
    hot = lit('hot', (1, .5, .03), 4.5, .1); eye = canopy('eye', (.6, .2, .015), .3)
    WG = [(0, .35), (.1, .62), (.3, .95), (.5, 1), (.72, .74), (.9, .34), (1, .03)]
    def iwing(S, wd, z, nb):
        """Blade-shaped canvas wing: heavy leading spar, straight raked battens that poke past the cloth."""
        S = [(x, y, z + dz) for (x, y), dz in zip(S, (.08, .14, .12, 0))]
        f = lambda t: next(u + (v - u) * (t - a) / (b - a) for (a, u), (b, v) in zip(WG, WG[1:]) if t <= b)
        def P(t, o, dz=0):
            c, q, r = cr(S, t), cr(S, min(t + .01, 1)), cr(S, max(t - .01, 0)); d = Vector((q[0] - r[0], q[1] - r[1])).normalized(); o *= f(t) * wd; return (c[0] - d.y * o, c[1] + d.x * o, c[2] + dz)
        ts = [i / nb for i in range(nb + 1)]
        for i, (a, b) in enumerate(zip(ts, ts[1:])):                                                   # cloth bays, sagging between battens, scalloped hem
            m = (a + b) / 2; rows = []
            for k in range(7):
                o = .9 - k / 6 * 1.85; rk = .1 * k / 6; sag = lambda u: -.03 * math.sin(u * math.pi); hem = lambda u: (.16 * math.sin(u * math.pi) if k == 6 else 0)
                rows.append([P(min(a + (b - a) * u / 6 + rk, .999), o + hem(u / 6), .02 + sag(u / 6)) for u in range(7)])
            mesh([r + [(x, y, zz - .015) for x, y, zz in r[::-1]] for r in rows], cloth2 if i in (nb - 1, nb - 3) else cloth, sym=True, smooth=70)
        for i, t in enumerate(ts[1:-1]): vine([P(t, .85, .03), P(min(t + .05, 1), 0, .05), P(min(t + .115, .999), -1.12, .01)], [.026, .024, .01], iron, sym=True)
        leaf([P(t, .93, .02) for t in (0, .33, .66, 1)], .062, .085, rust, [(0, 1), (.6, .8), (1, .15)], n=26, sym=True)
        leaf([P(t, .93, .07) for t in (.03, .15, .3)], .055, .06, iron, LEAF, sym=True)
        for t in (.36, .5, .64): x, y, zz = P(t, .93, .1); dome(.022, .02, (x, y, zz), brass, sym=True, n=3)
    iwing([(.2, -.05), (.75, -.42), (1.2, -1.0), (1.4, -1.85)], .31, -.08, 6)
    iwing([(.2, .5), (1.05, .42), (1.78, -.05), (2.2, -.85)], .37, .1, 8)
    # tail: banded, overlapping shells
    for i in range(4):
        y = -.6 - .27 * i; w = .23 - .03 * i
        hull([(y + .2, w * .8, w * .8, 0, .06), (y + .1, w * 1.02, w * 1.02, 0, .06), (y - .1, w * 1.08, w * 1.06, 0, .06), (y - .13, w * .86, w * .86, 0, .06), (y - .2, w * .7, w * .7, 0, .06)], sand if i % 2 == 0 else rust, n=24)
        if i % 2 == 0: ribbon([(.0, y + .06), (.0, y - .1)], .02, bpy.context.scene.objects[-1], brass, .03, sym=False)
    leaf([(0, -1.45, .1), (0, -1.75, .12), (0, -2.15, .02)], .05, .07, iron, LEAF); leaf([(.03, -1.4, .06), (.24, -1.65, .06), (.3, -2.05, .0)], .085, .06, rust, LEAF, sym=True)
    # thorax
    b = hull([(-.62, .17, .17, 0, .06), (-.35, .33, .28, 0, .1), (.05, .42, .36, 0, .12), (.42, .4, .36, 0, .13), (.78, .27, .27, 0, .1), (.98, .2, .2, 0, .06)], sand, power=2.2, chine=.08)
    skin([(0, .7), (.13, .62), (.2, .3), (.17, -.1), (.08, -.42), (0, -.5)], b, rust, .055, lift=.02)
    skin([(0, .5), (.06, .44), (.07, .1), (0, -.2)], b, iron, .1); ribbon([(0, .4), (0, -.08)], .02, b, hot, .115, sym=False)
    skin([(.24, .62), (.33, .5), (.38, .2), (.3, .0), (.25, .24)], b, sand, .06, lift=.01); rivets([(.225, .58), (.24, .3), (.22, -.05), (.12, -.4)], b, brass, 8, .018)
    # wing-root turbines
    for x, y, r in ((.42, .36, .17), (.36, -.12, .13)):
        ringof(r, .035, .06, (x, y, .3), iron, sym=True); dome(r * .4, .08, (x, y, .3), brass, sym=True); cyl((x, y, .27), r, .04, iron, sym=True)
        for k in range(8):
            a = k / 8 * math.tau; leaf([(x + math.cos(a) * r * .35, y + math.sin(a) * r * .35, .31), (x + math.cos(a + .25) * r * .7, y + math.sin(a + .25) * r * .7, .325), (x + math.cos(a + .5) * r * .95, y + math.sin(a + .5) * r * .95, .31)], r * .16, .02, rust, CLAW, n=6, sym=True)
    # head: twin eyes, brow, mandible guns
    hull([(.86, .2, .17, 0, .08), (1.08, .24, .2, 0, .08), (1.32, .17, .15, 0, .05), (1.52, .06, .06, 0, .0)], rust, chine=.1)
    hull([(.98, .04, .05, .125, .17), (1.1, .115, .13, .135, .17), (1.26, .1, .12, .115, .13), (1.42, .03, .04, .075, .07)], eye, power=2, sym=True)
    leaf([(0, .84, .27), (0, 1.12, .3), (0, 1.56, .06)], .045, .06, brass, LEAF); leaf([(.05, .9, .25), (.2, .95, .28), (.3, 1.12, .16)], .05, .05, sand, LEAF, sym=True)
    vine([(.14, 1.3, .0), (.22, 1.52, .0), (.17, 1.72, 0)], [.07, .06, .05], iron, sym=True); barrel(.165, .0, [(1.6, .058), (1.84, .046), (1.85, .062), (1.95, .062), (1.96, .03)], iron)
    # engines beneath hind roots
    nozzle(.25, -.62, .0, .105, rust, iron, hot, length=.5)

def slab(P, z, th, mat, bevel=.04, sym=True):
    o = plate(P, z, th, mat, bevel, sym)
    if bevel: o.modifiers['b'].segments = 3; o.modifiers['b'].harden_normals = True
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(30)); return o

@ship(420, 'up', True)
def p_bulwark():
    """Captured Corvane siege frigate: slab armour in stepped tiers, shield-prow, twin siege guns, furnace heart."""
    gun = paint('gun', (.12, .13, .145), plate=1.5, tone=.28, metallic=.5, wear=1, grime=.75); gun2 = paint('gun2', (.2, .205, .21), plate=1.7, tone=.25, metallic=.45, wear=1, grime=.75); dk = paint('dk', (.06, .06, .065), plate=2)
    org = paint('org', (.66, .15, .012), under=(.2, .18, .16), plate=1.6, wear=1.3, grime=.8, tone=.16); iron = bare('iron', (.17, .165, .16), .4); brass = bare('brass', (.68, .4, .15))
    hot = lit('hot', (1, .47, .03), 4.2, .1)
    slab([(0, 1.05), (.72, 1.0), (1.2, .55), (1.32, -.5), (1.0, -1.2), (0, -1.25)], -.2, .26, dk, .05)
    # side skirts, three overlapping leaves of armour
    for i, (y0, y1, x) in enumerate(((.62, .02, 1.5), (.1, -.52, 1.6), (-.44, -1.12, 1.46))):
        slab([(.95, y0), (x - .14, y0 - .03), (x, y0 - .16), (x + .02, y1 + .1), (x - .1, y1), (.95, y1 + .04)], -.06 + .035 * i, .15, (gun2, org, gun2)[i], .035)
        for k in range(3): dome(.024, .02, (x - .1, y0 - .17 - k * (y0 - y1 - .3) / 2, .09 + .035 * i), iron, sym=True, n=3)
    # main deck tiers
    slab([(0, .92), (.6, .88), (.98, .5), (1.06, -.45), (.8, -1.02), (0, -1.08)], .02, .17, gun, .05)
    deck = slab([(0, .6), (.42, .58), (.66, .3), (.68, -.4), (.5, -.86), (0, -.9)], .17, .14, gun2, .05)
    slab([(.44, .5), (.62, .27), (.64, .02), (.5, .1), (.4, .36)], .29, .05, org, .02); slab([(.5, -.2), (.64, -.12), (.65, -.38), (.5, -.76), (.42, -.7), (.5, -.44)], .29, .05, org, .02)
    # shield prow: layered glacis
    slab([(0, 1.62), (.36, 1.52), (.86, 1.12), (1.02, .74), (.8, .66), (.42, .86), (0, .9)], -.08, .2, gun, .05)
    slab([(0, 1.5), (.3, 1.42), (.74, 1.08), (.86, .84), (.66, .86), (.3, 1.08), (0, 1.12)], .1, .12, org, .035)
    slab([(0, 1.3), (.2, 1.26), (.5, 1.02), (.56, .8), (.3, .78), (0, .84)], .2, .12, gun2, .035)
    slab([(0, 1.7), (.07, 1.64), (.09, 1.0), (.05, .7), (0, .68)], .2, .19, iron, .03)
    for x, y in ((.2, 1.38), (.42, 1.25), (.64, 1.08), (.78, .92)): dome(.03, .025, (x, y, .22), iron, sym=True, n=3)
    # siege guns in armoured sponsons
    slab([(.72, .5), (.98, .5), (1.12, .3), (1.12, -.5), (1.0, -.7), (.76, -.7), (.68, -.5), (.66, .3)], .16, .2, gun2, .06)
    slab([(.78, .12), (.94, .16), (1.04, .06), (1.04, -.34), (.96, -.46), (.82, -.46), (.75, -.34), (.75, .02)], .34, .1, org, .035)
    barrel(.89, .28, [(.3, .15), (.52, .16), (.54, .12), (1.2, .105), (1.21, .15), (1.44, .15), (1.46, .12), (1.5, .11)], iron)
    for y in (.62, .8, .98): barrel(.89, .28, [(y, .125), (y + .07, .125)], gun2)
    barrel(.89, .28, [(.54, .135), (.59, .135)], brass); barrel(.89, .28, [(1.27, .154), (1.31, .154)], hot)
    # furnace heart: ribbed cupola
    ringof(.31, .06, .06, (0, -.12, .34), iron); cyl((0, -.12, .32), .3, .06, hot)
    for k in range(8):
        a = (k + .5) / 8 * math.tau; leaf([(math.cos(a) * .3, -.12 + math.sin(a) * .3, .37), (math.cos(a) * .2, -.12 + math.sin(a) * .2, .45), (math.cos(a) * .06, -.12 + math.sin(a) * .06, .48)], .055, .05, gun2, [(0, 1), (1, .6)], n=6)
    dome(.13, .1, (0, -.12, .44), brass)
    # bridge, set back
    hull([(-.9, .13, .1, 0, .34), (-.72, .17, .16, 0, .36), (-.52, .14, .13, 0, .35), (-.45, .06, .06, 0, .33)], gun, power=3.5, bevel=.0); skin([(0, -.5), (.09, -.54), (.11, -.63), (0, -.6)], bpy.context.scene.objects[-1], hot, .012, bevel=0)
    skin([(0, .5), (.1, .42), (.1, .28), (0, .36)], deck, org, .03)
    # radiators and engines
    for i in range(5): box((.3, -.3 - .09 * i, .335), (.24, .045, .08), iron, .012, sym=True)
    for x, r in ((.28, .19), (.76, .17)): nozzle(x, -1.22, .0, r, gun, iron, hot, length=.55)
    slab([(.0, -.88), (.98, -.82), (.94, -1.08), (.52, -1.2), (0, -1.2)], .12, .1, gun, .03)
    slab([(.12, -.95), (.42, -.94), (.4, -1.08), (.14, -1.1)], .2, .04, org, .015); slab([(.6, -.92), (.88, -.9), (.84, -1.02), (.6, -1.06)], .2, .04, org, .015)

@ship(420, 'up', True)
def p_wraith():
    """Concord fold-crescent: bone-white shell over a black keel, a fold-ring turning between the horns."""
    wht = paint('wht', (.74, .73, .7), under=(.12, .12, .14), plate=1.5, rot=.8, tone=.07, grime=.35, metallic=.1, coat=.6, rough=.34); blk = paint('blk', (.05, .052, .068), under=(.45, .48, .55), plate=1.8, tone=.3, metallic=.4, coat=.6, rough=.34)
    iron = bare('iron', (.2, .21, .26), .32); cy = lit('cy', (.03, .72, 1), 3.4, .12); gl = canopy('gl', (.03, .3, .5), .5); silver = bare('silver', (.62, .64, .7), .26)
    C = [(0, -.72), (.62, -.66), (1.2, -.3), (1.5, .3), (1.38, .98), (.96, 1.72)]
    base = leaf([(x, y, .0) for x, y in C], .5, .22, blk, [(0, .92), (.3, 1), (.55, .82), (.8, .46), (1, .02)], n=60, ridge=.52, sym=True, sharp=True)
    # outer shell: long white scale plates, split by black gaps
    prof = lambda t: ln([(.92,), (1,), (.9,), (.62,), (.34,), (.02,)], t)[0] * .5
    def at(t, o):
        p, q = cr(C, t), cr(C, min(t + .01, 1)); r = cr(C, max(t - .01, 0)); d = Vector((q[0] - r[0], q[1] - r[1])).normalized(); return (p[0] + d.y * o * prof(t), p[1] - d.x * o * prof(t))
    cuts = [0.0, .2, .4, .6, .8, .995]
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        a2, b2 = a + (.012 if i else 0), b - .004; N = 7
        o = [at(a2 + (b2 - a2) * k / N, .95) for k in range(N + 1)]; q = [at(max(0, a2 + (b2 - a2) * k / N - .05 * (i > 0)), .02 - .1 * (k == 0)) for k in range(N, -1, -1)]
        skin(o + q, base, wht, .06, lift=.05 - .008 * i, step=.09)
    for i, (a, b) in enumerate(((.03, .3), (.33, .56), (.59, .78))):
        N = 6; skin([at(a + (b - a) * k / N, -.2) for k in range(N + 1)] + [at(a + (b - a) * k / N, -.78 + .1 * i) for k in range(N, -1, -1)], base, (blk, wht, blk)[i], .04, lift=.01, step=.09)
    ribbon([at(t, -.07) for t in (.04, .2, .36, .52, .68, .82)], .013, base, cy, .035, n=40)
    # trailing fins off the outer curve
    for t, L, a in ((.2, .62, -86), (.33, .8, -80)):
        p = at(t, .8); a = math.radians(a); leaf([(p[0], p[1], -.02), (p[0] + math.cos(a) * L * .5, p[1] + math.sin(a) * L * .5, .0), (p[0] + math.cos(a) * L - .06, p[1] + math.sin(a) * L, -.06)], .1, .07, blk, CLAW, sym=True, ridge=.4)
        leaf([(p[0], p[1], .05), (p[0] + math.cos(a) * L * .3, p[1] + math.sin(a) * L * .3, .06), (p[0] + math.cos(a) * L * .62 - .02, p[1] + math.sin(a) * L * .62, .02)], .05, .05, wht, CLAW, sym=True)
    # fold ring
    c = (0, .52); R = .62
    ringof(R, .075, .06, (*c, .06), iron, cut=.3); ringof(R, .028, .05, (*c, .09), cy); 
    for k in range(6):
        a = k / 6 * 360 + 30; ringof(R, .1, .09, (*c, .07), wht if k % 2 else blk, arc=(a - 15, a + 15), seg=12, cut=.2)
        ar = math.radians(a); dome(.035, .03, (c[0] + math.cos(ar) * R, c[1] + math.sin(ar) * R, .155), silver, n=4)
    ringof(R * .72, .012, .012, (*c, .05), cy)
    # spindle at the centre, slung on blades from the keel
    leaf([(0, -.5, .16), (0, .0, .2), (0, .3, .12)], .13, .1, blk, [(0, 1), (1, .5)]); leaf([(.12, -.42, .12), (.3, -.1, .16), (.42, .1, .08)], .05, .05, silver, CLAW, sym=True)
    s = hull([(-.05, .05, .05, 0, .16), (.2, .15, .15, 0, .17), (.55, .17, .17, 0, .16), (.95, .09, .1, 0, .12), (1.42, .008, .015, 0, .06)], wht, chine=.2); skin([(0, .16), (.05, .22), (.045, 1.12), (0, 1.3)], s, blk, .025)
    hull([(.36, .02, .03, 0, .32), (.5, .085, .09, 0, .31), (.72, .07, .08, 0, .27), (.92, .012, .02, 0, .21)], gl, power=2)
    # keel block
    k = hull([(-1.12, .05, .05, 0, .12), (-.95, .17, .13, 0, .16), (-.65, .24, .17, 0, .19), (-.34, .14, .12, 0, .2), (-.2, .04, .05, 0, .2)], blk, chine=.2)
    skin([(0, -.28), (.1, -.42), (.15, -.66), (.08, -.92), (0, -1.0)], k, wht, .04); skin([(0, -.52), (.045, -.6), (.045, -.74), (0, -.82)], k, cy, .055, bevel=0)
    nozzle(.38, -1.05, -.02, .12, blk, iron, cy, length=.42)

# ================================================================== THE LATTICE  (grown bronze, bone, green light)
class LK: pass
def lattice_kit():
    k = LK(); k.pat = patina('pat'); k.pat2 = patina('pat2', (.1, .3, .27), (.3, .16, .08), .75); k.cop = patina('cop', (.2, .4, .3), (.46, .22, .09), .3, .4)
    k.bone = bone('bone'); k.dark = patina('darkp', (.05, .14, .12), (.12, .08, .05), .6); k.green = lit('green', (.12, .9, .25), 3.4, .1); k.deep = lit('deepg', (.05, .5, .15), 1.1)
    return k
def eye(k, x, y, z, r, sym=False, lids=5, turn=0):
    """Lit pupil under a bone iris of overlapping petals."""
    dome(r * .62, r * .5, (x, y, z), k.green, sym=sym); ringof(r * .78, r * .13, r * .2, (x, y, z), k.cop, seg=36, sym=sym)
    for i in range(lids):
        a = i / lids * math.tau + turn; b = a + .75
        leaf([(x + math.cos(a) * r * 1.12, y + math.sin(a) * r * 1.12, z + r * .1), (x + math.cos(a + .4) * r * .95, y + math.sin(a + .4) * r * .95, z + r * .42), (x + math.cos(b) * r * .5, y + math.sin(b) * r * .5, z + r * .55)], r * .3, r * .14, k.bone, CLAW, n=10, sym=sym)
def creep(path, on, r, mat, sym=False, sink=.35, res=5):
    """Filament that crawls over the surface of `on` along an (x,y) path."""
    bv = on if isinstance(on, BVHTree) else _bvh(on if isinstance(on, (list, tuple)) else [on]); n = len(path) * 4; R = r if isinstance(r, (list, tuple)) else [r, r]
    P = [cr(path, i / n) for i in range(n + 1)]; return vine([(x, y, _drop(bv, x, y) + ln([(q,) for q in R], i / n)[0] * (1 - sink)) for i, (x, y) in enumerate(P)], [ln([(q,) for q in R], i / n)[0] for i in range(n + 1)], mat, sym=sym, res=2)
def web(A, B, n, r, mat, sym=True, bow=.12, zlift=0):
    """Rungs of filament between two 3D guide curves, each bowed a little differently."""
    for i in range(n):
        t = (i + .5) / n; a, b = Vector(cr(A, t)), Vector(cr(B, min(1, t + random.uniform(-.04, .04)))); m = (a + b) / 2 + Vector((random.uniform(-bow, bow) * .5, -bow * (a - b).length, zlift))
        vine([a, m, b], [r * 1.3, r * .75, r * 1.3], mat, sym=sym, res=5)

@ship(320)
def e_lattice_fighter():
    k = lattice_kit()
    b = fuse([sphere((0, .05, 0), .42, None, (1, 1.35, .7)), sphere((0, -.5, 0), .3, None, (1, 1.3, .7)), vine([(.2, .3, 0), (.62, .55, .02), (.7, 1.05, 0), (.42, 1.6, -.04)], [.2, .17, .12, .02], None, sym=True), vine([(.2, .1, 0), (.8, .1, .06), (1.35, -.35, 0), (1.6, -1.15, -.05)], [.2, .14, .1, .02], None, sym=True), vine([(.1, -.5, 0), (.42, -.85, 0), (.95, -1.0, 0), (1.45, -1.12, -.03)], [.16, .1, .07, .02], None, sym=True), vine([(0, -.6, 0), (0, -1.0, .04), (0, -1.5, 0)], [.2, .12, .02], None)], k.pat, .032, 5, .07, .3, .03)
    web([(.55, .05, .04), (1.2, -.25, .02), (1.52, -.9, -.02)], [(.3, -.7, 0), (.8, -.95, 0), (1.35, -1.08, -.02)], 7, .032, k.cop)
    leaf([(.62, .5, .16), (.76, 1.0, .12), (.44, 1.66, -.02)], .13, .1, k.bone, CLAW, sym=True, round_=True); leaf([(.75, .16, .16), (1.32, -.3, .11), (1.62, -1.2, -.04)], .12, .08, k.bone, LEAF, sym=True, ridge=.3)
    for i in range(3): leaf([(.07, -.42 - .24 * i, .26 - .05 * i), (.3 - .04 * i, -.5 - .24 * i, .24 - .06 * i), (.4 - .05 * i, -.72 - .24 * i, .06)], .07, .05, k.bone, CLAW, sym=True)
    for s in (.1, .22): creep([(s, .55), (s + .2, .1), (s, -.4), (.02, -1.2)], b, [.03, .015], k.cop, sym=True)
    eye(k, 0, .12, .24, .27)

@ship(320)
def e_lattice_diver():
    """A drill of wound filaments around a lit marrow."""
    k = lattice_kit()
    hull([(-1.0, .1, .1), (-.4, .26, .26), (.4, .22, .22), (1.2, .08, .08), (1.7, .01, .01)], k.deep, power=2)
    env = lambda t: .1 + .42 * math.sin(math.pi * min(1, t * 1.25 + .0)) ** .9 if t < .8 else 0
    for j in range(5):
        P, R = [], []
        for i in range(25):
            t = i / 24; y = -1.05 + 2.95 * t; r = ln([(.2,), (.44,), (.46,), (.36,), (.22,), (.09,), (.0,)], t)[0]; a = j / 5 * math.tau + t * 5.2; P.append((math.cos(a) * r, y, math.sin(a) * r)); R.append(.115 * (1 - t) ** .6 + .02)
        vine(P, R, (k.pat, k.bone, k.pat, k.cop, k.pat)[j], res=3)
    ringof(1, .1, .1, (0, 9, 0), k.pat).hide_render = True
    for y, r in ((-.72, .42), (-.95, .33)): lathe([(r, y - .05), (r + .09, y - .04), (r + .09, y + .04), (r, y + .05)], (0, 0, 0), k.cop, 'Y', closed=True)
    for i, (dx, L) in enumerate(((.95, 1.0), (.62, 1.1), (.24, 1.05))):
        P = [(.15, -.6 - .1 * i, .05), (dx * .8, -.72 - .22 * i, .12 - .05 * i), (dx, -.8 - L * .85, -.05)]
        leaf(P, .15 - .02 * i, .09, (k.bone, k.pat, k.bone)[i], CLAW, sym=True, ridge=.35); vine([(p[0], p[1], p[2] + .07) for p in P], [.045, .03, .01], k.cop, sym=True)
    leaf([(.3, .1, .3), (.52, .5, .2), (.24, 1.2, .1)], .09, .08, k.bone, LEAF, sym=True, round_=True)

@ship(320)
def e_lattice_gunner():
    k = lattice_kit(); pods = [(0, .25, .1, .26), (.78, .02, 0, .22)]; parts = [sphere((0, -.35, 0), .5, None, (1.35, .9, .62)), sphere((0, -.8, 0), .25, None, (1.4, 1, .7))]
    for x, y, z, r in pods: parts.append(vine([(x * .45, -.45, 0), (x * 1.02, -.2, z), (x, y + .3, z), (x, y + .72, z)], [.24, r * 1.0, r * .86, r], None, sym=x > 0))
    for a, L in ((-12, 1.35), (-38, 1.25), (-66, 1.05)):
        a = math.radians(a); parts.append(vine([(.35, -.5, 0), (.4 + math.cos(a) * L * .5, -.42 + math.sin(a) * L * .5, .05), (.35 + math.cos(a) * L, -.6 + math.sin(a) * L, -.06)], [.17, .12, .02], None, sym=True))
    b = fuse(parts, k.pat, .034, 5, .08, .3, .03)
    for x, y, z, r in pods:
        s = x > 0; e = y + .8
        lathe([(r * .8, e - .2), (r * 1.15, e - .12), (r * 1.2, e + .06), (r * .95, e + .14), (r * .7, e + .1), (r * .62, e - .1)], (x, 0, z), k.bone, 'Y', sym=s); lathe([(r * .72, e + .06), (r * .5, e + .17), (1e-4, e + .24)], (x, 0, z), k.green, 'Y', sym=s)
        for i in range(3): lathe([(r * .9, e - .62 + .17 * i), (r * 1.08, e - .59 + .17 * i), (r * 1.08, e - .54 + .17 * i), (r * .9, e - .5 + .17 * i)], (x, 0, z), k.cop, 'Y', sym=s)
        for q in (-1, 1): leaf([(x + q * r * .85, e - .1, z + .08), (x + q * r * 1.5, e + .12, z + .06), (x + q * r * .95, e + .42, z)], .065, .05, k.bone, CLAW, sym=s)
    for i in range(4): leaf([(.1 + .02 * i, -.35 - .17 * i, .34 - .04 * i), (.4, -.4 - .19 * i, .3 - .04 * i), (.62 - .06 * i, -.62 - .2 * i, .1)], .085, .06, k.bone, CLAW, sym=True)
    creep([(.05, .2), (.3, -.2), (.12, -.9)], b, [.04, .02], k.cop, sym=True); eye(k, 0, -.32, .34, .22)

@ship(320)
def e_lattice_heavy():
    """An artichoke of armour: scale upon scale closing over the light."""
    k = lattice_kit(); dome(1.05, .3, (0, 0, -.3), k.dark, scale=(1.05, 1, 1)); 
    for j, (n, R, L, w, z, m) in enumerate(((11, .72, .82, .29, -.05, k.pat2), (10, .56, .7, .27, .12, k.pat), (9, .4, .6, .23, .28, k.bone), (7, .27, .42, .17, .42, k.pat), (6, .17, .3, .11, .5, k.bone))):
        for i in range(n):
            a = (i + (.5 if j % 2 else 0)) / n * math.tau + math.pi / 2; c, s = math.cos(a), math.sin(a); st = 1 + .16 * max(0, s) - .05 * abs(c)
            leaf([(c * (R - .3), s * (R - .3), z + .1), (c * (R + L * .35), s * (R + L * .35), z + .15), (c * (R + L) * st, s * (R + L) * st, z - .22)], w, .1, m, [(0, .6), (.35, 1), (.65, .88), (.85, .5), (1, .02)], n=14)
    for i in range(14):
        a = (i + .5) / 14 * math.tau; vine([(math.cos(a) * .5, math.sin(a) * .5, .22), (math.cos(a + .2) * .9, math.sin(a + .2) * .9, .1), (math.cos(a + .1) * 1.35, math.sin(a + .1) * 1.35, -.12)], [.03, .03, .012], k.cop)
    eye(k, 0, 0, .55, .24, lids=6)
    for x in (.55, 1.0): vine([(x, .7, -.1), (x * 1.12, 1.2, -.1), (x * .9, 1.75, -.12)], [.13, .11, .08], k.cop, sym=True); lathe([(.1, 1.66), (.14, 1.72), (.12, 1.84), (.07, 1.84)], (x * .9, 0, -.12), k.bone, 'Y', sym=True); sphere((x * .9, 1.8, -.12), .075, k.green, sym=True)

def hexcell(k, x, y, z, r, full, sym=False, mat=None):
    pts = lambda q: [(math.cos((i + .5) / 6 * math.tau) * q, math.sin((i + .5) / 6 * math.tau) * q) for i in range(6)]; m = mat or k.pat
    rings = [[(x + a, y + b, z + h) for a, b in pts(q)] for q, h in ((r * 1.0, -.2), (r * 1.02, .06), (r * .93, .14), (r * .8, .12), (r * .74, -.02))]; mesh(rings, m, caps=False, sym=sym, smooth=25, bevel=.012)
    if full == 1: dome(r * .6, r * .5, (x, y, z - .08), k.deep, sym=sym); [leaf([(x + math.cos(a) * r * .72, y + math.sin(a) * r * .72, z - .02), (x + math.cos(a + .3) * r * .5, y + math.sin(a + .3) * r * .5, z + r * .4), (x + math.cos(a + .7) * r * .16, y + math.sin(a + .7) * r * .16, z + r * .5)], r * .2, .04, k.bone, CLAW, n=8, sym=sym) for a in [i / 5 * math.tau for i in range(5)]]
    elif full == 2: dome(r * .72, r * .34, (x, y, z - .02), k.bone, sym=sym)
    else: cyl((x, y, z - .12), r * .8, .06, k.deep, seg=6, sym=sym)

@ship(480)
def e_lattice_carrier():
    """Flying hive: a crescent of brood cells with drones curled inside."""
    k = lattice_kit(); r = .27; dx, dy = r * 1.76, r * 1.52
    parts = [vine([(0, .1, -.2), (.9, .2, -.2), (1.7, -.1, -.2), (2.15, -.8, -.2)], [.62, .6, .42, .12], None, sym=True), sphere((0, -.35, -.22), .62, None, (1, 1.2, .5))]
    for x, y in ((.45, -1.75), (1.05, -1.65), (1.65, -1.5)): parts.append(vine([(x * .8, -.3, -.2), (x, -.95, -.18), (x * 1.08, y, -.25)], [.2, .12, .02], None, sym=True))
    b = fuse(parts, k.pat2, .045, 5, .09, .35, .03)
    for row in range(-3, 4):
        for c in range(0, 5):
            x = (c + (.5 if row % 2 else 0)) * dx; y = row * dy + .05 - .16 * (x / 1.1) ** 2 + .05
            if abs(row * dy) > .74 - .2 * x and not (row in (-2, -3) and x < .5): continue
            if x > 1.95 or (row > 1 and x < .3): continue
            z = .2 - .05 * x * x * .5; h = (row * 7 + c * 5) % 5; hexcell(k, x, y, z, r, 1 if h in (0, 3) else 2 if h == 1 else 0, sym=x > 0, mat=k.pat if h % 2 else k.cop)
    for x, y, L in ((.38, .95, .75), (.95, .85, .8), (1.5, .5, .7)): leaf([(x, y - .3, .05), (x * 1.1, y + L * .3, .1), (x * .98, y + L, -.05)], .12, .1, k.bone, CLAW, sym=True, ridge=.4)
    leaf([(1.75, .0, .1), (2.3, -.4, .08), (2.4, -1.35, -.1)], .16, .1, k.bone, LEAF, sym=True, ridge=.3)
    for i in range(4): leaf([(.05, -.75 - .22 * i, .12 - .06 * i), (.36, -.82 - .22 * i, .12 - .06 * i), (.5 - .06 * i, -1.12 - .22 * i, -.1)], .1, .06, k.bone, CLAW, sym=True)
    eye(k, 0, .78, .12, .32, lids=6)

@ship(640, detail=.8)
def elite_lattice():
    """Antlered herald: a bone mask, a crown of branching filaments, a lit heart."""
    k = lattice_kit()
    ant = [vine([(.25, .35, 0), (.8, .75, .06), (1.2, 1.3, .02), (1.1, 2.0, -.1)], [.2, .15, .1, .015], None, sym=True), vine([(.8, .72, .05), (1.4, .85, .05), (1.9, 1.25, -.05)], [.13, .09, .015], None, sym=True), vine([(1.1, 1.1, .03), (.85, 1.4, .03), (.72, 1.75, -.02)], [.1, .06, .012], None, sym=True), vine([(1.4, .86, .05), (1.75, .75, .04), (2.2, .8, -.05)], [.08, .06, .012], None, sym=True)]
    arms = [vine([(.3, .0, 0), (1.05, .15, .08), (1.75, -.25, 0), (2.1, -1.15, -.1)], [.24, .17, .12, .015], None, sym=True), vine([(.2, -.5, 0), (.85, -.7, .05), (1.35, -1.2, 0), (1.45, -1.95, -.08)], [.2, .13, .09, .015], None, sym=True), vine([(.1, -.8, 0), (.45, -1.3, .03), (.6, -1.8, 0), (.5, -2.4, -.06)], [.18, .11, .07, .015], None, sym=True), vine([(0, -.8, 0), (0, -1.6, .04), (0, -2.6, -.05)], [.24, .13, .015], None)]
    b = fuse([sphere((0, 0, 0), .62, None, (1, 1.2, .62)), sphere((0, -.75, 0), .42, None, (1, 1.2, .65))] + ant + arms, k.pat, .032, 6, .085, .3, .03)
    web([(.9, .13, .06), (1.6, -.15, .02), (2.05, -.95, -.06)], [(.6, -.62, .04), (1.15, -.98, .02), (1.42, -1.75, -.06)], 9, .032, k.cop); web([(.6, -.7, .03), (1.15, -1.05, .02), (1.4, -1.7, -.05)], [(.25, -1.05, .03), (.55, -1.6, 0), (.55, -2.15, -.05)], 7, .026, k.cop)
    # bone sheaths over the limbs
    for S, w in (([(.95, .22, .2), (1.72, -.15, .14), (2.14, -1.2, -.06)], .17), ([(.7, -.6, .16), (1.32, -1.1, .1), (1.48, -2.02, -.05)], .12), ([(.55, .62, .16), (1.12, 1.1, .15), (1.14, 2.08, -.06)], .13)): leaf(S, w, .11, k.bone, LEAF, sym=True, ridge=.35)
    # mask
    m = hull([(-.42, .2, .1, 0, .34), (-.1, .42, .2, 0, .32), (.3, .46, .24, 0, .28), (.7, .3, .2, 0, .2), (1.05, .13, .12, 0, .08), (1.35, .02, .03, 0, -.02)], k.bone, power=2.2, chine=.12)
    leaf([(0, -.4, .5), (0, .2, .58), (0, 1.3, .04)], .05, .08, k.cop, LEAF)
    for S in ([(.13, .3), (.25, .4), (.36, .36), (.34, .2), (.2, .16)],): skin(S, m, k.dark, .02); skin([(p[0] * .8 + .05, p[1] * .8 + .058) for p in S], m, k.green, .035, bevel=0)
    for i in range(4): ribbon([(.08 + .03 * i, .92 - .2 * i), (.2 + .05 * i, .78 - .2 * i), (.24 + .06 * i, .62 - .2 * i)], .012, m, k.dark, .012) if i != 2 else None
    leaf([(.36, .25, .4), (.62, .45, .42), (.55, .95, .2)], .1, .08, k.bone, CLAW, sym=True)
    eye(k, 0, -.75, .3, .3, lids=7)
    for i in range(5): leaf([(.1, -1.05 - .22 * i, .2 - .035 * i), (.34 - .02 * i, -1.1 - .22 * i, .2 - .04 * i), (.46 - .05 * i, -1.38 - .22 * i, .02)], .075, .05, k.bone, CLAW, sym=True)
    bv = _bvh([b])
    for s in (.15, .28, .4): creep([(s, .2), (s + .15, -.25), (s * .8, -.65), (.03, -1.5)], bv, [.032, .014], k.cop, sym=True)

@ship(220)
def turret_lattice():
    k = lattice_kit()
    for i in range(9):
        a = i / 9 * math.tau + .35; leaf([(math.cos(a) * .4, math.sin(a) * .4, 0), (math.cos(a + .2) * .8, math.sin(a + .2) * .8, .05), (math.cos(a + .35) * 1.12, math.sin(a + .35) * 1.12, -.12)], .24, .1, k.pat if i % 2 else k.pat2, CLAW)
    ringof(.62, .13, .16, (0, 0, .12), k.cop); fuse([sphere((0, -.05, .2), .5, None, (1, 1, .7)), vine([(0, .1, .3), (0, .6, .32), (0, 1.2, .3)], [.24, .19, .17], None)], k.pat, .035, 4, .06, .3)
    lathe([(.17, .95), (.25, 1.02), (.26, 1.26), (.19, 1.34), (.12, 1.32), (.1, 1.1)], (0, 0, .3), k.bone, 'Y'); lathe([(.14, 1.26), (.09, 1.42), (1e-4, 1.48)], (0, 0, .3), k.green, 'Y')
    for y in (.55, .72): lathe([(.19, y - .05), (.25, y - .03), (.25, y + .03), (.19, y + .05)], (0, 0, .3), k.cop, 'Y')
    eye(k, 0, -.08, .5, .27, lids=6)

@ship(1150, detail=.55, bloom=.5, samples=72)
def boss_3():
    """The Lattice Heart: a machine-organ. Bronze great-vessels above, lobes wound in filament, a lit chamber held open by bone."""
    k = lattice_kit(); rnd = random.Random(5)
    # grown body: two lobes narrowing to the apex (+Y is down-screen)
    parts = [sphere((.62, -.42, 0), .88, None, (1, 1.05, .62), sym=True), sphere((.34, .35, 0), .85, None, (1, 1.15, .62), sym=True), sphere((0, 1.05, 0), .6, None, (1, 1.3, .7)), vine([(0, 1.3, 0), (.04, 1.9, .02), (-.06, 2.55, -.05)], [.42, .2, .02], None)]
    ves = [([(.3, -.9, .1), (.42, -1.5, .22), (.95, -1.95, .2), (1.2, -2.45, .1)], [.42, .36, .3, .3]), ([(-.35, -.9, .1), (-.38, -1.6, .3), (-.1, -2.1, .3), (-.2, -2.7, .2)], [.44, .38, .33, .33]), ([(-.8, -.9, 0), (-1.15, -1.45, .1), (-1.65, -1.75, .05), (-1.9, -2.2, 0)], [.34, .27, .22, .22]), ([(1.05, -.8, 0), (1.55, -1.1, .05), (2.05, -1.2, 0), (2.4, -1.6, 0)], [.3, .22, .17, .17]), ([(.05, -1.2, .1), (.35, -1.9, 0), (.4, -2.4, -.05)], [.24, .17, .15])]
    for P, R in ves: parts.append(vine(P, R, None))
    # limbs that hug the body like ribs
    limbs = [([(1.2, -.35, 0), (1.95, -.2, .1), (2.4, .45, .05), (2.25, 1.35, -.1)], [.3, .2, .14, .02]), ([(1.05, .3, 0), (1.65, .75, .1), (1.75, 1.4, .05), (1.3, 2.15, -.1)], [.26, .17, .12, .02]), ([(.7, 1.0, 0), (1.05, 1.5, .08), (.95, 2.0, .03), (.55, 2.6, -.08)], [.2, .13, .09, .02])]
    for P, R in limbs: parts.append(vine(P, R, None, sym=True))
    b = fuse(parts, k.pat, .036, 7, .13, .42, .045); bv = _bvh([b])
    # vessel mouths: turned bronze collars with light down the throat
    for P, R in ves:
        e, d = Vector(P[-1]), (Vector(P[-1]) - Vector(P[-2])).normalized(); r = R[-1]; A = lathe([(r * .9, -.24), (r * 1.18, -.18), (r * 1.22, 0), (r * 1.05, .1), (r * .8, .08), (r * .74, -.1)], (0, 0, 0), k.cop, closed=False); g = dome(r * .74, .02, (0, 0, .0), k.deep)
        q = lathe([(r * .98, -.5), (r * 1.12, -.46), (r * 1.12, -.38), (r * .98, -.34)], (0, 0, 0), k.bone)
        for o in (A, g, q): o.data.transform(Matrix.Translation(e) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    # the lit chamber: stacked rings and an iris of bone round a deep core
    c = (0, .12)
    ringof(.98, .1, .16, (*c, .52), k.pat2, seg=96); ringof(.84, .07, .16, (*c, .58), k.cop, seg=96); cyl((*c, .42), .8, .1, k.dark, seg=64); ringof(.66, .035, .05, (*c, .55), k.green, seg=80); ringof(.54, .06, .12, (*c, .56), k.pat, seg=72); cyl((*c, .5), .5, .08, k.deep, seg=64)
    sphere((*c, .62), .3, k.green, (1, 1, .8)); 
    for i in range(12):
        a = i / 12 * math.tau; leaf([(c[0] + math.cos(a) * 1.02, c[1] + math.sin(a) * 1.02, .66), (c[0] + math.cos(a + .28) * .78, c[1] + math.sin(a + .28) * .78, .85), (c[0] + math.cos(a + .62) * .36, c[1] + math.sin(a + .62) * .36, .86)], .15, .09, k.bone, CLAW, n=16, ridge=.4)
    for i in range(24):
        a = i / 24 * math.tau; dome(.035, .03, (c[0] + math.cos(a) * .98, c[1] + math.sin(a) * .98, .67), k.bone if i % 2 else k.cop, n=4)
    # coronary filaments: big, medium, hair
    for i in range(16):
        a = i / 16 * math.tau + rnd.uniform(-.1, .1); L = 1.25 + rnd.uniform(.2, .5); P = [(c[0] + math.cos(a + .12 * j * rnd.choice((-1, 1)) * .8) * (1.0 + L * j / 4), c[1] + math.sin(a + .1 * j) * (1.0 + L * j / 4)) for j in range(5)]
        P = [p for p in P if bv.ray_cast(Vector((*p, 9)), Vector((0, 0, -1)))[0]]
        if len(P) > 2: creep(P, bv, [.085, .02], (k.cop, k.pat2, k.cop, k.bone)[i % 4])
    for i in range(70):
        a = rnd.random() * math.tau; r = rnd.uniform(1.05, 1.9); x, y = c[0] + math.cos(a) * r, c[1] + math.sin(a) * r; h = rnd.random() * math.tau; P = [(x, y)]
        for j in range(5): h += rnd.uniform(-.6, .6); P.append((P[-1][0] + math.cos(h) * .17, P[-1][1] + math.sin(h) * .17))
        P = [p for p in P if bv.ray_cast(Vector((*p, 9)), Vector((0, 0, -1)))[0]]
        if len(P) > 3: creep(P, bv, [.026, .009], rnd.choice((k.cop, k.bone, k.pat2, k.cop)))
    # bone plates over the lobes and a sternum down to the apex
    for i in range(5):
        y = 1.2 + .23 * i; w = .5 - .075 * i; leaf([(.03, y, .5 - .085 * i), (w * .7, y - .02, .47 - .085 * i), (w * 1.05, y - .22, .28 - .08 * i)], .1, .08, k.bone, CLAW, sym=True)
    leaf([(0, 1.12, .52), (0, 1.75, .33), (0, 2.75, -.04)], .09, .1, k.bone, LEAF)
    for P, w in (([(1.3, -.3, .3), (2.02, -.08, .24), (2.48, .55, .17), (2.28, 1.5, -.06)], .2), ([(1.15, .42, .32), (1.74, .85, .24), (1.8, 1.45, .14), (1.28, 2.3, -.06)], .16), ([(.85, 1.15, .24), (1.13, 1.55, .19), (1.0, 2.05, .1), (.5, 2.75, -.05)], .11)): leaf(P, w, .13, k.bone, [(0, .2), (.15, .75), (.4, 1), (.7, .7), (1, .02)], sym=True, ridge=.35, n=40)
    for i in range(4):
        a = math.radians(196 + 22 * i); leaf([(c[0] - math.cos(a) * 1.12, c[1] + math.sin(a) * 1.12, .55), (c[0] - math.cos(a) * 1.5, c[1] + math.sin(a) * 1.45, .55), (c[0] - math.cos(a - .1) * 1.86, c[1] + math.sin(a - .1) * 1.75, .25)], .17 - .015 * i, .1, k.bone, LEAF, sym=True)
    web([(1.9, -.2, .1), (2.35, .4, .05), (2.28, 1.2, -.05)], [(1.5, .6, .1), (1.75, 1.2, .05), (1.45, 1.95, -.05)], 9, .03, k.cop); web([(1.45, .75, .08), (1.72, 1.4, .05), (1.4, 2.0, -.05)], [(.9, 1.35, .06), (1.02, 1.85, .03), (.7, 2.4, -.05)], 7, .026, k.cop)
    for x, y, r in ((1.32, -.62, .17), (.95, 1.05, .14), (-1.5, -.02, .13)): eye(k, x, y, _drop(bv, x, y) + .02, r, sym=x > 0, lids=6)

@ship(720, detail=.75, bloom=.35)
def cap_cantor():
    """Gravity engine: nested bronze rings, eight tuning-claws, and nothing at all in the middle."""
    k = lattice_kit(); rim = lit('rim', (.5, 1, .6), 5, .4); blk = NT('void').to(Base_Color=(.002, .004, .004), Roughness=1., Specular_IOR_Level=0.)
    ringof(1.72, .2, .16, (0, 0, -.1), k.pat, seg=128, cut=.3); ringof(1.44, .06, .2, (0, 0, -.02), k.cop, seg=128); ringof(1.18, .15, .13, (0, 0, -.14), k.pat2, seg=112, cut=.3); ringof(.9, .05, .16, (0, 0, -.06), k.cop, seg=96); ringof(1.33, .02, .03, (0, 0, -.02), k.green, seg=96)
    cyl((0, 0, -.35), .84, .02, blk, seg=96, bevel=0); ringof(.78, .014, .014, (0, 0, -.3), rim, seg=96); ringof(.68, .006, .006, (0, 0, -.3), k.deep, seg=96)
    for i in range(48):
        a = i / 48 * math.tau; c, s = math.cos(a), math.sin(a); vine([(c * 1.02, s * 1.02, .02), (c * 1.2, s * 1.2, .06), (c * 1.36, s * 1.36, .02)], .017, k.cop if i % 3 else k.bone, res=3)
    for i in range(8):                                                       # segment armour with score-marks
        a0 = i * 45 + 5; ringof(1.75, .24, .2, (0, 0, -.06), k.pat if i % 2 else k.pat2, arc=(a0, a0 + 35), seg=20, cut=.22); ringof(1.86, .09, .05, (0, 0, .15), k.bone, arc=(a0 + 4, a0 + 31), seg=16)
        for q in range(5): a = math.radians(a0 + 6 + q * 5.8); c, s = math.cos(a), math.sin(a); vine([(c * 1.58, s * 1.58, .13), (c * 1.72, s * 1.72, .15)], .014, k.green if q == 2 else k.cop, res=2)
    for i in range(8):                                                       # tuning claws reach inward, horns outward
        a = math.radians(i * 45); c, s = math.cos(a), math.sin(a); t = Vector((-s, c)); big = 1.25 if i in (2,) else 1.0
        fuse([sphere((c * 1.72, s * 1.72, .08), .2, None, (1, 1, .8)), vine([(c * 1.5, s * 1.5, .08), (c * 1.95, s * 1.95, .1), (c * 2.25, s * 2.25, 0)], [.13, .13, .06], None)], k.pat, .035, 3, .05, .25)
        for q in (-1, 1):
            leaf([(c * 1.55 + t.x * .1 * q, s * 1.55 + t.y * .1 * q, .18), (c * 1.1 + t.x * .2 * q, s * 1.1 + t.y * .2 * q, .24), (c * .66 + t.x * .05 * q, s * .66 + t.y * .05 * q, .02)], .08, .08, k.bone, CLAW, ridge=.5)
            leaf([(c * 1.92 + t.x * .1 * q, s * 1.92 + t.y * .1 * q, .1), (c * 2.25 + t.x * .22 * q, s * 2.25 + t.y * .22 * q, .1), (c * 2.62 * big + t.x * .1 * q, s * 2.62 * big + t.y * .1 * q, -.05)], .08, .07, k.bone, CLAW)
        eye(k, c * 1.74, s * 1.74, .22, .15, lids=5, turn=a)
        for q in (-.13, .13): b = a + q; vine([(math.cos(a) * 1.9, math.sin(a) * 1.9, .1), (math.cos(b) * 2.08, math.sin(b) * 2.08, .04), (math.cos(b * 1 + q * 1.5) * 1.95, math.sin(b + q * 1.5) * 1.95, .02)], [.05, .04, .03], k.cop)

@ship(820, detail=.75, bloom=.3)
def cap_loom():
    """The Weaver: eight jointed hands, a spindle-abdomen wound with thread, a web strung between the limbs."""
    k = lattice_kit(); gold = bare('gold', (.85, .55, .18), .3); thr = lit('thr', (.45, .95, .4), 1.6)
    L = [([(.35, .55), (1.05, 1.25), (1.0, 2.0), (.55, 2.55)], .15), ([(.45, .35), (1.5, .85), (2.05, 1.45), (1.85, 2.2)], .15), ([(.45, .05), (1.6, .2), (2.35, -.35), (2.5, -1.15)], .14), ([(.35, -.2), (1.25, -.6), (1.75, -1.4), (1.5, -2.2)], .14)]
    parts = [sphere((0, .35, 0), .55, None, (1, 1.05, .6)), sphere((0, -.35, -.02), .38, None, (1, 1, .6))]; Z = (.02, .42, .22, -.2)
    for P, r in L:
        Q = [(x, y, z) for (x, y), z in zip(P, Z)]; S = [ln(Q, t) for t in (0, .16, .3, .36, .5, .63, .69, .85, 1)]; parts.append(vine(S, [r * q for q in (1.3, .8, .85, 1.25, .62, .7, 1.05, .5, .08)], None, sym=True, res=4))
    b = fuse(parts, k.pat, .034, 4, .07, .3, .03)
    for P, r in L:                                                           # bone greaves on each limb segment, gold joints
        Q = [Vector((x, y, z)) for (x, y), z in zip(P, Z)]; up = Vector((0, 0, r * .75))
        for i, w in ((0, .12), (1, .115), (2, .085)):
            a, c = Q[i], Q[i + 1]; leaf([a.lerp(c, .18) + up, a.lerp(c, .55) + up * 1.3, a.lerp(c, .97 if i < 2 else 1.08) + up * (.8 if i < 2 else -.2)], w, .08, k.bone, [(0, .3), (.3, 1), (.75, .7), (1, .3 if i < 2 else .02)], sym=True)
        for i in (1, 2): dome(r * .72, r * .5, tuple(Q[i] + up * .9), gold, sym=True); ringof(r * .85, r * .16, r * .2, tuple(Q[i] + up * .9), k.cop, seg=24, sym=True)
    # web strung between neighbouring limbs
    at = lambda P, t: ln([(x, y, z) for (x, y), z in zip(P, Z)], t)
    for (A, _), (B, _) in zip(L, L[1:]):
        for i in range(7):
            t = .3 + .62 * i / 6; a, c = Vector(at(A, t)), Vector(at(B, t)); m = (a + c) / 2 * (.93 - .02 * (i % 2)); m.z -= .12; vine([a, m, c], [.014, .009, .014], thr if i % 3 == 1 else gold, sym=True, res=6)
    A = L[0][0]
    for i in range(6): t = .35 + .55 * i / 5; a = Vector(at(A, t)); vine([a, (0, a.y * .94, -.1), (-a.x, a.y, a.z)], [.014, .009, .014], thr if i % 3 == 1 else gold, res=6)
    for i in range(6): t = .35 + .55 * i / 5; a = Vector(at(L[3][0], t)); vine([a, (0, a.y * .92 - .1, -.25), (-a.x, a.y, a.z)], [.014, .009, .014], thr if i % 3 == 1 else gold, res=6)
    # abdomen: a bobbin of wound thread between bone flanges
    h = hull([(-2.35, .02, .02, 0, .0), (-2.05, .2, .18, 0, .05), (-1.5, .52, .42, 0, .1), (-1.0, .56, .46, 0, .1), (-.6, .3, .26, 0, .06)], k.pat2, power=2)
    for i in range(22):
        t = i / 21; y = -.72 - 1.35 * t; r = ln([(.34,), (.53,), (.575,), (.56,), (.49,), (.38,), (.22,)], t)[0] * 1.02; lathe([(r, y - .026), (r + .03, y), (r, y + .026)], (0, 0, .09), (gold, k.cop, gold, k.cop, thr if i % 8 == 4 else k.cop)[i % 5], 'Y', scale=(1, 1, .86), smooth=60)
    for i in range(6):
        a = math.radians(20 + 28 * i); c, s = math.cos(a), math.sin(a); leaf([(c * .3, -.62, .06 + s * .26), (c * .62, -1.25, .1 + s * .52), (c * .08, -2.3, .05 + s * .06)], .05, .05, k.bone, LEAF)
    leaf([(0, -2.15, .06), (0, -2.45, .04), (0, -2.85, -.04)], .07, .06, k.bone, CLAW)
    # head: mask with a row of eyes, shears for mandibles
    m = hull([(.05, .3, .14, 0, .3), (.4, .46, .24, 0, .3), (.78, .36, .2, 0, .22), (1.05, .14, .1, 0, .12)], k.bone, power=2.2, chine=.1); eye(k, 0, .42, .5, .19, lids=6)
    for x, y, r in ((.2, .72, .07), (.31, .55, .055), (.1, .86, .05), (.36, .38, .045)): dome(r, r * .8, (x, y, _drop(_bvh([m]), x, y)), k.green, sym=True); ringof(r * 1.15, r * .25, r * .3, (x, y, _drop(_bvh([m]), x, y) + .005), k.cop, seg=20, sym=True)
    leaf([(.13, .95, .12), (.34, 1.25, .12), (.06, 1.68, .02)], .085, .07, gold, CLAW, sym=True, ridge=.3); creep([(.05, .05), (.0, -.3), (.0, -.6)], b, .05, k.cop)

# ================================================================== RIFTBORN  (alien chitin, violet light)
def rift_kit():
    k = LK(); V = (.5, .1, 1)
    k.sh = chitin('sh', (.075, .028, .16), (.36, .2, .52), V, .8, scale=2.4); k.sh2 = chitin('sh2', (.13, .035, .15), (.52, .26, .48), V, .4, ribs=1.6, scale=3); k.fl = chitin('fl', (.17, .03, .1), (.46, .13, .28), V, 0, scale=4, gloss=.18)
    k.horn = bone('horn', (.66, .56, .62), (.16, .06, .2)); k.vio = lit('vio', (.5, .16, 1), 4.2, .12); k.mag = lit('mag', (.62, .1, .8), 2.2); k.mem = membrane('mem', (.24, .08, .34), (.62, .2, .95), .82, .5, 3.4); k.sac = canopy('sac', (.5, .12, .75), .8)
    return k
def shell(k, S, w, h, mat, horned=0, **kw): return leaf(S, w, h, mat, kw.pop('prof', LEAF), round_=True, **kw)
def tentacle(P, r, k, sym=False, suckers=0):
    o = vine(P, [r, r * .85, r * .55, r * .12][:len(P)] if len(P) <= 4 else [r * (1 - .92 * i / (len(P) - 1)) for i in range(len(P))], k.fl, sym=sym)
    n = int(6 + suckers); 
    for i in range(1, n): t = i / n; p = cr(P, t); rr = r * (1 - .9 * t) * .95; dome(rr * .62, rr * .4, (p[0], p[1], p[2] + rr * .82), k.sh2, sym=sym, n=4)
    return o

@ship(320)
def e_riftborn_fighter():
    """Manta with scythes: torn-silk wings, two hooked fore-claws, a stinging tail."""
    k = rift_kit(); WP = [(0, .5), (.2, .95), (.45, 1), (.75, .6), (.92, .22), (1, .02)]
    for S, w in (([(.15, .1, -.02), (.85, -.05, .06), (1.35, -.55, .0), (1.6, -1.35, -.1)], .5),): leaf(S, w, .05, k.mem, WP, sym=True, ridge=.15)
    b = fuse([sphere((0, .1, 0), .42, None, (1, 1.5, .62)), sphere((0, -.5, 0), .3, None, (1, 1.4, .7)), vine([(.2, .3, 0), (.85, .38, .08), (1.45, -.1, .04), (1.72, -1.4, -.08)], [.2, .15, .1, .012], None, sym=True), vine([(.15, .4, 0), (.5, .85, .05), (.62, 1.25, 0)], [.18, .13, .09], None, sym=True)], k.sh, .032, 4, .06, .25, .02)
    leaf([(.6, 1.05, .06), (.78, 1.5, .06), (.2, 1.95, -.02)], .15, .1, k.horn, CLAW, sym=True, ridge=.3)
    for t, L in ((.3, .5), (.5, .5), (.7, .42)):
        p = cr([(.2, .3, 0), (.85, .38, .08), (1.45, -.1, .04), (1.72, -1.4, -.08)], t); vine([p, (p[0] * .93, p[1] - L * .6, .04), (p[0] * .8, p[1] - L * 1.5, -.05)], [.05, .035, .01], k.sh2, sym=True)
        leaf([(p[0], p[1] - .04, .1), (p[0] + .12, p[1] + .1, .12), (p[0] + .2, p[1] + .3, .02)], .055, .05, k.horn, CLAW, sym=True)
    for i, (y, w) in enumerate(((.62, .24), (.34, .33), (.02, .36), (-.3, .31), (-.6, .24))): shell(k, [(0, y + .22, .3 - .03 * i), (0, y, .33 - .035 * i), (0, y - .36, .2 - .035 * i)], w, .1, k.sh2, prof=[(0, .3), (.3, .85), (.65, 1), (.85, .7), (1, .05)])
    for i in range(3): leaf([(.1, .42 - .33 * i, .4 - .035 * i), (.2, .36 - .33 * i, .4 - .035 * i), (.28, .22 - .33 * i, .33 - .04 * i)], .04, .03, k.vio, LEAF, sym=True)
    tentacle([(0, -.75, .1), (.05, -1.15, .1), (-.06, -1.6, .02), (0, -2.05, 0)], .15, k); hull([(.65, .1, .08, .16, .24), (.8, .12, .1, .17, .22), (.98, .03, .03, .15, .14)], k.vio, sym=True); shell(k, [(0, .55, .26), (0, .9, .24), (0, 1.25, .02)], .17, .1, k.sh)

@ship(320)
def e_riftborn_diver():
    """Squid-dart: one long lacquered prow and a comet of tentacles."""
    k = rift_kit()
    for i, (x, L, r) in enumerate(((.0, 1.0, .11), (.17, 1.15, .1), (.32, .95, .09), (.42, .7, .075))):
        s = x > 0; tentacle([(x * .7, -.35, -.03 * i), (x * 1.7 + .02, -.7, .02), (x * 2.4 + .05 * i, -.75 - L * .5, -.02), (x * 1.9 + .28 * i * .6, -.75 - L, -.08)], r, k, sym=s)
    fuse([hull([(-.7, .12, .1), (-.35, .36, .28), (.25, .4, .3), (.9, .22, .2), (1.5, .07, .07), (1.85, .01, .01)], None, power=2), vine([(.25, -.1, 0), (.62, -.25, 0), (.95, -.75, -.03)], [.16, .13, .015], None, sym=True)], k.sh, .03, 3, .05, .25)
    for i, (y, w) in enumerate(((.95, .23), (.55, .33), (.15, .4), (-.25, .38))): shell(k, [(0, y + .4, .16 + .04 * min(i, 2)), (0, y, .27 + .03 * min(i, 2)), (0, y - .38, .2 + .03 * min(i, 2))], w, .1, k.sh2 if i % 2 else k.sh, prof=[(0, .08), (.35, .7), (.7, 1), (.88, .75), (1, .06)])
    leaf([(0, .8, .3), (0, 1.35, .22), (0, 2.0, -.02)], .09, .1, k.horn, LEAF)
    for x, y, a in ((.38, .1, .9), (.4, -.25, 1.05)): leaf([(x - .08, y + .1, .15), (x + .3 * a, y - .02, .16), (x + .42 * a, y - .55, .0)], .11, .07, k.horn, CLAW, sym=True, ridge=.3)
    for i in range(3): leaf([(.17 + .06 * i, .78 - .4 * i, .33), (.25 + .06 * i, .62 - .4 * i, .33), (.26 + .06 * i, .44 - .4 * i, .3)], .042, .04, k.vio, LEAF, sym=True)

@ship(320)
def e_riftborn_gunner():
    """Crab with cannon for claws."""
    k = rift_kit()
    fuse([sphere((0, -.2, 0), .62, None, (1.25, .95, .5)), vine([(.5, -.05, 0), (1.05, .1, .08), (1.2, .55, .05)], [.22, .17, .2], None, sym=True), sphere((1.16, .72, .04), .3, None, (.95, 1.35, .8), sym=True)] + [vine([(.5, -.4 - .15 * i, 0), (1.2 - .12 * i, -.42 - .28 * i, .22), (1.55 - .25 * i, -.95 - .33 * i, -.1)], [.12, .09, .012], None, sym=True) for i in range(3)], k.sh, .034, 3, .06, .25, .02)
    for q, m in ((-1, 1.1), (1, .85)): leaf([(1.16 + q * .22, .8, .12), (1.16 + q * .36 * m, 1.25, .1), (1.16 + q * .1, 1.62 * (1 if q < 0 else .95), -.02)], .15, .12, k.horn, CLAW, sym=True, ridge=.5 - .15 * q)
    lathe([(.2, .82), (.24, .95), (.2, 1.08), (.14, 1.08), (.12, .9)], (1.16, 0, .06), k.sh2, 'Y', sym=True); lathe([(.16, 1.02), (.1, 1.16), (1e-4, 1.24)], (1.16, 0, .06), k.vio, 'Y', sym=True)
    for i, (y, w) in enumerate(((.3, .42), (.02, .62), (-.28, .66), (-.58, .5))): shell(k, [(0, y + .16, .28 + .015 * i), (0, y, .33 - .01 * i), (0, y - .34, .2 - .02 * i)], w, .13, k.sh2 if i % 2 else k.sh, prof=[(0, .55), (.35, .9), (.7, 1), (.88, .75), (1, .2)])
    for x in (.24, .46): 
        for i in range(2): leaf([(x, .1 - .3 * i, .43 - .06 * (x > .3)), (x + .02, -.02 - .3 * i, .44 - .06 * (x > .3)), (x + .0, -.13 - .3 * i, .4 - .05 * (x > .3))], .05, .035, k.vio, LEAF, sym=True)
    for x, L in ((.12, .42), (.32, .34)): leaf([(x, .3, .2), (x * 1.3, .3 + L * .6, .2), (x * 1.05, .3 + L * 1.35, .06)], .08, .08, k.horn, CLAW, sym=True)
    for i in range(3): leaf([(1.02 + .1 * i, .6 - .2 * i, .27), (1.3 + .05 * i, .56 - .22 * i, .28), (1.55, .42 - .24 * i, .1)], .075, .06, k.sh2, CLAW, sym=True)
    tentacle([(0, -.75, .05), (.04, -1.1, .05), (-.03, -1.5, 0)], .16, k)

@ship(320)
def e_riftborn_heavy():
    """Rift-beetle: horned pronotum, split wing-cases, furnace glow in the seam."""
    k = rift_kit()
    fuse([sphere((0, -.3, -.05), .95, None, (1, 1.15, .45)), sphere((0, .75, 0), .5, None, (1.3, .8, .6))] + [vine([(.6, y, -.05), (1.25, y + dy, .15), (1.5, y + dy * 2.2, -.12)], [.16, .13, .015], None, sym=True) for y, dy in ((.6, .22), (-.05, -.02), (-.6, -.25))], k.sh, .04, 3, .07, .3, .02)
    cyl((0, -.35, .3), .3, .12, k.vio, seg=20); leaf([(0, .35, .38), (0, -.4, .42), (0, -1.45, .1)], .16, .06, k.vio, LEAF)
    for w, z, m, x0 in ((.5, .3, k.sh, .52),): leaf([(.36, .42, .28), (.6, -.35, .42), (.3, -1.5, .02)], .5, .34, m, [(0, .5), (.2, .85), (.5, 1), (.8, .7), (1, .03)], round_=True, sym=True, n=30)
    e = bpy.context.scene.objects[-1]
    for t, y0 in ((0, .15), (1, -.2), (2, -.55)): ribbon([(.2 + .02 * t, y0), (.55, y0 + .08 - .02 * t), (.95 - .06 * t, y0 - .1)], .035, e, k.sh2, .035); [leaf([(x, y0 - .1, _z), (x + .03, y0 - .18, _z + .015), (x, y0 - .27, _z - .01)], .04, .03, k.vio, LEAF, sym=True) for x in (.42, .68) for _z in [_drop(_bvh([e]), x, y0 - .18) + .005]]
    p = shell(k, [(0, .28, .35), (0, .72, .42), (0, 1.12, .2)], .74, .26, k.sh2, prof=[(0, .75), (.35, 1), (.7, .85), (1, .3)]); ribbon([(.0, .5), (.35, .58), (.6, .48)], .03, p, k.vio, .012)
    leaf([(0, .7, .55), (0, 1.35, .62), (0, 1.95, .2)], .16, .14, k.horn, CLAW); leaf([(.42, .85, .3), (.85, 1.25, .32), (.5, 1.85, .1)], .15, .12, k.horn, CLAW, sym=True, ridge=.3); leaf([(.72, .5, .3), (1.15, .72, .28), (1.25, 1.1, .1)], .11, .09, k.horn, CLAW, sym=True)
    sphere((.24, 1.08, .24), .08, k.vio, sym=True)
    for i in range(4): leaf([(.72 + .05 * i, .1 - .33 * i, .22), (1.05, .06 - .36 * i, .2), (1.24 - .05 * i, -.18 - .36 * i, .02)], .1, .07, k.horn, CLAW, sym=True)

@ship(480)
def e_riftborn_carrier():
    """Brood-queen: crested shield, wide cape of membrane, a belly of lit eggs."""
    k = rift_kit(); rnd = random.Random(4)
    leaf([(.3, .3, -.1), (1.2, .25, .0), (1.95, -.4, -.05), (2.2, -1.5, -.2)], .75, .05, k.mem, [(0, .4), (.25, .9), (.5, 1), (.8, .55), (1, .02)], sym=True, ridge=.15, n=30)
    F = [(.3, .55, 0), (1.15, .85, .1), (2.05, .25, .05), (2.5, -1.1, -.15)]
    fuse([sphere((0, .55, 0), .6, None, (1.25, .9, .6)), sphere((0, -.55, -.1), .75, None, (1, 1.3, .5)), sphere((0, -1.5, -.12), .4, None, (1, 1.3, .6)), vine(F, [.28, .2, .14, .015], None, sym=True), vine([(.0, -1.7, -.1), (0, -2.1, -.05), (0, -2.6, -.12)], [.25, .13, .015], None)], k.sh, .045, 4, .09, .35, .03)
    for t in (.28, .42, .56, .7, .84):
        p = cr(F, t); L = 1.15 * (1.25 - t); vine([p, (p[0] * .95, p[1] - L * .5, .05), (p[0] * .85, p[1] - L * 1.35, -.12)], [.07, .05, .012], k.sh2, sym=True); leaf([(p[0], p[1], .12), (p[0] + .12, p[1] + .22, .13), (p[0] + .1, p[1] + .52, .0)], .08, .07, k.horn, CLAW, sym=True)
    # egg field
    pts = []
    for _ in range(900):
        x, y, r = rnd.uniform(0, .75), rnd.uniform(-1.75, .15), rnd.uniform(.09, .19); xx = 0 if x < .1 else x
        if (xx / .72) ** 2 + ((y + .72) / 1.0) ** 2 > 1 or (0 < xx < r * .95) or any((xx - a) ** 2 + (y - b) ** 2 < (r + c) ** 2 * .8 for a, b, c in pts): continue
        pts.append((xx, y, r)); h = .3 * math.sqrt(max(0, 1.1 - (xx / .8) ** 2 - ((y + .72) / 1.25) ** 2)); sphere((xx, y, h), r, k.sac, (1, 1.1, .9), sym=xx > 0); sphere((xx, y + r * .12, h + r * .42), r * .42, k.vio if len(pts) % 3 else k.mag, (1, 1.3, .7), sym=xx > 0); ringof(r * .95, r * .12, r * .3, (xx, y, h - r * .1), k.fl, seg=24, sym=xx > 0)
    for i in range(6): leaf([(.3, .1 - .34 * i, .1), (.72 - .03 * i, .06 - .34 * i, .34 - .03 * i), (.36 - .05 * i, -.18 - .34 * i, .5 - .04 * i)] if False else [(.95 - .1 * max(0, i - 2), -.0 - .33 * i, .0), (.82 - .1 * max(0, i - 2), -.1 - .33 * i, .32), (.46 - .07 * max(0, i - 2), -.26 - .33 * i, .4)], .085, .07, k.horn, CLAW, sym=True)
    p = shell(k, [(0, .05, .3), (0, .65, .42), (0, 1.15, .12)], .88, .3, k.sh2, prof=[(0, .6), (.3, 1), (.7, .8), (1, .2)], n=30); q = shell(k, [(0, .3, .52), (0, .75, .6), (0, 1.3, .18)], .5, .2, k.sh, prof=[(0, .4), (.35, 1), (.75, .75), (1, .15)])
    for x, L, y in ((0, 1.15, .85), (.3, 1.0, .8), (.62, .8, .68), (.92, .55, .5)): leaf([(x, y, .45 - .2 * x), (x * 1.3, y + L * .5, .46 - .2 * x), (x * 1.35, y + L * 1.02, .05)], .13 - .03 * x, .12, k.horn, CLAW, sym=x > 0, ridge=.4)
    for x, y in ((.2, .82), (.36, .66), (.5, .46)): sphere((x, y, _drop(_bvh([p, q]), x, y)), .065, k.vio, (1, 1.4, .7), sym=True)

@ship(640, detail=.8)
def elite_riftborn():
    """Mantis-regent: paired scythe arms, a crown of horns, a ribcage with violet fire behind it."""
    k = rift_kit()
    A = [(.35, .35, 0), (1.15, .3, .15), (1.75, .75, .12), (1.65, 1.35, .05)]; B = [(.35, -.05, 0), (1.3, -.25, .12), (1.95, -.1, .05), (2.25, .35, .0)]
    leaf([(.25, -.25, -.12), (.95, -.75, -.02), (1.5, -1.5, -.08), (1.55, -2.35, -.2)], .42, .05, k.mem, [(0, .3), (.3, .9), (.6, 1), (.85, .55), (1, .02)], sym=True, ridge=.2, n=30)
    leaf([(.15, -.5, -.1), (.55, -1.2, 0), (.75, -1.9, -.08), (.6, -2.6, -.2)], .3, .05, k.mem, [(0, .3), (.3, .9), (.6, 1), (.85, .55), (1, .02)], sym=True, ridge=.2, n=30)
    fuse([sphere((0, .25, 0), .55, None, (1.05, 1.1, .6)), sphere((0, -.45, -.02), .4, None, (1, 1.5, .6)), vine(A, [.26, .19, .15, .14], None, sym=True), vine(B, [.2, .14, .11, .08], None, sym=True), vine([(.2, -.3, 0), (.9, -.7, .06), (1.5, -1.35, 0), (1.66, -2.45, -.15)], [.18, .11, .07, .012], None, sym=True), vine([(.1, -.6, 0), (.5, -1.1, .05), (.8, -1.8, 0), (.68, -2.75, -.15)], [.15, .09, .06, .012], None, sym=True)], k.sh, .033, 4, .07, .28, .025)
    # scythes
    leaf([(1.68, 1.05, .15), (1.85, 1.75, .15), (1.25, 2.35, .08), (.45, 2.6, -.02)], .23, .12, k.horn, CLAW, sym=True, ridge=.28, n=36); leaf([(1.68, 1.15, .24), (1.8, 1.68, .24), (1.3, 2.2, .16)], .06, .05, k.vio, LEAF, sym=True)
    leaf([(2.18, .15, .08), (2.6, .6, .08), (2.45, 1.35, .0)], .13, .09, k.horn, CLAW, sym=True, ridge=.3)
    for S, w in (([(.6, .42, .17), (1.12, .4, .32), (1.6, .72, .25)], .2), ([(1.55, .62, .22), (1.86, .92, .22), (1.72, 1.3, .15)], .17), ([(.7, -.05, .14), (1.3, -.17, .24), (1.9, -.05, .14)], .13)): leaf(S, w, .12, k.sh2, LEAF, sym=True, round_=True)
    for t in (.3, .5, .7): p = cr(A, t); leaf([(p[0], p[1] - .08, .15), (p[0] + .15, p[1] - .28, .15), (p[0] + .22, p[1] - .55, .02)], .07, .06, k.horn, CLAW, sym=True)
    # ribcage over the fire
    leaf([(0, .1, .24), (0, -.55, .3), (0, -1.25, .1)], .24, .1, k.vio, LEAF, round_=True)
    for i in range(6): y = .02 - .2 * i; w = .42 - .035 * i; leaf([(w * 1.05, y + .08, .16), (w * .8, y + .02, .42 - .03 * i), (.03, y - .13, .46 - .035 * i)], .062, .06, k.horn, [(0, .5), (.4, 1), (.8, .8), (1, .5)], sym=True)
    leaf([(0, .0, .47), (0, -.6, .46), (0, -1.45, .12)], .05, .07, k.sh2, LEAF); tentacle([(0, -1.0, .06), (.06, -1.6, .06), (-.08, -2.25, 0), (.04, -2.95, -.06)], .17, k, suckers=5)
    # head and crown
    shell(k, [(0, -.02, .4), (0, .45, .48), (0, .98, .1)], .5, .24, k.sh2, prof=[(0, .55), (.3, 1), (.7, .75), (1, .15)], n=26); h = shell(k, [(0, .25, .56), (0, .65, .6), (0, 1.28, .12)], .27, .16, k.sh, prof=[(0, .5), (.35, 1), (.75, .6), (1, .06)])
    for x, L, y, out in ((.12, 1.05, .35, .28), (.3, .95, .28, .5), (.46, .62, .18, .55)): leaf([(x, y, .6 - .2 * x), (x + out * .75, y + L * .25, .62 - .2 * x), (x + out * .7, y + L, .25)], .085, .09, k.horn, CLAW, sym=True, ridge=.4)
    leaf([(.1, .82, .56), (.19, .7, .55), (.2, .5, .56)], .05, .045, k.vio, LEAF, sym=True); leaf([(.06, 1.02, .2), (.2, 1.3, .16), (.04, 1.6, .05)], .06, .06, k.horn, CLAW, sym=True)

@ship(780, detail=.75, bloom=.35)
def cap_choir():
    """The Unmade Choir: a pilgrim galleon broken at the waist and worn by something. Organ pipes for a throat."""
    k = rift_kit(); hullp = paint('hullp', (.3, .22, .15), under=(.5, .42, .32), wear=1.1, grime=.95, plate=1.7, tone=.3); ox = paint('ox', (.36, .055, .035), under=(.5, .4, .28), wear=1.2, grime=.9, plate=1.6, tone=.25)
    iron = bare('iron', (.17, .145, .13), .45, grime=.9); brass = bare('brass', (.72, .45, .17), .32, grime=.8); dk = paint('dk', (.055, .042, .04), plate=2); rnd = random.Random(8)
    # stern half and bow half, sheared and slipped out of line
    def half(S, ang, off):
        before = set(bpy.data.objects); S(); M = Matrix.Translation(off) @ Matrix.Rotation(math.radians(ang), 4, 'Z')
        bpy.context.view_layer.update()
        for o in [o for o in bpy.data.objects if o not in before and o.type == 'MESH']:
            for m in list(o.modifiers):
                if m.type == 'MIRROR':
                    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; break
            o.data.transform(M)
    def bow():
        hull([(.0, .55, .3), (.5, .62, .36), (1.1, .5, .33), (1.7, .26, .24), (2.15, .05, .08)], dk, power=3)
        d = hull([(.12, .5, .3, 0, .08), (.6, .55, .34, 0, .08), (1.1, .44, .32, 0, .08), (1.65, .22, .24, 0, .05), (2.0, .04, .08, 0, .02)], hullp, power=3)
        skin([(0, 1.9), (.12, 1.65), (.3, 1.15), (.36, .7), (.3, .35), (.12, .55), (0, .5)], d, ox, .05); ribbon([(.42, .3), (.46, .75), (.36, 1.2), (.17, 1.7)], .03, d, brass, .03)
        leaf([(0, 1.5, .34), (0, 2.1, .3), (0, 2.75, .02)], .1, .12, brass, LEAF); 
        for i in range(4): barrel(.0, .1, [(0, .05), (.3, .04), (.31, .055), (.38, .055)], iron, sym=False).data.transform(Matrix.Translation((.5 - .06 * i, .45 + .27 * i, 0)) @ Matrix.Rotation(math.radians(-62), 4, 'Z'))
        for i in range(4): barrel(.0, .1, [(0, .05), (.3, .04), (.31, .055), (.38, .055)], iron, sym=False).data.transform(Matrix.Translation((-.5 + .06 * i, .45 + .27 * i, 0)) @ Matrix.Rotation(math.radians(62), 4, 'Z'))
    def stern():
        hull([(-1.9, .5, .3), (-1.4, .78, .4), (-.7, .74, .4), (-.15, .58, .3)], dk, power=3.2)
        d = hull([(-1.85, .42, .32, 0, .08), (-1.4, .66, .42, 0, .08), (-.8, .64, .42, 0, .08), (-.35, .5, .32, 0, .08)], hullp, power=3.2)
        skin([(.14, -.5), (.42, -.5), (.5, -.85), (.48, -1.4), (.3, -1.7), (.14, -1.72)], d, ox, .05)
        for i, x in enumerate((.0, .13, .26, .39, .52)):       # organ pipes
            s = x > 0; L = 1.25 - .17 * i; barrel(x, .52 - .06 * i, [(-1.75, .062), (-1.75 + L, .062), (-1.74 + L, .05)], brass, sym=s); lathe([(.05, -1.75 + L), (.075, -1.74 + L), (.075, -1.69 + L), (.05, -1.68 + L)], (x, 0, .52 - .06 * i), brass, 'Y', sym=s); leaf([(x, -1.78 + L * .8, .58 - .06 * i), (x, -1.78 + L * .72, .585 - .06 * i)], .026, .012, k.vio, [(0, .3), (.5, 1), (1, .3)], n=6, sym=s)
        for x in (.28, .62): nozzle(x, -2.0, .02, .15, dk, iron, k.mag, length=.45)
        wing([(.6, -.7, -1.7, .0, .12), (1.1, -1.1, -1.75, .02, .08), (1.5, -1.6, -1.95, 0, .04)], ox, n=10)
        for i in range(3): leaf([(.7 + .28 * i, -.75 - .3 * i, .1), (.75 + .3 * i, -1.35 - .15 * i, .13), (.72 + .32 * i, -2.05, .0)], .06, .05, iron, LEAF, sym=True)
    half(bow, -11, (.2, .38, .02)); half(stern, 7, (-.12, -.42, 0))
    # bare ribs across the break
    for i in range(6):
        y = -.42 + .2 * i; w = .66 - .02 * i; vine([(-w + .06 * i, y, -.1), (-w * .85 + .05 * i, y + .02, .28), (-.25, y + .05, .42 - .04 * (i % 2))], [.045, .042, .02], iron); vine([(w + .05 * i, y + .05, -.1), (w * .85 + .05 * i, y + .05, .26), (.3, y + .08, .36)], [.045, .04, .02], iron)
    # the wearer
    g = fuse([sphere((0, .02, .12), .5, None, (1.1, 1, .7)), sphere((.38, -.25, .1), .28, None), sphere((-.35, .35, .12), .3, None), vine([(.3, .1, .1), (.95, .35, .2), (1.45, .95, .1), (1.3, 1.75, -.05)], [.26, .2, .13, .015], None), vine([(-.3, .1, .1), (-1.05, .15, .22), (-1.6, .7, .1), (-1.45, 1.6, -.05)], [.26, .2, .13, .015], None), vine([(.3, -.1, .1), (1.2, -.25, .2), (1.95, -.2, .08), (2.25, .5, -.05)], [.22, .16, .1, .015], None), vine([(-.3, -.15, .1), (-1.25, -.5, .18), (-1.95, -.35, .06), (-2.15, .35, -.05)], [.22, .16, .1, .015], None), vine([(-.1, .3, .2), (-.25, .9, .4), (.1, 1.45, .42), (.1, 1.95, .3)], [.2, .13, .09, .02], None), vine([(.1, -.2, .25), (.42, -.8, .5), (.2, -1.4, .52), (.55, -1.75, .4)], [.2, .13, .09, .02], None), vine([(-.2, -.3, .2), (-.62, -.9, .4), (-1.0, -1.55, .15), (-.9, -2.3, 0)], [.17, .12, .08, .015], None)], k.sh, .036, 4, .1, .3, .035)
    # singing mouths: ringed throats with teeth
    for x, y, r in ((.0, .05, .3), (.62, .3, .17), (-.72, .18, .18), (.42, -.42, .15), (-.38, .52, .15), (1.15, -.22, .11), (-1.3, -.44, .11)):
        z = _drop(_bvh([g]), x, y) + .0; ringof(r, r * .22, r * .28, (x, y, z), k.fl, seg=40, cut=.45); ringof(r * .74, r * .12, r * .2, (x, y, z - .01), k.sh2, seg=36, cut=.45); dome(r * .66, r * .16, (x, y, z - r * .12), k.vio if r > .16 else k.mag)
        n = 11
        for i in range(n): a = i / n * math.tau; leaf([(x + math.cos(a) * r * .92, y + math.sin(a) * r * .92, z + r * .22), (x + math.cos(a) * r * .66, y + math.sin(a) * r * .66, z + r * .36), (x + math.cos(a) * r * .34, y + math.sin(a) * r * .34, z + r * .2)], r * .12, r * .1, k.horn, CLAW, n=7)
    # crystal shards bursting from the plates
    for x, y, a, L in ((.55, -1.15, -30, .6), (.72, -1.0, 5, .45), (-.65, -1.35, 200, .6), (-.5, -1.55, 235, .42), (.5, 1.2, 35, .5), (.2, 1.5, 120, .38), (-.1, 1.25, 160, .5), (-.85, .4, 130, .4), (.95, .5, 20, .36)):
        for q in (-22, 0, 20): b = math.radians(a + q); l = L * (1 if q == 0 else .62); leaf([(x, y, .3), (x + math.cos(b) * l * .5, y + math.sin(b) * l * .5, .5), (x + math.cos(b) * l, y + math.sin(b) * l, .55)], .07, .09, k.sac, [(0, .7), (.6, 1), (1, .02)], n=5, ridge=.4)
    for a, L in ((1.2, 1.2), (-2.0, 1.3)): pass
    for S in ([(1.35, .6, .12), (1.52, 1.2, .1), (1.2, 2.05, -.03)], [(-1.5, .55, .12), (-1.72, 1.1, .1), (-1.35, 1.95, -.03)], [(1.9, -.2, .1), (2.4, .1, .1), (2.3, .85, -.03)], [(-1.9, -.35, .1), (-2.4, -.05, .1), (-2.22, .72, -.03)]): leaf(S, .11, .09, k.horn, CLAW)

@ship(860, detail=.7, bloom=.25)
def cap_hunter():
    """Carrion Crown: a black raptor in oxblood plate, crowned with spears, wearing pieces of the ships it has killed."""
    blk = paint('blk', (.055, .05, .056), under=(.5, .46, .42), plate=1.7, tone=.35, metallic=.5, wear=1, rough=.38, coat=.5); blk2 = paint('blk2', (.1, .09, .095), under=(.5, .46, .42), plate=1.9, tone=.3, metallic=.5, wear=1, rough=.38)
    ox = paint('ox', (.36, .028, .02), under=(.1, .08, .08), plate=1.6, wear=.9, tone=.2, grime=.7, coat=.4); iron = bare('iron', (.2, .18, .18), .36); brass = bare('brass', (.72, .42, .15)); bn = bone('bn')
    hot = lit('hot', (1, .33, .02), 4, .05); gl = canopy('gl', (.8, .1, .03), .6)
    TB, TG, TI = paint('tb', (.03, .12, .4), wear=1.2), paint('tg', (.6, .36, .1), metallic=.6, wear=1.2), paint('ti', (.68, .6, .45), wear=1.2)
    TIP = [(0, .6), (.35, 1), (.65, .9), (.85, .5), (1, .02)]
    # talon-feathers trailing from forward-hunched wings
    A = [(.3, .35), (1.0, .85), (1.75, .75), (2.35, .1), (2.55, -.7)]
    for i in range(9):
        t = .12 + .86 * i / 8; bx, by = cr(A, t); L = 1.75 - .75 * abs(t - .45) * 1.6 + (.25 if i % 2 else 0); a = math.radians(-97 + 22 * t); ca, sa = math.cos(a), math.sin(a); z = -.03 - .025 * i; w = .17 - .03 * t
        leaf([(bx, by - .15, z), (bx + ca * L * .5 + .07, by - .15 + sa * L * .5, z + .03), (bx + ca * L, by - .15 + sa * L, z - .08)], w, .08, blk if i % 2 else blk2, TIP, ridge=.3, sym=True)
        leaf([(bx + ca * L * .62 + .045, by - .15 + sa * L * .62, z + .035), (bx + ca * L * .82 + .025, by - .15 + sa * L * .82, z), (bx + ca * L * 1.02, by - .15 + sa * L * 1.02, z - .075)], w * .62, .07, ox if i % 2 else iron, [(0, .02), (.35, .9), (1, .02)], ridge=.3, sym=True)
    w = wing([(.15, .75, -.75, .05, .26), (.65, .98, -.45, .1, .26), (1.15, 1.12, .15, .13, .22), (1.75, .95, .25, .1, .16), (2.3, .35, -.2, .04, .1), (2.6, -.55, -.75, -.02, .03)], blk, smooth=55, n=36)
    for i in range(7):
        t = .1 + .84 * i / 6; bx, by = cr(A, t); L = .92 - .3 * t; a = math.radians(-95 + 24 * t); z = .29 - .05 * abs(i - 2)
        leaf([(bx, by + .02, z), (bx + math.cos(a) * L * .5 + .03, by + math.sin(a) * L * .5, z + .01), (bx + math.cos(a) * L, by + math.sin(a) * L, z - .13)], .165 - .05 * t, .065, ox, TIP, ridge=.3, sym=True)
    skin([(.42, .9), (.7, .99), (1.16, 1.12), (1.5, 1.08), (1.78, .94), (2.1, .62), (2.34, .3), (2.58, -.5), (2.42, .0), (2.12, .38), (1.78, .66), (1.45, .78), (1.1, .8), (.7, .72), (.42, .62)], w, iron, .06); rivets([(.5, .78), (.9, .87), (1.4, .93), (1.8, .78), (2.2, .34)], w, brass, 15, .024)
    # wrist talons: hooked, forward
    for x, y, L, o in ((1.32, 1.02, .85, .12), (1.62, .95, .72, .24), (1.9, .75, .55, .3)): leaf([(x, y - .15, .2), (x + o, y + L * .45, .24), (x - .12, y + L, .02)], .11, .11, bn, CLAW, sym=True, ridge=.35); lathe([(.1, y - .06), (.125, y - .03), (.125, y + .03), (.1, y + .06)], (x + .02, 0, .22), brass, 'Y', sym=True)
    # body
    b = hull([(-1.75, .12, .12, 0, .08), (-1.3, .3, .26, 0, .1), (-.6, .42, .38, 0, .12), (.2, .44, .42, 0, .14), (.8, .34, .36, 0, .15), (1.3, .26, .27, 0, .13), (1.75, .14, .16, 0, .05)], blk, chine=.2, n=60)
    for i, (y, wd) in enumerate(((.38, .33), (-.02, .33), (-.42, .3), (-.82, .25), (-1.2, .19))): skin([(0, y + .06), (wd * .55, y + .16), (wd, y), (wd * .82, y - .3), (.0, y - .5)], b, ox if i % 2 == 0 else blk2, .07, lift=.05 - .009 * i)
    leaf([(0, .3, .62), (0, -.5, .66), (0, -1.75, .2)], .04, .15, iron, LEAF)
    # skull-prow: hooked iron beak, slit eyes
    hd = skin([(0, 1.75), (.1, 1.68), (.2, 1.42), (.29, 1.1), (.3, .8), (.18, .66), (.0, .78)], b, bn, .07, lift=.01)
    hull([(1.36, .22, .14, 0, .2), (1.7, .17, .17, 0, .15), (2.05, .09, .13, 0, .06), (2.38, .012, .04, 0, -.1)], iron, chine=.12); leaf([(0, 1.25, .46), (0, 1.75, .36), (0, 2.42, -.06)], .06, .08, iron, LEAF)
    skin([(.1, 1.36), (.235, 1.22), (.22, 1.08), (.12, 1.2)], b, blk, .09, bevel=0); skin([(.125, 1.32), (.215, 1.215), (.205, 1.14), (.14, 1.22)], b, hot, .105, bevel=0)
    leaf([(.08, 1.42, .4), (.2, 1.3, .43), (.36, .98, .32)], .05, .06, blk, LEAF, sym=True)
    hull([(.4, .02, .04, 0, .6), (.58, .1, .12, 0, .58), (.84, .08, .1, 0, .53), (1.02, .012, .02, 0, .46)], gl, power=2); ribbon([(.13, .42), (.14, .7), (.05, 1.05)], .02, b, brass, .14)
    # the crown: spears fanned behind the head
    ringof(.52, .05, .05, (0, .55, .42), brass, arc=(195, 345), seg=40)
    for i in range(9):
        a = math.radians(270 + (i - 4) * 17); L = 1.0 - .055 * abs(i - 4) + (.2 if i % 2 == 0 else 0); c, s = math.cos(a), math.sin(a); P = lambda r, z: (c * r, .55 + s * r, z)
        leaf([P(.42, .46), P(.52 + L * .3, .6), P(.52 + L * .72, .56)], .055, .06, bn if i % 2 == 0 else iron, [(0, .8), (.6, 1), (1, .02)]) if i not in (4,) else None
    # trophies: broken house shields and prow blades wired to the wings
    def trophy(x, y, r, a, m, m2, sx):
        ca, sa = math.cos(a), math.sin(a); T = lambda u, v: (x + (u * ca - v * sa) * r, y + (u * sa + v * ca) * r); z = _drop(bw, x, y) + .02
        P = [T(-.8, .9), T(-.1, .8), T(.15, .98), T(.8, .85), T(.78, .0), T(.45, -.6), T(.0, -1.05), T(-.5, -.55), T(-.62, -.1), T(-.84, .15)]; plate(P, z + .03, .05, m, .015); plate([T(-.12, .6), T(.12, .6), T(.12, -.7), T(-.12, -.7)], z + .08, .02, m2, .006); plate([T(-.6, .32), T(.6, .32), T(.6, .1), T(-.6, .1)], z + .078, .02, m2, .006)
        for u, v in ((-.65, .7), (.65, .7)): vine([(*T(u, v), z + .1), (*T(u * 1.3, v * 1.5), z + .1), (*T(u * 1.2, v * 2.0), z + .02)], .014, iron)
    bw = _bvh([w]); trophy(1.02, .42, .23, .25, TB, TI, 1); trophy(-1.02, .42, .23, -.2, TG, blk, 1); trophy(-1.62, .5, .17, -.45, TI, ox, 1); trophy(1.62, .5, .17, .5, TG, TI, 1)
    # chains with small bones off the trailing edge
    for sx, x, y in ((1, .75, -.4), (-1, .82, -.35), (1, 1.95, .2), (-1, 2.0, .15)):
        P = [(sx * x, y, .24), (sx * (x + .05), y - .4, .2), (sx * (x - .02), y - .85, .12)]
        for i in range(9): p = cr(P, i / 8); ringof(.032, .009, .012, p, brass, seg=12)
        p = P[-1]; sphere((p[0], p[1] - .06, p[2] + .02), .075, bn, (1, 1.15, .8)); [sphere((p[0] + q * .028, p[1] - .07, p[2] + .07), .02, blk) for q in (-1, 1)]
    # guns, tail, engines
    barrel(.62, .1, [(.75, .11), (1.05, .11), (1.07, .08), (1.65, .065), (1.67, .095), (1.86, .095), (1.88, .06)], iron); barrel(.62, .1, [(1.1, .09), (1.16, .09)], brass); barrel(.62, .1, [(1.72, .099), (1.76, .099)], hot)
    for x, y, r in ((.52, -.95, .2), (.25, -1.5, .14)): nozzle(x, y, .06, r, blk2, iron, hot, length=.7)
    leaf([(.52, .1, .2), (.52, -.4, .4), (.52, -.95, .28)], .2, .14, blk2, LEAF, round_=True, sym=True); e = bpy.context.scene.objects[-1]; skin([(.52, -.12), (.6, -.3), (.58, -.62), (.52, -.72), (.46, -.62), (.44, -.3)], e, ox, .025)
    for x, L, a, m in ((.1, 1.15, -93, blk), (.2, 1.3, -76, ox), (.14, .9, -84, iron)): a = math.radians(a); leaf([(x, -1.4, .05), (x + math.cos(a) * L * .5, -1.4 + math.sin(a) * L * .5, .1), (x + math.cos(a) * L, -1.4 + math.sin(a) * L, -.04)], .12, .08, m, TIP, sym=True, ridge=.35)

# ================================================================== SPECIALISTS, SMALL THINGS
def steel_kit(glowc, s=4):
    k = LK(); k.st = paint('st', (.13, .14, .165), plate=1.5, tone=.3, metallic=.55, wear=1, grime=.6, rough=.4); k.st2 = paint('st2', (.24, .25, .28), plate=1.7, tone=.22, metallic=.5, wear=1, grime=.6, rough=.4); k.dk = paint('dk', (.05, .05, .06), plate=2); k.iron = bare('iron', (.22, .22, .25), .36)
    k.g = lit('g', glowc, s, .2); k.brass = bare('brass', (.6, .42, .2)); return k

@ship(340)
def sp_lancer():
    """All rail: two long jaws holding a line of light, a small body braced behind it."""
    k = steel_kit((.35, .85, 1), 4.5)
    leaf([(.17, -.9, .1), (.2, .6, .12), (.075, 2.3, .02)], .115, .16, k.st2, [(0, 1), (.5, .9), (.85, .6), (1, .15)], sym=True, ridge=.35, n=30); leaf([(.3, -.8, .02), (.36, .3, .02), (.2, 1.5, 0)], .1, .1, k.st, LEAF, sym=True)
    hull([(-.7, .05, .05, 0, .08), (.5, .05, .05, 0, .1), (2.05, .022, .03, 0, .05)], k.g, sides=12)
    for i in range(6): y = -.2 + .34 * i; w = .3 - .026 * i; lathe([(w * .82, y - .05), (w, y - .035), (w, y + .035), (w * .82, y + .05)], (0, 0, .08), k.iron, 'Y', closed=True, scale=(1, 1, .75), arc=(0, 180), seg=28)
    b = hull([(-1.45, .16, .14, 0, .05), (-1.1, .36, .28, 0, .06), (-.6, .38, .3, 0, .08), (-.2, .2, .2, 0, .08)], k.st, chine=.2); skin([(0, -.38), (.16, -.45), (.24, -.7), (.18, -1.05), (0, -1.15)], b, k.st2, .06); skin([(0, -.55), (.05, -.6), (.05, -.9), (0, -.95)], b, k.g, .075, bevel=0)
    w = wing([(.25, -.35, -1.15, .02, .12), (.8, -.72, -1.35, .04, .09), (1.35, -1.35, -1.72, .0, .05), (1.5, -1.8, -1.9, -.02, .02)], k.st); skin([(.45, -.52), (.8, -.76), (1.3, -1.35), (1.42, -1.7), (1.15, -1.3), (.75, -.94), (.45, -.78)], w, k.st2, .04); ribbon([(.5, -1.0), (.85, -1.12), (1.2, -1.45)], .018, w, k.g, .02)
    leaf([(.3, -.35, .05), (.8, .05, .08), (.95, .75, .0)], .1, .08, k.st2, CLAW, sym=True, ridge=.3); nozzle(.2, -1.5, .04, .13, k.st, k.iron, k.g, length=.45)

@ship(340)
def sp_warder():
    """Shield-bearer: a turned disc, six emitter arms with gold at their fingertips."""
    k = steel_kit((1, .55, .06), 4)
    lathe([(1e-4, -.12), (.95, -.12), (1.05, -.02), (.98, .08), (.8, .12), (.76, .06), (.6, .08), (.56, .2), (.36, .26), (.32, .18), (1e-4, .2)], (0, 0, 0), k.st, seg=72)
    ringof(.68, .035, .04, (0, 0, .07), k.g, seg=72); dome(.29, .2, (0, 0, .17), k.g); ringof(.31, .05, .07, (0, 0, .22), k.brass, seg=48)
    for i in range(12): a = (i + .5) / 12 * math.tau; dome(.028, .025, (math.cos(a) * .89, math.sin(a) * .89, .1), k.brass, n=4)
    for i in range(6): a = (i + .5) / 6 * math.tau; c, s = math.cos(a), math.sin(a); leaf([(c * .28, s * .28, .3), (c * .2, s * .2, .4), (c * .04, s * .04, .42)], .05, .04, k.st2, [(0, 1), (1, .5)], n=6)
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 2; c, s = math.cos(a), math.sin(a); t = (-s, c); P = lambda r, o, z: (c * r + t[0] * o, s * r + t[1] * o, z); L = 1.12 if i == 0 else 1.0
        leaf([P(.78, 0, .1), P(1.2 * L, 0, .16), P(1.52 * L, 0, .05)], .2, .12, k.st2, [(0, .7), (.4, 1), (.8, .6), (1, .3)]); leaf([P(.86, 0, .22), P(1.15 * L, 0, .29), P(1.4 * L, 0, .2)], .06, .05, k.brass, LEAF)
        for q in (-1, 1): leaf([P(1.36 * L, .1 * q, .08), P(1.62 * L, .27 * q, .09), P(1.92 * L, .1 * q, .0)], .07, .07, k.iron, CLAW, ridge=.5)
        sphere(P(1.62 * L, 0, .06), .085, k.g); a2 = a + math.pi / 6; ringof(1.18, .07, .05, (0, 0, -.04), k.st2, arc=(math.degrees(a2) - 13, math.degrees(a2) + 13), seg=12)

def spikemine(k, x, y, z, r, sym=False, n=8):
    sphere((x, y, z), r, k.st2, sym=sym); ringof(r * .98, r * .1, r * .13, (x, y, z), k.iron, seg=32, sym=sym); dome(r * .36, r * .22, (x, y, z + r * .9), k.g, sym=sym); ringof(r * .42, r * .1, r * .09, (x, y, z + r * .88), k.iron, seg=24, sym=sym)
    for i in range(n): a = (i + .5) / n * math.tau; c, s = math.cos(a), math.sin(a); leaf([(x + c * r * .85, y + s * r * .85, z), (x + c * r * 1.15, y + s * r * 1.15, z + .01), (x + c * r * 1.5, y + s * r * 1.5, z)], r * .16, r * .16, k.iron, CLAW, n=6, sym=sym)
    for i in range(6): a = i / 6 * math.tau; c, s = math.cos(a), math.sin(a); dome(r * .1, r * .16, (x + c * r * .66, y + s * r * .66, z + r * .7), k.iron, sym=sym, n=4)

@ship(340)
def sp_sapper():
    """Minelayer: a hunched keel with three racks a side, every rack holding its egg."""
    k = steel_kit((1, .5, .02), 4.5)
    b = hull([(-1.35, .2, .16, 0, .05), (-1.0, .36, .28, 0, .06), (-.2, .36, .34, 0, .1), (.5, .34, .32, 0, .1), (1.0, .26, .22, 0, .06), (1.4, .08, .09, 0, 0)], k.st, chine=.15)
    skin([(0, 1.32), (.1, 1.22), (.2, .95), (.26, .5), (.12, .35), (0, .42)], b, k.st2, .06); skin([(0, .28), (.13, .22), (.24, -.1), (.22, -.7), (.1, -.95), (0, -.95)], b, k.st2, .06); 
    for i in range(4): skin([(.03, .1 - .24 * i), (.15, .16 - .24 * i), (.15, .08 - .24 * i), (.03, .02 - .24 * i)], b, k.g, .075, bevel=0)
    skin([(.06, .95), (.14, .88), (.17, .7), (.08, .76)], b, k.g, .075, bevel=0)
    for x, y, r in ((.95, .62, .3), (1.08, -.15, .32), (.9, -.9, .29)):
        spikemine(k, x, y, .12, r, sym=True); ringof(r * 1.62, .045, .07, (x, y, .0), k.st, arc=(100, 400), seg=36, sym=True)
        vine([(.28, y + .02, .05), ((x - r) * .72, y + .03, .1), (x - r * 1.5, y, .02)], [.09, .07, .07], k.iron, sym=True); leaf([(x + r * 1.45, y + .16, .02), (x + r * 1.75, y, .04), (x + r * 1.5, y - .3, .0)], .06, .06, k.st2, LEAF, sym=True)
    leaf([(.24, .95, .05), (.62, 1.35, .06), (.45, 1.75, .0)], .1, .08, k.st2, CLAW, sym=True, ridge=.3); nozzle(.17, -1.4, .04, .15, k.st, k.iron, k.g, length=.45)

@ship(340)
def sp_ram():
    """A thrown axe-head: stacked chevrons of plate, red heat at the edge."""
    k = steel_kit((1, .12, .01), 3.4); red = paint('red', (.4, .03, .02), wear=1.1, plate=1.6, grime=.7)
    slab([(0, 1.6), (.55, 1.0), (1.25, -.2), (1.35, -.75), (.9, -.6), (.5, -1.05), (0, -1.1)], -.12, .18, k.dk, .05)
    ax = slab([(.02, 1.92), (.2, 1.72), (.78, 1.0), (1.42, -.1), (1.62, -.8), (1.36, -.5), (.95, .1), (.5, .72), (.02, 1.22)], -.02, .22, k.st2, .07)
    leaf([(.0, 2.05, .06), (.0, 1.6, .3), (0, .7, .26)], .1, .12, k.iron, [(0, .02), (.3, .8), (1, 1)]); ribbon([(.06, 1.5), (.5, .98), (1.0, .28), (1.4, -.42)], .025, ax, k.g, .02)
    for i, (m, d) in enumerate(((red, 0), (k.st, .46), (k.st2, .9))): slab([(0, 1.12 - d), (.42, .58 - d), (.86 - .1 * i, -.1 - d * .85), (.86 - .12 * i, -.42 - d * .8), (.42, .08 - d), (0, .5 - d)], .16 + .035 * i, .12, m, .04)
    for x, y in ((.2, .72), (.42, .4), (.66, .05)): dome(.035, .03, (x, y, .28), k.iron, sym=True, n=4)
    slab([(1.0, -.35), (1.3, -.5), (1.42, -1.3), (1.2, -1.05), (1.0, -.8)], .04, .14, red, .04); slab([(0, -.5), (.13, -.6), (.1, -1.2), (0, -1.3)], .3, .16, k.iron, .04); skin([(.02, -.7), (.06, -.74), (.05, -1.05), (.02, -1.1)], bpy.context.scene.objects[-1], k.g, .012, bevel=0)
    for x, r in ((.28, .19), (.72, .17)): nozzle(x, -1.12 + .1 * (x > .5), .04, r, k.st, k.iron, k.g, length=.6)

@ship(340)
def sp_brood():
    """Something let into the hold: a steel cradle overgrown with sickly eggs."""
    k = steel_kit((.35, .9, .08), 3); fl = chitin('fl', (.05, .07, .02), (.32, .36, .12), (.4, .9, .1), .8, scale=3); sac = canopy('sac', (.32, .6, .06), .7); sac2 = canopy('sac2', (.5, .62, .12), .5); rnd = random.Random(11)
    fuse([sphere((0, -.05, -.1), .85, None, (1, 1.05, .5))] + [vine([(math.cos(a) * .6, math.sin(a) * .6 - .05, 0), (math.cos(a + .2) * 1.15, math.sin(a + .2) * 1.15, .1), (math.cos(a + .5) * 1.55, math.sin(a + .5) * 1.5, -.1)], [.2, .11, .015], None, sym=True) for a in (-1.2, -.6, .0, .65)], fl, .035, 4, .08, .25, .03)
    pts = []
    for _ in range(1500):
        x, y, r = rnd.uniform(-.8, .8), rnd.uniform(-.9, .85), rnd.choice((.26, .2, .16, .12))
        if math.hypot(x, y) > .92 - r * .5 or any((x - a) ** 2 + (y - b) ** 2 < (r + c) ** 2 * .72 for a, b, c in pts): continue
        pts.append((x, y, r)); h = .42 * math.sqrt(max(0, 1 - (x * x + y * y) / .95)); sphere((x, y, h), r, sac if len(pts) % 3 else sac2, (1, 1.08, .95)); sphere((x + r * .1, y - r * .1, h + r * .4), r * .45, k.g, (1, 1.4, .8)); ringof(r * .93, r * .13, r * .25, (x, y, h - r * .15), fl, seg=24, cut=.4)
    for i in range(5):
        a = math.radians(-62 + 31 * i); c, s = math.cos(a), math.sin(a); leaf([(c * 1.15, s * 1.15, -.08), (c * 1.12, s * 1.12, .34), (c * .62, s * .62, .58)], .1, .08, k.st2, CLAW, sym=True); ringof(1.12, .1, .1, (0, 0, -.1), k.st, arc=(math.degrees(a) - 11, math.degrees(a) + 11), seg=10, sym=True)
    b = slab([(0, 1.62), (.2, 1.5), (.42, 1.05), (.36, .85), (0, .95)], -.05, .22, k.st, .05); skin([(.04, 1.42), (.16, 1.34), (.24, 1.12), (.08, 1.2)], b, k.g, .02, bevel=0); nozzle(.32, -1.18, -.05, .16, k.st, k.iron, k.g, length=.5)

@ship(120)
def mine():
    k = steel_kit((1, .48, .02), 4.8); spikemine(k, 0, 0, 0, .6, n=8)

@ship(160, 'up')
def drone():
    """Kestrel's chick."""
    blue = paint('blue', (.03, .12, .44), plate=1.5, tone=.2); ivory = paint('ivory', (.74, .64, .46), under=(.25, .2, .15)); brass = bare('brass', (.8, .46, .14)); iron = bare('iron', (.2, .21, .25)); hot = lit('hot', (.02, .33, 1), 3.4, .1); gl = canopy('gl', (.05, .42, .7), .6)
    for i in range(3): x, y, L = .5 + .3 * i, -.1 - .22 * i, 1.05 - .15 * i; leaf([(x, y, -.02 - .03 * i), (x + .1, y - L * .5, 0 - .03 * i), (x + .14, y - L, -.08)], .17, .09, blue if i % 2 else ivory, [(0, .7), (.45, 1), (.75, .8), (1, .02)], ridge=.3, sym=True)
    w = wing([(.1, .5, -.5, .03, .2), (.6, .3, -.45, .06, .16), (1.1, -.3, -.7, .03, .08), (1.4, -.95, -1.05, 0, .03)], blue); skin([(.3, .42), (.6, .3), (.88, .0), (1.12, -.32), (1.38, -.9), (1.0, -.38), (.6, .04), (.3, .16)], w, brass, .05)
    b = hull([(-.8, .16, .16, 0, .08), (-.2, .32, .3, 0, .1), (.4, .26, .26, 0, .1), (1.0, .1, .12, 0, .04), (1.35, .01, .02, 0, 0)], ivory, chine=.15); skin([(0, 1.3), (.09, 1.0), (.2, .55), (0, .7)], b, brass, .04); sphere((0, .22, .36), .19, gl, (1, 1.3, .7)); ringof(.2, .04, .06, (0, .22, .34), brass, seg=32, scale=(1, 1.3, 1))
    nozzle(0, -.85, .08, .2, blue, iron, hot, sym=False, length=.55)

@ship(180, bloom=.6)
def node_shield():
    """Shield generator: caged light between three turned rings."""
    k = steel_kit((1, .62, .12), 4.5)
    ringof(1.0, .16, .14, (0, 0, -.1), k.st, seg=64); ringof(.72, .06, .12, (0, 0, .02), k.brass, seg=56); cyl((0, 0, -.1), .7, .1, k.dk, seg=48); ringof(.55, .05, .04, (0, 0, .0), k.g, seg=48); sphere((0, 0, .15), .34, k.g)
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 6; c, s = math.cos(a), math.sin(a); leaf([(c * 1.12, s * 1.12, .0), (c * .9, s * .9, .42), (c * .34, s * .34, .55)], .1, .08, k.st2, CLAW, ridge=.5); leaf([(c * 1.05, s * 1.05, .0), (c * 1.25, s * 1.25, .03), (c * 1.5, s * 1.5, -.06)], .15, .12, k.st2, [(0, .7), (.5, 1), (1, .15)]); dome(.06, .06, (c * 1.22, s * 1.22, .12), k.g, n=5)

# ------------------------------------------------------------------ CLI
def main():
    global OUT, DRAFT, DETAIL
    a = sys.argv[1:]; DRAFT = '--draft' in a; a = [x for x in a if x != '--draft']
    if '--out' in a: i = a.index('--out'); OUT = os.path.abspath(a[i + 1]); del a[i:i + 2]
    names = []
    for x in a: names += [n for n in SHIPS if x == 'all' or fnmatch.fnmatch(n, x)] or sys.exit('unknown ship ' + x)
    for n in names:
        f, px, face, bank, kw = SHIPS[n]; t = time.time(); DETAIL = kw.get('detail', 1.0); reset(sum(map(ord, n))); f()
        size = shoot(n, px, face, bank and not DRAFT, **{k: v for k, v in kw.items() if k != 'detail'}); print('SHIP', n, size, '%.0fs' % (time.time() - t), flush=True)
if __name__ == '__main__': main()
