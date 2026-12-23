"""The 14 story vistas as 3D sets. `python ink_scenes.py <outdir> name...|all` writes <outdir>/<name>.glb, drawn by
tools/ink/vista_shoot.js with the cameras, light and skies in tools/ink/vistas.js."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ink_scenes_kit import *; import ink_scenes_kit as K
SCENES = {}
def scene(f): SCENES[f.__name__] = f; return f

# ---- TITLE: a colossus whose face was never carved, drowned in sand; the last Vantaris before it.
def _cowl(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; ax = np.abs(x); q = p.copy(); q[:, 0] = ax
    def cowl(rx, rz, y0, y1, th):      # arched hood shell, open to the front (-y)
        o = np.sqrt((x / rx) ** 2 + (np.maximum(z - 1.40, 0) / rz) ** 2 + (np.minimum(z - 1.40, 0) * .10) ** 2); r = (o - 1) * min(rx, rz) - np.clip(1.40 - z, 0, 2) * .20; return np.maximum(np.abs(r + th) - th, np.maximum(y0 - y, y - y1)), r
    a, ra = cowl(.40, .57, -.30, .40, .045); b, rb = cowl(.49, .67, -.17, .46, .05); c, rc = cowl(.59, .77, -.02, .50, .07); d = np.minimum(np.minimum(a, b), c); d = np.minimum(d, np.maximum(rc, np.maximum(.04 - y, y - .5)))
    fl = -np.abs(np.sin(ax * 13 + z * 2.2 - y * 3)) ** .6 * .055; sh = smin(cap(q, (.0, .16, .66), (1.02, .20, .30), .34, .32), ell(q, (.60, .2, -.1), (.95, .52, .75)), .15) - fl * sstep(.45, .7, ax)
    bib = np.maximum(np.maximum(np.sqrt((x / (.50 + .16 * np.clip(.9 - z, 0, 1))) ** 2 + ((y - .05) / (.36 + .22 * np.clip(.9 - z, 0, 1))) ** 2) - 1, 0 * z - 9) * .4 + np.abs(np.sin(np.arctan2(x, -y + .2) * 7)) ** .7 * -.035 + .02, z - .74 + ax * .25)
    d = np.minimum(np.minimum(d, sh), bib)
    n = vn3(p * 7) * .5 + vn3(p * 15, 3) * .25; d = np.maximum(d, -(np.linalg.norm(p - A(.62, .1, 1.80), axis=1) - .28 + n * .22)); d = np.maximum(d, -(np.linalg.norm(p - A(-1.22, 0, .60), axis=1) - .22 + n * .2)); d = np.maximum(d, -(np.linalg.norm(p - A(.40, -.3, 2.04), axis=1) - .10 + n * .12)); return d + (n - .37) * .012
def _face(p):                           # smooth, blank: no eyes, no mouth, only a worn brow plane
    x, y, z = p[:, 0], p[:, 1], p[:, 2]; ax = np.abs(x); t = np.clip((1.36 - z) / .5, 0, 1); d = ell(p * A(1, 1, 1) + np.stack([x * t * .28, 0 * x, 0 * x], 1), (0, -.10, 1.36), (.325, .34, .50))
    d = smin(d, cap(p, (0, -.40, 1.50), (0, -.455, 1.27), .012, .030), .10); d = smax(d, -ell(p, (.13, -.50, 1.42), (.11, .085, .045)), .06); d = smax(d, -ell(p, (-.13, -.50, 1.42), (.11, .085, .045)), .06); d = np.minimum(d, cap(p, (0, .05, .6), (0, .0, 1.2), .20)); return d
def hand(p):                            # palm up and open, fingers worn; z = up the fingers
    d = bx(p, (0, 0, .42), (.36, .13, .40), .10); d = smin(d, cap(p, (0, .02, -.5), (0, 0, .1), .27, .29), .15)
    for i, (x, l, bend) in enumerate([(-.30, .62, .10), (-.10, .78, .05), (.11, .72, .08), (.31, .40, .02)]):
        a, b, c = (x, 0, .78), (x * 1.12, -bend, .78 + l * .5), (x * 1.18, -bend * 3.2, .78 + l); d = smin(d, np.minimum(cap(p, a, b, .105, .095), cap(p, b, c, .097, .078)), .03)
    d = smin(d, np.minimum(cap(p, (.30, -.05, .2), (.62, -.16, .5), .12, .11), cap(p, (.62, -.16, .5), (.70, -.26, .84), .105, .085)), .06); n = vn3(p * 9); return d + (n - .5) * .015
@scene
def title():
    sand, st = ('d_sand~dune6', '#e39a5b'), ('p_stone~strata14', '#d98a5e')
    CR = lambda y: -3.2 + 6.4 * ((33 - y) / 30) ** 1.7 * (y < 33) - 5.5 * np.sin((y - 33) * .05) * (y >= 33)
    CR0 = lambda y: CR(np.where(y > 33, y, 33.)) * (y >= 33) + (-3.2 + 7.6 * np.clip((33 - y) / 30, 0, 1.1) ** 1.6) * (y < 33)
    def H(x, y):
        z = dunes(x, y, 150, .085, 62, .7, 3) * sstep(60, 260, y) + dunes(x, y, 46, .07, 70, .8, 8) * (1 - sstep(60, 300, y)) * .5
        d = x - CR0(y); L, Rr = np.clip(-d, 0, None), np.clip(d, 0, None); top = (-.35 + 5.6 * sstep(-4, 36, y)) * (1 - sstep(42, 90, y)); hero = np.maximum(top - L * .13 - .0016 * L ** 2, -4) * (d < 0) + np.maximum(top - Rr * .85, -3.2 + .12 * Rr * 0) * (d >= 0); z = z * sstep(40, 110, y) + (hero - 0) * (1 - sstep(60, 110, y)) - 4.2 * sstep(40, 110, y)
        m = 34 * np.exp(-(((x - 10) / 250) ** 2 + ((y - 640) / 95) ** 2)); return z + m * (.8 + .4 * fbm(x / 60, y / 60)) + 26 * sstep(1500, 6000, y) * fbm(x / 900, y / 900)
    terrain((0, 0), H, sand, 2.2, 14000, half=36, nr=620, na=520)
    sculpt(_cowl, (-1.6, -.75, -.4), (1.6, .8, 2.3), .015, st, 40, (0, 700, 14), 128); sculpt(_face, (-.45, -.55, .5), (.45, .3, 1.95), .012, ('p_face', '#eab382'), 50, (0, 700, 14), 128)
    sculpt(hand, (-.7, -.6, -.6), (.95, .4, 1.8), .02, ('p_stone2~strata12', '#d98a5e'), 40, (104, 520, 6), 38, 18)
    for i in range(26):
        x, y = R(-150, 170), R(420, 600); s = R(2, 9) * (1.6 if i < 5 else 1); block((x, y, float(H(np.array([x]), np.array([y]))[0]) + s * .2), (s * R(.8, 1.7), s, s * R(.6, 1)), st, R(0, 90), .1, R(-20, 20), R(-20, 20), s * .1)
    y = 32.; x = -3.35; z = float(H(np.array([x]), np.array([y]))[0]); person((x, y, z - .05), ('p_blue', '#2f62b5'), h=2.0, yaw=0, wind=1.0, cell=.03)
    print('fig', x, y, z)

# ---- shared architecture and machines
def feather(at, L, w, lean, mat, edge=None, thick=.28, yaw=0, cut=1, curl=.10):
    """a tower shaped like a flight feather: narrow root, broad vane, swept tip. lean in degrees, +x."""
    n = 26; t = np.linspace(0, cut, n); a = math.radians(lean); x = L * (np.sin(a) * t + math.copysign(curl, lean or 1) * t ** 2.4 * (abs(lean) > 1)); z = L * np.cos(a) * t; r = w * (.42 + .58 * np.sin(np.clip(t * 1.25, 0, 1) * math.pi * .5)) * np.clip((1 - t) / .30, 0, 1) ** .55 + w * .01
    P = place(np.stack([x, 0 * x, z], 1), (0, 0, 0)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; S = np.stack([T[:, 2], 0 * x, -T[:, 0]], 1); v = []; m = 8; pr = [(-1, 0), (-.62, .55), (-.08, .62), (.0, 1), (.08, .62), (.55, .5), (1, 0), (0, -.8)]
    for i in range(n):
        for a_, b_ in pr: v.append(P[i] + S[i] * r[i] * a_ + A(0, -1, 0) * w * thick * b_ * (.35 + .65 * r[i] / w))
    f = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)] + [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]
    o = mesh(place(v, at, 1, yaw), f, mat, 20)
    if edge:                             # painted leading vane
        v = [];
        for i in range(n):
            for a_, b_ in ((-1.03, .03), (-.64, .66), (-.60, .5), (-1.0, -.06)): v.append(P[i] + S[i] * r[i] * a_ + A(0, -1, 0) * w * thick * b_ * (.35 + .65 * r[i] / w))
        i0 = n // 3; mesh(place(v, at, 1, yaw), [(i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k) for i in range(i0, n - 1) for k in range(4)], edge, 30)
    return o
def arch(w, h, n=10): return [(-w, 0)] + [(-w * math.cos(k / n * math.pi), h - w + w * math.sin(k / n * math.pi) * 1.25) for k in range(n + 1)] + [(w, 0)]
def keep(at, k, stone, trim, blue, dark, lit=None, broken=(), win=60):
    """Kharas Keep: a fan of feather towers on terraces. ~300 units wide at k = 1."""
    X = lambda x, y, z: (at[0] + x * k, at[1] + y * k, at[2] + z * k)
    for i, (l, le, w, dy) in enumerate([(178, -50, 15, 14), (205, -38, 17, 8), (236, -26, 19, 4), (268, -13, 21, 0), (300, 0, 24, -6), (268, 13, 21, 0), (236, 26, 19, 4), (205, 38, 17, 8), (178, 50, 15, 14)]):
        feather(X((i - 4) * 13, dy + 10, 26), l * k, w * k, le, stone, blue, cut=.52 + .1 * (i % 3) if i in broken else 1)
    for z0, z1, rx, ry, m in ((0, 20, 128, 62, stone), (20, 25, 118, 56, trim), (25, 48, 98, 46, stone), (48, 53, 88, 41, trim), (53, 74, 64, 34, stone), (74, 79, 55, 30, trim)):
        n = 24; slab([(math.cos((i + .5) / n * math.tau) * rx * (1 if i % 2 else .965), math.sin((i + .5) / n * math.tau) * ry * (1 if i % 2 else .965)) for i in range(n)], z0, z1, m, X(0, 0, 0), 0, k, .96)
    for i in range(-4, 5):               # buttress gates
        x = i * 25; y = -62 * math.sqrt(max(.02, 1 - (x / 130) ** 2)); prism(arch(6.5, 17), 0, 5, dark if not (lit and i % 3 == 0) else lit, X(x, y - 1.5, 0), 0, k)
        for s in (-1, 1): block(X(x + s * 9.5, y - 2, 11), (4 * k, 9 * k, 24 * k), stone, 0, .25)
    for i in range(-2, 3): prism(arch(5, 16), 0, 5, lit or dark, X(i * 21, -46.5 * math.sqrt(1 - (i * 21 / 99) ** 2) - .8, 26), 0, k)
def crownship(at, k, iron, burn, hot, yaw=0, n=9, soot=('p_soot', '#2b2830'), tilt=0):
    """Corvane blockade hull: a furnace ring with claws below and stacks above. ~2.6 units wide at k = 1."""
    lathe([(0, .34), (.42, .34), (.5, .22), (.98, .16), (1.12, .05), (1.12, -.10), (.96, -.20), (.70, -.16), (.62, -.32), (.30, -.40), (0, -.40)], iron, at, 36, k, angle=25)
    lathe([(1.0, .20), (1.17, .08), (1.17, -.13), (1.0, -.23)], burn, at, 36, k, angle=25); lathe([(0, -.41), (.24, -.41), (.24, -.44), (0, -.44)], hot, at, 24, k)
    for i in range(n):
        a = i / n * 360 + yaw; ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); T = lambda r, z: (at[0] + ca * r * k, at[1] + sa * r * k, at[2] + z * k); big = 1.35 if i % 3 == 0 else 1
        tube([T(1.05, -.05), T(1.30, -.22), T(1.36, -.55 * big), T(1.18, -.92 * big), T(.98, -1.12 * big)], [.13 * k, .15 * k, .12 * k, .07 * k, .005 * k], burn if i % 3 == 0 else iron, 6)
        if i % 3 != 1: a2 = a + 20; q = (at[0] + math.cos(math.radians(a2)) * .55 * k, at[1] + math.sin(math.radians(a2)) * .55 * k, at[2] + .2 * k); lathe([(.10, 0), (.085, .5 * big), (.12, .52 * big), (.12, .62 * big), (.07, .62 * big), (0, .6 * big)], soot, q, 12, k)
def kestrel(at, k, yaw=0, bank=0, pitch=0, blue=('p_kblue', '#2f62b5'), ivory=('p_kiv', '#f1e4c6'), cy=('e_kcy', '#8fe6ff')):
    """the player's ship as a far silhouette, nose +y, span 2.4 at k = 1."""
    def T(v): v = np.asarray(v, float); v = rot(v, pitch, 'x'); v = rot(v, bank, 'y'); return place(v, at, k, yaw)
    def pl(poly, z0, z1, m): n = len(poly); mesh(T([(x, y, z0) for x, y in poly] + [(x, y, z1) for x, y in poly]), [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, 30)
    for s in (-1, 1):
        for j in range(5): a = j / 5; pl([(s * .1, .35 - a * .5), (s * (1.2 - a * .42), -.25 - a * .30), (s * (1.12 - a * .42), -.45 - a * .32), (s * .1, .05 - a * .55)][::s], -.03 - j * .012, .02 - j * .012, blue if j else ivory)
    v = []; pr = [(1.25, .015), (.7, .10), (.1, .17), (-.6, .13), (-.8, .08)]
    for y, r in pr:
        for i in range(6): a = i / 6 * math.tau; v.append((math.cos(a) * r, y, math.sin(a) * r * .8 + .03))
    mesh(T(v), [(i * 6 + j, i * 6 + (j + 1) % 6, (i + 1) * 6 + (j + 1) % 6, (i + 1) * 6 + j) for i in range(4) for j in range(6)] + [tuple(range(6))[::-1], tuple(range(24, 30))], blue, 20)
    pl([(-.05, -.8), (.05, -.8), (.01, -1.5), (-.01, -1.5)], .0, .05, cy)
def ground_z(H, x, y): return float(H(np.array([float(x)]), np.array([float(y)]))[0])

@scene
def prologue():
    sand = ('d_sand~dune5', '#8a5a86'); st, tr, bl, dk = ('p_ks~strata16', '#d9b49a'), ('p_ktr', '#b57d74'), ('p_kbl', '#35569c'), ('p_kdk', '#3a2546'); hot = ('e_hot', '#ffb347'); iron, burn = ('p_iron', '#4a3f58'), ('p_burn', '#c8553a')
    def H(x, y): return dunes(x, y, 90, .10, 65, .9, 5) * sstep(20, 140, y) + dunes(x, y, 30, .06, 75, .8, 9) * .4 + 60 * np.exp(-((x / 260) ** 2 + ((y - 900) / 170) ** 2)) + 30 * sstep(1500, 6000, y) * fbm(x / 800, y / 800) - 6
    terrain((0, 0), H, sand, 3, 12000, half=36)
    keep((0, 880, 46), 1.0, st, tr, bl, dk, hot, broken=(1, 6))
    sm = ('p_smoke', '#6d4a78'); sm2 = ('p_smoke2', '#8f5570')
    puffs([(150, 940, 130), (185, 950, 230), (170, 960, 340), (260, 980, 470), (330, 1000, 640)], [16, 78], sm, 60); puffs([(-118, 900, 120), (-150, 920, 220), (-215, 940, 330), (-330, 960, 420)], [12, 62], sm2, 46); puffs([(40, 840, 70), (52, 835, 110), (40, 830, 150)], [9, 22], sm2, 20)
    crownship((-70, 640, 395), 92, iron, burn, hot, 12, tilt=0); crownship((150, 1300, 470), 80, iron, burn, hot, 40); crownship((-330, 1900, 520), 85, iron, burn, hot, 70); crownship((420, 2400, 480), 80, iron, burn, hot, 5)
    kestrel((58, 420, 142), 13, -62, -28, 24)
    for i in range(7): puffs([(R(-120, 120), R(800, 830), 48), (R(-120, 120), 815, 60)], [4, 9], ('e_fire', '#ff9d3c' if i % 2 else '#ffd07a'), 6)
    for x, y in ((-5.2, 27), (-4.1, 28), (-3.4, 27.2)): person((x, y, ground_z(H, x, y) - .05), ('p_cl%d' % int(-x), ['#c9a07a', '#2f62b5', '#6a4a5e'][int(-x) % 3]), h=1.9, yaw=10, wind=.7)

@scene
def act1():
    iron, burn, hot = ('m_iron~plate.35', '#5a4f63'), ('p_burn', '#d9622b'), ('e_hot', '#ffd27a')
    def ship(at, k, y): iron2 = ('m_iron~plate%.2f' % (k * .22), '#5a4f63'); crownship(at, k, iron2, burn, hot, y)
    ship((26, 95, 30), 17, 8)
    for i, (x, y, z) in enumerate([(-30, 190, 34), (4, 270, 47), (-62, 340, 52), (48, 380, 62), (-14, 480, 72), (-100, 560, 84), (76, 620, 88), (20, 760, 104), (-70, 860, 112), (130, 900, 116), (-10, 1100, 134)]): ship((x, y, z), 13, i * 23)
    kestrel((-7.5, 52, -1.0), 2.5, 158, 22, -20)
    for i in range(16): t = R(-1, 1); block((t * 120, 420 + R(-40, 40), 34 + t * 10 + R(-6, 6)), (R(1, 5), R(1, 4), R(1, 3)), ('p_deb', '#7a5a58'), R(0, 90), .2, R(-30, 30), R(-30, 30), .5)

@scene
def act2():
    bas = ('d_bas~crack14', '#5b4354'); iv, gd, dk = ('p_iv~block9', '#f0e2c4'), ('m_gd', '#e3ae3f'), ('p_lac', '#3a2a3c'); cr = ('p_cr', '#b3262b'); em = ('e_ember', '#ffb24a')
    def riv(x, y): return np.abs(fbm(x / 95, y / 150, 3, 4) - .5 + .02) * 95 + np.maximum(0, 14 - y * .1)
    def H(x, y): r = riv(x, y); return -9 + 8 * sstep(1.2, 5, r) + np.floor(fbm(x / 34, y / 34, 3, 9) * 7) * 2.2 * sstep(3, 16, r) * sstep(20, 160, y) + 46 * sstep(500, 1500, np.abs(x) + y * .3) * fbm(x / 160, y / 160, 3, 2) * sstep(500, 900, y)
    terrain((0, 0), H, bas, 3, 9000, half=36, angle=24); slab([(-900, 5), (900, 5), (5000, 6000), (-5000, 6000)], -6.4, -6.0, em)
    y0, R0, zc = 640, 168, 226              # the gate
    for a in range(24):
        an = a * 15 + 7.5; v = 1 if a % 2 else 0; P = []
        for r0, r1, w, d, m in ((R0, R0 + 26, 21.5, 40, iv), (R0 + 26, R0 + 38 + 8 * v, 14, 26, gd if v else dk)):
            t0, t1 = math.radians(an - 7.2 * w / 21.5), math.radians(an + 7.2 * w / 21.5); poly = [(r0 * math.cos(t0), r0 * math.sin(t0)), (r1 * math.cos(t0), r1 * math.sin(t0)), (r1 * math.cos((t0 + t1) / 2), r1 * math.sin((t0 + t1) / 2)), (r1 * math.cos(t1), r1 * math.sin(t1)), (r0 * math.cos(t1), r0 * math.sin(t1)), (r0 * math.cos((t0 + t1) / 2), r0 * math.sin((t0 + t1) / 2))]; prism(poly[::-1], -d / 2, d / 2, m, (0, y0, zc))
        if v: c, s = math.cos(math.radians(an)), math.sin(math.radians(an)); L = 120 if a % 4 == 1 else 74; tube([(c * (R0 + 40), y0, zc + s * (R0 + 40)), (c * (R0 + 60), y0, zc + s * (R0 + 60)), (c * (R0 + 40 + L), y0, zc + s * (R0 + 40 + L))], [3, 6, .3], gd, 4)
    for r, h in ((R0, '#f6d48a'), (R0 * .86, '#8fd0c0'), (R0 * .68, '#4fa3a6'), (R0 * .48, '#2f6f86'), (R0 * .27, '#234a6b')): lathe([(r, 0), (0, 0)], ('e_f' + h[1:4], h), (0, 0, 0), 64); bpy.context.scene.objects[-1].data.transform(__import__('mathutils').Matrix.Translation((0, y0 + 16 - r * .06, zc)) @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'X'))
    tube([(0, y0 - 40, 18), (0, y0 - 40, 120), (0, y0 - 40, 226), (0, y0 - 40, 262), (0, y0 - 40, 470)], [7, 9, 17, 14, .4], ('p_spire~vert6', '#e8f2ea'), 8, angle=20); lathe([(17, 0), (40, 3), (40, 7), (15, 10)], gd, (0, y0 - 40, 214), 32); lathe([(11, 0), (24, 2), (24, 5), (10, 7)], gd, (0, y0 - 40, 158), 32)
    for s in (-1, 1):
        block((s * (R0 * .62), y0, 38), (62, 60, 100), iv, 0, .25); block((s * (R0 * .62), y0 - 3, 92), (54, 56, 10), gd); block((s * (R0 + 62), y0 + 20, 48), (50, 50, 120), iv, 0, .3)
    for i in range(9):                    # convoy
        t = i / 8; x, y, z = -46 + 46 * t ** .8, 200 + 400 * t, 62 + 150 * t ** 1.1; k = 6.5; tube([(x, y - k, z), (x, y - k * .5, z), (x, y + k, z), (x, y + k * 1.9, z)], [k * .35, k * .5, k * .42, .1], cr if i % 3 == 0 else iv, 6); block((x, y - k * .3, z + k * .5), (k * .3, k * 1.3, k * .8), gd, 0, .5)
    for i in range(3): x, y = [(-2.6, 19), (-1.7, 20), (-3.6, 20.5)][i]; person((x, y, ground_z(H, x, y) - .1), ('p_c%d' % i, ['#b3262b', '#efe0c0', '#e0a030'][i]), h=1.9, wind=.5)

