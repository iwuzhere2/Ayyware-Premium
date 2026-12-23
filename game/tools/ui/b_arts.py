from lib import *
import sys
from scipy import ndimage as ndi
R = lambda h: np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32)
# id: (scan, sky top, sky bottom, robe pigment, accent on ground, mode)
A = dict(
 thermal=('c106375', 'b5401c', 'e0a03c', 'd9632a', '6b2a18'), cryo=('c106386', '5d7f92', 'c9d6d2', 'e6ece6', '8fa8ac'), arc=('a122268', '2a2f52', 'c79a3a', 'ecd06a', '4b4a6a'),
 toxin=('c106365', '24473a', '9db26a', '6fa05a', '2f4a34'), void=('a122266', '1d1626', '6a4a78', '9a7bb0', '2a2030'), veyl=('c106393', '10285a', '4fa6d6', 'cfe6ee', '1b3a66'),
 reaction=('c106378', '7d1f1a', 'd98a4a', '4c8f8a', '5a2a1c'), kinetic=('c106390', '8a7450', 'd8c08a', 'a8301f', '5a4630'), precision=('c106395', '3b5e52', 'c9bf86', 'b8482a', '5b5a34'),
 hull=('c106380', '5a3a22', 'cfa060', '7e8a94', '4a3424'), shield=('c106371', '2f4f5a', 'b9b78e', 'c8962e', '3c3c30'), mobility=('a122264', '6a8a8c', 'e6d2a0', 'c0592c', '7a6a42'),
 utility=('c106384', '6b2430', 'c98a5a', 'd2b04a', '4a2420'), drone=('c106361', '3a5566', 'd8c8a0', 'e8dcc0', '4f6a5a'), pierce=('c106366', '3a1a1c', 'b06a3a', 'cfc6b0', '40221a'),
 control=('a11472', '3a3350', 'b09a9a', '8f7fb8', '3a3040'), orbit=('c106372', '1c2c44', '9a8a6a', 'b83e2a', '2c3040'), split=('c106367', '2e5248', 'd2c08a', 'c87a3a', '5a7060'),
 forge=('c106373', '4a2a18', 'c87a34', 'd8b070', '3a2014'), sovereign=('c106400', '5a1218', 'c88a34', 'c9a24a', '3a1410'), oath=('c106363', '4a5a3a', 'd8c88a', 'e2d6b4', '4a4a2a'), rift=('c106354', '2a1236', '8a5a9a', 'd0a0c0', '2a1a34'))
