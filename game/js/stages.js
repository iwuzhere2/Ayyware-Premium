// STAGES: the sector map's place types, how each act's map is generated, battle-stage hazards
// (salt storms, debris fields, Veyl rifts, convoys, bounties, vault gauntlets, boss arenas)
// and the non-combat places (derelicts, Choir sanctums, sealed vaults).
// Inspirations: Slay the Spire's branching map and pre-boss rest, FTL's beacons and risky salvage,
// Risk of Rain's shrines of blood and chance, Hades' reward-telegraphed doors.

const T_ = '\uFE0E'; // force text (not emoji) glyphs on iOS
const PLACES = {
  battle: { name: 'Skirmish', color: '#e8b35a', icon: '⚔' + T_, planet: 'rocky', blurb: 'A patrol in the shipping lanes. Salvage and an upgrade.' },
  elite: { name: 'Elite', color: '#ff5a4a', icon: '☠' + T_, planet: 'magma', blurb: 'A named warship. A Rare prize and heavy salvage.' },
  event: { name: 'Encounter', color: '#c79bff', icon: '?', planet: 'oasis', blurb: 'A voice on the comms. Anything can happen.' },
  market: { name: 'Smuggler', color: '#ffd36a', icon: '◆', planet: 'yellowgiant', blurb: 'Gethin Rook sells anything to anyone.' },
  haven: { name: 'Haven', color: '#8dff9a', icon: '✚', planet: 'lush', blurb: 'Rest, forge or train.' },
  storm: { name: 'Salt Storm', color: '#f0b35a', icon: '≋', planet: 'dry', blurb: 'Lightning and blinding sand. Double salt and an Epic prize.' },
  asteroid: { name: 'Debris Field', color: '#b9c2cc', icon: '✦', planet: 'cratered', blurb: 'Drifting rock blocks shots. Break it for salt; a Vault Key glints inside.' },
  derelict: { name: 'Derelict', color: '#7fd8ff', icon: '⌂', planet: 'airless', blurb: 'A dead hulk. Salvage it, if you dare.' },
  bounty: { name: 'Bounty', color: '#ff9b3a', icon: '✠', planet: 'redgiant', blurb: 'A hunted captain. Kill them before they flee: a Legendary prize.' },
  shrine: { name: 'Sanctum', color: '#d6a0ff', icon: '☉', planet: 'bluesun', blurb: 'A Choir shrine. It gives, for a price.' },
  vault: { name: 'Vault', color: '#ffe08a', icon: '⚿', planet: 'yellowsun', blurb: 'Sealed treasure. Open with a key, or survive the gauntlet.' },
  rift: { name: 'Veyl Rift', color: '#9a5cff', icon: '✺', planet: 'bluegiant', blurb: 'Things from the fold. Two prizes; the rift takes 8 max hull.' },
  convoy: { name: 'Convoy', color: '#8ab4ff', icon: '▶', planet: 'icy', blurb: 'Imperial haulers. Each one caught spills salt.' },
  boss: { name: 'Boss', color: '#ff2a2a', icon: '♛', planet: 'redsun', blurb: 'The power that rules this sector.' },
};
const BOSS_PLANET = { 1: 'arid', 2: 'magma', 3: 'greengiant' };

