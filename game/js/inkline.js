// INKLINE: the pen that draws every border, balloon and emblem in the interface. No CSS boxes.
// Lines are filled outlines whose width swells and thins and whose path wanders, with each side of a panel ruled separately
// (sides cross at the corners, as they do under a ruling pen). Used live by js/ui.js and at build time by tools/ui/emblems.js.
//
// In markup: <div data-ink="panel"> (see KINDS). Colours come from CSS on the element: --fill (gouache), --dot (halftone),
// --line (ink). Geometry: data-k="x y x y x y x y" moves the corners (tl tr br bl, px); data-w line weight; data-seed.
// Elements are measured and drawn when they appear or change size. Ink.redraw(el) forces it.
const Ink = (() => {
  const rng = (s) => { s = (s * 2654435761 + 1013904223) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const noise = (r) => { const v = []; return (t) => { const i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f), g = (j) => v[((j % 64) + 64) % 64] ?? (v[((j % 64) + 64) % 64] = r() * 2 - 1); return g(i) * (1 - k) + g(i + 1) * k; }; };
  const F = (n) => (Math.round(n * 10) / 10).toString();
  const resample = (p, step) => {
    const o = [p[0]]; let left = step;
    for (let i = 1; i < p.length; i++) { let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let L = Math.hypot(bx - ax, by - ay); while (L > left) { const t = left / L; ax += (bx - ax) * t; ay += (by - ay) * t; o.push([ax, ay]); L -= left; left = step; } left -= L; }
    const e = p[p.length - 1], q = o[o.length - 1]; if (Math.hypot(e[0] - q[0], e[1] - q[1]) > step * 0.4 || o.length < 2) o.push(e); else o[o.length - 1] = e; return o;
  };
  const smooth = (p, close) => { let d = 'M' + F(p[0][0]) + ' ' + F(p[0][1]); for (let i = 1; i < p.length - 1; i++) d += 'Q' + F(p[i][0]) + ' ' + F(p[i][1]) + ' ' + F((p[i][0] + p[i + 1][0]) / 2) + ' ' + F((p[i][1] + p[i + 1][1]) / 2); const e = p[p.length - 1]; return d + 'L' + F(e[0]) + ' ' + F(e[1]) + (close ? 'Z' : ''); };
  // One pen stroke along a polyline: returns a filled outline.
  // o: amp wander, step, over [start,end] overshoot, taper length, press (0..1 swelling), lit: heavier away from the light
  function stroke(pts, w, r, o = {}) {
    const amp = o.amp ?? 0.8, step = o.step || 9, tp = o.taper ?? 6, press = o.press ?? 0.42;
    let p = resample(pts, step); const n1 = noise(r), n2 = noise(r), f0 = r() * 40;
    if (o.over) { const e = (a, b, k) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / L * k, a[1] + (a[1] - b[1]) / L * k]; }; p = [e(p[0], p[1], o.over[0]), ...p, e(p[p.length - 1], p[p.length - 2], o.over[1])]; }
    const n = p.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = S[n - 1] || 1, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L, s = S[i];
      const edge = tp ? Math.min(1, 0.16 + Math.min(s, T - s) / tp) : 1, lit = o.lit ? 1 + o.lit * (nx * 0.6 + ny * 0.8) : 1;
      const h = Math.max(0.25, w / 2 * (1 + press * n2(s / 46 + f0)) * edge * lit), k = amp * n1(s / 38 + f0) + amp * 0.35 * n2(s / 9 + 20);
      A.push([p[i][0] + nx * (k + h), p[i][1] + ny * (k + h)]); B.push([p[i][0] + nx * (k - h), p[i][1] + ny * (k - h)]);
    }
    return smooth(A.concat(B.reverse()), true);
  }
  // Ink a contour: broken into separate strokes wherever it turns a corner.
  function contour(pts, closed, w, r, o = {}) {
    let p = pts.slice(); const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01; if (closed && same(p[0], p[p.length - 1])) p.pop();
    p = p.filter((q, i) => !i || !same(q, p[i - 1])); const n = p.length; if (n < 2) return ''; const cs = [], lim = o.corner || 0.55;
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n]; let t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); t = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); if (t > lim) cs.push(i); }
    const ov = o.over ?? w * 0.35, runs = [];
    if (!closed) { const m = [0, ...cs, n - 1]; for (let i = 1; i < m.length; i++) runs.push(p.slice(m[i - 1], m[i] + 1)); }
    else if (!cs.length) runs.push([...p, p[0], p[1 % n]]);
    else for (let i = 0; i < cs.length; i++) { const a = cs[i], b = cs[(i + 1) % cs.length], q = []; let j = a; do { q.push(p[j]); j = (j + 1) % n; } while (j !== b); q.push(p[b]); runs.push(q); }
    return runs.map((q) => stroke(q, w * (0.86 + r() * 0.3), r, Object.assign({ over: closed && cs.length ? [ov * r(), ov * r()] : null }, o, { over: closed && cs.length ? [ov * r(), ov * r()] : null }))).join('');
  }
  // A cut-paper edge for the colour under the line.
  const rough = (c, r, amp = 0.8, step = 16) => { const n = noise(r), q = []; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / step)); for (let j = 0; j < m; j++) { const t = j / m, k = j ? amp * n(q.length * 0.7) : 0; q.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / (L || 1) * k, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / (L || 1) * k]); } } return q; };
  const P = (p) => 'M' + p.map((q) => F(q[0]) + ' ' + F(q[1])).join('L') + 'Z';
  // Halftone that shrinks to nothing: one narrow column of dots, repeated by a pattern.
  let uid = 0;
  const halftone = (h, o = {}) => { const id = 'ht' + ++uid, s = o.s || 6, R = o.r || 0.62, rows = Math.max(2, Math.round(h / (s / 2))); let c = ''; for (let i = 0; i < rows; i++) { const t = i / rows, k = s * R * Math.sqrt(o.up ? 1 - t : t) * (o.k || 1); if (k < 0.35) continue; const y = i * s / 2 + s / 4; c += i % 2 ? `<circle cx="${s / 2}" cy="${F(y)}" r="${F(k)}"/>` : `<circle cx="0" cy="${F(y)}" r="${F(k)}"/><circle cx="${s}" cy="${F(y)}" r="${F(k)}"/>`; } return { id, H: rows * s / 2, def: (y) => `<pattern id="${id}" patternUnits="userSpaceOnUse" x="0" y="${F(y)}" width="${s}" height="${F(rows * s / 2 + 2000)}"><g style="fill:var(--dot,#1a111722)">${c}</g></pattern>` }; };
  // Quick parallel strokes in a corner or along an edge.
  const hatch = (x, y, dx, dy, n, len, r, w = 1.1, ang = -0.95) => { let d = ''; for (let i = 0; i < n; i++) { const L = len * (0.55 + r() * 0.6) * (1 - i / n * 0.35), a = ang + (r() - 0.5) * 0.08, X = x + dx * i + r() * 1.4, Y = y + dy * i + r() * 1.4; d += stroke([[X, Y], [X + Math.cos(a) * L, Y + Math.sin(a) * L]], w * (0.7 + r() * 0.6), r, { amp: 0.4, step: 8, taper: L * 0.5 }); } return d; };
  // Backdrops printed behind emblems and ships.
  function backdrop(kind, w, h, seed, o = {}) {
    const r = rng(seed), cx = o.cx ?? w / 2, cy = o.cy ?? h / 2, R = Math.hypot(w, h); let d = '';
    if (kind === 'rays') { const n = o.n || 11, f = r() * 6; for (let i = 0; i < n; i++) { const a = f + i / n * 6.283, b = (0.36 + r() * 0.24) * 6.283 / n; d += P([[cx, cy], [cx + Math.cos(a) * R, cy + Math.sin(a) * R], [cx + Math.cos(a + b) * R, cy + Math.sin(a + b) * R]]); } }
    else if (kind === 'speed') { const n = o.n || 16, a = o.a ?? -0.5, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const t = (i / n - 0.5) * R * 1.3 + r() * 6, L = R * (0.3 + r() * 0.8), q = (r() - 0.5) * R * 0.7; d += stroke([[cx - s * t + c * (q - L / 2), cy + c * t + s * (q - L / 2)], [cx - s * t + c * (q + L / 2), cy + c * t + s * (q + L / 2)]], 1.5 + r() * 5, r, { taper: L * 0.5, amp: 0.6, step: 22 }); } }
    else if (kind === 'rings') { for (let i = 1; i < 7; i++) { const q = [], k = i * (o.s || 19) + r() * 4; for (let j = 0; j <= 40; j++) q.push([cx + Math.cos(j / 40 * 6.4 + i) * k, cy + Math.sin(j / 40 * 6.4 + i) * k * 0.96]); d += stroke(q, 7 - i * 0.7, r, { taper: 20, amp: 1.2 }); } }
    else if (kind === 'dunes') { for (let i = 0; i < 4; i++) { const y = h * (0.52 + i * 0.13), q = [], n = noise(r), m = 14; for (let j = 0; j <= m; j++) q.push([-6 + (w + 12) * j / m, y + n(j / 4 + i * 9) * h * 0.09]); d += `<path d="${P([...q, [w + 6, h + 6], [-6, h + 6]])}" style="fill:var(--b${i % 2 ? 1 : 2})"/>`; } return d; }
    else if (kind === 'dots') { const s = 11; for (let y = 0; y < h + s; y += s) for (let x = (y / s % 2) * s / 2; x < w + s; x += s) { const k = 4.6 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / (Math.min(w, h) * 0.95)); if (k > 0.5) d += `M${F(x - k)} ${F(y)}a${F(k)} ${F(k)} 0 1 0 ${F(k * 2)} 0a${F(k)} ${F(k)} 0 1 0 ${F(-k * 2)} 0`; } }
    return `<path d="${d}" style="fill:var(--b1)"/>`;
  }

  // ---------------- Frames ----------------
  // j corner jitter, w line weight, m misregistration, ht halftone height (px or fraction), hat corner hatching, clip: child to cut to the frame
  const KINDS = {
    panel: { j: 3, w: 4.2, m: 2, ht: 0 }, pic: { j: 3, w: 4.6, m: 0, over: 1, clip: '.clip' }, card: { j: 4, w: 4.4, m: 2.6, clip: '.clip', over: 1 },
    btn: { j: 3, w: 3.6, m: 2.6, ht: 16, hat: 5 }, tab: { j: 2.5, w: 2.8, m: 1.6 }, cap: { j: 1.6, w: 2.4, m: 1.8, ht: 12 }, slip: { j: 2, w: 3, m: 2, ht: 20, hat: 6 },
    leaf: { j: 2.5, w: 3.6, m: 0 }, bal: { shape: 'balloon', w: 3.2 }, burst: { shape: 'burst', w: 3.2, m: 2 }, round: { shape: 'round', w: 4, m: 2.4 }, jag: { shape: 'jag', w: 3, m: 2 },
  };
  function corners(w, h, K, el, r) {
    const k = (el.dataset.k || '').split(/[ ,]+/).map(Number), J = () => (r() - 0.5) * 2 * Math.min(K.j, h * 0.07, w * 0.05), c = [[0, 0], [w, 0], [w, h], [0, h]];
    return c.map((q, i) => [q[0] + J() + (k[i * 2] || 0), q[1] + J() + (k[i * 2 + 1] || 0)]);
  }
  function balloon(w, h, r, tail) {
    const n = 64, a = w / 2 + 2, b = h / 2 + 2, e = 2 / (h > 90 ? 3.1 : 2.6), pt = [], wob = noise(r); let ta = null; if (tail) ta = Math.atan2((tail.y - h / 2) / b, (tail.x - w / 2) / a);
    const at = (t) => { const c = Math.cos(t), s = Math.sin(t), k = 1 + 0.014 * wob(t * 2.2 + 9); return [w / 2 + a * Math.sign(c) * Math.abs(c) ** e * k, h / 2 + b * Math.sign(s) * Math.abs(s) ** e * k]; };
    if (ta == null) { for (let i = 0; i < n; i++) pt.push(at(i / n * 6.2832 + 2)); return pt; }
    const base = at(ta), g = Math.min(15, w * 0.09), da = g / Math.max(28, Math.hypot(a * Math.sin(ta), b * Math.cos(ta)));
    for (let i = 0; i <= n; i++) pt.push(at(ta + da + (6.2832 - 2 * da) * i / n));
    const L = pt[pt.length - 1], R = pt[0], tp = [tail.x, tail.y], bow = (tail.x - base[0]) * 0.16 + 4, q = (A, B, k) => { const o = []; for (let i = 1; i <= 7; i++) { const t = i / 7, mx = (A[0] + B[0]) / 2 + k, my = (A[1] + B[1]) / 2; o.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * mx + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * my + t * t * B[1]]); } return o; };
    return [...pt, ...q(L, tp, bow), ...q(tp, R, bow * 0.8).slice(0, -1)];
  }
  const burst = (w, h, r, n = 15) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - 1.5, k = i % 2 ? 0.86 : 1.13 + r() * 0.12; p.push([w / 2 + Math.cos(a) * w / 2 * k * 1.06, h / 2 + Math.sin(a) * h / 2 * k * 1.1]); } return p; };
  const round = (w, h, r, n = 40) => { const p = [], N = noise(r); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = 1 + 0.018 * N(i / 5); p.push([w / 2 + Math.cos(a) * w / 2 * k, h / 2 + Math.sin(a) * h / 2 * k]); } return p; };
  const jag = (w, h, r) => { const p = [], m = Math.max(3, Math.round(w / 34)); for (let i = 0; i <= m; i++) p.push([w * i / m, (i % 2 ? 5 : -3) + r() * 3]); for (let i = m; i >= 0; i--) p.push([w * i / m, h + (i % 2 ? -5 : 3) - r() * 3]); return p; };
  function draw(el) {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    const K = Object.assign({}, KINDS[el.dataset.ink] || KINDS.panel), W = +el.dataset.w || K.w, tail = el._tail, sig = w + 'x' + h + (tail ? ',' + tail.x + ',' + tail.y : '') + (el.dataset.k || '') + el.dataset.ink; let s = el._inkSvg;
    if (s && s.parentNode === el && el._sig === sig) return; el._sig = sig;
    const seed = el.dataset.seed ? hash(el.dataset.seed) : (el._seed = el._seed || hash((el.id || el.className) + el.textContent.slice(0, 24))), r = rng(seed), m = K.m || 0, pad = 16; let c, line, clipP;
    if (K.shape) { c = K.shape === 'balloon' ? balloon(w, h, r, tail) : K.shape === 'burst' ? burst(w, h, r) : K.shape === 'jag' ? jag(w, h, r) : round(w, h, r); line = contour(c, true, W, r, { lit: 0.35, amp: 0.7, corner: 0.5 }); }
    else {
      c = corners(w, h, K, el, r); const O = [];
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], ww = W * (0.62 + r() * 0.62) * (i === 1 || i === 2 ? 1.16 : 0.92); O.push(stroke([a, b], ww, r, { amp: Math.min(1.1, 0.4 + Math.min(w, h) / 160), step: 13, over: [1 + r() * W, 1 + r() * W], taper: 5, press: 0.36 })); }
      line = O.join('');
    }
    const body = K.shape ? P(c) : P(clipP = rough(c, r, 0.7)); let ex = '', defs = '';
    if (K.ht) { const H = K.ht < 1 ? h * K.ht : Math.min(K.ht, h), t = halftone(H, { s: 5 }); defs += t.def(h - t.H + 1); ex += `<path d="${body}" transform="translate(${m} ${m * 0.7})" fill="url(#${t.id})"/>`; }
    if (K.hat && w > 70) ex += `<path d="${hatch(w - 9, h - 3, -4.6, 0.2, K.hat, Math.min(17, h * 0.34), r)}" style="fill:var(--line,#1a1117)" opacity=".8"/>`;
    if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('aria-hidden', 'true'); s.classList.add('inkbg'); if (K.over) s.classList.add('over'); el._inkSvg = s; }
    s.setAttribute('viewBox', `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`); s.style.cssText = `left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px`;
    const fill = K.over ? '' : `<path d="${body}" ${m ? `transform="translate(${m} ${m * 0.7})"` : ''} style="fill:var(--fill,#f3e6cb)"/>`;
    s.innerHTML = (defs ? `<defs>${defs}</defs>` : '') + fill + ex + `<path d="${line}" style="fill:var(--line,#1a1117)"/>`;
    if (K.clip) { const t = el.querySelector(K.clip), b = el.clientLeft; if (t) t.style.clipPath = 'polygon(' + clipP.map((q) => F(q[0] - t.offsetLeft - b) + 'px ' + F(q[1] - t.offsetTop) + 'px').join(',') + ')'; }
    if (s.parentNode !== el) el.insertBefore(s, el.firstChild);
  }
  let RO = null;
  function watch(root) {
    RO = new ResizeObserver((es) => { for (const e of es) { try { draw(e.target); } catch (x) { console.error(x); } } });
    const add = (n) => { if (n.nodeType !== 1) return; if (n.dataset && n.dataset.ink && !n._ink) { n._ink = 1; RO.observe(n); } if (n.querySelectorAll) for (const c of n.querySelectorAll('[data-ink]')) if (!c._ink) { c._ink = 1; RO.observe(c); } };
    // scripts replace the contents of buttons and panels freely: put the drawing back when they do
    new MutationObserver((ms) => { for (const m of ms) { for (const n of m.addedNodes) add(n); const t = m.target; if (t._inkSvg && t._inkSvg.parentNode !== t) t.insertBefore(t._inkSvg, t.firstChild); } }).observe(root, { childList: true, subtree: true });
    add(root);
  }
  return { rng, hash, noise, resample, stroke, contour, rough, halftone, hatch, backdrop, balloon, burst, round, P, F, draw, watch, KINDS, redraw(el) { el._sig = ''; draw(el); } };
})();
if (typeof module !== 'undefined') module.exports = Ink; else window.Ink = Ink;
