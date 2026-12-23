"""SHIPS-A sprites: Corvane, Ashguard and Throne fleets, bosses 1-2, captains, turrets.
  <bpy python> ships_a.py boss_1 e_corvane_fighter ...   render some     (all = everything)
  options: --out DIR   --scale .5 (preview size)   --samples N
Every ship is its own function; SIZES holds the longest side in px. Nose = +Y, exported nose-down.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ships_a_kit import *

SIZES = {}
SHIPS = {}
def ship(px, det=1.0, **kw):
    def d(f): SIZES[f.__name__] = px; SHIPS[f.__name__] = (f, det, kw); return f
    return d

# ---------------------------------------------------------------- faction paint boxes
class Corvane:
    def __init__(s):
        s.main = paint('orange', (.54, .145, .028)); s.deep = paint('rust', (.27, .058, .018), grime=.7); s.iron = paint('iron', (.12, .105, .10), rough=.5, metallic=.6, wear=.8)
        s.dark = paint('works', (.05, .045, .045), rough=.55, metallic=.6, wear=.5, seams=0); s.trim = bare('brass', (.62, .36, .13)); s.steel = bare('steel', (.42, .40, .38), rough=.3)
        s.hot = ember('hot', (1, .30, .03), (.9, .05, .004), 1.7); s.lamp = glow('lamp', (1, .33, .05), 1.8); s.melt = molten('melt', strength=3.2)
class Ashguard:
    def __init__(s):
        s.main = paint('lacquer', (.055, .045, .055), rough=.3, metallic=.3, wear=.55, coat=.8, grime=.4); s.red = paint('crimson', (.56, .022, .03), rough=.36, coat=.4, grime=.5)
        s.deep = paint('oxblood', (.22, .012, .018), rough=.4, grime=.6); s.dark = paint('works', (.05, .042, .046), rough=.5, metallic=.6, wear=.6, seams=0); s.trim = bare('gold', (.86, .52, .14), rough=.28)
        s.steel = bare('steel', (.36, .33, .34), rough=.28); s.hot = ember('hot', (1, .13, .05), (.75, .006, .008), 1.7); s.lamp = glow('lamp', (1, .45, .14), 1.8); s.iron = s.dark
class Throne:
    def __init__(s):
        s.main = paint('ivory', (.80, .70, .54), rough=.42, metallic=.1, wear=.35, grime=.55, chips=.25, edge=(.95, .9, .8)); s.navy = paint('navy', (.035, .085, .27), rough=.36, coat=.4, grime=.5)
        s.dark = paint('works', (.05, .055, .075), rough=.5, metallic=.6, wear=.5, seams=0); s.trim = bare('gold', (.88, .56, .17), rough=.27); s.steel = bare('steel', (.5, .5, .52), rough=.28)
        s.hot = ember('hot', (1, .62, .2), (.95, .27, .04), 1.7); s.lamp = glow('lamp', (1, .68, .3), 1.8); s.deep = s.navy; s.iron = s.dark; s.red = s.navy

def thruster(x, y, z, r, c, sym=True, l=.4):
    """bell nozzle pointing aft"""
    def lay(o): o.data.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); return mirror(o) if sym else o
    lay(lathe([(r * .7, -.05), (r * .8, l * .3), (r * .66, l * .4), (r * .8, l * .6), (r, l), (r * .86, l), (r * .6, l * .6)], c.dark, seg=24)); lay(lathe([(r * .86, l * .34), (r * .86, l * .46)], c.trim, seg=24, bevel=.004)); lay(lathe([(r * .84, l * .93), (r * .5, l * .97)], c.hot, seg=20, bevel=0))

def lancet(x, y, z, w, l, c, ang=0, sym=False, hot=None):
    """glowing gothic window with a trim frame; point towards +Y"""
    o = poly([(w / 2, -l / 2), (w / 2, l * .12), (w * .36, l * .3), (0, l / 2)], True); f = lambda p: mov(rot(p, ang), x, y)
    slab(f(grow(o, w * .28).difference(o)), z, .06, c.trim, ch=.012, sym=sym); slab(f(o), z, .025, hot or c.hot, ch=0, bevel=0, sym=sym); slab(f(sbox(-w * .07, -l / 2, w * .07, l / 2)), z, .045, c.dark, ch=0, sym=sym)

def rosette(x, y, z, r, c, hot=None, n=12, trim=None):
    """rose window / furnace grate: spokes over a glowing disc"""
    trim = trim or c.trim; ring(r, r * .16, z, .13, trim, (x, y), .02); slab(disc(r * .9, (x, y)), z, .02, hot or c.hot, ch=0, bevel=0); ring(r * .52, r * .09, z + .03, .06, trim, (x, y), .01)
    merged([(x + r * .68 * math.cos(a), y + r * .68 * math.sin(a), z + .05, r * .36, r * .055, .05, math.degrees(a)) for a in (i / n * math.tau for i in range(n))], trim, .004); lathe([(r * .2, 0), (r * .2, .1), (r * .1, .16), (0, .17)], trim, (x, y, z), 20)

# ================================================================ BOSSES
@ship(1100)
def boss_1():
    """Harrowcrown: a crown forged as a fortress. The gun-rampart is the band, five furnace naves are the tines."""
    c = Corvane(); B = (0, -2.35); on = lambda r, a: (B[0] + r * math.cos(math.radians(a)), B[1] + r * math.sin(math.radians(a)))
    # --- keel plate and shadowed works
    web = poly([(0, -1.5), (.42, -1.35), (.62, -1.62), (1.0, -1.45), (1.12, -1.05), (1.5, -1.3), (1.85, -1.1), (2.1, -.5), (1.9, .4), (0, 1.0)], True)
    slab(web, -.45, .25, c.iron, ch=.08); machinery(grow(web, -.12), -.2, [c.dark], .13, (.03, .12), .7)
    # --- tines
    def tine(base, a, L, w, big):
        with Group() as g:
            n = 8 if big else 7; ys = [.15 - L * .76 * i / n for i in range(n + 1)]; wd = lambda y: w * (1.0 - .45 * (.15 - y) / (L * .72))
            out = poly([(w * 1.2, .15), (w * 1.2, -L * .22), (w * .85, -L * .55), (w * .62, -L * .74), (w * 1.05, -L * .82), (w * .55, -L * .9), (0, -L)], True)
            slab(out, -.2, .3, c.iron, ch=.05); slab(grow(out, -.045), .05, .08, c.trim, ch=.02)
            for i in range(n):          # overlapping roof bays stepping down towards the tip
                a0, a1 = ys[i], ys[i + 1]; wa, wb = wd(a0), wd(a1); h = .62 - .04 * i
                gable([(a1 - .03, wb * .94, h * .88, .1), (a0 - .035, wa * .94, h, .1)], c.main if i % 3 != 1 else c.deep, .3)
                gable([(a0 - .045, wa * 1.1, h + .07, .08), (a0 + .01, wa * 1.1, h + .07, .08)], c.iron, .36)
                if i: merged([(s * wa * .5, (a0 + a1) / 2 + k * .07, h * .76, .03, .035, .05, 0) for s in (-1, 1) for k in (-.8, .8)], c.lamp, 0)
                spire(w * 1.13, a0 - .02, .1, .06 if i % 2 else .085, .4 if i % 2 else .62, c.iron, c.trim, sym=True)
            gable([(ys[-1], .035, .1, .33), (ys[0], .045, .12, .6)], c.trim, .5)
            hy = -L * .84; hd = poly([(w * .5, hy + L * .1), (w * 1.02, hy + .02), (w * .5, hy - L * .07), (0, -L + .04)], True)
            slab(hd, .1, .3, c.main, ch=.13, slope=1.2); lathe([(w * .46, 0), (w * .46, .1), (w * .32, .14)], c.trim, (0, hy + .02, .36), 24); lathe([(w * .33, 0), (w * .2, .06), (.001, .09)], c.hot, (0, hy + .02, .44), 20, 0)
            for q in (-1, 1): slab(poly([(q * w * .72, hy + .06), (q * w * .9, hy + .02), (q * w * .5, hy - L * .055), (q * w * .42, hy - L * .05)]), .3, .1, c.iron, ch=.02)
        g.turn(a).xf(Matrix.Translation((*base, 0))); return g
    tine((0, -.42), 0, 2.35, .34, True)
    tine(on(2.62, 71), 15, 2.35, .27, False).mirrored(); tine(on(2.66, 53), 33, 2.05, .24, False).mirrored()
    # --- side aisles between the tines: low slate roofs with lit clerestories, ending in smoke stacks
    for (x, y), a, L, w in (((.52, -.2), 8, 1.35, .15), ((1.22, -.32), 24, 1.2, .16)):
        with Group() as g:
            n = 6
            for i in range(n): gable([(-L * (i + 1) / n + .012, w, .26, -.1), (-L * i / n - .012, w, .28, -.1)], c.iron if i % 2 else c.deep, .3)
            merged([(s * w * .52, -L * (i + .5) / n, .1, .05, .09, .04, 0) for s in (-1, 1) for i in range(n)], c.lamp, 0)
            lathe([(w * 1.1, 0), (w * 1.1, .3), (w * .95, .36), (w * .95, .62), (w * 1.12, .68), (w * 1.12, .8), (w * .8, .8), (w * .75, .5)], c.iron, (0, -L - .12, -.2), 20); lathe([(w * .97, .5), (w * .97, .56)], c.trim, (0, -L - .12, -.2), 20); slab(disc(w * .8, (0, -L - .12)), .35, .02, c.hot, 0, bevel=0); merged([(0, -L - .12, .4, w * 1.6, .025, .03, k) for k in (0, 60, 120)], c.dark, 0)
        g.turn(a).xf(Matrix.Translation((x, y, 0))); g.mirrored()
    # --- the band: a curved rampart
    slab(sector(2.5, 3.42, 41, 139, B, 48), -.3, .5, c.iron, ch=.06)
    slab(sector(2.55, 2.68, 41.5, 138.5, B, 48), .1, .42, c.trim, ch=.035); slab(sector(3.27, 3.37, 41.5, 138.5, B, 48), .1, .24, c.trim, ch=.03)
    rivets(arc(2.615, 42, 138, 60, B), .52, .075, .011, c.iron)
    for i in range(8):
        a0 = 42.2 + i * 11.95; a1 = a0 + 10.9
        if i in (3, 4): continue
        q = sector(2.73, 3.23, a0, a1, B, 8); slab(q, .15, .26, c.main, ch=.07); rivets(rim(q, .085), .41, .085, .011, c.trim); m = (a0 + a1) / 2
        rosette(*on(2.99, m), .39, .17, c, n=8)
        for e in (a0 - .55, a1 + .55): merged([(*on(2.99, e), .32, .8, .06, .32, e)], c.iron, .02); spire(*on(3.33, e), .3, .07, .4, c.iron, c.trim)
    slab([sector(3.38, 3.54, a, a + 2.6, B, 4) for a in np.arange(43, 137, 4.55) if not 75 < a < 103], -.1, .4, c.iron, ch=.03)
    for a in (48, 60, 72): 
        x, y = on(3.38, a); gun(x, y, -.02, .42, .05, c.steel, c.trim, c.hot, True, (a - 90) * .6)
    # --- horns at the band ends
    horn = poly(curve([(1.95, -.05), (2.3, -.42), (2.72, -.2), (2.9, .5), (2.62, 1.42), (2.62, 1.42), (2.6, .75), (2.36, .32), (2.05, .3), (2.05, .3)], 7))
    slab(horn, -.12, .5, c.iron, ch=.07, sym=True); slab(grow(horn, -.07), .3, .3, c.main, ch=.1, sym=True); lathe([(.2, 0), (.2, .16), (.14, .22)], c.trim, (2.38, -.08, .5), 8, sym=True); lathe([(.13, 0), (.06, .07), (.001, .08)], c.hot, (2.38, -.08, .71), 20, 0, sym=True)
    # --- the furnace maw
    maw = poly([(.8, .5), (.9, .88), (.66, 1.42), (.36, 1.68), (0, 1.74)], True); slab(maw, -.25, .72, c.iron, ch=.09)
    mouth = poly([(.42, .86), (.5, 1.02), (.36, 1.36), (0, 1.48)], True); slab(grow(maw, -.08).difference(grow(mouth, .05)), .4, .24, c.main, ch=.07)
    slab(grow(mouth, .055).difference(mouth), .4, .3, c.trim, ch=.02); slab(mouth, .46, .06, c.melt, ch=0, bevel=0)
    for i in range(-3, 4): gable([(.87, .026, .16, .5), (1.47 - abs(i) * .035, .02, .13, .5)], c.dark, .4, at=(i * .118, 0, 0))
    rivets(rim(maw, .125), .635, .1, .013, c.trim)
    for x, y, l in ((.7, 1.25, .75), (.44, 1.5, .5)): gable([(y, .1, .3, .05), (y + .16, .09, .28, .05), (y + l, .008, .06, .12)], c.steel, .3, sym=True, at=(x, 0, 0)); merged([(x, y + .12, .3, .23, .06, .16, 0)], c.trim, .01, True)
    # --- the great crucible, jewel of the crown
    C = (0, .12); lathe([(.78, 0), (.78, .34), (.68, .46), (.56, .46)], c.iron, (*C, .1), 12, .015, phase=.5); lathe([(.6, .1), (.6, .56), (.53, .64), (.46, .64), (.44, .3)], c.trim, (*C, .1), 48)
    lathe([(.47, 0), (.3, .03), (.001, .05)], c.melt, (*C, .57), 32, 0)
    with Group() as g: gable([(-.6, .05, .2, .5), (-.4, .035, .32, .5), (-.18, .02, .3, .5)], c.iron, .4, at=(*C, 0)); spire(C[0], C[1] - .67, .45, .09, .42, c.main, c.trim)
    g.copies(range(45, 360, 45), C); lathe([(.19, .1), (.19, .24), (.12, .3), (.001, .32)], c.trim, (*C, .5), 8)

def blade(L, w, c, at, a, z=0, body=None, inlay=True, sym=True, back=.35, h=.2, edge=.035, iw=1., seg=0):
    """lacquered feather-blade with a gold edge, pointing +Y locally, turned a degrees about its root"""
    o = poly(curve([(-w * .45, 0), (-w * .45, 0), (-w * .62, L * .3), (-w * .42, L * .68), (0, L), (0, L), (w * .3, L * .7), (w * .42, L * .32), (w * .4, 0), (w * .4, 0)], 7))
    with Group() as g:
        slab(o, z, h * .5, c.trim, ch=.02); q = grow(o, -edge * DET); 
        if seg:         # overlapping feather plates instead of one ridge
            ln = [[(-w, L * k - .3 * w), (0, L * k + .25 * w), (w, L * k - .3 * w)] for k in np.linspace(.2, .8, seg)]
            for i, qq in enumerate(sorted(cut(q, ln, .022), key=lambda r: r.centroid.y)): slab(qq, z + h * .3, h * (.95 - .09 * i), body or c.main, ch=.05, slope=.8)
            rivets(arc(0, 0, 0, 1) if 0 else [(w * .33, L * .06), (w * .3, L * .32), (w * .2, L * .6)], z + h * 1.1, .1, .011, c.trim)
        else: slab(q, z + h * .3, h * .75, body or c.main, ch=w * .3 if w * .3 >= .2 else w * .3 / DET, slope=.55)
        if inlay:
            t = poly([(-w * .15 * iw, L * back), (-w * .05, L * .76), (w * .04 * iw, L * back), (0, L * .12), (-w * .12 * iw, L * .12)]); slab(grow(t, .016), z + h * (1.2 if seg else 1.0), .03, c.trim, ch=.008); slab(t, z + h * (1.24 if seg else 1.04), .04, c.red, ch=.015)
    g.turn(a).xf(Matrix.Translation((*at, 0))); return g.mirrored() if sym else g

def sunburst(x, y, z, r0, r1, n, c, r2=None, wavy=True, phase=0, mat=None, skip=None):
    """gold rays: straight long ones between short flamed ones"""
    r2 = r2 or r1 * .78
    for i in range(n):
        a = 360 * (i + phase) / n
        if skip and skip(a % 360): continue
        w = math.pi * r0 / n * .92
        if i % 2 == 0: gable([(r0 * .9, w, .1 + r1 * .06, z), (r1, .006, .02, z)], mat or c.trim, .15, .004, at=(x, y, 0), ang=a - 90)
        else:
            k = (r2 - r0); pts = curve([(-w * .8, r0 * .9), (-w * .25, r0 + k * .3), (-w * .75, r0 + k * .62), (0, r2), (0, r2), (-w * .05, r0 + k * .6), (w * .75, r0 + k * .3), (w * .8, r0 * .9)], 6); slab(mov(rot(poly(pts), a - 90), x, y), z, .07, mat or c.trim, ch=.02)

@ship(1100)
def boss_2():
    """Sunspear: every line radiates from a captive sun; the prow is one immense gilded lance."""
    c = Ashguard(); S = (0, .55)
    # --- blade wings, raked like rays
    for L, w, a, z in ((1.85, .52, -97, -.1), (2.3, .66, -119, .0), (2.6, .7, -143, .1)): blade(L, w, c, (S[0] + .3 * math.sin(math.radians(-a)), S[1] + .3 * math.cos(math.radians(a)) - .15), a, z, iw=1.8, seg=5)
    # --- keel hull
    h0 = poly([(.3, .9), (.56, .3), (.5, -.5), (.72, -1.15), (.6, -1.9), (.3, -2.25), (0, -2.3)], True); slab(h0, -.35, .4, c.dark, ch=.08); machinery(grow(h0, -.06), .05, [c.dark, c.steel], .1, (.02, .07), .8)
    decks = [[(0, .2), (.42, .1), (.44, -.3), (.14, -.46), (0, -.46)], [(.17, -.52), (.45, -.38), (.44, -.62), (.6, -1.0), (.2, -.92)], [(.24, -1.0), (.64, -1.1), (.64, -1.4), (.56, -1.82), (.26, -1.6)], [(.24, -1.7), (.5, -1.92), (.3, -2.18), (.14, -2.2)]]
    armor(poly(decks[0], True), .1, .24, c.main, c.trim, .03, .07); [armor(poly(d), .08, .24, c.main if i != 1 else c.red, c.trim, .028, .06, sym=True) for i, d in enumerate(decks[1:])]
    for i in range(7):      # crimson spine, seven bays
        y = -.42 - i * .235; w = .17 + .012 * i; gable([(y - .2, w, .32 - .01 * i, .22), (y, w * .95, .34 - .01 * i, .22)], c.red, .3); gable([(y - .235, w * 1.16, .36, .2), (y - .2, w * 1.16, .36, .2)], c.trim, .3)
    for x, y, s in ((.31, -.18, .17), (.43, -1.3, .19)): turret(x, y, .3, s, c.main, c.trim, c.steel, 2, 0, c.hot, True, 1.7)
    rivets([(.5, -.5), (.68, -1.1), (.6, -1.8)], .1, .08, .011, c.trim, True); lamps([(.4, .05), (.42, -.28)], .34, .07, c.lamp, sym=True); lamps([(.3, -1.12), (.31, -1.58)], .33, .065, c.lamp, sym=True)
    # stern keep
    lathe([(.3, 0), (.3, .3), (.22, .4), (.22, .62), (.14, .7), (.001, .72)], c.main, (0, -1.98, .2), 8, .012, phase=.5); lathe([(.24, .38), (.24, .44)], c.trim, (0, -1.98, .2), 8, phase=.5); lathe([(.1, .7), (.05, .76), (.001, .77)], c.hot, (0, -1.98, .2), 16, 0)
    for x, y, r in ((.17, -2.25, .13), (.46, -1.98, .11)): thruster(x, y, -.1, r, c, l=.34)
    # --- the captive sun
    sunburst(*S, .12, .84, 1.72, 30, c, 1.36, skip=lambda a: 212 < a < 328); slab(sector(.6, .86, -30, 210, S, 40), .16, .12, c.main, ch=.03); slab(sector(.84, .89, -30, 210, S, 40), .16, .14, c.trim, ch=.015); lathe([(.62, 0), (.62, .22), (.54, .3), (.46, .3), (.42, .1)], c.trim, (*S, .22), 64); ring(.7, .05, .22, .14, c.main, S, .012, n=24); rivets(arc(.545, 0, 360, 60, S), .52, .11, .013, c.red)
    lathe([(.44, .1), (.36, .2), (.2, .27), (.001, .3)], molten('sun', 5, 2.4, .5, (1, .3, .06), (1, .03, .01)), (*S, .22), 48, 0)
    for i in range(12): gable([(.2, .02, .05, .5), (.46, .035, .08, .46)], c.main, .4, at=(*S, 0), ang=i * 30 + 15)
    lathe([(.17, .2), (.17, .32), (.1, .38), (.001, .38)], c.trim, (*S, .22), 12); lathe([(.085, .36), (.04, .42), (.001, .42)], c.hot, (*S, .22), 16, 0)
    # --- the lance
    gable([(1.0, .34, .46, .1), (1.35, .29, .44, .1), (1.95, .19, .36, .1)], c.main, .35); gable([(1.05, .1, .1, .5), (1.95, .06, .1, .4)], c.red, .3)
    for y, w in ((1.12, .36), (1.36, .325), (1.62, .28), (1.9, .235)): gable([(y - .035, w, .5 - (y - 1.1) * .12, .08), (y + .035, w * .97, .5 - (y - 1.1) * .12, .08)], c.trim, .35)
    tip = poly([(.09, 1.9), (.13, 2.1), (.33, 2.4), (.24, 2.75), (.11, 3.35), (0, 4.0)], True); slab(tip, .06, .2, c.trim, ch=.025); slab(grow(tip, -.035), .18, .3, c.main, ch=.14, slope=1.3)
    slab(poly([(.022, 2.02), (.05, 2.42), (.026, 3.0), (0, 3.6)], True), .42, .07, c.hot, ch=0, bevel=0); slab(grow(poly([(.022, 2.02), (.05, 2.42), (.026, 3.0), (0, 3.6)], True), .022), .4, .06, c.trim, ch=.01)
    slab(poly(curve([(.1, 2.12), (.3, 2.16), (.66, 1.86), (.66, 1.86), (.52, 2.26), (.24, 2.42), (.24, 2.42)], 5)), .08, .2, c.trim, ch=.05, sym=True)
    slab(poly([(.26, 1.05), (.5, 1.42), (.3, 2.02), (.22, 1.5)]), .05, .3, c.red, ch=.06, sym=True)

@ship(800)
def cap_vashti():
    """Privateer: a lean gun-deck galleon with boarding claws forward and torn sail-fins aft."""
    c = Corvane(); cl = cloth('canvas', (.42, .075, .035), .66, 1.6)
    # torn sail-fins on raked spars
    for i, (a, b, d, e) in enumerate((((.35, -.15), (2.0, -.78), (1.75, -1.75), (.45, -1.05)), ((.4, -1.05), (1.72, -1.95), (1.2, -2.7), (.4, -1.85)))):
        z = .02 - .1 * i; sail((*a, z), (*b, z - .05), (*d, z - .05), (*e, z), cl, .16, .42, seed=5 + i, scallop=4); spar((*a, z + .05), (*(Vector(b) * 1.06), z), .05, c.iron)
        for k in (.25, .5, .75, 1.): p, q = Vector(a).lerp(Vector(b), k), Vector(e).lerp(Vector(d), k); spar((*p, z + .06), (*p.lerp(q, 1.02), z + .02), .026, c.trim)
        lathe([(.06, 0), (.06, .1), (.001, .16)], c.trim, (*(Vector(b) * 1.03), z), 8, sym=True)
    # keel and hull
    h = poly(curve([(0, 2.35), (0, 2.35), (.24, 1.75), (.42, 1.0), (.5, .2), (.48, -.7), (.62, -1.3), (.62, -1.3), (.46, -1.95), (.46, -1.95), (0, -2.1), (0, -2.1)], 6), True); slab(h, -.35, .45, c.iron, ch=.09)
    deck = grow(h, -.05); ln = [[(-1, y - .16), (0, y), (1, y - .16)] for y in (1.55, 1.05, .55, .05, -.45, -.95, -1.45)]; ln += [[(s * .19, 3), (s * .21, -3)] for s in (-1, 1)]
    for q in cut(deck, ln, .035):
        inner = abs(q.centroid.x) < .15; slab(q, .06, .2 if not inner else .12, c.main if not inner and int((q.centroid.y + 5) * 2) % 3 else (c.deep if not inner else c.iron), ch=.045)
    # prow blade
    slab(poly([(.06, 1.3), (.13, 1.7), (.05, 2.2), (0, 2.72)], True), .1, .3, c.steel, ch=.05); gable([(.75, .13, .3, .15), (1.6, .075, .26, .15)], c.main, .3); [gable([(y - .03, .16 - .02 * i, .33, .13), (y + .03, .155 - .02 * i, .33, .13)], c.trim, .4) for i, y in enumerate((.78, 1.15, 1.52))]
    # broadside galleries
    g = poly([(.44, .72), (.74, .55), (.8, -.62), (.5, -.86)]); slab(g, -.2, .42, c.iron, ch=.05, sym=True); slab(grow(g, -.05), .18, .14, c.main, ch=.05, sym=True); rivets(rim(g, .085), .325, .09, .011, c.trim, True)
    for i in range(6): y = .47 - i * .2; gun(.66, y, .1, .56, .058, c.steel, c.trim, c.hot, True, -90); merged([(.62, y, .33, .17, .12, .09, 0)], c.dark, .015, True); merged([(.72, y - .1, .3, .2, .028, .1, 0)], c.trim, .008, True)
    # amidships: capstan furnace and hold gratings
    rosette(0, .3, .2, .17, c, n=8); louvre(0, -.12, .24, .32, .2, 6, c.trim, c.hot); louvre(0, -.62, .24, .32, .2, 6, c.trim, c.hot)
    # sterncastle: three stepped decks with lit galleries
    for i, (w, y0, y1) in enumerate(((.5, -.98, -1.98), (.38, -1.12, -1.9), (.25, -1.28, -1.8))):
        q = poly([(w * .8, y0), (w, y0 - .14), (w * .92, y1 + .1), (w * .7, y1)], True); z = .16 + i * .17; slab(q, z, .16, c.trim, ch=.02); slab(grow(q, -.03), z + .06, .15, c.main if i % 2 == 0 else c.deep, ch=.045); lamps([(w * .93, y0 - .2), (w * .87, y1 + .16)], z + .12, .085, c.lamp, (.055, .03), True)
    lathe([(.13, 0), (.13, .1), (.09, .16), (.001, .17)], c.trim, (0, -1.54, .66), 12); lathe([(.075, .15), (.001, .2)], c.hot, (0, -1.54, .66), 16, 0)
    for x, y in ((.17, -2.05), (.44, -1.92)): thruster(x, y, -.1, .15, c, l=.36)
    # grapple claws on jointed arms
    J = [(.4, .95, .05), (.98, 1.12, .1), (1.2, 1.62, .12)]
    for a, b in zip(J, J[1:]):
        m = (Vector(a) + Vector(b)) / 2; d = Vector(b) - Vector(a); slab(mov(rot(poly([(.075, -d.length / 2), (.1, 0), (.06, d.length / 2)], True), math.degrees(math.atan2(d.y, d.x)) - 90), m.x, m.y), .02, .17, c.main, ch=.04, sym=True)
        spar(tuple(Vector(a) + Vector((.05, -.09, .1))), tuple(Vector(b) + Vector((.05, -.06, .1))), .025, c.steel)
    for p, r in zip(J, (.13, .13, .15)): lathe([(r, -.05), (r, .16), (r * .75, .22), (r * .4, .22), (r * .35, .27), (.001, .27)], c.iron, p, 16, sym=True); lathe([(r * .72, .2), (r * .72, .24), (r * .5, .24)], c.trim, p, 16, sym=True)
    for a, k in ((38, 1), (-38, -1), (0, 0)):
        o = poly(curve([(-.06, 0), (-.06, 0), (-.15 * (k or .2), .3), (.02 * k, .74), (.02 * k, .74), (.03 * k + .035, .32), (.06, 0), (.06, 0)], 6)) if k >= 0 else poly(curve([(.06, 0), (.06, 0), (.15, .3), (-.02, .74), (-.02, .74), (-.065, .32), (-.06, 0), (-.06, 0)], 6))
        slab(mov(rot(o, -a), 1.2, 1.66), .08 if k else .16, .14, c.steel, ch=.03, sym=True)

@ship(800)
def cap_slagmother():
    """Furnace barge: a floating foundry seen from above, ringed with tilting ladles, bleeding slag from its lip."""
    c = Corvane(); on = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    slab(disc(1.98), -.5, .45, c.iron, ch=.1); slab(disc(1.62).difference(disc(.7)), -.12, .12, c.dark, ch=.02)
    # molten moat between hull ring and foundry floor
    slab(sector(1.44, 1.56, -245, 65, n=60), -.02, .06, c.melt, ch=0, bevel=0); ring(1.45, .05, -.05, .2, c.trim, n=32); ring(1.63, .06, -.05, .26, c.trim, n=32)
    # outer armour: nine heavy sectors, one gap for the pouring lip
    n = 10
    for i in range(n):
        a0 = 90 + 17 + i * (326 / n); a1 = a0 + 326 / n - 3; m = (a0 + a1) / 2; q = sector(1.66, 2.0, a0, a1, n=10)
        slab(q, -.1, .3, c.main if i % 2 == 0 else c.deep, ch=.08); rivets(rim(q, .095), .2, .1, .013, c.trim); slab(sector(1.76, 1.9, a0 + 7, a1 - 7, n=6), .18, .1, c.iron, ch=.03)
        t = a0 - 1.5; merged([(*on(1.85, t), .1, .52, .085, .42, t)], c.iron, .02); spire(*on(2.02, t), .05, .08, .4, c.iron, c.trim)
    merged([(*on(1.85, 90 + 17 + 326 - 1.5), .1, .52, .085, .42, 73.5 - .0)], c.iron, .02)
    # six ladles with pouring spouts turned to the crucible
    for i in range(6):
        a = 60 * i + 0; x, y = on(1.06, a); r = .335; lathe([(r * 1.12, 0), (r * 1.12, .12), (r, .16), (r, .42), (r * 1.06, .46), (r * 1.06, .52), (r * .84, .52), (r * .8, .3)], c.iron, (x, y, -.02), 32); ring(r * 1.0, r * .13, .5, .035, c.trim, (x, y), .01)
        slab(disc(r * .83, (x, y)), .4, .03, c.melt, 0, bevel=0); slab(mov(rot(poly([(.05, -.08), (.09, .1)], True) if 0 else poly([(-.1, -.02), (.1, -.02), (.06, .2), (-.06, .2)]), a + 90), *on(1.06 - r * .95, a)), .3, .16, c.trim, ch=.02); slab(mov(rot(poly([(-.045, -.08), (.045, -.08), (.035, .24), (-.035, .24)]), a + 90), *on(1.06 - r * .95, a)), .45, .025, c.hot, 0, bevel=0)
        for s in (-1, 1): p = on(1.06, a); t = math.radians(a + 90); X, Y = p[0] + s * r * 1.12 * math.cos(t), p[1] + s * r * 1.12 * math.sin(t); lathe([(.085, 0), (.085, .5), (.055, .56), (.001, .56)], c.main, (X, Y, 0), 12)
    # great crucible with a crane bridge across it
    lathe([(.74, 0), (.74, .3), (.66, .4), (.66, .62), (.72, .68), (.72, .78), (.56, .78), (.52, .4)], c.main, (0, 0, -.02), 12, .015, phase=.5); lathe([(.6, .77), (.6, .83), (.54, .83), (.52, .6)], c.trim, (0, 0, -.02), 48); slab(disc(.54), .62, .04, c.melt, 0, bevel=0)
    for i in range(12): a = i * 30 + 15; spire(*on(.68, a), .74, .05, .12, c.trim, tiers=1)
    with Group() as g:
        for s in (-1, 1): merged([(0, s * .1, 1.02, 1.62, .045, .09, 0)], c.iron, .01)
        merged([(-.72 + .16 * i, 0, 1.0, .035, .17, .05, 0) for i in range(10)], c.iron, .005); lathe([(.17, 0), (.17, .14), (.12, .2), (.001, .2)], c.deep, (.12, 0, 1.03), 8, phase=.5); lathe([(.07, .18), (.001, .24)], c.trim, (.12, 0, 1.03), 12)
        for s in (-1, 1): slab(mov(sbox(-.12, -.17, .12, .17), s * .8, 0), .1, 1.0, c.main, ch=.04)
    g.turn(30)
    # pouring lip at the bow
    for s in (0,): slab(poly(curve([(.26, 1.5), (.26, 1.5), (.62, 1.72), (.6, 2.15), (.24, 2.62), (.24, 2.62), (.33, 2.1), (.2, 1.8), (.2, 1.8)], 6)), -.2, .48, c.iron, ch=.1, sym=True); slab(grow(poly(curve([(.26, 1.55), (.26, 1.55), (.6, 1.74), (.58, 2.12), (.27, 2.5), (.27, 2.5), (.35, 2.1), (.22, 1.8), (.22, 1.8)], 6)), -.055), .2, .18, c.main, ch=.06, sym=True)
    slab(poly([(.13, .66), (.15, 1.5), (.2, 1.75), (.2, 2.0), (.08, 2.3), (0, 2.45)], True), .1, .1, c.melt, 0, bevel=0); slab(poly([(.13, .7), (.2, .7), (.22, 1.62), (.15, 1.62)]), .1, .24, c.trim, ch=.02, sym=True)
    merged([(0, .95 + .22 * i, .3, .44, .05, .07, 0) for i in range(3)], c.iron, .01)
    # smoke stacks and drives astern
    for x, y, r in ((0, -1.98, .27), (.52, -1.86, .21)): S = x > 0; lathe([(r * 1.15, 0), (r * 1.15, .25), (r, .3), (r, .8), (r * 1.14, .86), (r * 1.14, 1.0), (r * .82, 1.0), (r * .75, .6)], c.iron, (x, y, -.3), 24, sym=S); lathe([(r * 1.03, .6), (r * 1.03, .68)], c.trim, (x, y, -.3), 24, sym=S); slab(disc(r * .8, (x, y)), .42, .03, c.hot, 0, bevel=0, sym=S); merged([(x, y, .48, r * 1.6, .03, .03, k) for k in (0, 60, 120)], c.dark, 0, S)
    for x, y in ((.95, -1.72), (.27, -2.1)): thruster(x, y, -.3, .15, c, l=.34)

@ship(560, 1.25)
def cap_reaver():
    """Hooked raider: two harvest-blades on a knife of a hull."""
    c = Corvane()
    hk = curve([(.18, -.35), (.18, -.35), (.7, -.62), (1.32, -.25), (1.52, .55), (1.2, 1.4), (.5, 2.0), (.5, 2.0), (.92, 1.3), (1.05, .6), (.86, .1), (.5, .05), (.16, .3), (.16, .3)], 8)
    h = poly(hk); slab(h, -.1, .2, c.steel, ch=.09, sym=True); body = grow(poly(curve([(.18, -.32), (.18, -.32), (.7, -.58), (1.28, -.23), (1.46, .5), (1.3, 1.05), (1.3, 1.05), (1.18, .55), (.92, .0), (.5, -.06), (.16, .2), (.16, .2)], 8)), -.035)
    for q in cut(body, [[(.62, -1), (.5, .6)], [(.8, .4), (1.7, -.35)], [(.9, .75), (1.8, .5)]], .035): slab(q, .06, .22, c.main, ch=.06, sym=True)
    rivets(curve([(.3, -.3), (.72, -.44), (1.2, -.16), (1.36, .5)], 6), .285, .11, .013, c.trim, True)
    for x, y, a in ((.99, -.32, 30), (1.42, .22, 62)): slab(mov(rot(poly([(.09, 0), (0, -.42)], True) if 0 else poly([(-.1, .05), (.1, .05), (.03, -.42)]), a), x, y), 0, .16, c.iron, ch=.04, sym=True)
    # fuselage
    f = poly([(.05, 1.35), (.2, .7), (.27, .1), (.24, -.7), (.36, -1.05), (.2, -1.5), (0, -1.55)], True); slab(f, -.2, .38, c.iron, ch=.07)
    for y0, y1, w0, w1 in ((1.2, .5, .05, .15), (.46, -.08, .165, .19), (-.12, -.62, .19, .17), (-.66, -1.12, .18, .22)): gable([(y1, w1, .32, .14), (y0, w0, .28, .14)], c.main if y0 != .46 else c.deep, .35)
    [gable([(y - .03, w, .37, .1), (y + .02, w, .37, .1)], c.trim, .4) for y, w in ((-.1, .21), (-.64, .2))]
    slab(poly([(.05, .02), (.085, .16), (.04, .42)], True), .38, .1, c.hot, 0, bevel=0); gun(0, 1.1, .12, .75, .06, c.steel, c.trim, c.hot)
    # barbed tail
    t = poly(curve([(.22, -.85), (.22, -.85), (.62, -1.02), (.8, -1.75), (.8, -1.75), (.46, -1.38), (.24, -1.3), (.24, -1.3)], 6)); slab(t, -.08, .18, c.steel, ch=.05, sym=True); slab(grow(t, -.05), .06, .14, c.main, ch=.05, sym=True)
    thruster(.13, -1.5, 0, .14, c, l=.36); louvre(0, -1.32, .2, .3, .28, 5, c.trim, c.hot); lathe([(.13, 0), (.13, .12), (.09, .17), (.001, .17)], c.trim, (.5, -.2, .27), 12, sym=True); lathe([(.075, .16), (.001, .2)], c.hot, (.5, -.2, .27), 16, 0, sym=True)

def _wake(c): c.iron = paint('gunmetal', (.20, .175, .16), rough=.45, metallic=.55, wear=.8); return c

def _segment(c, w, y, l, main, k=0, legs=True):
    """one armoured wagon of the Ironwake: barrel vault, brass band, hooked skirts"""
    if legs:
        for j, (dy, s) in enumerate(((.26, 1.), (-.2, .92))):
            t = poly(curve([(w * .5, y + dy * l + .2 * l), (w * .5, y + dy * l + .2 * l), (w * 1.12 * s, y + dy * l + .1 * l), (w * 1.5 * s, y + dy * l - .3 * l), (w * 1.5 * s, y + dy * l - .3 * l), (w * 1.05 * s, y + dy * l - .16 * l), (w * .5, y + dy * l - .18 * l), (w * .5, y + dy * l - .18 * l)], 6))
            slab(t, -.12 - j * .03, .2, c.steel, ch=.06, sym=True); slab(grow(t, -.055), .02 - j * .03, .17, c.main if j == 0 else c.deep, ch=.06, sym=True)
    vault([(y - l * .5, w * .8, .5, -.1), (y + l * .5, w * .8, .5, -.1)], c.dark)
    for i in range(3):
        a = y + l * (.5 - i * .33); vault([(a - l * .3, w * .86, .56, -.1), (a - .02, w * .96, .66, -.1), (a, w * .92, .62, -.1)], main if i != 1 else c.deep, sq=2.5); vault([(a - .1, w * 1.0, .7, -.1), (a - .035, w * 1.0, .7, -.1)], c.trim, sq=2.5)
    # dorsal crest of ridge plates over a furnace seam
    slab(sbox(-.07, y - l * .5, .07, y + l * .5), .53, .04, c.hot, 0, bevel=0)
    for i in range(3): a = y + l * (.42 - i * .33); slab(poly([(.1, a), (.16, a - .1), (.05, a - l * .24), (0, a - l * .29)], True), .5, .28, c.iron, ch=.08, slope=1.3)

@ship(300, 1.35)
def serpent_body():
    c = _wake(Corvane()); lathe([(.42, -.2), (.42, .2), (.3, .26)], c.dark, (0, 1.2, 0), 24); lathe([(.42, -.2), (.42, .2), (.3, .26)], c.dark, (0, -1.2, 0), 24)
    ring(.44, .1, .05, .2, c.trim, (0, 1.22)); ring(.44, .1, .05, .2, c.trim, (0, -1.22)); slab(disc(.17, (0, 1.36)), .2, .04, c.hot, 0, bevel=0); slab(disc(.17, (0, -1.36)), .2, .04, c.hot, 0, bevel=0)
    _segment(c, .9, 0, 2.3, c.iron)

@ship(420, 1.35)
def serpent_head():
    """locomotive dragon: ram-plough jaw, twin stack-horns, furnace eyes"""
    c = _wake(Corvane()); ring(.44, .1, .05, .2, c.trim, (0, -1.95)); lathe([(.4, -.2), (.4, .2)], c.dark, (0, -1.9, 0), 24)
    # mane plates sweeping back
    for i, (x, y, L, a) in enumerate(((.62, -.15, 1.5, 148), (.55, -.6, 1.35, 160), (.7, .3, 1.25, 132))):
        o = poly(curve([(-.2, 0), (-.2, 0), (-.24, L * .4), (.05, L), (.05, L), (.2, L * .4), (.2, 0), (.2, 0)], 6)); o = mov(rot(o, -a), x, y); slab(o, -.05 + .08 * i, .2, c.steel, ch=.05, sym=True); slab(grow(o, -.05), .08 + .08 * i, .18, c.main if i != 1 else c.deep, ch=.07, sym=True)
    # skull
    sk = poly([(.22, 1.5), (.52, 1.05), (.6, .5), (.86, .15), (.84, -.4), (.62, -1.2), (.3, -1.6), (0, -1.65)], True); slab(sk, -.25, .5, c.iron, ch=.1); vault([(-1.6, .5, .5, .05), (-.7, .62, .66, .05), (.1, .56, .66, .05), (.75, .4, .5, .05), (1.3, .26, .36, .05)], c.iron, sq=2.4)
    for y, w, h in ((-1.35, .56, .62), (-.75, .65, .73), (-.12, .61, .72)): vault([(y - .05, w, h, .05), (y + .05, w, h, .05)], c.trim, sq=2.4)
    slab(poly([(.09, -.8), (.2, -.2), (.13, .4), (.1, 1.25), (0, 1.4)], True), .56, .22, c.main, ch=.07); gable([(-1.55, .06, .3, .5), (-.85, .1, .5, .5), (-.8, .01, .1, .5)], c.iron, .3)
    br = poly([(.2, .34), (.62, .62), (.74, .28), (.5, -.02), (.22, .1)]); slab(br, .3, .32, c.main, ch=.1, sym=True); slab(poly([(.28, .5), (.56, .76), (.57, .6), (.3, .37)]), .42, .08, c.hot, 0, bevel=0, sym=True)
    # plough jaws
    jw = poly(curve([(.16, 1.0), (.16, 1.0), (.56, .88), (.72, 1.35), (.5, 1.95), (.2, 2.5), (.2, 2.5), (.3, 1.95), (.26, 1.5), (.14, 1.35), (.14, 1.35)], 6)); slab(jw, -.15, .4, c.steel, ch=.12, sym=True); slab(grow(jw, -.07), .16, .2, c.main, ch=.08, sym=True)
    slab(poly([(.2, 1.2), (.22, 1.75), (0, 1.95)], True), -.05, .1, c.melt, 0, bevel=0); [gable([(1.3, .03, .2, .1), (1.72 - i * .09, .015, .1, .1)], c.dark, at=(i * .11, 0, 0), sym=i > 0) for i in range(2)]
    for x, y, r in ((.5, -.42, .15),): lathe([(r * 1.2, 0), (r * 1.2, .3), (r, .36), (r, .72), (r * 1.2, .8), (r * 1.2, .9), (r * .8, .9), (r * .7, .5)], c.dark, (x, y, 0), 24, sym=True); lathe([(r * 1.24, .82), (r * 1.24, .88)], c.trim, (x, y, 0), 24, sym=True); slab(disc(r * .8, (x, y)), .7, .03, c.hot, 0, bevel=0, sym=True)

@ship(300, 1.35)
def serpent_tail():
    c = _wake(Corvane()); lathe([(.42, -.2), (.42, .2), (.3, .26)], c.dark, (0, 1.2, 0), 24); ring(.44, .1, .05, .2, c.trim, (0, 1.22)); slab(disc(.17, (0, 1.36)), .2, .04, c.hot, 0, bevel=0)
    for i, (y, L, a) in enumerate(((.55, 1.2, 145), (.0, 1.1, 156), (-.5, .95, 166))):
        o = mov(rot(poly(curve([(-.17, 0), (-.17, 0), (-.22, L * .4), (.03, L), (.03, L), (.18, L * .4), (.17, 0), (.17, 0)], 6)), -a), .5 - .12 * i, y); slab(o, -.12, .2, c.steel, ch=.05, sym=True); slab(grow(o, -.05), .02, .17, c.main if i % 2 == 0 else c.deep, ch=.06, sym=True)
    for i, (y, w) in enumerate(((1.0, .8), (.45, .68), (-.05, .55), (-.5, .42))): vault([(y - .52, w * .82, .5 - .05 * i, -.1), (y - .02, w * .96, .62 - .06 * i, -.1), (y, w * .9, .58 - .06 * i, -.1)], c.iron if i % 2 == 0 else c.deep, sq=2.5); vault([(y - .1, w, .66 - .06 * i, -.1), (y - .035, w, .66 - .06 * i, -.1)], c.trim, sq=2.5); slab(poly([(.09, y - .02), (.13, y - .1), (0, y - .46)], True), .42 - .06 * i, .24, c.main, ch=.06, slope=1.3)
    slab(poly([(.18, -.95), (.32, -1.2), (.12, -1.45), (0, -1.75)], True), -.1, .4, c.steel, ch=.13); slab(poly([(.08, -1.05), (.13, -1.2), (0, -1.5)], True), .26, .1, c.hot, 0, bevel=0)

# ================================================================ CLI
def main():
    import argparse, time; ap = argparse.ArgumentParser(); ap.add_argument('names', nargs='+'); ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/hd/ships2')); ap.add_argument('--scale', type=float, default=1); ap.add_argument('--samples', type=int, default=0)
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for n in (list(SHIPS) if a.names == ['all'] else a.names):
        f, det, kw = SHIPS[n]; t = time.time(); start(sum(map(ord, n)), det); f(); tb = time.time() - t
        s = shoot(os.path.join(a.out, n + '.webp'), SIZES[n], a.samples or (40 if SIZES[n] > 500 else 64), scale=a.scale, **kw); print('DONE', n, s, f'build {tb:.0f}s total {time.time() - t:.0f}s', flush=True)
if __name__ == '__main__': main()
