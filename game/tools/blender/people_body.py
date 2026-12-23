"""MakeHuman/MPFB CC0 base mesh as numpy: morph targets, expressions, skeleton posing. Used by ink_people.py.
Data folder: a checkout of github.com/makehumancommunity/mpfb2 (assets are CC0), env MPFB_DATA = .../src/mpfb/data."""
import numpy as np, gzip, json, os, glob
DATA = os.environ.get('MPFB_DATA', '/tmp/claude-0/s/666842114555/scratchpad/people/dl/mpfb2/src/mpfb/data')
_c = {}
def _obj():
    if 'v' in _c: return
    v, f, grp, fg, uv, fuv = [], [], None, [], [], []
    for l in open(DATA + '/3dobjs/base.obj'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): uv.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): grp = l.split()[1]
        elif l.startswith('f '):
            t = [p.split('/') for p in l.split()[1:]]; q = [int(p[0]) - 1 for p in t]; tq = [int(p[1]) - 1 for p in t]
            if len(q) == 4 and q[3] == q[0]: q = q[:3]; tq = tq[:3]
            f.append(q); fg.append(grp); fuv.append(tq)
    _c['v'] = np.array(v); _c['f'] = f; _c['fg'] = np.array(fg); _c['uv'] = np.array(uv); _c['fuv'] = fuv
def faces(group='body'): _obj(); return [f for f, g in zip(_c['f'], _c['fg']) if g == group]
def _t(name):
    if name not in _c:
        p = DATA + '/targets/' + name + '.target.gz'
        i, d = [], []
        for l in gzip.open(p, 'rt'):
            if l.startswith('#') or not l.strip(): continue
            a = l.split(); i.append(int(a[0])); d.append([float(x) for x in a[1:4]])
        _c[name] = (np.array(i, int), np.array(d).reshape(-1, 3))
    return _c[name]
def _lin(n, stops):  # weights over ordered anchors
    out = {}
    for (a, xa), (b, xb) in zip(stops, stops[1:]):
        if xa <= n <= xb: k = (n - xa) / (xb - xa); out[a] = 1 - k; out[b] = k; return {q: w for q, w in out.items() if w > 1e-4}
    return {stops[-1][0]: 1.}
def body(sex=0., age=25, muscle=.5, weight=.5, race=(1, 0, 0), ideal=.6, face=None, expr=None, erace=None):
    """sex 0 female..1 male; race = (caucasian, african, asian) weights; face = {'nose/nose-hump-incr': .4, 'eyes/eye-scale-incr': .3 (both sides)}"""
    _obj(); v = _c['v'].copy()
    def add(n, w):
        if abs(w) < 1e-4: return
        i, d = _t(n); v[i] += d * w
    A = _lin(np.clip(age, 1, 90), [('baby', 1), ('child', 11), ('young', 25), ('old', 90)]); S = {'female': 1 - sex, 'male': sex}
    Mu = _lin(muscle, [('minmuscle', 0), ('averagemuscle', .5), ('maxmuscle', 1)]); We = _lin(weight, [('minweight', 0), ('averageweight', .5), ('maxweight', 1)])
    r = np.array(race, float); r /= r.sum()
    for s, ws in S.items():
        for a, wa in A.items():
            for rn, wr in zip(('caucasian', 'african', 'asian'), r): add(f'macrodetails/{rn}-{s}-{a}', ws * wa * wr)
            for m, wm in Mu.items():
                for w, ww in We.items():
                    add(f'macrodetails/universal-{s}-{a}-{m}-{w}', ws * wa * wm * ww)
                    p = f'macrodetails/proportions/{s}-{a}-{m}-{w}-idealproportions'
                    if os.path.exists(f'{DATA}/targets/{p}.target.gz'): add(p, ws * wa * wm * ww * ideal)
    for k, w in (face or {}).items():
        d, n = k.split('/')
        if os.path.exists(f'{DATA}/targets/{d}/{n}.target.gz'): add(k, w)
        else:
            assert os.path.exists(f'{DATA}/targets/{d}/l-{n}.target.gz'), k
            add(f'{d}/l-{n}', w); add(f'{d}/r-{n}', w)
    er = erace or ('caucasian', 'african', 'asian')[int(np.argmax(r))]
    for k, w in (expr or {}).items():
        b = f'expression/units/{er}/'
        if os.path.exists(f'{DATA}/targets/{b}{k}.target.gz'): add(b + k, w)
        else:
            a, c = k.split('-', 1); add(f'{b}{a}-left-{c}', w); add(f'{b}{a}-right-{c}', w)
    v = v * .1; return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)  # metres, z up, face looks to -Y, x+ = the person's left
def _meta():
    if 'grp' not in _c:
        g = json.load(open(DATA + '/mesh_metadata/basemesh_vertex_groups.json')); _c['grp'] = {k: np.concatenate([np.arange(a, b + 1) for a, b in r]) for k, r in g.items()}
        _c['rig'] = json.load(open(DATA + '/rigs/standard/rig.default.json')); w = json.load(open(DATA + '/rigs/standard/weights.default.json'))['weights']; n = len(_c['v']); W = {}
        for k, l in w.items():
            a = np.zeros(n)
            for i, x in l: a[int(i)] = x
            W[k] = a
        _c['W'] = W
def group(n): _obj(); _meta(); return _c['grp'][n]
def joint(v, n): return v[group('joint-' + n)].mean(0)
def rot(ax, deg):
    a = np.radians(deg); x, y, z = np.array(ax, float) / np.linalg.norm(ax); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def pose(v, spec):
    """spec: {bone: (rx, ry, rz)} degrees about world x,y,z at the bone's rest head. Children follow. Returns posed verts."""
    _obj(); _meta(); R = _c['rig']; W = _c['W']; M = {}
    def head(b):
        h = R[b]['head']
        return v[_c['grp'][h['cube_name']]].mean(0) if h['strategy'] == 'CUBE' else v[h['vertex_index']] if h['strategy'] == 'VERTEX' else v[h['vertex_indices']].mean(0)
    def mat(b):
        if b in M: return M[b]
        p = R[b]['parent']; m = mat(p) if p else np.eye(4)
        if b in spec:
            a = spec[b]; r = rot((0, 0, 1), a[2]) @ rot((0, 1, 0), a[1]) @ rot((1, 0, 0), a[0]); h = head(b); l = np.eye(4); l[:3, :3] = r; l[:3, 3] = h - r @ h; m = m @ l
        M[b] = m; return m
    H = np.c_[v, np.ones(len(v))]; out = np.zeros((len(v), 3)); tot = np.zeros(len(v))
    for b, w in W.items():
        i = np.nonzero(w)[0]
        if len(i): out[i] += (H[i] @ mat(b)[:3].T) * w[i, None]; tot[i] += w[i]
    k = tot > 1e-6; out[k] /= tot[k, None]; out[~k] = (H[~k] @ mat('head')[:3].T); pose.mats = M; return out
