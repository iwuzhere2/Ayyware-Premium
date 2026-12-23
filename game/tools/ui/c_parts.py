from lib import *
import sys
from scipy import ndimage as ndi
which = sys.argv[1:]
def want(k): return not which or k in which
U = '/tmp/claude-0/s/666842114555/scratchpad/ui/'
def leather(h, w, col, scale=.9, seed=2):
    a = load('m452676')[365:700, 152:276]; t = detrend(a, 40); t = lum(t)[..., None] if t.max() < 9 else t; t = 1 + (mtile(rs(np.repeat(t, 3, 2), 124 * 2.2 * scale), h, w) - 1) * 1.1
    n = fbm(h, w, 5, 5, seed)[..., None]; return np.clip(t * np.array(col, np.float32) * (.7 + .6 * n), 0, 255)
def wob(d, a, b, n): return ss(a - 1, a + .6, d + n) * (1 - ss(b - .6, b + 1, d + n))
if want('cards'):
    W, H = 420, 900
    # paper: hand-ruled red and blue border, like the Cloisters playing cards
    al, d = deckle(H, W, 7, 5, 31, 2); im = torn(vellum(H, W, .5, 8, C['vellum'] * 1.02, .42), al, d, 22)
    n = (fbm(H, W, 30, 3, 2) - .5) * 5; e = edge_dist(H, W); nn = fbm(H, W, 60, 3, 4)
    for x0, x1, c in ((17, 22.5, (166, 44, 26)), (27, 29.5, (38, 62, 78))):
        k = (wob(e, x0, x1, n) * (.62 + .38 * ss(.3, .55, nn)))[..., None]; im = im * (1 - k) + np.array(c, np.float32) * k
    save(shadow(im, al, 0, 4, 4, .6), 'card_common', 66)
    # gold and silver: a gilt Persian doublure
    a = load('m452678'); g = quad(a, [(20, 16), (707, 14), (709, 1052), (22, 1050)], 687, 1038)
    def gilt(metal):
        S = W / 687; b = rs(g, W)  # 420 x 634
        o = np.zeros((H, W, 3), np.float32); top = b[:200]; bot = b[-200:]; o[:200] = top; o[-200:] = bot
        mid = b[200:434]; m2 = np.concatenate([mid, mid[::-1]], 0); m2 = np.tile(m2, (3, 1, 1)); o[200:H - 200] = m2[:H - 400]
        # even out the panel so words sit cleanly on it
        e = edge_dist(H, W); inn = ss(38, 58, e)[..., None]; pat = detrend(mtile(rs(b[150:470, 95:325], W), H, W), 30); base = np.array([206, 166, 88], np.float32) if metal == 'gold' else np.array([188, 190, 188], np.float32)
        fld = base * (1 + (lum(pat)[..., None] - 1) * .9) * (.82 + .36 * fbm(H, W, 5, 5, 9)[..., None])
        if metal != 'gold':
            L = lum(o)[..., None]; o = np.clip((L / 255) ** .9 * 1.35, 0, 1) * np.array([226, 230, 232], np.float32); tn = ss(.55, .9, fbm(H, W, 6, 5, 21))[..., None]; o = o * (1 - .35 * tn * np.array([.5, .7, 1.])); fld = fld * (1 - .25 * tn * np.array([.4, .7, 1.1]))
        else: o = 255 * np.clip(o / 255 * 1.22, 0, 1) ** 1.05
        return o * (1 - inn) + fld * inn
    for metal, nm, sd in (('silver', 'card_rare', 51), ('gold', 'card_epic', 52)):
        im = gilt(metal); al, d = deckle(H, W, 6, 2.2, sd, 1.4); im = im * (1 - .5 * np.exp(-d / 5))[..., None]; save(shadow(im, al, 0, 4, 4, .65), nm, 68)
    # Veyl-lit: black morocco, gold corners, blue light in the cracks
    a = load('m452676'); q = quad(a, [(37, 37), (775, 37), (784, 1128), (24, 1138)], W, int(W * 1100 / 750)); h = q.shape[0]; o = np.zeros((H, W, 3), np.float32)
    lea = leather(H, W, (34, 33, 40), .8, 6); e = edge_dist(H, W); o[:] = lea; cs = 150; gmk = lambda z: ss(38, 62, blur(z[..., 0] - z[..., 2], .7))[..., None]
    o[:cs] = q[:cs]; o[H - cs:] = q[h - cs:]; o[cs:H - cs, :26] = mtile(q[cs + 20:h - cs - 20, W - 26:], H - 2 * cs, 26)[:, ::-1]; o[:cs, :26] = o[:cs, W - 26:][:, ::-1]; o[H - cs:, :26] = o[H - cs:, W - 26:][:, ::-1]; o[cs:H - cs, W - 26:] = mtile(q[cs + 20:h - cs - 20, W - 26:], H - 2 * cs, 26)
    f = ss(24, 32, e)[..., None]; gm = gmk(o); o = lea * (1 - gm) + o * 1.1 * gm; f = 0; o[..., 2] *= 1.06
    v = fbm(H, W, 7, 6, 77); v2 = fbm(H, W, 9, 6, 78); r = np.abs(v - .5); crack = np.exp(-(r / .0035) ** 2) * ss(.4, .6, v2) * .8; glow = blur(crack, 14) * 3.2 + blur(crack, 3) * .7; keep = (1 - .8 * gm[..., 0])
    o = o + (np.array([40, 150, 215], np.float32) * np.clip(glow, 0, 1.2)[..., None] * .55 + np.array([95, 190, 235], np.float32) * crack[..., None]) * keep[..., None]
    al, d = deckle(H, W, 6, 2, 53, 1.2); rim = np.exp(-d / 5)[..., None]; o = o * (1 - .4 * rim); A = shadow(o, al, 0, 3, 5, .7); save(A, 'card_legendary', 70)
