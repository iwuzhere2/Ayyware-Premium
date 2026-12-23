# Shared helpers for building assets/ui from CC0 museum scans. Source scans live outside the repo (SRC).
import os, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = os.environ.get('UI_SRC', '/tmp/claude-0/s/666842114555/scratchpad/ui/src/full/')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui/')
C = {k: np.array([int(v[i:i+2], 16) for i in (0, 2, 4)], np.float32) for k, v in dict(black='14100d', umber='3a2618', vellum='e2cda0', bone='f3e6c8', ochre='c8862e', ox='7d1f1a', verd='3f7d6e', veyl='3fb4e6', gold='d9a441').items()}
def load(i): return np.asarray(Image.open(SRC + i + '.jpg').convert('RGB')).astype(np.float32)
def rs(a, w, h=None):
    h = h or round(a.shape[0] * w / a.shape[1]); return cv2.resize(a, (int(w), int(h)), interpolation=cv2.INTER_AREA if w < a.shape[1] else cv2.INTER_CUBIC)
def lum(a): return a[..., :3] @ np.array([.3, .59, .11], np.float32)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fbm(h, w, base=4, octv=5, seed=0, gain=.5):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for k in range(octv):
        n = base * 2 ** k; gh, gw = max(2, round(n * h / max(h, w)) + 2), max(2, round(n * w / max(h, w)) + 2)
        o += amp * cv2.resize(r.random((gh, gw)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); tot += amp; amp *= gain
    o /= tot; return (o - o.min()) / (o.max() - o.min())
def detrend(a, s=60): return a / np.maximum(blur(a, s), 1)
def mtile(t, h, w):
    m = np.concatenate([np.concatenate([t, t[:, ::-1]], 1), np.concatenate([t[::-1], t[::-1, ::-1]], 1)], 0)
    r = np.tile(m, (h // m.shape[0] + 1, w // m.shape[1] + 1, 1)); return r[:h, :w]
_v = None
def vellum(h, w, scale=.5, seed=0, col=C['vellum'], stain=.35, tex=1.6):
    """Real vellum surface (Cloisters card) relit to a flat field, with stains."""
    global _v
    if _v is None:
        a = load('m475551'); _v = a[800:1370, 640:1680]
    t = detrend(_v, 90); t = rs(t, _v.shape[1] * scale); t = 1 + (mtile(t, h, w) - 1) * tex
    n = fbm(h, w, 3, 6, seed); m = fbm(h, w, 14, 4, seed + 9)
    k = 1 - stain * ss(.45, .95, n)[..., None] * np.array([.55, .75, 1.0], np.float32) - .1 * (m[..., None] - .5)
    k *= 1.06; return np.clip(t * col * k, 0, 255)
def edge_dist(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
def deckle(h, w, inset=9, rough=7, seed=1, fine=2.5):
    """Torn-edge alpha + distance-to-edge."""
    d = edge_dist(h, w) - inset - rough * (fbm(h, w, max(h, w) / 60, 4, seed) - .5) * 2 - fine * (fbm(h, w, max(h, w) / 9, 2, seed + 3) - .5) * 2
    al = np.clip(d + .5, 0, 1); al = blur(al, .6)
    dist = cv2.distanceTransform((d > 0).astype(np.uint8), cv2.DIST_L2, 5); return al, dist
def torn(img, al, dist, burn=16, rim=2.2):
    k = np.exp(-dist / burn)[..., None]; img = img * (1 - k * np.array([.42, .55, .72], np.float32))
    r = np.exp(-((dist - 1.2) / rim) ** 2)[..., None]; return np.clip(img * (1 - .5 * r) + np.array([250, 236, 205], np.float32) * .5 * r, 0, 255)
def shadow(rgb, al, dx=0, dy=5, s=6, op=.6):
    """Bake a soft contact shadow into the alpha image."""
    h, w = al.shape; sh = blur(cv2.warpAffine(al, np.float32([[1, 0, dx], [0, 1, dy]]), (w, h)), s) * op
    A = al + sh * (1 - al); col = (rgb * al[..., None] + np.array([12, 7, 4], np.float32) * (sh * (1 - al))[..., None]) / np.maximum(A, 1e-4)[..., None]
    return np.dstack([col, A * 255])
def save(a, name, q=78, **k):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); p = OUT + name + '.webp'; im.save(p, quality=q, method=6, alpha_quality=80, **k)
    print(f'{name} {im.size} {im.mode} {os.path.getsize(p) / 1024:.0f}KB')
def quad(a, pts, w, h): return cv2.warpPerspective(a, cv2.getPerspectiveTransform(np.float32(pts), np.float32([[0, 0], [w, 0], [w, h], [0, h]])), (w, h), flags=cv2.INTER_CUBIC)
def ink(a, s=25, lo=.55, hi=.95):
    """Ink coverage 0..1 from an engraving scan, paper tone removed."""
    g = lum(a) if a.ndim == 3 else a; r = g / np.maximum(blur(cv2.dilate(g, np.ones((9, 9))), s), 1); return 1 - np.clip((r - lo) / (hi - lo), 0, 1)
