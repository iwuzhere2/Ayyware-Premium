"""Props for src/world.js. `python ink_world.py name...|all` -> assets/models/prop_<name>.glb
Units are world units (a fighter is ~6.5 across), z = 0 is the ground line, parts below it are buried. The camera looks almost
straight down, so shapes must read in plan and by their cast shadow. Material names are paint SLOTS: the biome picks the colours.
Prefix p_ paint, e_ glowing. Normals are rebuilt at load (creases > 27 deg get an ink line), so none are exported."""
import sys, os, math, random
import bpy
from math import sin, cos, pi, hypot
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/models'))
V, F = [], []                      # vertices, (indices, slot)
R = random.Random(1)
def u(a, b): return R.uniform(a, b)
def add(vs, fs, mat, T=None):
    o = len(V); V.extend([T(p) if T else p for p in vs]); F.extend([([o + i for i in f], mat) for f in fs])
def xf(loc=(0, 0, 0), rz=0, rx=0, ry=0, s=1):
    a, b, c, d, e, f = cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz); s3 = s if isinstance(s, tuple) else (s,) * 3
    def T(p):
        x, y, z = p[0] * s3[0], p[1] * s3[1], p[2] * s3[2]; y, z = y * a - z * b, y * b + z * a; x, z = x * c + z * d, -x * d + z * c; x, y = x * e - y * f, x * f + y * e
        return (x + loc[0], y + loc[1], z + loc[2])
    return T
def comp(*ts):
    def T(p):
        for t in ts: p = t(p)
        return p
    return T
def rings(rs, mat, T=None, cap=True, bot=False, close=True):
    """Skin a list of rings (each a list of 3D points). mat may be a list, one slot per band; the last slot also caps the top."""
    n = len(rs[0]); m = mat if isinstance(mat, list) else [mat] * len(rs)
    for k in range(len(rs) - 1):
        a, b = rs[k], rs[k + 1]; q = range(n if close else n - 1); add(a + b, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in q], m[min(k, len(m) - 1)], T)
    if cap: add(rs[-1], [list(range(n))], m[-1], T)
    if bot: add(rs[0], [list(range(n))[::-1]], m[0], T)
