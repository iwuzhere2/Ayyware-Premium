// SHOTS: the form engine. A weapon fires its plain volley (fireVolley in combat.js), then shapeVolley() multiplies and loads those
// shots according to P.S.m, the stacks of every form you hold. formStep() flies them, formHit() resolves what they carry.
// Beams and lightning have no shots of their own, so they throw sparks that carry the forms.
const fm = (k) => (P.S.m && P.S.m[k]) || 0;
const hasForms = () => { for (const k in P.S.m) if (P.S.m[k] > 0) return true; return false; };
const PATTERN_SHOTS = 260; // above this many shots in the air, the extra volleys wait
const formK = () => 1 + (P.S.formDmg || 0);
const cloneShot = (b, o) => { const c = Object.assign({}, b, o); c.hit = b.hit ? new Set() : null; C.pb.push(c); return c; };
const spin = (b, a) => { const c = Math.cos(a), s = Math.sin(a), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; };
const sampleShots = (l, n) => (l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.round(i * (l.length - 1) / Math.max(1, n - 1))]));

// What a shot is made of: its colours follow the elements you have infused, so a build can be read off the screen.
function tintShot(b) {
  const S = P.S; if (b.tin !== undefined) return; b.tin = null; let t = 0; for (const e of ELEMENT_IDS) t += S.infuse[e];
  if (t > 0 && Math.random() < Math.min(0.75, t * 1.4)) { let r = Math.random() * t; for (const e of ELEMENT_IDS) if ((r -= S.infuse[e]) <= 0) { b.tin = e; break; } }
}
function loadShot(b) {
  const flame = b.kind === 'flame', orb = b.kind === 'orb', wave = b.kind === 'wave', slow = Math.hypot(b.vx, b.vy) || 1;
  b.fx = true; b.d0 = b.dmg; tintShot(b); if (P.evo) b.evo = EVOLUTIONS[P.evo].color;
  if (fm('grow')) b.swell = fm('grow'); if (fm('seek') && !orb && !wave) b.home = (b.home || 0) + 2.1 * fm('seek');
  if (fm('trail')) b.trail = fm('trail'); if (fm('wire')) b.wire = fm('wire');
  if (!orb) { if (fm('blast')) b.blast = fm('blast'); if (fm('barb')) b.barb = fm('barb'); if (fm('rain')) b.rain = fm('rain'); }
  if (fm('mitosis') && !flame) { b.mit = fm('mitosis'); b.mitT = wave || orb ? 0.5 : Math.min(0.32, 230 / slow); }
  if (!flame && !orb && !wave && fm('saw')) b.saw = 2 * fm('saw');
  if (!flame && fm('wall')) { b.wall = fm('wall'); b.life += 0.35 * fm('wall'); }
  if (!flame && b.kind !== 'missile' && fm('boom')) { b.boom = fm('boom'); b.life += 1.1; }
  return b;
}
function volley(Wd, L, S, w, el, col, dmg, spd) {
  const n0 = C.pb.length; fireVolley(Wd, L, S, w, el, col, dmg, spd);
  let base = C.pb.slice(n0).filter((b) => b.src !== 'aux');
  if (S.flags.ladle && C.volleyN % (Wd.rate > 20 ? 45 : Wd.rate > 5 ? 12 : 5) === 0) addPB({ x: P.x, y: P.y - 26, vx: rand(-90, 90), vy: -480, dmg: 40 * pDmg() * act3(), el: 'thermal', color: '#ff8a2a', r: 13, splash: 84, kind: 'glob', src: 'aux', infuse: false, melt: true });
  if (!hasForms()) { for (const b of base) tintShot(b); return; }
  if (Wd.kind === 'chain') base = [sparkShot(dmg * (1.1 + 0.15 * L), el, col, 760)];
  shapeVolley(base, Wd.rate > 20 ? 9 : Wd.rate > 5 ? 2 : 1);
}
const sparkShot = (dmg, el, col, spd) => addPB({ x: P.x, y: P.y - 30, vy: -spd, dmg, el, color: col, r: 6, kind: 'spark', life: 1.7 });