def frame_box(a):
    s = 500 / a.shape[1]; g = rs(a, 500); k = ink(g, 12); H, W = k.shape
    col = blur(k[int(H * .2):int(H * .8)].mean(0)[None], 1.2)[0]; row = blur(k[:, int(W * .3):int(W * .7)].mean(1)[None], 1.2)[0]
    def edge(v, frm, to, th):
        rg = range(frm, to, 1 if to > frm else -1)
        for i in rg:
            if v[i] > th: return i
        return frm
    big = a.shape[1] > 2000; m = int(W * .1) if big else 6; mr = int(W * .125) if big else 6; mt = int(H * .055) if big else 6
    c2 = col[m:W - mr].max(); r2 = row[mt:H - mt].max()
    l = edge(col, m, W // 2, c2 * .5); r = edge(col, W - mr, W // 2, c2 * .5); t = edge(row, mt, H // 2, r2 * .5); b = edge(row, H - mt, H // 2, r2 * .45)
    return [v / s for v in (l, t, r, b)]
CLOSE = dict(void=61, toxin=47, kinetic=75, mobility=47, precision=41, veyl=33, split=33, control=41)
DISC = dict(veyl=(.255, .165, .27, 'e8c25a'), orbit=(.885, .205, .125, 'e0b04a'))  # celestial spheres gilded: cx, cy (of width), r
BOX = {}  # manual overrides, fractions of the scan
def art(name, W=300, H=440):
    sid, s0, s1, robe, gr = A[name]; a = load(sid); l, t, r, b = frame_box(a) if name not in BOX else [f * d for f, d in zip(BOX[name], (a.shape[1], a.shape[0]) * 2)]
    w, h = r - l, b - t; ins = .062; x0, x1, y0 = l + w * ins, r - w * ins, t + w * ins; y1 = y0 + (x1 - x0) * H / W; lim = b - w * .1
    if y1 > lim: # crop sides a little rather than include the caption
        nw = (lim - y0) * W / H; cx = (x0 + x1) / 2; x0, x1, y1 = cx - nw / 2, cx + nw / 2, lim
    c = a[int(y0):int(y1), int(x0):int(x1)]; S = 2; c = cv2.resize(c, (W * S, H * S), interpolation=cv2.INTER_AREA if c.shape[1] > W * S else cv2.INTER_CUBIC)
    k = ink(c, 22, .5, .97); k = np.clip(k * 1.25, 0, 1)
    # figure = dense connected line work
    d = blur(k, 7); m = (d > max(.12, np.percentile(d, 55))).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (CLOSE.get(name, 27),) * 2)); m = ndi.binary_fill_holes(m); m = ndi.binary_opening(m, iterations=8)
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v > sz.max() * .12])
    m = blur(m.astype(np.float32), 2.5); h2, w2 = k.shape; yy, xx = np.mgrid[0:h2, 0:w2].astype(np.float32); v = yy / h2
    n1 = fbm(h2, w2, 4, 6, hash(sid) % 999); n2 = fbm(h2, w2, 16, 4, 5)
    sky = R(s0) + (R(s1) - R(s0)) * np.clip(ss(0, .8, v + .18 * (n1 - .5)), 0, 1)[..., None]; hz = .8
    sky = np.where((v > hz + .01 * (n2 - .5))[..., None], R(gr) * (1 + .5 * (n1[..., None] - .5)), sky); sky = sky * (.86 + .28 * n2[..., None])
    fg = np.array([238, 222, 190], np.float32); rb = R(robe); q = np.clip(ss(.12, .34, v) * (.55 + .75 * n1), 0, .95)[..., None]; fig = fg * (1 - q) + rb * q; fig = fig * (.92 + .16 * n2[..., None]); shade = blur(k, 5)[..., None]; fig *= 1 - .55 * shade
    im = sky * (1 - m[..., None]) + fig * m[..., None]
    if name in DISC:
        cx, cy, rr, gc = DISC[name]; rd = np.hypot(xx - cx * w2, yy - cy * h2) / (rr * w2); dm = (1 - ss(.97, 1.0, rd))[..., None] * (1 - m[..., None])
        im = im * (1 - dm) + R(gc) * (.72 + .5 * n1[..., None] - .25 * ss(.6, 1, rd)[..., None]) * dm
    edge = np.clip(blur(m, 5) * (1 - m) * 3.2, 0, 1)[..., None]; im *= 1 - .42 * edge
    inkc = np.array([26, 14, 10], np.float32); im = im * (1 - k[..., None]) + inkc * k[..., None]
    pap = mtile(detrend(vellum(300, 500, .5, 1, np.array([200, 200, 200.]), 0, 2.2), 30), h2, w2); im = im * pap
    # flaking + vignette
    fl = ss(.80, .86, fbm(h2, w2, 26, 3, 11))[..., None] * .35; im = im * (1 - fl) + C['vellum'] * fl
    e = edge_dist(h2, w2); im *= (1 - .45 * np.exp(-e / 26))[..., None]
    o = rs(np.clip(im, 0, 255), W); o = np.clip(o + (o - blur(o, 1.1)) * .5, 0, 255); return o
if __name__ == '__main__':
    which = sys.argv[1:] or list(A)
    for n in which: print(n, [round(v) for v in frame_box(load(A[n][0]))]); save(art(n), 'art_' + n, 66)
