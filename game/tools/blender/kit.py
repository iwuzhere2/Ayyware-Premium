"""Shared Blender kit for The Unwritten's ship sprites.

Every sprite uses the same camera (orthographic, straight down), key light (upper left), worn-metal
materials and Cycles settings, so ships by different scripts sit together.
World convention: +Y is the ship's NOSE, +Z faces the camera. Players export nose-up; enemies are
flipped nose-down by render(..., face='down').
"""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix

def reset(seed=1):
    random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.16, 0.2, 0.3, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    def area(loc, energy, size, col):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = col
        o = bpy.data.objects.new('a', l); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    area((-6, 6, 7), 900, 2.5, (1, .93, .82))     # warm key, upper left
    area((7, -4, 4), 420, 3, (.45, .65, 1))       # cool rim, lower right
    area((0, -8, 3), 160, 3, (1, .6, .35))        # faint engine-side bounce
    return sc

def metal(name, color, rough=.42, metallic=.75, wear=.55, panel=2.2, grime=.55):
    """Painted plate: panel lines, bright worn edges, streaky grime in the recesses."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Metallic'].default_value = metallic
    tc = N.new('ShaderNodeTexCoord')
    # paint tone variation per plate
    # irregular rectangular plating: chebyshev voronoi cells for tone, their borders for seams
    c = Vector(color[:3]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .62, 1)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])
    def cells(scale):
        v = N.new('ShaderNodeTexVoronoi'); v.distance = 'CHEBYCHEV'; v.inputs['Scale'].default_value = scale; v.inputs['Randomness'].default_value = .8
        v2 = N.new('ShaderNodeTexVoronoi'); v2.distance = 'CHEBYCHEV'; v2.feature = 'F2'; v2.inputs['Scale'].default_value = scale; v2.inputs['Randomness'].default_value = .8
        for q in (v, v2): L.new(mp.outputs[0], q.inputs['Vector'])
        d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; L.new(v2.outputs['Distance'], d.inputs[0]); L.new(v.outputs['Distance'], d.inputs[1])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0; r.color_ramp.elements[1].position = .035; L.new(d.outputs[0], r.inputs[0])
        return v, r
    va, sa = cells(panel); vb, sb = cells(panel * 2.7)
    sep = N.new('ShaderNodeSeparateColor'); L.new(va.outputs['Color'], sep.inputs[0])
    tone = N.new('ShaderNodeMixRGB'); tone.inputs[1].default_value = (*(c * .62), 1); tone.inputs[2].default_value = (*(c * 1.12), 1); L.new(sep.outputs[0], tone.inputs[0])
    seam = N.new('ShaderNodeMath'); seam.operation = 'MULTIPLY'; hs = N.new('ShaderNodeMath'); hs.operation = 'MULTIPLY_ADD'; hs.inputs[1].default_value = .3; hs.inputs[2].default_value = .7
    L.new(sb.outputs[0], hs.inputs[0]); L.new(sa.outputs[0], seam.inputs[0]); L.new(hs.outputs[0], seam.inputs[1])
    sc2 = N.new('ShaderNodeMath'); sc2.operation = 'MULTIPLY_ADD'; sc2.inputs[1].default_value = .7; sc2.inputs[2].default_value = .3; L.new(seam.outputs[0], sc2.inputs[0])
    paint = N.new('ShaderNodeMixRGB'); paint.blend_type = 'MULTIPLY'; paint.inputs[0].default_value = 1; L.new(tone.outputs[0], paint.inputs[1]); L.new(sc2.outputs[0], paint.inputs[2])
    # grime
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.5; no.inputs['Detail'].default_value = 9
    L.new(tc.outputs['Object'], no.inputs['Vector'])
    r1 = N.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position = .36; r1.color_ramp.elements[1].position = .62
    r1.color_ramp.elements[0].color = (1 - grime,) * 3 + (1,); L.new(no.outputs['Fac'], r1.inputs[0])
    mul = N.new('ShaderNodeMixRGB'); mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
    L.new(paint.outputs[0], mul.inputs[1]); L.new(r1.outputs[0], mul.inputs[2])
    # edge wear from a bevel-normal difference
    bev = N.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value = .035; bev.samples = 6
    geo = N.new('ShaderNodeNewGeometry'); dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
    r2 = N.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .82; r2.color_ramp.elements[1].position = .985
    r2.color_ramp.elements[0].color = (1, 1, 1, 1); r2.color_ramp.elements[1].color = (0, 0, 0, 1)
    L.new(dot.outputs['Value'], r2.inputs[0])
    ws = N.new('ShaderNodeMath'); ws.operation = 'MULTIPLY'; ws.inputs[1].default_value = wear; L.new(r2.outputs[0], ws.inputs[0])
    mx = N.new('ShaderNodeMixRGB'); mx.inputs[2].default_value = (*(c * .35 + Vector((.5, .48, .44))), 1)
    L.new(ws.outputs[0], mx.inputs[0]); L.new(mul.outputs[0], mx.inputs[1]); L.new(mx.outputs[0], b.inputs['Base Color'])
    rr = N.new('ShaderNodeMath'); rr.operation = 'MULTIPLY_ADD'; rr.inputs[1].default_value = -.25; rr.inputs[2].default_value = rough + .15
    L.new(no.outputs['Fac'], rr.inputs[0]); L.new(rr.outputs[0], b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .02
    L.new(seam.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def glow(name, color, strength=8):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color[:3], 1)
    b.inputs['Emission Color'].default_value = (*color[:3], 1); b.inputs['Emission Strength'].default_value = strength
    return m

def glass(name, color=(.05, .25, .35)):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = .06; b.inputs['Metallic'].default_value = .5
    b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = .35
    return m

def _link(o, mat, bevel):
    bpy.context.scene.collection.objects.link(o)
    if mat: o.data.materials.append(mat)
    if bevel:
        bv = o.modifiers.new('b', 'BEVEL'); bv.width = bevel; bv.segments = 2; bv.limit_method = 'ANGLE'
    return o

def mirror(o):
    m = o.modifiers.new('m', 'MIRROR'); m.use_axis[0] = True; m.mirror_object = _origin(); return o
def _origin():
    o = bpy.data.objects.get('_origin')
    if not o: o = bpy.data.objects.new('_origin', None); bpy.context.scene.collection.objects.link(o)
    return o

def loft(sections, mat, bevel=.03, sides=8, power=2.6, sym=False, name='loft'):
    """Hull lofted along Y. sections: [(y, half_width, half_height, x_offset, z_offset)]. power>2 = boxier."""
    bm = bmesh.new(); rings = []
    for s in sections:
        y, w, h = s[:3]; ox = s[3] if len(s) > 3 else 0; oz = s[4] if len(s) > 4 else 0; ring = []
        for i in range(sides):
            a = (i + .5) / sides * math.tau; ca, sa = math.cos(a), math.sin(a)
            k = (abs(ca) ** power + abs(sa) ** power) ** (-1 / power)
            ring.append(bm.verts.new((ox + ca * k * w, y, oz + sa * k * h)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for i in range(sides): bm.faces.new((A[i], A[(i + 1) % sides], B[(i + 1) % sides], B[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = _link(bpy.data.objects.new(name, me), mat, bevel)
    return mirror(o) if sym else o

def plate(points, z, thick, mat, bevel=.025, sym=False, name='plate'):
    """Flat polygon (x,y) extruded upward: wings, armour, fins."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in points])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, thick), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = _link(bpy.data.objects.new(name, me), mat, bevel)
    return mirror(o) if sym else o

