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
def tent(x, y, w, l, h, a, b, rz=0):
    """Long goat-hair tent: a striped ridge roof that sags between its poles, open awning on one side, guy ropes."""
    T = xf((x, y, 0), rz); n = 6; row = []
    for i in range(n + 1): t = -l / 2 + l * i / n; k = h * (1 - .20 * (i % 2)); d = .92 + .08 * (i % 2 == 0); row.append([(-w * .5 * d, t, .25), (-w * .30 * d, t, h * .52), (0, t, k), (w * .34 * d, t, h * .60), (w * .72 * d, t, h * .42)])
    for i in range(n): add(row[i] + row[i + 1], [[j, j + 1, 6 + j, 5 + j] for j in range(4)], a if i % 2 else b, T)
    for i in (0, n): add(row[i][:4] + [(w * .34, row[i][0][1], 0), (-w * .5, row[i][0][1], 0)], [[0, 1, 2, 3, 4, 5]], 'dark', T)
    for i in range(0, n + 1, 2): t = row[i][0][1]; tube([(w * .72, t, h * .42), (w * 1.05, t, 0)], .07, 'dark', 4, T); tube([(-w * .5, t, .3), (-w * .75, t, 0)], .07, 'dark', 4, T); tube([(w * .70, t, 0), (w * .70, t, h * .46)], .1, 'dark', 4, T)
def camp():
    tent(0, 0, 6.4, 12, 3.2, 'cloth', 'pale', .25); tent(8.6, 4.4, 4.6, 7.6, 2.5, 'rust', 'pale', -.35); tent(8.4, -5.6, 4.2, 6.4, 2.3, 'pale', 'cloth', .9)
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
    q = outline(14, 3.5, .1); rings([[(a * k, b * k, z) for a, b in q] for k, z in ((1.12, 7.0), (1, 8.3), (.86, 8.3), (.74, 7.5))], ['rock3', 'rock2', 'rock3'], cap=False); add([(a * .8, b * .8, 7.6) for a, b in q], [list(range(14))], 'e:hot')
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
# ---------------------------------------------------------------- the ship graveyard and its fallen gods
def ribs():
    tube([(-22 + 44 * i / 12, 0, -.6 + 1.6 * sin(pi * i / 12)) for i in range(13)], [.5 + 1.1 * sin(pi * (i + .8) / 13.6) for i in range(13)], 'iron', 6)
    for i in range(10):
        x = -18 + i * 4; k = .55 + .45 * sin(pi * (i + .7) / 10.4)
        for s in (1, -1):
            br = (i * 7 + (s > 0) * 3) % 5; q = [(x, s * .8, .6), (x, s * 6 * k, 2.4), (x + .5, s * 9.2 * k, 6.5 * k), (x + .8, s * 9.4 * k, 10.5 * k), (x + 1, s * 7.6 * k, 14 * k), (x + 1, s * 5 * k, 15.6 * k)][:3 + (br > 0) + 2 * (br > 1)]
            tube(q, [1.0, 1.0, .9, .75, .6, .4][:len(q)], 'pale' if i % 4 else 'rust', 4)
    for i in (1, 2, 4, 7): x = -18 + i * 4; add([(x + .2, 5.4, 2.6), (x + 3.8, 5.4, 2.6), (x + 4.2, 9.2, 8), (x + .6, 9.2, 8)], [[0, 1, 2, 3]], 'iron2' if i % 2 else 'rust')
def engine():
    T = xf((0, 1, 2.2), .3, .95); lathe([(3.2, -7), (3.4, -3), (2.6, -2.4), (2.5, -.6), (4.6, 2.2), (6.2, 6.2), (6.9, 9.6), (6.1, 9.6), (5.2, 5.8), (2.4, .6)], ['iron', 'iron2', 'iron', 'rust', 'pale', 'pale2', 'iron2', 'iron', 'dark', 'dark'], 20, T)
    for k in range(10): a = 2 * pi * k / 10; tube([(2.8 * cos(a), 2.8 * sin(a), -1), (5.4 * cos(a), 5.4 * sin(a), 2.6), (6.6 * cos(a), 6.6 * sin(a), 6.8)], .32, 'rust', 4, T)
    for k in range(3): a = k * 2.1; tube([(3.4 * cos(a), 3.4 * sin(a), -6), (5.4 * cos(a), 5.4 * sin(a), -4), (3 * cos(a), 3 * sin(a), -1.6)], .5, 'iron2', 6, T)
