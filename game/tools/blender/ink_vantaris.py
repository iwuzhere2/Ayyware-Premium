"""Player hulls, drone, pickups, mine, missile, shield node.   python ink_vantaris.py <name>...|all"""
from ink_m1kit import *
def pal():
    class c: pass
    c.blue = P('blue', '#2f62b5'); c.sky = P('sky', '#4a86d6'); c.navy = P('navy', '#1d3568'); c.ivory = P('ivory', '#f1e4c6'); c.brass = M('brass', '#d8a94c'); c.veyl = E('veyl', '#46c2ee'); c.glass = G('glass', '#2a9cc4'); c.steel = M('steel', '#5b6273'); c.dark = P('dark', '#2a2c3c'); return c

@model(8000)
def p_kestrel():
    """Kestrel in a stoop: a long beaked keel, bent-wrist wings, three great louvred vanes a side."""
    c = pal()
    hull([(-1.25, .16, .2, .12), (-.75, .27, .34, .2), (.15, .33, .42, .22), (.72, .27, .34, .2), (1.2, .2, .24, .14), (1.42, .16, .18, .1), (2.3, .02, .02, .02, 0, -.08)], [c.blue, c.ivory, c.brass], pick=lambda i, j: 2 if i == 5 else 1 if i in (3, 4) else 0)
    hull([(.42, .1, .06, .05, 0, .37), (.62, .16, .17, .05, 0, .32), (.95, .13, .14, .05, 0, .24), (1.3, .03, .04, .03, 0, .15)], c.glass)
    # engine keel: one big nacelle on the spine, ivory collar
    hull([(-1.35, .2, .2, .12, 0, .16), (-1.2, .22, .22, .12, 0, .2), (-.35, .16, .18, .1, 0, .3), (.12, .03, .04, .04, 0, .4)], [c.navy, c.ivory], prof=((.5, 1), (1, .2), (.7, -1)), pick=lambda i, j: 0 if i < 2 else 1)
    nozzle(0, -1.62, .2, .24, c.steel, c.veyl, .3)
    def w(s):
        o = []
        V = [((.24, .5, .10), (.2, -.5, .02), (.6, -1.26, -.08), (1.06, -1.0, .02), c.blue), ((.5, .7, .13), (.46, -.16, .05), (1.2, -1.28, -.08), (1.62, -.92, .03), c.sky), ((.86, .8, .16), (.86, .1, .08), (1.74, -1.06, -.06), (2.08, -.6, .04), c.blue)]
        for a, b, d, e, m in V: o += vane(a, b, d, e, .07, [m, c.ivory, c.navy], (.66, .8), s)
        o.append(wing([(.2, .9, .3, .12, .13), (.72, 1.12, .5, .15, .15), (1.12, 1.0, .5, .15, .14), (1.55, .42, .06, .1, .1), (2.12, -.62, -.8, .04, .04)], [c.ivory], s, .55))
        o += barrel(.8 * s, .7, 1.45, .05, .075, c.steel, 8, muzzle=c.brass, sym=False); return o
    sides('wing', w, (.25, .3, .1)); gun_at(.8, 1.5, .05); gun_at(0, 2.35, 0)
    # forked tail
    vane((.3, -.62, .02), (.06, -.7, .1), (.3, -1.95, .06), (.52, -1.72, 0), .07, [c.blue, c.ivory, c.navy], (.68, .8), sym=True)
