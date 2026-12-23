// BOSSES: captains (mini-bosses), destructible parts, the hunter, the extended pattern library,
// specialist enemies, mines, and the places that use them (warden, arena, observatory, minefield, siege).

// ---------- Captains ----------
// vis = drawn length in world units; turrets = [x, y] offsets from the centre; phases switch at half hull.
const CAPTAINS = {
  vashti: { name: 'Vashti the Tithe-Taker', sub: 'Corvane privateer', spr: 'cap_vashti', f: 'corvane', acts: [1], vis: 300, taunt: 'Everyone pays, little kestrel. I just keep the ledger.',
    turrets: [[-74, 26], [74, 26]], phases: [['broadside', 'aimed3', 'curtain'], ['broadside', 'homing', 'aimedStream', 'curtain']] },
  slagmother: { name: 'The Slagmother', sub: 'Furnace barge of House Corvane', spr: 'cap_slagmother', f: 'corvane', acts: [1], vis: 290, taunt: 'She melts down whole towns. Listen: you can hear them in the metal.',
    turrets: [[0, 62]], phases: [['lob', 'ring', 'summon'], ['lob', 'petals', 'lob', 'ring2']] },
  reaver: { name: 'Hook and Halter', sub: 'The Reaver twins', spr: 'cap_reaver', f: 'corvane', acts: [1, 2], vis: 190, twin: true, taunt: 'Hook takes the wings. Halter takes the rest.',
    turrets: [], phases: [['charge', 'aimedStream', 'fan'], ['charge', 'aimed3', 'homing']] },
  ironwake: { name: 'Ironwake', sub: 'War-train of the salt roads', spr: 'serpent_head', f: 'corvane', acts: [1, 2], vis: 120, serpent: 7, taunt: 'Forty cars of iron, and every one has a gun.',
    turrets: [], phases: [['aimed3', 'fan'], ['aimedStream', 'ring', 'aimed3']] },
  ossuary: { name: 'Ossuary Galleon', sub: 'Ashguard deserters, praying as they fire', spr: 'cap_ossuary', f: 'ashguard', acts: [2], vis: 320, taunt: 'They nail the dead to the hull. It is meant as an honour.',
    turrets: [[-62, 40], [62, 40]], phases: [['broadside', 'sweepLaser', 'summon'], ['curtain', 'sweepLaser', 'homing', 'ring2']] },
  heliarch: { name: 'The Heliarch', sub: 'Mirror-ship of the Ashguard', spr: 'cap_heliarch', f: 'ashguard', acts: [2], vis: 290, petals: true, taunt: 'When the mirrors close, hold your fire. It gives back what it is given.',
    turrets: [], phases: [['cross', 'petals', 'fan'], ['cross', 'starburst', 'petals', 'aimedStream']] },
  pyresaint: { name: 'Pyre-Saint Ordane', sub: 'Ram of the Ninth Legion', spr: 'cap_pyresaint', f: 'ashguard', acts: [2], vis: 280, taunt: 'BURN CLEAN, HERETIC. BURN CLEAN.',
    turrets: [], phases: [['charge', 'fan', 'charge', 'lob'], ['charge', 'charge', 'starburst', 'aimed3']] },
  paladin: { name: 'Paladin of the Ninth Sun', sub: 'Imperial wall-ship', spr: 'cap_paladin', f: 'throne', acts: [2, 3], vis: 320, taunt: 'No shot has ever passed the wall. None has ever had to go round.',
    walls: true, turrets: [], phases: [['pulse', 'broadside', 'aimed3'], ['curtain', 'pulse', 'homing', 'cross']] },
  choir: { name: 'The Unmade Choir', sub: 'Something wearing a ship', spr: 'cap_choir', f: 'riftborn', acts: [3], vis: 310, taunt: 'It is singing your name. It has always been singing your name.',
    turrets: [[-60, 10], [56, 34]], phases: [['spiral', 'homing', 'summon'], ['doubleSpiral', 'orbit', 'ring2', 'homing']] },
  cantor: { name: 'The Deep Cantor', sub: 'Gravity engine, no crew', spr: 'cap_cantor', f: 'lattice', acts: [3], vis: 280, taunt: 'Down is a matter of opinion. It has a very strong opinion.',
    gravity: true, turrets: [], phases: [['orbit', 'pulse', 'petals'], ['orbit', 'spiral', 'pulse', 'starburst']] },
  loom: { name: 'The Loom', sub: 'Weaver of the Lattice', spr: 'cap_loom', f: 'lattice', acts: [3], vis: 310, taunt: 'Eight hands. One pattern. You are the loose thread.',
    turrets: [[-78, 6], [78, 6]], phases: [['web', 'aimed3', 'lattice'], ['web', 'petals', 'web', 'ring2']] },
  hunter: { name: 'The Carrion Crown', sub: 'Iskarre, Bounty-Reaver', spr: 'cap_hunter', f: 'throne', acts: [], vis: 270, pilot: 'hunter', nimble: true, taunt: 'Nothing personal, Vantaris. That is the whole point of me.',
    turrets: [], phases: [['aimed3', 'charge', 'homing', 'lasers'], ['starburst', 'charge', 'aimedStream', 'web', 'homing']] },
};
const CAP_HP = [4400, 26000, 98000];
const CAP_ROLE = { elite: 1, arena: 1, bounty: 1.3, warden: 1.8, hunter: 1.5 };
const capHp = (role) => { const b = C.battle; return CAP_HP[b.act - 1] * (CAP_ROLE[role] || 1) * (1 + 0.04 * b.row) * (0.5 + 0.5 * diff().hp) * threat() * (cond('ironlaw') ? 1.15 : 1); };
const capPool = (act) => Object.keys(CAPTAINS).filter((k) => CAPTAINS[k].acts.includes(act));

