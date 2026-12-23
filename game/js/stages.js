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
  warden: { name: 'Warden', color: '#ff7a3a', icon: '⛨' + T_, blurb: 'The road narrows. A warship holds the pass; there is no way round.' },
  arena: { name: 'The Salt Ring', color: '#ff5a4a', icon: '⚔' + T_, blurb: 'Fight for a purse. Double it. Double it again.' },
  observatory: { name: 'Observatory', color: '#c79bff', icon: '☾' + T_, blurb: 'Blind astronomers sell charts, folds and lies.' },
  minefield: { name: 'Minefield', color: '#ffb84a', icon: '✷', blurb: 'Old mines, still hungry. Lure the enemy into them. A Rare prize.' },
  siege: { name: 'Pilgrim Ship', color: '#8dc7a0', icon: '⛉' + T_, blurb: 'Pilgrims under attack. Keep the raiders off their hull; the grateful are generous.' },
  boss: { name: 'Boss', color: '#ff2a2a', icon: '♛', planet: 'redsun', blurb: 'The power that rules this sector.' },
};
const DANGER = { battle: 1, elite: 2, storm: 2, asteroid: 1, bounty: 3, rift: 2, convoy: 1, vault: 1, warden: 3, arena: 3, minefield: 2, siege: 2, boss: 3 };
for (const k of Object.keys(PLACES)) PLACES[k].danger = DANGER[k] || 0;
const FIGHTS = new Set(['battle', 'elite', 'storm', 'asteroid', 'bounty', 'rift', 'convoy', 'warden', 'minefield', 'siege']);
const BOSS_PLANET = { 1: 'arid', 2: 'magma', 3: 'greengiant' };

// ---------- Map generation ----------
const MAP_ROWS = 10; // rows 0..9, then the boss
const WARDEN_ROW = 5;
function genActMap(act) {
  const nodes = [], rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const lanes = r === WARDEN_ROW ? [0.75, 2.25] : shuffle([0, 1, 2, 3]).slice(0, r === 0 ? 3 : randi(3, 4)).sort();
    rows.push(lanes.map((lane) => { const n = { id: nodes.length, row: r, lane, type: 'battle', next: [], jx: rand(-14, 14), jy: rand(-8, 8) }; nodes.push(n); return n; }));
  }
  const boss = { id: nodes.length, row: MAP_ROWS, lane: 1.5, type: 'boss', next: [], jx: 0, jy: 0 }; nodes.push(boss);
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const A = rows[r], B = rows[r + 1];
    for (const n of A) {
      const sorted = B.slice().sort((x, y) => Math.abs(x.lane - n.lane) - Math.abs(y.lane - n.lane));
      n.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].lane - n.lane) <= 1.3 && Math.random() < 0.6) n.next.push(sorted[1].id);
    }
    for (const m of B) if (!A.some((n) => n.next.includes(m.id))) { const near = A.slice().sort((x, y) => Math.abs(x.lane - m.lane) - Math.abs(y.lane - m.lane))[0]; near.next.push(m.id); }
  }
  for (const n of rows[MAP_ROWS - 1]) n.next.push(boss.id);
  for (const n of nodes) n.next = [...new Set(n.next)];
  const parents = (n) => nodes.filter((m) => m.next.includes(n.id));
  const RARE = new Set(['elite', 'bounty', 'vault', 'rift', 'market', 'haven', 'shrine', 'arena', 'observatory', 'siege', 'minefield']);
  const once = new Set();
  for (const n of nodes) {
    if (n.type === 'boss') continue;
    if (n.row === 0) { n.type = n.lane === rows[0][1]?.lane ? 'battle' : pick(['battle', 'battle', 'asteroid', 'convoy']); continue; }
    if (n.row === MAP_ROWS - 1) { n.type = 'haven'; continue; }
    if (n.row === WARDEN_ROW) { n.type = 'warden'; continue; }
    const r = n.row;
    const w = [['battle', 22], ['event', 14], ['elite', r >= (act === 1 ? 3 : 1) ? (cond('ironlaw') ? 22 : 11) : 0], ['market', r >= 2 ? 7 : 0], ['haven', r >= 3 ? 3.5 : 0],
      ['storm', cond('saltwind') ? 20 : act < 3 ? 6 : 3], ['asteroid', 6], ['derelict', 6], ['bounty', r >= 3 ? (cond('warpath') ? 14 : 5) : 0], ['shrine', r >= 2 ? 6 : 0],
      ['vault', r >= 2 ? 4 : 0], ['rift', r >= 3 ? (act === 1 ? 3 : 6) : 0], ['convoy', 5], ['minefield', 6], ['siege', r >= 1 ? 6 : 0], ['arena', r >= 2 ? 4 : 0], ['observatory', r >= 1 && r <= 7 ? 4 : 0]].filter(([k]) => !once.has(k));
    // Don't repeat a special place straight after itself (Slay the Spire's rule)
    const ban = new Set(parents(n).map((p) => p.type).filter((t) => RARE.has(t)));
    const ww = w.filter(([k]) => !ban.has(k));
    let t = Math.random() * ww.reduce((a, b) => a + b[1], 0);
    for (const [k, v] of ww) { if ((t -= v) <= 0) { n.type = k; break; } }
    if (n.type === 'arena' || n.type === 'observatory') once.add(n.type);
  }
  const mid = nodes.filter((n) => n.row >= 2 && n.row <= MAP_ROWS - 2 && n.row !== WARDEN_ROW);
  const ensure = (type) => { if (!mid.some((n) => n.type === type)) { const b = mid.filter((n) => n.type === 'battle'); if (b.length) pick(b).type = type; } };
  ensure('market'); ensure('elite'); ensure('bounty'); ensure('vault'); ensure('siege'); ensure(pick(['arena', 'observatory']));
  decorateMap(nodes, act);
  return { nodes };
}

