"""Hired specialists: dark steel, one accent colour each.   python ink_specialist.py <name>...|all"""
from ink_m1kit import *
class C:
    def __init__(s, acc): s.steel = P('steel', '#4c5266'); s.dark = P('dark', '#2b2e3d'); s.pale = M('pale', '#a3a8b4'); s.acc = P('acc', acc); s.hot = E('hot', '#ffd9a0'); s.ivory = P('iv', '#efe3c8')

@model(4000)
def sp_lancer():
    """A flying gun: one long split rail, a tiny pilot house hung behind it."""
    c = C('#c23b22'); ray = E('ray', '#ff5a3a')
    for s in (1, -1): slab([(.12 * s, 2.2), (.28 * s, 2.0), (.3 * s, .2), (.12 * s, .2)], -.1, .16, .04, c.pale)
    slab([(-.12, 1.75), (.12, 1.75), (.12, .1), (-.12, .1)], -.04, .02, 0, ray)
    for y in (.55, 1.2): slab([(-.4, y - .11), (.4, y - .11), (.4, y + .11), (-.4, y + .11)], -.14, .22, .05, c.acc)
    hull([(-1.35, .2, .24, .16), (-.9, .4, .42, .2), (-.1, .42, .4, .2), (.35, .24, .24, .16)], [c.steel])
    ball((0, -.35, .3), .24, c.acc, seg=14)
    for s in (1, -1): flap('fin', [slab([(.34 * s, .1), (1.15 * s, -.75), (1.3 * s, -1.6), (.98 * s, -1.25), (.34 * s, -.85)], -.06, .1, .06, c.dark), slab([(1.0 * s, -.68), (1.15 * s, -.75), (1.3 * s, -1.6), (1.08 * s, -1.36)], .06, .14, .02, c.acc)], (.34 * s, 0, 0), s)
    nozzle(0, -1.6, 0, .2, c.pale, c.hot, .3); gun_at(0, 2.2, 0)

@model(4000)
def sp_warder():
    """A parasol: six ochre shield petals turning over a small dark body."""
    c = C('#e0a030'); p = []
    for i in range(6): p.append(move(slab([(-.34, .5), (.34, .5), (.66, 1.12), (.42, 1.42), (-.42, 1.42), (-.66, 1.12)], .02, .24, .13, c.acc if i % 2 == 0 else c.steel), rot=(0, 0, i * 60 + 30)))
    p.append(ring((0, 0, .2), .62, .2, .26, c.dark, 18)); spin('petals', p, (0, 0, .1)); revolve([(0, .5), (.22, .42), (.38, .16), (.38, -.2), (0, -.2)], (0, 0, 0), c.hot, 16)
    slab([(-.3, -1.0), (.3, -1.0), (.42, 1.0), (.18, 1.72), (-.18, 1.72), (-.42, 1.0)], -.34, -.05, .06, c.dark); nozzle(0, -1.72, -.16, .24, c.pale, c.hot, .7); gun_at(0, 1.7, -.2)

@model(4000)
def sp_sapper():
    """A beetle-backed layer with three live mines racked in its open tail."""
    c = C('#b9c23a'); red = E('red', '#ff2208')
    for s in (1, -1):  # wing cases
        flap('case', [slab([(.04 * s, .55), (.5 * s, .5), (.86 * s, .0), (.92 * s, -.75), (.66 * s, -1.4), (.46 * s, -1.4), (.4 * s, -.5), (.04 * s, -.1)], -.05, .4, .16, c.steel), slab([(.6 * s, .1), (.76 * s, -.12), (.8 * s, -.7), (.64 * s, -.98), (.56 * s, -.5)], .34, .44, .03, c.acc)], (.3 * s, .2, .1), s)
    hull([(.35, .5, .3, .2), (.75, .52, .34, .2), (1.15, .3, .2, .14)], c.dark, prof=((.5, 1), (1, .1), (.6, -1))); slab([(-.3, .98), (.3, .98), (.24, .78), (-.24, .78)], .2, .36, .03, c.acc)
    for s in (1, -1): slab([(.22 * s, 1.05), (.42 * s, 1.0), (.62 * s, 1.5), (.3 * s, 1.72), (.38 * s, 1.42)], -.08, .1, .04, c.pale)
    slab([(-.4, -.1), (.4, -.1), (.36, -1.45), (-.36, -1.45)], -.2, .0, .04, c.dark)
    for y, r in ((-.38, .26), (-.92, .28), (-1.5, .3)): ball((0, y, .16), r, c.acc, seg=14); ball((0, y, .4), .1, red, seg=8)
    engine_at(.7, -1.45, .1, .14); gun_at(0, 1.2, 0)

@model(4000)
def sp_ram():
    """All prow: a forged chevron wider than the ship that pushes it."""
    c = C('#c23b22')
    slab([(0, 1.5), (.55, .95), (1.3, -.1), (1.22, -.62), (.8, -.2), (.36, .22), (0, .36), (-.36, .22), (-.8, -.2), (-1.22, -.62), (-1.3, -.1), (-.55, .95)], -.3, .36, .2, c.steel)
    slab([(0, 1.62), (.62, 1.02), (1.42, -.12), (1.28, -.16), (.52, .82), (0, 1.3), (-.52, .82), (-1.28, -.16), (-1.42, -.12), (-.62, 1.02)], -.16, .26, .05, c.ivory)
    for s in (1, -1): slab([(.12 * s, .98), (.36 * s, .76), (.36 * s, .36), (.12 * s, .46)], .3, .42, .03, c.acc); slab([(.56 * s, .54), (.8 * s, .22), (.8 * s, -.02), (.56 * s, .2)], .3, .42, .03, c.acc)
    hull([(-1.35, .34, .3, .2), (-.8, .4, .42, .22), (.3, .34, .36, .2)], c.dark, prof=((.5, 1), (1, .1), (.6, -1))); slab([(-.24, -.2), (.24, -.2), (.24, -.8), (-.24, -.8)], .34, .48, .05, c.acc)
    nozzle(.0, -1.75, .05, .34, c.pale, c.hot, .42); nozzle(.62, -1.1, 0, .2, c.pale, c.hot, .7)

@model(4000)
def sp_brood():
    """A seed-cage: swollen pale cells held in five dark ribs. It bursts."""
    c = C('#d65a8e'); cell = P('cell', '#f0b8b0'); glow = E('gl', '#ff8fb8')
    ball((0, 0, 0), .86, c.dark, .6, seg=18)
    for i in range(6): a = math.radians(i * 60 + 30); ball((.62 * math.cos(a), .62 * math.sin(a), .16), .36, c.acc if i % 2 else cell, .9, seg=14)
    ball((0, 0, .42), .4, glow, seg=16)
    for i in range(6): a = i * 60; move(tube([(.42, 0, .5), (.8, 0, .56), (1.16, 0, .2), (1.5, .12, -.16)], [.1, .12, .11, .02], c.steel), rot=(0, 0, a))
    hull([(.8, .3, .22, .14), (1.3, .2, .16, .1), (1.6, .05, .05, .05)], c.steel); nozzle(0, -1.42, -.1, .24, c.pale, c.hot, .5); gun_at(0, 1.5, 0)
if __name__ == '__main__': main(REG)