// every: quick weapons only shape their occasional patterns once in so many volleys, with the damage of all of them
function shapeVolley(base, every) {
  if (!base.length) return; const N = C.volleyN || 0, busy = C.pb.length > PATTERN_SHOTS, K = formK(), px = P.x, py = P.y; let D = 0; for (const b of base) { loadShot(b); D += b.dmg; }
  const plain = base.map((b) => Object.assign({}, b)), rep = sampleShots(plain, 3), flame = base[0].kind === 'flame', wave = base[0].kind === 'wave';
  // Twin Serpents: strands of every shot, sharing slightly more than its damage
  const h = fm('helix'); if (h) {
    const k = h >= 3 ? 3 : 2; let list = base; if (base.length * k > 14 || busy) { list = sampleShots(base, busy ? 2 : 4); const f = base.length / list.length; for (const b of base) if (!list.includes(b)) b.dead = true; else b.dmg *= f; }
    for (const b of list) { const d = b.dmg * (1 + 0.12 * h * K) / k; b.dmg = b.d0 = d; for (let i = 0; i < k; i++) { const c = i ? cloneShot(b) : b; c.hx = { A: (wave ? 20 : 13) + 9 * h, w: 8.5, ph: i * TAU / k + (N % 2) * Math.PI, o: 0 }; } }
  }
  const put = (b, a, dmg, o) => { const c = cloneShot(b, Object.assign({ x: px + (b.x - px) * 0.4, y: b.y, dmg, d0: dmg }, o)); spin(c, a); return c; };
  // Open Hand
  if (!busy || N % 2) for (let j = 1; j <= fm('fan'); j++) for (const s of [-1, 1]) for (const b of flame || wave || rep.length === 1 ? rep.slice(0, 1) : [rep[0], rep[rep.length - 1]]) put(b, s * (0.13 + 0.14 * j), 0.2 * D * K / (rep.length === 1 || flame || wave ? 1 : 2));
  if (busy || N % every) { if (!busy && !flame) echoes(plain, px, every); return; }
  const E = D * every, one = plain[plain.length >> 1], sharp = { home: Math.max(4.2, one.home || 0), boom: 0 };
  // Flank Guns: out to the side, then in
  for (let j = 0; j < fm('flank'); j++) for (const s of [-1, 1]) { const sp = Math.min(760, Math.hypot(one.vx, one.vy)); cloneShot(one, Object.assign({ x: px + s * 30, y: py + 6 + j * 10, vx: s * sp * (0.98 - 0.12 * j), vy: -sp * (0.1 + 0.22 * j), dmg: E * 0.19 * K, d0: E * 0.19 * K, life: flame ? 1.1 : Math.max(one.life, 2.2) }, sharp)); }
  // Crown of Thorns
  C.ringN = (C.ringN || 0) + 1; const rg = fm('ring'); if (rg && C.ringN % Math.max(2, 6 - rg) === 0) { const n = 6 + 4 * Math.min(rg, 5), swirl = P.S.flags.maelstrom, a0 = C.ringN * 0.21; for (let i = 0; i < n; i++) put(one, a0 + i * TAU / n, E * 0.24 * K * (one.kind === 'orb' ? 0.7 : 1), { x: px, y: py - 6, curl: swirl ? 1.5 : 0 }); fxEv('ringshot', { x: px, y: py }); }
  echoes(plain, px, every);
  // Orrery
  const mn = fm('moon'); if (mn && C.t > (C.moonAt || 0)) { const live = C.pb.filter((b) => b.moon && !b.dead).length; if (live < 1 + 2 * mn) { C.moonAt = C.t + 0.5 / fireRate(); const d = Math.max(E, 26 * pDmg()) * 0.6 * K; cloneShot(Object.assign({}, one, { kind: 'moon', hx: null, r: 9 }), { moon: { a: C.t * 3, t: 1.5 }, life: 9, vx: 0, vy: 0, x: px, y: py, dmg: d, d0: d, home: 0, boom: 0, wall: 0, mit: 0 }).hit = new Set(); } }
}
function echoes(plain, px, every) {
  const n = fm('echo'); if (!n || (every > 1 && C.volleyN % 2 && n < 3)) return; const f = (every > 1 && n < 3 ? 2 : 1) * 0.22 * (P.S.flags.prayerwheel ? 1.5 : 1) * formK();
  for (let k = 1; k <= Math.min(n, 5); k++) later(k * 0.075, () => { for (const b of sampleShots(plain, 4)) { const q = f * plain.length / Math.min(4, plain.length); cloneShot(b, { x: P.x + (b.x - px), y: P.y - 30, dmg: b.dmg * q, d0: b.d0 * q, r: b.r * 0.85, ghosted: true }); } });
}