function spawnCaptain(id, role) {
  const D = CAPTAINS[id], b = C.battle, two = D.twin;
  const make = (sx, hp) => {
    const e = spawnEnemy('heavy', D.f, { mode: 'path', delay: 0.4, p0: { x: sx, y: -200 }, p1: { x: sx, y: 40 }, p2: { x: sx, y: 150 }, slot: { x: sx, y: 190 } });
    Object.assign(e, { cap: id, elite: true, champ: null, role, spr: D.spr, vis: D.vis, size: D.vis * 0.62, r: D.vis * 0.27, hp, maxHp: hp, armor: 0.15, xp: 42, salt: 24, name: D.name, sub: D.sub, pilot: D.pilot, taunt: D.taunt, phase: 1, pattern: 0, patT: 1.4, spin: 0, homeX: sx });
    e.shieldHp = e.shieldMax = role === 'elite' ? hp * 0.12 : hp * 0.2;
    return e;
  };
  const hp = capHp(role) * (D.serpent ? 0.72 : 1), e = make(two ? W * 0.3 : W / 2, two ? hp * 0.56 : hp);
  if (two) { const m = make(W * 0.7, hp * 0.56); e.mate = m; m.mate = e; m.delay = 0.9; m.pattern = 1; m.xp = e.xp = 24; }
  for (const [ox, oy] of D.turrets) addPart(e, { ox, oy, spr: 'turret_' + (D.f === 'riftborn' ? 'lattice' : D.f === 'throne' ? 'ashguard' : D.f), vis: 54, hp: hp * 0.07, gun: 'aim' });
  e.walls = !!D.walls; if (D.walls) for (const ox of [-92, 0, 92]) addPart(e, { ox, oy: 92, spr: 'node_shield', vis: 74, hp: hp * 0.09, wall: true });
  if (D.serpent) {
    e.serpent = true; e.trail = []; e.r = 40; e.armor = 0.05;
    for (let i = 0; i < D.serpent; i++) { const s = addPart(e, { ox: 0, oy: 0, spr: i === D.serpent - 1 ? 'serpent_tail' : 'serpent_body', vis: 92, hp: hp * 0.05, gun: i % 2 ? 'side' : null }); s.seg = i + 1; s.r = 30; }
  }
  C.bossRef = e; if (role === 'hunter' && Game.run.hunter) e.hp = e.maxHp * clamp(Game.run.hunter.hp || 1, 0.3, 1);
  UI.bossBanner(e);
  return e;
}
// Parts ride on a host, take their own damage and go first in the hit order. Losing one hurts the host.
function addPart(host, o) {
  const e = spawnEnemy('gunner', host.f, { mode: 'part', delay: host.delay, x: host.x, y: host.y });
  Object.assign(e, { part: true, champ: null, host, ox: o.ox, oy: o.oy, spr: o.spr, vis: o.vis, r: o.vis * 0.42, size: o.vis, hp: o.hp, maxHp: o.hp, wall: o.wall, gun: o.gun, armor: 0, xp: 5, salt: 1, fireT: rand(1.5, 3), rot: 0 });
  C.enemies.splice(C.enemies.indexOf(e), 1); C.enemies.unshift(e);
  return e;
}
function updatePart(e, dt) {
  const h = e.host;
  if (!h || h.dead) { e.sweep = true; e.hp = 0; killEnemy(e); return; }
  if (e.seg) {
    const tr = h.trail, k = tr[Math.min(tr.length - 1, e.seg * 11)];
    if (k) { const n = tr[Math.max(0, e.seg * 11 - 5)] || k; e.x = k.x; e.y = k.y; e.rot = Math.atan2(n.y - k.y, n.x - k.x) - Math.PI / 2; }
  } else { e.x = h.x + e.ox; e.y = h.y + e.oy + (e.wall ? Math.sin(C.t * 1.5 + e.ox) * 5 : 0); if (e.gun === 'aim') e.rot = lerp(e.rot, clamp(aimAt(e) - Math.PI / 2, -1.1, 1.1), 0.06); }
  if (!e.gun || h.mode === 'path' || held(h)) return;
  e.fireT -= dt * gunRate();
  if (e.fireT <= 0 && e.y > 20) {
    e.fireT = 2.5 - 0.25 * C.battle.act + rand(0, 0.7);
    if (e.gun === 'aim') for (let i = 0; i < 3; i++) later(i * 0.1, () => !e.dead && eShoot(e, aimAt(e), 330, 1, 0, 5));
    else { eShoot(e, e.rot, 210, 1, 0, 5); eShoot(e, e.rot + Math.PI, 210, 1, 0, 5); }
  }
}
function partLost(e) {
  const h = e.host; if (!h || h.dead) return;
  h.hp -= h.maxHp * 0.03; h.stun = Math.max(h.stun, 0.7); C.shake = Math.max(C.shake, 9); hitstop(0.06); boom(e.x, e.y, 110); gainSurge(10);
  addText(e.x, e.y - 20, e.seg ? 'CAR DERAILED' : e.wall ? 'WALL BROKEN' : 'GUN DESTROYED', '#ffd36a', 1, true);
  if (h.hp <= 0) killEnemy(h);
}
const held = (e) => e.frozen > 0 || e.stun > 0 || e.stasis > 0;
// Movement for captains; returns true when it moved the ship itself.
function moveCaptain(e, dt) {
  const D = CAPTAINS[e.cap]; if (!D) return false;
  if (e.charge) return moveCharge(e, dt);
  if (e.serpent) {
    e.th = (e.th || 0) + dt * (e.phase > 1 ? 1.15 : 0.85);
    const tx = W / 2 + Math.sin(e.th) * 190, ty = 230 + Math.sin(e.th * 1.7) * 130, px = e.x, py = e.y;
    e.x = lerp(e.x, tx, 0.09); e.y = lerp(e.y, ty, 0.09); e.rot = Math.atan2(e.y - py, e.x - px) - Math.PI / 2;
    e.trail.unshift({ x: e.x, y: e.y }); if (e.trail.length > 110) e.trail.length = 110;
    return true;
  }
  if (D.nimble) { // a duellist: sidesteps, repositions, never sits still
    e.dashT = (e.dashT || 1) - dt; if (e.dashT <= 0) { e.dashT = rand(0.9, 1.9); e.tx = clamp(P.x + pick([-1, 1]) * rand(40, 190), 90, W - 90); e.ty = rand(120, 290); }
    e.x += ((e.tx ?? W / 2) - e.x) * Math.min(1, dt * 3.4); e.y += ((e.ty ?? 190) - e.y) * Math.min(1, dt * 3.4); e.rot = clamp(((e.tx ?? e.x) - e.x) * -0.002, -0.3, 0.3);
    return true;
  }
  if (D.twin) { const s = e.homeX < W / 2 ? 1 : -1; e.x = lerp(e.x, W / 2 - s * (120 + 70 * Math.sin(C.t * 0.8)) * (e.mate && !e.mate.dead ? 1 : Math.sin(C.t * 0.7)), 0.05); e.y = lerp(e.y, 185 + s * 50 * Math.sin(C.t * 0.9), 0.05); return true; }
  if (D.petals) { e.shutT = (e.shutT ?? 6) - dt; if (e.shutT <= 0) { e.shut = !e.shut; e.shutT = e.shut ? 2.6 : 6.5; if (e.shut) { ring(e.x, e.y, 150, '#ffe28a', true); UI.toast('The mirrors close', '#ffe28a'); } else runPattern(e, 'starburst', C.battle.act); } }
  if (D.gravity) { const d = Math.sqrt(dist2(e, P)) || 1, k = (e.phase > 1 ? 62 : 40) * dt; P.x = clamp(P.x + (e.x - P.x) / d * k, 24, W - 24); P.y = clamp(P.y + (e.y - P.y) / d * k, 120, H - 40); }
  return false;
}
function moveCharge(e, dt) {
  const c = e.charge; c.t += dt;
  if (c.t < c.warn) { e.x += (c.x - e.x) * dt * 5; e.y -= 26 * dt; return true; }
  if (!c.back) {
    if (!c.go) { c.go = true; Audio2.play('warp', 0.7, 0.6); C.shake = 8; }
    e.y += 980 * dt; if (Math.random() < 0.7) spark(e.x + rand(-40, 40), e.y - 70, '#ff9b3a', 2);
    if (c.t - (c.wake || 0) > 0.1) { c.wake = c.t; eShoot(e, 0, 120, 1, 0, 6); eShoot(e, Math.PI, 120, 1, 0, 6); }
    if (e.y > H + 150) { c.back = true; e.y = -180; }
    return true;
  }
  e.y += (190 - e.y) * dt * 2.6; if (e.y > 160) e.charge = null;
  return true;
}
// Damage rules for captains: mirrors reflect, walls guard, hunters flee.
// Adaptive plating: damage beyond a pace that would end the fight too soon is mostly absorbed, so no build skips a boss.
const PACE = { boss: 46, warden: 30, hunter: 26, bounty: 25, arena: 18, elite: 19 };
function plating(e, dmg) {
  const cap = e.maxHp / (e.boss ? PACE.boss : PACE[e.role] || 18), dt = C.t - (e.plT ?? C.t); e.plT = C.t;
  e.plB = Math.max(0, (e.plB || 0) - dt * cap); const room = Math.max(0, cap * 1.6 - e.plB), full = Math.min(dmg, room), out = full + (dmg - full) * 0.12;
  e.plB += full; return out;
}
function captainDamage(e, dmg) { return plating(e, guardedDamage(e, dmg)); }
function guardedDamage(e, dmg) {
  if (e.shut) { if (Math.random() < 0.10) shot(e, aimAt(e) + rand(-0.4, 0.4), 300, { r: 5 }); return dmg * 0.12; }
  if (e.walls && C.enemies.some((o) => o.wall && o.host === e && !o.dead)) return dmg * 0.45;
  return dmg;
}
function captainDeath(e) {
  if (e.mate && !e.mate.dead) { C.bossRef = e.mate; e.mate.enraged = true; e.mate.phase = 2; UI.toast('The other twin goes mad with grief', '#ff5a4a'); return true; }
  return false;
}