def stormwall(side, mat, mat2, y0=150, y1=2600, x0=190, x1=560, h=900, s=1):
    def f(u, v):
        y = y0 * (y1 / y0) ** u; t = v; n = np.abs(fbm(u * 15, v * 8, 3, s) - .5) * 2; n2 = np.abs(fbm(u * 38, v * 21, 3, s + 5) - .5) * 2; x = x0 + (x1 - x0) * u ** 1.4 * .25 + 190 * u * 0 - 130 * (1 - n * 2.2) * (.5 + u) - 40 * (1 - n2 * 2) + 60 * np.sin(v * 5 + u * 6) - 210 * t ** 2 * (.4 + u); return side * x, y, h * v * (.4 + 1.2 * u) - 20
    return sheet(f, 330, 260, mat, 32)
@scene
def act3():
    salt = ('d_salt~crack26', '#cfe0cf'); ver, deep, bone = ('p_ver~strata18', '#5bae9c'), ('p_deep', '#2c6f6c'), ('p_bone~scale9', '#efe3c6'); gl = ('e_gl', '#c6ff9a')
    def H(x, y): d = np.sqrt((x / 1.25) ** 2 + (y - 620) ** 2); return dunes(x, y, 60, .04, 70, .7, 4) * .7 - 150 * (1 - sstep(170, 285, d)) + 14 * np.exp(-((d - 300) / 34) ** 2) - 2
    terrain((0, 0), H, salt, 3, 7000, half=38, angle=24)
    stormwall(-1, ('p_storm', '#7fa79c'), 0, s=2); stormwall(1, ('p_storm2', '#7fa79c'), 0, s=8)
    # the Heart: a vast eye held in grown ribs
    c = (0, 620, 190); E3 = 92; lathe([(E3 * math.sin(a), -E3 * math.cos(a)) for a in np.linspace(0, math.pi, 40)], ('p_eye', '#f1e8cd'), c, 64)
    M = __import__('mathutils').Matrix
    def disc(r, d, m): lathe([(r, 0), (r * .5, -d * .3), (0, -d * .5)], m, (0, 0, 0), 48); bpy.context.scene.objects[-1].data.transform(M.Translation((c[0], c[1] - math.sqrt(max(E3 ** 2 - r ** 2, 1)) - 1.5 - d, c[2] + 4)) @ M.Rotation(math.radians(90 + 6), 4, 'X'))
    disc(56, 0, ('p_ir', '#2f7f78')); disc(45, 4, ('e_ir2', '#8fe58a')); disc(30, 8, ('p_ir3', '#1f5a55')); disc(17, 12, ('e_pu', '#eaffc8'))
    for i in range(16):
        a = (i + .5) / 16 * math.tau; ca, sa = math.cos(a), math.sin(a); front = sa < -.2; hh = R(300, 440) if not front else R(120, 190); w = R(8, 13); pts = [(ca * r, 620 + sa * r * .9, z) for r, z in ((250, -60), (215, 40), (178, 130), (150 if not front else 175, hh * .72), (62 if not front else 190, hh), (18 if not front else 210, hh + 46))]
        q = np.array(pts); t = np.linspace(0, 5, 26); from_ = np.stack([np.interp(t, range(6), q[:, k]) for k in range(3)], 1); from_ = np.stack([np.convolve(np.pad(from_[:, k], 3, 'edge'), np.ones(7) / 7, 'valid') for k in range(3)], 1); tube(from_, np.interp(t, [0, 2, 5], [w * 1.7, w * 1.2, .5]) * (1 + .13 * np.sin(np.arange(26) * 2.1)), bone if i % 3 == 0 else ver, 8)
    for i in range(13):                   # roots over the lip
        a = math.radians(R(200, 340)); r = np.linspace(200, R(300, 560), 22); th = a + np.cumsum(rng.normal(0, .035, 22)); x, y = np.cos(th) * r * 1.2, 620 + np.sin(th) * r; z = H(x, y) + 1; tube(np.stack([x, y, z], 1), np.linspace(R(6, 11), .4, 22), ver, 6)
    lathe([(235, 0), (0, 0)], gl, (0, 620, -58), 48)
    x, y = -4.6, 34; person((x, y, ground_z(H, x, y) - .05), ('p_blue', '#2f62b5'), h=2, wind=.9, cell=.03)

