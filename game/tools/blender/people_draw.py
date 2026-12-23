"""People: body + face accents + the drawing pass. See people_render.py (passes, strokes) and people_body.py (CC0 base mesh)."""
import numpy as np, cv2, math
import people_body as B
from people_render import *
from scipy.spatial import cKDTree
import people_render as R
_keep = {}
def sub(v, g, keep=None):
    F = B.faces(g)
    if keep is not None: F = [f for f in F if keep(f)]
    u = np.unique(np.concatenate([np.array(f) for f in F])); m = -np.ones(len(v), int); m[u] = np.arange(len(u)); return u, [[m[j] for j in f] for f in F]
_neu = {}
def neutral():
    if 'v' not in _neu: _neu['v'] = B.body(.5, 25)
    return _neu['v']
ARMS = {'shoulder01.L': (0, 17, 0), 'shoulder01.R': (0, -17, 0), 'upperarm01.L': (0, 36, 0), 'upperarm01.R': (0, -36, 0)}  # rest A-pose to arms down
class Person:
    def __init__(s, skin='#c98f68', sex=0., age=25, muscle=.5, weight=.5, race=(1, 0, 0), ideal=.6, face=None, expr=None, pose=None, arms=True, gaze=(0, 0), iris='#5a7a8a', shoulders=1., extra=None, **k):
        """gaze: (right, up) degrees relative to the head, seen from the viewer. Everything else: people_body.body"""
        s.skin = hexc(skin); s.iris = hexc(iris); s.v0 = B.body(sex, age, muscle, weight, race, ideal, face, expr); s.age = age; s.sex = sex; n = neutral(); w_ = ss(.60, .54, n[:, 2]) * ss(.03, .12, np.abs(n[:, 0])); dx = s.v0[:, 0] - np.clip(s.v0[:, 0], -.17, .17); s.v0[:, 0] = np.clip(s.v0[:, 0], -.17, .17) * (1 + (shoulders - 1) * w_) + dx
        if extra: s.v0 = s.v0 + extra(n)
        sp = dict(ARMS) if arms else {}
        for b, a in (pose or {}).items(): sp[b] = tuple(np.add(sp.get(b, (0, 0, 0)), a))
        s.v = B.pose(s.v0, sp); s.M = dict(B.pose.mats); n = neutral(); s.H = s.M['head']; s.face_rot = s.H[:3, :3]
        u, f = sub(s.v, 'body'); s.u = u; s.f = f; s.body = mesh('body', s.v[u], f, s.skin, 'skin', ref=n[u], sub=2); s.eyeo = {}; s.eyec = {}; s.gd = {}
        nm = bpy.data.meshes.new('n'); nm.from_pydata(n[u].tolist(), [], f); no = bpy.data.objects.new('n', nm); bpy.context.scene.collection.objects.link(no); q = O(); q.ob = no; md = no.modifiers.new('u', 'SUBSURF'); md.levels = 2; s.nv, s.nt = evald(q); bpy.data.objects.remove(no)
        s.pv, _ = evald(s.body)
        for i, e in enumerate('lr'):
            u, f = sub(s.v, f'helper-{e}-eye'); s.eyeo[e] = mesh('eye_' + e, s.v[u], f, '#f2ead8', 'eye', sub=2, grp='eye' + e); s.eyec[e] = s.v[u].mean(0)
            g = B.rot((0, 0, 1), gaze[0]) @ B.rot((1, 0, 0), -gaze[1]) @ np.array([0, -1., 0]); s.gd[e] = s.face_rot @ g
        for g, c in (('upper-teeth', '#efe3cc'), ('lower-teeth', '#e2d3b8'), ('tongue', '#a5483f')):
            u, f = sub(s.v, 'helper-' + g); mesh(g, s.v[u], f, c, 'teeth', sub=1, grp='mouth')
        fr = s.nv[s.nt].mean(1); w = s.nv[s.nt]; nn = np.cross(w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]); k = nn[:, 1] < 0; s.tt = s.nt[k]; s.tc = fr[k]; s.tree = cKDTree(s.tc[:, [0, 2]])
    def at(s, x, z, lift=0.):
        """point of the posed face over neutral front coordinates (metres, see the grid in people/out/neutral.png)"""
        p = np.array([x, z]); best = None
        for i in s.tree.query(p, 60)[1]:
            t = s.nv[s.tt[i]]; a, b, c = t[:, [0, 2]]; M = np.array([b - a, c - a]).T; d = np.linalg.det(M)
            if abs(d) < 1e-14: continue
            uv = np.linalg.solve(M, p - a)
            if uv.min() > -.03 and uv.sum() < 1.03:
                y = t[0, 1] + uv @ (t[1:, 1] - t[0, 1])
                if best is None or y < best[0]: best = (y, i, uv)
        if best is None: i = s.tree.query(p)[1]; best = (0, i, np.array([.33, .33]))
        _, i, uv = best; q = s.pv[s.tt[i]]; n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n) + 1e-12; return q[0] + uv @ (q[1:] - q[0]) + n * lift
    def path(s, pts, mirror=False, n=6):
        p = spline(np.array(pts, float), n); p[:, 0] *= -1 if mirror else 1; return np.array([s.at(*q) for q in p])
    def n2v(s, p):
        """neutral coordinates -> this body's own rest pose (follows its height and proportions)"""
        p = np.atleast_2d(np.asarray(p, float)); n = neutral(); J = ['spine-3', 'spine-1', 'neck', 'head', 'head-2']; a = np.array([B.joint(n, j) for j in J]); d = np.array([B.joint(s.v0, j) for j in J]) - a; o = np.argsort(a[:, 2]); return p + np.stack([np.zeros(len(p))] + [np.interp(p[:, 2], a[o, 2], d[o, i]) for i in (1, 2)], 1)
    def hn(s, p): return s.hp(s.n2v(p))
    def bn(s, b, p): return s.bone(b, s.n2v(p))
    def hp(s, p): p = np.atleast_2d(p); return (np.c_[p, np.ones(len(p))] @ s.H.T)[:, :3]  # rest-space point carried by the head
    def bone(s, b, p): p = np.atleast_2d(p); return (np.c_[p, np.ones(len(p))] @ s.M[b].T)[:, :3]
