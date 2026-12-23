// TURNS: halfway through a battle the situation changes. A turn is a small job with a clock: do it and the field pays you.
// C.turn = { id, t, end, p (0..1), ... }. Waves wait while a turn is running.
const TURNS = {
  drop: { name: 'Supply drop', hint: 'Shoot the crates before they fall past.', time: 12, start(T) {
    T.n = 4; T.got = 0; for (let i = 0; i < T.n; i++) later(0.4 + i * 1.5, () => { const e = spawnEnemy('heavy', C.battle.faction, { mode: 'turn', delay: 0, x: 70 + Math.random() * (W - 140), y: -40 }); Object.assign(e, { spr: 'pk_boon', vis: 66, size: 54, r: 27, champ: null, xp: 0, salt: 0, armor: 0, crate: true, vy: 78 + 8 * C.battle.act, vx: rand(-26, 26), hp: scaleHp(46), noGun: true }); e.maxHp = e.hp; }); },
    step(T) { T.p = T.got / T.n; if (T.got >= T.n) return 'won'; if (T.t > 5 && !C.enemies.some((e) => e.crate)) return T.got >= 2 ? 'won' : 'lost'; }, reward: 'boon' },
  ace: { name: 'Enemy ace', hint: 'Bring them down before they slip away.', time: 20, start(T) {
    const e = spawnEnemy('gunner', C.battle.faction, { mode: 'turn', delay: 0.4, x: W / 2, y: -60 }); Object.assign(e, { spr: 'e_' + C.battle.faction + '_fighter', vis: 118, size: 84, r: 38, champ: pick(['swift', 'mirrored', 'burning']), xp: 14, salt: 6, hp: scaleHp(430), ace: true, armor: 0.1, tx: W / 2, ty: 220, dash: 0 }); e.maxHp = e.hp; T.e = e; },
    step(T) { T.p = 1 - Math.max(0, T.e.hp) / T.e.maxHp; if (T.e.dead) return 'won'; if (T.t > T.end - 0.1) { T.e.y -= 600; T.e.dead = true; return 'lost'; } }, reward: 'core' },
  bombers: { name: 'Bombing run', hint: 'Every bomber that gets past you costs hull.', time: 20, start(T) {
    T.n = 4 + C.battle.act; T.through = 0; for (let i = 0; i < T.n; i++) later(0.5 + i * 1.7, () => { const e = spawnEnemy('heavy', C.battle.faction, { mode: 'turn', delay: 0, x: 64 + (i * 173) % (W - 128), y: -60 }); Object.assign(e, { bomber: true, vy: 62 + 6 * C.battle.act, vx: 0, champ: null, xp: 4, hp: scaleHp(80), layT: 1.2 }); e.maxHp = e.hp; }); },
    step(T) { const live = C.enemies.filter((e) => e.bomber).length; T.p = clamp((T.t - 1) / (T.n * 1.7 + 6), 0, 1); if (T.t > T.n * 1.7 + 0.6 && !live) return T.through ? 'lost' : 'won'; }, reward: 'heal' },
  beacon: { name: 'Hold the beacon', hint: 'Stay inside the ring and it calls down fire.', time: 26, start(T) {
    T.x = rand(140, W - 140); T.y = H * 0.55; T.r = 92; T.vx = pick([-1, 1]) * 26; T.k = 0; }, step(T, dt) {
      T.x += T.vx * dt; if (T.x < 110 || T.x > W - 110) T.vx *= -1; T.y = H * 0.55 + Math.sin(T.t * 0.5) * 70; const inside = dist2(P, T) < T.r * T.r; T.k = clamp(T.k + (inside ? 1 : -0.3) * dt, 0, 7); T.inside = inside; T.p = T.k / 7; trickle(T, dt, 1.5);
      if (T.k >= 7) { C.flash = 0.2; C.shake = 14; for (const b of C.eb) b.dead = true; for (let i = 0; i < 10; i++) later(i * 0.09, () => { const e = pick(C.enemies.filter((q) => !q.dead && q.delay <= 0 && q.y > 0)); const x = e ? e.x : rand(60, W - 60), y = e ? e.y : rand(120, H * 0.5); C.bolts.push({ pts: [{ x: x + rand(-50, 50), y: -10 }, { x, y }], t: 0.2, color: '#ffe27a' }); aoe(x, y, 110, 130 * pDmg() * act3(), 'arc'); boom(x, y, 110); }); return 'won'; } }, reward: 'boon' },
  gates: { name: 'Slipstream', hint: 'Fly the gates. Each one charges your Surge.', time: 17, start(T) {
    T.g = []; let x = P.x; for (let i = 0; i < 7; i++) { x = clamp(x + pick([-1, 1]) * rand(90, 220), 70, W - 70); T.g.push({ x, y: -60 - i * 210, r: 50, s: 0 }); } T.got = 0; },
    step(T, dt) { let left = 0; for (const g of T.g) { g.y += 205 * dt; if (!g.s) { if (dist2(g, P) < (g.r + 14) ** 2) { g.s = 1; T.got++; gainSurge(9); C.chainT = Math.max(C.chainT, 3); P.evadeBuff = 2.2; ring(g.x, g.y, 90, '#46c2ee'); SX('play', 'pk_boon', 0.8, 1 + T.got * 0.06); addText(g.x, g.y, T.got + '/7', '#9ad8ff', 1.1, true); } else if (g.y > H + 60) g.s = 2; else left++; } } T.p = T.got / 7; trickle(T, dt, 2.2); if (!left) return T.got >= 5 ? 'won' : 'lost'; }, reward: 'core' },
  ambush: { name: 'Ambush', hint: 'They are coming from behind.', time: 15, start(T) {
    const n = 5 + C.battle.act * 2; T.n = n; for (let i = 0; i < n; i++) { const side = i % 3 === 2 ? 0 : i % 2 ? 1 : -1, at = 1 + i * 0.75; later(at - 0.9, () => { const x = side ? (side < 0 ? 34 : W - 34) : clamp(P.x, 40, W - 40); C.zones.push({ kind: 'lane', x, w: 46, warn: 0.9, t: 0.9 }); later(0.9, () => { const e = spawnEnemy('fighter', C.battle.faction, { mode: 'turn', delay: 0, x, y: H + 50 }); Object.assign(e, { amb: side, vy: -330, vx: 0, champ: null, rot: Math.PI, turnAt: rand(0.55, 0.8) }); }); }); } },
    step(T) { T.p = clamp(T.t / (T.n * 0.75 + 3), 0, 1); if (T.t > T.n * 0.75 + 1.6 && !C.enemies.some((e) => e.amb !== undefined)) return 'won'; }, reward: 'salt' },
  rescue: { name: 'Downed pilot', hint: 'Reach the pod and stay with it.', time: 17, start(T) { T.x = pick([80, W - 80]); T.y = 150; T.vx = T.x < W / 2 ? 24 : -24; T.r = 62; T.k = 0; }, step(T, dt) { T.x += T.vx * dt; T.y += 38 * dt; T.inside = dist2(P, T) < (T.r + 16) ** 2; if (T.inside) { T.k += dt; T.y -= 34 * dt; } T.p = T.k / 3; trickle(T, dt, 1.6); if (T.k >= 3) { addText(T.x, T.y - 30, 'ABOARD', '#8dd6a0', 1.2, true); return 'won'; } if (T.y > H + 40) return 'lost'; }, reward: 'heal' },
  gale: { name: 'Crosswind', hint: 'The wind takes everything. Fly against it.', time: 13, start(T) { T.d = pick([-1, 1]); }, step(T, dt) { const f = Math.sin(clamp(T.t / 13, 0, 1) * Math.PI); if (T.t > 6.5 && !T.flip) { T.flip = 1; T.d *= -1; UI.toast('The wind turns', '#e2cda0'); } C.gale = T.d * f; T.p = T.t / 13; trickle(T, dt, 1.3); if (T.t > 12.6) { C.gale = 0; return 'won'; } }, reward: 'salt' },
};
// A thin stream of raiders keeps a turn honest.
function trickle(T, dt, every) { T.tr = (T.tr ?? 0.6) - dt; if (T.tr > 0 || C.enemies.length > 14) return; T.tr = every / (0.8 + 0.2 * C.battle.act); const left = Math.random() < 0.5; spawnEnemy(Math.random() < 0.45 ? 'diver' : 'fighter', C.battle.faction, { mode: 'swarm', delay: 0, x: left ? rand(30, W * 0.4) : rand(W * 0.6, W - 30), y: -40 }).champ = null; }
function pickTurn(cfg, not = []) { const seen = (Game.run && (Game.run.turns = Game.run.turns || [])) || [], early = cfg.act === 1 && cfg.row < 2, all = Object.keys(TURNS).filter((k) => !not.includes(k) && !(early && ['bombers', 'ambush', 'gale'].includes(k))), fresh = all.filter((k) => !seen.slice(-5).includes(k)), id = pick(fresh.length ? fresh : all); seen.push(id); return id; }
function startTurn(id) { const D = TURNS[id], T = C.turn = { id, t: 0, end: D.time, p: 0 }; D.start(T); addText(W / 2, H * 0.36, D.name, '#ffd36a', 1.7, true); UI.toast(D.hint, '#f3e6c8'); SX('play', 'horn', 0.8); fxEv('turn', { id }); }
function turnUpdate(dt) {
  galeStep(dt); const T = C.turn; if (!T || C.done) return; T.t += dt; const D = TURNS[T.id]; let r = D.step(T, dt); if (!r && T.t > T.end) r = 'lost'; if (r) endTurn(r === 'won');
}
function endTurn(won) {
  const T = C.turn, D = TURNS[T.id]; C.turn = null; C.gale = 0; C.waveT = 0; C.battle.turnsWon = (C.battle.turnsWon || 0) + (won ? 1 : 0); for (const e of C.enemies) if (e.crate || e.bomber) e.dead = true;
  addText(W / 2, H * 0.4, won ? 'Done' : 'Lost', won ? '#8dd6a0' : '#ff7a5a', 1.5, true); fxEv('turnEnd', { won }); if (!won) return; gainSurge(12);
  const at = T.e || (T.x ? T : { x: W / 2, y: H * 0.42 }), drop = (kind, o) => C.pickups.push(Object.assign({ kind, x: clamp(at.x, 40, W - 40), y: clamp(at.y, 100, H - 200), vx: rand(-30, 30), vy: -40, v: 1 }, o));
  if (D.reward === 'boon') drop('boon', { id: pick(Object.keys(BOONS)) }); else if (D.reward === 'core') drop('core'); else if (D.reward === 'heal') { drop('heal'); drop('heal'); } else for (let i = 0; i < 6; i++) drop('salt', { v: 1 + 0.5 * C.battle.act, vx: rand(-130, 130), vy: rand(-90, 30) });
}
// How the turn's own ships fly. Returns true when it moved the ship.
function turnFly(e, dt) {
  if (e.crate) { e.y += e.vy * dt; e.x = clamp(e.x + e.vx * dt, 30, W - 30); e.rot = Math.sin(C.t * 2 + e.id) * 0.3; if (e.y > H + 40) e.dead = true; return true; }
  if (e.bomber) { e.y += e.vy * dt; e.layT -= dt; if (e.layT <= 0 && e.y > 40 && e.y < H * 0.7) { e.layT = 1.9; for (const s of [-1, 0, 1]) shot(e, Math.PI / 2 + s * 0.5, 170, { r: 7 }); } if (e.y > H + 30) { e.dead = true; if (C.turn) C.turn.through++; const d = Math.round(P.S.maxHp * 0.06); P.hp = Math.max(1, P.hp - d); C.shake = 9; addText(P.x, P.y - 40, 'BOMBED -' + d, '#ff7a5a', 1.2, true); } return true; }
  if (e.ace) {
    e.dash -= dt; if (e.dash <= 0) { e.dash = rand(0.7, 1.3); e.tx = clamp(P.x + rand(-170, 170), 60, W - 60); e.ty = rand(110, H * 0.42); e.vol = (e.vol || 0) + 1; const k = e.vol % 3; if (k === 0) for (let i = -2; i <= 2; i++) shot(e, aimAt(e) + i * 0.2, 280, { r: 6 }); else if (k === 1) for (let i = 0; i < 4; i++) later(i * 0.09, () => !e.dead && shot(e, aimAt(e), 370)); else for (let i = 0; i < 12; i++) shot(e, i * TAU / 12, 190, { turn: 0.5 }); }
    e.x += (e.tx - e.x) * Math.min(1, dt * 3.6); e.y += (e.ty - e.y) * Math.min(1, dt * 3.6); e.rot = clamp((e.tx - e.x) * -0.003, -0.4, 0.4); return true;
  }
  if (e.amb !== undefined) { e.age = (e.age || 0) + dt; if (e.age < e.turnAt * 2.2) { e.y += e.vy * dt; e.vy *= Math.pow(0.6, dt); } else { if (!e.shotN) { e.rot = null; } e.shotT = (e.shotT ?? 0) - dt; if (e.shotT <= 0) { e.shotT = 1.3; e.shotN = (e.shotN || 0) + 1; e.tell = 0.25; later(0.25, () => !e.dead && shot(e, aimAt(e), 290)); } e.x = clamp(e.x + (W / 2 - e.x) * 0.25 * dt, 24, W - 24); e.y -= 26 * dt; if (e.y < H * 0.2) e.mode = 'swarm'; } return true; }
  return false;
}
// Wind: pushes the ship, bends every enemy shot
function galeStep(dt) { const g = C.gale; if (!g) return; P.x = clamp(P.x + g * 120 * dt, 24, W - 24); for (const b of C.eb) if (!b.orbit) b.x += g * 70 * dt; for (const p of C.pickups) p.x = clamp(p.x + g * 60 * dt, 10, W - 10); }