@scene
def haven():
    ro, ro2 = ('p_rock~strata3.4', '#c9713f'), ('p_rock2~strata3', '#d98650'); dk = ('p_dk', '#4b2838'); cl, cl2, cl3 = ('p_teal', '#2f8f8a'), ('p_och', '#e0a030'), ('p_ivo', '#f3e3c2'); wat = ('d_wat~water3', '#3fb3ae'); lam = ('e_lam', '#ffdf8a')
    def X(s, y, z): n = fbm(y / 26 + s * 9, z / 60 + 3, 3, 4 + s) - .5; led = (np.floor(z / 11 + s) * 1.0) * 1.15; return s * (17 + n * 16 - y * .030 + 10 * np.exp(-z / 3) * 0 - np.clip(led, 0, 12) * (.9) + 2.2 * np.sin(y / 17 + s) + np.abs(fbm(y / 7, z / 9, 3, 7 + s) - .5) * 5)
    for s in (-1, 1): sheet(lambda u, v: (X(s, 6 + 190 * u, 130 * v - 2), 6 + 190 * u, 130 * v - 2), 520, 420, ro if s < 0 else ro2, 26)
    sheet(lambda u, v: ((u - .5) * 60, 196 + 6 * fbm(u * 6, v * 8), 95 * v - 2), 60, 90, ro, 30)
    def bank(x, y): return -1.0 + 4.2 * sstep(8.6, 13, np.abs(x + 1.2 * np.sin(y / 9)) + (fbm(x / 5, y / 5) - .5) * 5) + 5 * sstep(74, 90, y)
    terrain((0, 0), bank, ('d_sand~dune1.5', '#e0a266'), 3, 210, half=40, nr=260, na=260); slab([(-20, 2), (20, 2), (20, 90), (-20, 90)], -.6, 0, wat)
    for s in (-1, 1):
        for i in range(74):               # doors and windows cut in the rock
            y = 20 + 150 * rng.random() ** 1.1; z = 3.2 + 11 * int(rng.integers(0, 6)) + R(0, 2.5); big = rng.random() < .25; w = 1.5 if big else .75; x = X(s, np.array([y]), np.array([z + 1]))[0]; prism(arch(w * 1.5, w * 3.9), -.6, .6, ro2 if s < 0 else ro, (x - s * .2, y, z - .2), s * 78); prism(arch(w, w * 3.2), -.75, .75, lam if rng.random() < .28 else dk, (x - s * .25, y, z), s * 78)
            if rng.random() < .30:
                L = R(3, 7); m = [cl, cl2, cl3, cl][int(rng.integers(4))]; sheet(lambda u, v: (x - s * (.6 + v * 4.0), y + (u - .5) * L, z + 5.4 - v * 1.8 - .5 * np.sin(v * math.pi) + .18 * np.sin(u * 20)), 24, 8, m, 60)
    for y, z, w in ((62, 27, 1.6), (100, 43, 1.8), (38, 52, 1.5), (140, 24, 2)):
        a, b = X(-1, np.array([y * 1.]), np.array([z * 1.]))[0], X(1, np.array([y + 4.]), np.array([z + 1.]))[0]; t = lambda u: z - 4.2 * np.sin(u * math.pi) + u; sheet(lambda u, v: (a + (b - a) * u, y + 4 * u + (v - .5) * w, t(u)), 40, 3, ('p_br', '#7a4636'), 50); sheet(lambda u, v: (a + (b - a) * u, y + 4 * u - w / 2, t(u) + v * .16 + 1.1), 40, 2, ('p_br2', '#4b2838'), 50)
        for i in range(9): u = (i + .5) / 9; L = R(3.5, 9); xx = a + (b - a) * u; m = [cl, cl2, cl3][i % 3]; sheet(lambda p, v: (xx + (p - .5) * 1.7 * (1 - v * .15) + .3 * np.sin(v * 4 + i), y + 4 * u - w / 2 - .2 + .35 * np.sin(p * 9 + v * 3), t(u) - v * L), 14, 16, m, 60)
    crowd([(R(9.6, 13) * (1 if i % 2 else -1), R(24, 84), 0) for i in range(0)], [cl]); sp = []
    for i in range(34): s = 1 if i % 2 else -1; y = R(26, 90); x = s * R(10.2, 13) - 1.2 * math.sin(y / 9); sp.append((x, y, float(bank(np.array([x]), np.array([y]))[0]) - .05))
    crowd(sp, [cl, cl3, ('p_rus', '#b5502c'), cl2, dk], 1.9, .15, dyaw=180, cell=.06)
    for x, y in ((-8.6, 21), (-9.6, 21.8)): person((x, y, float(bank(np.array([x]), np.array([y]))[0]) - .05), cl3 if x < -9 else ('p_blue', '#2f62b5'), h=1.9, yaw=-50, wind=.2)