// ---------- Pattern library ----------
// shot(): one bullet with optional behaviour. ac = speed change per second, turn = rad/s, hold = wait then fly at the player,
// split = burst after s seconds, orbit = circles its owner before release.
function shot(e, ang, spd, o = {}) {
  if (e.turned > 0 || e.noFireT > 0 || C.eb.length > 420) return null;
  const F = FACTION[e.f], b = C.battle, d = diff();
  const s = spd * F.bspd * d.bspd * (hasMod('swift') ? 1.2 : 1) * (1 - P.S.bulletSlow) * (P.S.flags.winterwrit ? 0.7 : 1) * (0.92 + 0.1 * b.act);
  const q = { x: o.x ?? e.x, y: o.y ?? e.y + (o.x == null ? e.r * 0.5 : 0), vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r: o.r || 5, f: e.f, color: F.bullet, dmg: (6 + 4.5 * b.act) * d.dmg, life: 8, sp: s };
  if (o.ac) q.ac = o.ac; if (o.turn) q.turn = o.turn; if (o.hold) q.hold = o.hold; if (o.split) q.split = o.split; if (o.orbit) q.orbit = o.orbit;
  C.eb.push(q); return q;
}
function bulletStep(b, dt) {
  if (b.orbit) { const o = b.orbit; o.t -= dt; o.a += o.w * dt; o.R = Math.min(o.max, o.R + 130 * dt); if (o.host.dead) { b.dead = true; return; } b.x = o.host.x + Math.cos(o.a) * o.R; b.y = o.host.y + Math.sin(o.a) * o.R; if (o.t <= 0) { const a = o.aim ? Math.atan2(P.y - b.y, P.x - b.x) : o.a; b.vx = Math.cos(a) * b.sp; b.vy = Math.sin(a) * b.sp; b.orbit = null; } return; }
  if (b.hold > 0) { b.hold -= dt; b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt); if (b.hold <= 0) { const a = Math.atan2(P.y - b.y, P.x - b.x); b.vx = Math.cos(a) * b.sp * 1.25; b.vy = Math.sin(a) * b.sp * 1.25; } }
  if (b.ac) { const k = 1 + b.ac * dt; b.vx *= k; b.vy *= k; }
  if (b.turn) { const c = Math.cos(b.turn * dt), s = Math.sin(b.turn * dt), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; }
  if (b.split) { b.split.t -= dt; if (b.split.t <= 0) { b.dead = true; const n = b.split.n, a0 = Math.random() * TAU; ring(b.x, b.y, 34, b.color); for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; C.eb.push({ x: b.x, y: b.y, vx: Math.cos(a) * b.sp * 0.8, vy: Math.sin(a) * b.sp * 0.8, r: 4.5, f: b.f, color: b.color, dmg: b.dmg, life: 7, sp: b.sp }); } } }
}
function rayHits(z) { const dx = P.x - z.x, dy = P.y - z.y, c = Math.cos(z.ang), s = Math.sin(z.ang), al = dx * c + dy * s; return al > 0 && Math.abs(dx * s - dy * c) < z.w / 2 + 6; }
function rayStep(z, dt) {
  if (z.src) { if (z.src.dead || held(z.src)) { z.t = 0; return; } z.x = z.src.x; z.y = z.src.y + (z.oy || 0); }
  if (z.warn > 0 && z.track && z.warn > 0.35) { let d = Math.atan2(P.y - z.y, P.x - z.x) - z.ang; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; z.ang += clamp(d, -z.track * dt, z.track * dt); }
  if (z.warn > 0) { z.warn -= dt; if (z.warn <= 0) { Audio2.play('zap', 0.5, 0.7, 0.06); C.shake = Math.max(C.shake, 5); } } else { z.ang += (z.rotv || 0) * dt; if (P.inv <= 0 && rayHits(z)) hurtPlayer((9 + 5 * C.battle.act) * diff().dmg); }
}
const ray = (o) => { const z = Object.assign({ kind: 'ray', w: 20, warn: 0.9, t: 1.6 }, o); C.zones.push(z); return z; };
const PATTERNS = {
  broadside(e, act) { for (let k = 0; k < 4; k++) later(k * 0.2, () => { if (e.dead) return; for (const s of [-1, 1]) for (let i = 0; i < 4 + act; i++) shot(e, Math.PI / 2 + s * (0.16 + i * 0.17) + (k % 2) * 0.08, 250, { x: e.x + s * (20 + i * 16), y: e.y + 26, r: 6 }); }); return 1.9; },
  curtain(e, act) { // a falling wall with one door
    const n = 15, gap = clamp(Math.round((P.x + rand(-130, 130)) / (W / n)), 1, n - 2);
    for (let k = 0; k < 2 + (act > 1 ? 1 : 0); k++) later(k * 0.75, () => { if (e.dead) return; const g = clamp(gap + (k % 2 ? 3 : 0) * (gap > n / 2 ? -1 : 1), 1, n - 2); for (let i = 0; i < n; i++) if (Math.abs(i - g) > 1) shot(e, Math.PI / 2, 195, { x: (i + 0.5) * W / n, y: -10, r: 6 }); }); return 2.6; },
  petals(e, act) { const m = 5 + act; for (let k = 0; k < 7; k++) later(k * 0.13, () => { if (e.dead) return; for (let i = 0; i < m; i++) { const a = i * TAU / m + e.spin; shot(e, a + k * 0.07, 170 + k * 12, { turn: 0.5, r: 5 }); shot(e, a - k * 0.07, 170 + k * 12, { turn: -0.5, r: 5 }); } }); return 2.3; },
  cross(e) { const dir = Math.random() < 0.5 ? 1 : -1, a0 = rand(0, 1.5); for (let i = 0; i < 4; i++) ray({ src: e, x: e.x, y: e.y, ang: a0 + i * TAU / 4, w: 20, warn: 1.1, t: 4.3, rotv: 0.42 * dir }); return 3.9; },
  starburst(e, act) { for (let i = 0; i < 3 + act; i++) shot(e, aimAt(e) + (i - (2 + act) / 2) * 0.36, 210, { r: 9, split: { t: rand(0.8, 1.15), n: 8 + act } }); return 1.8; },
  orbit(e, act) { const n = 12 + 4 * act; for (let i = 0; i < n; i++) shot(e, 0, 260, { r: 6, orbit: { host: e, a: i * TAU / n, R: 20, max: i % 2 ? 128 : 92, w: i % 2 ? 1.7 : -1.7, t: 1.6 + (i % 4) * 0.28, aim: i % 2 === 0 } }); return 2.9; },
  pulse(e, act) { for (let k = 0; k < 3; k++) later(k * 0.55, () => { if (e.dead) return; const g = aimAt(e) + (k - 1) * 0.55 * (e.pattern % 2 ? 1 : -1), n = 34; for (let i = 0; i < n; i++) { const a = i * TAU / n; let d = Math.abs(a - g) % TAU; if (d > Math.PI) d = TAU - d; if (d > 0.27) shot(e, a, 185 + 8 * act, { r: 6 }); } }); return 2.5; },
  lob(e, act) { for (let i = 0; i < 3 + act; i++) { const x = i ? clamp(P.x + rand(-170, 170), 40, W - 40) : P.x, y = i ? clamp(P.y + rand(-170, 70), 300, H - 60) : P.y; C.zones.push({ kind: 'lob', x, y, sx: e.x, sy: e.y + 30, r: 58, warn: 1.15 + i * 0.13, w0: 1.15 + i * 0.13, t: 3.4 + i * 0.13, src: e }); } return 2.1; },
  charge(e) { if (e.charge) return 0.5; const x = clamp(P.x, 80, W - 80); e.charge = { t: 0, warn: 0.95, x }; C.zones.push({ kind: 'lane', x, w: e.vis * 0.44, warn: 0.95, t: 0.95 }); return 3; },
  homing(e, act) { for (let i = 0; i < 2 + act; i++) later(i * 0.18, () => { if (e.dead) return; const m = spawnEnemy('missile', e.f, { mode: 'homing', delay: 0, x: e.x + (i % 2 ? 40 : -40), y: e.y + 10 }); m.vx = i % 2 ? 190 : -190; m.vy = 40; }); return 1.9; },
  web(e, act) { const n = 3 + act; for (let i = 0; i < n; i++) { const left = i % 2 === 0, y = rand(180, H - 300), tx = clamp(P.x + rand(-90, 90), 60, W - 60), ty = clamp(P.y + rand(-80, 80), 320, H - 40); ray({ x: left ? -10 : W + 10, y, ang: Math.atan2(ty - y, tx - (left ? -10 : W + 10)), w: 13, warn: 1.05 + i * 0.12, t: 1.9 + i * 0.12 }); } return 2.2; },
  mines(e, act) { for (let i = 0; i < 4 + act; i++) spawnMine(rand(40, W - 40), e.y + rand(-10, 40), rand(60, 105)); return 1.4; },
  rain(e, act) { for (let i = 0; i < 26 + 6 * act; i++) later(i * 0.06, () => !e.dead && shot(e, Math.PI / 2 + rand(-0.12, 0.12), rand(180, 270), { x: rand(10, W - 10), y: -8, r: 5 })); return 2.3; },
};