// Captains, modifiers, oaths and unknown signals: what makes two Skirmishes different places.
function decorateMap(nodes, act) {
  const run = Game.run || {}, met = run.capsMet = run.capsMet || [];
  let bag = [];
  const nextCap = () => { if (!bag.length) { const pool = capPool(act), fresh = pool.filter((c) => !met.includes(c)); bag = shuffle(fresh.length ? fresh : pool); } const c = bag.pop(); return c; };
  for (const n of nodes) if (n.type === 'warden') { n.cap = nextCap(); }
  for (const n of nodes) {
    if (n.type === 'elite' || n.type === 'bounty') n.cap = nextCap();
    if (['battle', 'storm', 'asteroid', 'convoy', 'minefield', 'rift'].includes(n.type)) {
      if (n.row >= 1 && Math.random() < 0.42 + 0.08 * act) n.mods = [NODE_MODS[pick(Object.keys(NODE_MODS).filter((k) => !(k === 'minelaid' && n.type === 'minefield')))]];
      if (n.row >= 1 && Math.random() < 0.3) { n.oathId = pick(Object.keys(OATHS)); const O = OATHS[n.oathId]; n.oath = { name: O.name, desc: O.desc, reward: O.reward }; }
    }
    if (n.row >= 2 && !['warden', 'boss', 'haven'].includes(n.type) && Math.random() < (cond('eclipse') ? 0.5 : 0.13)) n.veiled = true;
  }
  roadTraits(nodes);
}
// Roads with a character: about half the forks have one. map.js draws them; flyRoad (main.js) pays them out.
function roadTraits(nodes) { for (const n of nodes) { n.roads = {}; if (n.next.length > 1) { const t = pick(n.next); if (nodes[t].type !== 'boss' && Math.random() < 0.5) n.roads[t] = pick(['seam', 'seam', 'scour', 'watched']); } } }