// ---------- Flight ----------
// Returns true when the form moved the shot itself this step.
function formStep(b, dt) {
  if (b.moon) { // held in orbit: a shield first, a weapon after
    const o = b.moon, live = C.moonN || 1; o.t -= dt; o.a += dt * 3.3; const R = 56 + 4 * live; b.x = lerp(b.x, P.x + Math.cos(o.a + b.slot * TAU / live) * R, ease(0.3, dt)); b.y = lerp(b.y, P.y + Math.sin(o.a + b.slot * TAU / live) * R, ease(0.3, dt));
    for (const q of C.eb) if (!q.dead && (q.x - b.x) ** 2 + (q.y - b.y) ** 2 < (b.r + q.r + 3) ** 2) { q.dead = true; spark(q.x, q.y, '#fff', 3); fxEv('cut', { x: q.x, y: q.y }); }
    if (o.t <= 0) { const t = nearestEnemy(P.x, P.y, 900, null, true); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x); b.moon = null; b.vx = Math.cos(a) * 820; b.vy = Math.sin(a) * 820; b.home = 3 + 2 * fm('seek'); b.life = 1.8; b.boom = 0; } }
    return true;
  }
  if (b.grind > 0) { b.grind -= dt; const e = b.stuck; if (e && !e.dead) { b.x = e.x + b.ox; b.y = e.y + b.oy; if (b.grind <= 0) b.hit.delete(e); } else b.grind = 0; return b.grind > 0; }
  if (b.swell) { b.r = Math.min(b.r + (5 + 5 * b.swell) * dt, 30 + (b.kind === 'orb' ? 40 : 0)); b.dmg = b.d0 * (1 + 0.75 * b.swell * Math.min(b.age, 1.6)); if (b.ww) b.ww += 40 * b.swell * dt; }
  if (b.curl) spin(b, b.curl * dt);
  if (b.hx) { const v = Math.hypot(b.vx, b.vy) || 1, o = b.hx.A * Math.sin(b.hx.w * b.age + b.hx.ph) * Math.min(1, b.age * 5), d = o - b.hx.o; b.hx.o = o; b.x += -b.vy / v * d; b.y += b.vx / v * d; }
  if (b.trail) { b.trT = (b.trT || 0) - dt; if (b.trT <= 0 && C.trails.length < 110) { b.trT = b.kind === 'flame' ? 0.3 : 0.055; const t = 0.35 + 0.22 * b.trail; C.trails.push({ x: b.x, y: b.y, r: Math.min(20, 5 + b.r * 0.7) + 2 * b.trail, t, t0: t, dmg: b.dmg * (0.1 + 0.06 * b.trail), el: b.tin || (b.el === 'kinetic' ? 'thermal' : b.el) }); } }
  if (b.mit && b.age > b.mitT) {
    b.mit--; b.mitT = b.age + 0.24; const f = P.S.flags.hydra ? 1 : 0.66; if (C.pb.length < 380) { b.dmg *= f; b.d0 *= f; b.r *= 0.88; const c = cloneShot(b, { hx: b.hx ? Object.assign({}, b.hx, { ph: b.hx.ph + 2 }) : null }); if (b.ww) { b.ww *= 0.75; c.ww = b.ww; } spin(b, -0.17); spin(c, 0.17); }
  }
  const caught = b.boom >= 0 && b.back2;
  if (b.wall > 0 && (b.x < 8 || b.x > W - 8 || (b.y < 26 && b.vy < 0 && !b.boom && !(b.kind === 'wave' && b.back)))) {
    b.wall--; if (b.y < 26 && b.vy < 0) b.vy = Math.abs(b.vy); else b.vx = Math.abs(b.vx) * (b.x < W / 2 ? 1 : -1); b.d0 *= 1.2; b.dmg *= 1.2; b.life = Math.max(b.life, 0.9); if (b.hit) b.hit.clear(); if (b.hx) b.hx.o = 0; spark(b.x, b.y, b.color, 2);
  }
  if (b.boom > 0 && !b.back2 && (b.y < 40 || b.life < 0.5)) { b.back2 = true; b.boom--; if (b.hit) b.hit.clear(); b.life = 2.6; b.hx = null; b.vs = Math.max(520, Math.min(900, Math.hypot(b.vx, b.vy))); }
  else if (caught) { // on its way home
    const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1, a = turnTo(Math.atan2(b.vy, b.vx), Math.atan2(dy, dx), 7 * dt); b.vx = Math.cos(a) * b.vs; b.vy = Math.sin(a) * b.vs;
    if (d < 40 + b.r) { // caught, and thrown again
      b.back2 = false; if (b.hit) b.hit.clear(); if (P.S.flags.returnaddress && C.t > (C.raT || 0)) { C.raT = C.t + 0.35; aoe(P.x, P.y, 120, b.dmg * 2); ring(P.x, P.y, 120, '#ffd36a'); for (const q of C.eb) if (!q.dead && dist2(q, P) < 110 * 110) q.dead = true; }
      if (b.boom > 0) { b.vx = (b.x - P.x) * 3; b.vy = -b.vs; b.life = 1.8; b.d0 *= 1.1; b.dmg *= 1.1; b.x = P.x; b.y = P.y - 26; } else { b.dead = true; return true; }
    }
  }
  return false;
}
// Once a step: moon seats, burning tails, live wires
function formsUpdate(dt) {
  C.trails = C.trails || []; let s = 0; for (const b of C.pb) if (b.moon && !b.dead) b.slot = s++; C.moonN = s;
  for (const z of C.trails) z.t -= dt; C.trT = (C.trT || 0) - dt;
  if (C.trT <= 0) { C.trT = 0.16; for (const e of C.enemies) { if (e.dead || e.delay > 0) continue; let d = 0, el = null; for (const z of C.trails) if (z.t > 0 && (z.x - e.x) ** 2 + (z.y - e.y) ** 2 < (z.r + e.r) ** 2) { d = Math.max(d, z.dmg) + z.dmg * 0.25; el = z.el; } if (d) { hitEnemy(e, d, { src: 'dot', color: ELEMENTS[el].color }); if (!e.dead && Math.random() < 0.12) applyStatusRaw(e, el, d); } } let j = 0; for (const z of C.trails) if (z.t > 0) C.trails[j++] = z; C.trails.length = j; }
  const wn = fm('wire'); if (wn) { C.wireT = (C.wireT || 0) - dt; if (C.wireT <= 0) { C.wireT = 0.2; const l = C.pb.filter((b) => b.wire && !b.dead); let k = 3 + 2 * wn; const reach = 74 + 26 * wn; for (const b of shuffle(l).slice(0, 12)) { const e = nearestEnemy(b.x, b.y, reach + 40); if (!e || Math.sqrt(dist2(e, b)) > reach + e.r) continue; C.bolts.push({ pts: [{ x: b.x, y: b.y }, { x: e.x + rand(-e.r, e.r) * 0.4, y: e.y + rand(-e.r, e.r) * 0.4 }], t: 0.09, color: '#ffe95a' }); hitEnemy(e, b.dmg * (0.45 + 0.15 * wn), { el: 'arc', canCrit: true, infuse: false, procMult: 0.3 }); if (--k <= 0) break; } } }
  if (P.S.flags.faraday && C.moonN) { C.farT = (C.farT || 0) - dt; if (C.farT <= 0) { C.farT = 0.45; const used = new Set(); for (const b of C.pb) if (b.moon) { const e = nearestEnemy(b.x, b.y, 260, used); if (!e) break; used.add(e); chainLightning({ x: b.x, y: b.y }, e, b.dmg * 0.4, 1, 'arc', used, '#ffe95a'); } } }
}
// ---------- Impact ----------
function quill(e, b, n = 1) {
  if (e.dead) return; e.barb = (e.barb || 0) + n; e.barbD = (e.barbD || 0) + b.dmg * 0.45 * n; e.barbA = e.barbA || []; if (e.barbA.length < 14) e.barbA.push(Math.atan2(b.y - e.y, b.x - e.x) + rand(-0.4, 0.4));
  const need = Math.max(5, 13 - 2 * (b.barb || 1)) * (WEAPONS[P.weapon].rate > 5 ? 2 : 1); if (e.barb < need) return;
  const d = e.barbD * 1.7 * formK(); e.barb = 0; e.barbD = 0; e.barbA = []; const R = (62 + 10 * (b.barb || 1)) * P.S.area; addText(e.x, e.y - e.r, 'BURST', '#ffd36a', 1, true); ring(e.x, e.y, R, '#ffd36a'); spark(e.x, e.y, '#f3e6cb', 12); hitEnemy(e, d, { el: 'kinetic', canCrit: true, src: 'form' }); aoe(e.x, e.y, R, d * 0.5, null, e);
}
// Returns true when the shot stays alive in the hull it just struck.
function formHit(b, e) {
  const S = P.S, K = formK();
  if (b.blast) { const R = (24 + 14 * b.blast + b.r) * S.area; aoe(b.x, b.y, R, b.dmg * (0.22 + 0.13 * b.blast) * K, null, e); C.fx.push({ k: 'pop', x: b.x, y: b.y, r: R, t: 0.16, t0: 0.16, color: b.tin ? ELEMENTS[b.tin].color : '#ffb04a' }); }
  if (b.barb) quill(e, b);
  if (b.rain && b.src !== 'sky' && C.t > (C.rainT || 0) && Math.random() < 0.05 + 0.07 * b.rain) { C.rainT = C.t + 0.3 / (1 + b.rain); const m = S.flags.meteors; addPB({ x: clamp(e.x + rand(-20, 20), 10, W - 10), y: Math.max(-50, e.y - 420), vx: 0, vy: 1250, dmg: Math.max(b.dmg * 3, 22 * pDmg() * act3()) * K, el: m ? 'thermal' : b.el, color: m ? '#ff8a2a' : '#fff0b0', r: 10, kind: 'sky', src: 'sky', splash: m ? 80 : 46, life: 1.2, fx: true, trail: m ? 2 : 0, d0: 1 }); }
  if (b.saw > 0 && !e.dead) { b.saw--; if (!b.bit) { b.dmg *= 0.5; b.d0 *= 0.5; } b.grind = 0.1; b.stuck = e; b.ox = (b.x - e.x) * 0.85; b.oy = (b.y - e.y) * 0.85; if (!b.hit) b.hit = new Set([e]); b.bit = true; if (S.flags.pincushion) quill(e, Object.assign({}, b, { barb: Math.max(1, fm('barb')) })); return true; }
  return false;
}
// A wave is a bar across its own direction of travel.
function waveTouches(b, x, y, r, thick) { const v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v, dx = x - b.x, dy = y - b.y; return Math.abs(dx * ux + dy * uy) < thick + r && Math.abs(dx * uy - dy * ux) < b.ww + r; }

