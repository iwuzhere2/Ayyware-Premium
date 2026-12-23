"""Portrait renderer in the look of src/ink.js, tuned for faces. Blender/Cycles only supplies data passes (ids, normals, position,
rest-pose coordinates, sun light with real cast shadows, sky light); all drawing (flat gouache, stepped light, hatching, brush
contours, hand-placed accents) happens here in numpy + skia. Used by ink_people.py."""
import bpy, numpy as np, os, math, time, tempfile, cv2, skia, OpenEXR
from mathutils import Matrix, Vector
INK = np.array([0x1a, 0x11, 0x17]) / 255.; PAPER = np.array([0xf3, 0xe6, 0xcb]) / 255.
def hexc(h):
    if not isinstance(h, str): return np.array(h, float)
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): return a + (b - a) * k
# ------------------------------------------------------------------ scene
OBJ = []
class O: pass
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); OBJ.clear()
def mesh(name, v, f, col, kind='cloth', ref=None, smooth=True, sharp=None, sub=0, layer=0, paint=None, line=1., crease=None, solid=0., grp=None, shadow=True, noline=False, cut=None):
    """kind: skin eye cloth metal glass hair glow teeth. grp: objects with the same grp get no line where they meet.
    crease: normal difference that draws an interior line (0 = none). paint(ref, N, P) -> (rgb, subid) per pixel."""
    v = np.asarray(v, float); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], [list(map(int, q)) for q in f]); me.validate(); me.update()
    a = me.attributes.new('ref', 'FLOAT_VECTOR', 'POINT'); r = np.asarray(ref if ref is not None else v, 'f'); a.data.foreach_set('vector', r.ravel())
    if cut is not None: a = me.attributes.new('cut', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(cut, 'f'))
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if smooth and sharp: me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if solid: m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = solid; m.offset = 0
    if sub: m = ob.modifiers.new('u', 'SUBSURF'); m.levels = m.render_levels = sub
    o = O(); o.ob = ob; o.name = name; o.col = hexc(col); o.kind = kind; o.layer = layer; o.paint = paint; o.line = line; o.noline = noline; o.shadow = shadow
    o.crease = crease if crease is not None else {'skin': 0, 'hair': 0, 'eye': 0, 'teeth': 0}.get(kind, .55); OBJ.append(o); ob.pass_index = len(OBJ); o.i = len(OBJ); o.grp = grp or name; return o
def evald(o):
    dg = bpy.context.evaluated_depsgraph_get(); m = o.ob.evaluated_get(dg).to_mesh(); n = len(m.vertices); v = np.empty(n * 3); m.vertices.foreach_get('co', v); m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); return v.reshape(-1, 3), t.reshape(-1, 3)
class Cam:
    def __init__(s, look, height, az=0, el=0, roll=0, fov=17, dist=None):
        """az: camera moves to the sitter's left (+) / right (-); height: metres covered by the frame at the look point"""
        s.look = np.array(look, float); s.fov = fov; d = dist or height / 2 / math.tan(math.radians(fov / 2)); a, e = math.radians(az), math.radians(el)
        s.pos = s.look + d * np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
        q = (Vector(s.look) - Vector(s.pos)).to_track_quat('-Z', 'Y'); s.M = np.array(Matrix.Translation(s.pos) @ q.to_matrix().to_4x4() @ Matrix.Rotation(math.radians(roll), 4, 'Z')); s.I = np.linalg.inv(s.M)
    def project(s, p, W, H):
        p = np.atleast_2d(p); c = np.c_[p, np.ones(len(p))] @ s.I.T; k = H / 2 / math.tan(math.radians(s.fov / 2)); z = -c[:, 2]; return np.stack([W / 2 + c[:, 0] / z * k, H / 2 - c[:, 1] / z * k], 1), z
    right = property(lambda s: s.M[:3, 0]); up = property(lambda s: s.M[:3, 1]); back = property(lambda s: s.M[:3, 2])
