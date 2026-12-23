from lib import *
import sys
from scipy import ndimage as ndi
which = sys.argv[1:]
def want(k): return not which or k in which
if want('vellum'): save(vellum(800, 600, .5, 3), 'vellum', 62)
if want('slips'):
    for n, (w, h, s) in dict(slip=(760, 520, 11), slip2=(720, 168, 23)).items():
        al, d = deckle(h, w, 12, 8, s); save(shadow(torn(vellum(h, w, .5, s, C['vellum'] * 1.04), al, d), al), n, 70)
if want('frame'):
    a = np.rot90(load('m461445'), 3).copy(); H, W = a.shape[:2]; print(W, H)
    white = (a.min(2) > 246).astype(np.uint8); lab, n = ndi.label(white)
    c = lab == lab[H // 2, W // 2]; ys, xs = np.where(c); x0, x1, y0, y1 = np.percentile(xs, .5), np.percentile(xs, 99.5), np.percentile(ys, .5), np.percentile(ys, 99.5); print('open', x0, x1, y0, y1)
    sil = ndi.binary_fill_holes(white == 0); ys, xs = np.where(sil); X0, X1, Y0, Y1 = np.percentile(xs, .3), np.percentile(xs, 99.7), np.percentile(ys, .3), np.percentile(ys, 99.7); print('outer', X0, X1, Y0, Y1)
    # rebuild to portrait proportions: corners kept, sides extended by mirroring
    T = 88; OW, OH = 720, 900
    t = (x0 - X0); sc = T / t
    f = rs(a[int(Y0):int(Y1), int(X0):int(X1)], (X1 - X0) * sc); h, w = f.shape[:2]; ty = int((y0 - Y0) * sc); print('scaled', w, h, ty)
    def ext(strip, n, ax):  # lengthen along axis from a centred cut by mirror repeats
        L = strip.shape[ax]
        if n <= L: a1 = np.take(strip, range(0, (n + 1) // 2), ax); b1 = np.take(strip, range(L - n // 2, L), ax); return np.concatenate([a1, b1], ax)
        m = np.concatenate([strip, np.flip(strip, ax)], ax); return np.take(np.concatenate([m] * 3, ax), range(n), ax)
    o = np.zeros((OH, OW, 4), np.float32); C1 = ty + 8
    top = np.concatenate([f[:C1, :C1], ext(f[:C1, C1:w - C1], OW - 2 * C1, 1), f[:C1, w - C1:]], 1); bot = np.concatenate([f[h - C1:, :C1], ext(f[h - C1:, C1:w - C1], OW - 2 * C1, 1), f[h - C1:, w - C1:]], 1)
    o[:C1, :, :3] = top; o[OH - C1:, :, :3] = bot; o[C1:OH - C1, :C1, :3] = ext(f[C1:h - C1, :C1], OH - 2 * C1, 0); o[C1:OH - C1, OW - C1:, :3] = ext(f[C1:h - C1, w - C1:], OH - 2 * C1, 0)
    # age it: deepen crevices, warm
    g = o[..., :3]; L = lum(g) / 255; g = 255 * (np.clip(g / 255, 0, 1) ** 1.35) * np.array([1.02, .93, .8]); 
    dim = 1 - .45 * fbm(OH, OW, 5, 5, 4)[..., None] ** 1.5; o[..., :3] = g * dim
    al = np.ones((OH, OW), np.float32); I = T - 3; al[I:OH - I, I:OW - I] = 0
    wm = (lum(top) > 1e9); al *= ss(0, 2.5, edge_dist(OH, OW)); 
    # inner shadow falling on the picture
    y, x = np.mgrid[0:OH, 0:OW]; di = np.minimum(np.minimum(x - I, OW - 1 - I - x), np.minimum(y - I, OH - 1 - I - y)).astype(np.float32); sh = np.where(di >= 0, np.exp(-di / 16) * .75 + np.exp(-np.maximum(y - I, 0) / 26) * .35, 0)
    A = np.where(al > 0, al, np.clip(sh, 0, .9)); o[..., :3] = np.where(al[..., None] > 0, o[..., :3], np.array([10, 6, 4])); o[..., 3] = blur(A.astype(np.float32), .6) * 255
    save(o, 'frame', 74)
if want('cover'):
    s = 1.62; W0 = 760; a = load('m452703'); a = quad(a, [(36 * s, 29 * s), (474 * s, 29 * s), (474 * s, 706 * s), (31 * s, 703 * s)], W0, 1174)
    L = lum(a); H0 = 1174; dark = blur(L, 1.2) < 92; lab, n = ndi.label(dark); c = lab[587, 241]
    f = ndi.binary_fill_holes(ndi.binary_closing(lab == c, iterations=2)); f = ndi.binary_opening(f, iterations=3); bl = f[587:, :380]; f = np.zeros_like(f); f[587:, :380] = bl; f[587:, 380:] = bl[:, ::-1]; f[:587] = f[587:][::-1]
    f[1065:] = False; f[:109] = False; f = cv2.morphologyEx(f.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))).astype(bool); al = 1 - blur(f.astype(np.float32), .8)
    ins = ndi.distance_transform_edt(f); y = np.arange(H0)[:, None]; sh = np.where(f, np.clip(np.exp(-ins / 12) * .8, 0, 1), 0); A = np.maximum(al, sh)
    g = a / 255; g = np.clip((g - .06) * 1.12, 0, 1) ** 1.12; w = (a[..., 0] - a[..., 2])[..., None] / 90; g = g * (1 + .12 * np.clip(w, 0, 1)) * np.array([1.06, .96, .82]); g = g * 255 * (.78 + .4 * fbm(H0, W0, 5, 5, 3)[..., None])
    gl = np.exp(-((ins + 0) / 1) ** 2) * 0; g = np.where((al < .5)[..., None], np.array([12, 6, 4]), g); g += (g - blur(g, 1.3)) * .7; o = np.dstack([g, A * 255])
    save(o[:495], 'cover_top', 74); save(o[495:677], 'cover_mid', 74); save(o[677:], 'cover_bot', 74)
if want('seal'):
    N = 260; a = load('c97345'); cx, cy, R = 877, 913, 770; g = lum(a)[cy - R:cy + R, cx - R:cx + R]; g = rs(g, 200); g = g - blur(g, 26); g = g / g.std()
    y, x = np.mgrid[0:N, 0:N].astype(np.float32); x -= N / 2; y -= N / 2; r = np.hypot(x, y); th = np.arctan2(y, x)
    rg = np.random.default_rng(5); edge = 114 + sum(rg.uniform(1.2, 4.2) / (1 + .25 * k) * np.cos(k * th + rg.uniform(0, 6.3)) for k in range(2, 9)); inner = 86 + 1.5 * np.cos(3 * th + 1)
    # height: raised lip round the impression
    lip = (inner + edge) / 2; hw = (edge - inner) / 2; H = np.where(r > inner, np.sqrt(np.clip(1 - ((r - lip) / (hw + 1)) ** 2, 0, 1)) * 20, 3 + 2 * fbm(N, N, 6, 3, 2)); H = blur(H.astype(np.float32), 1.6) + 1.2 * fbm(N, N, 9, 3, 7)
    gy, gx = np.gradient(H); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nx, ny = -gx * nz, -gy * nz; l = np.array([-.5, -.62, .6]); dif = np.clip(nx * l[0] + ny * l[1] + nz * l[2], 0, 1); hz = l + np.array([0, 0, 1]); hz /= np.linalg.norm(hz); sp = np.clip(nx * hz[0] + ny * hz[1] + nz * hz[2], 0, 1) ** 38
    G = np.zeros((N, N), np.float32); G[30:230, 30:230] = g; G *= ss(inner - 2, inner - 9, r)
    v = .2 + .85 * dif + .17 * G; base = np.array([150, 26, 20], np.float32); rgb = base * v[..., None] + np.array([255, 190, 160]) * (sp * .55 + np.clip(G - 1.3, 0, 3) * .13)[..., None]
    al = np.clip(edge - r + .5, 0, 1); save(shadow(rgb, al.astype(np.float32), 0, 5, 5, .7), 'seal', 84)