// ---------- Specialists ----------
Object.assign(ETYPE, {
  lancer: { hp: 44, size: 58, armor: 0.05, xp: 5, salt: 0.9, speed: 0.8, fire: 3.6, style: 1, spec: true },
  warder: { hp: 62, size: 60, armor: 0.1, xp: 6, salt: 1, speed: 0.8, fire: 2.6, style: 2, spec: true },
  sapper: { hp: 48, size: 56, armor: 0.05, xp: 5, salt: 0.9, speed: 1, fire: 2.7, style: 2, spec: true },
  ram: { hp: 75, size: 60, armor: 0.3, xp: 6, salt: 1, speed: 1, fire: 3.4, style: 0, spec: true },
  brood: { hp: 105, size: 68, armor: 0, xp: 7, salt: 1.2, speed: 0.7, fire: 3.6, style: 2, spec: true },
  missile: { hp: 9, size: 26, armor: 0, xp: 0.3, salt: 0, speed: 1, fire: 99, style: 0 },
});
// Fire behaviour of a specialist in formation. Returns true when handled.
function specialistFire(e) {
  const act = C.battle.act;
  switch (e.type) {
    case 'lancer': ray({ src: e, x: e.x, y: e.y, oy: 20, ang: aimAt(e), w: 12, warn: 1.25, t: 1.75, track: 1.5 }); return true;
    case 'warder': { let n = 0; for (const o of C.enemies) if (o !== e && !o.dead && !o.part && !o.elite && o.delay <= 0 && o.shieldHp <= 0 && dist2(o, e) < 190 * 190 && n < 4) { n++; o.shieldHp = o.shieldMax = Math.max(o.maxHp * 0.6, 8); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.18, color: '#ffd36a' }); } if (!n) eShoot(e, aimAt(e), 240, 3, 0.4); return true; }
    case 'sapper': spawnMine(e.x, e.y + 20, rand(70, 110)); if (act > 1) spawnMine(e.x + rand(-60, 60), e.y, rand(60, 100)); return true;
    case 'ram': e.mode = 'ram'; e.rm = { t: 0, x: P.x }; C.zones.push({ kind: 'lane', x: P.x, w: 46, warn: 0.8, t: 0.8, src: e }); return true;
    case 'brood': for (let i = 0; i < 6 + act; i++) shot(e, Math.PI / 2 + rand(-0.9, 0.9), rand(110, 180), { r: 6, hold: rand(0.7, 1.3) }); return true;
  }
  return false;
}
function moveSpecial(e, dt) {
  if (e.mode === 'ram') {
    const m = e.rm; m.t += dt;
    if (m.t < 0.8) { e.x += (m.x - e.x) * dt * 7; e.y -= 30 * dt; } else { e.y += 860 * dt; if (Math.random() < 0.5) spark(e.x, e.y - 24, '#ff9b3a', 1); }
    if (e.y > H + 60) { e.y = -50; e.x = e.slot ? e.slot.x : rand(60, W - 60); if (e.slot) { e.mode = 'path'; e.pt = 0.55; e.p0 = { x: e.x, y: -50 }; e.p1 = { x: e.x, y: -20 }; e.p2 = { x: e.slot.x, y: e.slot.y - 60 }; } else { e.rm = { t: 0, x: P.x }; e.y = 60; } }
    return true;
  }
  if (e.mode === 'homing') {
    e.age2 = (e.age2 || 0) + dt; const a = Math.atan2(P.y - e.y, P.x - e.x), sp = Math.min(330, 150 + e.age2 * 120);
    const k = e.age2 > 3.4 ? 0 : 3.2; e.vx += (Math.cos(a) * sp - e.vx) * dt * k; e.vy += (Math.sin(a) * sp - e.vy) * dt * k; e.x += e.vx * dt; e.y += e.vy * dt; e.ang = Math.atan2(e.vy, e.vx);
    if (Math.random() < 0.4) C.fx.push({ k: 'p', x: e.x, y: e.y, vx: 0, vy: 0, t: 0.25, t0: 0.25, color: '#ff9b3a', r: 3 });
    if (e.age2 > 6 || e.y > H + 40 || e.x < -60 || e.x > W + 60) { e.sweep = true; e.hp = 0; killEnemy(e); }
    return true;
  }
  return false;
}
function broodBurst(e) { for (let i = 0; i < 3 + C.battle.act; i++) { const d = spawnEnemy('diver', e.f, { mode: 'swarm', delay: 0.05 + i * 0.06, x: e.x + rand(-26, 26), y: e.y + rand(-20, 20) }); d.xp = 0.6; d.salt = 0; } }