def box(loc, dims, mat, bevel=.02, rot=0, sym=False):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free()
    o = _link(bpy.data.objects.new('box', me), mat, bevel); o.location = loc; o.scale = dims; o.rotation_euler[2] = rot
    bpy.context.view_layer.update(); me.transform(o.matrix_world); o.matrix_world = Matrix()
    return mirror(o) if sym else o

def cyl(loc, r, h, mat, axis='Z', r2=None, seg=24, bevel=.015, sym=False):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new('cyl'); R = {'Z': Matrix(), 'Y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y')}[axis]
    bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation(loc) @ R)
    o = _link(bpy.data.objects.new('cyl', me), mat, bevel); return mirror(o) if sym else o

def sphere(loc, r, mat, scale=(1, 1, 1), sym=False):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.transform(Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1))); o = _link(bpy.data.objects.new('s', me), mat, 0); return mirror(o) if sym else o

def tube(points, r, mat, sym=False):
    """Pipe / cable / horn through 3D points; r may be a list for taper."""
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 3
    sp = cu.splines.new('NURBS'); sp.points.add(len(points) - 1); sp.use_endpoint_u = True; sp.order_u = 3
    for i, p in enumerate(points): sp.points[i].co = (*p, 1); sp.points[i].radius = r[i] if isinstance(r, (list, tuple)) else r
    cu.materials.append(mat); o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o)
    return mirror(o) if sym else o

