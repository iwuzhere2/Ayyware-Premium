from lib import *
import sys
which = sys.argv[1:]
def want(k): return not which or k in which
INK = np.array([52, 28, 16], np.float32)
def lay(im, k, x, y, col=INK, op=1.):
    h, w = k.shape; H, W = im.shape[:2]; x, y = int(x), int(y); x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    m = k[y0 - y:y1 - y, x0 - x:x1 - x, None] * op; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - m) + col * m
if want('chart'):
    W, H = 720, 2010; im = vellum(H, W, .5, 40, (217, 189, 138), .5, 1.7)
    a = load('m358367'); h, w = a.shape[:2]
    disc = a[int(.165 * h):int(.755 * h), int(.115 * w):int(.89 * w)]; k = ink(disc, 30, .5, .95); yy, xx = np.mgrid[0:k.shape[0], 0:k.shape[1]]; k = k * (np.hypot((xx / k.shape[1] - .5) / .5, (yy / k.shape[0] - .5) / .5) < 1.0)
    K = rs(k, 900); lay(im, blur(K, .4), -90, 440, INK, .34)
    # celestial creatures from the northern sheet, faint, low on the chart
    n = load('m358366'); n = n[230:1640, 130:1520]; k2 = ink(n, 25, .5, .95); yy, xx = np.mgrid[0:k2.shape[0], 0:k2.shape[1]]; k2 = k2 * (np.hypot(xx / k2.shape[1] - .5, yy / k2.shape[0] - .5) < .5); lay(im, rs(k2, 860), -70, 1390, INK, .24)
    # sea serpent
    m = load('m426147'); h, w = m.shape[:2]; c = m[int(.34 * h):int(.655 * h), int(.17 * w):int(.86 * w)]; k = ink(c, 60, .35, .85); H2, W2 = k.shape; yy, xx = np.mgrid[0:H2, 0:W2]; fade = ss(1.0, .86, yy / H2 + 0 * xx) if False else 1 - ss(.86, 1, yy / H2); lay(im, rs(k * fade, 210), 52, 62, INK, .7)
    # compass of dragons, hand coloured
    v = load('m337061'); h, w = v.shape[:2]; cx, cy, R = .452 * w, .624 * h, .338 * w; q = v[int(cy - R):int(cy + R), int(cx - R):int(cx + R)]; q = rs(q, 190, 190); yy, xx = np.mgrid[0:190, 0:190]; m = (1 - ss(92, 95, np.hypot(xx - 95, yy - 95)))[..., None] * .82; X, Y = 480, 66; im[Y:Y + 190, X:X + 190] = im[Y:Y + 190, X:X + 190] * (1 - m) + (q * np.array([.95, .87, .72])) * m
    # ruled border with a degree scale
    e = edge_dist(H, W); nn = (fbm(H, W, 40, 3, 3) - .5) * 3; L = lambda p, t: np.exp(-((e + nn - p) / t) ** 2)
    k = np.clip(L(26, 1.3) + L(40, 1.1) + L(45, .9), 0, 1); yy, xx = np.mgrid[0:H, 0:W]; along = np.where(np.minimum(xx, W - xx) < np.minimum(yy, H - yy), yy, xx); band = (e > 26) & (e < 40); k = np.maximum(k, band * ((along // 24) % 2 == 0) * .8); k *= .6 + .5 * fbm(H, W, 30, 4, 8); im = im * (1 - k[..., None] * .8) + np.array([60, 30, 18]) * k[..., None] * .8
    # water stain, folds, burnt edge
    r = np.hypot(xx - 610, (yy - 520) * .95); st = np.exp(-((r - 150 - 26 * fbm(H, W, 6, 3, 5)) / 5) ** 2) * .28; im *= (1 - st * np.array([[[.5, .7, 1.]]]).repeat(1, 0) if False else 1 - st[..., None] * np.array([.5, .7, 1.]))
    for fx in (W / 2,): f = np.exp(-((xx - fx) / 1.6) ** 2)[..., None]; im = im * (1 - .28 * f) + 16 * np.exp(-((xx - fx - 4) / 2.5) ** 2)[..., None]
    for fy in (H / 3, H * 2 / 3): f = np.exp(-((yy - fy) / 1.6) ** 2)[..., None]; im = im * (1 - .28 * f) + 16 * np.exp(-((yy - fy - 4) / 2.5) ** 2)[..., None]
    im *= (1 - np.exp(-e / 42)[..., None] * np.array([.38, .5, .62])); save(im, 'chart', 58)
if want('cloth'):
    a = load('m452309'); h, w = a.shape[:2]; a = quad(a, [(.03 * w, .025 * h), (.965 * w, .025 * h), (.955 * w, .975 * h), (.055 * w, .975 * h)], 900, 1370)
    top = a[:560]; mid = a[560:800]; bot = a[-230:]  # lengthen to phone height
    o = np.concatenate([top, a[560:640], a[330:560][::-1], a[330:560], bot], 0); o = rs(a, 720, 1300); o = o * np.array([.8, .72, .72]) * (.62 + .5 * fbm(1300, 720, 4, 5, 3)[..., None]); o += (o - blur(o, 1)) * .4; save(o, 'cloth', 40)
if want('plan'):
    W, H = 720, 960; im = vellum(H, W, .5, 70, (80, 92, 95), .3, 1.7); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); g = np.zeros((H, W), np.float32); n = (fbm(H, W, 30, 3, 1) - .5) * 2.4
    for s, t, o_ in ((24, .7, .10), (120, 1.0, .2)):
        for z, c in ((xx + n, W / 2), (yy + n, H * .47)): d = np.abs((z - c + s / 2) % s - s / 2); g = np.maximum(g, np.exp(-(d / t) ** 2) * o_)
    r = np.hypot(xx - W / 2, yy - H * .47)
    for R in (150, 230, 310): g = np.maximum(g, np.exp(-((r + n - R) / 1.1) ** 2) * (.32 if R != 230 else .2))
    white = np.array([236, 232, 206], np.float32); im = im * (1 - g[..., None]) + white * g[..., None]
    a = load('m387675'); h, w = a.shape[:2]; k = ink(a[int(.02 * h):int(.33 * h), int(.05 * w):int(.95 * w)], 40, .5, .95); k = rs(k, 640); k *= np.clip(1.15 - np.abs(np.linspace(-1, 1, k.shape[1]))[None] ** 6, 0, 1); lay(im, k * (1 - ss(.75, 1, np.linspace(0, 1, k.shape[0]))[:, None]), 40, 22, np.array([226, 220, 196], np.float32), .22)
    al, d = deckle(H, W, 9, 6, 71, 2); e = edge_dist(H, W); ln = np.exp(-((e + n - 26) / 1.4) ** 2) * .6 + np.exp(-((e + n - 31) / .9) ** 2) * .4; im = im * (1 - ln[..., None]) + np.array([206, 190, 150]) * ln[..., None]; save(shadow(torn(im, al, d, 20), al), 'plan', 62)
if want('page'):
    # codex leaf: Ghent calendar border (flowers, sleeping boar), writing scraped away
    a = load('c169757'); h, w = a.shape[:2]; a = a[int(.018 * h):int(.905 * h), int(.012 * w):int(.94 * w)]; k = a.shape[1] / 760
    g = lambda z: np.clip((z / 255) ** 1.12 * 255 * np.array([1.02, .97, .86]), 0, 255)
    s_ = a[int(20 * k):int(735 * k), int(686 * k):int(752 * k)][:, ::-1]; s_ = rs(s_, 150); s_ = np.concatenate([s_, s_[::-1]], 0); e = np.arange(150)[None]; s_ = g(s_) * (1 - .8 * np.exp(-((e - 146) / 2.2) ** 2))[..., None] * (1 - .3 * np.exp(-e / 12))[..., None]; save(rs(s_, 132), 'margin', 62)
    f = a[int(752 * k):int(902 * k), int(12 * k):int(748 * k)]; f = rs(f, 840); y = np.arange(f.shape[0])[:, None]; f = g(f) * (1 - .8 * np.exp(-((y - 3) / 2.2) ** 2))[..., None]; save(f, 'foot', 62)
if want('banner'):
    W, H = 900, 300; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); n = fbm(H, W, 90, 4, 5); st = cv2.resize(np.random.default_rng(4).random((H // 2, 14)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    v = np.abs(yy / H - .5) * 2; edge = .80 + .13 * (st - .5) + .10 * (fbm(H, W, 12, 3, 8) - .5); endl = xx / W * 9 + (st - .5) * 1.8 ; endr = (1 - xx / W) * 7 + (st[:, ::-1] - .5) * 2.4
    k = ss(0, .05, edge - v) * ss(.2, .8, endl) * ss(.2, 1.0, endr); dry = ss(.62, .8, st * .7 + n * .4) * ss(.5, 1, np.maximum(xx / W, 1 - xx / W) * 1.05); k *= 1 - .7 * dry
    col = np.array([20, 14, 12]) * (1 + .9 * (n[..., None] - .3)); save(np.dstack([col, blur(k, .7) * 246]), 'brush', 60)
if want('dark'):
    import importlib; sys.argv = ['x', 'none']; cp = importlib.import_module('c_parts'); save(cp.leather(900, 600, (46, 33, 25), .95, 12), 'leather', 50)