def colossus():
    """A fallen stone god, face up in the sand."""
    n = 22; o = []
    for i in range(n): a = 2 * pi * i / n; y = 9.2 * sin(a); w = 6.4 * cos(a) * (1 - .035 * max(0, -y) - .012 * max(0, y)); o.append((w, y))
    rings([[(x * k, y * k, z) for x, y in o] for k, z in ((1.04, -2), (1, 2.2), (.90, 3.9), (.74, 4.7))], ['pale2', 'pale', 'pale'])
    prism([(-.75, 3.4), (.75, 3.4), (1.7, -1.6), (.9, -2.3), (-.9, -2.3), (-1.7, -1.6)], 4.4, 6.9, 'pale', taper=.55)  # nose
    for s in (1, -1):
        q = [(s * .9, 3.0), (s * 4.7, 4.1), (s * 5.3, 2.9), (s * 1.0, 2.2)]; prism(q, 4.2, 5.7, 'pale', taper=.93)  # brow
        prism([(s * 1.5, 1.7), (s * 3, 2.3), (s * 4.5, 1.6), (s * 3, .7)], 4.4, 4.95, 'dark'); prism([(s * 2.0, -1.4), (s * 4.7, .1), (s * 4.3, -3.4), (s * 2.6, -4.2)], 4.2, 5.05, 'pale', taper=.8)
        tube([(s * 5.9, 5.0, 1.6), (s * 7.6, 2, 2.0), (s * 7.4, -4, 1.4), (s * 6.0, -9, .2), (s * 6.4, -12.5, -1)], [1.0, 1.35, 1.3, 1.0, .5], 'rust', 5)
    prism([(-2.5, -4.6), (0, -4.0), (2.5, -4.6), (0, -5.0)], 4.4, 5.3, 'pale2'); prism([(-2.2, -5.1), (0, -5.3), (2.2, -5.1), (0, -6.2)], 4.3, 5.2, 'pale2'); prism([(-1.6, -7.2), (1.6, -7.2), (1.0, -8.7), (-1.0, -8.7)], 3.6, 4.9, 'pale', taper=.8)
    for i in range(9):  # broken rayed crown
        a = pi * (.12 + .76 * i / 8); L = (13.2 if i % 2 else 15.8) - (6 if i in (2, 7) else 0); w = .09
        prism([(7 * cos(a - w), 9.0 * sin(a - w) - .3), (7 * cos(a + w), 9.0 * sin(a + w) - .3), (L * .8 * cos(a + w * .7), L * sin(a + w * .7)), (L * .84 * cos(a), L * 1.05 * sin(a)), (L * .8 * cos(a - w * .7), L * sin(a - w * .7))], .4 - i % 2 * .5, 2.2, 'rust' if i % 2 else 'pale', top='brass' if i % 2 else 'pale')
    tube([(5.4 * cos(a), 7.9 * sin(a) + .3, 4.0) for a in [pi * (.08 + .84 * i / 10) for i in range(11)]], .75, 'rust', 5)
def hand():
    prism([(-3.2, -4.5), (3.0, -4.5), (3.8, 1.6), (2.6, 3.4), (-3, 3.2), (-3.8, .8)], -2, 2.4, 'pale', taper=.93); prism([(-2.3, -9.5), (2.2, -9.5), (2.6, -4.4), (-2.7, -4.4)], -3, 1.4, 'pale'); lathe([(3.4, 0), (3.4, 1.8), (2.6, 1.8)], 'rust', 10, xf((0, -5.6, 0), 0, 1.45))
    for x, L, b, z in ((-2.9, 5.0, .4, 2.5), (-1.0, 6.4, .1, 3.6), (1.0, 6.2, -.1, 5.2), (2.8, 4.6, -.4, 6)): tube([(x, 2.4, 1), (x + b * .5, 2.4 + L * .5, 1.6 + z * .5), (x + b, 2.4 + L * .85, 1.6 + z), (x + b, 2.4 + L * .85 - .8, 2.6 + z * 1.3)], [1.05, 1, .85, .5], 'pale', 6)
    tube([(3.4, -1.8, .8), (5.8, .2, 2.6), (6.2, 2.4, 4.8), (5.4, 3.4, 6)], [1.3, 1.15, .95, .5], 'pale', 6)