@model(8000)
def p_strider():
    """Sandstrider: a Qasirin sand-skiff. Dhow keel, one long raked yard each side carrying a teal storm-sail, rust stay-sails aft."""
    c = pal(); sand = P('sand', '#dfbd84'); rust = P('rust', '#b5502c'); deep = P('deep', '#6b2c22'); teal = P('teal', '#2f8f8a'); pale = P('tealp', '#4fb0a6'); bone = P('bone', '#f1e4c6')
    # dhow keel: rust planks, sand deck, bone stem post
    hull([(-1.5, .2, .1, .14), (-1.3, .3, .2, .2), (-.3, .42, .26, .26), (.55, .36, .26, .24), (1.2, .2, .22, .18), (1.75, .06, .14, .1), (2.3, .02, .06, .03, 0, .06)], [rust, bone], prof=((.62, 1), (1, .55), (.5, -1)), pick=lambda i, j: 1 if i == 5 else 0)
    slab([(0, 1.4), (.13, 1.1), (.24, .5), (.26, -.3), (.18, -1.22), (-.18, -1.22), (-.26, -.3), (-.24, .5), (-.13, 1.1)], .16, .33, .06, sand)
    hull([(.22, .12, .1, .05, 0, .3), (.42, .19, .22, .05, 0, .3), (.8, .15, .16, .05, 0, .28), (1.15, .03, .04, .03, 0, .26)], c.glass)
    slab([(-.17, -.05), (.17, -.05), (.15, -.95), (-.15, -.95)], .3, .5, .06, rust); slab([(-.17, -.4), (.17, -.4), (.165, -.6), (-.165, -.6)], .3, .54, .02, bone)
    def fore(s):
        Y = [(.2, .35, .3), (.62, 1.0, .34), (1.2, 1.5, .3), (1.95, 1.7, .2)]; B = [(.34, -.35, .06), (.9, -.02, .04), (1.45, .52, .06), (1.98, 1.34, .12)]; o = []
        for i in range(3): o.append(panel([Y[i], Y[i + 1], B[i + 1], B[i]], .04, [teal, pale, teal][i], s))
        o.append(tube([(s * .16, .2, .3), (s * .62, 1.04, .38), (s * 1.2, 1.54, .34), (s * 2.12, 1.76, .22)], [.075, .08, .065, .03], bone))
        for i in (1, 2): a, b = Vector(Y[i]), Vector(B[i]).lerp(Vector(Y[i]), -.1); o.append(tube([(a.x * s, a.y, a.z + .02), (b.x * s, b.y, b.z + .03)], [.035, .025], bone))
        return o
    def aft(s):
        o = [panel([(.26, -.32, .12), (1.62, -.62, .1), (1.12, -.98, .02), (.3, -.92, 0)], .04, rust, s), panel([(.3, -.92, 0), (1.12, -.98, .02), (.62, -1.5, -.04), (.26, -1.3, -.04)], .04, sand, s)]
        o.append(tube([(s * .2, -.28, .14), (s * .9, -.4, .17), (s * 1.78, -.66, .12)], [.06, .055, .025], bone)); return o
    sides('fore', fore, (.2, .3, .28)); sides('aft', aft, (.24, -.6, .1))
    barrel(.27, .8, 1.72, .02, .06, c.steel, 8, muzzle=c.brass); gun_at(.27, 1.8, .02); gun_at(.27, 1.7, .02)
    nozzle(0, -1.85, .02, .22, c.steel, c.veyl, .4)

@model(8000)
def p_bulwark():
    """Bulwark: a captured Corvane siege frigate, now mostly shield. One vast curved wall in Vantaris blue, a small hot engine behind it."""
    c = pal(); orange = P('orange', '#d9622b'); iron = P('iron', '#46424c'); hot = E('hot', '#ffd27a')
    R, C = 2.3, -1.35
    def arc(a, r): return (r * math.sin(math.radians(a)), C + r * math.cos(math.radians(a)))
    def sector(a, b, r0, r1, n=4): return [arc(a + (b - a) * q / n, r1) for q in range(n + 1)] + [arc(b - (b - a) * q / n, r0) for q in range(n + 1)]
    # the wall: two huge wing plates with an ivory bar each, and an ivory keystone
    slab(sector(-56, 56, R - .9, R - .2, 10), -.34, .2, .06, iron)
    for s in (1, -1):
        f = lambda q: [(x * s, y) for x, y in q]
        slab(f(sector(9, 40, R - .62, R + .26)), -.3, .46, .15, c.blue); slab(f(sector(40.5, 47, R - .6, R + .24, 1)), -.3, .42, .08, c.ivory); slab(f(sector(47.5, 66, R - .56, R + .2, 3)), -.3, .4, .15, c.blue)
    slab([(-.33, 1.2), (0, 1.36), (.33, 1.2), (.24, .2), (0, .08), (-.24, .2)], -.3, .62, .13, c.ivory)
    # hull behind: iron wedge, orange furnace house with one round grate
    slab([(-1.12, .3), (1.12, .3), (.95, -.75), (.66, -1.35), (-.66, -1.35), (-.95, -.75)], -.24, .2, .12, iron)
    slab([(-.5, .2), (.5, .2), (.62, -.4), (.4, -1.16), (-.4, -1.16), (-.62, -.4)], .14, .48, .15, orange)
    ring((0, -.62, .5), .36, .11, .14, c.brass, 20); revolve([(0, 0), (.27, 0)], (0, -.62, .52), hot, 16); [box((0, -.62 + q, .55), (w, .07, .07), iron, 0) for q, w in ((-.15, .44), (0, .54), (.15, .44))]
    hull([(-.24, .14, .14, .1, 0, .48), (-.05, .19, .2, .1, 0, .48), (.22, .1, .12, .1, 0, .48)], c.glass)
    # stub guns under the lip of the wall
    for x, y in ((.55, 1.62), (1.05, 1.36)): barrel(x, y - 1.0, y, .02, .13, c.steel, 10, muzzle=c.brass); gun_at(x, y + .1, .02)
    nozzle(.45, -1.76, .0, .3, c.steel, c.veyl, .42)
    slab([(.98, .1), (1.3, .2), (1.24, -.7), (1.0, -.84)], -.2, .3, .09, orange, sym=True)

