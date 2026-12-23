"""Throne fleet: ivory monoliths, spheres, slabs. Plus the two M1 captains.   python ink_throne.py <name>...|all"""
from ink_m1kit import *
def pal():
    class c: pass
    c.ivory = P('ivory', '#ece0c6'); c.sand = P('sand', '#cdb48c'); c.navy = P('navy', '#2a3d6b'); c.deep = P('deep', '#1c2747'); c.gold = M('gold', '#e3ae3f'); c.hot = E('hot', '#ffd98a'); c.steel = M('steel', '#69708a'); return c
def f(pts, s): return [(x * s, y) for x, y in pts]
def tomb(pts, z0, z1, ch, top, body, s=1): return slab(f(pts, s), z0, z1, ch, body, top=top)

@model(3000)
def e_throne_fighter():
    """An arrowhead cleft in two, a gold sun riding in the gap."""
    c = pal()
    for s in (1, -1): slab(f([(.1, 1.55), (1.02, -.95), (.62, -1.2), (.1, -.35)], s), -.16, .3, .14, c.ivory); slab(f([(.8, -.76), (.98, -1.04), (.66, -1.3), (.5, -.98)], s), -.2, .36, .06, c.navy)
    slab([(-.12, 1.1), (.12, 1.1), (.12, -.9), (-.12, -.9)], -.2, .06, .02, c.navy); ball((0, -.42, .22), .34, c.gold, seg=18); nozzle(0, -1.2, -.05, .2, c.steel, c.hot, .4); gun_at(0, 1.5, 0)

@model(3000)
def e_throne_diver():
    """A falling obelisk."""
    c = pal(); hull([(-1.5, .34, .34, .34), (1.35, .22, .22, .22), (1.9, .01, .01, .01)], [c.ivory, c.gold], prof=((0, 1.3), (1.3, 0), (0, -1.3)), pick=lambda i, j: i)
    for y, w in ((-1.05, .5), (-.45, .47)): hull([(y - .16, w, w, w), (y + .16, w - .02, w - .02, w - .02)], c.navy, prof=((0, 1), (1, 0), (0, -1)))
    slab([(.36, -.9), (.92, -1.3), (.92, -1.8), (.36, -1.55)], -.07, .1, .05, c.navy, sym=True); nozzle(0, -1.76, 0, .24, c.steel, c.hot, .3); gun_at(0, 1.9, 0)

@model(3500)
def e_throne_gunner():
    """A flying gate: a lintel across two forward pillars, a sphere under the arch."""
    c = pal(); slab([(-1.75, -.2), (1.75, -.2), (1.62, -.95), (-1.62, -.95)], -.2, .46, .16, c.ivory)
    for s in (1, -1): slab(f([(.98, 1.1), (1.5, 1.1), (1.56, -.3), (.92, -.3)], s), -.28, .3, .12, c.navy); slab(f([(1.0, 1.24), (1.48, 1.24), (1.48, .98), (1.0, .98)], s), -.3, .34, .05, c.gold); barrel(1.24 * s, 1.1, 1.62, 0, .13, c.steel, 10, sym=False)
    ball((0, -.02, .18), .48, c.gold, seg=20); slab([(-.2, -.6), (.2, -.6), (.2, -.98), (-.2, -.98)], .4, .54, .04, c.navy); nozzle(.55, -1.28, .05, .22, c.steel, c.hot, .4); gun_at(1.24, 1.66, 0)

@model(4000)
def e_throne_heavy():
    """A stepped temple block with a dark sphere set in its summit."""
    c = pal(); r = lambda w, l, k=.22: [(-w + k, l), (w - k, l), (w - k, l - k), (w, l - k), (w, -l + k), (w - k, -l + k), (w - k, -l), (-w + k, -l), (-w + k, -l + k), (-w, -l + k), (-w, l - k), (-w + k, l - k)]
    slab(r(1.22, 1.25), -.4, .06, .07, c.navy); slab(r(1.0, 1.02), 0, .3, .06, c.ivory); slab(r(.74, .76, .16), .28, .54, .05, c.ivory)
    ring((0, 0, .54), .52, .13, .16, c.gold, 22); ball((0, 0, .52), .4, c.deep, seg=18)
    for s in (1, -1): barrel(.62 * s, .9, 1.62, -.12, .15, c.steel, 10, sym=False)
    slab([(-.2, 1.56), (.2, 1.56), (.24, 1.0), (-.24, 1.0)], -.3, .2, .08, c.gold); gun_at(.62, 1.66, -.1); nozzle(.55, -1.52, -.14, .26, c.steel, c.hot, .32)

