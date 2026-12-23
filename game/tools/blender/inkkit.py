"""Modelling kit for the inked 3D look (src/ink.js). Geometry + flat colours only: no textures, no Cycles.

    from inkkit import *
    reset(); blue = P('blue', '#2f5fa8'); steel = M('steel', '#8d8f96'); hot = E('hot', '#7fe3ff'); glass = G('gl', '#123a52')
    loft([...], blue); plate([...], z, thick, blue, sym=True) ...            # everything from kit.py works
    spin('rotor', [objs], (x, y, z)); flap('wing', [objs], (x, y, z), side=1) # animated groups (pivot given)
    engine_at(x, y, z, r); gun_at(x, y, z)                                    # flame and muzzle markers
    export('e_corvane_fighter', tris=5000)                                    # -> assets/models/<name>.glb

Nose = +Y, up = +Z (towards the camera). Colours are the exact on-screen sRGB hex.
INK RULES: lines appear at creases (>~30 degrees), between materials and between overlapping depths. So design with BIG clean
shapes and a few crisp panel steps; tiny greebles turn into black mush. Bevels should be 0 (sharp) or wide. Leave calm areas.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
from kit import _link
OUTDIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models'))
_groups, _marks = [], []
def reset(seed=1):
    random.seed(seed); bpy.ops.wm.read_factory_settings(use_empty=True); _groups.clear(); _marks.clear()
def _lin(h):
    h = h.lstrip('#'); f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
def _mat(pre, n, col):
    m = bpy.data.materials.new(pre + '_' + n); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*_lin(col), 1); return m
P = lambda n, c: _mat('p', n, c)   # paint, cloth, bone
M = lambda n, c: _mat('m', n, c)   # metal: hard highlight
G = lambda n, c: _mat('g', n, c)   # glass
E = lambda n, c: _mat('e', n, c)   # glowing (unlit)
S = lambda n, c: _mat('s', n, c)   # skin
def spin(name, obs, pivot): _groups.append(('spin_' + name, obs, pivot))
def flap(name, obs, pivot, side=1): _groups.append((('flapR_' if side > 0 else 'flapL_') + name, obs, pivot))
def engine_at(x, y, z, r, sym=True):
    for s in ((1, -1) if sym and x else (1,)): _marks.append(('eng', (x * s, y, z), r))
def gun_at(x, y, z, sym=True):
    for s in ((1, -1) if sym and x else (1,)): _marks.append(('gun', (x * s, y, z), .1))
def export(name, tris=6000, path=None):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene
    src = [o for o in sc.objects if o.type in ('MESH', 'CURVE')]; own = {}
    for gi, (n, obs, pv) in enumerate(_groups):
        for o in obs: own[o.name] = gi
    baked = {-1: []}
    for o in src:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new('q', me); baked.setdefault(own.get(o.name, -1), []).append(q)
    for o in list(sc.objects): bpy.data.objects.remove(o)
    out = []
    for gi, qs in baked.items():
        if not qs: continue
        bpy.ops.object.select_all(action='DESELECT')
        for q in qs: sc.collection.objects.link(q); q.select_set(True)
        bpy.context.view_layer.objects.active = qs[0]
        if len(qs) > 1: bpy.ops.object.join()
        o = bpy.context.object; o.name = 'hull' if gi < 0 else _groups[gi][0]; out.append(o)
        if gi >= 0: pv = Vector(_groups[gi][2]); o.data.transform(Matrix.Translation(-pv)); o.location = pv
    cnt = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); tot = sum(map(cnt, out))
    if tot > tris:
        for o in out: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = max(.05, tris / tot); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    # normalise: centre on the hull's plan bounds, longest plan side = 1
    bpy.context.view_layer.update(); pts = [o.matrix_world @ v.co for o in out for v in o.data.vertices]
    lo, hi = [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]; k = 1 / max(hi[0] - lo[0], hi[1] - lo[1]); c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0))
    for o in out: o.data.transform(Matrix.Scale(k, 4)); o.location = (o.location - c) * k
    for i, (kd, p, r) in enumerate(_marks):
        e = bpy.data.objects.new(f'{kd}_{i}', None); sc.collection.objects.link(e); e.location = (Vector(p) - c) * k; e.scale = (r * k,) * 3
    bpy.ops.object.select_all(action='SELECT'); path = path or os.path.join(OUTDIR, name + '.glb'); os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_animations=False)
    print(f'EXPORT {name}: {tot} -> {sum(map(cnt, out))} tris, {os.path.getsize(path) // 1024} KB')