@model(8000)
def p_wraith():
    """Foldwright Wraith: an ivory crescent holding a piece of folded sky between its horns, trailing a cut shroud."""
    c = pal(); vio = P('viol', '#57406b'); fold = E('fold', '#9fe8ff')
    def moon(s):
        o = []; C = (0, .35); st = []
        # crescent from the stern (a=0) round to the horn tip (a=1)
        for i in range(8):
            t = i / 7; a = math.radians(-90 + 152 * t); ro, ri = 1.22 + .22 * t * t, .74 + .42 * t ** 1.7; k = 1 + .32 * t * t
            st.append(((ro * math.cos(a), C[1] + ro * math.sin(a) * k), (ri * math.cos(a), C[1] + ri * math.sin(a) * k), .3 * (1 - t) ** .7 + .02))
        st[-1] = ((st[-1][0][0] - .1, st[-1][0][1] + .1), (st[-1][1][0], st[-1][1][1]), .02); vs = []; fs = []; ix = []
        for (ox, oy), (ix_, iy), h in st: mx, my = ox * .5 + ix_ * .5, oy * .5 + iy * .5; vs += [(ox * s, oy, 0), (mx * s, my, h), (ix_ * s, iy, 0), (mx * s, my, -h * .5)]
        for i in range(7):
            for j in range(4): k = (j + 1) % 4; fs.append((i * 4 + j, i * 4 + k, i * 4 + 4 + k, i * 4 + 4 + j)); ix.append(1 if j in (1,) else 0)
        fs += [(0, 1, 2, 3), (28, 29, 30, 31)]; ix += [0, 0]; return mesh(vs, fs, [c.ivory, c.navy], ix)
    moon(1); moon(-1)
    # the fold: a bright bead inside a turning brass ring
    ball((0, .46, .02), .42, fold, seg=20); r = [ring((0, .46, .02), .7, .16, .12, c.brass, 24)]
    for a in (0, 120, 240): q = math.radians(a + 90); r.append(move(box((0, 0, 0), (.2, .26, .2), c.navy, 0), (.62 * math.cos(q), .46 + .62 * math.sin(q), .02), (0, 0, a)))
    spin('fold', r, (0, .46, .02))
    # spine and cockpit at the stern of the moon
    hull([(-1.5, .1, .14, .1), (-1.05, .24, .34, .16), (-.62, .26, .4, .16), (-.3, .1, .2, .1)], c.blue); hull([(-.98, .1, .1, .05, 0, .3), (-.72, .13, .14, .05, 0, .36), (-.42, .04, .05, .05, 0, .28)], c.glass)
    # shroud: straight cut pennants, longest at the keel
    for i, (a, b, t, u) in enumerate((((.86, -.44), (1.18, -.02), (1.3, -1.42), (1.5, -.98)), ((.5, -.68), (.86, -.42), (.82, -1.98), (1.14, -1.62)), ((.14, -.8), (.5, -.66), (.24, -2.45), (.62, -2.12)))):
        z = -.12 + .05 * i; vane((*b, z + .05), (*a, z), (*t, z - .08), (*u, z), .05, [[c.blue, c.sky, c.blue][i], c.navy], (.7,), sym=True)
    gun_at(.62, 1.9, 0); nozzle(0, -1.76, .02, .17, c.steel, c.veyl, .3)

