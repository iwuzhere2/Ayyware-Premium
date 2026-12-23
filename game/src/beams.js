// BEAMS: nothing burns out of thin air. Every beam has a gun you can see, a charge that gathers in its mouth, a root that swells out of the
// barrel and a burn where it lands. Column beams come from lance pods that fly in, brace, fire and leave.
import * as T from 'three'; import { compose } from './fleet.js'; import { K } from './overlay.js';
const M = new T.Matrix4(), POD = { corvane: 'turret_corvane', ashguard: 'turret_ashguard', lattice: 'turret_lattice', riftborn: 'turret_lattice', throne: 'turret_corvane' };
const HOT = { corvane: '#ff4a2e', ashguard: '#ff7a1e', lattice: '#c8362e', riftborn: '#e0305e', throne: '#ff4438' }, wx = (x) => (x - 270) / 10, wz = (y) => (y - 480) / 10, ez = (k) => 1 - (1 - k) ** 3;
export class Beams {
  constructor(fleet, over, puffs) { this.f = fleet; this.o = over; this.p = puffs; this.gone = []; this.ig = 0; }
  reset() { this.gone.length = 0; this.ig = 0; }
  gun(name, x, y, a, s, t, h = 0.6, hot = 0) { compose(wx(x), h, wz(y), 0, -a, 0, s / 10, M); this.f.put(name, M, t, hot); } // a: 0 = firing up the page, clockwise
  // light gathering in the mouth of a gun; k runs 0..1
  charge(x, y, a, s, k, c, t) {
    const o = this.o, n = 7; for (let i = 0; i < n; i++) { const u = (t * 1.9 + i * 0.37) % 1, b = a + (i / (n - 1) - 0.5) * 3.4 + Math.sin(i * 7) * 0.2, r = s * (2.5 * (1 - u) + 0.3); o.put(K.SPEED, x + Math.sin(b) * r, y - Math.cos(b) * r, 2, s * 0.42 * (1 - u) + 3, b, i % 2 ? c : '#fff0c0', k * Math.min(1, u * 4)); }
    const w = s * (0.18 + 0.5 * k) * (1 + 0.1 * Math.sin(t * 50)); o.put(100 + K.BALL, x, y, w, w, t * 5, c, 1, 0, t % 1); if (k > 0.75) o.put(K.STAR, x, y, s * 0.95, s * 0.95, t * 9, '#fff3c4', 1, 0, 0.4);
  }
  // the root of a live beam: a white fist of light, a ring of hot gas and spikes along the barrel
  root(x, y, a, s, c, t, k = 1) {
    const o = this.o, j = 1 + 0.13 * Math.sin(t * 61 + x), S = s * k; for (const d of [-1, 1]) o.put(K.MUZZLE, x + Math.sin(a + d * 1.15) * S * 0.62, y - Math.cos(a + d * 1.15) * S * 0.62, S * 0.34, S * 0.66 * j, a + d * 1.15, c, 1, 0, (t * 13) % 1);
    o.put(K.STAR, x, y, S * 0.82 * j, S * 0.82 * j, t * 7, c, 1, 0, 0.35); o.put(K.DOT, x, y, S * 0.36, S * 0.36, 0, '#fff8e0');
  }
  burn(x, y, a, s, c, t) { const o = this.o; o.put(K.HIT, x, y, s * 1.5, s * 1.5, a + 3.1416, c, 1, 0.2 + ((t * 7) % 0.5), Math.floor(t * 14) * 0.37 % 1); o.put(K.STAR, x, y, s * 0.6, s * 0.6, t * 11, '#fff3c4', 1, 0, 0.3); }
  beam(x0, y0, x1, y1, w, c, q = 0) { this.o.line(K.BEAM, x0, y0, x1, y1, w, c, 1, q); }
  // ---- a beam that falls straight down the field
  column(z, t, dt) {
    const e = z.src, f = (C.battle && C.battle.faction) || 'corvane', c = HOT[f], live = z.warn <= 0; if (z._w0 == null) { z._w0 = Math.max(0.2, z.warn); const B = e && !e.dead ? e : C.enemies.find((q) => (q.boss || q.cap) && !q.dead && q.delay <= 0); z._fx = B ? B.x : z.x; z._fy = B ? B.y : -70; z._bel = C.enemies.find((q) => (q.boss || q.cap) && !q.dead && q.delay <= 0 && q.y > -20 && Math.abs(q.x - z.x) < (q.vis || q.r * 2) * 0.44) || null; z._bx = z._bel ? z.x - z._bel.x : 0; }
    const s = Math.max(58, Math.min(124, z.w * 1.75)), k = Math.max(0, Math.min(1, 1 - z.warn / z._w0)); let x = z.x, y = 84 + Math.sin(t * 2.3 + z.x) * 3;
    const B = z._bel; if (B && !B.dead) { const v = B.vis || B.r * 2, q = Math.min(1, Math.abs(z.x - B.x) / (v * 0.5)); y = B.y + v * (0.30 - 0.24 * q * q); } else { const u = ez(Math.min(1, k / 0.5)); if (!live) { x = z._fx + (z.x - z._fx) * u; y = z._fy + (y - z._fy) * u; } }
    if (live) y -= 5 * Math.exp(z.warn * 7) + Math.sin(t * 70) * 1.2; z._x = x; z._y = y; const my = y + s * 0.52;
    if (!live) { this.o.line(K.WARN, z.x, Math.max(my, 0), z.x, H + 80, z.w, '#e8322a', 0.35 + 0.6 * k); if (k > 0.3) this.charge(x, my, Math.PI, s * 0.5, (k - 0.3) / 0.7, c, t); }
    else { const g = Math.min(1, -z.warn / 0.09), d = Math.min(1, z.t / 0.14); this.beam(z.x, my - 4, z.x, my + (H + 150 - my) * ez(g), z.w * 1.5 * (0.35 + 0.65 * d), c); this.root(z.x, my, Math.PI, s * 0.46, c, t, 0.5 + 0.5 * d); }
    this.gun(POD[f] || 'turret_corvane', x, y, Math.PI, s, t, B ? 5 : 1.4, live ? 0.25 : k > 0.8 ? 0.2 * (Math.sin(t * 60) > 0) : 0);
    if (z.t - dt <= 0.02 && !B && !z._left) { z._left = 1; if (this.gone.length < 24) this.gone.push({ n: POD[f] || 'turret_corvane', x, y, s, t: 0 }); }
  }
  // ---- a beam thrown from a gun at any angle
  ray(z, t) {
    const e = z.src, f = (e && e.f) || (C.battle && C.battle.faction) || 'corvane', c = HOT[f] || '#ff4438', live = z.warn <= 0; if (z._w0 == null) z._w0 = Math.max(0.2, z.warn); const k = Math.max(0, Math.min(1, 1 - z.warn / z._w0)), L = z.len || 1400, dx = Math.cos(z.ang), dy = Math.sin(z.ang), a = z.ang + Math.PI / 2, big = e && (e.boss || e.cap || e.vis);
    const s = Math.max(38, Math.min(112, z.w * 2)), off = z.to ? (e ? e.r * 0.5 : 0) : e ? (e.boss ? 34 + z.w * 0.4 : e.r * 0.62) : 0; let x = z.x, y = z.y; if (!e) x = Math.max(16, Math.min(W - 16, x)); x += dx * off; y += dy * off; const mx = x + dx * s * 0.42, my = y + dy * s * 0.42, x1 = z.x + dx * (L - (z.to ? off : 0)), y1 = z.y + dy * (L - (z.to ? off : 0));
    if (!live) { this.o.line(K.WARN, mx, my, x1, y1, z.w, '#e8322a', 0.35 + 0.6 * k); this.charge(mx, my, a, s * 0.5, k, c, t); if (z.to) this.charge(x1, y1, a + Math.PI, s * 0.4, k, c, t); }
    else { const g = Math.min(1, -z.warn / 0.08) || 1, d = z.hook ? 1 : Math.min(1, z.t / 0.14); this.beam(mx - dx * 4, my - dy * 4, mx + (x1 - mx) * ez(g), my + (y1 - my) * ez(g), z.w * 1.5 * (0.35 + 0.65 * d), c, z.to ? 1 : 0); this.root(mx, my, a, s * 0.5, c, t, 0.5 + 0.5 * d); if (z.to) this.root(x1, y1, a + Math.PI, s * 0.5, c, t, 0.5 + 0.5 * d); }
    if (!e || big) this.gun(POD[f] || 'turret_corvane', x - dx * (live ? 3 : 0), y - dy * (live ? 3 : 0), a, s, t, e ? (e.boss ? 6 : 3.4) : 1, live ? 0.2 : 0);
  }
  // ---- the player's lance and its smaller sisters
  lance(t, dt, tint) {
    const on = C.beamOn && C.beams && Game.state === 'play', o = this.o; this.ig += ((on ? 1 : 0) - this.ig) * Math.min(1, dt * 16); if (!on) return;
    const c = P.evo ? EVOLUTIONS[P.evo].color : tint(t), g = this.ig, B = C.beams, m0 = B[0]; let px = -1, py = -1;
    for (let i = B.length; i--;) { const m = B[i], bounce = i > 0 && (m.x0 < 2 || m.x0 > W - 2), a = Math.atan2(m.x1 - m.x0, m.y0 - m.y1), col = i && !P.evo ? tint(t + i * 0.7) : c, w = m.w * 1.7 * (0.3 + 0.7 * g);
      this.beam(m.x0, m.y0, m.x1, m.y1, w, col, bounce ? 2 : 0); if (bounce) { this.burn(m.x0, m.y0, a + Math.PI, 13, col, t); continue; }
      if (i) { if (Math.abs(m.x0 - px) + Math.abs(m.y0 - py) < 6) continue; px = m.x0; py = m.y0; this.gun('turret_lattice', m.x0 - Math.sin(a) * 6, m.y0 + Math.cos(a) * 6, a, 19, t, 1.2); this.root(m.x0, m.y0, a, 8 + m.w * 0.3, col, t, g); } }
    // the lens: two prongs and a turning ring that hold the light in front of the nose
    const a = Math.atan2(m0.x1 - m0.x0, m0.y0 - m0.y1), x = m0.x0, y = m0.y0, s = 17 + m0.w * 0.6, C_ = Math.cos(a), S_ = Math.sin(a), at = (u, v) => [x + u * C_ + v * S_, y + u * S_ - v * C_];
    for (const d of [-1, 1]) { const [qx, qy] = at(d * s * 0.78, 1), [ix, iy] = at(d * s * 0.78, 3); o.put(K.SPEED, qx, qy, 6.4, 15, a - d * 0.32, '#1a1117'); o.put(K.SPEED, ix, iy, 3.4, 10, a - d * 0.32, '#f3e6cb'); const u = (t * 3 + (d > 0 ? 0.5 : 0)) % 1, [sx, sy] = at(d * s * (1.9 - 1.5 * u), -16 * (1 - u)); o.put(K.DOT, sx, sy, 2.6, 2.6, 0, c, u); }
    o.put(K.RING, x, y, s * 0.95, s * 0.5, a, c, 1, 0, 0.16); this.root(x, y, a, s * 0.8, c, t, g);
    // where it bites
    const L = Math.hypot(m0.x1 - m0.x0, m0.y1 - m0.y0) || 1, ux = (m0.x1 - m0.x0) / L, uy = (m0.y1 - m0.y0) / L; let n = 0; for (const e of C.enemies) { if (n > 5 || e.dead || e.delay > 0 || e.y < -20) continue; const q = (e.x - m0.x0) * ux + (e.y - m0.y0) * uy, off = Math.abs((e.x - m0.x0) * uy - (e.y - m0.y0) * ux); if (q < 0 || off > e.r + m0.w / 2) continue; n++; const r = Math.max(0, q - Math.sqrt(Math.max(0, e.r * e.r - off * off)) * 0.7); this.burn(m0.x0 + ux * r, m0.y0 + uy * r, a, 11 + m0.w * 0.45, c, t); }
  }
  leave(t, dt) { for (let i = this.gone.length; i--;) { const g = this.gone[i]; g.t += dt; g.y -= (60 + 900 * g.t) * dt; if (g.y < -90) { this.gone.splice(i, 1); continue; } this.gun(g.n, g.x, g.y, Math.PI, g.s, t, 1.4); if (g.t < 0.4) this.o.put(K.SMOKE, g.x, g.y + g.s * 0.6 + g.t * 60, 9 + 20 * g.t, 9 + 20 * g.t, g.x, '#8a7a78', 0.8, g.t * 2.2, g.x * 0.01 % 1); } }
}