@scene
def market():
    hu, rb = ('p_hull~plate7', '#3f7f80'), ('p_rib', '#5a4a5e'); lam = ('e_lam', '#ffe29a'); aw = [('p_a1', '#c23b22'), ('p_a2', '#e0a030'), ('p_a3', '#f3e3c2'), ('p_a4', '#2f8f8a'), ('p_a5', '#b5502c')]; wd = ('p_wd', '#7a4a3c'); dk = ('p_dk', '#33233a')
    W, Hh = 46, 78
    def sec(a, k=1): return (W * k * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), 8 + Hh * k * abs(math.sin(a)) ** .85)
    for j in range(13):                   # ribs and plating, torn open along the crown
        y = 14 + j * 21; pts = [sec(a) for a in np.linspace(0, math.pi, 30)]; tube([(x, y, z) for x, z in pts], 2.0, rb, 4, angle=30, up=(0, 1, 0))
        for i in range(12):
            a0, a1 = i / 12 * math.pi, (i + 1) / 12 * math.pi; m = (a0 + a1) / 2
            if abs(m - math.pi * .56) < .30 + .25 * _hh(j) and j < 11 or _hh(i * 7 + j * 13) < .07: continue
            (x0, z0), (x1, z1) = sec(a0, 1.03), sec(a1, 1.03); mesh([(x0, y, z0), (x1, y, z1), (x1, y + 21, z1), (x0, y + 21, z0)], [(0, 1, 2, 3)], hu, None)
    for j in range(24): block((R(-1, 1) * 1.2, 0, 0), (.01, .01, .01), dk)
    slab([(-60, 1), (60, 1), (60, 300), (-60, 300)], -1, 0, ('d_fl~plate5', '#7d6a6b'))
    sheet(lambda u, v: ((u - .5) * 110, 290 + 0 * u, 100 * v), 2, 2, ('e_far', '#8fc7b4'), None)
    sp = []
    for s in (-1, 1):
        for tier in range(4):
            x0 = 17 + tier * 5.2; z0 = tier * 11.5; slab([(s * x0, 24), (s * (x0 + 26), 24), (s * (x0 + 26), 260), (s * x0, 260)][::s], z0 - 1.2, z0, wd) if tier else None; y = 26 + R(0, 4)
            while y < 220:
                L = R(7, 12); m = aw[int(rng.integers(5))]; h = R(5, 6.6); d = R(5, 7); x1 = x0 + 1; xo = s * (x0 - 1.5)
                sheet(lambda u, v: (xo + s * v * d, y + u * L, z0 + h + v * 2.6 - .5 * np.sin(v * math.pi) + .15 * np.sin(u * 31)), 30, 6, m, 60); sheet(lambda u, v: (xo, y + u * L, z0 + h - v * (1.0 + .35 * np.abs(np.sin(u * math.pi * 6)))), 49, 3, m, 60)
                for yy in (y + .3, y + L - .3): block((xo + s * .2, yy, z0 + h / 2), (.35, .35, h), dk)
                block((s * (x0 + 1.5), y + L / 2, z0 + 1), (2.4, L * .8, 2), wd); block((s * (x0 + 9), y + L / 2, z0 + 4), (.5, L, 9), dk)
                for q in range(3): block((s * (x0 + 1.4), y + L * (.25 + .25 * q), z0 + 2.4), (R(.5, 1.4), R(.5, 1.4), R(.5, 1.3)), aw[int(rng.integers(5))])
                if rng.random() < .8: ball((xo + s * .6, y + L * .5, z0 + h - 1.6), .62, lam)
                for q in range(3): sp.append((s * (x0 - (R(1.5, 6) if tier == 0 else -.6)), y + R(0, L), z0 if tier == 0 else z0))
                y += L + R(.6, 2)
    for i in range(46): sp.append((R(-11, 11), 34 + 190 * rng.random() ** 1.3, 0))
    crowd(sp, aw + [dk, ('p_vi', '#7d5a8c')], 1.95, .1, dyaw=180, cell=.07)
    for j in range(9):                    # lamp strings
        y = 40 + j * 20; a, b = (-30, y, 46 + R(-6, 8)), (31, y + R(-9, 9), 48 + R(-6, 8)); P = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 13 * math.sin(t * math.pi)) for t in np.linspace(0, 1, 24)]; tube(P, .09, dk, 4)
        for q in range(2, 23, 3): ball((P[q][0], P[q][1], P[q][2] - 1.1), .85, lam)
    # the lot of the day: a whole ship hung from the ribs
    tube([(0, 78, 47), (0, 88, 46), (0, 106, 46), (0, 128, 47), (0, 134, 47.5)], [.4, 4.2, 6.2, 4.6, 2.6], ('m_sh~plate3', '#c9764a'), 8, .8, 25)
    for s in (-1, 1): prism([(s * 4, 45), (s * 21, 41), (s * 22, 42.5), (s * 5, 49)][::s], 100, 116, ('m_sh2~plate3', '#efdcb6'), top=.8)
    for x, y in ((-3, 90), (3, 90), (-3, 126), (3, 126)): tube([(x, y, 50), (x * 2.5, y, 84)], .16, dk, 4)