// ---------- Map generation ----------
const MAP_ROWS = 8; // rows 0..7, then the boss
function genActMap(act) {
  const nodes = [], rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const lanes = shuffle([0, 1, 2, 3]).slice(0, r === 0 ? 3 : randi(2, 4)).sort();
    rows.push(lanes.map((lane) => { const n = { id: nodes.length, row: r, lane, type: 'battle', next: [], jx: rand(-14, 14), jy: rand(-8, 8) }; nodes.push(n); return n; }));
  }
  const boss = { id: nodes.length, row: MAP_ROWS, lane: 1.5, type: 'boss', next: [], jx: 0, jy: 0 }; nodes.push(boss);
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const A = rows[r], B = rows[r + 1];
    for (const n of A) {
      const sorted = B.slice().sort((x, y) => Math.abs(x.lane - n.lane) - Math.abs(y.lane - n.lane));
      n.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].lane - n.lane) <= 1 && Math.random() < 0.6) n.next.push(sorted[1].id);
    }
    for (const m of B) if (!A.some((n) => n.next.includes(m.id))) { const near = A.slice().sort((x, y) => Math.abs(x.lane - m.lane) - Math.abs(y.lane - m.lane))[0]; near.next.push(m.id); }
  }
  for (const n of rows[MAP_ROWS - 1]) n.next.push(boss.id);
  for (const n of nodes) n.next = [...new Set(n.next)];
  const parents = (n) => nodes.filter((m) => m.next.includes(n.id));
  const RARE = new Set(['elite', 'bounty', 'vault', 'rift', 'market', 'haven', 'shrine']);
  for (const n of nodes) {
    if (n.type === 'boss') continue;
    if (n.row === 0) { n.type = n.lane === rows[0][1]?.lane ? 'battle' : pick(['battle', 'battle', 'asteroid', 'convoy']); continue; }
    if (n.row === MAP_ROWS - 1) { n.type = 'haven'; continue; }
    const r = n.row;
    const w = [['battle', 26], ['event', 15], ['elite', r >= 2 ? 9 : 0], ['market', r >= 2 ? 7 : 0], ['haven', r >= 3 ? 4 : 0],
      ['storm', act < 3 ? 7 : 3], ['asteroid', 7], ['derelict', 7], ['bounty', r >= 3 ? 5 : 0], ['shrine', r >= 2 ? 6 : 0],
      ['vault', r >= 2 ? 4 : 0], ['rift', r >= 3 ? (act === 1 ? 3 : 6) : 0], ['convoy', 5]];
    // Don't repeat a special place straight after itself (Slay the Spire's rule)
    const ban = new Set(parents(n).map((p) => p.type).filter((t) => RARE.has(t)));
    const ww = w.filter(([k]) => !ban.has(k));
    let t = Math.random() * ww.reduce((a, b) => a + b[1], 0);
    for (const [k, v] of ww) { if ((t -= v) <= 0) { n.type = k; break; } }
  }
  const mid = nodes.filter((n) => n.row >= 2 && n.row <= MAP_ROWS - 2);
  const ensure = (type) => { if (!mid.some((n) => n.type === type)) { const b = mid.filter((n) => n.type === 'battle'); if (b.length) pick(b).type = type; } };
  ensure('market'); ensure('elite'); ensure('bounty'); ensure('vault');
  return { nodes };
}

// ---------- Entering a place ----------
function enterPlace(n, after) {
  const run = Game.run, act = run.act;
  const faction = STORY.acts[act - 1].enemyFaction;
  const fight = (o) => Game.battle(Object.assign({ act, row: n.row, kind: 'battle', faction, place: n.type }, o));
  switch (n.type) {
    case 'storm': return stageIntro(n, () => fight({ stage: 'storm' }));
    case 'asteroid': return stageIntro(n, () => fight({ stage: 'asteroid' }));
    case 'convoy': return stageIntro(n, () => fight({ stage: 'convoy', faction: 'throne' }));
    case 'rift': return stageIntro(n, () => { Game.applyFx({ maxHp: -8 }, () => fight({ stage: 'rift', faction: 'riftborn' })); });
    case 'bounty': return stageIntro(n, () => fight({ stage: 'bounty', kind: 'bounty' }));
    case 'derelict': return derelict(n, after);
    case 'shrine': return shrine(n, after);
    case 'vault': return vault(n, after);
  }
}
function stageIntro(n, go) {
  const P_ = PLACES[n.type];
  UI.banner(P_.name, P_.blurb);
  go();
}