@model(5000)
def e_throne_carrier():
    """A processional way: two long ivory walls, three gold domes in the dark channel between them."""
    c = pal(); slab([(-.5, 1.9), (.5, 1.9), (.62, -2.1), (-.62, -2.1)], -.34, .02, .05, c.deep)
    for s in (1, -1):
        slab(f([(.34, 2.35), (.6, 2.55), (.86, 2.3), (1.02, -1.7), (.86, -2.1), (.42, -2.1)], s), -.36, .5, .14, c.ivory)
        for y in (1.15, -.05, -1.25): slab(f([(.78, y + .34), (1.42, y + .1), (1.42, y - .46), (.84, y - .46)], s), -.3, .2, .08, c.navy); slab(f([(1.24, y + .17), (1.42, y + .1), (1.42, y - .46), (1.24, y - .46)], s), .1, .27, .04, c.gold)
        nozzle(.72 * s, -2.46, .05, .24, c.steel, c.hot, .4, sym=False)
    for y, r in ((1.25, .27), (.1, .33), (-1.15, .37)): ball((0, y, .1), r, c.gold, seg=18)
    gun_at(1.34, .8, 0); gun_at(0, 2.2, 0)

@model(14000)
def cap_paladin():
    """Paladin of the Ninth Sun: a curved wall five storeys thick flown by a captive navy sphere. Eight small suns on the wall, the ninth behind it."""
    c = pal(); R, C = 3.4, -2.2
    arc = lambda a, r: (r * math.sin(math.radians(a)), C + r * math.cos(math.radians(a)))
    def sector(a, b, r0, r1, n=3): return [arc(a + (b - a) * q / n, r1) for q in range(n + 1)] + [arc(b - (b - a) * q / n, r0) for q in range(n + 1)]
    slab(sector(-54, 54, R - .8, R - .1, 14), -.7, .1, .08, c.navy)
    A = [5.5, 17.5, 29.8, 42, 54]
    for s in (1, -1):
        for i in range(4):
            a, b = A[i] + .5, A[i + 1] - .5; top = .9 - .13 * i; slab(f(sector(a, b, R - .55, R + .3 - .05 * i), s), -.6, top, .17, c.ivory)
            m = (a + b) / 2; x, y = arc(m, R - .14); revolve([(0, .08), (.15, .08), (.2, 0), (.2, -.1)], (x * s, y, top), c.gold, 16)
        x, y = arc(57.5, R - .2); slab(f(sector(54.8, 60.5, R - .75, R + .4, 1), s), -.75, .75, .14, c.navy)
        # buttresses back to the engine house
        for a, x1, y1 in ((22, .8, -.55), (40, 1.2, -.9)): p, q = Vector(arc(a - 3, R - .7)), Vector(arc(a + 3, R - .7)); slab(f([tuple(p), tuple(q), (x1 + .16, y1), (x1 - .2, y1)], s), -.4, .16, .08, c.sand)
        slab(f([(1.0, -.1), (1.62, -.42), (1.7, -1.6), (1.4, -2.0), (.8, -1.8)], s), -.45, .42, .16, c.ivory); slab(f([(1.3, -.66), (1.56, -.74), (1.6, -1.5), (1.34, -1.42)], s), .38, .52, .05, c.navy)
        nozzle(1.26 * s, -2.36, -.02, .3, c.steel, c.hot, .5, sym=False)
    slab([(-.34, 1.46), (-.2, 1.72), (.2, 1.72), (.34, 1.46), (.26, .52), (-.26, .52)], -.7, 1.08, .16, c.navy); slab([(-.15, 1.5), (.15, 1.5), (.12, .74), (-.12, .74)], 1.0, 1.16, .05, c.gold)
    # the ninth sun: sphere, collar, turning gold band
    slab(ngon(12, 1.12, 15, c=(0, -.95)), -.6, -.05, .14, c.sand); ball((0, -.95, .25), .86, c.navy, seg=28)
    r = [ring((0, -.95, .58), 1.14, .2, .24, c.gold, 32)]
    for i in range(9): a = math.radians(i * 40 + 90); r.append(move(slab([(-.13, 0), (.13, 0), (0, .34)], -.1, .1, .04, c.gold), (1.1 * math.cos(a), -.95 + 1.1 * math.sin(a), .58), (0, 0, math.degrees(a) - 90)))
    spin('sun', r, (0, -.95, .58)); revolve([(0, .12), (.26, .1), (.36, 0), (.36, -.1)], (0, -.95, 1.1), c.gold, 20); slab([(-.42, -1.95), (.42, -1.95), (.3, -2.7), (-.3, -2.7)], -.4, .36, .14, c.navy); nozzle(0, -3.05, 0, .28, c.steel, c.hot, .42)
    for a in (8.5, 34.5): x, y = arc(a, R + .34); gun_at(x, y, 0)