// ---------- Entering a place ----------
function enterPlace(n, after) {
  const run = Game.run, act = run.act;
  const faction = STORY.acts[act - 1].enemyFaction;
  const fight = (o) => Game.battle(Object.assign({ act, row: n.row, kind: 'battle', faction, place: n.type, cap: n.cap, mods: (n.mods || []).map((m) => m.id), oath: n.oathId }, o));
  switch (n.type) {
    case 'storm': return stageIntro(n, () => fight({ stage: 'storm' }));
    case 'asteroid': return stageIntro(n, () => fight({ stage: 'asteroid' }));
    case 'convoy': return stageIntro(n, () => fight({ stage: 'convoy', faction: 'throne' }));
    case 'rift': return stageIntro(n, () => { Game.applyFx({ maxHp: -8 }, () => fight({ stage: 'rift', faction: 'riftborn' })); });
    case 'bounty': return stageIntro(n, () => fight({ stage: 'bounty', kind: 'bounty' }));
    case 'battle': return fight({});
    case 'elite': return fight({ kind: 'elite' });
    case 'warden': return stageIntro(n, () => fight({ kind: 'elite', stage: 'warden', role: 'warden' }));
    case 'minefield': return stageIntro(n, () => fight({ stage: 'minefield' }));
    case 'siege': return stageIntro(n, () => fight({ stage: 'siege' }));
    case 'arena': return arena(n, after);
    case 'observatory': return observatory(n, after);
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
  if (cfg.kind === 'boss') return [{ beat: 'open', type: pick(['phalanx', 'chevron', 'ribbon2']), q: act > 1 ? 1 : 0, f }, { beat: 'build', type: pick(['pincer', 'crossfire', 'wheel']), q: 1, f }, { boss: act }];
  switch (cfg.stage) {
    case 'bounty': return [{ beat: 'open', type: pick(['chevron', 'crossfire', 'wheel']), q: 0, f }, { turn: pickTurn(cfg), f }, { mini: act, f }];
    case 'hunter': return [{ hunter: 1, f }];
    case 'warden': return [{ beat: 'open', type: 'pincer', q: act > 1 ? 1 : 0, f }, { beat: 'build', type: pick(['chevron', 'wheel']), q: 1, f }, { elite: true, f }];
    case 'siege': return [{ type: 'flank', f }];
    case 'arena': return cfg.round === 0 ? [{ beat: 'open', type: 'phalanx', q: 1, f }, { beat: 'climax', type: 'wheel', q: 1, with: 'flankers', f }] : cfg.round === 1 ? [{ elite: true, f }] : [{ beat: 'open', type: 'hammer', q: 1, f }, { elite: true, f }];
    case 'convoy': return [{ convoy: 3, f }, { turn: pickTurn(cfg, ['drop', 'gates']), f }, { convoy: 3, f }, { beat: 'build', type: 'pincer', q: 1, f }, { convoy: 4, f, beat: 'climax' }];
    case 'gauntlet': return [{ type: 'swarm', f }];
    case 'rift': waves.push({ type: 'swarm', f }); return waves;
  }
  return waves;
}
function stageStart(cfg) {
  C.stageT = 0; C.hazT = 2.5; cfg.escaped = 0; cfg.caught = 0;
  if (cfg.kind === 'boss') cfg.stage = ['bossDesert', 'bossSun', 'bossLattice'][cfg.act - 1];
  if (cfg.stage === 'asteroid') { for (let i = 0; i < 5; i++) spawnRock(rand(40, W - 40), rand(-400, 200)); cfg.keyRock = false; }
  if (cfg.stage === 'gauntlet') { cfg.timer = 48; }
  if (cfg.stage === 'siege') { cfg.timer = 56; cfg.fort = { hp: 100, max: 100 }; }
  if (cfg.stage === 'bounty') cfg.timer = null;
}
function spawnRock(x, y, big) {
  const r = big ? rand(34, 44) : rand(16, 34);
  const z = { kind: 'rock', x, y, r, vy: rand(55, 105), vx: rand(-18, 18), rot: rand(0, TAU), spin: rand(-1, 1), hp: r * r * 0.9 * (1 + 0.8 * (C.battle.act - 1)), t: 99, flash: 0, spr: 'pl_' + pick(['cratered', 'barren', 'rocky', 'airless', 'lunar']) };
  if (big && !C.battle.keyRock) { C.battle.keyRock = true; z.key = true; z.hp *= 1.6; z.spr2 = 'rock_key'; }
  else z.spr2 = 'rock_' + randi(1, 6);
  C.zones.push(z); return z;
}
// True while a stage must not end yet (the vault gauntlet runs to its timer); queues the next wave.
function stageHold() {
  const b = C.battle;
  if ((b.stage !== 'gauntlet' && b.stage !== 'siege') || C.stageT >= b.timer) return false;
  b.waves.push({ type: pick(b.stage === 'siege' ? ['swarm', 'flank', 'rams', 'swarm'] : ['grid', 'stream', 'pincer', 'swarm', 'escort']), f: b.faction }); nextWave(); C.hazT = 4.5;
  return true;
}
function stageUpdate(dt) {
  const b = C.battle; if (!b) return;
  C.stageT += dt; C.hazT -= dt;
  const st = b.stage;
  if ((st === 'minefield' || hasMod('minelaid')) && !C.done) { C.mineT = (C.mineT ?? 1) - dt; if (C.mineT <= 0) { C.mineT = st === 'minefield' ? rand(0.7, 1.3) : rand(1.8, 2.8); spawnMine(rand(30, W - 30), -30, rand(55, 100)); } }
  if (st === 'siege' && b.fort) for (const e of C.enemies) if (!e.dead && !e.part && e.delay <= 0 && e.y > H - 46 && e.type !== 'missile') { e.sweep = true; e.hp = 0; killEnemy(e); b.fort.hp = Math.max(0, b.fort.hp - 7); C.shake = Math.max(C.shake, 7); if (b.fort.hp <= 0 && !b.fell) { b.fell = true; b.timer = Math.min(b.timer, C.stageT); UI.toast('The pilgrim ship is lost', '#ff5a4a'); } }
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
  if ((st === 'gauntlet' || st === 'siege') && !C.done) {
    if (C.hazT <= 0 && b.waves.length - C.waveIdx < 2) { C.hazT = st === 'siege' ? 5.5 : 4; const wt = pick(st === 'siege' ? ['swarm', 'flank', 'rams', 'swarm', 'stream'] : ['grid', 'stream', 'pincer', 'swarm', 'lancers', 'flank']); C.battle.waves.push({ type: wt, f: b.faction }); }
    if (C.stageT >= b.timer) { C.waveIdx = b.waves.length; for (const e of C.enemies) if (!e.boss) { e.hp = 0; killEnemy(e); } }
  }
  if (st === 'bounty' && boss && boss.cap && !boss.dead && !C.done) {
    boss.fleeT = (boss.fleeT ?? 95) - dt;
    if (boss.fleeT <= 0 && boss.mode !== 'flee') { boss.mode = 'flee'; UI.toast(boss.name + ' is escaping!', '#ff9b3a'); }
  }
  if (boss && boss.cap && boss.mode === 'flee' && boss.mate && !boss.mate.dead) boss.mate.mode = 'flee';
  if (boss && boss.cap && boss.mode === 'flee' && boss.y < -260 && !boss.dead) { if (boss.mate) boss.mate.dead = true; if (b.stage === 'hunter') Game.run.hunter.hp = boss.hp / boss.maxHp; boss.dead = true; b.fled = true; C.bossRef = null; for (const o of C.enemies) if (o.host === boss) { o.dead = true; } }
  for (const z of C.zones) {
    if (z.kind === 'bolt') {
      z.warn -= dt;
      if (z.warn <= 0 && !z.hit) {
        z.hit = true; z.t = 0.25; C.shake = Math.max(C.shake, 6); SX('play', 'bolt_hit', 1, 1, 0.05, z.x);
        if (dist2(z, P) < z.r * z.r && P.inv <= 0) hurtPlayer(b.stage === 'storm' ? 11 + 5 * b.act : 7 + 3 * b.act);
        for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, z) < (z.r + e.r) ** 2) hitEnemy(e, 40 * pDmg() * (e.boss || e.elite ? 0.5 : 3), { src: 'react', color: '#fff2c0' });
        C.bolts.push({ pts: [{ x: z.x + rand(-60, 60), y: -10 }, { x: z.x + rand(-30, 30), y: z.y * 0.5 }, { x: z.x, y: z.y }], t: 0.25, color: '#fff2c0' });
      }
    } else if (z.kind === 'rock') {
      z.x += z.vx * dt; z.rot += z.spin * dt; z.flash -= dt;
      if (z.y > H + 80) z.t = 0;
      if (P.inv <= 0 && dist2(z, P) < (z.r + 12) ** 2) { hurtPlayer((11 + 4 * b.act) * diff().dmg); z.hp -= 9999; }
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
  if (w.mini) { spawnCaptain(CAPTAINS[b.cap] ? b.cap : pick(capPool(b.act)), 'bounty'); return true; }
  if (w.hunter) { spawnCaptain('hunter', 'hunter'); return true; }
  if (w.convoy) {
    const n = w.convoy;
    for (let i = 0; i < n; i++) {
      const lane = 90 + (i % 3) * 180;
      const e = spawnEnemy('carrier', 'throne', { mode: 'hauler', delay: i * 2.2, x: lane + rand(-20, 20), y: -120 });
      e.hauler = true; e.hp = e.maxHp = e.maxHp * 0.7; e.salt = 0; e.haulSalt = 5 + 2 * b.act; e.fireT = 99; e.champ = null;
    }
    for (let i = 0; i < 4 + n; i++) spawnEnemy(i % 2 ? 'fighter' : 'gunner', 'throne', { mode: 'swarm', delay: 0.6 + i * 0.7, x: rand(40, W - 40), y: -50 });
    return true;
  }
  return false;
}
// Movement for convoy haulers (called from updateEnemy for mode 'hauler')
function moveHauler(e, dt) { e.y += 62 * dt; e.x += Math.sin(C.t * 0.8 + e.anim) * 12 * dt; }

// ---------- Rewards ----------
// Returns true when it handled the reward screen.
// What a captain leaves behind goes at the front of the table, once.
function withTrophy(cap, ups) { const t = UPG['t_' + cap]; if (t && !P.ups[t.id]) { ups = [t, ...ups].slice(0, Math.max(3, ups.length)); } return ups; }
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
    return UI.draft('Bounty Claimed', `◆ ${pay} bounty paid, and their Vault Key is yours. Choose from their hold.`, withTrophy(b.cap, Player.draft(P, 3, 'epic', 'legendary').length ? Player.draft(P, 3, 'epic', 'legendary') : Player.draft(P, 3, 'epic')), next, { skipSalt: 40 }), true;
  }
  if (st === 'gauntlet') return vaultPrize(next), true;
  if (st === 'minefield') return UI.draft('Through the Minefield', `◆ ${earned} salvaged. The mines are quiet behind you.`, Player.draft(P, 3, 'rare'), next, { skipSalt: 18 }), true;
  if (st === 'siege') {
    if (b.fell) return UI.draft('Too Late', `You bury what you can. ◆ ${earned} drifts in the wreck.`, Player.draft(P, 2), next, { skipSalt: 10 }), true;
    const heal = Math.round(P.S.maxHp * 0.25 * b.fort.hp / b.fort.max) + 8; P.heal(heal);
    return UI.draft('The Pilgrims Live', `Their shipwrights mend ${heal} hull and press gifts on you. ◆ ${earned} salvaged.`, Player.draft(P, 3, b.fort.hp > 60 ? 'epic' : 'rare'), next, { skipSalt: 25 }), true;
  }
  if (st === 'warden') { run.folds = (run.folds || 0) + 1; return UI.draft('The Pass Is Open', `The warden's charts are yours: +1 Fold. ◆ ${earned} salvaged.`, Player.draft(P, 3, 'epic'), next, { skipSalt: 35 }), true; }
  if (st === 'hunter') {
    if (b.fled) return UI.draft('She Breaks Off', `Iskarre runs, trailing fire. She will be back. ◆ ${earned} salvaged.`, Player.draft(P, 3, 'epic'), next, { skipSalt: 30 }), true;
    run.hunter = null; run.keys = (run.keys || 0) + 1; P.salt += 60 * run.act;
    return Game.dialogue([{ who: 'hunter', text: 'Ha. Well. Professional courtesy: the key is under the seat. And Vantaris... they are more afraid of you than they pay.' }], () => UI.draft('The Hunter Falls', `Her bounty is yours: ◆ ${60 * run.act} and a Vault Key.`, legendaryDraft(), next, { skipSalt: 60 })), true;
  }
  if (st === 'arena') { const A = run.arena, n = run.map.nodes[run.pos]; A.purse += [30, 70, 150][A.round]; A.round++; Game.save(); arena(n, next); return true; }
  if (b.mods.includes('swift')) return UI.draft('Battle Won', `◆ ${earned} salvaged from fast ships and slow pilots.`, Player.draft(P, 3, 'rare'), next, { skipSalt: 15 }), true;
  return false;
}
function legendaryDraft() {
  let ups = Player.draft(P, 3, 'epic', 'legendary');
  if (ups.length < 3) ups = ups.concat(Player.draft(P, 3 - ups.length, 'epic').filter((u) => !ups.includes(u)));
  return ups;
}
function vaultPrize(next) {
  const ups = legendaryDraft();
  UI.draft('The Vault Opens', 'Relics of the Old Houses, sealed since the Fall of Ithuriel.', ups, next, { skipSalt: 60 });
}

// ---------- Non-combat places ----------
function placePanel(title, sub, art, opts, done) {
  Game.state = 'event';
  const cards = opts.map((o, i) => `<button class="card" data-i="${i}" ${o.dis ? 'disabled' : ''} style="--c:${o.color || '#e8b35a'}"><div class="nm">${esc(o.text)}</div>${o.hint ? `<div class="ds">${esc(o.hint)}</div>` : ''}${o.odds ? `<div class="hint">${esc(o.odds)}</div>` : ''}</button>`).join('');
  UI.panel(`<div class="placehead"><div><h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div></div></div>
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