@model(1500)
def drone():
    """A fledgling: one bright eye, ivory hood, two stub vanes."""
    c = pal(); ball((0, .1, .1), .42, c.veyl, seg=16); revolve([(.36, -.1), (.62, -.1), (.62, .22), (.46, .34), (.36, .3), (.36, -.1)], (0, .1, 0), c.ivory, 14)
    for s in (1, -1): flap('v', vane((.5, .34, .1), (.46, -.3, .06), (.7, -1.05, 0), (1.15, -.62, .06), .1, [c.blue, c.navy], (.7,), s), (.5 * s, 0, .08), s)
    hull([(.55, .16, .16, .1), (1.25, .02, .03, .02)], c.brass); nozzle(0, -.78, 0, .24, c.steel, c.veyl, .3); gun_at(0, 1.25, 0)

def gem(r, h0, h1, n, mat, loc=(0, 0, 0), sq=1, waist=.0):
    p = [(0, -h0), (r, -waist), (r, waist), (0, h1)] if waist else [(0, -h0), (r, 0), (0, h1)]; o = revolve(p, (0, 0, 0), mat, n); return move(o, loc, sc=(sq, 1, 1))

@model(1500)
def pk_xp():
    """Veyl shard: a long cut crystal, light half and deep half."""
    a, b, d = E('a', '#46c2ee'), P('b', '#1f7fc0'), E('d', '#c4f1ff')
    V = [(0, 1.3, 0), (.62, .3, 0), (.4, -.8, 0), (0, -1.2, 0), (-.4, -.8, 0), (-.62, .3, 0), (0, .25, .42), (0, -.5, .36), (0, 0, -.4)]
    mesh(V, [(0, 5, 6), (0, 6, 1), (5, 4, 7, 6), (1, 6, 7, 2), (4, 3, 7), (2, 7, 3), (0, 1, 8), (1, 2, 8), (2, 3, 8), (3, 4, 8), (4, 5, 8), (5, 0, 8)], [a, b, d], [2, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1])