@model(14000)
def cap_hunter():
    """The Carrion Crown: Iskarre's carrion raptor. Hunched forward wings, hooked prow in a crown of taken ship-prows, one wing re-vaned with stolen Vantaris plate."""
    ox = P('ox', '#7a2027'); lit = P('lit', '#9c2f30'); blk = P('blk', '#2a2329'); bone = P('bone', '#e6d5b2'); brass = M('brass', '#c98f3c'); steel = M('steel', '#7d7a86'); hot = E('hot', '#ff9a5a'); eye = E('eye', '#ffc24a'); blue = P('blue', '#2f62b5'); ivory = P('ivory', '#f1e4c6'); org = P('org', '#d9622b')
    # body: humped back, narrow neck, hooked prow
    hull([(-1.9, .2, .3, .2), (-1.3, .42, .55, .3), (-.3, .62, .8, .36), (.55, .56, .66, .34), (1.05, .34, .4, .26), (1.5, .3, .36, .24)], [ox, blk], pick=lambda i, j: 1 if i == 0 else 0)
    hull([(1.42, .3, .38, .26), (1.7, .36, .4, .28), (2.05, .28, .34, .24)], blk); hull([(2.0, .33, .4, .26), (2.45, .24, .3, .2, 0, 0), (2.8, .13, .2, .14, 0, -.12), (3.0, .02, .05, .1, 0, -.36)], bone)
    for s in (1, -1): slab(f([(.13, 1.66), (.34, 1.58), (.3, 1.94), (.16, 2.0)], s), .2, .4, .03, eye)
    slab([(-.2, .2), (.2, .2), (.3, -.35), (.16, -1.25), (-.16, -1.25), (-.3, -.35)], .6, .92, .1, blk)
    # the crown: prows of ships it has killed, a ruff of tusks standing round the neck
    T = [(26, 1.5, bone, bone), (58, 1.62, bone, org), (90, 1.4, bone, bone)]
    for i, (a, l, *m) in enumerate(T):
        for k, s in enumerate((1, -1)):
            p = ((.3 + .1 * i) * s, .98 - .3 * i, .66 - .04 * i); r = (0, 0, -a * s)
            move(hull([(0, .2, .16, .12), (l * .45, .25, .24, .14), (l, .015, .02, .02, 0, .1)], m[k]), p, r); move(hull([(0, .26, .26, .2), (l * .22, .27, .27, .2)], blk), p, r)
    slab([(-.3, 1.2), (.3, 1.2), (.56, .8), (.56, .3), (.3, .04), (-.3, .04), (-.56, .3), (-.56, .8)], .4, 1.02, .2, ox); revolve([(0, .14), (.16, .12), (.26, 0), (.26, -.1)], (0, .62, 1.02), brass, 14)
    # wings: hunched oxblood shoulders over a ragged black mantle; two vanes on the right are Vantaris plate
    def w(s):
        o = []; arm = [(.4, .62, -.2, .16, .26), (1.2, 1.3, .3, .3, .32), (2.0, 1.42, .5, .3, .28), (2.85, .74, .1, .2, .2), (3.55, -.45, -.8, .06, .06)]
        V = [((.42, .1), (.44, -.6), (.92, -2.0), (1.42, -1.6)), ((.96, .5), (.86, -.3), (1.42, -1.75), (2.06, -1.5)), ((1.5, .7), (1.4, -.1), (2.04, -1.95), (2.66, -1.45)), ((2.08, .7), (2.0, .0), (2.66, -1.5), (3.12, -1.06)), ((2.6, .5), (2.56, -.1), (3.14, -1.42), (3.52, -.8))]
        for i, (a, b, d, e) in enumerate(V):
            z = .06 + .05 * i; st = s > 0 and i in (2, 3); ms, cut = ([blue, ivory, blue], (.62, .74)) if st else ([blk, ox][i % 2], ())
            o += vane((*a, z + .06), (*b, z - .04), (*d, z - .26), (*e, z - .06), .1, ms, cut, s)
        o.append(wing(arm, [lit, ox], s, .5)); return o + barrel(2.0 * s, 1.0, 2.05, .12, .13, steel, 10, muzzle=blk, sym=False)
    sides('wing', w, (.45, .2, .2)); gun_at(2.0, 2.15, .12); gun_at(0, 2.8, 0)
    # tail: two wedges and the engines
    for a, b, d, e, m in (((.1, -1.2), (.42, -1.05), (.75, -2.35), (.42, -2.62), ox),): vane((*b, .1), (*a, .16), (*e, 0), (*d, -.05), .1, m, sym=True)
    nozzle(.0, -2.3, .06, .3, steel, hot, .5); nozzle(.66, -1.55, .1, .22, steel, hot, .6)
if __name__ == '__main__': main(REG)