def _render(W, H, passes, spp):
    sc = bpy.context.scene; r = sc.render; r.resolution_x = W; r.resolution_y = H; r.resolution_percentage = 100; sc.cycles.samples = spp
    im = r.image_settings
    if hasattr(im, 'media_type'): im.media_type = 'MULTI_LAYER_IMAGE'
    im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '32'; im.exr_codec = 'NONE' if 0 else 'ZIP'
    fn = tempfile.mktemp(suffix='.exr'); r.filepath = fn; r.use_file_extension = False; so = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY); os.dup2(nul, 1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(so, 1); os.close(so); os.close(nul)
    f = OpenEXR.File(fn, separate_channels=True); out = {}
    for pt in f.parts:
        for k, c in pt.channels.items(): out[(pt.header.get('name') or '') + '|' + k] = np.array(c.pixels, 'f')
    os.remove(fn); print('CH', sorted(out), file=__import__('sys').stderr) if os.environ.get('DBG') else 0; return out
def _get(d, name, cs): 
    ks = [next(k for k in d if k.endswith(name + '.' + c)) for c in cs]; return np.stack([d[k] for k in ks], -1) if len(ks) > 1 else d[ks[0]]
def shoot(cam, W, H, key=(-.6, .55, .75), rim=(.8, .35, -.5), spp=20, soft=1.2, layer=0):
    """key / rim: direction to the light in camera space (right, up, towards viewer)."""
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.use_denoising = False; cy.use_adaptive_sampling = False; r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; r.threads_mode = 'FIXED'; r.threads = 4; r.use_persistent_data = False
    cy.max_bounces = 1; cy.diffuse_bounces = 1; cy.transparent_max_bounces = 12
    if 'cam' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['cam'])
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.matrix_world = Matrix(cam.M.tolist()); c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(cam.fov); c.data.clip_start = .05; c.data.clip_end = 200
    vl = sc.view_layers[0]; vl.use_pass_normal = True; vl.use_pass_position = True
    if 'ref' not in vl.aovs: a = vl.aovs.add(); a.name = 'ref'; a.type = 'COLOR'; a = vl.aovs.add(); a.name = 'oid'; a.type = 'VALUE'
    for o in OBJ: o.ob.hide_render = o.layer != layer; o.ob.visible_shadow = o.shadow
    # data pass
    def cutter(nt, sh, out):  # surface is invisible where the vertex field 'cut' is negative
        c = nt.nodes.new('ShaderNodeAttribute'); c.attribute_name = 'cut'; g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = -1e-6; nt.links.new(c.outputs['Fac'], g.inputs[0]); t = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(g.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(sh.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return g.outputs[0]
    m = bpy.data.materials.new('data'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); gv = cutter(nt, em, out)
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'ref'; ao = nt.nodes.new('ShaderNodeOutputAOV'); ao.aov_name = 'ref'; vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; nt.links.new(at.outputs['Vector'], vm.inputs[0]); nt.links.new(gv, vm.inputs['Scale']); nt.links.new(vm.outputs[0], ao.inputs['Color'])
    oi = nt.nodes.new('ShaderNodeObjectInfo'); a2 = nt.nodes.new('ShaderNodeOutputAOV'); a2.aov_name = 'oid'; mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; nt.links.new(oi.outputs['Object Index'], mm.inputs[0]); nt.links.new(gv, mm.inputs[1]); nt.links.new(mm.outputs[0], a2.inputs['Value'])
    vl.material_override = m; cy.pixel_filter_type = 'BOX'; cy.filter_width = .01; d = _render(W, H, None, 1)
    A = dict(id=np.rint(_get(d, 'oid', ['V'] if any(k.endswith('oid.V') for k in d) else ['X'])).astype(int), ref=_get(d, 'ref', 'RGB'), N=_get(d, 'Normal', 'XYZ'), P=_get(d, 'Position', 'XYZ'))
    A['id'][~np.isfinite(A['id'])] = 0
    # light pass
    w = bpy.data.materials.new('white'); w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); di = nt.nodes.new('ShaderNodeBsdfDiffuse'); di.inputs[0].default_value = (1, 1, 1, 1); cutter(nt, di, out); vl.material_override = w
    for l in ('key', 'rim', 'sky'):
        if l not in vl.lightgroups: g = vl.lightgroups.add(); g.name = l
    ls = []
    for n, dr, an in (('key', key, soft), ('rim', rim, 3)):
        dw = cam.M[:3, :3] @ (np.array(dr, float) / np.linalg.norm(dr)); L = bpy.data.lights.new(n, 'SUN'); L.energy = math.pi; L.angle = math.radians(an); q = bpy.data.objects.new(n, L); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = Vector(dw).to_track_quat('Z', 'Y'); q.lightgroup = n; sc.collection.objects.link(q); ls.append(q)
    wd = sc.world or bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.; wo = next((n for n in wd.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or wd.node_tree.nodes.new('ShaderNodeOutputWorld'); wd.node_tree.links.new(bg.outputs[0], wo.inputs[0]); wd.lightgroup = 'sky'; wd.light_settings.distance = .5
    cy.max_bounces = 0; cy.diffuse_bounces = 0; cy.pixel_filter_type = 'BLACKMAN_HARRIS'; cy.filter_width = 1.5; d = _render(W, H, None, spp)
    for l in ('key', 'rim', 'sky'): A[l] = _get(d, 'Combined_' + l, 'R')
    for q in ls: bpy.data.objects.remove(q)
    vl.material_override = None; return A
# ------------------------------------------------------------------ 2D
_rng = {}
def noise(W, H, s, seed=0):
    """smooth value noise 0..1 with feature size s px"""
    r = np.random.default_rng(seed); g = r.random((int(H / s) + 4, int(W / s) + 4)).astype('f'); M = np.float32([[s, 0, -s * r.random()], [0, s, -s * r.random()]]); return np.clip(cv2.warpAffine(g, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), 0, 1)
def spline(p, n=14, closed=False):
    p = np.asarray(p, float)
    if len(p) < 3 and not closed: return np.stack([np.linspace(p[0, i], p[-1, i], n) for i in range(p.shape[1])], 1)
    q = np.r_[p[-1:], p, p[:2]] if closed else np.r_[2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]; out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]; t = np.linspace(0, 1, n, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out + ([] if closed else [p[-1:]]))
class Canvas:
    """skia drawing in pixel units, returned as float RGBA (premultiplied)"""
    def __init__(s, W, H): s.a = np.zeros((H, W, 4), np.uint8); s.S = skia.Surface(s.a, colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kPremul_AlphaType); s.C = s.S.getCanvas(); s.W, s.H = W, H; s.r = np.random.default_rng(7)
    def _p(s, col, a=1): c = hexc(col); return skia.Paint(AntiAlias=True, Color4f=skia.Color4f(float(c[0]), float(c[1]), float(c[2]), float(a)))
    def poly(s, pts, col, a=1, smooth=False, closed=True):
        pts = spline(pts, 10, True) if smooth else np.asarray(pts, float); b = skia.Path(); b.addPoly([skia.Point(float(x), float(y)) for x, y in pts], True); s.C.drawPath(b, s._p(col, a))
    def stroke(s, pts, w, col=INK, a=1, taper=(0, 0), prof=None, rough=.12, smooth=True, n=14):
        """brush stroke: w in px, taper = pointedness of start / end (0..1), prof = width multipliers along the way"""
        p = spline(pts, n) if smooth else np.asarray(pts, float)
        if len(p) < 2: return
        d = np.gradient(p, axis=0); L = np.linalg.norm(d, axis=1); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; u = t / max(t[-1], 1e-6); nn = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(L, 1e-6)[:, None]
        k = np.ones(len(p))
        if prof is not None: k = np.interp(u, np.linspace(0, 1, len(prof)), prof)
        if taper[0]: k *= np.clip(u / (taper[0] + 1e-6), 0, 1) ** .7
        if taper[1]: k *= np.clip((1 - u) / (taper[1] + 1e-6), 0, 1) ** .7
        if rough: g = s.r.random(max(4, int(t[-1] / (w * 3 + 4)) + 3)); k *= 1 - rough + 2 * rough * np.interp(u, np.linspace(0, 1, len(g)), g)
        k = k * w / 2; q = np.r_[p + nn * k[:, None], (p - nn * k[:, None])[::-1]]; b = skia.Path(); b.addPoly([skia.Point(float(x), float(y)) for x, y in q], True); pa = s._p(col, a); s.C.drawPath(b, pa)
        for i, tp in ((0, taper[0]), (-1, taper[1])):
            if not tp: s.C.drawCircle(float(p[i, 0]), float(p[i, 1]), float(k[i]), pa)
    def dot(s, x, y, r, col, a=1, ry=None, rot=0):
        s.C.save(); s.C.translate(float(x), float(y)); s.C.rotate(float(rot)); s.C.drawOval(skia.Rect.MakeLTRB(-r, -(ry or r), r, ry or r), s._p(col, a)); s.C.restore()
    def arr(s): s.S.flushAndSubmit(); return s.a.astype('f') / 255
def over(base, rgba, k=1.): return base * (1 - rgba[..., 3:] * k) + rgba[..., :3] * k
def edges(lab, z=None, zt=None, N=None, nt=None):
    """thin edge map (between pixel and right/lower neighbour)"""
    H, W = lab.shape; e = np.zeros((H, W), bool)
    for ax in (0, 1):
        s0 = (slice(0, -1), slice(None)) if ax == 0 else (slice(None), slice(0, -1)); s1 = (slice(1, None), slice(None)) if ax == 0 else (slice(None), slice(1, None)); d = lab[s0] != lab[s1]
        if z is not None: d = d | (np.abs(z[s0] - z[s1]) > zt[s0])
        if N is not None: d = d | ((np.linalg.norm(N[s0] - N[s1], axis=-1) > nt[s0]) & (nt[s0] > 0))
        e[s0] |= d
    return e
def lines(e, width):
    """draw edge map with a per-pixel width field (px)"""
    if not e.any(): return np.zeros(e.shape, 'f')
    d = cv2.distanceTransform((~e).astype(np.uint8), cv2.DIST_L2, 5); return np.clip(width / 2 - d + .9, 0, 1)
def save(path, rgb, size=(900, 1100), q=93):
    from PIL import Image
    a = cv2.resize(np.clip(rgb, 0, 1).astype('f'), size, interpolation=cv2.INTER_AREA); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=q, method=6) if path.endswith('webp') else Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path)