// ---------- Mines: they hurt everyone ----------
function spawnMine(x, y, vy) { if (C.zones.filter((z) => z.kind === 'emine').length > 26) return; C.zones.push({ kind: 'emine', x, y, vy, r: 15, hp: 26 * (1 + 0.9 * (C.battle.act - 1)), t: 20, spin: rand(0, 6) }); }
function mineBlow(z) {
  if (z.t <= 0) return; z.t = 0; const R = 92; boom(z.x, z.y, 84); ring(z.x, z.y, R, '#ffb84a');
  for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, z) < (R + e.r) ** 2) hitEnemy(e, 60 * act3() * (e.elite || e.boss ? 2 : 1), { src: 'react', color: '#ffb84a' });
  if (dist2(P, z) < (R * 0.72) ** 2) hurtPlayer((9 + 4 * C.battle.act) * diff().dmg);
  for (const o of C.zones) if (o.kind === 'emine' && o !== z && o.t > 0 && dist2(o, z) < R * R) later(0.12, () => mineBlow(o));
}
function mineStep(z) {
  if (z.y > H + 40) { z.t = 0; return; }
  if (P.inv <= 0 && dist2(P, z) < 30 * 30) return mineBlow(z);
  for (const b of C.pb) if (!b.dead && b.kind !== 'wave' && b.kind !== 'orb' && dist2(b, z) < (z.r + b.r + 4) ** 2) { z.hp -= b.dmg; b.dead = true; spark(b.x, b.y, '#ffb84a', 2); if (z.hp <= 0) return mineBlow(z); }
  if (C.beamOn && C.beams && Math.abs(P.x - z.x) < 20 && z.y < P.y) { z.hp -= 2 * pDmg(); if (z.hp <= 0) mineBlow(z); }
}