def _hh(i): return (math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1
def ball(c, r, m, sq=1): return lathe([(r * math.sin(a), -r * math.cos(a) * sq) for a in np.linspace(0, math.pi, 9)], m, c, 12, angle=70)

@scene
def shrine():
    wh, wh2 = ('p_wh~name1.5', '#f6eee0'), ('p_wh2', '#efe4d6'); ro = ('p_ro~strata7', '#b78aa0'); lam = ('e_lam', '#ffd98a')
    def rock(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; r = np.sqrt((x / 1.25) ** 2 + y ** 2); n = vn3(p / 16) * .6 + vn3(p / 7, 4) * .3; R1 = 52 * np.clip(1 + z / 95, .02, 1) ** 1.25 + (n - .45) * 22; return np.maximum((r - R1) * .7, z - 2.2 * (n - .4))
    sculpt(rock, (-80, -66, -100), (80, 66, 6), 1.3, ro, 30, (0, 330, 0))
    for i, (x, y, z, k) in enumerate([(-86, 420, -30, .20), (74, 300, 28, .13), (-66, 300, 52, .09), (92, 460, 70, .2), (60, 270, -42, .10)]): sculpt(rock, (-80, -66, -100), (80, 66, 6), 3, ro, 30, (x, y, z), k, i * 70)
    y = 330
    for i, (w, h, d, dy) in enumerate([(40, 124, 9, 26), (31, 98, 9, 17), (22, 72, 9, 8)]):   # nested white portals
        for s in (-1, 1): block((s * (w - 3.4), y + dy, h / 2), (6.8, d, h), wh, 0, 0)
        block((0, y + dy, h + 3.5), (w * 2 + 5, d + 2, 7), wh2)
    block((0, y + 34, 60), (58, 4, 120), wh2)
    block((0, y - 4, 30), (17, 4.2, 56), ('p_blank', '#fffaf0'), 0, .06); block((0, y - 4, 2.4), (25, 11, 5), wh2)
    for i in range(9): block((0, y - 14 - i * 3.6, 1.2 - i * .02 - (i * .9) * 0), (30 + i * 3.2, 3.8, 3.0 - i * .32), wh2)
    lathe([(1.6, 0), (.7, 1), (.55, 5), (2.0, 6.2), (2.2, 7), (0, 7)], ('m_br', '#d8a94c'), (14, y - 20, 1), 16); ball((14, y - 20, 9.6), 1.7, lam)
    person((9.5, y - 23, 1.2), ('p_keep', '#6d9a72'), h=6.2, yaw=60, wind=.25, cell=.05); person((-7, y - 34, 1.0), ('p_blue', '#2f62b5'), h=6.0, yaw=-8, wind=.5, cell=.05)
    for i in range(7): puffs([(-240 + i * 80 + R(-20, 20), 520 + R(-60, 80), -118 + R(-8, 6)), (-190 + i * 80, 520, -112)], [20, 34], ('p_cl', '#f3cfc6'), 12, squash=1.7)

@scene
def derelict():
    sand = ('d_sand~dune5', '#e2c58e'); rust, ru2, ir, dk = ('p_rust~plate13', '#b85c34'), ('p_ru2~plate13', '#cf7a45'), ('p_ir', '#6a5a5c'), ('p_dk', '#3f2a36')
    def H(x, y): return dunes(x, y, 95, .10, 55, .9, 12) * sstep(30, 150, y) + dunes(x, y, 28, .05, 65, .8, 9) * .4 + 30 * np.exp(-(((x - 20) / 180) ** 2 + ((y - 420) / 90) ** 2)) + 34 * np.exp(-(((x + 120) / 70) ** 2 + ((y - 430) / 70) ** 2)) - 5
    terrain((0, 0), H, sand, 3, 9000, half=36)
    cx, cy, cz, r = 6, 400, 86, 92; M = __import__('mathutils').Matrix
    def ax(o, d=0): o.data.transform(M.Translation((cx, cy, cz)) @ M.Rotation(math.radians(-24), 4, 'Z') @ M.Rotation(math.radians(9), 4, 'Y') @ M.Rotation(math.radians(-90), 4, 'X') @ M.Translation((0, 0, d)))
    # the drum's length runs away from us (+y); the maw faces the camera
    ax(lathe([(r * 1.10, 0), (r * 1.16, -9), (r * 1.12, -20), (r * .97, -24), (r * .93, -8), (r * .93, 10)], ('p_lip', '#d9a15c'), seg=60, angle=25))
    for j in range(9):
        z0 = 14 + j * 26
        for i in range(20):
            if _hh(i * 3.7 + j * 9.1) < (.10 + .055 * j) or (4 < i < 9 and j in (2, 3, 4)): continue
            a = i * 18; ax(lathe([(r * (1.0 - .02 * j), z0), (r * (.98 - .02 * j) + 2 * _hh(i + j), z0 + 25)], rust if _hh(i + j * 5) < .6 else ru2, seg=3, a0=a, a1=a + 17.2, angle=None))
        ax(lathe([(r * .965, z0 - 3), (r * .90, z0 - 3), (r * .90, z0 + 2), (r * .965, z0 + 2), (r * .965, z0 - 3)], ir, seg=48, angle=25))
    ax(lathe([(r * .9, 150), (0, 152)], dk, seg=32))
    for i in range(14):                   # harvest teeth
        a = i / 14 * math.tau + .1
        if i in (3, 4, 9): continue
        c, s = math.cos(a), math.sin(a); L = .50 if i % 2 else .62; o = tube([(c * r * 1.0, s * r * 1.0, -14), (c * r * .8, s * r * .8, -20), (c * r * L, s * r * L, -4)], [8, 7, .4], ('p_tooth', '#efe0bd'), 5); ax(o)
    ax(lathe([(0, -26), (9, -20), (20, 4), (20, 30), (12, 34)], ir, seg=20)); 
    for i in range(3): a = i / 3 * math.tau + .5; ax(tube([(math.cos(a) * 14, math.sin(a) * 14, 22), (math.cos(a) * r * .95, math.sin(a) * r * .95, 26)], [6, 4], ir, 4))
    for x, y, L, w, le in ((-150, 520, 120, 15, -24), (176, 470, 90, 12, 30), (205, 520, 60, 10, 12)): feather((x, y, 0), L, w, le, ru2, None, cut=.8)
    for i in range(18): x, y = R(-120, 120), R(230, 330); s = R(2, 8); block((x, y, ground_z(H, x, y) + s * .15), (s * R(1, 2), s, s * R(.2, .9)), rust, R(0, 90), .1, R(-30, 30), R(-20, 20), s * .1)
    for x, y, m in ((-2.4, 28, ('p_blue', '#2f62b5')), (12, 120, ('p_r', '#b5502c')), (16, 122, ('p_te', '#2f8f8a')), (24, 180, ('p_t', '#5a3a4c'))): person((x, y, ground_z(H, x, y) - .05), m, h=2, wind=.8)

@scene
def vault():
    wl, wl2, fl = ('p_wall~block16', '#4f6fa3'), ('p_wall2~block10', '#5f80b3'), ('d_floor~plate12', '#6482b0'); gd, gd2, iv = ('m_gold', '#e3ae3f'), ('p_gold2', '#c98a35'), ('p_iv', '#efe2c4'); hot = ('e_hot', '#fff0b8')
    slab([(-90, 1), (90, 1), (90, 230), (-90, 230)], -1, 0, fl); M = __import__('mathutils').Matrix; y0, zc, r = 190, 62, 50
    # back wall with a round mouth
    n = 48
    def ring(r0, r1, y, d, m, seg=48, a0=0, a1=360, ang=25): o = lathe([(r0, 0), (r1, 0), (r1, d), (r0, d), (r0, 0)], m, seg=seg, a0=a0, a1=a1, angle=ang); o.data.transform(M.Translation((0, y, zc)) @ M.Rotation(math.pi / 2, 4, 'X')); return o
    v = []; f = []
    for i in range(n):
        a = i / n * math.tau; c, s = math.cos(a), math.sin(a); k = min(100 / max(abs(c), 1e-6), (138 if s > 0 else 62) / max(abs(s), 1e-6)); v += [(c * r * 1.08, y0, zc + s * r * 1.08), (c * k, y0, zc + s * k)]
    mesh(v, [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * n), (2 * i + 2) % (2 * n)) for i in range(n)], wl, None)
    ring(r, r * 1.16, y0, 8, gd2); ring(r * 1.16, r * 1.24, y0, 4, wl2)
    for i in range(24): a = i / 24 * math.tau; ring(r * 1.05, r * 1.12, y0 - 8, 3, iv, 2, i * 15 + 3, i * 15 + 9)
    sheet(lambda u, v: ((u - .5) * 130, y0 + 46 + 0 * u, 130 * v), 2, 2, hot, None)
    # the door, rolled aside
    def door(o): o.data.transform(M.Translation((62, y0 - 15, zc - 1)) @ M.Rotation(math.pi / 2, 4, 'X')); return o
    door(lathe([(0, 13), (10, 13), (11, 9), (21, 9), (22, 5), (36, 5), (37, 8), (44, 8), (r, 3), (r, -9), (0, -9)], gd, seg=64, angle=20)); door(lathe([(22.5, 5.6), (35.5, 5.6)], ('p_dn', '#2a3d6b'), seg=64)); 
    for i in range(12): a = i / 12 * math.tau; door(tube([(math.cos(a) * 23, math.sin(a) * 23, 7), (math.cos(a) * 36, math.sin(a) * 36, 7)], 1.9, iv, 6)); door(tube([(math.cos(a + .26) * r * .93, math.sin(a + .26) * r * .93, 1), (math.cos(a + .26) * r * .93, math.sin(a + .26) * r * .93, 9)], 2.2, gd2, 8))
    # nave of slabs
    for s in (-1, 1):
        for i in range(6): y = 28 + i * 30; block((s * (52 + 0 * i), y, 75), (15, 13, 150), wl2, 0, 0); block((s * 46, y, 9), (22, 20, 18), wl, 0, .1); block((s * 46.5, y, 100), (8, 9, 46), gd2, 0, .0)
        block((s * 66, 110, 75), (6, 220, 150), wl); 
    for i in range(4): block((0, 28 + i * 45, 152), (120, 12, 14), wl2)
    for i in range(230):                  # tablets of salt
        s = 1 if i % 2 else -1; q = i // 2; x = s * (31 + (q % 4) * 4.6 + R(-.6, .6)); y = 34 + (q // 4) % 14 * 10.5 + R(-1, 1); h = R(2, 7) + 10 * _hh((q // 4) * 3 + s) * (1 if q % 4 > 0 else .3); block((x, y, h / 2), (3.9, 6.6, h), [('p_salt~strata1.2', '#dff0ea'), ('p_salt2~strata1.2', '#9fd6dd'), ('m_g3~strata1.2', '#e3ae3f')][int(rng.integers(3))], R(-7, 7))
    person((-4, 96, 0), ('p_blue', '#2f62b5'), h=4.4, yaw=-4, wind=.35, cell=.045)