def hull():
    n, m = 12, 9; rs = []
    for j in range(m):
        t = j / (m - 1); r = 5.6 * (.62 + .5 * sin(pi * (.16 + t * .62))); rs.append([(-16 + 30 * t + (u(-1.6, 1.6) if j == m - 1 else 0), -r * cos(pi * i / n), r * .86 * sin(pi * i / n) - .8) for i in range(n + 1)])
    for j in range(m - 1):
        for i in range(n):
            if (j * 5 + i * 3) % 13 == 4 or (j == m - 2 and i % 4 == 1): continue
            add([rs[j][i], rs[j + 1][i], rs[j + 1][i + 1], rs[j][i + 1]], [[0, 1, 2, 3]], 'rust' if i in (3, 8) else 'pale' if (j + i // 3) % 3 else 'iron2')
    for j in range(0, m): tube([(p[0], p[1] * 1.03, p[2] * 1.03) for p in rs[j]], .3, 'iron', 4)
    add([(-16.6, 0, 3), (-9, 0, 4.6), (-13, 0, 13), (-17, 0, 12)], [[0, 1, 2, 3]], 'rust'); add([(-15, 3.6, 1), (-6, 5, 1.4), (-14, 12, .2), (-18, 11.6, .1)], [[0, 1, 2, 3]], 'pale2'); add([(-15, -3.6, 1), (-6, -5, 1.4), (-10, -9, .3), (-16, -8.6, .2)], [[0, 1, 2, 3]], 'pale2')
    prism([(-20, -2.4), (-15.4, -3.4), (-15.4, 3.4), (-20, 2.4)], -1, 3.4, 'iron2', taper=.9)
    for i in range(6): box(16 + u(0, 6), u(-6, 6), -.3, u(1, 3), u(.8, 2), u(.4, 1.1), ['rust', 'iron2', 'pale'][i % 3], u(0, 3))
def fin():
    T = xf((0, 0, -1), 0, .5, .12); prism([(-3.4, 0), (4.2, 0), (3.0, 9), (.6, 15), (-1.4, 15.6), (-2.4, 9)], -.5, .5, 'pale', T, top='pale'); prism([(-2.7, 5), (3.1, 5), (2.8, 7.6), (-2.4, 7.6)], .5, .62, 'rust', T); lathe([(1.5, .5), (1.5, .75)], 'cloth', 14, comp(xf((.4, 10.4, 0)), T)); prism([(-3.9, 0), (-3.0, 0), (-2.0, 9), (-1.0, 15.8), (-1.6, 16)], -.7, .7, 'iron2', T)
# ---------------------------------------------------------------- storm
def anchor():
    for k in range(3): a = k * 2.094 + .5; tube([(1.2 * cos(a), 1.2 * sin(a), 7), (4.6 * cos(a), 4.6 * sin(a), 4.4), (7.6 * cos(a), 7.6 * sin(a), -1)], [.9, .8, .6], 'iron2', 5); lathe([(1.7, -1), (1.7, .8), (1.0, 1.2)], ['iron', 'iron2'], 8, xf((7.3 * cos(a), 7.3 * sin(a), 0)))
    lathe([(2.8, 3), (3.2, 4), (3.2, 5.2), (1.5, 6), (1.2, 9), (3.8, 9.4), (3.8, 10), (1.0, 10.4), (.9, 12.4), (2.7, 12.7), (2.7, 13.2), (.7, 13.6), (.5, 16.5), (.06, 19)], ['iron', 'rust', 'rust', 'iron2', 'iron', 'pale', 'pale', 'iron2', 'iron', 'pale', 'pale', 'iron2', 'brass'], 14)
def baffle():
    n = 9  # curved row of wind walls
    for i in range(n): a = pi * (.18 + .64 * i / (n - 1)); T = xf((14 * cos(a), 14 * sin(a) - 11, 0), a - pi / 2); h = 6 - abs(i - 4) * .5 - (3 if i == 6 else 0); add([(-1.9, 1.3, -1), (1.9, 1.3, -1), (1.9, -1.0, -1), (-1.9, -1.0, -1), (-1.6, -.2, h), (1.6, -.2, h), (1.6, -.9, h), (-1.6, -.9, h)], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], 'pale' if i % 3 else 'pale2', T)
    lathe([(3, -1), (2.8, 2), (2.2, 3), (.3, 3.8)], ['pale2', 'pale', 'cloth'], 10, xf((0, -4, 0)))
def turbine():
    lathe([(2.4, -1), (1.4, 1), (1.0, 11), (1.5, 11.4), (1.5, 12.6), (.3, 13.4)], ['pale2', 'pale', 'iron2', 'rust', 'rust'], 10)
    for k in range(3): add([(.8, -.5, 12.2), (.8, .7, 11.4), (8.6, 1.3, 11.6), (9.4, .3, 12.0), (8.4, -.5, 12.3)], [[0, 1, 2, 3, 4]], 'pale' if k else 'rust', xf(rz=k * 2.094 + .4))
# ---------------------------------------------------------------- glass desert
def spike(b, d, r, h, n, m, T=None):
    p = outline(n, r, .10); rings([[(b[0] + x, b[1] + y, -1.2) for x, y in p], [(b[0] + d[0] * h * .7 + x * .9, b[1] + d[1] * h * .7 + y * .9, h * .7) for x, y in p], [(b[0] + d[0] * h + x * .08, b[1] + d[1] * h + y * .08, h) for x, y in p]], m, T)
def glasspire():
    for i in range(8): a = i * 2.4; d = .0 if i == 0 else u(1.8, 3.4); k = .12 if i == 0 else u(.35, .7); spike((d * cos(a), d * sin(a)), (k * cos(a), k * sin(a)), 2.1 if i == 0 else u(.8, 1.4), 15 if i == 0 else u(5, 10), 6, ['glass', 'glass2', 'glass2'] if i % 2 else ['glass3', 'glass', 'glass2'])
def crownsplash():
    """The splash of an impact, frozen: a ring of blades thrown outward."""
    n = 15
    for i in range(n):
        a = 2 * pi * i / n + u(-.05, .05); h = u(6, 11) * (.45 if i in (3, 4, 9) else 1); r = 9.0; w = 1.95; T = xf(rz=a)
        add([(r, -w, -1), (r, w, -1), (r + h * .16, w * .95, h * .45), (r + h * .16, -w * .95, h * .45), (r + h * .55, .3, h), (r + h * .5, -.1, h), (r + 1.4, w * .8, -1), (r + 1.4, -w * .8, -1)], [[0, 1, 2, 3], [3, 2, 4, 5], [6, 7, 3, 2], [1, 6, 2], [7, 0, 3]], 'glass2' if i % 3 else 'glass', T)
    for i in range(5): a = u(0, 6.3); spike((12.5 * cos(a), 12.5 * sin(a)), (.3 * cos(a), .3 * sin(a)), .8, u(1.5, 3), 5, ['glass3', 'glass2'])
def fulgurite():
    def br(p, d, r, L, k):
        q = [p]; 
        for _ in range(3): d = (d[0] + u(-.35, .35), d[1] + u(-.35, .35), d[2]); q.append(tuple(q[-1][i] + d[i] * L / 3 for i in range(3)))
        tube(q, [r, r * .85, r * .75, r * .6], ['glass3', 'glass', 'glass2'][k], 5)
        if k < 2:
            for j in range(3 if k == 0 else 2): a = u(0, 6.3); br(q[-1 if j else 2], (d[0] + cos(a) * .9, d[1] + sin(a) * .9, d[2] * .75), r * .6, L * .72, k + 1)
    br((0, 0, -1), (.1, .1, 1), 1.0, 7, 0)
    for i in range(4): a = i * 1.6; tube([(0, 0, .3), (2.2 * cos(a), 2.2 * sin(a), .3), (4.2 * cos(a + .3), 4.2 * sin(a + .3), -.4)], [.9, .5, .1], 'glass3', 5)
def melted():
    """A tower of the old city, slumped like candle wax."""
    for x, y, r, h, tx, ty in ((0, 0, 4.0, 15, 5, 2.5), (-5, 2, 2.8, 9, -2.6, 2), (3.6, -4.6, 2.6, 7, 2.4, -2.4)):
        n, m = 14, 8; rs = []; ph = u(0, 6)
        for j in range(m + 1): t = j / m; k = r * (1.55 - 1.1 * t ** .55 + (.18 if j % 2 else 0)); rs.append([(x + tx * t ** 2.4 + k * (1 + .10 * sin(3 * 2 * pi * i / n + ph)) * cos(2 * pi * i / n), y + ty * t ** 2.4 + k * (1 + .10 * sin(3 * 2 * pi * i / n + ph)) * sin(2 * pi * i / n), -1 + h * t) for i in range(n)])
        rings(rs, ['glass2', 'pale', 'pale2', 'pale'] * 2)
def shardplate():
    for x, y, w, l, t, rz in ((0, 0, 5, 9, .5, .3), (4, 3, 3.4, 6, .75, 1.2), (-4, -2, 3, 5, .6, -.6), (1.5, -5, 2.4, 4, .9, 2.4)): prism([(-w / 2, 0), (w / 2, -.4), (w * .42, l * .6), (w * .1, l), (-w * .4, l * .7)], -.3, .3, 'glass', xf((x, y, -.6), rz, t), top='glass2')
# ---------------------------------------------------------------- the Throne city
def stairs(x, y, z0, w, h, rz, n=5, mat='pale2'):
    for i in range(n): box(0, -i * .7 - .35, 0, w, .7, h * (1 - i / n), mat, T=xf((x, y, z0), rz))
def zig():
    w, z = 13, 0
    for i, h in enumerate((2.6, 2.4, 2.4, 2.2)): box(0, 0, z - (1 if i == 0 else 0), w, w, h + (1 if i == 0 else 0), 'pale', taper=.95, top='pale2' if i % 2 == 0 else 'pale'); [box(sx * w * .4, sy * w * .4, z + h, 1.2, 1.2, .9, 'brass' if i == 0 else 'pale') for sx in (1, -1) for sy in (1, -1)]; z += h; w -= 3.0
    box(0, 0, z, 2.6, 2.6, 2.4, 'navy', taper=.8, top='navy'); ball((0, 0, z + 3.1), 1.1, 'brass', 12, 7); stairs(0, -6.4, 0, 3.4, 2.6, 0); [stairs(0, y, zz, 2.6, 2.4, 0, 3) for y, zz in ((-4.9, 2.6), (-3.4, 5.0))]
def orb():
    lathe([(9, -1), (9, .8), (8.2, .8), (8.0, .1)], ['pale', 'pale2', 'pale'], 28); lathe([(5.4, 0), (5.2, 1.2), (4.2, 1.2), (3.6, 2.4)], ['pale2', 'pale2', 'navy'], 20); ball((0, 0, 6), 4.6, 'pale', 24, 14); T = xf((0, 0, 6), .5, .5, .1)
    lathe([(4.72, -.5), (4.9, 0), (4.72, .5)], 'brass', 28, T, cap=False); lathe([(6.6, -.15), (7.5, -.15), (7.5, .15), (6.6, .15), (6.6, -.15)], 'navy', 32, T, cap=False)
    for i in range(8): a = pi / 4 * i; box(8.6 * cos(a), 8.6 * sin(a), 0, 1.3, 1.3, 2.4, 'pale', a, .7, top='brass')
def slab():
    for x, y, h, w in ((-2.6, 0, 19, 4.2), (2.6, 1.6, 15, 4.2)): box(x, y, -1, w, 7, h + 1, 'pale', taper=.93, top='pale2'); box(x, y, h, w * .5, 4.4, .9, 'navy'); [box(x, y - 3.52 + .1, k, w * .5, .3, 1.4, 'navy') for k in range(3, int(h) - 1, 3)]
    box(0, .6, -1, 14, 12, 2.6, 'pale', top='pale2'); box(0, 1, 11, 3, 2, 1.4, 'brass'); stairs(0, -5.4, 0, 5, 1.6, 0, 4)
def dome():
    box(0, 0, -1, 12, 12, 3.4, 'pale', taper=.97, top='pale2'); lathe([(5.0, 2.4), (5.0, 4), (4.5, 4.2), (4.2, 5.8), (3.2, 7.3), (1.7, 8.3), (.9, 8.5), (.9, 9.6), (.05, 11)], ['pale', 'brass', 'navy', 'navy', 'navy', 'navy', 'brass', 'brass'], 16)
    for sx in (1, -1):
        for sy in (1, -1): lathe([(1.2, 2.4), (1.1, 6), (1.3, 6.2), (.1, 8)], ['pale', 'pale2', 'navy'], 8, xf((4.7 * sx, 4.7 * sy, 0)))
def court():
    for x, y, w, d in ((-6, 0, 1.6, 13.6), (6, 0, 1.6, 13.6), (0, 6, 13.6, 1.6), (-4.2, -6, 5, 1.6), (4.2, -6, 5, 1.6)): box(x, y, -1, w, d, 4, 'pale', top='pale2')
    box(0, 0, -1, 10.6, 10.6, 1.5, 'pale2', top='pale'); lathe([(3.4, .4), (3.4, 1.2), (2.7, 1.2), (2.6, .8)], ['pale', 'pale2', 'water'], 16); box(0, 0, .5, 1, 1, 6, 'navy', taper=.5, top='brass')
    for sx in (1, -1):
        for sy in (1, -1): ball((4 * sx, 4 * sy, 1.6), 1.25, 'green', 8, 5)
def block():
    for x, y, w, d, h in ((-3.4, 3, 6, 6.4, 5), (3.2, 3.6, 6, 5.2, 7.5), (-3.6, -3.4, 5.6, 5.4, 6.4), (3, -3, 6.2, 6.4, 3.6)): box(x, y, -1, w, d, h + 1, 'pale', taper=.96, top='pale2'); box(x + .6, y + .5, h, w * .45, d * .4, 1.2, 'pale', top='navy' if h > 5.5 else 'pale'); box(x - w * .28, y - d * .28, h, 1, 1, .5, 'brass')
def block2():
    box(0, 0, -1, 12.6, 12.4, 3, 'pale', top='pale2'); box(-2.6, 1.6, 2, 6, 7.6, 5.4, 'pale', taper=.94, top='pale2'); box(-2.6, 1.6, 7.4, 3.4, 4.6, 2.4, 'pale', taper=.9, top='navy'); box(3.6, 3.4, 2, 4, 4, 3, 'pale', top='pale2'); lathe([(2, 2), (2, 3.6), (1.6, 4.4), (.2, 5)], ['pale', 'navy'], 12, xf((3.6, -2.6, 0)))
    for i in range(4): box(-4.6 + i * 2.2, -4.7, 2, 1.1, 1.8, 1, 'green' if i % 2 else 'pale2')
def bridge():
    n = 7
    for i in range(n): box(-9 + i * 3, 0, 1.4 + 1.3 * sin(pi * (i + .5) / n), 3.02, 4.6, .9, 'pale', top='pale2')
    for s in (1, -1): tube([(-10.5 + 21 * i / 12, 2.3 * s, 2.7 + 1.4 * sin(pi * i / 12)) for i in range(13)], .4, 'pale', 4); [box(10.4 * s, 3 * t, -1, 1.8, 1.8, 6.4, 'pale', taper=.75, top='brass') for t in (1, -1)]
# ---------------------------------------------------------------- the rift
def _isle(n, r, asp, d, k):
    p = outline(n, r, .15, asp); cliff(p, [(r * .93, -d), (r * .62, -d * .66), (r * .36, -d * .42), (r * .26, -d * .38), (r * .10, -d * .16), (.02, -.9), (-.25, -.8), (0, 0), (r * .16, .25), (r * .30, .3), (r * .34, .9), (r * .55, 1.0)][:k], ['rock3', 'rock3', 'rock2', 'rock', 'rock2', 'rock', 'top2', 'top', 'top2', 'top2', 'top'][:k - 2] + ['top'], jag=r * .035); return p
def isle_a():
    _isle(26, 12, .8, 14, 12); [spike((x, y), (.1, .1), r, h, 6, ['rock', 'rock2', 'top']) for x, y, r, h in ((-4, 3, 1.6, 6), (-2, 5, 1.1, 4), (6, -3, 1.0, 2.6))]
def isle_b():
    _isle(22, 8, 1.15, 11, 12); tube(arc((0, 1, .4), 4.6, 0, pi * .72, 9), [1.0, .95, .9, .9, .85, .85, .8, .8, .7, .5], 'pale', 4); box(4.6, 1, 0, 2.6, 2.6, 1.2, 'pale'); box(-3.4, -3, .6, 2.4, 1.2, 1.0, 'pale', .6)
def isle_c(): _isle(13, 3.4, .85, 6, 8)
def shell():
    T = xf((0, 0, 2.6), 0, .35, .2); n = 30; tube([((.6 + 7.4 * (i / n) ** 1.5) * cos(i * .42), (.6 + 7.4 * (i / n) ** 1.5) * sin(i * .42), 3.2 * (1 - (i / n) ** 1.2) - 1) for i in range(n + 1)], [.35 + 2.9 * (i / n) ** 1.6 for i in range(n + 1)], ['shell', 'shell', 'shell2'] * 10, 9, T, cap=False)
    for k in range(5): a = 6.2 + k * .5; tube([(6 * cos(a), 6 * sin(a), 1), (9 * cos(a + .2), 9 * sin(a + .2), 2.4), (12 * cos(a + .1), 12 * sin(a + .1), .2)], [.6, .4, .05], 'violet', 5, T)
def crystal():
    for i in range(7): a = i * 2.4; d = .0 if i == 0 else 1.9; k = .1 if i == 0 else .45; spike((d * cos(a), d * sin(a)), (k * cos(a), k * sin(a)), 1.5 if i == 0 else u(.7, 1.1), 11 if i == 0 else u(4, 8), 6, ['violet', 'light', 'light'])
def tendril():
    for k in range(5): a = k * 1.256; tube([(r * cos(a + r * .16), r * sin(a + r * .16), 5 * sin(r * .28) * (1 - r / 16)) for r in range(0, 15, 1)], [1.5 * (1 - r / 14.6) ** .8 + .05 for r in range(15)], ['violet', 'shell'][k % 2], 6)
    ball((0, 0, 1.6), 2.6, 'shell', 12, 7, (1, 1, .7)); ball((0, 0, 3.1), 1.1, 'e:glow', 10, 5)
# ---------------------------------------------------------------- the minefield
def beam(a, b, w, mat, T=None): tube([a, b], w, mat, 4, T)
def hedgehog():
    for a, b in (((-2.6, -1.4, -.4), (2.6, 1.4, 4.2)), ((2.6, -1.6, -.4), (-2.4, 1.6, 4.2)), ((0, 2.8, -.4), (.2, -2.6, 4.2))): beam(a, b, .52, 'iron')
    lathe([(.9, 1.5), (.9, 2.4)], 'rust', 8)
def minestake():
    lathe([(1.7, -1), (1.5, .7), (.5, 1.2), (.35, 2.6)], ['iron2', 'iron2', 'iron'], 10); ball((0, 0, 4), 1.9, 'iron', 12, 8)
    for k in range(6): a = k * pi / 3; beam((1.6 * cos(a), 1.6 * sin(a), 4.3), (2.7 * cos(a), 2.7 * sin(a), 4.8), .28, 'rust')
    lathe([(.7, 5.7), (.6, 6.2)], 'e:hot', 8)
def crawler():
    for s in (1, -1): prism([(4.6 * s - 1.6, -7.4), (4.6 * s + 1.6, -7.4), (4.6 * s + 1.6, 6.6 + s), (4.6 * s - 1.6, 6.6 + s)], -1, 2.6, 'iron', taper=.92, top='iron2'); [box(4.6 * s, -6.6 + i * 1.9, 2.5, 3.3, .8, .5, 'iron') for i in range(8)]
    prism([(-3.4, -7), (3.4, -7), (4, -3), (4, 5), (2.4, 8.4), (-2.4, 8.4), (-4, 5), (-4, -3)], .4, 4.4, 'rust', taper=.86, top='pale2'); T = xf((.4, .2, 4.2), .7, .08); prism([(-2.6, -3), (2.6, -3), (3.2, 0), (2, 3), (-2, 3), (-3.2, 0)], 0, 2.6, 'pale2', T, taper=.78, top='rust')
    for s in (.9, -.9): tube([(s, 2.4, 1.4), (s, 7, 1.9), (s, 11.4, 1.4 if s > 0 else -.6)], [.6, .5, .5], 'iron', 7, T)
    lathe([(1, 2.6), (1, 3), (.7, 2.8)], ['iron', 'dark'], 10, T); lathe([(1.7, 4.3), (1.2, 4.0)], ['dark', 'dark'], 9, xf((1.6, -5, 0)))
def gun():
    n = 13; [box(6.4 * cos(a), 6.4 * sin(a), -.6, 1.7, 2.8, 2.3 + (i % 2) * .4, 'pale' if i % 2 else 'pale2', a, .88) for i, a in enumerate([-.9 + 4.9 * k / (n - 1) for k in range(n)])]
    lathe([(3.4, -.5), (3.2, 1), (2.2, 1.2), (1.9, 2.8)], ['iron2', 'iron2', 'iron'], 12); T = xf((0, 0, 3.4), .5, .5); box(0, -.6, -1.4, 3.4, 5, 2.8, 'rust', T=T, taper=.9); tube([(0, 1, 0), (0, 7, 0), (0, 7.2, 0), (0, 11, 0)], [1.15, 1.0, .72, .72], 'iron2', 8, T); tube([(0, 11, 0), (0, 12.4, 0)], 1.05, 'iron', 8, T); [beam((1.3 * s, -2, -1), (3.4 * s, -7.4, -3.6), .5, 'iron2', T) for s in (1, -1)]
def banner():
    tube([(0, 0, -1), (.3, .5, 6), (1, 1.4, 12)], [.35, .3, .2], 'iron', 5); q = [(0, 11.6), (3, 11), (6, 11.8), (8.4, 10.6)]; w = [5.6, 5.0, 4.0, 2.2]; add([(1 + x, 1.2 - x * .35, z) for x, z in q] + [(.8 + x, .2 - x * .35 - .9, z - w[i]) for i, (x, z) in enumerate(q)], [[i, i + 1, 5 + i, 4 + i] for i in range(3)], 'cloth'); [ball((u(-2.5, 2.5), u(-2.5, 2.5), .2), .9, 'pale2', 6, 4) for _ in range(4)]
def bunker():
    prism([(-6, -3), (-3, -5.4), (3, -5.4), (6, -3), (6, 3), (3, 5), (-3, 5), (-6, 3)], -1, 3.8, 'pale', taper=.80, top='pale2'); box(0, -4.6, 1.5, 6.4, 1.6, .9, 'dark'); lathe([(1.8, 3.8), (1.8, 4.6), (1.4, 4.9)], ['iron2', 'iron2'], 10, xf((-1.8, 1.2, 0))); box(2.6, 1, 3.8, 1.6, 2.4, 1.2, 'rust'); beam((3.6, 3.4, 3), (4, 4.6, 10), .18, 'iron')
# ---------------------------------------------------------------- above the clouds
def drift_a():
    p = outline(16, 6, .16, .8); cliff(p, [(5.4, -7), (3, -4.6), (1.3, -2.6), (.9, -2.3), (0, -.4), (.5, 1.2), (.9, 1.4), (2.2, 3.2), (2.6, 3.4), (4.2, 4.6)], ['rock3', 'rock', 'rock2', 'rock3', 'rock', 'rock2', 'rock', 'rock2', 'rock2'], jag=.45)
def drift_b():
    p = outline(10, 2.4, .2); cliff(p, [(2.1, -2.6), (.8, -1.6), (0, 0), (.5, 1), (1.4, 1.9)], ['rock3', 'rock', 'rock', 'rock2'], jag=.25)
def chunk():
    p = [(-6, -4), (-2, -6.4), (4, -5), (7, -1), (5, 1), (6, 4.4), (1, 3.4), (-3, 5.6), (-7, 1)]; prism(p, -.9, .9, 'iron', top='pale'); prism([(-5, -2.6), (-1.6, -4.6), (0, 1.6), (-3, 3.6), (-5.4, .6)], .9, 1.5, 'rust', top='rust'); [beam((x, y, 0), (x + dx, y + dy, u(-1, 1.5)), .35, 'iron2') for x, y, dx, dy in ((6, -1, 4, .6), (5, 3.6, 3.4, 1.4), (4, -4, 3, -2.4), (-6, 0, -3, 1))]; lathe([(1.9, .9), (1.9, 1.7), (1.2, 1.7), (1.1, 1.0)], ['iron2', 'iron2', 'dark'], 12, xf((2.6, -1.6, 0)))
def gantry():
    n = 20; a0, a1 = .3, 5.2
    for r, z in ((9, 1.1), (9, -1.1), (6.8, 1.1), (6.8, -1.1)): tube([(r * cos(a0 + (a1 - a0) * i / n), r * sin(a0 + (a1 - a0) * i / n), z) for i in range(n + 1)], .34, 'iron2', 4)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; box(7.9 * cos(a), 7.9 * sin(a), -.7, 2.4, 1.4 if i % 5 else 2.6, 1.4 if i % 5 else 2.4, 'pale' if i % 5 else 'rust', a)
    for a in (.8, 2.4, 4.4): beam((6.8 * cos(a), 6.8 * sin(a), 0), (1.4 * cos(a), 1.4 * sin(a), 0), .4, 'iron')
    lathe([(2, -1.6), (2.2, 0), (2, 1.6), (.6, 2.6)], ['iron2', 'rust', 'rust'], 10)
def ringgate():
    """The broken ring on the title horizon: a colossal hoop standing in the sand."""
    n = 40; q = [[], [], [], []]; a0, a1 = -.35, 2.75
    for i in range(n + 1): a = a0 + (a1 - a0) * i / n; [q[k].append((r * cos(a), y, r * sin(a) + 1)) for k, (r, y) in enumerate(((19, -2.2), (19, 2.2), (15.6, 2.2), (15.6, -2.2)))]
    for k in range(4): [add([q[k][i], q[k][i + 1], q[(k + 1) % 4][i + 1], q[(k + 1) % 4][i]], [[0, 1, 2, 3]], 'pale' if (i // 4) % 2 or k == 2 else 'pale2') for i in range(n)]
    for i in (0, n): add([q[k][i] for k in range(4)], [[0, 1, 2, 3]], 'rust')
    for i in range(2, n - 1, 4): a = a0 + (a1 - a0) * (i + .5) / n; box(0, 0, 0, 2.4, 5.4, 1.4, 'rust', T=comp(xf(ry=pi / 2 - a), xf((19 * cos(a), 0, 19 * sin(a) + 1))))
    cliff(outline(14, 4.6, .16), [(-1.4, -2), (0, 1.6), (.4, 3.2), (1.8, 3.6)], ['rock2', 'rock', 'rock2'], xf((18, 0, 0))); [box(-18.5 + u(-5, 4), u(-6, 6), -.6, 3.4, 4.0, 2.6, 'pale' if i % 2 else 'pale2', u(0, 3)) for i in range(5)]
SET2 = 'ribs engine colossus hand hull fin anchor baffle turbine glasspire crownsplash fulgurite melted shardplate zig orb slab dome court block block2 bridge isle_a isle_b isle_c shell crystal tendril hedgehog minestake crawler gun banner bunker drift_a drift_b chunk gantry ringgate'.split()

def export(name):
    V.clear(); F.clear(); R.seed(sum(map(ord, name)) * 7); globals()[name](); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new(name); sl = sorted({m for _, m in F})
    lin = lambda v: v ** 2.2
    for s in sl: m = bpy.data.materials.new(('e_' + s[2:]) if s.startswith('e:') else 'p_' + s); me.materials.append(m)
    me.from_pydata(V, [], [f for f, _ in F]); me.polygons.foreach_set('material_index', [sl.index(m) for _, m in F]); me.update(); o = bpy.data.objects.new('hull', me); bpy.context.scene.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active = o
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); n = len(bm.faces); bm.to_mesh(me); bm.free()
    p = os.path.join(OUT, 'prop_' + name + '.glb'); os.makedirs(OUT, exist_ok=True); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_normals=False, export_animations=False); print(f'EXPORT {name} {n} tris {os.path.getsize(p) // 1024} KB')
SETS = {'b': SET2, 'a': 'boulder needle mesa_a mesa_b arch camp windtrap gnomon column shard vent foundry span saltpillar root rootarch lspire eyepod ribcage'.split()}
if __name__ == '__main__':
    a = sys.argv[1:]; [export(n) for x in a for n in (sum(SETS.values(), []) if x == 'all' else SETS.get(x, [x]))]
