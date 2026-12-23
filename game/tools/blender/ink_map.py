"""Sector-map landmarks and terrain props for the inked look. python ink_map.py name...|all|props -> tools/map/glb/<name>.glb
Drawn to sprites / painted into the land by tools/map/build.js. Ground is z=0, the viewer stands at -Y looking down at ~50 degrees, sun from the left.
Big shapes only: a landmark is seen at 56 CSS px."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from inkkit import *
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../map/glb'))
C = dict(blue='#2f62b5', ivory='#f1e4c6', brass='#d8a94c', cyan='#46c2ee', sand='#dfbd84', rust='#b5502c', teal='#2f8f8a', orange='#d9622b', iron='#46424c', soot='#2b2830', melt='#ffd27a', crimson='#b3262b', lac='#352f3a',
  gold='#e3ae3f', bone='#e8dcc0', navy='#2a3d6b', verd='#58b09c', deep='#1f5a55', green='#b6ff8a', violet='#7d4bb8', plum='#43265f', pink='#eab7c4', light='#e3b0ff', red='#d8301f', leaf='#6f9a3c', stone='#a8886c', ox='#7a1c20', dust='#d9b98c', white='#fff6df', steel='#9a9aa2')
_c = {}
def m(n, k='p'):
    if (n, k) not in _c: _c[(n, k)] = {'p': P, 'm': M, 'g': G, 'e': E}[k](k + n, C.get(n, n))
    return _c[(n, k)]
def tr(o, loc=(0, 0, 0), rx=0, ry=0, rz=0, s=1):
    d = math.radians; sc = s if isinstance(s, tuple) else (s, s, s)
    o.data.transform(Matrix.Translation(loc) @ Matrix.Rotation(d(rz), 4, 'Z') @ Matrix.Rotation(d(ry), 4, 'Y') @ Matrix.Rotation(d(rx), 4, 'X') @ Matrix.Diagonal((*sc, 1))); return o
def grp(f, *a, **k):  # run f, then move everything it made
    before = set(bpy.data.objects); f(); return [tr(o, *a, **k) for o in set(bpy.data.objects) - before if o.type in ('MESH', 'CURVE')]
def pl(p, z, t, c, sym=False):  # sym builds a real twin, so groups can still be moved
    if sym: plate([(-x, y) for x, y in p[::-1]], z, t, c, bevel=0)
    return plate(p, z, t, c, bevel=0)
def bx(l, d, c, **k): return box(l, d, c, bevel=0, **k)
def cy(l, r, h, c, r2=None, seg=16, axis='Z'): return cyl(l, r, h, c, axis, r2, seg, 0)
def wall(p, y, t, c): return tr(plate(p, -y - t / 2, t, c, bevel=0), rx=90)  # profile in x,z standing at y
def lathe(prof, c, seg=20, loc=(0, 0, 0), smooth=False, arc=360, start=0):
    bm = bmesh.new(); n = seg if arc == 360 else seg + 1; R = []
    for i in range(n):
        a = math.radians(start + arc * i / seg); R.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    for i in range(seg):
        A, B = R[i], R[(i + 1) % n]
        for j in range(len(prof) - 1):
            try: bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new('l', me); me.materials.append(c); bpy.context.scene.collection.objects.link(o); me.transform(Matrix.Translation(loc)); return o
def rock(loc, r, c, sq=(1, 1, 1), seed=0, sub=2):
    rng = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); pl_ = [(Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized(), rng.uniform(.62, .92)) for _ in range(11)]
    for v in bm.verts:
        for n, d in pl_:
            k = v.co.dot(n)
            if k > d: v.co -= n * (k - d)
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); me.materials.append(c); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); return tr(o, loc, rz=rng.uniform(0, 360), s=(r * sq[0], r * sq[1], r * sq[2]))
def sph(l, r, c, s=(1, 1, 1)): return sphere(l, r, c, s)
def ring(l, R, r, c, seg=28, face=None):
    o = lathe([(R - r, -r), (R + r, -r), (R + r, r), (R - r, r), (R - r, -r)], c, seg); return tr(o, l, rx=90 if face else 0)
FAC = {1: ('orange', 'iron', 'melt'), 2: ('crimson', 'lac', 'gold'), 3: ('verd', 'deep', 'green')}

# ---- landmarks ----
def dart(c, k, h):
    loft([(-1, .3, .18), (-.3, .42, .3), (.5, .26, .2), (1.35, .03, .04)], c, bevel=0, sides=6)
    pl([(.25, .45), (1.35, -.75), (1.3, -1.15), (.25, -.7)], -.06, .14, k, sym=True); pl([(.6, -.02), (1.2, -.72), (1.17, -.95), (.6, -.5)], .08, .06, c, sym=True)
    wall([(0, 0), (.0, .1), (0.1, .1), (.1, 0)], 0, .1, k); cy((0, -1.03, 0), .2, .12, h, axis='Y')
def battle(f=1):
    a, b, h = FAC[f]
    for x, y, z, s in ((0, -.7, 1.5, 1.05), (-1.75, .9, 2.1, .82), (1.75, .9, 2.1, .82)): grp(lambda: dart(m(a), m(b), m(h, 'e')), (x, y, z), rz=180, rx=-14, s=s)
def elite(f=1):
    a, b, h = FAC[f]
    def g():
        loft([(-2.2, .5, .4), (-1.2, .85, .62), (.6, .7, .5), (1.6, .34, .3), (2.5, .05, .08)], m(b), bevel=0, sides=8)
        loft([(-1.9, .4, .3, 0, .5), (-.4, .55, .42, 0, .55), (.9, .3, .2, 0, .42)], m(a), bevel=0, sides=6)
        pl([(.6, .9), (2.3, -.5), (2.7, -1.9), (1.7, -1.35), (.6, -1.5)], -.14, .28, m(a), sym=True); pl([(1.2, -.1), (2.1, -.75), (2.3, -1.4), (1.5, -1.0), (1.2, -1.05)], .14, .1, m(b), sym=True)
        for x in (1.0, -1.0): cy((x, .9, .1), .13, 1.5, m('soot'), axis='Y')
        for x, r in ((0, 0), (.62, 24), (-.62, -24)): tr(wall([(-.09, .0), (-.09, 1.9), (.09, 1.9), (.09, 0)], 0, 1.0, m(a if x else h)), (x, -1.2, .7), ry=r, rx=18)
        sph((0, .6, .62), .24, m(h, 'e'), (1, 1.6, .8)); cy((.45, -2.25, 0), .3, .2, m(h, 'e'), axis='Y'); cy((-.45, -2.25, 0), .3, .2, m(h, 'e'), axis='Y')
    grp(g, (0, 0, 1.5), rz=205, rx=-6)
def event():
    cy((0, 0, .18), 1.05, .36, m('stone'), .85, 8); cy((0, 0, .5), .55, .4, m('ivory'), .42, 8)
    for a in range(3): tube([(.75 * math.cos(a * 2.1 + .5), .75 * math.sin(a * 2.1 + .5), .3), (.0, 0, 2.2)], .08, m('iron'))
    cy((0, 0, 1.6), .16, 2.4, m('iron'), .12, 8)
    def d():
        lathe([(0, .0), (.55, .08), (1.05, .3), (1.42, .66), (1.5, .62), (1.12, .2), (.6, -.06), (0, -.14)], m('ivory'), 24); lathe([(0, .03), (.62, .13)], m('violet'), 20)
        cy((0, 0, .6), .06, 1.2, m('iron'), .05, 6); sph((0, 0, 1.25), .24, m('light', 'e'))
    grp(d, (0, -.15, 2.75), rx=48, rz=-22)
    tube([(.7, .3, 0), (.8, .35, 2), (.9, .35, 4.1)], .05, m('iron')); sph((.9, .35, 4.15), .16, m('red', 'e'))
def market():
    loft([(-1.4, .6, .45), (-.6, .85, .62), (.8, .8, .6), (1.7, .35, .35)], m('rust'), bevel=0, sides=8); [tr(o, (0, 1.15, .75), rz=90) for o in (bpy.context.scene.collection.objects[-1],)]
    for x in (-1.0, .9): cy((x, 1.5, 1.6), .2, 1.2, m('iron'), .26, 10)
    n = 7
    for i in range(n):  # striped awning
        x0, x1 = -1.75 + i * .5, -1.25 + i * .5; tr(plate([(x0, 0), (x1, 0), (x1, 1.5), (x0, 1.5)], 0, .07, m('teal' if i % 2 else 'white'), bevel=0), (0, -1.05, 1.15), rx=27)
        wall([(x0, .85), (x1, .85), (x1, 1.2), (x0, 1.2)], -1.06, .08, m('teal' if i % 2 else 'white'))
    for x in (-1.65, 1.65): cy((x, -1.0, .6), .06, 1.2, m('iron'), seg=6)
    bx((-1.1, -.55, .3), (.7, .6, .6), m('gold')); bx((-.25, -.5, .22), (.6, .5, .44), m('orange')); sph((.55, -.6, .28), .3, m('leaf')); sph((1.05, -.5, .3), .32, m('gold'))
    bx((2.25, -.3, .4), (.8, .8, .8), m('blue')); bx((2.2, -.2, 1.05), (.6, .6, .5), m('gold')); tube([(0, .8, 1.2), (0, .8, 3.1)], .06, m('iron')); sph((0, .8, 3.2), .3, m('melt', 'e'))
def palm(x, y, h, s=1, k=0):
    tube([(x, y, 0), (x + .1, y, h * .5), (x + .28, y, h)], [.1 * s, .075 * s, .06 * s], m('stone'))
    for i in range(6):
        a = i * 1.05 + k; tr(plate([(0, -.05), (.45, -.17), (.95, 0), (.45, .17), (0, .05)], 0, .05, m('leaf'), bevel=0), (x + .28, y, h), ry=20, rz=math.degrees(a), s=s)
def haven():
    lathe([(2.1, 0), (2.05, .22), (1.7, .3), (1.62, .1)], m('ivory'), 28)
    pl([(1.62 * math.cos(i * .2618), 1.62 * math.sin(i * .2618)) for i in range(24)], .05, .06, m('#4fb7b0'))
    lathe([(1.12, 0), (1.12, .35), (1.0, .8), (.7, 1.22), (.36, 1.42), (0, 1.48)], m('ivory'), 12, (.35, .35, .1)); lathe([(.36, 1.44), (.3, 1.7), (0, 1.75)], m('teal'), 12, (.35, .35, .1))
    for i in range(4): tr(wall([(-.2, .15), (-.2, .75), (0, .95), (.2, .75), (.2, .15)], -1.1, .12, m('melt', 'e')), (.35, .35, .1), rz=-60 + i * 42)
    palm(-1.35, -.3, 1.7, 1.15); palm(-.75, -1.1, 1.25, .9, .5); palm(1.7, -.7, 1.4, .95, .2); palm(-1.2, .95, 1.9, 1.1, .8)
def storm():  # a rust-dark salt cloud, striking
    for x, y, z, r, k in ((-1.25, 0, 3.1, .78, 0), (-.5, .25, 3.55, 1.0, 1), (.55, .2, 3.6, 1.05, 0), (1.35, 0, 3.15, .75, 1), (.05, -.45, 3.05, .85, 1), (-.8, -.4, 2.95, .6, 0), (.85, -.45, 2.95, .65, 0)): sph((x, y, z), r, m('#8a5f56' if k else '#6e4a50'), (1, 1, .8))
    b = [(0, 0), (-.62, 1.35), (-.12, 1.35), (-.5, 2.7), (.6, 2.7), (.12, 1.8), (.62, 1.8)]
    tr(wall(b, -.7, .3, m('#ffe25a', 'e')), s=(1.25, 1, 1.12)); tr(wall(b, 0, .25, m('#ffe25a', 'e')), (1.45, -.1, .7), s=(.55, .8, .8)); tr(wall(b, 0, .25, m('#ffe25a', 'e')), (-1.45, -.1, .8), s=(-.5, .8, .75))
    [sph((x, y, .1), r, m('dust'), (1, 1, .7)) for x, y, r in ((-.5, -.8, .34), (.45, -.85, .4), (0, -.4, .4))]
def asteroid():
    k = m('#8d8590'); rock((-.1, 0, 1.7), 1.25, k, (1.1, .9, .85), 3); rock((1.7, .4, 2.5), .62, m('#a79ba0'), seed=5); rock((-1.75, .2, 2.4), .55, m('#a79ba0'), seed=8); rock((1.3, -.8, .5), .5, k, seed=9); rock((-1.35, -.7, .35), .42, k, seed=11); rock((.3, .7, 3.4), .42, k, seed=12)
    for i, (x, y, z, s, r) in enumerate(((.25, -.62, 2.35, 1.35, 20), (.65, -.55, 2.1, .95, 48), (-.05, -.62, 2.5, .85, -12), (-1.7, -.1, 2.75, .7, -25))): tr(rock((0, 0, 0), .26, m('melt', 'e'), (.9, .7, 1.7), 20 + i, 1), (x, y, z), ry=r, s=s)
def derelict():
    def g():
        loft([(-.4, .95, .8), (.6, .9, .75), (1.7, .55, .5), (2.7, .08, .1)], m('#7d8f98'), bevel=0, sides=8); loft([(.5, .3, .25, 0, .72), (1.3, .2, .15, 0, .55)], m('soot'), bevel=0, sides=6)
        for i in range(4): ring((0, -.75 - i * .55, 0), .92 - i * .02, .09, m('bone'), 12, 1)
        bx((0, -1.6, -.75), (.24, 2.6, .2), m('rust')); pl([(.8, .5), (1.9, -.4), (1.75, -.9), (.8, -.3)], -.1, .16, m('#5d6d78'), sym=False)
        pl([(-.93, 1.0), (-.93, .5), (.0, .5), (.0, 1.0)], .76, .05, m('rust'))
    grp(g, (.5, .1, .55), rx=24, rz=62); rock((-1.9, -.9, .1), .4, m('stone'), seed=3); bx((1.5, -1.3, .1), (.8, .5, .2), m('#7d8f98'), rot=.5)
    tube([(-.7, -1.2, 0), (-.8, -1.3, .8)], .06, m('iron')); lathe([(.5, 0), (.62, .5), (.4, .5)], m('iron'), 12, (-1.7, .8, 0))
def bounty():
    def t():
        lathe([(1.28, -.12), (1.72, -.12), (1.72, .12), (1.28, .12), (1.28, -.12)], m('red'), 32); lathe([(.72, -.08), (.96, -.08), (.96, .08), (.72, .08), (.72, -.08)], m('white'), 26)
        for a in range(4): tr(bx((1.55, 0, 0), (1.05, .24, .3), m('red')), rz=a * 90)
    grp(t, (0, .45, 2.05), rx=78); tr(wall([(-.5, 0), (-.2, .5), (.2, .5), (.5, 0)], .45, .6, m('iron')))
    grp(lambda: dart(m('lac'), m('gold'), m('melt', 'e')), (0, -.25, 2.05), rz=200, rx=-38, s=.95)
def shrine():
    for i, (r, c) in enumerate(((1.9, 'stone'), (1.45, 'bone'), (1.0, 'stone'))): cy((0, 0, .13 + i * .25), r, .26, m(c), r * .96, 10)
    for i in range(6):
        a = i * 60 + 30; o = wall([(-.26, 0), (-.34, 1.4), (-.1, 2.7), (.1, 2.7), (.34, 1.4), (.26, 0)], 0, .2, m('plum')); tr(o, rx=-10); tr(o, (0, 0, .3), rx=0); tr(o, (1.42 * math.sin(math.radians(a)), -1.42 * math.cos(math.radians(a)), 0), rz=a, s=(1, 1, .55 if a in (30, 330) else 1))
    sph((0, 0, 2.0), .62, m('light', 'e')); ring((0, 0, 2.0), .95, .05, m('gold')); cy((0, 0, .9), .22, .3, m('gold'), .1, 8)
def vault():
    loft([(-1.0, 1.75, 1.2), (1.3, 1.5, 1.05)], m('stone'), bevel=0, sides=4, power=9); tr(bpy.context.scene.collection.objects[-1], (0, 0, 1.15), rz=0)
    bx((0, .1, 2.45), (3.0, 2.0, .3), m('#8a6b54')); bx((-1.85, .1, .6), (.6, 1.9, 1.2), m('#8a6b54')); bx((1.85, .1, .6), (.6, 1.9, 1.2), m('#8a6b54'))
    def d():
        cy((0, 0, 0), 1.12, .3, m('iron'), seg=20); cy((0, 0, .15), .9, .3, m('brass'), seg=20)
        for a in range(4): tr(bx((0, 0, .36), (1.3, .2, .16), m('iron')), rz=a * 45)
        cy((0, 0, .45), .3, .2, m('melt', 'e'), seg=12)
    grp(d, (0, -1.28, 1.25), rx=72); pl([(-1.1, -2.2), (1.1, -2.2), (1.3, -1), (-1.3, -1)], 0, .16, m('bone'))
def rift():
    o = [(0, -.1), (-.5, .9), (-.28, 1.35), (-.85, 2.0), (-.38, 2.65), (-.5, 3.3), (.15, 4.5), (.3, 3.5), (.72, 2.9), (.4, 2.2), (.85, 1.5), (.38, 1.0)]; tr(wall(o, .1, .3, m('violet')), s=(1.35, 1, 1)); cx = lambda p, k: ((p[0]) * k, (p[1] - 2.1) * k * 1.04 + 2.1)
    tr(wall([cx(p, .74) for p in o], -.12, .3, m('light', 'e')), s=(1.35, 1, 1)); tr(wall([cx(p, .36) for p in o], -.32, .2, m('plum')), s=(1.4, 1, 1))
    for i, (x, y, z, r) in enumerate(((-1.6, -.2, 1.0, .42), (1.65, 0, 1.7, .5), (-1.45, .3, 3.0, .34), (1.4, -.6, .5, .36), (1.35, .2, 3.4, .28), (-.9, -.9, .3, .35))): rock((x, y, z), r, m('#8b6a9a'), seed=i + 30)
    lathe([(0, .05), (1.4, .02)], m('plum'), 14)
def convoy():
    def h(c):
        loft([(-.9, .5, .3), (.9, .5, .3)], m('navy'), bevel=0, sides=8, power=5); bx((0, -.3, .5), (.95, .95, .6), m(c)); bx((0, .62, .42), (.7, .4, .4), m('ivory')); bx((0, .85, .45), (.5, .06, .16), m('cyan', 'e')); cy((0, -.95, 0), .28, .14, m('melt', 'e'), axis='Y')
        pl([(.45, .2), (.85, -.1), (.85, -.7), (.45, -.7)], -.08, .14, m('gold'), sym=True)
    for i, (x, y, z, c) in enumerate(((-2.0, -1.0, .7, 'ivory'), (-.1, 0, 1.15, 'gold'), (1.75, 1.0, 1.6, 'ivory'))): grp(lambda: h(c), (x, y, z), rz=116, s=1.15)
def warden(f=1):
    a, b, h = FAC[f]
    for s in (1, -1):
        cy((s * 2.6, .3, 1.5), .72, 3.0, m('stone'), .5, 6); cy((s * 2.6, .3, 3.15), .66, .4, m(b), .66, 6); cy((s * 2.6, .3, 3.6), .34, .5, m(h, 'e'), .1, 6)
    def g():
        pl([(-2.1, .3), (-1.6, -.75), (1.6, -.75), (2.1, .3), (1.2, 1.1), (-1.2, 1.1)], -.4, .9, m(a)); pl([(-1.2, .5), (-.9, -.4), (.9, -.4), (1.2, .5), (.6, .95), (-.6, .95)], .5, .5, m(b))
        for x in (-1.45, -.5, .5, 1.45): cy((x, -.95, .05), .17, .9, m('soot'), axis='Y', seg=10)
        for x in (-.95, 0, .95): pl([(x - .3, -.85), (x, -1.15), (x + .3, -.85)], -.55, .3, m(b))
        sph((0, -.1, 1.05), .34, m(h, 'e')); wall([(-.08, 1), (-.4, 2.1), (.4, 2.1), (.08, 1)], .5, .16, m(h))
    grp(g, (0, -.1, 1.35))
def arena():
    lathe([(2.3, 0), (2.42, .95), (2.2, .95), (2.05, .66), (1.86, .66), (1.7, .38), (1.52, .38), (1.36, .1)], m('sand'), 26); lathe([(0, .06), (1.4, .06)], m('white'), 26)
    lathe([(2.2, .97), (2.44, .97)], m('red'), 26)
    for i in range(6):
        a = math.radians(i * 60); x, y = 2.32 * math.cos(a), 2.32 * math.sin(a); cy((x, y, 1.3), .07, 1.7, m('iron'), seg=6); pl([(x, y - .04), (x + .75, y - .04), (x + .55, y + .04), (x, y + .04)], 1.55, .62, m('red' if i % 2 else 'gold'))
    grp(lambda: dart(m('orange'), m('iron'), m('melt', 'e')), (-.55, .1, .5), rz=-80, s=.42); grp(lambda: dart(m('blue'), m('ivory'), m('cyan', 'e')), (.55, -.1, .5), rz=100, s=.42)
def observatory():
    rock((0, .2, .1), 1.9, m('stone'), (1.15, .9, .55), 4); cy((0, 0, 1.2), 1.12, .8, m('ivory'), 1.05, 14); cy((0, 0, 1.62), 1.2, .14, m('navy'), seg=14)
    lathe([(1.08, 0), (1.02, .42), (.76, .8), (.4, 1.02), (0, 1.1)], m('blue'), 14, (0, 0, 1.68))
    def t(): cy((0, 0, .9), .26, 2.2, m('gold'), .36, 12); cy((0, 0, 2.05), .42, .2, m('ivory'), seg=12); cy((0, 0, 2.17), .3, .06, m('cyan', 'e'), seg=12)
    grp(t, (0, -.1, 1.9), rx=26, ry=-42); bx((0, -1.05, 1.1), (.36, .2, .6), m('melt', 'e')); tr(wall([(-.5, 0), (.5, 0), (.3, .8), (-.3, .8)], -1.35, .9, m('bone')))
def mine_(r):
    sph((0, 0, 0), r, m('iron'))
    for v in [(1, 0, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (.6, -.6, .55), (-.6, -.6, .55), (.62, -.5, -.6), (-.62, -.5, -.6), (.6, .5, .6), (-.6, .5, .6)]:
        q = Vector(v).normalized(); o = cy((0, 0, r * 1.15), r * .2, r * .55, m('steel'), 0.01, 6); o.data.transform(Vector((0, 0, 1)).rotation_difference(q).to_matrix().to_4x4())
    sph((0, -r * .62, r * .55), r * .36, m('red', 'e'))
def minefield():
    for x, y, z, r in ((-.1, -.3, 1.15, .85), (-1.7, .5, 1.5, .55), (1.65, .3, 1.7, .62), (1.25, -1.2, .55, .42), (-1.35, -1.15, .5, .38)): grp(lambda: mine_(r), (x, y, z), rz=x * 17)
    lathe([(1.0, .02), (.7, .25), (.4, .02)], m('stone'), 12, (.1, .9, 0))
def siege():
    def g():
        loft([(-2.0, .5, .5, 0, .2), (-1.2, .95, .8), (.4, 1.0, .85), (1.6, .6, .55, 0, .1), (2.4, .1, .15, 0, .3)], m('#c9a06a'), bevel=0, sides=10); loft([(-1.6, .55, .3, 0, .7), (.2, .72, .35, 0, .8), (1.2, .4, .2, 0, .62)], m('teal'), bevel=0, sides=8)
        for i, y in enumerate((-1.0, .1, 1.0)): cy((.95, y, .1), .2, .1, m('melt', 'e'), axis='X', seg=8); cy((-.95, y, .1), .2, .1, m('melt', 'e'), axis='X', seg=8)
    grp(g, (0, 0, 1.15), rz=68)
    for x, h, w in ((-.75, 2.5, 1.0), (.65, 2.9, 1.15)):
        cy((x, .1, 1.6 + h / 2 - .1), .07, h, m('rust'), seg=6); wall([(x + .06, 2.0), (x + w, 2.15), (x + w * .72, 1.6 + h * .62), (x + .06, 1.5 + h)], .1, .08, m('teal' if x > 0 else 'white')); wall([(x - .06, 2.0), (x - w * .55, 2.2), (x - .06, 1.3 + h)], .1, .08, m('orange'))
    for i, (x, z) in enumerate(((-2.2, 3.3), (2.3, 2.9))): grp(lambda: dart(m('red'), m('iron'), m('melt', 'e')), (x, -.4, z), rz=(-65, 75)[i], rx=-20, s=.5)
def boss1():
    n = 7
    for i in range(n):  # crown of furnace towers
        a = math.radians(200 + 140 * i / (n - 1) + 0); a = math.radians(-20 + 220 * i / (n - 1)); x, y = 1.75 * math.cos(a), 1.35 * math.sin(a); h = 2.2 + 1.5 * math.sin(math.radians(180 * i / (n - 1)))
        cy((x, y, h / 2 + .5), .42, h, m('orange' if i % 2 == 0 else 'iron'), .26, 6); tr(cy((0, 0, 0), .3, .7, m('iron'), .02, 6), (x * 1.03, y * 1.03, h + .85)) if i % 2 == 0 else cy((x, y, h + .55), .2, .1, m('melt', 'e'), seg=8)
        cy((x, y, h * .62 + .5), .43, .16, m('ivory'), seg=6)
    lathe([(0, .1), (1.9, .1), (2.2, .6), (2.05, 1.15), (1.5, 1.3), (0, 1.35)], m('orange'), 14); lathe([(2.02, .45), (2.26, .55), (2.26, .75), (2.05, .85)], m('iron'), 14)
    wall([(-.95, .3), (-1.05, .95), (.0, 1.3), (1.05, .95), (.95, .3), (0, .1)], -2.1, .3, m('iron')); wall([(-.75, .4), (-.8, .85), (0, 1.1), (.8, .85), (.75, .4), (0, .25)], -2.28, .1, m('melt', 'e'))
    for x in (-.45, 0, .45): bx((x, -2.36, .68), (.13, .08, .9), m('soot'))
    cy((0, -.1, 1.6), .75, .5, m('ivory'), .6, 12); cy((0, -.1, 1.9), .45, .14, m('melt', 'e'), seg=12)
    for s in (1, -1): tr(plate([(0, 0), (.75, -.1), (1.15, -.9), (.95, -2.1), (.72, -1.1), (.2, -.75)], 0, .42, m('iron'), bevel=0), (s * 1.75, -.35, .5), s=(s, 1, 1))
def boss2():
    def s():
        for i in range(16): tr(pl([(-.24, 1.35), (0, 2.75 if i % 2 == 0 else 2.15), (.24, 1.35)], -.1, .2, m('gold' if i % 2 == 0 else 'crimson')), rz=i * 22.5)
        lathe([(0, -.15), (1.5, -.15), (1.5, .2), (1.2, .3), (0, .3)], m('crimson'), 24); lathe([(.95, .31), (1.15, .31)], m('gold'), 24); lathe([(0, .5), (.6, .32)], m('melt', 'e'), 16)
    grp(s, (0, .55, 2.75), rx=62)
    def h():
        loft([(-1.5, .55, .5), (-.4, .72, .6), (1.2, .4, .4), (2.2, .16, .18), (3.4, .02, .03)], m('lac'), bevel=0, sides=6); loft([(-1.2, .3, .2, 0, .5), (1.0, .2, .12, 0, .38)], m('gold'), bevel=0, sides=4)
        pl([(.5, .2), (2.2, -1.0), (2.35, -1.7), (.5, -1.1)], -.12, .24, m('crimson'), sym=True); pl([(.9, -.35), (2.0, -1.15), (2.05, -1.4), (.9, -.85)], .12, .08, m('gold'), sym=True)
    grp(h, (0, -.2, 1.15), rz=180)
def boss3():
    sph((0, 0, 2.0), 1.45, m('bone'), (1, 1, .95)); 
    def e(): lathe([(0, .25), (.55, .2), (.95, .0), (1.12, -.3)], m('deep'), 20); lathe([(0, .42), (.62, .22)], m('green', 'e'), 18); pl([(0, -.55), (.2, 0), (0, .55), (-.2, 0)], .36, .1, m('soot'))
    grp(e, (0, -.98, 2.62), rx=46, s=1.28)
    for i in range(9):
        a = math.radians(i * 40 + 10); c, s = math.cos(a), math.sin(a); L = 2.7 + .4 * (i % 3); tube([(c * .7, s * .7, .9), (c * 1.7, s * 1.5, 1.9 + .3 * (i % 2)), (c * 2.3, s * 2.0, .8), (c * L, s * L * .9, -.1)], [.42, .34, .24, .1], m('verd' if i % 2 else 'deep'))
    for i in range(7):
        a = math.radians(-10 + i * 33.3); c, s = math.cos(a), math.sin(a); tube([(c * 1.2, .4 + s * .5, 2.6), (c * 1.9, .5 + s * .6, 3.5), (c * 1.7, .5 + s * .6, 4.6 - abs(i - 3) * .25)], [.24, .17, .03], m('bone' if i % 2 else 'verd'))
def hunter():
    def g():
        loft([(-1.4, .32, .25), (-.4, .55, .42), (.7, .34, .3), (1.5, .16, .14, 0, -.1), (2.1, .02, .03, 0, -.35)], m('soot'), bevel=0, sides=6); loft([(-.8, .2, .15, 0, .36), (.7, .16, .1, 0, .3)], m('ox'), bevel=0, sides=4)
        for i, (r, l) in enumerate(((58, 2.6), (84, 2.9), (110, 2.5), (134, 1.8))):
            for s in (1, -1): tr(pl([(0, -.2), (l * .55, -.32), (l, .06), (l * .5, .22), (0, .2)], 0, .12, m('ox' if i % 2 else 'soot')), (s * .3, .25 - i * .28, .05 - i * .03), ry=-8, rz=(90 - r) if s > 0 else 180 - (90 - r), s=1)
        pl([(-.5, -1.2), (-.7, -2.3), (0, -1.9), (.7, -2.3), (.5, -1.2)], -.05, .12, m('ox')); sph((.2, .95, .22), .12, m('red', 'e')); sph((-.2, .95, .22), .12, m('red', 'e')); [cy((s * .35, -1.42, 0), .17, .12, m('red', 'e'), axis='Y') for s in (1, -1)]
        for s in (1, -1): sph((s * .75, .1, .16), .17, m('bone'))
    grp(g, (0, 0, 0), rz=180, rx=-10); [tr(o, (0, 0, 1.8)) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE')]
def unknown():
    rng = random.Random(4)
    for i in range(15):
        a = i * 2.4; r = 1.9 * math.sqrt(i / 15); z = .55 + 1.15 * (1 - r / 1.9) + rng.uniform(-.1, .2); sph((r * math.cos(a) * 1.15, r * math.sin(a) * .75, z), .62 + rng.uniform(0, .3), m(('dust', '#e6cfa6', '#cda677')[i % 3]))
    for i in range(3): sph((-2.3 + i * 2.35, -1.0 + (i % 2) * .2, .28), .36, m('#e6cfa6'))

# ---- props painted into the land ----
def pr_ribs():
    for i in range(7): s = 1 - abs(i - 2.5) * .13; [tube([(x * .2 * s, i * .62, -.1), (x * 1.35 * s, i * .62, .9 * s), (x * 1.15 * s, i * .62 + .05, 2.0 * s), (x * .4 * s, i * .62 + .1, 2.7 * s)], [.17, .15, .11, .05], m('bone')) for x in (1, -1)]
    bx((0, 1.9, .05), (.4, 4.6, .3), m('rust'))
def pr_engine(): grp(lambda: (lathe([(.55, 1.5), (.6, .9), (.85, .3), (1.3, -.7), (1.15, -.7), (.7, .2), (0, .3)], m('#8c8078'), 16), ring((0, 0, .9), .75, .1, m('rust'), 16), cy((0, 0, 1.8), .5, .7, m('iron'), .35, 8)), (0, 0, .85), rx=62, rz=30)
def pr_colossus():  # a toppled Throne head, half buried
    def g(): loft([(-1.2, .85, .7), (0, 1.0, .95), (1.0, .8, .85), (1.35, .4, .45)], m('bone'), bevel=0, sides=8, power=3.4); bx((0, .15, .95), (1.5, .34, .3), m('#c9b795')); bx((0, -.35, 1.0), (.34, .8, .36), m('#c9b795')); [bx((s * .42, -.12, .88), (.42, .2, .1), m('soot')) for s in (1, -1)]; bx((0, -.85, .8), (.8, .1, .16), m('#8d7a60')); ring((0, 1.2, 0), 1.25, .14, m('gold'), 16, 1)
    grp(g, (0, 0, .5), rx=38, rz=24)
def pr_wreck():
    def g(): loft([(-2.4, .5, .4), (-1, 1.0, .7), (.8, .9, .7), (2.4, .2, .2)], m('#7f7a86'), bevel=0, sides=8); [ring((0, y, 0), .98, .06, m('iron'), 10, 1) for y in (-.6, .3)]; pl([(.7, .2), (2.6, -.8), (2.5, -1.5), (.7, -.8)], 0, .16, m('#6b6672'), sym=True); wall([(-.08, .5), (-.08, 1.8), (.08, 1.8), (.08, .5)], -1.6, .9, m('rust'))
    grp(g, (0, 0, .25), rx=9, ry=22, rz=50)
def pr_mast(): cy((0, 0, 1.6), .1, 3.4, m('iron'), .05, 6); bx((0, 0, 2.6), (1.0, .08, .08), m('iron')); bx((0, 0, 2.1), (.7, .08, .08), m('iron')); cy((0, 0, .1), .4, .3, m('stone'), .3, 6); sph((0, 0, 3.35), .13, m('red', 'e'))
def pr_stack():  # Corvane smokestacks
    for x, y, h, r in ((-.6, .2, 3.2, .38), (.4, .5, 4.0, .42), (.9, -.4, 2.2, .34)): cy((x, y, h / 2), r * 1.2, h, m('iron'), r * .8, 8); cy((x, y, h * .8), r * 1.02, .3, m('orange'), r, 8); cy((x, y, h + .02), r * .62, .1, m('melt', 'e'), seg=8)
    bx((0, 0, .35), (2.6, 1.8, .7), m('orange')); bx((0, -.92, .3), (1.6, .1, .3), m('melt', 'e'))
def pr_pylon(): [tr(wall([(-.3, 0), (-.12, 3.4), (.12, 3.4), (.3, 0)], 0, .3, m('lac')), (s * .8, 0, 0), ry=s * -9) for s in (1, -1)]; bx((0, 0, 2.4), (1.3, .22, .22), m('crimson')); ring((0, 0, 3.3), .55, .1, m('gold'), 14, 1)
def pr_obelisk(): wall([(-.4, 0), (-.28, 3.2), (0, 3.7), (.28, 3.2), (.4, 0)], 0, .5, m('lac')); bx((0, -.27, 2.2), (.2, .06, .9), m('gold')); cy((0, 0, .1), .8, .25, m('crimson'), .7, 4)
def pr_spire():
    for i, (x, y, h) in enumerate(((0, 0, 5.0), (.8, .3, 3.4), (-.7, .2, 3.0), (.4, -.6, 2.0), (-.5, -.5, 1.5))): tube([(x * .7, y * .7, -.2), (x * 1.15, y * 1.1, h * .45), (x * .9 + .2 * (i % 2), y, h)], [.42 - i * .04, .27 - i * .02, .03], m('bone' if i % 2 == 0 else 'verd')); sph((x * 1.05, y - .28 + i * .02, h * .5), .13, m('green', 'e'))
def pr_root():
    tube([(-3, .4, -.2), (-1.6, .1, .55), (-.2, -.3, .15), (1.1, .2, .6), (2.4, -.1, .2), (3.4, .3, -.3)], [.16, .34, .4, .36, .26, .1], m('verd')); tube([(-.8, 0, .2), (-.4, .9, .6), (.4, 1.7, .1), (.9, 2.4, -.2)], [.26, .24, .18, .08], m('deep')); tube([(1.1, .1, .4), (1.4, -.8, .5), (1.1, -1.7, -.1)], [.24, .18, .06], m('deep')); [sph((x, y, z), .17, m('green', 'e')) for x, y, z in ((-1.5, -.1, .8), (1.0, 0, .9))]
def pr_eye(): cy((0, 0, .1), 1.2, .5, m('verd'), .9, 9); lathe([(0, .62), (.5, .55), (.85, .32)], m('bone'), 14); lathe([(0, .7), (.36, .6)], m('green', 'e'), 10); [tube([(math.cos(a) * .9, math.sin(a) * .9, .2), (math.cos(a) * 1.7, math.sin(a) * 1.7, .5), (math.cos(a) * 2.3, math.sin(a) * 2.3, -.1)], [.22, .16, .05], m('deep')) for a in (0.3, 1.4, 2.6, 3.9, 5.2)]
def pr_salt(): [tr(rock((0, 0, 0), 1, m(c), (.4, .4, 1.2), i, 1), (x, y, .5 * s), ry=r, s=s) for i, (x, y, s, r, c) in enumerate(((0, 0, 1.3, 6, '#ffffff'), (.7, -.1, .9, 28, '#dff0ea'), (-.6, 0, .85, -24, '#dff0ea'), (.25, -.5, .6, 14, '#ffffff')))]
def pr_column():  # basalt columns
    rng = random.Random(3)
    for i in range(12): a = i * 2.4; r = .42 * math.sqrt(i) * .95; h = 2.4 - r * .9 + rng.uniform(-.4, .5); cy((r * math.cos(a), r * math.sin(a), h / 2), .33, h, m('#5a4c58' if i % 3 else '#6c5b63'), .33, 6)
def pr_glass(): [tr(rock((0, 0, 0), 1, m(c, k), (.34, .2, 1.2), i + 40, 1), (x, y, .5 * s), ry=r, s=s) for i, (x, y, s, r, c, k) in enumerate(((0, 0, 1.5, -12, '#e9824a', 'g'), (.7, .1, 1.1, 24, '#c84a2c', 'g'), (-.7, -.1, .8, -34, '#f3b06a', 'g')))]
def pr_cactus(): [tube([(x, y, 0), (x * 1.2, y, h * .6), (x * 1.25, y, h)], [.16, .2, .12], m('#6f8a5a')) for x, y, h in ((0, 0, 1.5), (.35, .1, .9), (-.35, -.05, .75))]
def pr_rock(): [rock((x, y, r * .45), r, m('#b0683f'), (1, 1, .9), i) for i, (x, y, r) in enumerate(((0, 0, 1), (1.2, -.3, .55), (-.9, -.6, .45)))]
def pr_rockg(): [rock((x, y, r * .45), r, m('#6b5a66'), (1, 1, .9), i) for i, (x, y, r) in enumerate(((0, 0, 1), (1.2, -.3, .55), (-.9, -.6, .45)))]
LAND = ['battle', 'elite', 'event', 'market', 'haven', 'storm', 'asteroid', 'derelict', 'bounty', 'shrine', 'vault', 'rift', 'convoy', 'warden', 'arena', 'observatory', 'minefield', 'siege', 'boss1', 'boss2', 'boss3', 'hunter', 'unknown']
VAR = [k + str(i) for k in ('battle', 'elite', 'warden') for i in (1, 2, 3)]
PROPS = [k for k in list(globals()) if k.startswith('pr_')]
if __name__ == '__main__':
    a = sys.argv[1:]; names = [n for n in LAND if n not in ('battle', 'elite', 'warden')] + VAR + PROPS if 'all' in a else PROPS if 'props' in a else a
    for n in names:
        reset(); _c.clear()
        if n in VAR: globals()[n[:-1]](int(n[-1]))
        else: globals()[n]()
        export(n, 14000, os.path.join(OUT, n + '.glb'))
