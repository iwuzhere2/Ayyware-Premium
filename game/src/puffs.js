// PUFFS: inked explosions. Lumpy smoke balls and tumbling hull plates go through the ink pass, so they get contours and hatching.
import * as T from 'three'; import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { Batch, dress, compose } from './fleet.js'; import { K } from './overlay.js'; import { GROUND } from './ink.js';
const RAMP = { fire: ['#fff3c4', '#ffb03a', '#ef6a2c', '#c9886a', '#e6c9a4'], rift: ['#ffe9ff', '#d99bff', '#9a62cf', '#a98bc4', '#dcc6e6'], verd: ['#f4ffd8', '#c1f07a', '#6dba94', '#8fbba6', '#d3e3cc'], dust: ['#f3dcae', '#e5bd86', '#cf9a66', '#b98458', '#a8764f'] };
const col = {}; for (const k in RAMP) col[k] = RAMP[k].map((h) => { const c = new T.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; });
const R = Math.random, tint = [0, 0, 0, 1];
export class Puffs {
  constructor(scene) {
    let g = new T.IcosahedronGeometry(1, 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.05 * Math.sin(x * 4.1 + 1) * Math.sin(y * 3.7 + 2) + 0.05 * Math.sin(z * 4.6 + x * 2.2); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals();
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.BufferAttribute(new Float32Array([0, .12, -1, .7, .12, .5, -.6, .12, .3, 0, -.12, -1, -.6, -.12, .3, .7, -.12, .5, 0, .12, -1, 0, -.12, -1, .7, -.12, .5, 0, .12, -1, .7, -.12, .5, .7, .12, .5, 0, .12, -1, -.6, .12, .3, -.6, -.12, .3, 0, .12, -1, -.6, -.12, .3, 0, -.12, -1, .7, .12, .5, .7, -.12, .5, -.6, -.12, .3, .7, .12, .5, -.6, -.12, .3, -.6, .12, .3]), 3)); s.computeVertexNormals();
    const w = new T.Color(1, 1, 1); this.b = new Batch(scene, dress(g.index ? g.toNonIndexed() : g, w, 0), 260, false); this.s = new Batch(scene, dress(s, w, 1), 200, false); this.p = []; this.d = []; this.f = [];
  }
  // game units
  boom(x, y, size, kind = 'fire', hull = null) {
    const r = size / 20, X = (x - 270) / 10, Z = (y - 480) / 10, n = Math.min(10, 3 + (size / 45 | 0)); this.f.push({ x, y, r: size * 0.62, t: 0.13, q: R(), kind });
    for (let i = 0; i < n && this.p.length < 250; i++) { const a = R() * 6.28, d = r * (0.15 + R() * 0.55), v = r * (0.5 + R() * 1.5); this.p.push({ x: X + Math.cos(a) * d, y: -5 - R() * r * 0.5, z: Z + Math.sin(a) * d, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v, r: r * (0.2 + R() * 0.26), t: 0, l: 0.22 + R() * 0.2 + Math.min(0.6, size / 700), k: kind, a: R() * 6 }); }
    const m = Math.min(9, (size / 45 | 0)); for (let i = 0; i < m && this.d.length < 190; i++) { const a = R() * 6.28, v = 8 + R() * 20 + r; this.d.push({ x: X, y: 0, z: Z, vx: Math.cos(a) * v, vy: 4 + R() * 16, vz: Math.sin(a) * v, r: Math.min(2.2, 0.35 + R() * 0.12 * r + R() * 0.5), t: 0, a: R() * 6, b: R() * 6, w: 4 + R() * 10, c: hull || [0.3, 0.27, 0.32] }); }
  }
  puff(x, y, size, kind, vx = 0, vy = 0, l = 0.5) { if (this.p.length < 240) this.p.push({ x: (x - 270) / 10, y: -3, z: (y - 480) / 10, vx: vx / 10, vy: 1, vz: vy / 10, r: size / 10, t: 0, l, k: kind, a: R() * 6 }); }
  step(dt, scroll) {
    this.b.begin(); this.s.begin();
    for (let i = this.p.length; i--;) { const p = this.p[i]; p.t += dt; const k = p.t / p.l; if (k >= 1) { this.p.splice(i, 1); continue; } const d = Math.exp(-3.2 * dt); p.vx *= d; p.vz *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + scroll * 0.5) * dt; const c = col[p.k], f = Math.min(3.99, k * 5), a = c[f | 0], b = c[Math.min(4, (f | 0) + 1)], e = f % 1 > 0.5 ? b : a; tint[0] = e[0]; tint[1] = e[1]; tint[2] = e[2]; const s = p.r * (k < 0.25 ? 0.55 + k * 2.6 : 1.2 * Math.pow(1 - (k - 0.25) / 0.75, 0.6)); this.b.put(compose(p.x, p.y, p.z, p.a + p.t, p.a * 2, 0, s), k < 0.14 ? 0.55 : 0, tint); }
    for (let i = this.d.length; i--;) { const p = this.d[i]; p.t += dt; p.vy -= 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + scroll * 0.3) * dt; if (p.y < GROUND) { this.d.splice(i, 1); this.puff(p.x * 10 + 270, p.z * 10 + 480, p.r * 9, 'dust'); const q = this.p[this.p.length - 1]; if (q) q.y = GROUND + 1; continue; } tint[0] = p.c[0]; tint[1] = p.c[1]; tint[2] = p.c[2]; this.s.put(compose(p.x, p.y, p.z, p.a + p.t * p.w, p.b + p.t * p.w * 0.7, 0, p.r), 0, tint); }
    this.b.end(); this.s.end();
  }
  over(o, dt) { for (let i = this.f.length; i--;) { const f = this.f[i]; f.t -= dt; if (f.t <= 0) { this.f.splice(i, 1); continue; } const k = 1 - f.t / 0.13; o.put(K.STAR, f.x, f.y, f.r * (0.7 + k * 0.5), f.r * (0.7 + k * 0.5), f.q * 6, RAMP[f.kind][1], 1, 0, f.q); } }
}