// ---------- Extra waves ----------
const SPEC_BY_ACT = { 1: ['lancer', 'ram', 'sapper'], 2: ['lancer', 'ram', 'sapper', 'warder', 'brood'], 3: ['lancer', 'ram', 'sapper', 'warder', 'brood'] };
function specWave(w) { // returns true when handled
  const b = C.battle, f = w.f, act = b.act;
  const line = (type, n, y, d0 = 0) => { for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * Math.min(120, 440 / n), left = i < n / 2; spawnEnemy(type, f, { mode: 'path', delay: d0 + i * 0.14, p0: { x: left ? -50 : W + 50, y: 120 }, p1: { x: left ? 160 : W - 160, y: 420 }, p2: { x, y: 260 }, slot: { x, y } }); } };
  switch (w.type) {
    case 'lancers': line('lancer', 2 + act, 120); line('fighter', 7, 200, 0.6); return true;
    case 'rams': line('ram', 2 + act, 130); line('gunner', 5, 215, 0.5); return true;
    case 'warded': line('warder', 2, 115); line('gunner', 6, 180, 0.4); line('fighter', 7, 245, 0.8); return true;
    case 'sappers': line('sapper', 2 + act, 120); line('diver', 8, 200, 0.5); return true;
    case 'brood': line('brood', 1 + act, 135); line('fighter', 6, 225, 0.5); return true;
    case 'flank': for (let i = 0; i < 12 + 3 * act; i++) { const l = i % 2, y = 170 + (i % 6) * 34; spawnEnemy(i % 5 === 4 ? 'ram' : 'fighter', f, { mode: 'path', delay: i * 0.13, p0: { x: l ? -50 : W + 50, y: H * 0.62 }, p1: { x: l ? W * 0.7 : W * 0.3, y: H * 0.45 }, p2: { x: l ? W * 0.8 : W * 0.2, y: 300 }, slot: { x: l ? 60 + (i % 6) * 28 : W - 60 - (i % 6) * 28, y } }); } return true;
    case 'escort': spawnEnemy('heavy', f, { mode: 'path', delay: 0, p0: { x: W / 2, y: -90 }, p1: { x: W / 2, y: 60 }, p2: { x: W / 2, y: 130 }, slot: { x: W / 2, y: 140 } }); for (let i = 0; i < 2 + act; i++) line(pick(SPEC_BY_ACT[act]), 1, 210 + i * 8, 0.4 + i * 0.4); line('gunner', 6, 250, 0.7); return true;
  }
  return false;
}

