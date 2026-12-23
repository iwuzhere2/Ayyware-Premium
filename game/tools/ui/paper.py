#!/usr/bin/env python3
"""python3 tools/ui/paper.py -> assets/ui/paper.webp (tiling page stock), grain.webp (tiling print grain laid over every screen), rule.webp (hand-ruled line)."""
import numpy as np, os
from PIL import Image, ImageFilter, ImageDraw
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui/'); R = np.random.default_rng(4); N = 512
def fbm(n, oct=5, base=4, rough=.55):
    o = np.zeros((n, n)); a = 1.
    for k in range(oct):
        f = base * 2 ** k; g = R.random((f, f)); im = Image.fromarray((np.tile(g, (3, 3)) * 255).astype('uint8')).resize((n * 3, n * 3), Image.BICUBIC).crop((n, n, 2 * n, 2 * n)); o += a * (np.asarray(im) / 255. - .5); a *= rough
    return o
base = np.array([243, 230, 203.])[None, None] * np.ones((N, N, 1)); cloud = fbm(N, 4, 3); tooth = R.normal(0, 1, (N, N)); im = base + cloud[..., None] * np.array([13, 15, 19]) + tooth[..., None] * 2.4
fib = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(fib)
for _ in range(240):
    x, y = R.random(2) * N; a = R.random() * 6.3; L = 6 + R.random() * 16; c = int(40 + R.random() * 60); pts = [(x + np.cos(a + t * .5) * L * t, y + np.sin(a + t * .5) * L * t) for t in np.linspace(0, 1, 5)]
    for ox in range(3):
        for oy in range(3): d.line([(px + ox * N, py + oy * N) for px, py in pts], fill=c)
fib = np.asarray(fib.crop((N, N, 2 * N, 2 * N)).filter(ImageFilter.GaussianBlur(.6))) / 255.
im -= fib[..., None] * np.array([60, 66, 70]); Image.fromarray(im.clip(0, 255).astype('uint8')).save(O + 'paper.webp', quality=70, method=6)
N = 200; g = R.normal(0, 1, (N, N)) * .6 + fbm(N, 6, 16, .8) * 1.6; a = np.abs(g); col = np.where(g[..., None] > 0, np.array([255, 246, 220]), np.array([40, 20, 30])); al = (np.clip((a - .5) * 26, 0, 26) // 9) * 9; col = np.where(al[..., None] > 0, col, 0)
Image.fromarray(np.dstack([col, al]).astype('uint8'), 'RGBA').save(O + 'grain.webp', quality=60, alpha_quality=60, method=6)
print({f: os.path.getsize(O + f) for f in ('paper.webp', 'grain.webp')})