if want('slabs'):  # wide versions for lists of choices: ruled vellum, gold, silver
    W, H = 720, 180; al, d = deckle(H, W, 7, 4, 35, 2); im = torn(vellum(H, W, .5, 18, C['vellum'] * 1.02, .35), al, d, 18); n = (fbm(H, W, 40, 3, 2) - .5) * 4; e = edge_dist(H, W); nn = fbm(H, W, 60, 3, 4)
    for x0, x1, c in ((16, 20.5, (166, 44, 26)), (24, 26.5, (38, 62, 78))):
        k = (wob(e, x0, x1, n) * (.62 + .38 * ss(.3, .55, nn)))[..., None]; im = im * (1 - k) + np.array(c, np.float32) * k
    save(shadow(im, al, 0, 4, 4, .6), 'slab_ruled', 66)
    for m in ('card_rare', 'card_epic'):
        a = np.asarray(Image.open(OUT + m + '.webp').convert('RGBA')).astype(np.float32); a = np.rot90(a); a = rs(a, 720); h = a.shape[0]; o = np.concatenate([a[:90], a[h - 90:]], 0); k = np.linspace(0, 1, 40)[:, None, None]; k = k * k * (3 - 2 * k); o[70:110] = o[70:110] * 1
        mid = a[70:110]; mid2 = a[h - 110:h - 70]; o[70:110] = mid * (1 - k) + mid2 * k; save(o, 'slab_' + m[5:], 66)
if want('buttons'):
    a = load('m452676'); q = quad(a, [(37, 37), (775, 37), (784, 1128), (24, 1138)], 750, 1100); r = 22
    def bt(name, W, H, col, seed, gild=1.15):
        lea = leather(H, W, col, .8, seed); o = lea.copy(); t = q[10:10 + r + 4, 330:610]; l = q[150:900, 740 - r - 4:740][:, ::-1]
        def lay(dst, src, tile_ax):
            n = dst.shape[tile_ax]; s = np.concatenate([src, np.flip(src, tile_ax)], tile_ax); s = np.take(np.concatenate([s] * 4, tile_ax), range(n), tile_ax); k = ss(30, 58, blur(s[..., 0] - s[..., 2], .5))[..., None]; dst[:] = dst * (1 - k) + np.clip(s * gild, 0, 255) * k
        lay(o[4:4 + r + 4, 18:W - 18], t, 1); lay(o[H - r - 8:H - 4, 18:W - 18], t[::-1], 1); lay(o[18:H - 18, 4:4 + r + 4], l, 0); lay(o[18:H - 18, W - r - 8:W - 4], l[:, ::-1], 0)
        al, d = deckle(H, W, 4, 1.6, seed, 1); hl = np.exp(-((d - 3) / 1.6) ** 2)[..., None]; y = np.linspace(1, 0, H)[:, None, None]; o = o * (1 - .55 * np.exp(-d / 3)[..., None]) + 60 * hl * y
        o *= (1.12 - .3 * np.linspace(0, 1, H) ** 2)[:, None, None]; save(shadow(o, al, 0, 3, 3, .7), name, 78)
    bt('btn_red', 640, 128, (134, 32, 26), 3, 1.25); bt('btn_dark', 640, 128, (62, 46, 34), 4, .95)