// ---------- The hunter on the map ----------
function hunterStep() {
  const run = Game.run, h = run.hunter; if (!h) return;
  const pos = run.map.nodes[run.pos]; if (!pos) return;
  if (!h.awake) { if (run.nodesDone >= (cond('warpath') ? 0 : 3)) { h.awake = true; h.node = null; UI.toast('A hunter has your scent', '#ff5a4a'); } else return; }
  if (h.lost > 0) { h.lost--; h.node = null; return; }
  // She waits somewhere ahead, leaning towards the roads you can still take.
  const reach = new Set(); const walk = (id, d) => { if (d > 3) return; for (const n of run.map.nodes[id].next) { if (!reach.has(n)) { reach.add(n); walk(n, d + 1); } } }; walk(run.pos, 1);
  const c = run.map.nodes.filter((n) => n.row > pos.row && n.row <= pos.row + 3 && !['boss', 'warden', 'haven'].includes(n.type));
  if (!c.length) { h.node = null; return; }
  const near = c.filter((n) => reach.has(n.id) && n.row === pos.row + 2), any = c.filter((n) => reach.has(n.id));
  h.node = pick(Math.random() < 0.6 && near.length ? near : any.length ? any : c).id;
  // never block the only road
  const nxt = pos.next; if (nxt.length === 1 && nxt[0] === h.node) { const alt = c.filter((n) => n.id !== h.node); h.node = alt.length ? pick(alt).id : null; }
}
function hunterFight(n) {
  const run = Game.run, first = !run.hunterMet; run.hunterMet = true;
  const go = () => Game.battle({ act: run.act, row: n.row, kind: 'elite', faction: 'throne', stage: 'hunter', place: 'hunter' });
  if (first) return Game.dialogue([{ who: 'hunter', text: 'Vantaris. You fly like your father: straight at things. It got him killed.' }, { who: 'seren', text: 'Who is paying you?' }, { who: 'hunter', text: 'Everyone, at this point. Shields up. I would like this to be worth the invoice.' }], go, { music: 'urgent' });
  Game.dialogue([{ who: 'hunter', text: pick(['Miss me? I had to buy a new wing.', 'You again. Good. I was starting to feel unprofessional.', 'Last time was a consultation. This is the work.']) }], go, { music: 'urgent' });
}