def lipmask(x, z):
    """1 inside the lips, in neutral coordinates (x, z)"""
    ax = np.abs(x); t = np.clip(ax / .0245, 0, 1.2); up = .6905 + np.interp(t, [0, .12, .22, .5, .8, 1, 1.2], [.0062, .0070, .0076, .0056, .0024, -.0008, -.002]); lo = .6905 - np.interp(t, [0, .3, .6, .85, 1, 1.2], [.0112, .0108, .0085, .0042, .0008, 0])
    return (z < up) & (z > lo) & (t < 1.02), z > .6905 - .002 * t
def draw(cam, P, A, W, H, back, *, lips='#a5524a', liptone=.75, brow=None, lash=1., lid=1., linek=1., blush=.35, extra=None, strokes=None, skinpaint=None, tint=None, shadowtint=(.50, .43, .60), skinshadow=(.70, .50, .52), rimcol='#ffe0b0', rimk=.55, seed=3, hatch=1., glow=None, face=True, brows=True, wr=0., eyefx=None, veil=None, spot=.12, look=None, thr=.2, final=None):
    k = H / 1100.; idm = A['id']; ob = R.OBJ; ids = np.zeros((H, W), int); fig = idm > 0; Z = np.linalg.norm(A['P'] - cam.pos, axis=-1); Z[~fig] = 50; N = A['N']; ref = A['ref']; col = np.zeros((H, W, 3), 'f'); col[:] = back
    nz = lambda s, q: noise(W, H, s * k, seed * 17 + q); kind = np.zeros((H, W), 'U1'); lw = np.zeros((H, W), 'f'); cr = np.zeros((H, W), 'f'); grp = {}; noline = np.zeros((H, W), bool)
    for o in ob:
        if o.layer: continue
        m = idm == o.i
        if not m.any(): continue
        g = grp.setdefault(o.grp, len(grp) + 1); ids[m] = g * 1000; col[m] = o.col; kind[m] = o.kind[0]; lw[m] = o.line; cr[m] = o.crease; noline[m] = o.noline
        if o.paint: c, sb = o.paint(ref[m], N[m], A['P'][m]); col[m] = c; ids[m] += np.asarray(sb).astype(int)
    skin = kind == 's'; x, y, z = ref[..., 0], ref[..., 1], ref[..., 2]; front = y < -.055
    if face:
        c = col[skin]; X, Zz, fr = x[skin], z[skin], front[skin]; j = lambda cx, cz, r, rz=None: np.exp(-(((np.abs(X) - cx) / r) ** 2 + ((Zz - cz) / (rz or r)) ** 2)) * fr
        b = np.clip(.9 * j(.040, .727, .017, .011) + .8 * j(0, .7215, .011, .008) + .35 * j(0, .655, .014, .008), 0, 1); b = np.where(b > .55, 1, np.where(b > .28, .5, 0)); red = P.skin * np.array([1.0, .74, .70]); c = c + (red - P.skin) * (b * blush)[:, None]
        es = np.where(j(.032, .7635, .0165, .0062) > .5, 1, 0); c = c * (1 - .10 * lid * es)[:, None]
        L, up = lipmask(X, Zz); L &= fr; lc = mix(P.skin * [.95, .68, .66], hexc(lips), liptone); c[L] = np.where(up[L][:, None], lc * .80, lc * 1.0); col[skin] = c
        if skinpaint: col[skin] = skinpaint(ref[skin], col[skin])
    # eyes
    ex = {}
    for e in 'lr':
        o = P.eyeo[e]; m = idm == o.i
        if m.sum() < 30: continue
        n = A['P'][m] - P.eyec[e]; n /= np.linalg.norm(n, axis=1)[:, None]; g = P.gd[e]
        if look is not None: g = np.array(look, float) - P.eyec[e]; g = g / np.linalg.norm(g)
        a = np.arccos(np.clip(n @ g, -1, 1)); c = np.repeat(hexc('#f4ead6')[None], m.sum(), 0); I = P.iris; r = .60
        yy, xx = np.nonzero(m); v = n @ cam.up; vg = g @ cam.up; ir = a < r; c[ir] = I * (.72 if 1 else 1); c[ir & (v < vg + .05)] = np.clip(I * 1.25 + .06, 0, 1); c[ir & (a > r * .84)] = I * .28; c[a < r * .42] = INK
        if eyefx: c = eyefx(e, a, c, n)
        col[m] = c; ex[e] = (m, g)
        ids[m] += 0
    # light
    l = cv2.GaussianBlur(cv2.medianBlur(A['key'], 5), (0, 0), 1.2 * k) + (nz(14, 1) - .5) * .05 + (nz(60, 2) - .5) * .05; sky = cv2.GaussianBlur(A['sky'], (0, 0), 1.5 * k); A['rim'] = cv2.GaussianBlur(cv2.medianBlur(A['rim'], 5), (0, 0), 1.5 * k); wd = .035
    lit = ss(thr - wd, thr + wd, l); sh = np.where(skin[..., None], np.array(skinshadow), np.array(shadowtint)); base = col.copy(); lit = np.where(fig, lit, 1); out = base * mix(sh, 1, lit[..., None]); half = np.where(fig, ss(.46, .50, l), 1); out *= np.where(skin, mix(.90, 1, np.maximum(half, 1 - lit)), 1)[..., None] ** np.array([.6, 1., 1.])
    hi = ss(.86, .90, l) * np.where(skin, .55, np.where(kind == 'h', .45, np.where(kind == 'm', 1.6, .8))); out = np.where(fig[..., None], np.minimum(out + (out * .10 + .03) * hi[..., None] * (1.25 - .75 * out.max(-1, keepdims=True)), 1), out)
    if (kind == 'm').any():  # metal: hard bands
        V = cam.pos - A['P']; V /= np.linalg.norm(V, axis=-1)[..., None] + 1e-9; Ld = cam.M[:3, :3] @ np.array([-.5, .62, .6]); Hh = V + Ld / np.linalg.norm(Ld); Hh /= np.linalg.norm(Hh, axis=-1)[..., None] + 1e-9; sp = np.clip((N * Hh).sum(-1), 0, 1); mm = kind == 'm'; out = np.where((mm & (sp > .978) & (lit > .5))[..., None], np.minimum(base * .5 + .55, 1), out); out = np.where((mm & (l < thr) & ((N * -cam.up).sum(-1) > .55))[..., None], base * np.array(shadowtint) * 1.35 + .04, out)
    deep = ss(.34, .24, sky) * (1 - lit); out = np.where(fig[..., None], out * mix(1, .62, deep)[..., None], out)
    if rimk: rm = ss(.34, .40, A['rim'] + (nz(20, 5) - .5) * .06) * (1 - lit) * fig * ~np.isin(kind, ['e', 't']); out = mix(out, np.clip(base * hexc(rimcol) * 1.02 + .03, 0, 1), (rm * rimk)[..., None])
    else: rm = np.zeros((H, W))
    glowm = kind == 'g'; 
    for o in ob:
        if o.kind == 'glow': glowm = glowm & (idm != o.i); out[idm == o.i] = base[idm == o.i]
    if glowm.any(): out = np.where(glowm[..., None], base * (.75 + .5 * ss(.2, .5, l))[..., None], out)
    for e, (m, g) in ex.items(): out[m] = col[m] * mix(np.array([.70, .62, .70]), 1, np.maximum(lit[m], .35)[:, None]) if not eyefx else col[m]
    # hatching
    yy, xx = np.mgrid[0:H, 0:W].astype('f'); w1 = (nz(40, 7) - .5) * 9 * k; per = 7.5 * k; ha = np.sin((xx + yy) * .7071 / per * 2 * np.pi + w1 / k * .5); hb = np.sin((xx - yy) * .7071 / per * 2 * np.pi + w1 / k * .5)
    sk = np.where(skin, .55, 1.); z1 = (1 - lit) * (1 - rm); h1 = ss(.55, .85, ha) * z1 * ss(.66, .46, sky + (nz(50, 9) - .5) * .3) * .42 * sk; h2 = ss(.55, .85, hb) * z1 * ss(.44, .30, sky) * .5 * sk; hk = np.clip(np.maximum(h1, h2) * hatch, 0, 1) * fig * ~np.isin(kind, ['e', 't']) * (idm > 0); out = mix(out, INK * 1.3, hk[..., None])
    sp = ss(spot + .03, spot - .02, sky + (nz(9, 11) - .5) * .03) * (l < .3) * fig * ~np.isin(kind, ['e']) * np.where(skin, .55, 1); out = mix(out, INK, np.clip(sp, 0, 1)[..., None])
    # contours
    zt = np.where(skin, .0045, .006) * np.maximum(1, 1); nn = np.sqrt(np.clip(1 - np.abs((N * ((cam.pos - A['P']) / (Z[..., None] + 1e-9))).sum(-1)), 0, 1)); zt = zt * (1 + 2.5 * nn); zt[noline] = 1e9
    E = edges(ids, Z, np.maximum(zt, np.roll(zt, 1, 0)), N, cr); eyem = np.isin(kind, ['e']); far = ~fig
    sil = edges(fig.astype(int)); wn = nz(45, 13); wm = nz(13, 14); shade = np.clip(1.25 - l, .55, 1.3)
    E[cv2.dilate(eyem.astype(np.uint8), np.ones((3, 3))) > 0] = False
    face_in = skin & front & (np.abs(x) < .055); wi = np.where(face_in, 2.2, 3.2) * np.where(lw > 0, lw, 1) * (.45 + .85 * wn + .35 * wm) * (.75 + .45 * shade)
    LW = lines(E, np.maximum(wi * k * linek, .9)); LS = lines(sil, (4.2 + 5.5 * wn) * k * linek * np.where(cv2.blur(lit.astype('f'), (31, 31)) < .5, 1.25, .85)); ln = np.maximum(LW, LS)
    dx = ((nz(24, 20) - .5) * 3.4 * k + xx).astype('f'); dy = ((nz(24, 21) - .5) * 3.4 * k + yy).astype('f'); ln = cv2.remap(ln.astype('f'), dx, dy, cv2.INTER_LINEAR); out = mix(out, INK, ln[..., None])
    # hand-placed accents
    C = Canvas(W, H); pr = lambda p: cam.project(p, W, H)
    def vis(p, tol=.006):
        q, d = pr(p); i = np.clip(q.astype(int), 0, [W - 1, H - 1]); return q, (Z[i[:, 1], i[:, 0]] > d - tol) & (np.isin(kind[i[:, 1], i[:, 0]], ['s', 'e', 't']))
    def fs(pts, w, mirror=False, col=INK, a=1, taper=(.35, .35), prof=None, tol=.006, both=False, rough=.12):
        """face stroke through neutral (x, z) cm points; w in px at 1100 high; x>0 is the sitter's left"""
        for mi in ((False, True) if both else (mirror,)):
            q, v = vis(P.path(np.array(pts, float) / 100, mi), tol); run = []
            segs = []; 
            for i, ok in enumerate(v):
                if ok: run.append(i)
                elif run: segs.append(run); run = []
            if run: segs.append(run)
            for sg in segs:
                if len(sg) < 4: continue
                pf = None if prof is None else np.interp(np.linspace(sg[0], sg[-1], 12) / (len(v) - 1), np.linspace(0, 1, len(prof)), prof); C.stroke(q[sg], w * k * linek, col, a, taper=(taper[0] if sg[0] == 0 else .15, taper[1] if sg[-1] == len(v) - 1 else .15), prof=pf, smooth=False, rough=rough)
    soft = np.clip(P.skin * [.42, .27, .28], 0, 1)
    if face:
        # eyes: lids from the visible edge of the eyeball
        rt, upv = cam.right, cam.up; hx = P.face_rot @ np.array([1., 0, 0]); ax2 = np.array([hx @ rt, -(hx @ upv)]); ax2 /= np.linalg.norm(ax2); ay2 = np.array([ax2[1], -ax2[0]]); ay2 = ay2 if ay2[1] < 0 else -ay2
        for e, (m, g) in ex.items():
            yy_, xx_ = np.nonzero(m); p = np.stack([xx_, yy_], 1).astype(float); t = p @ ax2; h = p @ ay2; lo, hi = np.percentile(t, .3), np.percentile(t, 99.7); wv = hi - lo
            if wv < 12 * k: continue
            n = 13; tb = np.linspace(lo, hi, n); U, D = [], []
            for i, tc in enumerate(tb):
                q = np.abs(t - tc) < max(1.5, wv / 40)
                if q.sum() < 2: continue
                U.append(ax2 * tc + ay2 * h[q].max()); D.append(ax2 * tc + ay2 * h[q].min())
            U, D = np.array(U), np.array(D); sg = 1 if e == 'l' else -1  # outer corner towards +ax2 for the left eye
            if sg < 0: U, D = U[::-1], D[::-1]
            o_ = ax2 * sg; hgt = np.linalg.norm(U - D, axis=1).max(); s_ = wv / (60 * k)
            # iris highlight
            gc, _ = pr(P.eyec[e] + g * .0125); gc = gc[0]; rr = wv * .23
            if not eyefx or getattr(eyefx, 'hl', False):
                top = np.interp(gc @ ax2 - rr * .3, tb[:len(U)], (U if sg > 0 else U[::-1]) @ ay2); hc = ax2 * (gc @ ax2 - rr * .38) + ay2 * min(gc @ ay2 + rr * .42, top - rr * .42); C.dot(hc[0], hc[1], rr * .25, '#fffaf0', ry=rr * .30); C.dot(gc[0] + rr * .42, gc[1] + rr * .36, rr * .12, '#fffaf0', .75)
            inn = U[0] - o_ * wv * .10 + (D[0] - U[0]) * .6; wing = U[-1] + o_ * wv * .10 * lash + ay2 * wv * .045 * lash
            C.stroke(np.r_[[inn], U, [wing]], (3.2 + 2.6 * lash) * k * s_ * linek, INK, taper=(.25, .30), prof=[.5, .8, 1, 1.15, 1.35, 1.2], rough=.05)
            C.stroke(np.r_[[inn], D[1:], [D[-1] + o_ * wv * .02]], 1.7 * k * s_ * linek, soft * .7, .9, taper=(.3, .3), prof=[.6, .35, .7, 1.2, 1.3], rough=.05)
            for q in (np.linspace(.62, .98, 4) if lash > .8 else []):
                b = np.array([np.interp(q * (len(U) - 1), range(len(U)), U[:, i]) for i in (0, 1)]); C.stroke([b, b + o_ * wv * .05 * q + ay2 * wv * .055, b + o_ * wv * .12 * q + ay2 * wv * .085], 2.0 * k * s_, INK, taper=(0, .9))
        # lid crease, socket, nose, mouth
        if lid: fs([(1.75, 76.05), (2.4, 76.75), (3.2, 77.0), (4.0, 76.75), (4.65, 76.15)], 1.9 * lid, both=True, col=soft, prof=[.4, .8, 1, 1.1, .7])
        fs([(2.6, 74.75), (3.3, 74.65), (4.1, 74.85)], 1.1 + 1.2 * wr, both=True, col=soft, a=.45 + .4 * wr)
        fs([(1.55, 72.25), (1.78, 71.8), (1.62, 71.35), (1.25, 71.3)], 2.5, both=True, prof=[.5, 1.1, 1, .5]); fs([(1.15, 71.62), (.85, 71.78), (.55, 71.62)], 4.0, both=True, taper=(.5, .5)); fs([(.45, 71.35), (0, 71.18), (-.45, 71.35)], 1.6, col=soft)
        q = np.array([(-2.48, 68.88), (-1.6, 69.0), (-.8, 69.12), (0, 68.98), (.8, 69.12), (1.6, 69.0), (2.48, 68.88)]); fs(q, 3.2, taper=(.12, .12), prof=[1.5, .8, .9, 1.25, .9, .8, 1.5], tol=.012)
        fs([(-1.0, 67.72), (0, 67.55), (1.0, 67.72)], 2.0, col=soft, taper=(.5, .5)); fs([(-1.5, 69.45), (-.45, 69.83), (0, 69.7), (.45, 69.83), (1.5, 69.45)], 1.0, col=soft, a=.6)
        if brows:
            b = dict(col='#2a1a18', w=8.5, y=0., arch=.0, inn=0., gap=0., a=1.); b.update(brow or {}); bw = b['w']; pts = [(1.25 + b['gap'], 77.15 + b['y'] + b['inn']), (2.2, 77.6 + b['y'] + b['inn'] * .5), (3.4, 78.0 + b['y'] + b['arch']), (4.4, 77.75 + b['y'] + b['arch'] * .7), (5.15, 77.05 + b['y'])]
            fs(pts, bw, both=True, col=b['col'], a=b['a'], taper=(.12, .75), prof=[.75, 1.1, 1, .8, .5], rough=.12); r_ = np.random.default_rng(5)
            for t in np.linspace(.0, .55, 6):
                i = t * 4; X0 = np.array([np.interp(i, range(5), [p[c] for p in pts]) for c in (0, 1)]); fs([X0 + [-.02, -.12], X0 + [.10, .10], X0 + [.34, .20 - t * .1]], bw * .32, both=True, col=b['col'], a=b['a'], taper=(.1, .9))
        if wr:
            for y0, a in ((79.6, .8), (80.7, 1.), (81.7, .7)): fs([(-3.4, y0 - .1), (-1.6, y0 + .15), (0, y0), (1.8, y0 + .18), (3.3, y0 - .05)], 1.7 * wr + .3, col=soft, a=a * min(1, wr))
            fs([(1.95, 71.6), (2.55, 70.6), (3.0, 69.4), (3.05, 68.5)], 2.6 * wr, both=True, col=soft, taper=(.3, .7)); fs([(.75, 77.0), (.62, 77.8), (.7, 78.6)], 2.2 * wr, both=True, col=soft); fs([(1.9, 75.0), (2.6, 74.15), (3.6, 73.85), (4.5, 74.2)], 1.9 * wr, both=True, col=soft, a=.85)
            for i, d in enumerate((.55, .1, -.45)): fs([(5.0, 75.5 + d * .5), (5.5, 75.6 + d * 1.2), (5.95, 75.6 + d * 2.0)], 1.6 * wr, both=True, col=soft, a=.9)
            fs([(2.75, 68.3), (2.95, 67.5), (2.8, 66.8)], 1.7 * wr, both=True, col=soft)
    if strokes: strokes(C, fs, pr, k)
    out = over(out, C.arr())
    if extra: out = extra(out, dict(A=A, Z=Z, kind=kind, ids=ids, lit=lit, fig=fig, k=k, W=W, H=H, pr=pr, cam=cam, nz=nz, ob=ob, l=l))
    if veil is not None: out = veil(out)
    if glow: # soft halo of light around chosen glowing objects: flat stepped discs, not blur
        pass
    g = nz(1.6, 30) * .5 + nz(3.5, 31) * .5; out = out * (1 + (g[..., None] - .5) * .09) + (nz(160, 33)[..., None] - .5) * .035
    if final: out = final(out)
    return np.clip(out, 0, 1)