def circ(r, z, n=16, ry=None, x=0, y=0, a0=0): return [(x + r * cos(a0 + 2 * pi * i / n), y + (ry or r) * sin(a0 + 2 * pi * i / n), z) for i in range(n)]
def lathe(prof, mat, n=16, T=None, cap=True, a0=0): rings([circ(max(r, .001), z, n, a0=a0) for r, z in prof], mat, T, cap)
def box(x, y, z0, w, d, h, mat, rz=0, taper=1, T=None, top=None):
    p = lambda k, z: [(k * a * w / 2, k * b * d / 2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; t = xf((x, y, z0), rz)
    rings([p(1, 0), p(taper, h)], [mat, top or mat], comp(t, T) if T else t)
def prism(pts, z0, z1, mat, T=None, top=None, taper=1):
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    rings([[(p[0], p[1], z0) for p in pts], [(cx + (p[0] - cx) * taper, cy + (p[1] - cy) * taper, z1) for p in pts]], [mat, top or mat], T)
def tube(pts, rad, mat, n=6, T=None, flat=1, cap=True):
    """Pipe through points; rad is a number or list. flat < 1 squashes the section along its binormal."""
    from mathutils import Vector
    P = [Vector(p) for p in pts]; r = rad if isinstance(rad, (list, tuple)) else [rad] * len(P); rs = []; up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = (prev - t * prev.dot(t)) if prev else (up.cross(t) if abs(t.dot(up)) < .95 else Vector((1, 0, 0)).cross(t))
        a.normalize(); prev = a; b = t.cross(a); rs.append([tuple(p + (a * cos(2 * pi * k / n) + b * sin(2 * pi * k / n) * flat) * r[i]) for k in range(n)])
    rings(rs, mat, T, cap, bot=cap)
def arc(c, r, a0, a1, n, plane='xz', ry=None):
    o = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; p, q = r * cos(a), (ry or r) * sin(a); o.append((c[0] + p, c[1], c[2] + q) if plane == 'xz' else (c[0], c[1] + p, c[2] + q) if plane == 'yz' else (c[0] + p, c[1] + q, c[2]))
    return o
def ball(c, r, mat, n=14, m=8, s=(1, 1, 1), T=None): rings([[(c[0] + s[0] * r * sin(pi * j / m) * cos(2 * pi * i / n), c[1] + s[1] * r * sin(pi * j / m) * sin(2 * pi * i / n), c[2] - s[2] * r * cos(pi * j / m)) for i in range(n)] for j in [.02] + list(range(1, m)) + [m - .02]], mat, T)
def outline(n, r, rough, asp=1, lobes=3):
    ph = [u(0, 6.28) for _ in range(6)]; o = []
    for i in range(n):
        a = 2 * pi * i / n; k = 1 + rough * (.6 * sin(a * lobes + ph[0]) + .45 * sin(a * (lobes + 2) + ph[1]) + .35 * sin(a * 7 + ph[2])) + u(-.5, .5) * rough * .7; o.append((r * k * cos(a), r * k * sin(a) * asp))
    return o
def cliff(pts, prof, mats, T=None, jag=.25, c=(0, 0)):
    """Banded rock: prof = [(inset, z), ...]; each band gets its own slot. Vertical flutes stay aligned from band to band."""
    n = len(pts); fl = [u(-1, 1) for _ in pts]; rs = []
    for ins, z in prof:
        q = []
        for i, p in enumerate(pts):
            d = hypot(p[0] - c[0], p[1] - c[1]) or 1; k = max(.04, (d - ins + fl[i] * jag) / d); q.append((c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, z + (u(-.12, .12) if ins else 0)))
        rs.append(q)
    rings(rs, mats, T)

# ---------------------------------------------------------------- rock
def boulder():
    p = outline(8, 2.4, .16); cliff(p, [(-.5, -1.2), (0, .5), (.25, 1.2), (1.1, 1.9)], ['rock3', 'rock', 'rock2'], jag=.2); q = outline(6, 1.1, .15); cliff(q, [(-.2, -.8), (0, .4), (.4, .8)], ['rock', 'rock2'], xf((2.7, -1.6, 0)), .1)
def needle():
    h, z, r, x = 15, -2, 3.8, 0; p = outline(9, 1, .13); rs, m = [], []; k = 0
    while z < h:
        t = max(0, z / h); rr = r * (1 - t) ** .8 + .55; x = t * t * 2.2
        for g in ((1.0, 0), (.93, u(1.5, 2.2)), (.80, .12)): z += g[1]; rs.append([(x + q[0] * rr * g[0], q[1] * rr * g[0] + t * 1.2, z) for q in p]); m.append(['rock', 'rock2', 'rock3', 'rock'][k % 4] if g[0] == 1 else 'rock2')
        k += 1
    rings(rs, m + ['rock2'])
    cliff(outline(8, 2.2, .15), [(-1, -1.5), (0, 2.2), (.3, 3.4), (1, 4)], ['rock3', 'rock', 'rock2'], xf((-3.2, -1.5, 0)))
def _mesa(n, r, asp, lay, seedcol=0):
    p = outline(n, r, .13, asp); prof, m, z, ins = [(-3.4, -2.5), (-.6, 1.2)], ['rock2'], 1.2, 0; k = seedcol
    for h, st in lay: prof += [(ins, z), (ins + .25, z + h), (ins + st, z + h + .15)]; m += ['rock2', ['rock', 'rock3', 'rock'][k % 3], 'rock2']; z += h + .15; ins += st; k += 1
    cliff(p, prof, m[:len(prof) - 1] + ['rock2'], jag=.75); return p, z, ins
def mesa_a():
    p, z, i = _mesa(30, 12.5, .72, [(3, 1.1), (2.2, 1.6), (1.6, 3.2)]); cliff(outline(14, 4.2, .15, .8), [(-.2, z - 1), (0, z + 1.6), (.6, z + 1.75), (.8, z + 2.8), (1.8, z + 2.9)], ['rock', 'rock2', 'rock3', 'rock2'], xf((-1.6, .8, 0)), .3)
    for x, y, s in ((12, -7, 1.3), (-12, 7, 1), (9, 9, .8)): cliff(outline(8, 2 * s, .15), [(-.6, -1), (0, .8), (.9, 1.7 * s)], ['rock3', 'rock', 'rock2'], xf((x, y, 0)))
def mesa_b():
    p, z, i = _mesa(28, 10.5, .95, [(2.4, 2.4), (1.8, 2.2)], 1); T = xf((2.4, 1.2, z - .5)); q = outline(18, 4.6, .14)
    cliff(q, [(0, 0), (.2, 3), (.6, 3.1), (.5, 5.2), (1.3, 5.3), (1.2, 7.2), (2.4, 7.4)], ['rock', 'rock2', 'rock3', 'rock2', 'rock', 'rock2'], T, .4)
    cliff(outline(12, 3, .14), [(-.4, 0), (0, 2.6), (.9, 3)], ['rock3', 'rock2'], xf((-4.4, -2.4, z - .5)), .3)
def arch():
    c = []; r = []; n = 13
    for i in range(n): a = pi * i / (n - 1); c.append((11 * cos(a), 2.2 * sin(a * 1.4) + u(-.3, .3), -2 + 11 * sin(a) ** .8)); r.append(2.0 + 1.9 * abs(cos(a)) ** 1.5 + u(-.25, .25))
    tube(c, r, ['rock', 'rock2', 'rock', 'rock3', 'rock', 'rock2', 'rock', 'rock2', 'rock3', 'rock', 'rock2', 'rock'], 9)
    for s in (1, -1): cliff(outline(14, 5.4, .14), [(-2, -2), (0, 1.6), (.3, 3.4), (1.6, 3.6), (1.9, 5), (3.2, 5.2)], ['rock2', 'rock', 'rock2', 'rock3', 'rock2'], xf((11.5 * s, .5, 0)), .4)
# ---------------------------------------------------------------- desert folk
def tent(x, y, r, mat, mat2, n=6, h=3, rz=0):
    T = xf((x, y, 0), rz); rs = [[], [], []]
    for i in range(n * 2):
        a = pi * i / n; k = 1 if i % 2 == 0 else .62; rs[0].append((r * k * cos(a), r * k * sin(a), .15 if i % 2 == 0 else .75)); rs[1].append((r * k * .45 * cos(a), r * k * .45 * sin(a), h * .46)); rs[2].append((.18 * cos(a), .18 * sin(a), h))
    for k in range(2):
        a, b = rs[k], rs[k + 1]; m = n * 2
        for i in range(m): add([a[i], a[(i + 1) % m], b[(i + 1) % m], b[i]], [[0, 1, 2, 3]], mat if (i // 2) % 2 else mat2, T)
    tube([(0, 0, h - .4), (0, 0, h + 1.5)], .13, 'dark', 5, T)
    for i in range(n): a = 2 * pi * i / n; tube([(r * .98 * cos(a), r * .98 * sin(a), .2), (r * 1.3 * cos(a), r * 1.3 * sin(a), -.1)], .07, 'dark', 4, T)
def camp():
    tent(0, 0, 5, 'cloth', 'pale', 7, 4); tent(7.5, 4, 3.1, 'rust', 'pale', 6, 2.8, .4); tent(6.6, -4.6, 3.3, 'cloth', 'cloth2', 6, 2.8, .2); tent(-7, 4.4, 2.8, 'pale', 'rust', 5, 2.6)
    T = xf((-7, -5, .5), .5)  # sand sledge with a furled sail
    prism([(-1.1, -3), (1.1, -3), (1.3, 1), (0, 4), (-1.3, 1)], 0, .8, 'rust', T, 'pale'); box(0, -1.4, .8, 1.5, 1.8, .9, 'dark', T=T); tube([(0, .4, .6), (0, .4, 5)], .13, 'dark', 5, T); add([(0, .5, 4.8), (0, .5, 1.4), (3.2, -2.4, 1.6)], [[0, 1, 2]], 'cloth', T)
    for s in (1, -1): tube([(1.7 * s, -3.4, 0), (1.7 * s, 2.4, 0), (1.5 * s, 3.6, .5)], .2, 'dark', 5, T)
    for i in range(7): box(u(-3, 11), u(-9, -7), 0, .8, .8, .7, ['rust', 'pale', 'dark'][i % 3], u(0, 1))
def windtrap():
    lathe([(8.2, -1), (8, 1.3), (7.2, 1.3), (7.0, .3)], ['pale', 'pale2', 'pale'], 20); box(0, 0, 0, 6.4, 6.4, 2.6, 'pale', pi / 4, .9, top='pale2'); box(0, 0, 2.4, 4.4, 4.4, 8, 'pale', pi / 4, .72, top='pale2')
    for i in range(4): T = xf((0, 0, 6), pi / 2 * i); add([(1.4, -.18, 0), (5.6, -.18, 3.4), (5.0, -.18, 7.6), (1.0, -.18, 6), (1.4, .18, 0), (5.6, .18, 3.4), (5.0, .18, 7.6), (1.0, .18, 6)], [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3]], 'cloth', T)
    lathe([(1.5, 10), (1.9, 11), (1.9, 12), (.5, 13.4)], ['dark', 'brass', 'brass'], 10)
    for i in range(5): a = .6 + i * 1.256; lathe([(1.3, 0), (1.35, 1.1), (1.0, 1.1), (.95, .7)], ['pale2', 'pale2', 'cloth'], 10, xf((5.4 * cos(a), 5.4 * sin(a), 0)))
def gnomon():
    a0, a1, n = -.5, 4.7, 34  # broken stone ring
    for z0, z1, r0, r1, m, t in ((-2, 1.2, 9.4, 12, 'pale', 'pale2'), (1.2, 1.9, 9.9, 11.4, 'pale2', 'pale')):
        q = [[], [], [], []]
        for i in range(n + 1): a = a0 + (a1 - a0) * i / n; [q[k].append((r * cos(a), r * sin(a), z)) for k, (r, z) in enumerate(((r1, z0), (r1, z1), (r0, z1), (r0, z0)))]
        for k in range(3): add(q[k] + q[k + 1], [[i, i + 1, n + 2 + i, n + 1 + i] for i in range(n)], t if k == 1 else m)
        for i in (0, n): add([q[k][i] for k in range(4)], [[0, 1, 2, 3]], m)
    for i in range(11): a = a0 + .25 + i * .47; box(10.6 * cos(a), 10.6 * sin(a), 1.8, 1.1, 2.1, 1.0 + (i % 3 == 0) * 1.5, 'brass' if i % 3 == 0 else 'pale', a + pi / 2)
    y = [(-6.5, -1.5), (5.4, -1.5), (6.6, 15), (4.6, 14.2)]; w = [1.5, 1.7, .35, .3]  # the blade
    for s in (1, -1): add([(s * w[i], p[0], p[1]) for i, p in enumerate(y)], [[0, 1, 2, 3][::s]], 'pale')
    for i in range(4): j = (i + 1) % 4; add([(-w[i], *y[i]), (w[i], *y[i]), (w[j], *y[j]), (-w[j], *y[j])], [[0, 1, 2, 3]], 'pale2')
    prism([(-2.6, -7.4), (2.6, -7.4), (2.8, 6.2), (-2.8, 6.2)], -1, .9, 'pale', top='pale2', taper=.9); cliff(outline(9, 1.8, .2), [(0, -1), (.2, 1.2), (.7, 1.5)], ['pale', 'pale2'], xf((6, -9.6, 0), .3))
# ---------------------------------------------------------------- basalt
def column():
    p = [(.985 * cos(pi / 6 + i * pi / 3), .985 * sin(pi / 6 + i * pi / 3)) for i in range(6)]; rings([[(x, y, -9) for x, y in p], [(x, y, -.06) for x, y in p], [(x * .93, y * .93, 0) for x, y in p]], ['rock3', 'rock2', 'rock2'])
def shard():
    for x, y, r, h, tx, ty in ((0, 0, 1.5, 9, 2.6, 1.6), (2, -1.2, 1.1, 6, 3, -1.6), (-1.8, .6, 1.2, 6.5, -2.4, 1.8), (-.6, -2, .9, 4, -1.4, -2.2), (1, 1.8, .9, 5, .8, 2.8)):
        p = outline(5, r, .12); rings([[(x + a, y + b, -1) for a, b in p], [(x + tx * .62 + a * .92, y + ty * .62 + b * .92, h * .66) for a, b in p], [(x + tx + a * .1, y + ty + b * .1, h) for a, b in p]], ['rock3', 'rock', 'rock2'])
def vent():
    p = outline(20, 9, .10); cliff(p, [(-1.5, -2), (1, 1.4), (1.8, 1.6), (3.1, 3.8), (3.8, 4), (5.1, 7), (5.7, 7.2)], ['rock', 'rock2', 'rock3', 'rock2', 'rock', 'rock2'], jag=.45)
    q = outline(14, 3.2, .1); rings([[(a, b, 7.45) for a, b in q], [(a * .72, b * .72, 6.7) for a, b in q]], ['rock3', 'rock3']); add([(a * .7, b * .7, 6.75) for a, b in q], [list(range(14))], 'e:hot')
    for k in range(3): a = 1.2 + k * 2.1; w = .55; q = [(3 + i * 1.3, .5 * sin(i * 1.7 + k)) for i in range(5)]; z = [7.3, 5.9, 3.7, 1.9, .3]; add([(x, y - w * (1 - i * .12), z[i] + .25) for i, (x, y) in enumerate(q)] + [(x, y + w * (1 - i * .12), z[i] + .25) for i, (x, y) in enumerate(q)], [[i, i + 1, 6 + i, 5 + i] for i in range(4)], 'e:hot', xf(rz=a))
def foundry():
    lathe([(8, -2), (7.8, 1.2), (7, 1.4)], ['iron', 'iron2'], 8, a0=pi / 8); lathe([(4.6, 1.2), (4.6, 5), (3.9, 5.8), (3.0, 5.8), (2.8, 5.1)], ['rust', 'iron2', 'iron2', 'iron'], 14); add(circ(2.85, 5.2, 14), [list(range(14))], 'e:hot')
    for i, (a, h, r) in enumerate(((.7, 13, 1.35), (1.55, 16, 1.6), (2.4, 12, 1.25))): lathe([(r * 1.5, .8), (r * 1.3, 2.4), (r, 2.6), (r * .85, h - 1.6), (r * 1.2, h - 1.4), (r * 1.2, h), (r * .7, h), (r * .65, h - .8)], ['iron2', 'iron2', 'iron', 'rust', 'rust', 'iron2', 'dark'], 10, xf((6.0 * cos(a), 6.0 * sin(a), 0)))
    for s in (1, -1):  # claw cranes
        tube([(4.4 * s, -3, 1), (6.6 * s, -4.5, 6), (5.2 * s, -8, 8.4), (3.2 * s, -9.6, 6.2)], [1.0, .9, .7, .15], 'rust', 6); lathe([(1.6, 1), (1.6, 2.6), (1.2, 2.9)], ['iron2', 'iron2'], 8, xf((4.4 * s, -3, 0))); tube([(4.2 * s, 1, 2.6), (6.6 * s, 1.4, 2.6), (6.8 * s, 4, 2.6)], .5, 'iron', 6)
    for i in range(5): box(-3 + i * 1.5, -7.2, .6, .8, 2, 1.2, 'iron2', top='rust')
def span():
    n = 8  # iron causeway over the river: deck on ribs
    for i in range(n): x = -10.5 + i * 3; box(x, 0, 2.2 + .9 * sin(pi * (i + .5) / n), 2.8, 4.2, .7, 'iron', top='iron2')
    for s in (1, -1): tube([(-12 + 24 * i / 10, 2.3 * s, 2.6 + 1.5 * sin(pi * i / 10)) for i in range(11)], .32, 'rust', 5); box(12 * s, 0, -4, 3.6, 6.4, 7.4, 'rock', taper=.86, top='rock2'); [box(12 * s, 2.3 * t, 3, 1.2, 1.2, 3.4, 'rust', taper=.6) for t in (1, -1)]
    for s in (1, -1): tube(arc((0, 1.6 * s, -3.4), 10.4, .15, pi - .15, 10, ry=5.6), .45, 'iron', 5)
# ---------------------------------------------------------------- salt and the Lattice
def saltpillar():
    for x, y, s, h in ((0, 0, 2.4, 3.6), (1.7, .9, 1.7, 2.4), (-1.5, 1.1, 1.5, 2.0), (.6, -1.7, 1.6, 1.5), (-1.8, -1.0, 1.2, 1.0), (2.6, -1.4, 1.0, .8)): box(x, y, -.8, s, s, h + .8, 'salt', u(0, 1.5), .96, top='salt2' if h < 1.6 else 'salt')
def root():
    for i in range(5):
        a = 2 * pi * i / 5 + u(-.3, .3); L = u(4, 6.5); b = u(-.9, .9); pts = [(L * t * cos(a + b * t), L * t * sin(a + b * t), 1.0 + 1.5 * sin(pi * min(1, t * 1.15)) * (1 - t) - 1.7 * t * t) for t in [k / 7 for k in range(8)]]; tube(pts, [1.0 * (1 - k / 7) ** .7 + .12 for k in range(8)], 'root' if i % 2 else 'root2', 6)
    ball((0, 0, 1.0), 1.35, 'root2', 10, 6, (1, 1, .8)); ball((0, 0, 1.95), .55, 'e:glow', 8, 5)
def rootarch():
    for k, (y, r, h, w) in enumerate(((0, 11, 10, 1.5), (2.6, 8.4, 7, 1.0), (-2.8, 9.2, 6, .95), (4.4, 5.6, 4.6, .7))):
        n = 14; tube([(r * cos(pi * i / n) + k, y + 1.7 * sin(i * .8 + k * 2), -1.6 + h * sin(pi * i / n) ** .85) for i in range(n + 1)], [w * (.75 + .55 * abs(cos(pi * i / n)) + .12 * sin(i * 2.3)) for i in range(n + 1)], ['root', 'root2', 'deep', 'root2'][k], 7)
    for i in range(6): a = -.9 + i * .36; x = 9.6 * sin(a); z = -1.6 + 10 * cos(a) ** .85 + 1.2 if abs(a) < 1.5 else 0; tube([(x, 0, z - .8), (x * 1.08, .3, z + 1.2), (x * 1.12, -.2, z + 2.4)], [.55, .3, .06], 'bone', 5)
    for s in (1, -1):
        for j in range(5): a = j * 1.2; tube([(11 * s, 0, .3), (11 * s + 2.4 * cos(a), 2.4 * sin(a), .5), (11 * s + 5 * cos(a + .3), 5 * sin(a + .3), -.6)], [1.1, .6, .12], 'root', 6)
def lspire():
    n, m = 10, 15; rs = []
    for j in range(m + 1):
        t = j / m; r = 4.6 * (1 - t) ** 1.25 + .28 + .5 * max(0, 1 - t * 9); tw = t * 3.4; x, y = 1.8 * sin(t * 2.4), 1.2 * t * t * 2; rs.append([(x + r * (1 if i % 2 else .74) * cos(tw + 2 * pi * i / n), y + r * (1 if i % 2 else .74) * sin(tw + 2 * pi * i / n), -1.5 + 19 * t) for i in range(n)])
    rings(rs, ['root', 'root', 'root2'] * 5)
    for j in (3, 6, 9): t = j / m; r = 4.6 * (1 - t) ** 1.25 + 1.0; tube([(1.8 * sin(t * 2.4) + r * cos(a), 2.4 * t * t + r * sin(a), -1.5 + 19 * t) for a in [2 * pi * k / 14 for k in range(15)]], .42 - j * .02, 'bone', 5)
    for k in range(7): a = k * .9; tube([(3.6 * cos(a), 3.6 * sin(a), 1.6), (6 * cos(a + .2), 6 * sin(a + .2), 1.0), (8.6 * cos(a + .1), 8.6 * sin(a + .1), -.8)], [1.2, .75, .12], 'deep' if k % 2 else 'root', 6)
def eyepod():
    ball((0, 0, 3.4), 4.6, 'bone', 20, 12); T = xf((0, 0, 3.4), .4, .22, 0)
    for r, z, m in ((3.1, 3.55, 'root'), (2.2, 4.12, 'deep'), (1.0, 4.62, 'e:glow')): add(circ(r, z, 18), [list(range(18))], m, T); lathe([(r, z - .35), (r, z)], m, 18, T, cap=False)
    for k in range(7):
        a = 2 * pi * k / 7; q = [(8 * cos(a), 8 * sin(a), -1), (6.4 * cos(a), 6.4 * sin(a), 1.6), (5.3 * cos(a + .12), 5.3 * sin(a + .12), 4.2), (3.9 * cos(a + .3), 3.9 * sin(a + .3), 6.6), (3.2 * cos(a + .4), 3.2 * sin(a + .4), 7.4)]; tube(q, [1.3, 1.1, .85, .5, .1], 'root' if k % 2 else 'root2', 6)
def ribcage():
    tube([(-13 + 26 * i / 12, 1.5 * sin(i * .5), .4 + 1.6 * sin(pi * i / 12)) for i in range(13)], [.3 + 1.2 * sin(pi * (i + .6) / 13.2) for i in range(13)], 'root', 7)
    for i in range(9):
        x = -10 + i * 2.5; k = sin(pi * (i + 1.2) / 10.6); y0 = 1.5 * sin((x + 13) / 26 * 6)
        for s in (1, -1): tube([(x, y0 + s * .6, 1.4), (x + .4, y0 + s * 4.4 * k, 4.6 * k + 1), (x + 1.2, y0 + s * 6.6 * k, 4.2 * k + .5), (x + 2, y0 + s * 6.8 * k, 1), (x + 2.2, y0 + s * 6.2 * k, -1)], [.7, .75, .6, .42, .2], 'bone' if i % 3 else 'root2', 6)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ink_world2.py')).read()) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ink_world2.py')) else None

def export(name):
    V.clear(); F.clear(); R.seed(sum(map(ord, name)) * 7); globals()[name](); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new(name); sl = sorted({m for _, m in F})
    lin = lambda v: v ** 2.2
    for s in sl: m = bpy.data.materials.new(('e_' + s[2:]) if s.startswith('e:') else 'p_' + s); me.materials.append(m)
    me.from_pydata(V, [], [f for f, _ in F]); me.polygons.foreach_set('material_index', [sl.index(m) for _, m in F]); me.update(); o = bpy.data.objects.new('hull', me); bpy.context.scene.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active = o
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); n = len(bm.faces); bm.to_mesh(me); bm.free()
    p = os.path.join(OUT, 'prop_' + name + '.glb'); os.makedirs(OUT, exist_ok=True); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_normals=False, export_animations=False); print(f'EXPORT {name} {n} tris {os.path.getsize(p) // 1024} KB')
SETS = {'a': 'boulder needle mesa_a mesa_b arch camp windtrap gnomon column shard vent foundry span saltpillar root rootarch lspire eyepod ribcage'.split()}
if __name__ == '__main__':
    a = sys.argv[1:]; [export(n) for x in a for n in (sum(list(SETS.values()) + [globals().get('SET2', [])], []) if x == 'all' else SETS.get(x, [x]))]
