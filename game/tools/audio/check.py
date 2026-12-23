"""Audio QA by numbers. python check.py music|sfx|spec <file.png> <mp3...>"""
import sys, json, glob
from syn import *
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets')
BANDS = [(20, 60), (60, 150), (150, 400), (400, 1000), (1000, 2500), (2500, 6000), (6000, 15000)]
def bands(x):
    F = np.fft.rfftfreq(x.shape[-1], 1 / SR); P = (np.abs(np.fft.rfft(x)) ** 2).reshape(-1, len(F)).sum(0); s = P.sum() + 1e-20; return ' '.join(f'{10 * np.log10(P[(F >= a) & (F < b)].sum() / s + 1e-9):5.0f}' for a, b in BANDS)
lufs = lambda x: -.691 + 10 * np.log10((kweight(x) ** 2).mean(1).sum() + 1e-12)
if sys.argv[1] == 'music':
    J = json.load(open(A + '/music/loops.json')); print('name  len  LUFS  peak  seam(err vs signal, step vs p99.9) | band dB', BANDS)
    for n, m in J.items():
        L = int(m['len'] * SR); full = 0; steps = []
        for q in m['stems']:
            y = read(f'{A}/music/{n}_{q}.mp3', 2); a = int(.1 * SR); lo = y[:, a:a + L]; assert y.shape[1] > a + L + 2000, 'too short'
            w = 2000; e = y[:, a + L:a + L + w] - y[:, a:a + w]; sig = np.sqrt((lo ** 2).mean()); jump = np.abs(lo[:, 0] - lo[:, -1]).max(); p = np.quantile(np.abs(np.diff(lo)), .999)
            full = full + lo * (1 if q == 'a' or 1 else 0); print(f'{n}_{q} {L / SR:6.2f} {lufs(lo):6.1f} {20 * np.log10(np.abs(lo).max()):5.1f}  {20 * np.log10(np.sqrt((e ** 2).mean()) / sig):5.0f}dB {jump / p:4.2f} | {bands(lo)}')
        k = 8; mo = [lufs(s) for s in np.array_split(full, k, 1)]; print(f'{n} MIX        {lufs(full):6.1f} {20 * np.log10(np.abs(full).max()):5.1f}  arc {" ".join(f"{v:.0f}" for v in mo)} | {bands(full)}')
elif sys.argv[1] == 'spec':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fs = sys.argv[3:]; c = 1 if len(fs) < 5 else 6; r = -(-len(fs) // c); fig, ax = plt.subplots(r, c, figsize=(18, max(3, (3.6 if c == 1 else 2.) * r)), squeeze=False)
    for i, f in enumerate(fs):
        x = read(f)[0]; q = ax[i // c][i % c]; q.specgram(x + 1e-9, NFFT=2048 if c == 1 else 512, noverlap=1024 if c == 1 else 384, Fs=SR, vmin=-130, vmax=-40); q.set_yscale('symlog', linthresh=500); q.set_ylim(30, 16000); q.set_title(os.path.basename(f), fontsize=8)
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60)
elif sys.argv[1] == 'sfx':
    J = json.load(open(A + '/sfx/sfx.json')); print('name dur loud50ms peak onset(ms) tail | bands', BANDS)
    for n, m in J.items():
        for i in range(m[0] if '-v' in sys.argv else 1):
            x = read(f'{A}/sfx/{n}_{i + 1}.mp3')[0]; a = np.abs(x); on = np.argmax(a > a.max() * .1) / SR * 1000; print(f'{n:22}{len(x) / SR:5.2f}{loud(x):7.1f}{20 * np.log10(a.max()):6.1f}{on:6.0f}{20 * np.log10(a[-300:].max() / a.max() + 1e-6):6.0f} | {bands(x)}')