// ---------- Beams ----------
// Every beam is a list of straight pieces, so forms can add, bend, sway and bounce them.
function beamPieces(width, bite) {
  const S = P.S, out = [], x = P.x, y = P.y - 26, far = H + 200; const put = (x0, a, w, m, y0 = y) => { let x1 = x0 + Math.sin(a) * far, y1 = y0 - Math.cos(a) * far; const n = Math.min(3, fm('wall')); let px = x0, py = y0, vx = Math.sin(a), vy = -Math.cos(a), left = far; if (!n || Math.abs(vx) < 0.05) { out.push({ x0: px, y0: py, x1, y1, w, m }); return; }
    for (let i = 0; i <= n && left > 0; i++) { const tx = vx > 0 ? (W - px) / vx : vx < 0 ? -px / vx : 1e9, L = Math.min(left, tx); out.push({ x0: px, y0: py, x1: px + vx * L, y1: py + vy * L, w: w * (1 - 0.15 * i), m: m * (1 + 0.1 * i) }); px += vx * L; py += vy * L; vx = -vx; left -= L; } };
  let aim = 0; if (fm('seek')) { const t = C.focus && !C.focus.dead ? C.focus : nearestEnemy(x, y, 900, null, true); if (t) aim = clamp(Math.atan2(t.x - x, y - t.y), -0.09 * fm('seek'), 0.09 * fm('seek')); } C.beamAim = lerp(C.beamAim || 0, aim, 0.12); aim = C.beamAim;
  const w = width * S.projSize * (1 + 0.4 * fm('grow') * C.focusT) * (1 + 0.12 * fm('echo') * Math.max(0, Math.sin(C.t * 22)));
  put(x, aim, w, (1 + 0.16 * fm('grow') * C.focusT) * (1 + 0.14 * fm('echo') * formK()));
  if (S.w.twin) for (const s of [-1, 1]) put(x + s * 26, s * 0.18, width * 0.6, 0.4);
  for (let j = 1; j <= fm('fan'); j++) for (const s of [-1, 1]) put(x + s * 6 * j, aim + s * (0.1 + 0.15 * j), width * 0.55, 0.3 * formK());
  for (let j = 0; j < fm('flank'); j++) for (const s of [-1, 1]) put(x + s * 34, s * (1.02 - 0.3 * j + 0.22 * Math.sin(C.t * 1.7 + j)), width * 0.5, 0.3 * formK(), y + 26);
  const h = fm('helix'); if (h) for (let i = 0; i < Math.min(3, h + 1); i++) put(x + Math.sin(C.t * 4.2 + i * TAU / Math.min(3, h + 1)) * (26 + 14 * h), aim, width * 0.5, (0.22 + 0.06 * h) * formK());
  return out;
}
const segHit = (s, e) => { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy || 1, t = clamp(((e.x - s.x0) * dx + (e.y - s.y0) * dy) / L2, 0, 1); return (e.x - s.x0 - dx * t) ** 2 + (e.y - s.y0 - dy * t) ** 2 < (s.w / 2 + e.r) ** 2; };
const SPARKED = ['ring', 'moon', 'boom', 'saw', 'trail', 'mitosis', 'wire'];
function beamSparks(dps) { // called on beam ticks: the lens spits the forms a beam cannot carry
  if (!SPARKED.some(fm) || C.t < (C.spkT || 0)) return; C.spkT = C.t + 0.34 / fireRate(); C.volleyN = (C.volleyN || 0) + 1;
  const b = sparkShot(dps * 0.34 * 0.4, 'veyl', '#6fdcff', 700), keep = P.S.m; P.S.m = Object.assign({}, keep, { fan: 0, flank: 0, helix: 0, echo: 0 }); shapeVolley([b], 1); P.S.m = keep;
}