@scene
def observatory():
    wl, br, dk = ('p_wall~plate16', '#5e5590'), ('m_br', '#d8a94c'), ('p_dk', '#352a55'); iv = ('p_iv', '#efe0c8'); fl = ('d_fl', '#8d7fb8'); r = 100; cy = 118
    for i in range(40):                   # dome with an open slit facing us
        a = i * 9 + 4.5; m = (a - 90 + 180) % 360 - 180
        if abs(m) < 14: pr = [(r, 0), (r, 34), (r * .985, 38)]
        else: pr = [(r * math.cos(t), 34 + r * math.sin(t)) for t in np.linspace(0, math.pi / 2 * .97, 10)]; pr = [(r, 0)] + pr
        lathe(pr, wl, (0, cy, 0), 2, a0=a - 4.5, a1=a + 4.5, angle=20)
    # slit runs over the crown towards the far wall
    for s in (-1, 1): P = [(s * 25.5, cy + 97 * math.cos(t), 34 + 97 * math.sin(t)) for t in np.linspace(0, math.pi * .60, 26)]; tube(P, 2.6, br, 4, angle=30, up=(1, 0, 0))
    lathe([(r, 0), (r * .93, 0), (r * .93, 9), (r * .97, 11), (r, 11)], ('p_bs', '#7a6aa6'), (0, cy, 0), 60); lathe([(r * .99, 32), (r * .95, 32), (r * .95, 37), (r * .99, 37)], br, (0, cy, 0), 60)
    slab([(math.cos(i / 60 * math.tau) * r, math.sin(i / 60 * math.tau) * r) for i in range(60)], -1, 0, fl, (0, cy, 0))
    for q, w in ((88, .8), (70, .5), (46, .8)): lathe([(q, .12), (q + w, .12)], ('d_ln', '#d8a94c'), (0, cy, 0), 90)
    for i in range(36): a = i * 10; lathe([(70, .1), (88 if i % 3 else 78, .1)], ('d_ln', '#d8a94c'), (0, cy, 0), 1, a0=a, a1=a + .35)
    # the great glass on its yoke
    c = A(0, cy - 4, 56); d = A(.10, .62, .78); d /= np.linalg.norm(d); P = lambda t: c + d * t
    tube([P(-34), P(-30), P(-30), P(-8)], [5.5, 5.5, 8, 8.5], br, 24, angle=25); tube([P(-8), P(34)], [10, 11], iv, 24, angle=25); tube([P(34), P(38), P(38), P(66), P(66), P(71)], [11, 11, 13.5, 14.5, 17, 17], br, 24, angle=25); tube([P(71), P(71.6)], [15, 15], ('e_lens', '#bff0e2'), 24)
    for t in (2, 14, 26): tube([P(t), P(t + 2.4)], [11.6, 11.6], br, 24, angle=25)
    for s in (-1, 1): tube([(s * 30, cy, 0), (s * 26, cy, 22), (s * 19, cy - 2, 44), (s * 13, cy - 4, 57)], [8, 6, 5, 6], dk, 6); 
    o = lathe([(20, -2), (23, -2), (23, 2), (20, 2), (20, -2)], br, seg=48, angle=25); M = __import__('mathutils').Matrix; o.data.transform(M.Translation(c) @ M.Rotation(math.radians(-52), 4, 'X'))
    lathe([(40, 0), (40, 3), (35, 3), (35, 6), (30, 6), (30, 9), (0, 9)], ('p_st', '#7a6aa6'), (0, cy, 0), 40)
    for i, q in enumerate((30, 41, 53)):    # orrery arms
        a = [200, 318, 250][i]; x, y = math.cos(math.radians(a)) * q, cy - 4 + math.sin(math.radians(a)) * q; tube([(0, cy - 4, 14 + i * 5), (x, y, 14 + i * 5), (x, y, 19 + i * 6)], .55, br, 6); ball((x, y, 22 + i * 6), [3.4, 5, 2.6][i], [('p_o1', '#c8553a'), ('p_o2~strata2', '#e9b46a'), ('p_o3', '#4fa39c')][i])
    for x, y, yw in ((-20, 50, -20), (-25, 53, -50), (24, 60, 30), (14, 44, 10)): person((x, y, 0), iv if x != 24 else ('p_v', '#a05a7c'), h=5.6, yaw=yw, wind=.08, staff=2.3, cell=.05)
    person((-2.5, 46, 0), ('p_blue', '#2f62b5'), h=5.4, wind=.2, cell=.045)