// ---------- Battle stages ----------
// Called from combat.js
function stageWaves(cfg, waves) {
  const f = cfg.faction, act = cfg.act;
  if (cfg.kind === 'boss') return [{ type: 'stream', f }, { boss: act }];
  switch (cfg.stage) {
    case 'bounty': return [{ type: 'grid', f }, { mini: act, f }];
    case 'convoy': return [{ convoy: 3, f }, { convoy: 4, f }, { convoy: 5, f }];
    case 'gauntlet': return [{ type: 'swarm', f }];
    case 'rift': waves.push({ type: 'swarm', f }); return waves;
    case 'asteroid': return waves.slice(0, Math.max(3, waves.length - 1));
  }
  return waves;
}
function stageStart(cfg) {
  C.stageT = 0; C.hazT = 2.5; cfg.escaped = 0; cfg.caught = 0;
  if (cfg.kind === 'boss') cfg.stage = ['bossDesert', 'bossSun', 'bossLattice'][cfg.act - 1];
  if (cfg.stage === 'asteroid') { for (let i = 0; i < 5; i++) spawnRock(rand(40, W - 40), rand(-400, 200)); cfg.keyRock = false; }
  if (cfg.stage === 'gauntlet') { cfg.timer = 35; }
  if (cfg.stage === 'bounty') cfg.timer = null;
}
function spawnRock(x, y, big) {
  const r = big ? rand(34, 44) : rand(16, 34);
  const z = { kind: 'rock', x, y, r, vy: rand(55, 105), vx: rand(-18, 18), rot: rand(0, TAU), spin: rand(-1, 1), hp: r * r * 0.9 * (1 + 0.8 * (C.battle.act - 1)), t: 99, flash: 0, spr: 'pl_' + pick(['cratered', 'barren', 'rocky', 'airless', 'lunar']) };
  if (big && !C.battle.keyRock) { C.battle.keyRock = true; z.key = true; z.hp *= 1.6; }
  C.zones.push(z); return z;
}
// True while a stage must not end yet (the vault gauntlet runs to its timer); queues the next wave.
function stageHold() {
  const b = C.battle;
  if (b.stage !== 'gauntlet' || C.stageT >= b.timer) return false;
  b.waves.push({ type: pick(['grid', 'stream', 'pincer', 'swarm']), f: b.faction }); nextWave(); C.hazT = 4.5;
  return true;
}
function stageUpdate(dt) {
  const b = C.battle; if (!b) return;
  C.stageT += dt; C.hazT -= dt;
  const st = b.stage;
  // lightning: storms, and the desert boss from phase 2
  const boss = C.bossRef;
  const stormy = st === 'storm' || (st === 'bossDesert' && boss && boss.phase >= 2) || (st === 'bossSun' && boss && boss.phase >= 3);
  if (stormy && C.hazT <= 0 && !C.done) {
    C.hazT = st === 'storm' ? rand(1.4, 2.4) : rand(2.4, 3.4);
    const near = Math.random() < 0.6;
    const x = near ? clamp(P.x + rand(-80, 80), 40, W - 40) : rand(40, W - 40), y = near ? clamp(P.y + rand(-120, 60), 200, H - 60) : rand(120, H - 100);
    C.zones.push({ kind: 'bolt', x, y, r: st === 'bossSun' ? 80 : 60, warn: 1.1, t: 1.4, hit: false });
  }
  // Lattice boss: drifting gravity wells that tug the ship
  if (st === 'bossLattice' && boss && boss.phase >= 2 && C.hazT <= 0 && !C.done) {
    C.hazT = 6;
    C.zones.push({ kind: 'pull', x: rand(80, W - 80), y: -60, vy: 50, r: 150, t: 22 });
  }
  if (st === 'asteroid' && !C.done && C.hazT <= 0) { C.hazT = rand(1.2, 2.2); spawnRock(rand(30, W - 30), -60, C.stageT > 8 && !b.keyRock); }
  if (st === 'rift' && !C.done && C.hazT <= 0) { C.hazT = 5; for (let i = 0; i < 2; i++) { const e = spawnEnemy('phantom', 'riftborn', { mode: 'swarm', delay: i * 0.4, x: rand(60, W - 60), y: -50 }); e.ghost = true; } }
  if (st === 'gauntlet' && !C.done) {
    if (C.hazT <= 0) { C.hazT = 4.5; const wt = pick(['grid', 'stream', 'pincer', 'swarm']); C.battle.waves.push({ type: wt, f: b.faction }); }
    if (C.stageT >= b.timer) { C.waveIdx = b.waves.length; for (const e of C.enemies) if (!e.boss) { e.hp = 0; killEnemy(e); } }
  }
  if (st === 'bounty' && boss && boss.mini && !boss.dead && !C.done) {
    boss.fleeT = (boss.fleeT ?? 55) - dt;
    if (boss.fleeT <= 0 && boss.mode !== 'flee') { boss.mode = 'flee'; UI.toast(boss.name + ' is escaping!', '#ff9b3a'); }
    if (boss.mode === 'flee' && boss.y < -260) { boss.dead = true; b.fled = true; C.bossRef = null; }
  }
  for (const z of C.zones) {
    if (z.kind === 'bolt') {
      z.warn -= dt;
      if (z.warn <= 0 && !z.hit) {
        z.hit = true; z.t = 0.25; C.shake = Math.max(C.shake, 6); Audio2.play('boom', 0.35, 1.6, 0.1);
        if (dist2(z, P) < z.r * z.r && P.inv <= 0) hurtPlayer(b.stage === 'storm' ? 8 + 4 * b.act : 6 + 2 * b.act);
        for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, z) < (z.r + e.r) ** 2) hitEnemy(e, 40 * pDmg() * (e.boss || e.elite ? 0.5 : 3), { src: 'react', color: '#fff2c0' });
        C.bolts.push({ pts: [{ x: z.x + rand(-60, 60), y: -10 }, { x: z.x + rand(-30, 30), y: z.y * 0.5 }, { x: z.x, y: z.y }], t: 0.25, color: '#fff2c0' });
      }
    } else if (z.kind === 'rock') {
      z.x += z.vx * dt; z.rot += z.spin * dt; z.flash -= dt;
      if (z.y > H + 80) z.t = 0;
      if (P.inv <= 0 && dist2(z, P) < (z.r + 12) ** 2) { hurtPlayer(10 + 3 * b.act); z.hp -= 9999; }
      for (const pb of C.pb) if (!pb.dead && pb.kind !== 'wave' && pb.kind !== 'orb' && dist2(pb, z) < (z.r + pb.r) ** 2) {
        z.hp -= pb.dmg; z.flash = 0.06; spark(pb.x, pb.y, '#d8c8b0', 2); C.dmgDone = (C.dmgDone || 0) + pb.dmg;
        if (!(pb.pierce > 0)) pb.dead = true; else pb.pierce--;
      }
      for (const eb of C.eb) if (!eb.dead && dist2(eb, z) < (z.r + eb.r) ** 2) eb.dead = true;
      if (z.hp <= 0 && z.t > 0) {
        z.t = 0; boom(z.x, z.y, z.r * 2); spark(z.x, z.y, '#c8b496', 10);
        const n = Math.round(z.r / 9);
        for (let i = 0; i < n; i++) C.pickups.push({ kind: 'salt', v: 1, x: z.x + rand(-10, 10), y: z.y + rand(-10, 10), vx: rand(-90, 90), vy: rand(-140, -40) });
        if (z.key) { C.pickups.push({ kind: 'key', v: 1, x: z.x, y: z.y, vx: 0, vy: -60 }); UI.toast('A Vault Key!', '#ffe08a'); }
        if (z.r > 30) for (let i = 0; i < 2; i++) { const s = spawnRock(z.x + rand(-14, 14), z.y, false); s.r = z.r * 0.5; s.hp = s.r * s.r * 0.9; s.vx = rand(-70, 70); s.vy = rand(60, 120); }
      }
    } else if (z.kind === 'pull') {
      const d = Math.sqrt(dist2(z, P)) || 1;
      if (d < z.r) { const k = (1 - d / z.r) * 150 * dt; P.x = clamp(P.x + (z.x - P.x) / d * k, 20, W - 20); P.y = clamp(P.y + (z.y - P.y) / d * k, 60, H - 30); }
    }
  }
  // convoy haulers leaving the bottom escape
  if (st === 'convoy') for (const e of C.enemies) if (e.hauler && !e.dead && e.y > H + 90) { e.dead = true; b.escaped++; addText(W / 2, H - 200, 'HAULER ESCAPED', '#8ab4ff', 1, true); }
}
// Custom waves for stages (called from nextWave)
function stageWave(w) {
  const b = C.battle;
  if (w.mini) return spawnMini(w.mini, w.f);
  if (w.convoy) {
    const n = w.convoy;
    for (let i = 0; i < n; i++) {
      const lane = 90 + (i % 3) * 180;
      const e = spawnEnemy('carrier', 'throne', { mode: 'hauler', delay: i * 2.2, x: lane + rand(-20, 20), y: -120 });
      e.hauler = true; e.hp = e.maxHp = e.maxHp * 0.7; e.salt = 0; e.haulSalt = 5 + 2 * b.act; e.fireT = 99;
    }
    for (let i = 0; i < 4 + n; i++) spawnEnemy(i % 2 ? 'fighter' : 'gunner', 'throne', { mode: 'swarm', delay: 0.6 + i * 0.7, x: rand(40, W - 40), y: -50 });
    return true;
  }
  return false;
}
const MINIS = {
  1: { name: 'Vashti the Tithe-Taker', sub: 'Corvane privateer · Bounty', hp: 7000, size: 170 },
  2: { name: 'Ossuary Galleon', sub: 'Ashguard deserter · Bounty', hp: 24000, size: 180 },
  3: { name: 'The Unmade Choir', sub: 'Rift-touched hulk · Bounty', hp: 64000, size: 170 },
};
function spawnMini(act, f) {
  const M = MINIS[act], b = C.battle;
  const e = spawnEnemy('heavy', f, { mode: 'path', delay: 0.3, p0: { x: W / 2, y: -180 }, p1: { x: W / 2, y: 60 }, p2: { x: W / 2, y: 170 }, slot: { x: W / 2, y: 190 } });
  e.mini = act; e.elite = true; e.size = M.size; e.r = M.size * 0.34; e.hp = e.maxHp = M.hp * (1 + 0.05 * b.row); e.armor = 0.2; e.xp = 45; e.salt = 30;
  e.name = M.name; e.sub = M.sub; e.pattern = 0; e.patT = 0; e.shieldHp = e.shieldMax = e.maxHp * 0.2;
  C.bossRef = e;
  return true;
}
// Movement for convoy haulers (called from updateEnemy for mode 'hauler')
function moveHauler(e, dt) { e.y += 62 * dt; e.x += Math.sin(C.t * 0.8 + e.anim) * 12 * dt; }