if want('tag'):
    W, H = 420, 340; al, d = deckle(H, W, 9, 3, 61, 1.5); y, x = np.mgrid[0:H, 0:W].astype(np.float32); c = 34
    cut = np.minimum(x + y - c - 8, (W - x) + y - c - 8) / 1.41; al *= ss(-.5, .8, cut); d = np.minimum(d, np.maximum(cut, 0)); im = torn(vellum(H, W, .55, 60, (222, 198, 150)), al, d, 14); save(shadow(im, al, 2, 5, 5, .75), 'tag', 72)
if want('initial'):
    a = load('c164662')[330:1100, 500:1260]; f = a[60:290, 215:425]; g = lum(f); g = detrend(g, 25); g = np.clip((g - .75) / .5, 0, 1); f = np.concatenate([g, g[:, ::-1]], 1); f = np.concatenate([f, f[::-1]], 0); f = rs(f, 200, 200)
    N = 220; o = np.zeros((N, N, 3), np.float32); k = np.zeros((N, N), np.float32); k[10:210, 10:210] = f; o[:] = np.array([84, 18, 20]) * (1 - k[..., None] * .75) + np.array([214, 150, 62]) * k[..., None] * .75; o *= (.8 + .4 * fbm(N, N, 5, 5, 3))[..., None]
    e = edge_dist(N, N) + (fbm(N, N, 24, 3, 6) - .5) * 3; gl = wob(e, 5, 15, 0)[..., None]; o = o * (1 - gl) + np.array([222, 170, 76]) * (.7 + .5 * fbm(N, N, 18, 4, 2)[..., None]) * gl; ln = (np.exp(-((e - 4) / 1.3) ** 2) + np.exp(-((e - 16) / 1.3) ** 2))[..., None]; o *= 1 - .8 * np.clip(ln, 0, 1)
    save(np.dstack([o, ss(1, 3, e) * 255]), 'initial', 74)
if want('ring'):
    a = load('m923639')[500:3450, 700:2950]; k = 2250 / 250; cx, cy = 129 * k, 206 * k
    g = lum(a); gray = np.abs(a[..., 0] - a[..., 2]); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
    ys, xs = np.where((gray > 30) & (y > 1100)); cx = (np.percentile(xs, .05) + np.percentile(xs, 99.95)) / 2; R = (np.percentile(xs, 99.95) - np.percentile(xs, .05)) / 2; cy = np.percentile(ys, 99.95) - R; print(cx, cy, R)
    r = np.hypot(x - cx, y - cy); hole = ss(.765, .775, r / R); disc = 1 - ss(.99, 1.0, r / R); th = (ndi.binary_fill_holes(gray > 34) & (y < cy - R * .9) & (y > cy - R * 1.28)).astype(np.float32); al = np.clip(disc + th, 0, 1) * hole
    o = a * np.array([.98, .84, .62]) * .92; o *= (1 - .5 * np.exp(-((r / R - .775) / .02) ** 2) - .35 * np.exp(-((r / R - .99) / .02) ** 2))[..., None]
    y0 = int(cy - R * 1.3); o = np.dstack([o, al * 255])[y0:int(cy + R * 1.04), int(cx - R * 1.04):int(cx + R * 1.04)]; o[..., :3] *= o[..., 3:] / 255; o = rs(o, 260); o[..., :3] /= np.maximum(o[..., 3:] / 255, .01); save(shadow(np.clip(o[..., :3], 0, 255), o[..., 3] / 255, 0, 3, 4, .6), 'ring', 80); print('hole centre', (cy - y0) / (R * 2.34), 'ratio')
if want('orn'):
    def mask(sid, box, w, name, lo=.35, hi=.8, q=60):
        a = load(sid); H, W = a.shape[:2]; c = a[int(box[1] * H):int(box[3] * H), int(box[0] * W):int(box[2] * W)]; g = lum(c); bg = np.percentile(g, 85); k = 1 - np.clip((g / bg - lo) / (hi - lo), 0, 1); k = rs(k, w); o = np.zeros(k.shape + (4,), np.float32); o[..., 3] = k * 255; save(o, name, q)
    mask('m423456', (.27, .04, .73, .93), 320, 'orn_wreath'); mask('m414303', (.15, .17, .85, .8), 300, 'orn_moon'); mask('m414303', (.25, .77, .76, .96), 300, 'orn_beasts'); mask('m424935', (.03, .22, .97, .8), 520, 'orn_frieze', .3, .75, 30)