@model(1500)
def pk_salt():
    """Salt: two stout ivory cubes grown together, blush in the shadowed faces."""
    c = pal(); pink = P('pk', '#e6a58e')
    dp = P('dp', '#c97a6c')
    def cube(x, y, z, r, a):
        v = [(i * r, j * r, k * r) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        o = mesh(v, [(1, 3, 7, 5), (0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2)], [c.ivory, pink, dp], [0, 1, 2, 2, 1, 2]); move(o, rot=(0, 0, 45)); move(o, rot=(52, 0, 0)); move(o, (x, y, z), (0, 0, a), sc=(1, 1, .5))
    cube(-.16, .2, 0, .66, 8); cube(.62, -.52, .25, .36, -16)

@model(1500)
def pk_heal():
    """Repair: a thick ivory cross on a teal lozenge."""
    c = pal(); teal = P('teal', '#2f8f8a'); slab(ngon(8, 1.12, 22.5), -.3, .1, .16, teal); w, l = .27, .78
    slab([(-w, -l), (w, -l), (w, -w), (l, -w), (l, w), (w, w), (w, l), (-w, l), (-w, w), (-l, w), (-l, -w), (-w, -w)], .05, .4, .08, c.ivory)

@model(1500)
def pk_core():
    """Core: a red cell gripped by four brass jaws."""
    c = pal(); amb = P('amb', '#d8301c'); ball((0, 0, .1), .64, amb, seg=18); ball((-.06, .08, .66), .2, E('w', '#fff0c8'), .6, seg=12); ring((0, 0, 0), .92, .26, .34, c.dark, 20)
    for i in range(4): move(slab([(-.3, .74), (.3, .74), (.38, 1.2), (-.38, 1.2)], -.24, .34, .12, c.brass), rot=(0, 0, i * 90 + 45))

@model(1500)
def pk_key():
    """Vault key: hexagonal bow round a Veyl bead, two teeth."""
    c = pal(); o = ring((0, .62, 0), .74, .27, .34, c.brass, 6); ball((0, .62, 0), .32, c.veyl, seg=14)
    slab([(-.18, .1), (.18, .1), (.18, -.42), (.66, -.42), (.66, -.72), (.18, -.72), (.18, -.96), (.52, -.96), (.52, -1.26), (.18, -1.26), (0, -1.5), (-.18, -1.32)], -.16, .16, .05, c.brass)

@model(1500)
def pk_boon():
    """Boon: an eight-ray star disc with a violet heart; the rays turn."""
    c = pal(); red = P('red', '#c23b22'); r = []
    for i in range(8): r.append(move(slab([(-.24, .5), (.24, .5), (0, 1.25 if i % 2 == 0 else .98)], -.1, .16, .07, c.brass if i % 2 == 0 else red), rot=(0, 0, i * 45)))
    spin('rays', r, (0, 0, 0)); revolve([(0, .34), (.42, .3), (.62, .12), (.62, -.2), (0, -.2)], (0, 0, 0), c.ivory, 16); gem(.34, .1, .34, 6, E('v', '#b56cf0'), (0, 0, .28))

@model(1800)
def mine():
    """Sea-mine of the desert: iron ball, eight blunt horns, one red eye."""
    iron, steel, red, och = P('iron', '#3a3844'), M('steel', '#8a8f9c'), E('red', '#ff2208'), P('och', '#e0a030')
    ball((0, 0, 0), .74, iron, seg=18); r = []
    for i in range(8): a = math.radians(i * 45 + 22.5); r.append(move(revolve([(0, 0), (.2, 0), (.12, .4), (.15, .4), (.15, .52), (0, .52)], (0, 0, 0), [steel, red], 8, 'Y', pick=lambda i, j: 0 if j < 3 else 1), (.66 * math.cos(a), .66 * math.sin(a), 0), (0, 0, math.degrees(a) - 90)))
    r.append(ring((0, 0, 0), .82, .16, .26, och, 20)); spin('horns', r, (0, 0, 0)); ring((0, 0, .62), .4, .13, .2, steel, 16); ball((0, 0, .6), .27, red, seg=14)

@model(1500)
def missile():
    """Fat ivory rocket, red nose, four swept fins."""
    c = pal(); red = P('red', '#c23b22'); revolve([(0, -1.0), (.3, -1.0), (.36, -.3), (.36, .5), (.36, .5), (.28, .9), (0, 1.5)], (0, 0, 0), [c.ivory, red], 10, 'Y', pick=lambda i, j: 1 if j > 3 else 0)
    slab([(.28, -.2), (.86, -.85), (.86, -1.25), (.28, -.95)], -.06, .08, .03, red, sym=True); slab([(-.07, -.3), (.07, -.3), (.07, -1.2), (-.07, -1.2)], .3, .72, .03, red); nozzle(0, -1.2, 0, .26, c.steel, E('h', '#ffd27a'), .25)

@model(3000)
def node_shield():
    """Ward-stone: a leaning ivory tablet with a gold sun-lens. Three of them stand in front of the big ships."""
    c = pal(); gold = M('gold', '#e3ae3f'); navy = P('nav', '#2a3d6b'); lens = E('lens', '#ffe9a8')
    slab([(-1.3, -.42), (-1.05, .5), (-.42, .8), (.42, .8), (1.05, .5), (1.3, -.42), (.95, -.72), (-.95, -.72)], -.4, .05, .12, navy)
    for s in (1, -1): slab([(.5 * s, .62), (1.02 * s, .4), (1.2 * s, -.4), (.9 * s, -.6), (.5 * s, -.6)], 0, .34, .12, c.ivory)
    slab([(-.44, .92), (.44, .92), (.44, -.84), (-.44, -.84)], -.1, .4, .1, c.ivory)
    ring((0, .06, .42), .56, .15, .22, gold, 24); revolve([(0, .16), (.24, .1), (.44, 0)], (0, .06, .42), lens, 18); r = [move(box((0, 0, 0), (.16, .92, .1), navy, 0), (0, .06, .56), (0, 0, a)) for a in (0, 60, 120)]; r.append(revolve([(0, .16), (.16, .1), (.16, 0)], (0, .06, .56), gold, 12)); spin('lens', r, (0, .06, .56))

if __name__ == '__main__': main(REG)