// ---------- Deflect: one good answer to a bad moment ----------
// For a third of a second everything that touches the ring goes back where it came from. Rays and rams are parried, and shake a captain.
const DEF = { cd: 3.4, r: 74 };
const defReach = () => DEF.r * (P.S.defR || 1);
function tryDeflect() {
  if (Game.state !== 'play' || !P || !C.battle || C.done || P.defCd > 0 || P.defT > 0) return false;
  P.defT = P.S.defT || 0.3; P.defCd = P.S.flags.swordstage && P.nerve > 0 ? 0.5 : DEF.cd / (P.S.defRate || 1); P.defN = 0; P.defBig = false; fxEv('deflect', { x: P.x, y: P.y, r: defReach(), t: P.defT }); SX('play', 'ward_up'); return true;
}
window.tryDeflect = tryDeflect;
function deflectUpdate(dt) {
  if (!DEF.told && C.t > 4 && !(P.defCd > 0) && C.eb.some((b) => dist2(b, P) < 28000)) { DEF.told = true; if (!store.get('vf_deflect', 0)) { store.set('vf_deflect', 1); UI.toast('Tap the yellow button, or a second finger, to throw shots back', '#ffd36a'); } }
  P.defCd = Math.max(0, (P.defCd || 0) - dt); { const v = Math.ceil(P.defCd / DEF.cd * (P.S.defRate || 1) * 24) / 24; if (v !== C._dv) { C._dv = v; const el = document.getElementById('deflectbtn'); if (el) el.style.setProperty('--cd', Math.min(1, v)); } } if (!(P.defT > 0)) return; P.defT -= dt; const R2 = defReach() ** 2, S = P.S;
  for (const b of C.eb) if (!b.dead && dist2(b, P) < R2) {
    b.dead = true; P.defN++; C.battle.deflected = (C.battle.deflected || 0) + 1; throwBack(0.5); const n = 1 + (S.flags.twofold || 0), t = nearestEnemy(b.x, b.y, 900), a = t ? Math.atan2(t.y - b.y, t.x - b.x) : -Math.PI / 2;
    for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.24; addPB({ x: b.x, y: b.y, vx: Math.cos(q) * 880, vy: Math.sin(q) * 880, dmg: 20 * pDmg() * act3(), el: 'kinetic', color: '#ffd36a', r: 7, src: 'aux', home: 3.5, kind: 'spark', infuse: true, tin: null }); }
    gainSurge(1.6); C.chainT = Math.max(C.chainT || 0, 1.8); if (P.defN <= 6) SX('play', 'hit_ward', 0.7, 1 + 0.06 * P.defN, 0.02, b.x); spark(b.x, b.y, '#ffd36a', 3);
  }
  if (P.defT <= 0) {
    if (P.defN >= 6 || P.defBig) { addText(P.x, P.y - 60, P.defBig ? 'PARRIED' : 'DEFLECTED ' + P.defN, '#ffd36a', 1.2, true); P.defCd *= 0.45; ring(P.x, P.y, 130, '#ffd36a'); hitstop(0.06); }
    if (P.defN >= 4 && S.flags.takenkindly) { P.heal(3 * S.flags.takenkindly * S.healMult); addText(P.x, P.y - 34, '+' + 3 * S.flags.takenkindly, '#8dff5a', 1, true); }
    if (S.flags.answer && (P.defN >= 3 || P.defBig)) { const Wd = WEAPONS[P.weapon], d = Math.max(Wd.dmg * (Wd.rate > 5 ? 3 : 1), 26) * pDmg() * 0.9; const b = loadShot(sparkShot(d, Wd.elem, ELEMENTS[Wd.elem].color, 720)); for (let i = 1; i < 16; i++) spin(cloneShot(b), i * TAU / 16); }
  }
}
// A blow that lands inside the window. Returns true when it is turned aside.
function parry() {
  if (!(P.defT > 0)) return false; if (!P.defBig) { P.defBig = true; P.inv = Math.max(P.inv, 0.5); ring(P.x, P.y, 110, '#fff4d0'); C.shake = Math.max(C.shake, 6); gainSurge(6); const b = C.bossRef; if (b && !b.dead) { addStagger(b, 0.14); addText(b.x, b.y + b.r * 0.4, 'SHAKEN', '#ffd36a', 1, true); } } return true;
}