def greeble(region, n, mats, z=None, size=(.04, .16), height=(.03, .09), sym=True, on=None):
    """Scatter small machinery in region (x0,y0,x1,y1). With `on` (a list of objects) pieces rest on the surface."""
    dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene
    for _ in range(n):
        x, y = random.uniform(region[0], region[2]), random.uniform(region[1], region[3]); zz = z
        if zz is None:
            hit, loc, *_r = sc.ray_cast(dg, (x, y, 20), (0, 0, -1))
            if not hit: continue
            zz = loc.z
        a, b2, h = random.uniform(*size), random.uniform(*size), random.uniform(*height); m = random.choice(mats)
        if random.random() < .75: box((x, y, zz + h / 2 - .01), (a, b2, h), m, .008, sym=sym)
        else: cyl((x, y, zz + h / 2 - .01), a / 2, h, m, seg=14, sym=sym)

def engine(x, y, z, r, dark, hot, sym=True, length=.35):
    cyl((x, y, z), r, length, dark, 'Y', r2=r * .72, sym=sym); cyl((x, y - length / 2 - .005, z), r * .74, .03, hot, 'Y', bevel=0, sym=sym)

def render(path, px=768, face='down', roll=0, margin=1.04, samples=None):
    """Render all meshes, framed to their bounds, to a trimmed WebP/PNG. roll = banking angle in degrees."""
    from PIL import Image
    sc = bpy.context.scene; bpy.context.view_layer.update()
    if samples: sc.cycles.samples = samples
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    obs = [o for o in sc.objects if o.type in ('MESH', 'CURVE') and not o.parent]
    for o in obs: o.parent = root
    root.rotation_euler = (0, math.radians(roll), 0); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in obs:
        e = o.evaluated_get(dg); pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
    x0, x1 = min(p.x for p in pts), max(p.x for p in pts); y0, y1 = min(p.y for p in pts), max(p.y for p in pts)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = ((x0 + x1) / 2, (y0 + y1) / 2, 30); sc.camera = co
    if face == 'down': co.rotation_euler[2] = math.pi
    w, h = (x1 - x0) * margin, (y1 - y0) * margin; cam.ortho_scale = max(w, h)
    k = px / max(w, h); sc.render.resolution_x, sc.render.resolution_y = max(8, round(w * k)), max(8, round(h * k))
    # keep the key light screen-upper-left when the camera is flipped
    if face == 'down':
        for o in sc.objects:
            if o.type == 'LIGHT': o.location = (-o.location.x, -o.location.y, o.location.z); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    tmp = path + '.png'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    im = Image.open(tmp).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    im.save(path, quality=92, method=6); os.remove(tmp); return im.size