// ---------- Places ----------
function arena(n, done) {
  const run = Game.run, A = run.arena = run.arena && run.arena.node === n.id ? run.arena : { node: n.id, round: 0, purse: 0 };
  const next = [30, 70, 150][A.round] || 0, names = ['a pack of champions', 'a captain in chains', 'a captain and their crew'];
  const opts = [];
  if (A.round < 3) opts.push({ text: A.round ? 'Again' : 'Enter the ring', hint: 'Round ' + (A.round + 1) + ': ' + names[A.round] + '. Raises the purse by ◆ ' + next + (A.round === 2 ? ' and a Legendary.' : A.round === 1 ? ' and an Epic.' : '.'), odds: 'Lose, and the crowd keeps everything. Including you.', color: '#ff5a4a', go: () => Game.battle({ act: run.act, row: n.row + A.round, kind: 'battle', faction: STORY.acts[run.act - 1].enemyFaction, stage: 'arena', round: A.round, place: 'arena', mods: ['champions'] }) });
  opts.push({ text: A.round ? 'Take the purse: ◆ ' + A.purse : 'Watch from the stands', hint: A.round >= 3 ? 'And a Legendary relic.' : A.round === 2 ? 'And an Epic prize.' : A.round ? '' : 'Bet on someone else. ◆ 10.', color: '#ffd36a', go: () => { P.salt += A.round ? A.purse : 10; const r = A.round; run.arena = null; if (r >= 3) return vaultPrize(done); if (r === 2) return UI.draft('The Crowd Roars', 'They throw flowers, and one good thing.', Player.draft(P, 3, 'epic'), done, { skipSalt: 25 }); done(); } });
  placePanel('The Salt Ring', A.round ? 'The crowd is on its feet. The purse stands at ◆ ' + A.purse + '.' : 'An arena in the ribs of a dead leviathan-ship. Ten thousand pilgrims, one door.', 'arena', opts, done);
}
function observatory(n, done) {
  const run = Game.run, veiled = run.map.nodes.filter((m) => m.veiled).length;
  placePanel('The Blind Observatory', 'The astronomers put out their eyes so they would not be distracted. They have been expecting you.', 'observatory', [
    { text: 'Ask for the chart', hint: veiled ? 'Reveal every unknown place in the sector, and + ◆ 20.' : 'The sector is already known. They give you ◆ 40 instead.', color: '#e2cda0', go: () => { for (const m of run.map.nodes) m.veiled = false; P.salt += veiled ? 20 : 40; done(); } },
    { text: 'Ask for a fold', hint: '+2 Folds. Each lets you jump to a place your routes do not reach.', color: '#3fb4e6', go: () => { run.folds = (run.folds || 0) + 2; UI.toast('+2 Folds', '#3fb4e6'); done(); } },
    { text: 'Ask them to lie', hint: 'They send the hunter elsewhere for four jumps.', dis: !(run.hunter && run.hunter.awake), color: '#ff5a4a', go: () => { run.hunter.lost = 4; run.hunter.node = null; done(); } },
    { text: 'Ask what they see', hint: 'Gain a level.', color: '#c79bff', go: () => { P.level++; Game.pendingLevels++; Game.flushLevels(done); } },
  ], done);
}