function evolved(P_, EV) { UI.toast(`${WEAPONS[P_.weapon].name} becomes ${EV.name}`, EV.color); Codex.discover('evo', P_.weapon); fxEv('evolve', { x: P_.x, y: P_.y, color: EV.color }); SX('play', 'act'); }

// ---------- A small moving picture of your guns, for the cards ----------
// Not the real engine: the same ideas, drawn small. m = stacks after taking the card.
function formPreview(cv, id) {
  const u = UPG[id], g = cv.getContext('2d'), w = cv.width, h = cv.height, m = Object.assign({}, P.S.m); let extra = P.S.extraProj, big = P.S.projSize, ric = P.S.flags.ricochet || 0, fra = P.S.flags.fracture || 0; if (u.form) { if (u.form === 'multi') extra++; else if (u.form === 'bigshot') big += 0.4; else if (u.form === 'ricochet') ric++; else if (u.form === 'fracture') fra++; else m[u.form] = (m[u.form] || 0) + 1; }
  const n = (k) => m[k] || 0, k = w / 104, Wd = WEAPONS[P.weapon], col = P.evo ? EVOLUTIONS[P.evo].color : ELEMENTS[Wd.elem].color, INK = '#1a1117', T = { x: w / 2, y: 17 * k, r: 15 * k, barb: 0 }, S = { x: w / 2, y: h - 16 * k }; let L = [], fx = [], t = 0, vt = 0, vn = 0, last = 0;
  const mk = (x, y, a, o) => { const s = 120 * k; L.push(Object.assign({ x, y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, r: 3.1 * k * Math.sqrt(big), age: 0, mit: n('mitosis'), wall: n('wall'), boom: n('boom'), saw: n('saw') * 2, ric, home: n('seek') * 1.5 }, o)); };
  const fire = () => { vn++; const c = 1 + Math.min(3, extra) + (Wd.kind === 'stream' ? 1 : 0), st = n('helix') ? (n('helix') > 2 ? 3 : 2) : 1; for (let i = 0; i < c; i++) for (let j = 0; j < st; j++) mk(S.x + (i - (c - 1) / 2) * 9 * k, S.y - 10 * k, 0, n('helix') ? { hx: { A: (6 + 4 * n('helix')) * k, ph: j * 6.283 / st, o: 0 } } : 0); for (let j = 1; j <= n('fan'); j++) for (const s of [-1, 1]) mk(S.x, S.y - 8 * k, s * (0.13 + 0.14 * j)); for (let j = 0; j < n('flank'); j++) for (const s of [-1, 1]) mk(S.x + s * 9 * k, S.y, s * (1.45 - 0.22 * j), { home: 3.4 }); if (n('ring') && vn % Math.max(2, 5 - n('ring')) === 0) for (let i = 0; i < 6 + 4 * n('ring'); i++) mk(S.x, S.y, i * 6.283 / (6 + 4 * n('ring'))); };
  const step = (dt) => {
    t += dt; vt -= dt; if (vt <= 0) { vt = 0.62; fire(); for (let e = 1; e <= n('echo'); e++) L.length < 90 && fx.push({ k: 'echo', t: e * 0.1 }); }
    for (const f of fx) { f.t -= dt; if (f.k === 'echo' && f.t <= 0 && !f.d) { f.d = 1; mk(S.x, S.y - 10 * k, 0, { r: 2.3 * k }); } }
    for (const b of L) { b.age += dt; if (b.grind > 0) { b.grind -= dt; continue; } if (b.home) { const a = Math.atan2(b.vy, b.vx), q = turnTo(a, Math.atan2(T.y - b.y, T.x - b.x), b.home * dt), s = Math.hypot(b.vx, b.vy); b.vx = Math.cos(q) * s; b.vy = Math.sin(q) * s; } if (n('grow')) b.r += n('grow') * 2.6 * k * dt;
      if (b.hx) { const o = b.hx.A * Math.sin(9 * b.age + b.hx.ph) * Math.min(1, b.age * 5); b.x += o - b.hx.o; b.hx.o = o; } if (n('trail') && L.length < 60) fx.push({ k: 'tr', x: b.x, y: b.y, r: b.r * 1.1, t: 0.2 + 0.1 * n('trail'), t0: 0.2 + 0.1 * n('trail') });
      if (b.mit > 0 && b.age > 0.26) { b.mit--; b.age -= 0.2; const c = Object.assign({}, b, { hx: b.hx && Object.assign({}, b.hx, { ph: b.hx.ph + 2 }) }); spin(b, -0.17); spin(c, 0.17); L.push(c); }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.wall > 0 && (b.x < 3 || b.x > w - 3)) { b.wall--; b.vx *= -1; b.x = clamp(b.x, 3, w - 3); b.hitT = 0; } if (b.boom > 0 && b.y < 6 * k) { b.boom--; b.vy = Math.abs(b.vy); b.hx = null; b.hitT = 0; b.home = 0; b.vx = (S.x - b.x) * 0.9; } else if (b.y < -9 * k || b.y > h + 9 * k || b.x < -9 || b.x > w + 9 || b.age > 4) b.dead = 1; if (b.vy > 0 && b.boom >= 0 && b.y > S.y - 4 * k && Math.abs(b.x - S.x) < 14 * k && n('boom')) { if (b.boom > 0) b.vy *= -1; else b.dead = 1; }
      if (!b.hitT && Math.hypot(b.x - T.x, b.y - T.y) < T.r + b.r) { b.hitT = 1; if (n('blast')) fx.push({ k: 'pop', x: b.x, y: b.y, r: (9 + 5 * n('blast')) * k, t: 0.2, t0: 0.2 }); if (n('barb')) { if (++T.barb > 13 - 2 * n('barb')) { T.barb = 0; fx.push({ k: 'pop', x: T.x, y: T.y, r: 30 * k, t: 0.25, t0: 0.25 }); } } if (n('rain') && Math.random() < 0.1 + 0.1 * n('rain')) fx.push({ k: 'sky', x: b.x, y: b.y, t: 0.18, t0: 0.18 }); if (fra && Math.random() < 0.1 + 0.15 * fra) for (let i = 0; i <= fra; i++) mk(b.x, b.y, (i - fra / 2) * 0.8, { r: 2 * k, hitT: 1 }); if (b.saw > 0) { b.saw--; b.grind = 0.09; b.hitT = 0; } else if (b.ric > 0) { b.ric--; spin(b, pick([-1.9, 1.9])); } else if (!b.boom && !n('boom')) b.dead = 1; } }
    L = L.filter((b) => !b.dead); if (L.length > 110) L.splice(0, L.length - 110); fx = fx.filter((f) => f.t > 0);
  };
  const dart = (b) => { g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vx, -b.vy)); const r = Math.max(2.2 * k, b.r); g.beginPath(); if (n('saw')) { g.rotate(t * 14); for (let i = 0; i < 12; i++) { const q = i % 2 ? r * 0.8 : r * 1.7; g.lineTo(Math.cos(i * 0.5236) * q, Math.sin(i * 0.5236) * q); } g.closePath(); } else if (n('grow')) g.arc(0, 0, r * 1.2, 0, 7); else { g.moveTo(0, -r * 2.6); g.quadraticCurveTo(r * 1.5, 0, 0, r * 2.6); g.quadraticCurveTo(-r * 1.5, 0, 0, -r * 2.6); } g.lineWidth = 2.6 * k; g.strokeStyle = INK; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); };
  const draw = () => {
    g.clearRect(0, 0, w, h); for (const f of fx) if (f.k === 'tr') { g.globalAlpha = f.t / f.t0 * 0.8; g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(f.x, f.y, f.r * f.t / f.t0, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.lineWidth = 3 * k; g.strokeStyle = INK; g.fillStyle = '#c23b22'; g.beginPath(); for (const [x, y] of [[0, 15], [16, -4], [9, -12], [0, -7], [-9, -12], [-16, -4]]) g.lineTo(T.x + x * k, T.y + y * k); g.closePath(); g.stroke(); g.fill(); for (let i = 0; i < T.barb; i++) { const a = i * 2.4; g.lineWidth = 1.8 * k; g.beginPath(); g.moveTo(T.x + Math.cos(a) * 9 * k, T.y + Math.sin(a) * 9 * k); g.lineTo(T.x + Math.cos(a) * 19 * k, T.y + Math.sin(a) * 19 * k); g.stroke(); }
    if (n('wire')) { g.lineWidth = 1.8 * k; g.strokeStyle = '#ffe95a'; let c = 0; for (let i = 1; i < L.length && c < 10; i++) { const a = L[i - 1], b = L[i], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 6 * k && d < 44 * k) { c++; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo((a.x + b.x) / 2 + rand(-6, 6) * k, (a.y + b.y) / 2 + rand(-6, 6) * k); g.lineTo(b.x, b.y); g.stroke(); } } }
    for (const b of L) dart(b); if (n('moon')) { const c = 1 + 2 * n('moon'); for (let i = 0; i < Math.min(9, c); i++) { const a = t * 3 + i * 6.283 / Math.min(9, c); dart({ x: S.x + Math.cos(a) * 20 * k, y: S.y + Math.sin(a) * 20 * k, vx: -Math.sin(a), vy: Math.cos(a), r: 3 * k }); } }
    for (const f of fx) { if (f.k === 'pop') { g.fillStyle = f.t > f.t0 * 0.5 ? '#ffb04a' : '#fff0c0'; g.lineWidth = 2.5 * k; g.strokeStyle = INK; g.beginPath(); for (let i = 0; i < 16; i++) { const q = f.r * (i % 2 ? 0.6 : 1); g.lineTo(f.x + Math.cos(i * 0.3927) * q, f.y + Math.sin(i * 0.3927) * q); } g.closePath(); g.stroke(); g.fill(); } else if (f.k === 'sky') { g.lineWidth = 6 * k; g.strokeStyle = INK; g.beginPath(); g.moveTo(f.x, 0); g.lineTo(f.x, f.y); g.stroke(); g.lineWidth = 3 * k; g.strokeStyle = '#fff0b0'; g.stroke(); } }
    g.lineWidth = 3 * k; g.strokeStyle = INK; g.fillStyle = '#f3e6cb'; g.beginPath(); for (const [x, y] of [[0, -14], [5, -2], [15, 6], [5, 7], [0, 11], [-5, 7], [-15, 6], [-5, -2]]) g.lineTo(S.x + x * k, S.y + y * k); g.closePath(); g.stroke(); g.fill();
  };
  for (let i = 0; i < 70; i++) step(1 / 40); draw();
  const loop = (now) => { if (!cv.isConnected) return; const dt = Math.min(0.04, (now - last) / 1000 || 0); last = now; if (cv.offsetParent) { step(dt); draw(); } requestAnimationFrame(loop); }; if (!(typeof REDUCED !== 'undefined' && REDUCED)) requestAnimationFrame(loop);
}