// ---------- Rewards ----------
// Returns true when it handled the reward screen.
function stageReward(b, earned, next) {
  const st = b.stage;
  const run = Game.run;
  if (st === 'storm') { const extra = Math.min(earned, 60 + 30 * run.act); P.salt += extra; return UI.draft('Through the Storm', `◆ ${earned} salvaged, and the storm gives up ◆ ${extra} more. Claim an Epic prize.`, Player.draft(P, 3, 'epic'), next, { skipSalt: 25 }), true; }
  if (st === 'asteroid') return UI.draft('Field Cleared', `◆ ${earned} salvaged from the rock.${run.keys ? ' Vault Keys: ' + run.keys + '.' : ''}`, Player.draft(P, 3), next, { skipSalt: 12 }), true;
  if (st === 'convoy') { const bonus = b.caught * 3; P.salt += bonus; return UI.draft('Convoy Raided', `${b.caught} haulers caught, ${b.escaped} escaped. ◆ ${earned + bonus} in all.`, Player.draft(P, 3), next, { skipSalt: 12 }), true; }
  if (st === 'rift') return UI.draft('The Rift Closes', 'The fold gives back what it took — twice.', Player.draft(P, 3, 'rare'), () => UI.draft('A Second Gift', 'Something followed you out.', Player.draft(P, 3, 'epic'), next, { skipSalt: 20 }), { skipSalt: 20 }), true;
  if (st === 'bounty') {
    if (b.fled) return UI.draft('The Quarry Escaped', `They slipped into the fold. You salvage what they left: ◆ ${earned}.`, Player.draft(P, 3, 'rare'), next, { skipSalt: 20 }), true;
    const pay = 50 + 30 * run.act; P.salt += pay; run.keys = (run.keys || 0) + 1;
    return UI.draft('Bounty Claimed', `◆ ${pay} bounty paid, and their Vault Key is yours. Choose from their hold.`, Player.draft(P, 3, 'epic', 'legendary').length ? Player.draft(P, 3, 'epic', 'legendary') : Player.draft(P, 3, 'epic'), next, { skipSalt: 40 }), true;
  }
  if (st === 'gauntlet') return vaultPrize(next), true;
  return false;
}
function vaultPrize(next) {
  let ups = Player.draft(P, 3, 'epic', 'legendary');
  if (ups.length < 3) ups = ups.concat(Player.draft(P, 3 - ups.length, 'epic').filter((u) => !ups.includes(u)));
  UI.draft('The Vault Opens', 'Relics of the Old Houses, sealed since the Fall of Ithuriel.', ups, next, { skipSalt: 60 });
}