@scene
def arena():
    salt = ('d_salt~crack30', '#f6ead2'); bone, bo2 = ('p_bone~strata22', '#ecd9b4'), ('p_bo2', '#d9bb8c'); st, st2 = ('p_st~block6', '#c97a4e'), ('p_st2', '#a8573c'); cr, te = ('p_cr', '#b3262b'), ('p_te', '#2f8f8a'); dk = ('p_dk', '#4a2a36')
    cx, cy, r = 0, 300, 190
    slab([(math.cos(i / 90 * math.tau) * 1500, 300 + math.sin(i / 90 * math.tau) * 1500) for i in range(90)], -3, 0, salt); sp = []
    for t in range(7): r0 = r + t * 13; z = 16 + t * 9; lathe([(r0, z - 9 if t else 0), (r0, z), (r0 + 13, z)], st if t % 2 == 0 else st2, (cx, cy, 0), 140, a0=-56, a1=236, angle=25)
    lathe([(r + 91, 70), (r + 91, 84), (r + 97, 84), (r + 97, 0)], st2, (cx, cy, 0), 120, a0=-56, a1=236)
    for i in range(2600): t = int(rng.integers(0, 7)); a = math.radians(R(8, 172)); q = r + t * 13 + R(3, 10); sp.append((cx + math.cos(a) * q, cy + math.sin(a) * q, 16 + t * 9))
    crowd(sp, [('p_c1', '#efe0c0'), ('p_c2', '#8a3f38'), te, ('p_c4', '#e0a030'), dk], 5.0, .1, dyaw=180, cell=.22)
    for i in range(11):                   # leviathan ribs meeting over the ring
        a = math.radians(-14 + i * 20.8); ca, sa = math.cos(a), math.sin(a); L = 1 - .06 * abs(i - 5) + (.0 if i != 7 else -.35); q = [(r + 92, 0), (r + 112, 90), (r + 96, 190), (r + 30, 290), (r - 70, 350)]; t = np.linspace(0, 1, 24) * L; rr = np.interp(t, np.linspace(0, 1, 5), [k[0] for k in q]); zz = np.interp(t, np.linspace(0, 1, 5), [k[1] for k in q]); rr = np.convolve(np.pad(rr, 3, 'edge'), np.ones(7) / 7, 'valid'); zz = np.convolve(np.pad(zz, 3, 'reflect', reflect_type='odd'), np.ones(7) / 7, 'valid')
        tube(np.stack([cx + ca * rr, cy + sa * rr, zz], 1), np.linspace(15, 1.5 if L > .8 else 8, 24) * (1 + .06 * np.sin(np.arange(24) * 2.6)), bone, 8)
        b = a + math.radians(10.4); x, y = cx + math.cos(b) * (r + 84), cy + math.sin(b) * (r + 84)
        if 0 < i < 10: yw = math.degrees(b) - 90; tube([(x, y, 84), (x, y, 178)], 1.4, dk, 5); sheet(lambda u, v: (x + math.cos(math.radians(yw)) * (u * 26) , y + math.sin(math.radians(yw)) * (u * 26) + 3 * np.sin(u * 7 + v * 3), 175 - v * 62 * (1 - .35 * np.abs(u - .5) * 2) - 3 * u), 20, 20, cr if i % 2 else te, 60)
    prism([(-30, 0), (-30, 60), (-18, 78), (18, 78), (30, 60), (30, 0)], -14, 20, ('p_gate~block6', '#d99a64'), (cx, cy + r - 4, 0)); prism([(-17, 0), (-17, 44), (-9, 56), (9, 56), (17, 44), (17, 0)], -16, -12, dk, (cx, cy + r - 4, 0))
    tube([(-60, 250, 0), (-60, 250, 0.01)], .1, dk, 4)
    crown_k = 15; crownship((58, 330, 34), crown_k, ('p_iron', '#4f4652'), ('p_burn', '#d9622b'), ('e_hot', '#ffd27a'), 20); kestrel((-44, 236, 26), 15, -52, 14, 6)

