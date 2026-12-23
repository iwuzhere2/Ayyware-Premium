// IMPACT: what a blow looks like. Spray thrown back along the shot, chips of hull, a hard flash, and the ship knocked off its line.
import { K } from './overlay.js';
const R = Math.random, HULL = { corvane: ['#b5502c', '#57515c', '#e0a030'], ashguard: ['#c23b22', '#e0a030', '#6d2230'], lattice: ['#2f8f8a', '#cfe9b8', '#1f5a55'], riftborn: ['#7b4ab0', '#eab7c4', '#3d2358'], throne: ['#41578c', '#ece0c6', '#c9a24a'] };
export class Impact {
  constructor() { this.h = []; this.c = []; this.m = []; this.last = 0; }
  // ang: direction the shot was travelling (radians, 0 = up the page, clockwise). k: weight of the blow, about 0.5 to 3
  hit(x, y, ang, color, k = 1, house = null, heavy = false) {
    if (this.h.length > 46) this.h.shift(); const size = 17 + 13 * k; this.h.push({ x, y, a: ang + 3.1416 + (R() - 0.5) * 0.3, s: size, t: 0, l: 0.17 + 0.05 * k, c: color, q: R() });
    const n = Math.min(heavy ? 9 : 3, Math.round((heavy ? 3 : 0.6) * k + R())); const H = HULL[house] || HULL.corvane; for (let i = 0; i < n && this.c.length < 130; i++) { const a = ang + 3.1416 + (R() - 0.5) * 2.3, v = 90 + R() * 240 * Math.sqrt(k); this.c.push({ x, y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, a: R() * 6, w: (R() - 0.5) * 22, s: 2.6 + R() * 3.4 * Math.sqrt(k), t: 0, l: 0.35 + R() * 0.35, c: H[(R() * 3) | 0] }); }
  }
  chips(x, y, n, house, v = 260, s = 7) { const H = HULL[house] || HULL.corvane; for (let i = 0; i < n && this.c.length < 150; i++) { const a = R() * 6.283, u = v * (0.3 + R()); this.c.push({ x: x + Math.sin(a) * 8, y: y - Math.cos(a) * 8, vx: Math.sin(a) * u, vy: -Math.cos(a) * u - 40, a: R() * 6, w: (R() - 0.5) * 20, s: s * (0.4 + R() * 0.9), t: 0, l: 0.45 + R() * 0.55, c: H[(R() * 3) | 0] }); } }
  muzzle(x, y, a, s, color) { if (this.m.length < 14) this.m.push({ x, y, a, s, t: 0, l: 0.075, c: color, q: R() }); }
  draw(o, dt, px, py) {
    for (const [L, f] of [[this.c, (p) => { const d = Math.exp(-2.4 * dt); p.vx *= d; p.vy = p.vy * d + 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const k = 1 - p.t / p.l; o.put(K.CHIP, p.x, p.y, p.s * (0.45 + 0.55 * k), p.s * 0.8 * (0.45 + 0.55 * k), p.a, p.c, Math.min(1, k * 4)); }], [this.h, (p) => o.put(K.HIT, p.x, p.y, p.s, p.s, p.a, p.c, 1, p.t / p.l, p.q)], [this.m, (p) => { const k = p.t / p.l; o.put(K.MUZZLE, px + p.x + Math.sin(p.a) * p.s * 0.8, py + p.y - Math.cos(p.a) * p.s * 0.8, p.s * 0.55, p.s * (0.8 + 0.4 * k), p.a, p.c, 1, k, p.q); }]])
      for (let i = L.length; i--;) { const p = L[i]; p.t += dt; if (p.t >= p.l) { L.splice(i, 1); continue; } f(p); }
  }
}