// ---------- Non-combat places ----------
function placePanel(title, sub, art, opts, done) {
  Game.state = 'event';
  const cards = opts.map((o, i) => `<button class="card" data-i="${i}" ${o.dis ? 'disabled' : ''} style="--c:${o.color || '#e8b35a'}"><div class="nm">${esc(o.text)}</div>${o.hint ? `<div class="ds">${esc(o.hint)}</div>` : ''}${o.odds ? `<div class="hint">${esc(o.odds)}</div>` : ''}</button>`).join('');
  UI.panel(`<div class="placehead"><img src="assets/hd/planets/${art}.webp" alt=""><div><h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div></div></div>
    <div class="cards">${cards}</div><div class="row muted">Hull ${Math.ceil(P.hp)}/${P.S.maxHp} · ◆ ${P.salt}${Game.run.keys ? ' · ⚿ ' + Game.run.keys : ''}</div>`, (p) => {
    for (const b of p.querySelectorAll('.card')) b.onclick = () => { if (b.disabled) return; Audio2.play('click', 0.5); opts[+b.dataset.i].go(); };
  });
}
function derelict(n, done) {
  const act = Game.run.act;
  const once = Game.run.derelictSeen = (Game.run.derelictSeen || 0) + 1;
  const ambush = () => { UI.toast('AMBUSH', '#ff5a4a'); Game.battle({ act, row: n.row, kind: 'battle', faction: STORY.acts[act - 1].enemyFaction, stage: 'derelict', place: 'derelict' }); };
  placePanel('Derelict Hulk', pick(['A Corvane tithe-barge, gutted and drifting. Its reactor still ticks.', 'A pilgrim ship of the Quiet Choir. The hymn-lights still burn.', 'An old Concord foldship, hull peeled open like fruit.']), 'airless', [
    { text: 'Strip the reactor', hint: 'Power Core: primary weapon +1 level.', odds: '65% success · otherwise it blows: −20% hull', color: '#ffd36a', go: () => { if (Math.random() < 0.65) { UI.toast('SUCCESS', '#8dff9a'); Game.applyFx({ core: 1 }, done); } else { UI.toast('REACTOR BREACH', '#ff5a4a'); Game.applyFx({ hp: -Math.round(P.S.maxHp * 0.2) }, done); } } },
    { text: 'Search the hold', hint: 'An auxiliary weapon or a cache of salt.', odds: '30% chance the scavengers are still aboard', color: '#7fd8ff', go: () => { if (Math.random() < 0.3) ambush(); else Game.applyFx(Math.random() < 0.5 ? { aux: 1 } : { salt: randi(50, 90) }, done); } },
    { text: 'Pull the black box', hint: 'Safe. A little salt, and the last words of the crew.', color: '#c8b496', go: () => Game.dialogue([{ who: 'narrator', text: pick(['"...the Corvane gave no warning. They never do. If anyone hears this—"', '"The salt is singing again. Captain says it\'s the hull settling. It is not the hull."', '"We folded blind. We came out somewhere with no stars. Then the stars came back, wrong."']) }], () => Game.applyFx({ salt: 20 + 5 * once }, done), { keepMusic: true }) },
    { text: 'Leave it to the dead', color: '#888', go: done },
  ], done);
}
function shrine(n, done) {
  const kind = pick(['blood', 'chance', 'order', 'water']);
  if (kind === 'blood') {
    let uses = 0;
    const show = () => {
      const cost = Math.round(P.S.maxHp * 0.22);
      placePanel('Sanctum of Thorns', 'The Choir asks for blood, and pays in revelation. "Bleed, and be shown."', 'bluesun', [
        { text: 'Offer blood (−' + cost + ' hull)', hint: 'Choose one of three Epic-or-better upgrades.', dis: P.hp <= cost + 1 || uses >= 2, odds: uses >= 2 ? 'The shrine is sated.' : 'Can be offered twice.', color: '#ff5a6a', go: () => { uses++; P.hp -= cost; Audio2.play('hurt', 0.5); UI.draft('Revelation', 'The thorns withdraw. Something new sits in your mind.', Player.draft(P, 3, 'epic'), show, { skipSalt: 15 }); } },
        { text: 'Leave', color: '#888', go: done },
      ], done);
    };
    return show();
  }
  if (kind === 'chance') {
    let cost = 25 + 10 * Game.run.act, wins = 0;
    const show = () => placePanel('Sanctum of Chance', 'A hundred salt-lamps and one offering bowl. The Choir says fortune is a prayer that sometimes answers.', 'bluesun', [
      { text: 'Offer ◆ ' + cost, hint: 'A random upgrade — usually common, sometimes legendary.', odds: wins >= 3 ? 'The lamps gutter out.' : '45% the shrine answers', dis: P.salt < cost || wins >= 3, color: '#ffd36a', go: () => {
        P.salt -= cost; cost = Math.round(cost * 1.4);
        if (Math.random() < 0.45) { wins++; const roll = Math.random(); const rar = roll < 0.08 ? 'legendary' : roll < 0.3 ? 'epic' : roll < 0.65 ? 'rare' : 'common'; const u = Player.draft(P, 1, null, rar)[0] || Player.draft(P, 1)[0]; if (u) { Player.grant(P, u.id); UI.toast('The shrine answers: ' + u.name, rar === 'legendary' ? '#ffb648' : '#e8b35a'); Audio2.play('power', 0.6); } }
        else { UI.toast('Silence.', '#888'); Audio2.play('click', 0.4); }
        show();
      } },
      { text: 'Leave', color: '#888', go: done },
    ], done);
    return show();
  }
  if (kind === 'order') {
    return placePanel('Sanctum of Order', 'A shrine of perfect symmetry. It unmakes what you are and remakes it finer.', 'bluesun', [
      { text: 'Be remade', hint: 'Lose two random upgrades. Gain two choices of Rare-or-better.', dis: P.upOrder.length < 2, color: '#9fc4ff', go: () => { const a = Player.removeRandom(P), b2 = Player.removeRandom(P); UI.toast('Unmade: ' + [a, b2].filter(Boolean).join(', '), '#ff9b8a'); UI.draft('Remade (1/2)', 'Choose.', Player.draft(P, 3, 'rare'), () => UI.draft('Remade (2/2)', 'Choose.', Player.draft(P, 3, 'rare'), done, { skipSalt: 10 }), { skipSalt: 10 }); } },
      { text: 'Pray for clarity', hint: 'Lift all curses and repair 15% hull.', color: '#8dff9a', go: () => { P.curses = []; Player.recompute(P); P.heal(Math.round(P.S.maxHp * 0.15)); UI.toast('Curses lifted', '#8dff9a'); done(); } },
      { text: 'Leave', color: '#888', go: done },
    ], done);
  }
  return placePanel('Sanctum of Water', 'Spring-water under a dome of glass. The Choir keeps it for pilgrims and fools.', 'bluesun', [
    { text: 'Drink deep', hint: 'Repair 40% hull.', color: '#8dff9a', go: () => { P.heal(Math.round(P.S.maxHp * 0.4)); done(); } },
    { text: 'Fill the tanks', hint: '+10 max hull.', color: '#e8b35a', go: () => Game.applyFx({ maxHp: 10 }, done) },
    { text: 'Sell it at the next port', hint: '+◆ 45.', color: '#ffd36a', go: () => Game.applyFx({ salt: 45 }, done) },
  ], done);
}
function vault(n, done) {
  const run = Game.run;
  placePanel('Sealed Vault', 'A vault of the Old Houses, sunk in an asteroid. The lock is gene-keyed; the walls are not.', 'yellowsun', [
    { text: 'Use a Vault Key', hint: 'Open it cleanly. Choose a Legendary relic.', dis: !run.keys, odds: run.keys ? 'Keys held: ' + run.keys : 'You have no key. Keys come from Debris Fields and Bounties.', color: '#ffe08a', go: () => { run.keys--; vaultPrize(done); } },
    { text: 'Breach it', hint: 'The vault calls its guardians. Survive 35 seconds of endless attack.', color: '#ff9b3a', go: () => Game.battle({ act: run.act, row: n.row, kind: 'battle', faction: STORY.acts[run.act - 1].enemyFaction, stage: 'gauntlet', place: 'vault' }) },
    { text: 'Leave it sealed', color: '#888', go: done },
  ], done);
}