@scene
def defeat():
    sand = ('d_sand~dune5', '#a8485a'); bl, bl2, iv, dk = ('p_bl', '#3d63ad'), ('p_bl2', '#2d4a8a'), ('p_iv', '#e9d5b8'), ('p_dk', '#33203a')
    def H(x, y): return dunes(x, y, 80, .11, 60, .9, 21) * sstep(24, 150, y) + dunes(x, y, 26, .05, 70, .8, 9) * .4 + 5 * np.exp(-(((x - 2) / 16) ** 2 + ((y - 62) / 12) ** 2)) + 40 * sstep(900, 4000, y) * fbm(x / 500, y / 500) - 4.5
    terrain((0, 0), H, sand, 3, 9000, half=36)
    # a wing of the Kestrel, upright in the sand like a grave marker
    b = (3, 64, 0)
    for i, (L, w, le) in enumerate([(39, 3.1, -21), (44, 3.4, -11), (47, 3.6, -1.5), (42, 3.5, 9), (36, 3.3, 20), (28, 3.0, 32), (20, 2.7, 45)]): feather((b[0] + (i - 3) * 1.9, b[1] + i * .7, -3), L, w, le, bl if i % 2 else bl2, iv, .16, cut=[1, 1, .74, 1, 1, .6, 1][i], curl=.07)
    tube([(-6, 62, -1), (0, 61, 2.6), (8, 61.4, 3.8), (16, 63, 2.0), (22, 65, -2)], [2.2, 2.8, 2.5, 1.7, .6], iv, 8)
    tube([(-17, 44, -2.6), (-14.4, 45, .4), (-11, 47, 2.2), (-8, 49, 1.2), (-6, 50, -2)], [.3, 1.3, 1.9, 1.6, .8], ('p_hu~plate2', '#3d63ad'), 8, angle=25); tube([(-13.6, 45, 1.2), (-11.6, 46.2, 3.2), (-9.6, 47.6, 2.9)], [.3, 1.0, .4], ('g_cn', '#234a5f'), 6)
    for i in range(20): x, y = R(-20, 26), R(34, 80); s = R(.3, 1.6); block((x, y, ground_z(H, x, y) + s * .2), (s * R(1, 2.4), s, s * .35), [bl, iv, dk][i % 3], R(0, 180), .1, R(-40, 40), R(-30, 30), s * .15)
    x, y = -3.4, 26.; z = ground_z(H, x, y); tube([(x, y, z - .3), (x + .25, y, z + 2.9)], .06, dk, 6); sheet(lambda u, v: (x + .22 + u * 2.5, y + .28 * np.sin(u * 7 + v * 2), z + 2.8 - v * 1.5 * (1 - .3 * u) - .5 * u ** 2 + .1 * np.sin(u * 9)), 40, 14, ('p_cloak', '#2f62b5'), 60)
    for i in range(3): puffs([(12 + i * 5, 68, 2 + i), (20 + i * 9, 72, 24), (40 + i * 14, 80, 52)], [1.2, 9], ('p_smk', '#6d3a5a'), 30)

@scene
def victory():
    sand = ('d_sand~dune6', '#f0b98a'); st, tr, bl, dk = ('p_ks~strata16', '#f7e6cb'), ('p_ktr', '#e3ae6a'), ('p_kbl', '#2f62b5'), ('p_kdk', '#8a5a7c')
    def H(x, y): return dunes(x, y, 95, .09, 62, .9, 5) * sstep(40, 160, y) + 52 * np.exp(-((x / 300) ** 2 + ((y - 900) / 170) ** 2)) + 60 * sstep(1500, 5000, y) * fbm(x / 700, y / 700) - 7 + (6.2 - .012 * (x + 2) ** 2) * np.exp(-((y - 40) / 13) ** 2)
    terrain((0, 0), H, sand, 3, 12000, half=36); keep((0, 880, 40), 1.0, st, tr, bl, dk, None)
    for x, y, h in ((-150, 760, 150), (150, 760, 150), (-95, 700, 120), (95, 700, 120)):   # banners on the plain
        z = ground_z(H, x, y); tube([(x, y, z - 5), (x, y, z + h)], 1.6, dk, 6); sheet(lambda u, v: (x + u * 34, y + 4 * np.sin(u * 7 + v * 2), z + h - 3 - v * (h * .6) * (1 - .5 * np.abs(u - .5)) - u * 3), 24, 24, bl if x < 0 else ('p_tb', '#2f8f8a'), 60)
    sp = []
    for i in range(120): x = R(-22, 22); y = 38.5 + R(-1.6, 6); sp.append((x, y, ground_z(H, x, y) - .05))
    crowd([s for s in sp if abs(s[0] + 3.0) > 1.5], [('p_c1', '#b5502c'), ('p_c2', '#2f8f8a'), ('p_c3', '#7a4a6c'), ('p_c4', '#e0a030'), ('p_c5', '#5a3a5c')], 1.9, .45, dyaw=25, cell=.05, arms=.5)
    x, y = -3.0, 36.6; person((x, y, ground_z(H, x, y) - .05), bl, h=2.25, wind=1.0, cell=.03)
    for i, (dx, dy) in enumerate([(0, 0), (-1, -1), (1, -1), (-2, -2), (2, -2), (-3, -3), (3, -3)]): kestrel((62 + dx * 30, 520 + dy * 26, 330 - abs(dx) * 14), 15, -22, 14, 4)

if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:]
    for n in (SCENES if names == ['all'] else names): begin(); SCENES[n](); export(os.path.join(out, n + '.glb'))
