// COMBAT: enemies, waves, weapons, statuses, reactions, bosses, rendering.
const FACTION = {
  corvane: { bullet: '#ff6a3d', glow: '#ff3a1a', hpMul: 1.1, armorAdd: 0.05, bspd: 1 },
  ashguard: { bullet: '#ffd25a', glow: '#ffb000', hpMul: 1, armorAdd: 0, bspd: 1.18 },
  lattice: { bullet: '#8dff6a', glow: '#2cff7a', hpMul: 1.05, armorAdd: 0.02, bspd: 1.08 },
};
const ETYPE = {
  fighter: { hp: 16, size: 42, armor: 0, xp: 2, salt: 0.3, speed: 1, fire: 3.0, style: 0 },
  gunner: { hp: 28, size: 48, armor: 0.05, xp: 3, salt: 0.5, speed: 0.9, fire: 1.9, style: 1 },
  heavy: { hp: 85, size: 66, armor: 0.25, xp: 8, salt: 1.2, speed: 0.7, fire: 2.3, style: 2 },
  diver: { hp: 12, size: 38, armor: 0, xp: 1.5, salt: 0.3, speed: 1.4, fire: 99, style: 0 },
  carrier: { hp: 170, size: 92, armor: 0.2, xp: 14, salt: 2.5, speed: 0.5, fire: 3.2, style: 2 },
  phantom: { hp: 30, size: 40, armor: 0, xp: 2, salt: 0, speed: 1.6, fire: 99, style: 1 },
};

const C = {
  enemies: [], pb: [], eb: [], pickups: [], fx: [], zones: [], texts: [], bolts: [],
  t: 0, shake: 0, flash: 0, battle: null, waveIdx: 0, waveT: 0, hits: 0, fireT: 0, shotCount: 0,
  auxT: {}, beamOn: false, beamX: 0, done: false, bossRef: null, slowmo: 0,
};
let P = null; // the player during a run (set by Game)

// ---------- Glow sprite cache for bullets ----------
const glowCache = {};
function glow(color, r) {
  const k = color + r;
  if (glowCache[k]) return glowCache[k];
  const c = document.createElement('canvas'); const s = Math.ceil(r * 4); c.width = c.height = s;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, '#ffffff'); gr.addColorStop(0.35, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  glowCache[k] = c; return c;
}

// ---------- Battle setup ----------
function startBattle(cfg) {
  C.enemies.length = 0; C.pb.length = 0; C.eb.length = 0; C.pickups.length = 0; C.fx.length = 0; C.zones.length = 0; C.texts.length = 0; C.bolts.length = 0;
  C.t = 0; C.dmgDone = 0; C.waveIdx = 0; C.waveT = 0; C.done = false; C.bossRef = null; C.auxT = {}; C.hits = 0; C.shotCount = 0;
  C.battle = cfg; cfg.waves = buildWaves(cfg); cfg.kills = 0; cfg.salt0 = P.salt;
  P.x = W / 2; P.y = H - 150; P.inv = 1.5; P.shield = P.S.shieldMax; P.blinkCd = 0;
  if (P.S.flags.resolveeach) P.resolveUsed = false;
  nextWave();
}
function buildWaves(cfg) {
  const { act, row, kind } = cfg;
  const f = cfg.faction;
  const waves = [];
  if (kind === 'boss') { waves.push({ boss: act }); return waves; }
  const n = kind === 'elite' ? 3 : 4 + Math.min(2, Math.floor(row / 2));
  const pool = ['grid', 'grid', 'stream', 'pincer', 'heavy', 'swarm', 'carrier'];
  for (let i = 0; i < n; i++) {
    let type = i === 0 ? 'grid' : pick(pool);
    if (type === 'carrier' && act === 1 && row < 3) type = 'heavy';
    waves.push({ type, f });
  }
  if (kind === 'elite') waves.splice(1, 0, { elite: true, f });
  return waves;
}
function scaleHp(base) {
  const b = C.battle; return base * (1 + 0.85 * (b.act - 1)) * (1 + 0.1 * b.row) * FACTION[b.faction].hpMul;
}
function nextWave() {
  const b = C.battle;
  if (C.waveIdx >= b.waves.length) return;
  const w = b.waves[C.waveIdx++]; C.waveT = 0;
  if (w.boss) return spawnBoss(w.boss);
  if (w.elite) return spawnElite();
  const f = w.f;
  const slots = (cols, rows, top = 110, gap = 58) => { const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: W / 2 + (c - (cols - 1) / 2) * gap, y: top + r * 54 }); return out; };
  const actBonus = b.act - 1;
  if (w.type === 'grid' || w.type === 'pincer') {
    const rows = 3 + (b.row > 3 ? 1 : 0), cols = 6 + (actBonus > 0 ? 1 : 0);
    const S0 = slots(cols, rows);
    S0.forEach((s, i) => {
      const r = Math.floor(i / cols);
      const type = r === 0 ? (Math.random() < 0.5 + 0.15 * actBonus ? 'gunner' : 'fighter') : r === rows - 1 && Math.random() < 0.35 ? 'diver' : 'fighter';
      const left = w.type === 'pincer' ? (i % cols) < cols / 2 : (i % 2 === 0);
      const sx = left ? -60 : W + 60, sy = w.type === 'pincer' ? 380 : 60;
      spawnEnemy(type, f, { mode: 'path', delay: i * 0.09, p0: { x: sx, y: sy }, p1: { x: left ? 200 : W - 200, y: 620 }, p2: { x: W / 2, y: 300 }, slot: s });
    });
  } else if (w.type === 'stream') {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) {
      const left = k === 0;
      spawnEnemy(i % 3 === 2 ? 'gunner' : 'fighter', f, { mode: 'path', delay: i * 0.16 + k * 1.2, p0: { x: left ? W + 50 : -50, y: 140 }, p1: { x: left ? -100 : W + 100, y: 420 }, p2: { x: left ? W : 0, y: 560 }, slot: { x: (left ? 90 : 120) + i * 42 - (left ? 0 : 30), y: left ? 120 : 175 } });
    }
  } else if (w.type === 'heavy') {
    const nh = 2 + Math.min(2, actBonus + (b.row > 4 ? 1 : 0));
    for (let i = 0; i < nh; i++) spawnEnemy('heavy', f, { mode: 'path', delay: i * 0.5, p0: { x: W / 2 + (i - (nh - 1) / 2) * 120, y: -80 }, p1: { x: W / 2, y: 100 }, p2: { x: W / 2, y: 140 }, slot: { x: W / 2 + (i - (nh - 1) / 2) * 120, y: 150 } });
    const S0 = slots(6, 1, 250);
    S0.forEach((s, i) => spawnEnemy('gunner', f, { mode: 'path', delay: 1 + i * 0.12, p0: { x: i < 3 ? -50 : W + 50, y: 300 }, p1: { x: W / 2, y: 520 }, p2: { x: s.x, y: 400 }, slot: s }));
  } else if (w.type === 'swarm') {
    for (let i = 0; i < 16 + actBonus * 4; i++) spawnEnemy('diver', f, { mode: 'swarm', delay: i * 0.22, x: rand(40, W - 40), y: -40 - i * 8 });
    const S0 = slots(5, 1, 120);
    S0.forEach((s, i) => spawnEnemy('gunner', f, { mode: 'path', delay: i * 0.15, p0: { x: W / 2, y: -60 }, p1: { x: i % 2 ? 0 : W, y: 200 }, p2: { x: s.x, y: 60 }, slot: s }));
  } else if (w.type === 'carrier') {
    spawnEnemy('carrier', f, { mode: 'path', delay: 0, p0: { x: W / 2, y: -120 }, p1: { x: W / 2, y: 80 }, p2: { x: W / 2, y: 150 }, slot: { x: W / 2, y: 170 } });
    const S0 = slots(6, 2, 280);
    S0.forEach((s, i) => spawnEnemy(i < 6 ? 'gunner' : 'fighter', f, { mode: 'path', delay: 0.8 + i * 0.1, p0: { x: i % 2 ? -50 : W + 50, y: 100 }, p1: { x: W / 2, y: 600 }, p2: { x: s.x, y: 350 }, slot: s }));
  }
  if (P.curses.includes('haunted') && Math.random() < 0.6) for (let i = 0; i < 3; i++) spawnEnemy('phantom', f, { mode: 'swarm', delay: 2 + i * 0.6, x: rand(60, W - 60), y: -50 });
}
function spawnEnemy(type, f, o) {
  const T = ETYPE[type];
  const hp = scaleHp(T.hp);
  const e = {
    type, f, x: o.x ?? o.p0.x, y: o.y ?? o.p0.y, hp, maxHp: hp, size: T.size, r: T.size * 0.38, armor: Math.min(0.6, T.armor + FACTION[f].armorAdd),
    xp: T.xp, salt: T.salt, mode: o.mode, delay: o.delay || 0, pt: 0, p0: o.p0, p1: o.p1, p2: o.p2, slot: o.slot, vx: 0, vy: 0,
    fireT: rand(1, T.fire + 1), st: {}, frozen: 0, stun: 0, stasis: 0, stasisStore: 0, brittle: 0, superAmp: 0, turned: 0, reactCd: 0,
    flash: 0, anim: Math.random() * 10, melted: false, summonT: 4, diveCd: rand(3, 8), lastHit: 10, noFireT: 0, shieldHp: 0, shieldMax: 0,
  };
  if (type === 'phantom') e.ghost = true;
  C.enemies.push(e); return e;
}
function spawnElite() {
  const b = C.battle;
  const e = spawnEnemy('heavy', b.faction, { mode: 'path', delay: 0, p0: { x: W / 2, y: -140 }, p1: { x: W / 2, y: 60 }, p2: { x: W / 2, y: 160 }, slot: { x: W / 2, y: 190 } });
  e.elite = true; e.size = 128; e.r = 48; e.hp = e.maxHp = [3800, 16000, 40000][b.act - 1] * (1 + 0.06 * b.row); e.xp = 30; e.salt = 18; e.armor = 0.2;
  playAnim('fx_warp_portal', W / 2, 190, 4, 10);
  e.shieldHp = e.shieldMax = e.maxHp * 0.35; e.pattern = 0; e.patT = 0; e.name = pick(ELITE_NAMES[b.faction]);
  C.bossRef = e;
  for (let i = 0; i < 4; i++) spawnEnemy('gunner', b.faction, { mode: 'path', delay: 1 + i * 0.2, p0: { x: i % 2 ? -40 : W + 40, y: 200 }, p1: { x: W / 2, y: 500 }, p2: { x: 100 + i * 110, y: 300 }, slot: { x: 105 + i * 110, y: 320 } });
}
const ELITE_NAMES = {
  corvane: ['Ironjaw Reaver', 'Crownbreaker Monitor', 'Corvane Tithe-Barge', 'Slag Marshal'],
  ashguard: ['Ashguard Praetor', 'Sunlance Centurion', 'Writ Enforcer', 'Ember Tribune'],
  lattice: ['Lattice Warden', 'Thought-Engine', 'Quieted Sentinel', 'Choir of Wires'],
};
const BOSSES = {
  1: { name: 'HARROWCROWN', sub: 'Dreadnought of House Corvane', hp: 28000, size: 220, sprite: 'boss_1' },
  2: { name: 'SUNSPEAR', sub: 'Battlecruiser of the Ashguard', hp: 100000, size: 230, sprite: 'boss_2' },
  3: { name: 'THE VOICE OF THE LATTICE', sub: 'What sleeps beneath the sand', hp: 240000, size: 240, sprite: 'boss_3' },
};
function spawnBoss(act) {
  const B = BOSSES[act];
  const f = C.battle.faction;
  const e = spawnEnemy('heavy', f, { mode: 'path', delay: 0.5, p0: { x: W / 2, y: -200 }, p1: { x: W / 2, y: 60 }, p2: { x: W / 2, y: 180 }, slot: { x: W / 2, y: 200 } });
  e.boss = act; e.size = B.size; e.r = B.size * 0.36; e.hp = e.maxHp = B.hp * (1 + 0.05 * (C.battle.ascend || 0)); e.armor = 0.15; e.xp = 80; e.salt = 60;
  e.name = B.name; e.sub = B.sub; e.phase = 1; e.patT = 0; e.pattern = 0; e.spin = 0; e.shieldHp = e.shieldMax = e.maxHp * 0.15;
  C.bossRef = e;
}

// ---------- Player firing ----------
function pDmg() { return P.S.dmg * (P.S.flags.stillsuit && P.still ? 1.35 : 1) * (P.S.flags.conflux ? 1 + 0.07 * distinctElems() : 1); }
function distinctElems() { let n = 0; for (const e of ELEMENT_IDS) if (P.hasElem(e)) n++; return n; }
function fireRate() { return P.S.rate * (P.S.flags.momentum && !P.still ? 1.2 : 1) * (P.evadeBuff > 0 ? 1.5 : 1); }
function addPB(o) {
  const b = Object.assign({ vx: 0, vy: -800, r: 5, dmg: 10, pierce: 0, life: 2, el: 'kinetic', hit: null, color: '#cfe8ff', age: 0, home: 0, kind: 'bolt', infuse: true }, o);
  b.r *= P.S.projSize; b.pierce += P.S.pierce;
  if (b.pierce > 0 || b.kind === 'wave' || b.kind === 'orb' || b.kind === 'flame') b.hit = new Set();
  // Prism: periodic random element
  C.shotCount++;
  if (b.src !== 'aux' && P.S.flags.prism && C.shotCount % (P.S.flags.prismfast ? 2 : 4) === 0) b.prism = pick(ELEMENT_IDS);
  C.pb.push(b); return b;
}
function updateWeapon(dt) {
  const Wd = WEAPONS[P.weapon], L = P.wlevel, S = P.S, w = S.w;
  const el = Wd.elem, col = ELEMENTS[el].color;
  const dmg = Wd.dmg * pDmg() * (1 + 0.08 * (L - 1)) * (1 + w.dmg);
  const spd = (Wd.speed || 800) * S.projSpeed;
  C.beamOn = Wd.kind === 'beam';
  C.fireT -= dt * fireRate();
  if (C.fireT > 0) return;
  C.fireT += 1 / Wd.rate;
  if (C.fireT < -0.2) C.fireT = 0;
  const x = P.x, y = P.y - 30;
  const xp = S.extraProj;
  switch (Wd.kind) {
    case 'stream': {
      const nRaw = 2 + Math.floor((L - 1) / 2) + w.extra + xp;
      const n = Math.min(7, nRaw), over = 1 + 0.18 * (nRaw - n); // streams beyond 7 fold into damage
      C.rimeCount = (C.rimeCount || 0) + 1;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2);
        const ang = off * (L >= 5 ? 0.06 : 0.035);
        addPB({ x: x + off * 12, y, vx: Math.sin(ang) * spd, vy: -Math.cos(ang) * spd, dmg: dmg * over, el, color: el === 'kinetic' ? '#a9e1ff' : col, r: 4 + (Wd.pierce ? 0 : 1), pierce: Wd.pierce || 0, home: w.home * 2, grow: w.grow, spr: 'proj_player' });
      }
      if (P.weapon === 'rime' && S.flags.hoarfrost && C.rimeCount % 6 === 0) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.14; addPB({ x, y, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, dmg: dmg * 0.8, el, color: col, r: 4, pierce: 1 }); }
      Audio2.play('shoot', 0.25, 1.2, 0.07);
      break;
    }
    case 'cone': {
      const n = Wd.pellets + L + w.extra + xp * 2, sp = Wd.spread + w.spread + L * 0.02;
      for (let i = 0; i < n; i++) { const a = -sp / 2 + sp * (i / Math.max(1, n - 1)) + rand(-0.03, 0.03); const s = spd * rand(0.85, 1.1); addPB({ x, y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, dmg, el, color: el === 'kinetic' ? '#ffd9a0' : col, r: 4, life: 1.15, pb: S.flags.pointblank }); }
      Audio2.play('shoot', 0.35, 0.8, 0.1);
      break;
    }
    case 'flame': {
      const n = 2 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) { const a = rand(-0.22, 0.22) * (1 + L * 0.03); const s = spd * rand(0.8, 1.15); addPB({ x: x + rand(-6, 6), y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, dmg, el, color: col, r: 9, life: Wd.range * (1 + w.range) * rand(0.85, 1.1), kind: 'flame', pierce: 2 }); }
      break;
    }
    case 'chain': {
      const jumps = Wd.chains + Math.floor(L / 2) + w.extra;
      const shots = 1 + (w.twin ? 1 : 0) + xp;
      const used = new Set();
      for (let s = 0; s < shots; s++) {
        const tgt = nearestEnemy(x, y, 760, used, true);
        if (!tgt) { C.bolts.push({ pts: [{ x, y }, { x: x + rand(-30, 30), y: y - 200 }], t: 0.1, color: col }); continue; }
        chainLightning({ x, y }, tgt, dmg, jumps, el, used, col);
      }
      Audio2.play('zap', 0.3, 1, 0.08);
      break;
    }
    case 'glob': {
      const n = 1 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 16, y, vx: (i - (n - 1) / 2) * 60, vy: -spd, dmg, el, color: col, r: 9, splash: Wd.splash * (1 + L * 0.05), kind: 'glob' });
      Audio2.play('blip', 0.3, 0.7, 0.1);
      break;
    }
    case 'orb': {
      const n = 1 + Math.floor((L - 1) / 3) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 40, y, vy: -spd, dmg, el, color: col, r: 18 * (1 + w.size) * (1 + L * 0.04), life: 2.6, kind: 'orb', pull: Wd.pull * (1 + w.size), tick: 0 });
      Audio2.play('warp', 0.25, 1.4, 0.2);
      break;
    }
    case 'beam': break; // handled continuously
    case 'rail': {
      const n = 1 + Math.floor((L - 1) / 5) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 18, y, vy: -spd, dmg: dmg, el, color: '#e9f6ff', r: 7, pierce: 99, kind: 'rail', life: 0.8 });
      C.shake = Math.max(C.shake, 3); Audio2.play('boom', 0.25, 2, 0.1);
      break;
    }
    case 'missile': {
      const n = Wd.count + Math.floor(L / 2) + w.extra + xp;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.35; addPB({ x, y, vx: Math.sin(a) * 300, vy: -Math.cos(a) * 200, dmg, el, color: col, r: 5, home: 7, kind: 'missile', life: 3, maxSpd: spd, splash: S.flags.clustermissile ? 45 : 0 }); }
      Audio2.play('shoot', 0.25, 0.6, 0.12);
      break;
    }
    case 'wave': {
      const reps = 1 + (w.twin ? 1 : 0);
      for (let k = 0; k < reps; k++) addPB({ x, y: y + k * 30, vy: -spd, dmg, el, color: col, r: 10, kind: 'wave', ww: 60 * (1 + w.size) * (1 + L * 0.05) + xp * 20, life: 1.8, pierce: 99 });
      Audio2.play('warp', 0.2, 1.8, 0.2);
      break;
    }
    case 'split': {
      const n = 1 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.12; addPB({ x, y, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, dmg, el, color: col, r: 6, kind: 'split', gen: 1 + w.gen }); }
      Audio2.play('shoot', 0.25, 1.5, 0.1);
      break;
    }
  }
}
function updateBeam(dt) {
  if (WEAPONS[P.weapon].kind !== 'beam') return;
  const Wd = WEAPONS[P.weapon], L = P.wlevel, S = P.S;
  const width = (Wd.width + L * 2.2) * (1 + S.w.size) + S.extraProj * 6;
  const dmgPerTick = Wd.dmg * pDmg() * (1 + 0.08 * (L - 1));
  C.beamTick = (C.beamTick || 0) - dt * fireRate();
  const tick = C.beamTick <= 0; if (tick) C.beamTick += 1 / Wd.rate;
  const beams = [{ x: P.x, w: width, m: 1 }];
  if (S.w.twin) { beams.push({ x: P.x - 26, w: width * 0.6, m: 0.4, ang: -0.18 }); beams.push({ x: P.x + 26, w: width * 0.6, m: 0.4, ang: 0.18 }); }
  C.beams = beams;
  if (!tick) return;
  for (const bm of beams) for (const e of C.enemies) {
    if (e.dead || e.delay > 0 || e.y > P.y || e.y < -40) continue;
    const bx = bm.x + (bm.ang || 0) * (P.y - e.y);
    if (Math.abs(e.x - bx) < bm.w / 2 + e.r) hitEnemy(e, dmgPerTick * bm.m, { el: 'veyl', canCrit: true, infuse: true, procMult: 0.25 });
  }
}
function chainLightning(from, tgt, dmg, jumps, el, used, col, decay = 0.85) {
  const pts = [{ x: from.x, y: from.y }];
  let cur = tgt, d = dmg, n = 0;
  const forever = P.S.flags.stormcrown;
  while (cur && (n <= jumps || (forever && n < 40))) {
    used.add(cur); pts.push({ x: cur.x, y: cur.y });
    hitEnemy(cur, d, { el, canCrit: true, infuse: true });
    d *= decay; n++;
    const nxt = nearestEnemy(cur.x, cur.y, 230, used);
    if (!nxt) { // nothing new to leap to: the remaining current grounds into the last target
      const rest = Math.min(4, jumps + 1 - n);
      if (rest > 0) { hitEnemy(cur, d * 0.6 * rest, { el, canCrit: true, infuse: false }); spark(cur.x, cur.y, col || '#ffe95a', 6); }
      break;
    }
    cur = nxt;
  }
  C.bolts.push({ pts, t: 0.14, color: col || '#ffe95a' });
}
function nearestEnemy(x, y, range, excl, above) {
  let best = null, bd = range * range;
  for (const e of C.enemies) {
    if (e.dead || e.delay > 0 || (excl && excl.has(e)) || e.y < -20) continue;
    if (above && e.y > y + 40) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---------- Auxiliary systems ----------
function updateAux(dt) {
  const S = P.S; const ar = S.auxRate, ad = S.auxDmg * pDmg();
  const tick = (k, period) => { C.auxT[k] = (C.auxT[k] ?? period * Math.random()) - dt * ar; if (C.auxT[k] <= 0) { C.auxT[k] += period; return true; } return false; };
  for (const a of P.aux) {
    switch (a) {
      case 'wingmen': {
        const n = S.flags.threedrones ? 3 : 2;
        P.drones = [];
        for (let i = 0; i < n; i++) { const side = i === 2 ? 0 : i === 0 ? -1 : 1; P.drones.push({ x: P.x + side * 46, y: P.y + (i === 2 ? 40 : 16) + Math.sin(C.t * 3 + i) * 4 }); }
        if (tick('wing', 0.32)) for (const d of P.drones) {
          const W0 = WEAPONS[P.weapon];
          addPB({ x: d.x, y: d.y - 10, vy: -900, dmg: W0.dmg * 0.35 * ad * (W0.kind === 'beam' ? 6 : W0.kind === 'flame' ? 3 : 1) * (W0.kind === 'rail' ? 0.4 : 1), el: W0.elem, color: ELEMENTS[W0.elem].color, r: 3.5, src: 'aux', infuse: !!S.flags.threedrones });
        }
        break;
      }
      case 'orbitals': {
        const n = 3 + (S.flags.morblades ? 2 : 0);
        P.blades = [];
        for (let i = 0; i < n; i++) { const a = C.t * 3.2 + i * TAU / n; P.blades.push({ x: P.x + Math.cos(a) * 62, y: P.y + Math.sin(a) * 62 }); }
        if (tick('orb', 0.12)) for (const bl of P.blades) for (const e of C.enemies) if (!e.dead && e.delay <= 0 && (e.x - bl.x) ** 2 + (e.y - bl.y) ** 2 < (e.r + 12) ** 2) hitEnemy(e, (6 + (S.flags.morblades ? S.armor * 5 : 0)) * ad, { el: 'kinetic', canCrit: true, src: 'aux' });
        for (const bl of P.blades) for (const b of C.eb) if (!b.dead && (b.x - bl.x) ** 2 + (b.y - bl.y) ** 2 < 150) b.dead = true;
        break;
      }
      case 'missiles': if (tick('mis', 1.2)) addPB({ x: P.x, y: P.y + 10, vx: rand(-200, 200), vy: 100, dmg: 22 * ad, el: 'thermal', color: '#ff9b5a', r: 5, home: 8, kind: 'missile', life: 3, maxSpd: 650, src: 'aux', infuse: false }); break;
      case 'pointdef': if (tick('pd', S.flags.pdfast ? 0.35 : 0.7)) {
        let best = null, bd = 260 * 260; for (const b of C.eb) { if (b.dead) continue; const d = (b.x - P.x) ** 2 + (b.y - P.y) ** 2; if (d < bd) { bd = d; best = b; } }
        if (best) { best.dead = true; C.bolts.push({ pts: [{ x: P.x, y: P.y - 10 }, { x: best.x, y: best.y }], t: 0.08, color: '#9fe8ff' }); spark(best.x, best.y, '#9fe8ff', 4); }
      } break;
      case 'tesla': if (tick('tes', 0.55)) { const t = nearestEnemy(P.x, P.y, 280); if (t) chainLightning({ x: P.x, y: P.y }, t, 14 * ad, 1, 'arc', new Set(), '#ffe95a'); } break;
      case 'mines': if (tick('mine', 1.6)) {
        const k = S.flags.minepairs ? 2 : 1;
        for (let i = 0; i < k; i++) C.zones.push({ kind: 'mine', x: P.x + (i ? 30 : -30) * (k - 1), y: P.y, vy: -60, t: 6, r: 12, dmg: 40 * ad, armed: 0.4 });
      } break;
      case 'gravwell': if (tick('grav', 6)) C.zones.push({ kind: 'well', x: P.x, y: P.y - 260, t: 2.5, r: 120 * S.area, dmg: 8 * ad, tick: 0, pull: 220, eatBullets: true }); break;
      case 'cryoaura': if (tick('frost', 0.5)) for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, P) < (150 * S.area) ** 2) applyStatus(e, 'cryo', 8 * ad, 0); break;
      case 'censer': if (tick('cen', 3)) { const cands = C.enemies.filter((e) => !e.dead && e.delay <= 0 && e.y > 0); shuffle(cands).slice(0, 3).forEach((e) => { applyStatus(e, 'veyl', 12 * ad, 0); C.bolts.push({ pts: [{ x: P.x, y: P.y }, { x: e.x, y: e.y }], t: 0.2, color: '#4fb8ff' }); }); } break;
      case 'flamewake': if (tick('wake', 0.18)) C.zones.push({ kind: 'fire', x: P.x + rand(-8, 8), y: P.y + 30, vy: 40, t: 1.6, r: 22 * S.area, dmg: 5 * ad, tick: 0 }); break;
    }
  }
}

// ---------- Damage, statuses, reactions ----------
function stAct(e, el) { const s = e.st[el]; return s && s.t > 0; }
function hitEnemy(e, base, o = {}) {
  if (e.dead || e.delay > 0) return 0;
  const S = P.S;
  let dmg = base, crit = false;
  if (o.canCrit) {
    const cc = S.crit + (S.flags.stillsuit && P.still ? 0.15 : 0);
    if (e.brittle > 0 || Math.random() < cc) { crit = true; dmg *= S.critMult; }
  }
  let amp = 1;
  if (stAct(e, 'arc')) amp += S.shockAmp;
  if (stAct(e, 'void')) amp += S.riftAmp;
  if (e.superAmp > 0) amp += 0.25;
  if (e.frozen > 0) amp += S.frozenAmp + (S.flags.permafrost ? 0.35 : 0);
  if (S.flags.necrosis && stAct(e, 'toxin')) amp += 0.02 * e.st.toxin.stacks;
  for (const el of ELEMENT_IDS) if (S.vsStatus[el] && stAct(e, el)) amp += S.vsStatus[el];
  if (o.pb && P) { const d = Math.sqrt(dist2(e, P)); amp += Math.max(0, 0.8 * (1 - d / 300)); }
  dmg *= amp;
  let arm = e.armor;
  if (stAct(e, 'toxin')) arm -= 0.04 * e.st.toxin.stacks * (S.flags.deepcorrode ? 2 : 1);
  if (o.el === 'kinetic') arm *= 0.5;
  dmg *= 1 - clamp(arm, 0, 0.75);
  if (e.shieldHp > 0 && o.src !== 'dot') {
    const sd = dmg * (o.el === 'kinetic' ? 2 : 1);
    C.dmgDone = (C.dmgDone || 0) + Math.min(sd, e.shieldHp); e.shieldFlash = 0.35; e.shieldHp -= sd; if (e.shieldHp < 0) { dmg = -e.shieldHp / (o.el === 'kinetic' ? 2 : 1); e.shieldHp = 0; spark(e.x, e.y, '#9fe8ff', 14); } else dmg = 0;
  }
  if (e.stasis > 0) { e.stasisStore += dmg; return dmg; }
  if (e.ghost && !o.el) dmg *= 0.5;
  e.hp -= dmg; e.flash = 0.06; e.lastHit = base; C.dmgDone = (C.dmgDone || 0) + dmg; if (C.dmgBy) { const k = (o.src || 'hit') + (o.src === 'react' ? ':' + C.curReact : ''); C.dmgBy[k] = (C.dmgBy[k] || 0) + dmg; }
  if (dmg > 0 && (crit || dmg > 25 || Math.random() < 0.25)) addText(e.x + rand(-10, 10), e.y - e.r, Math.round(dmg), crit ? '#ffd36a' : o.color || '#fff', crit ? 1.3 : 1);
  if (stAct(e, 'veyl') && o.src !== 'echo' && o.src !== 'react') { const sv = e.st.veyl; sv.store += dmg * S.echoStore * (S.flags.prescience ? 2 : 1); if (e.boss || e.elite) sv.store = Math.min(sv.store, e.maxHp * 0.04); }
  // statuses
  if (o.src !== 'dot' && o.src !== 'echo' && o.src !== 'react') {
    const pm = o.procMult ?? 1;
    const els = new Set();
    if (o.el && o.el !== 'kinetic') els.add(o.el);
    if (o.prism) els.add(o.prism);
    if (o.infuse !== false) for (const el of ELEMENT_IDS) if (S.infuse[el] > 0 && Math.random() < S.infuse[el] * pm) els.add(el);
    if (crit && P.hull.passive === 'stormwalker') for (const el of ELEMENT_IDS) if (S.infuse[el] > 0 || WEAPONS[P.weapon].elem === el) els.add(el);
    for (const el of els) applyStatus(e, el, base, 0);
    C.hits++;
    const capN = S.flags.capfaster ? 10 : S.flags.capfast ? 15 : 30;
    if (S.flags.capacitor && C.hits % capN === 0) nova(e.x, e.y, 'arc', base * 2, 140);
    if (S.flags.skybolt && Math.random() < 0.1) { C.bolts.push({ pts: [{ x: e.x + rand(-20, 20), y: -10 }, { x: e.x, y: e.y }], t: 0.15, color: '#fff7a0' }); hitEnemy(e, base * 1.2, { src: 'react' }); applyStatus(e, 'arc', base, 0); }
    if (S.flags.microhole && Math.random() < 0.05) C.zones.push({ kind: 'well', x: e.x, y: e.y, t: 1, r: 60 * S.area, dmg: base * 0.3, tick: 0, pull: 160 });
    if (crit && S.flags.critstun) e.stun = Math.max(e.stun, 0.3 * S.ccDur);
    if (crit && S.flags.chorusblade && o.src !== 'blade') { const t = nearestEnemy(e.x, e.y, 400, new Set([e])); if (t) { C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: t.x, y: t.y }], t: 0.12, color: '#ffffff' }); hitEnemy(t, base, { src: 'blade', el: 'kinetic' }); } }
  }
  if (S.flags.execute && !e.boss && !e.elite && e.hp > 0 && e.hp < e.maxHp * 0.12) { e.hp = 0; addText(e.x, e.y - 20, 'EXECUTE', '#ff5a4a', 1); }
  if (e.hp <= 0) killEnemy(e);
  return dmg;
}
const BASE_DUR = { thermal: 3, cryo: 3, arc: 3, toxin: 4, void: 4 };
function applyStatus(e, el, hitDmg, depth) {
  if (e.dead) return;
  const S = P.S;
  // Reaction check: another live status meets this one
  for (const other of ELEMENT_IDS) {
    if (other === el || !stAct(e, other)) continue;
    if (e.reactCd > 0) break;
    react(e, el, other, hitDmg, depth);
    if (S.flags.catalyst) { e.reactCd = 0.6; break; }
    if (other === 'veyl') e.st.veyl = null; else e.st[other] = null;
    return;
  }
  const pot = S.pot[el], dur = (BASE_DUR[el] || 3) * S.dur[el];
  const s = e.st[el] || (e.st[el] = { stacks: 0, t: 0, tick: 0, base: 0, store: 0 });
  if (s.t <= 0) { s.stacks = 0; s.store = 0; }
  switch (el) {
    case 'thermal':
      s.stacks = Math.min(5, s.stacks + 1); s.t = dur; s.base = Math.max(s.base * 0.6, hitDmg);
      if (S.flags.meltdown && s.stacks >= 5 && !e.melted) { e.melted = true; aoe(e.x, e.y, 80 * S.area, hitDmg * 2.5 * pot, 'thermal'); ring(e.x, e.y, 80 * S.area, '#ff7a2e'); }
      break;
    case 'cryo':
      s.stacks += S.flags.doublechill ? 2 : 1; s.t = dur;
      if (s.stacks >= (S.flags.quickfreeze ? 3 : 5) && e.frozen <= 0 && !e.boss) { e.frozen = 1.2 * pot * (S.flags.permafrost ? 2 : 1) * S.ccDur; s.stacks = 0; spark(e.x, e.y, '#bff4ff', 8); }
      else if (s.stacks >= 5 && e.boss) { s.stacks = 0; e.stun = 0.25; }
      break;
    case 'arc': {
      s.t = dur;
      const n = S.arcJumps + (S.flags.arcfork ? 2 * S.flags.arcfork : 0);
      const used = new Set([e]);
      let cur = e;
      for (let i = 0; i < n; i++) { const t = nearestEnemy(cur.x, cur.y, 170, used); if (!t) break; used.add(t); C.bolts.push({ pts: [{ x: cur.x, y: cur.y }, { x: t.x, y: t.y }], t: 0.1, color: '#ffe95a' }); hitEnemy(t, hitDmg * 0.35 * pot, { src: 'react', color: '#ffe95a' }); cur = t; }
      break;
    }
    case 'toxin': s.stacks = Math.min(S.toxinCap + (S.flags.necrosis ? 10 : 0), s.stacks + 1); s.t = dur; s.base = Math.max(s.base * 0.8, hitDmg); break;
    case 'void': s.t = dur; s.base = Math.max(s.base, hitDmg); break;
    case 'veyl': if (s.t <= 0) { s.t = S.echoDelay; s.store = hitDmg * 0.5; } break;
  }
}
function rAmp(k) { const S = P.S; return S.reactDmg * (S.reactAmp[k] || 1); }
function react(e, a, b, hitDmg, depth = 0) {
  const k = reactionKey(a, b), R = REACTIONS[k], S = P.S;
  C.curReact = k;
  const base = Math.max(8, hitDmg) * rAmp(k);
  const durM = 1 + ((S.reactAmp[k] || 1) - 1) * 0.5;
  const A = S.area;
  if (Codex.discover('reaction', k) && window.UI) UI.toast('NEW REACTION — ' + R.name, R.color);
  addText(e.x, e.y - e.r - 14, R.name.toUpperCase(), R.color, 1.1, true);
  Audio2.play('reaction', 0.35, 1, 0.08);
  const near = (r) => C.enemies.filter((o) => !o.dead && o !== e && o.delay <= 0 && dist2(o, e) < r * r);
  switch (k) {
    case 'cryo+thermal': hitEnemy(e, base * 3, { src: 'react' }); ring(e.x, e.y, 50, R.color); if (S.flags.shockburst) aoe(e.x, e.y, 70 * A, base * 1.5, null, e); break;
    case 'arc+thermal': aoe(e.x, e.y, 75 * A, base * 1.5); ring(e.x, e.y, 75 * A, R.color); C.shake = Math.max(C.shake, 4); break;
    case 'thermal+toxin': {
      const st = e.st.toxin ? e.st.toxin.stacks : 3;
      hitEnemy(e, base * 0.4 * Math.max(3, st), { src: 'react' });
      for (const o of near(120 * A)) { applyStatusRaw(o, 'thermal', base); }
      ring(e.x, e.y, 120 * A, R.color); break;
    }
    case 'thermal+void': C.zones.push({ kind: 'sun', x: e.x, y: e.y, t: 2.5 * durM * (S.flags.blacksun ? 2 : 1), r: 80 * A, dmg: base * 0.8, tick: 0, pull: 140 * (S.flags.blacksun ? 2 : 1) }); break;
    case 'thermal+veyl': {
      const store = e.st.veyl ? e.st.veyl.store : 0;
      if (e.st.veyl) e.st.veyl.store = 0;
      hitEnemy(e, base + store * 2, { src: 'react' });
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; addPB({ x: e.x, y: e.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, dmg: base * 0.4, el: 'thermal', color: '#ffd1a0', r: 5, life: 0.6, src: 'aux', infuse: false, raw: true }); }
      break;
    }
    case 'arc+cryo': e.stun = Math.max(e.stun, (e.boss ? 0.3 : 0.8) * S.ccDur * durM); e.superAmp = 4 * durM; hitEnemy(e, base * 0.8, { src: 'react' }); spark(e.x, e.y, R.color, 10); break;
    case 'cryo+toxin': e.brittle = 3 * durM; spark(e.x, e.y, R.color, 10); hitEnemy(e, base * 0.6, { src: 'react' }); break;
    case 'cryo+void': if (!e.boss) { e.stasis = 2 * durM; e.stasisStore = base; } else hitEnemy(e, base * 2, { src: 'react' }); ring(e.x, e.y, e.r + 10, R.color); break;
    case 'cryo+veyl': for (let i = 0; i < 6; i++) { const a = i * TAU / 6; addPB({ x: e.x, y: e.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, dmg: base * 0.6, el: 'cryo', color: '#bfe9ff', r: 5, life: 0.7, pierce: 1, src: 'aux', infuse: false, raw: true }); } break;
    case 'arc+toxin': { const st = Math.max(3, e.st.toxin ? e.st.toxin.stacks : 3); for (const o of near(170 * A).slice(0, 4)) { for (let i = 0; i < st; i++) applyStatusRaw(o, 'toxin', base); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.15, color: R.color }); } hitEnemy(e, base * 0.5, { src: 'react' }); break; }
    case 'arc+void': for (let i = 0; i < 5; i++) { const pool = near(240 * A); const t = pool.length ? pick(pool) : e; C.bolts.push({ pts: [{ x: t.x + rand(-30, 30), y: t.y - 160 }, { x: t.x, y: t.y }], t: 0.18, color: R.color }); hitEnemy(t, base * 0.8, { src: 'react' }); } break;
    case 'arc+veyl': for (const o of C.enemies) if (!o.dead && stAct(o, 'veyl')) { C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.15, color: R.color }); hitEnemy(o, base * 0.8, { src: 'react' }); } hitEnemy(e, base * 0.8, { src: 'react' }); break;
    case 'toxin+void': C.zones.push({ kind: 'blight', x: e.x, y: e.y, t: 3 * durM, r: 75 * A, dmg: base * 0.9, tick: 0 }); break;
    case 'toxin+veyl': if (!e.boss) e.turned = (S.flags.plaguedreams ? 6 : 3) * durM; else hitEnemy(e, base * 2, { src: 'react' }); break;
    case 'veyl+void': hitEnemy(e, base * 5, { src: 'react' }); C.flash = 0.12; ring(e.x, e.y, 70, '#ffffff'); spark(e.x, e.y, '#ffffff', 16); break;
  }
  if (S.flags.crown && !e.dead) { const s = e.st.veyl || (e.st.veyl = { stacks: 0, t: 0, store: 0 }); if (s.t <= 0) { s.t = S.echoDelay; s.store = base * 0.5; } }
  if (S.flags.aegis && P.shield < S.shieldMax && Math.random() < 0.15) P.shield++;
  if (S.flags.cascade && depth < 2 && Math.random() < 0.35) { const t = nearestEnemy(e.x, e.y, 200, new Set([e])); if (t) react(t, a, b, hitDmg * 0.8, depth + 1); }
}
// Status application without reaction checks (used by spreading effects)
function applyStatusRaw(e, el, hitDmg) {
  const S = P.S, s = e.st[el] || (e.st[el] = { stacks: 0, t: 0, tick: 0, base: 0, store: 0 });
  if (s.t <= 0) s.stacks = 0;
  s.t = (BASE_DUR[el] || 3) * S.dur[el]; s.base = Math.max(s.base, hitDmg * 0.6);
  s.stacks = Math.min(el === 'thermal' ? 5 : S.toxinCap + (S.flags.necrosis ? 10 : 0), s.stacks + 1);
  if (el === 'veyl') { s.t = S.echoDelay; s.store = s.store || hitDmg * 0.3; }
}
function aoe(x, y, r, dmg, el, excl) {
  for (const e of C.enemies) if (!e.dead && e !== excl && e.delay <= 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) { hitEnemy(e, dmg, { src: 'react' }); if (el) applyStatusRaw(e, el, dmg); }
}
function nova(x, y, el, dmg, r) {
  ring(x, y, r, ELEMENTS[el].color);
  for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, { x, y }) < r * r) { hitEnemy(e, dmg, { src: 'react' }); applyStatus(e, el, dmg, 2); }
}
function updateStatuses(e, dt) {
  const S = P.S;
  e.reactCd -= dt; e.brittle -= dt; e.superAmp -= dt;
  const th = e.st.thermal;
  if (th && th.t > 0) {
    th.t -= dt; th.tick -= dt;
    const per = S.flags.fastburn ? 0.25 : 0.5;
    if (th.tick <= 0) { th.tick += per; hitEnemy(e, th.base * 0.2 * per * 2 * th.stacks * S.pot.thermal, { src: 'dot', color: '#ff9b5a' }); }
  }
  const cr = e.st.cryo; if (cr && cr.t > 0) cr.t -= dt;
  const ar = e.st.arc; if (ar && ar.t > 0) ar.t -= dt;
  const tx = e.st.toxin;
  if (tx && tx.t > 0) {
    tx.t -= dt; tx.tick -= dt;
    const per = S.flags.fasttoxin ? 0.25 : 0.5;
    if (tx.tick <= 0) {
      tx.tick += per;
      const d = tx.stacks * (0.8 + 0.07 * tx.base) * S.pot.toxin * per;
      hitEnemy(e, d, { src: 'dot', color: '#8dff5a' });
      if (S.flags.plaguewind) for (const o of C.enemies) if (o !== e && !o.dead && o.delay <= 0 && dist2(o, e) < 8100) hitEnemy(o, d * 0.5, { src: 'dot', color: '#8dff5a' });
    }
  }
  const vd = e.st.void; if (vd && vd.t > 0) vd.t -= dt;
  const vy = e.st.veyl;
  if (vy && vy.t > 0) {
    vy.t -= dt;
    if (vy.t <= 0 && !e.dead) {
      const d = Math.max(4, vy.store) * S.pot.veyl;
      ring(e.x, e.y, 34, '#4fb8ff');
      hitEnemy(e, d, { src: 'echo', color: '#4fb8ff' });
      if (S.flags.foldsight && !e.dead) for (const el of ELEMENT_IDS) if (el !== 'veyl' && S.infuse[el] > 0) applyStatus(e, el, d, 1);
      if (S.flags.echoleap) { const t = nearestEnemy(e.x, e.y, 200, new Set([e])); if (t) { C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: t.x, y: t.y }], t: 0.15, color: '#4fb8ff' }); hitEnemy(t, d * 0.6, { src: 'echo' }); } }
    }
  }
  if (e.stasis > 0) { e.stasis -= dt; if (e.stasis <= 0) { const d = e.stasisStore * 1.5; e.stasisStore = 0; hitEnemy(e, d, { src: 'react', color: '#9aa9ff' }); ring(e.x, e.y, 40, '#9aa9ff'); } }
  if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0 && S.flags.winterwrit) e.noFireT = 3; }
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  const S = P.S;
  P.kills++; if (C.battle) C.battle.kills++;
  if (!playAnim(shipBase(e) + '_destroy', e.x, e.y, 2)) boom(e.x, e.y, e.size); else { spark(e.x, e.y, '#ffd08a', 8); if (e.size > 60) C.shake = Math.max(C.shake, e.size / 14); Audio2.play(e.size > 80 ? 'boom' : 'explode', e.size > 80 ? 0.6 : 0.3, rand(0.9, 1.2), 0.04); }
  if (!e.sweep) {
    const xpv = e.xp * S.xpGain;
    for (let i = 0, n = Math.min(6, Math.ceil(xpv / 2)); i < n; i++) C.pickups.push({ kind: 'xp', x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), vx: rand(-60, 60), vy: rand(-80, 20), v: xpv / n });
    if (Math.random() < Math.min(1, e.salt * 0.5)) C.pickups.push({ kind: 'salt', x: e.x, y: e.y, vx: rand(-40, 40), vy: rand(-60, 0), v: Math.max(1, Math.round(e.salt * 1.4 * S.saltGain)) });
    const coreCh = (e.elite || e.boss ? 1 : e.type === 'heavy' || e.type === 'carrier' ? 0.08 : 0.012) * (S.flags.salvage ? 1.4 : 1);
    const owed = C.battle && !C.battle.coreGiven && C.waveIdx >= 2 && C.battle.kind === 'battle' && (C.battle.act === 1 ? C.battle.row <= 2 : C.battle.row <= 1);
    if (owed || Math.random() < coreCh) { if (C.battle) C.battle.coreGiven = true; C.pickups.push({ kind: 'core', x: e.x, y: e.y, vx: 0, vy: -40 }); }
    if (Math.random() < 0.015) C.pickups.push({ kind: 'heal', x: e.x, y: e.y, vx: 0, vy: -30 });
  }
  // On-death mechanics
  if (stAct(e, 'void')) implode(e.x, e.y, e.st.void.base || e.lastHit, 1);
  if (stAct(e, 'thermal') && S.flags.wildfire) { const used = new Set([e]); for (let i = 0; i < 1 + (S.flags.wildfire > 1 ? 1 : 0) + (S.flags.wildfire ? 1 : 0); i++) { const t = nearestEnemy(e.x, e.y, 180, used); if (!t) break; used.add(t); applyStatusRaw(t, 'thermal', e.st.thermal.base); } }
  if ((stAct(e, 'toxin') && S.flags.pandemic) || S.flags.gravegarden) {
    const st = Math.max(2, Math.floor((e.st.toxin && e.st.toxin.t > 0 ? e.st.toxin.stacks : 2) / 2));
    for (const o of C.enemies) if (!o.dead && o.delay <= 0 && dist2(o, e) < 14400) for (let i = 0; i < st; i++) applyStatusRaw(o, 'toxin', e.lastHit);
  }
  if (e.frozen > 0 && S.flags.shatter) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; addPB({ x: e.x, y: e.y, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, dmg: e.lastHit * 0.8, el: 'cryo', color: '#bff4ff', r: 5, life: 0.6, src: 'aux', infuse: false, freeze: S.flags.shardfreeze, raw: true }); }
  if (S.flags.voidseed && Math.random() < 0.1) C.zones.push({ kind: 'well', x: e.x, y: e.y, t: 2, r: 100 * S.area, dmg: e.lastHit * 0.4, tick: 0, pull: 240 });
  if (e.turned > 0 && S.flags.plaguedreams) for (const o of C.enemies) if (!o.dead && dist2(o, e) < 10000) for (let i = 0; i < 4; i++) applyStatusRaw(o, 'toxin', e.lastHit);
  if (S.flags.bloodprice && P.kills % 8 === 0) P.heal(1 * S.healMult);
  if (e === C.bossRef) { C.bossRef = null; C.shake = 14; C.flash = 0.3; for (let i = 0; i < 10; i++) setTimeout(() => boom(e.x + rand(-80, 80), e.y + rand(-60, 60), 120), i * 90); Audio2.play('boom', 0.9, 0.7, 0); for (const o of C.enemies) if (!o.dead && e.boss) killEnemy(o); C.eb.length = 0; }
}
function implode(x, y, base, scale) {
  const S = P.S;
  const r = 70 * S.implodeSize * S.area * (S.flags.horizon ? 1.6 : 1) * scale;
  const d = base * 1.5 * (S.flags.horizon ? 2 : 1) * scale;
  ring(x, y, r, '#b46bff', true);
  for (const o of C.enemies) if (!o.dead && o.delay <= 0 && dist2(o, { x, y }) < r * r) { const dx = x - o.x, dy = y - o.y; if (!o.boss) { o.x += dx * 0.35; o.y += dy * 0.35; } hitEnemy(o, d, { src: 'react', color: '#b46bff' }); }
  if (S.flags.voidhunger) { for (const b of C.eb) if ((b.x - x) ** 2 + (b.y - y) ** 2 < r * r) b.dead = true; P.heal(1 * S.healMult); }
  if (S.flags.doubleimplode && scale >= 1) setTimeout(() => { if (C.battle) implode(x, y, base, 0.5); }, 250);
}

// ---------- Enemy behaviour ----------
function eShoot(e, ang, spd, n = 1, spread = 0, r = 5) {
  if (e.turned > 0 || e.noFireT > 0) return;
  const F = FACTION[e.f]; const s = spd * F.bspd * (1 - P.S.bulletSlow) * (P.S.flags.winterwrit ? 0.7 : 1) * (0.9 + 0.1 * C.battle.act);
  for (let i = 0; i < n; i++) {
    const a = ang + (n > 1 ? -spread / 2 + spread * i / (n - 1) : 0);
    C.eb.push({ x: e.x, y: e.y + e.r * 0.5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r, color: F.bullet, dmg: 7 + 4 * C.battle.act, life: 8 });
  }
}
const aimAt = (e) => Math.atan2(P.y - e.y, P.x - e.x);
function bezier(p0, p1, p2, p3, t) { const u = 1 - t; return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y }; }
function updateEnemy(e, dt) {
  if (e.delay > 0) { e.delay -= dt; return; }
  updateStatuses(e, dt);
  if (e.dead) return;
  e.flash -= dt; e.anim += dt; e.noFireT -= dt; e.shieldFlash = (e.shieldFlash || 0) - dt;
  const slowF = 1 - Math.min(0.6, (stAct(e, 'cryo') ? e.st.cryo.stacks * 0.08 * P.S.pot.cryo : 0));
  const held = e.frozen > 0 || e.stun > 0 || e.stasis > 0;
  if (e.stun > 0) e.stun -= dt;
  if (held) return;
  const sdt = dt * slowF;
  const sway = Math.sin(C.t * 0.7) * 34, bob = Math.sin(C.t * 1.7 + e.slot?.x * 0.05) * 6;
  if (e.turned > 0) {
    e.turned -= dt;
    const t = C.enemies.find((o) => o !== e && !o.dead && o.delay <= 0 && o.turned <= 0);
    if (t) { const a = Math.atan2(t.y - e.y, t.x - e.x); e.x += Math.cos(a) * 220 * sdt; e.y += Math.sin(a) * 220 * sdt; if (dist2(e, t) < (e.r + t.r) ** 2) hitEnemy(t, (20 + e.maxHp * 0.3) * dt * 2, { src: 'dot', color: '#c6ffee' }); }
    return;
  }
  if (e.boss || e.elite) return updateBigShip(e, sdt, dt);
  switch (e.mode) {
    case 'path': {
      e.pt += sdt / 1.7 * ETYPE[e.type].speed;
      const tgt = { x: e.slot.x + sway, y: e.slot.y + bob };
      const p = bezier(e.p0, e.p1, e.p2, tgt, Math.min(1, e.pt));
      e.ang = Math.atan2(p.y - e.y, p.x - e.x); e.x = p.x; e.y = p.y;
      if (e.pt >= 1) { e.mode = 'form'; e.ang = null; }
      break;
    }
    case 'form': {
      e.x = lerp(e.x, e.slot.x + sway, 0.1); e.y = lerp(e.y, e.slot.y + bob, 0.1);
      e.diveCd -= sdt;
      const divers = C.enemies.filter((o) => o.mode === 'dive').length;
      const few = C.enemies.length <= 6;
      if (e.diveCd <= 0 && (e.type === 'fighter' || e.type === 'diver' || (few && e.type === 'gunner')) && (divers < 2 + C.battle.act || few)) { e.mode = 'dive'; e.dv = { t: 0, sx: e.x }; e.diveCd = few ? rand(1.5, 3) : rand(4, 8); }
      if (few && e.diveCd > 3) e.diveCd = rand(0.5, 2.5);
      break;
    }
    case 'dive': {
      e.dv.t += sdt;
      const spd = 260 * ETYPE[e.type].speed * (0.9 + 0.12 * C.battle.act);
      if (e.dv.t < 0.5) { e.y -= 60 * sdt; e.x += Math.sin(e.dv.t * 8) * 2; }
      else { const tx = e.dv.t < 1.6 ? P.x : e.x; const a = Math.atan2(H + 100 - e.y, (tx - e.x) * 1.6); e.x += Math.cos(a) * spd * sdt; e.y += Math.max(0.5, Math.sin(a)) * spd * sdt; e.ang = Math.PI / 2 - (tx - e.x) * 0.002; }
      if (e.type === 'fighter' && e.dv.t > 0.6 && !e.dv.shot) { e.dv.shot = true; eShoot(e, aimAt(e), 300); }
      if (e.y > H + 60) { e.y = -50; e.x = rand(60, W - 60); e.mode = 'path'; e.pt = 0; e.p0 = { x: e.x, y: -50 }; e.p1 = { x: e.x, y: 100 }; e.p2 = { x: e.slot.x, y: e.slot.y - 60 }; e.ang = null; }
      break;
    }
    case 'swarm': {
      const spd = 210 * ETYPE[e.type].speed;
      e.vx = lerp(e.vx, clamp(P.x - e.x, -1, 1) * 120, 0.03); e.x += e.vx * sdt; e.y += spd * sdt;
      if (e.y > H + 50) { e.y = -40; e.x = rand(40, W - 40); }
      break;
    }
  }
  // firing
  e.fireT -= sdt;
  if (e.fireT <= 0 && e.y > 20 && e.y < H * 0.7 && e.mode !== 'path') {
    const T = ETYPE[e.type]; e.fireT = T.fire * rand(0.8, 1.4) / (0.7 + 0.3 * C.battle.act);
    if (e.type === 'fighter') { if (Math.random() < 0.75) eShoot(e, aimAt(e), 270); }
    else if (e.type === 'gunner') { eShoot(e, aimAt(e), 300, C.battle.act >= 2 ? 3 : 2, 0.22); }
    else if (e.type === 'heavy') { eShoot(e, Math.PI / 2, 230, 5 + C.battle.act, 1.1, 6); }
    else if (e.type === 'carrier') { for (let i = 0; i < 14; i++) eShoot(e, i * TAU / 14 + C.t, 180, 1, 0, 6); }
  }
  if (e.type === 'carrier') {
    e.summonT -= sdt;
    if (e.summonT <= 0 && C.enemies.length < 40) { e.summonT = 4.5; for (let i = 0; i < 3; i++) spawnEnemy('diver', e.f, { mode: 'swarm', delay: i * 0.25, x: e.x + (i - 1) * 30, y: e.y + 30 }); }
  }
}
function updateBigShip(e, sdt, dt) {
  if (e.mode === 'path') {
    e.pt += sdt / 2.4;
    const p = bezier(e.p0, e.p1, e.p2, e.slot, Math.min(1, e.pt)); e.x = p.x; e.y = p.y;
    if (e.pt >= 1) { e.mode = 'hover'; if (e.boss && window.UI) UI.bossBanner(e); }
    return;
  }
  e.x = W / 2 + Math.sin(C.t * 0.45) * (W / 2 - e.size * 0.45); e.y = e.slot.y + Math.sin(C.t * 0.9) * 18;
  e.patT -= sdt;
  const act = e.boss || C.battle.act;
  if (e.boss) {
    const fr = e.hp / e.maxHp;
    const ph = fr > 0.66 ? 1 : fr > 0.33 ? 2 : 3;
    if (ph !== e.phase) { e.phase = ph; e.shieldHp = e.shieldMax * 0.6; C.eb.length = 0; ring(e.x, e.y, 200, '#fff'); if (window.UI) UI.bossPhase(e); }
  }
  e.spin += sdt * (e.boss === 3 ? 1.6 : 1.1);
  if (e.patT > 0) return;
  const ph = e.phase || 1;
  const pats = e.boss ? BOSS_PATTERNS[e.boss][ph - 1] : ['fan', 'ring', 'aimed3', 'summon'];
  const name = pats[e.pattern++ % pats.length];
  runPattern(e, name, act);
}
const BOSS_PATTERNS = {
  1: [['fan', 'aimed3', 'summon', 'fan'], ['ring', 'fan', 'lasers', 'summon'], ['spiral', 'lasers', 'ring2', 'fan']],
  2: [['aimedStream', 'fan', 'lasers'], ['sweepLaser', 'ring', 'aimedStream', 'summon'], ['spiral', 'sweepLaser', 'ring2', 'aimedStream']],
  3: [['ring2', 'spiral', 'summon'], ['lattice', 'lasers', 'spiral', 'ring2'], ['doubleSpiral', 'lattice', 'sweepLaser', 'ring2', 'summon']],
};
function runPattern(e, name, act) {
  const a0 = aimAt(e);
  switch (name) {
    case 'fan': eShoot(e, a0, 250, 9 + act, 1.4, 6); e.patT = 1.3; break;
    case 'aimed3': for (let i = 0; i < 3; i++) setTimeout(() => !e.dead && C.battle && eShoot(e, aimAt(e), 340, 3, 0.18), i * 160); e.patT = 1.1; break;
    case 'aimedStream': for (let i = 0; i < 8; i++) setTimeout(() => !e.dead && C.battle && eShoot(e, aimAt(e) + rand(-0.08, 0.08), 420, 1, 0, 5), i * 70); e.patT = 1; break;
    case 'ring': for (let i = 0; i < 22; i++) eShoot(e, i * TAU / 22 + e.spin, 200, 1, 0, 6); e.patT = 1.2; break;
    case 'ring2': for (let k = 0; k < 2; k++) setTimeout(() => { if (e.dead || !C.battle) return; for (let i = 0; i < 26; i++) eShoot(e, i * TAU / 26 + k * 0.12 + e.spin, 170 + k * 50, 1, 0, 6); }, k * 260); e.patT = 1.5; break;
    case 'spiral': { let n = 0; const iv = setInterval(() => { if (e.dead || !C.battle || n++ > 26) return clearInterval(iv); for (let k = 0; k < 3; k++) eShoot(e, e.spin * 2.4 + n * 0.32 + k * TAU / 3, 220, 1, 0, 5); }, 70); e.patT = 2.4; break; }
    case 'doubleSpiral': { let n = 0; const iv = setInterval(() => { if (e.dead || !C.battle || n++ > 34) return clearInterval(iv); for (let k = 0; k < 4; k++) { eShoot(e, n * 0.27 + k * TAU / 4, 210, 1, 0, 5); eShoot(e, -n * 0.27 + k * TAU / 4, 170, 1, 0, 5); } }, 80); e.patT = 3; break; }
    case 'lasers': { const xs = [P.x, rand(40, W - 40), rand(40, W - 40)].slice(0, 1 + act); for (const x of xs) C.zones.push({ kind: 'elaser', x, y: 0, w: 36, warn: 0.9, t: 1.7, hit: false }); e.patT = 1.6; break; }
    case 'sweepLaser': C.zones.push({ kind: 'elaser', x: e.x, y: 0, w: 46, warn: 0.9, t: 2.8, sweep: P.x > e.x ? 170 : -170, hit: false }); e.patT = 2.2; break;
    case 'lattice': for (let i = 0; i < 7; i++) C.zones.push({ kind: 'elaser', x: 40 + i * 76 + (e.pattern % 2) * 38, y: 0, w: 22, warn: 1.1, t: 1.8, hit: false }); e.patT = 2.4; break;
    case 'summon': if (C.enemies.length < 30) for (let i = 0; i < 4 + act; i++) spawnEnemy(i % 2 ? 'diver' : 'fighter', e.f, { mode: 'swarm', delay: i * 0.2, x: e.x + rand(-80, 80), y: e.y + 40 }); e.patT = 1.2; break;
  }
}

// ---------- Effects ----------
function spark(x, y, color, n = 6) { for (let i = 0; i < n && C.fx.length < 700; i++) { const a = rand(0, TAU), s = rand(60, 260); C.fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(0.2, 0.5), t0: 0.5, color, r: rand(1.5, 3) }); } }
function ring(x, y, r, color, inward) { C.fx.push({ k: 'ring', x, y, r, t: 0.35, t0: 0.35, color, inward }); }
function boom(x, y, size) {
  if (!playAnim('fx_explosion', x, y, Math.max(1, Math.round(size / 40)))) C.fx.push({ k: 'boom', x, y, size: size * 1.3, t: 0.5, t0: 0.5, f: 0 });
  spark(x, y, '#ffd08a', Math.min(18, 6 + size / 8));
  if (size > 60) C.shake = Math.max(C.shake, size / 14);
  Audio2.play(size > 80 ? 'boom' : 'explode', size > 80 ? 0.6 : 0.3, rand(0.9, 1.2), 0.04);
}
function addText(x, y, s, color, scale = 1, label = false) {
  if (C.texts.length > 60 && !label) return;
  C.texts.push({ x, y: Math.max(label ? 96 : 84, y), s: String(s), color, t: label ? 0.9 : 0.6, t0: label ? 0.9 : 0.6, scale, label });
}

// ---------- Player update ----------
function hurtPlayer(dmg) {
  if (P.inv > 0 || Game.state !== 'play') return;
  const S = P.S;
  if (Math.random() < S.dodge) { addText(P.x, P.y - 40, 'EVADE', '#9fc4ff', 1, true); P.inv = 0.3; if (S.flags.evadeblade) { P.evadeBuff = 0.5; const t = nearestEnemy(P.x, P.y, 600); if (t) { C.bolts.push({ pts: [{ x: P.x, y: P.y }, { x: t.x, y: t.y }], t: 0.12, color: '#fff' }); hitEnemy(t, 30 * pDmg(), { src: 'blade', el: 'kinetic' }); } } return; }
  if (P.shield > 0) { P.shield--; P.shieldT = 0; P.inv = 0.6; ring(P.x, P.y, 50, '#7fe3ff'); Audio2.play('blip', 0.5, 0.6); return; }
  if (P.hull.passive === 'fold' && P.foldCd <= 0) {
    P.foldCd = S.flags.navigator ? 3 : 6; P.inv = 1;
    const ox = P.x, oy = P.y; P.x = clamp(P.x + (P.x < W / 2 ? 140 : -140), 30, W - 30); P.y = clamp(P.y + 40, 200, H - 60);
    ring(ox, oy, 40, '#4fb8ff'); ring(P.x, P.y, 40, '#4fb8ff'); Audio2.play('warp', 0.5);
    if (S.flags.navigator) for (const e of C.enemies) if (!e.dead && stAct(e, 'veyl')) { e.st.veyl.t = 0.001; }
    dmg *= 0.5;
  }
  const taken = Math.max(1, Math.round(dmg * S.dmgTaken - S.armor));
  P.hp -= taken; P.inv = 0.9; C.shake = Math.max(C.shake, 7); C.flash = 0.08;
  addText(P.x, P.y - 30, '-' + taken, '#ff5a4a', 1.2, true);
  Audio2.play('hit', 0.6);
  if (P.hp <= 0) {
    if (P.hull.passive === 'resolve' && !P.resolveUsed) { P.resolveUsed = true; P.hp = 1; P.inv = 2; UI.toast("HEIR'S RESOLVE — you refuse to fall", '#9fc4ff'); return; }
    const maxLW = S.flags.lastwordx2 ? 2 : 1;
    if (S.flags.lastword && P.lastWordUses < maxLW) { P.lastWordUses++; P.hp = Math.round(S.maxHp * 0.5); P.inv = 2.5; C.flash = 0.4; UI.toast('THE LAST WORD', '#ffffff'); for (const e of C.enemies) if (!e.dead && dist2(e, P) < 300 * 300) react(e, 'veyl', 'void', 60 * pDmg(), 3); C.eb.length = 0; return; }
    Game.onDeath();
  }
}
function updatePlayer(dt) {
  const S = P.S;
  const sp = 420 * S.speed;
  let mx = 0, my = 0;
  const k = Input.keys;
  if (k.ArrowLeft || k.KeyA) mx -= 1; if (k.ArrowRight || k.KeyD) mx += 1;
  if (k.ArrowUp || k.KeyW) my -= 1; if (k.ArrowDown || k.KeyS) my += 1;
  const ox = P.x, oy = P.y;
  if (mx || my) { const l = Math.hypot(mx, my); P.x += mx / l * sp * dt; P.y += my / l * sp * dt; }
  if (Input.dx || Input.dy) { const f = 1.25; P.x += Input.dx * f; P.y += Input.dy * f; Input.dx = 0; Input.dy = 0; }
  P.x = clamp(P.x, 24, W - 24); P.y = clamp(P.y, 120, H - 40);
  const moved = Math.hypot(P.x - ox, P.y - oy);
  P.still = moved < 0.6; P.vx = lerp(P.vx, (P.x - ox) / Math.max(dt, 0.001), 0.2);
  P.inv -= dt; P.foldCd -= dt; P.blinkCd -= dt; P.evadeBuff = (P.evadeBuff || 0) - dt;
  if (S.regen) P.heal(S.regen * dt * S.healMult);
  if (S.flags.sunheart) { let n = 0; for (const e of C.enemies) if (!e.dead && stAct(e, 'thermal')) n++; P.heal(Math.min(2, n * 0.2) * dt * S.healMult); }
  if (S.shieldMax > 0 && P.shield < S.shieldMax) { P.shieldT += dt * S.shieldRate; if (P.shieldT >= 8) { P.shieldT = 0; P.shield++; } }
  if (Input.tapBlink && S.flags.foldengine && P.blinkCd <= 0) {
    P.blinkCd = 2.5; const ox2 = P.x, oy2 = P.y;
    const dx = mx || (P.vx > 30 ? 1 : P.vx < -30 ? -1 : 0), dy = my || (!dx ? -1 : 0);
    P.x = clamp(P.x + dx * 160, 24, W - 24); P.y = clamp(P.y + dy * 160, 120, H - 40); P.inv = Math.max(P.inv, 0.4);
    for (const e of C.enemies) if (!e.dead && e.delay <= 0) { const t = ((e.x - ox2) * (P.x - ox2) + (e.y - oy2) * (P.y - oy2)) / (160 * 160); const cx = ox2 + (P.x - ox2) * clamp(t, 0, 1), cy = oy2 + (P.y - oy2) * clamp(t, 0, 1); if ((e.x - cx) ** 2 + (e.y - cy) ** 2 < (e.r + 30) ** 2) react(e, 'veyl', 'void', 40 * pDmg(), 2); }
    C.bolts.push({ pts: [{ x: ox2, y: oy2 }, { x: P.x, y: P.y }], t: 0.25, color: '#ffffff' }); Audio2.play('warp', 0.5, 1.3);
  }
  Input.tapBlink = false;
  P.trail = (P.trail || 0) + dt;
}

// ---------- Main combat step ----------
function stepCombat(dt) {
  C.t += dt; C.waveT += dt;
  updatePlayer(dt);
  updateWeapon(dt); updateBeam(dt); updateAux(dt);
  const S = P.S;
  // player bullets
  for (const b of C.pb) {
    if (b.dead) continue;
    b.age += dt; b.life -= dt;
    if (b.life <= 0) { if (b.kind === 'orb' && S.flags.orbcollapse) { aoe(b.x, b.y, b.r * 2.2, b.dmg * 3, 'void'); ring(b.x, b.y, b.r * 2.2, '#b46bff', true); } b.dead = true; continue; }
    if (b.home || b.kind === 'missile') {
      const t = nearestEnemy(b.x, b.y, b.kind === 'missile' ? 700 : 260);
      if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), cur = Math.atan2(b.vy, b.vx); let d = a - cur; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const na = cur + clamp(d, -b.home * dt, b.home * dt); const sp = b.kind === 'missile' ? Math.min(b.maxSpd, Math.hypot(b.vx, b.vy) + 900 * dt) : Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
      else if (b.kind === 'missile') b.vy -= 600 * dt;
    }
    if (b.kind === 'flame') { const k = Math.pow(0.6, dt); b.vx *= k; b.vy *= k; b.r += 22 * dt; }
    if (b.grow) b.r += 6 * dt;
    if (b.kind === 'wave') b.ww += 90 * dt;
    if (b.kind === 'orb') {
      b.vy *= 0.995; b.tick -= dt;
      if (C.bossRef && !C.bossRef.dead && dist2(C.bossRef, b) < (C.bossRef.r + b.r) ** 2) { b.vy *= 0.9; b.x += (C.bossRef.x - b.x) * 0.05; }
      for (const e of C.enemies) { if (e.dead || e.delay > 0 || e.boss || e.elite) continue; const d2 = dist2(e, b); if (d2 < b.pull * b.pull) { const d = Math.sqrt(d2) || 1; e.x += (b.x - e.x) / d * 120 * dt; e.y += (b.y - e.y) / d * 120 * dt; } }
      if (b.tick <= 0) { b.tick = 0.12; for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, b) < (b.r + e.r) ** 2) hitEnemy(e, b.dmg * (e.boss || e.elite ? 2 : 1), { el: 'void', canCrit: true, infuse: true, procMult: 0.4, prism: b.prism }); }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < -60 || b.y > H + 60 || b.x < -60 || b.x > W + 60) { b.dead = true; continue; }
    if (b.kind === 'orb') continue;
    if (S.flags.bulletcut && b.src !== 'aux') for (const eb of C.eb) if (!eb.dead && (eb.x - b.x) ** 2 + (eb.y - b.y) ** 2 < (b.r + eb.r) ** 2 && Math.random() < 0.25) { eb.dead = true; spark(eb.x, eb.y, '#fff', 3); }
    if (b.kind === 'wave' && S.flags.wavecut) for (const eb of C.eb) if (!eb.dead && Math.abs(eb.y - b.y) < 14 && Math.abs(eb.x - b.x) < b.ww) eb.dead = true;
    for (const e of C.enemies) {
      if (e.dead || e.delay > 0 || e.y < -30) continue;
      let hit;
      if (b.kind === 'wave') hit = Math.abs(e.y - b.y) < e.r + 10 && Math.abs(e.x - b.x) < b.ww + e.r;
      else hit = (e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2;
      if (!hit || (b.hit && b.hit.has(e))) continue;
      if (b.hit) b.hit.add(e);
      if (b.raw) { hitEnemy(e, b.dmg, { src: 'react', color: b.color }); if (!e.dead && b.el !== 'kinetic') applyStatusRaw(e, b.el, b.dmg); }
      else hitEnemy(e, b.dmg, { el: b.el, canCrit: true, infuse: b.infuse, prism: b.prism, src: b.src, pb: b.pb, procMult: b.kind === 'flame' ? 0.3 : 1, color: ELEMENTS[b.el]?.color });
      if (b.freeze && !e.dead && !e.boss) e.frozen = Math.max(e.frozen, 1);
      if (b.kind === 'wave' && S.flags.wavechill) applyStatusRaw(e, 'cryo', b.dmg);
      if (b.kind !== 'flame') spark(b.x, b.y, b.color, 3);
      if (b.splash) { aoe(b.x, b.y, b.splash * S.area, b.dmg * 0.6, b.el === 'kinetic' ? null : b.el, e); ring(b.x, b.y, b.splash * S.area, b.color);
        if (b.kind === 'glob' && S.flags.sludge) C.zones.push({ kind: 'blight', x: b.x, y: b.y, t: 2.5, r: 40 * S.area, dmg: b.dmg * 0.3, tick: 0 });
        if (b.kind === 'glob' && S.flags.cluster && !b.mini) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.6; addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, dmg: b.dmg * 0.4, el: b.el, color: b.color, r: 6, splash: 30, kind: 'glob', mini: true, life: 0.4, src: 'aux' }); } }
      if (b.kind === 'split' && b.gen > 0) for (let i = 0; i < 3; i++) { const a = Math.atan2(b.vy, b.vx) + (i - 1) * 0.6; const nb = addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: b.dmg * 0.5, el: b.el, color: b.color, r: 4, kind: 'split', gen: b.gen - 1, life: 0.5, src: 'aux' }); nb.hit = new Set([e]); }
      if (S.flags.fracture && b.src !== 'aux' && Math.random() < 0.2) for (let i = -1; i <= 1; i += 2) { const a = Math.atan2(b.vy, b.vx) + i * 0.5; const nb = addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, dmg: b.dmg * 0.5, el: b.el, color: b.color, r: 3, life: 0.5, src: 'aux' }); nb.hit = new Set([e]); }
      if (S.flags.ricochet && !b.ric && b.kind !== 'wave' && b.kind !== 'flame') { const t = nearestEnemy(b.x, b.y, 300, b.hit || new Set([e])); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.ric = true; if (!b.hit) b.hit = new Set(); b.hit.add(e); continue; } }
      if (b.pierce > 0) { b.pierce--; if (b.kind === 'rail' && S.flags.shockwake) { const ex = e.x, ey = e.y, dd = b.dmg * 0.5; setTimeout(() => { if (C.battle) { aoe(ex, ey, 30, dd); ring(ex, ey, 30, '#e9f6ff'); } }, 400); } continue; }
      b.dead = true; break;
    }
  }
  // flame napalm
  if (S.flags.napalm && P.weapon === 'ember' && Math.random() < dt * 6) { const fb = C.pb.find((b) => b.kind === 'flame' && !b.dead && b.life < 0.1); if (fb) C.zones.push({ kind: 'fire', x: fb.x, y: fb.y, vy: 0, t: 2, r: 26 * S.area, dmg: 6 * pDmg(), tick: 0 }); }
  // enemies
  for (const e of C.enemies) {
    if (e.dead) continue;
    updateEnemy(e, dt);
    if (e.dead || e.delay > 0) continue;
    if (dist2(e, P) < (e.r * 0.8 + 14) ** 2) {
      if (S.flags.wyrm && !e.boss) { hitEnemy(e, 60 * pDmg() * 3 * dt * 10, { src: 'dot' }); continue; }
      if (S.flags.thorns) hitEnemy(e, 60 * pDmg() * 4, { src: 'react' });
      if (P.inv <= 0) { hurtPlayer(e.boss || e.elite ? 25 : 14 + 4 * C.battle.act); if (!e.boss && !e.elite && e.type !== 'heavy' && e.type !== 'carrier') { e.hp = 0; killEnemy(e); } }
    }
  }
  // enemy bullets
  for (const b of C.eb) {
    if (b.dead) continue;
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.y > H + 20 || b.y < -40 || b.x < -30 || b.x > W + 30) { b.dead = true; continue; }
    const d2 = (b.x - P.x) ** 2 + (b.y - P.y) ** 2;
    if (d2 < (b.r + 7) ** 2) { b.dead = true; hurtPlayer(b.dmg); continue; }
    if (S.flags.graze && !b.grazed && d2 < 34 * 34) { b.grazed = true; gainXp(0.4); P.shieldT += 0.4; spark(b.x, b.y, '#fff', 2); }
  }
  // zones
  for (const z of C.zones) {
    z.t -= dt;
    if (z.vy) z.y += z.vy * dt;
    if (z.kind === 'elaser') {
      if (z.sweep && z.warn <= 0) z.x = clamp(z.x + z.sweep * dt, 20, W - 20);
      z.warn -= dt;
      if (z.warn <= 0 && Math.abs(P.x - z.x) < z.w / 2 + 6 && P.inv <= 0) hurtPlayer(10 + 5 * C.battle.act);
      continue;
    }
    if (z.kind === 'mine') {
      z.armed -= dt; z.vy *= 0.98;
      const trig = z.armed <= 0 && C.enemies.some((e) => !e.dead && e.delay <= 0 && dist2(e, z) < (e.r + 30) ** 2);
      if (trig || z.t <= 0) { z.t = 0; aoe(z.x, z.y, 70 * S.area, z.dmg); ring(z.x, z.y, 70 * S.area, '#ffd08a'); spark(z.x, z.y, '#ffd08a', 10); if (S.flags.minepairs) for (const e of C.enemies) if (!e.dead && dist2(e, z) < 4900 * S.area * S.area) for (const el of ELEMENT_IDS) if (S.infuse[el] > 0) applyStatusRaw(e, el, z.dmg); }
      continue;
    }
    z.tick -= dt;
    const pull = z.pull || 0;
    if (pull) {
      for (const e of C.enemies) { if (e.dead || e.delay > 0 || e.boss) continue; const d2 = dist2(e, z); if (d2 < (z.r * 1.6) ** 2) { const d = Math.sqrt(d2) || 1; e.x += (z.x - e.x) / d * pull * dt * (e.elite ? 0.2 : 1); e.y += (z.y - e.y) / d * pull * dt * (e.elite ? 0.2 : 1); } }
      if (z.eatBullets) for (const b of C.eb) if (!b.dead && dist2(b, z) < z.r * z.r) b.dead = true;
    }
    if (z.tick <= 0) {
      z.tick = 0.25;
      for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, z) < (z.r + e.r) ** 2) {
        hitEnemy(e, z.dmg * 0.25, { src: 'dot', color: z.kind === 'blight' ? '#8dff5a' : '#ff9b5a' });
        if (z.kind === 'sun' || z.kind === 'fire') applyStatusRaw(e, 'thermal', z.dmg);
        if (z.kind === 'blight') applyStatusRaw(e, 'toxin', z.dmg);
      }
    }
  }
  // pickups
  const mag = 80 * S.magnet;
  for (const p of C.pickups) {
    if (p.dead) continue;
    const d = Math.sqrt(dist2(p, P));
    p.age = (p.age || 0) + dt;
    if (d < mag || C.done || (p.kind !== 'core' && p.kind !== 'heal' && p.age > 0.5)) { const s = C.done ? 1400 : d < mag ? 700 : 520; p.vx = (P.x - p.x) / d * s; p.vy = (P.y - p.y) / d * s; }
    else { p.vx *= 0.96; p.vy = p.vy * 0.96 + 60 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y > H + 30) { p.dead = true; continue; }
    if (d < 22) {
      p.dead = true;
      if (p.kind === 'xp') { gainXp(p.v); Audio2.play('pickup', 0.15, 1.5, 0.03); }
      else if (p.kind === 'salt') { P.salt += p.v; Audio2.play('pickup', 0.3, 1, 0.05); }
      else if (p.kind === 'heal') { P.heal(10 * S.healMult); addText(P.x, P.y - 30, '+10', '#8dff5a', 1, true); }
      else if (p.kind === 'core') gainCore();
    }
  }
  // fx
  for (const f of C.fx) { f.t -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; } }
  for (const t of C.texts) { t.t -= dt; t.y -= 40 * dt; }
  for (const b of C.bolts) b.t -= dt;
  // cleanup
  const alive = (a) => { let j = 0; for (let i = 0; i < a.length; i++) if (!a[i].dead && !(a[i].t !== undefined && a[i].t <= 0 && a !== C.enemies && a !== C.pb && a !== C.eb && a !== C.pickups)) a[j++] = a[i]; a.length = j; };
  alive(C.enemies); alive(C.pb); alive(C.eb); alive(C.pickups); alive(C.fx); alive(C.texts); alive(C.bolts); alive(C.zones);
  C.shake = Math.max(0, C.shake - dt * 30); C.flash = Math.max(0, C.flash - dt);
  // waves
  const b = C.battle;
  const live = C.enemies.filter((e) => !e.ghost).length;
  if (!C.done) {
    if (live <= (C.bossRef ? 0 : 3) && C.waveIdx < b.waves.length && C.waveT > 3) nextWave();
    else if (C.waveIdx < b.waves.length && C.waveT > 26 && !C.bossRef) nextWave();
    else if (live === 0 && C.waveIdx >= b.waves.length) { C.done = true; C.doneT = 1.6; for (const e of C.enemies) e.dead = true; C.eb.length = 0; }
  } else {
    C.doneT -= dt;
    if (C.doneT <= 0 && C.pickups.length === 0) Game.onBattleWon();
  }
}
function gainXp(v) {
  P.xp += v;
  while (P.xp >= P.xpNext) { P.xp -= P.xpNext; P.level++; P.xpNext = Math.round(8 + P.level * 6 + P.level ** 1.7); Game.pendingLevels++; }
}
function gainCore() {
  Audio2.play('power', 0.6);
  if (P.wlevel < 8) { P.wlevel++; UI.toast(WEAPONS[P.weapon].name + ' — Level ' + P.wlevel, ELEMENTS[WEAPONS[P.weapon].elem].color); }
  else if (P.S.flags.overcharge) { P.overchargeBonus += 0.04; Player.recompute(P); UI.toast('Overcharge +4% damage', '#ffd36a'); }
  else { P.salt += 15; UI.toast('+15 Veyl-salt (weapon at max)', '#ffd36a'); }
}

// ---------- Rendering ----------
const BG = { y: 0, stars: null };
function initStars() { BG.stars = [0, 1, 2].map((l) => Array.from({ length: 50 + l * 30 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: [0.6, 1, 1.6][l], v: [20, 45, 90][l] }))); }
const ACT_TINT = { 0: ['#1a0d08', '#3a1d0c'], 1: ['#1a0d08', '#4a2410'], 2: ['#08101f', '#0e2a4a'], 3: ['#0b0716', '#1d2b10'] };
function drawBackground(dt, act = 1) {
  if (!BG.stars) initStars();
  const tint = ACT_TINT[act] || ACT_TINT[1];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tint[0]); g.addColorStop(1, tint[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  BG.y += dt * 14;
  const neb = Sprites.img[act === 2 ? 'nebula_c' : 'nebula_a'];
  if (neb && neb.naturalWidth) {
    ctx.save(); ctx.globalAlpha = 0.85; ctx.globalCompositeOperation = 'screen';
    const h = W * neb.naturalHeight / neb.naturalWidth * 1.4, yy = (BG.y % h);
    ctx.drawImage(neb, -W * 0.2, yy - h, W * 1.4, h); ctx.drawImage(neb, -W * 0.2, yy, W * 1.4, h);
    ctx.restore();
  }
  for (const layer of BG.stars) for (const s of layer) {
    s.y += s.v * dt; if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
    ctx.fillStyle = s.s > 1.2 ? '#fff6e0' : '#c9c2b2'; ctx.globalAlpha = 0.4 + s.s * 0.3; ctx.fillRect(s.x, s.y, s.s, s.s * (s.v > 60 ? 3 : 1));
  }
  ctx.globalAlpha = 1;
  // Kharasset's dust haze in Act 1, the Fold's lattice in Act 3
  if (act === 1 || act === 0) { const hz = ctx.createLinearGradient(0, H * 0.6, 0, H); hz.addColorStop(0, 'rgba(240,150,60,0)'); hz.addColorStop(1, 'rgba(240,150,60,0.18)'); ctx.fillStyle = hz; ctx.fillRect(0, H * 0.6, W, H * 0.4); }
  if (act === 3) { ctx.strokeStyle = 'rgba(141,255,106,0.05)'; ctx.lineWidth = 1; const off = (BG.y * 2) % 60; for (let y = off; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } }
}
// Foozle Void sprites: faction -> fleet, enemy type -> hull class. Ships are layered: engine, hull, shield.
const EB_SPRITE = { corvane: 'proj_klaed_big_bullet', ashguard: 'proj_nairan_bolt', lattice: 'proj_nautolan_spinning_bullet' };
const FLEET = { corvane: 'klaed', ashguard: 'nairan', lattice: 'nautolan' };
const HULLCLASS = { fighter: 'fighter', diver: 'scout', gunner: 'bomber', heavy: 'frigate', carrier: 'torpedo', phantom: 'scout' };
const HULL_FILTER = { kestrel: 'none', strider: 'sepia(0.7) saturate(2.2) hue-rotate(-12deg) brightness(1.05)', bulwark: 'sepia(1) saturate(3.2) hue-rotate(-38deg) brightness(0.9)', wraith: 'hue-rotate(25deg) saturate(1.8) brightness(1.1)' };
const HULL_ENGINE = { kestrel: 'base', strider: 'burst', bulwark: 'big_pulse', wraith: 'supercharged' };
const WEAPON_MOUNT = { stream: 'auto_cannon', cone: 'auto_cannon', split: 'auto_cannon', chain: 'zapper', wave: 'zapper', beam: 'zapper', missile: 'rockets', glob: 'rockets', rail: 'big_space_gun', orb: 'big_space_gun', flame: 'big_space_gun' };
function shipBase(e) {
  const fl = FLEET[e.ghost ? 'lattice' : e.f];
  if (e.boss) return 'boss_' + FLEET[e.f] + '_dreadnought';
  if (e.elite) return 'boss_' + fl + '_battlecruiser';
  return 'enemy_' + fl + '_' + HULLCLASS[e.type];
}
// canvas scale: everything is drawn at an integer 2x for crisp pixels
function drawLayered(base, x, y, scale, t, shield, rot = 0, alpha = 1) {
  const r = Sprites.resolve(base); if (!r) return false;
  const h = r.m.h * scale;
  const eng = base + '_engine';
  Sprites.draw(eng, x, y, (Sprites.resolve(eng)?.m.h || r.m.h) * scale, t * 12, rot, alpha);
  Sprites.draw(base, x, y, h, 0, rot, alpha);
  if (shield) { const sh = base + '_shield'; const sr = Sprites.resolve(sh); if (sr) Sprites.draw(sh, x, y, sr.m.h * scale, t * 14, rot, alpha * 0.9); }
  return true;
}
function playAnim(name, x, y, scale, fps = 14) {
  const r = Sprites.resolve(name); if (!r) return false;
  const n = r.m.frames || 1;
  C.fx.push({ k: 'anim', name, x, y, size: r.m.h * scale, t: n / fps, t0: n / fps, n });
  return true;
}
function drawEnemy(e) {
  if (e.delay > 0) return;
  const base = shipBase(e);
  ctx.save();
  if (e.ghost) ctx.globalAlpha = 0.55;
  if (e.turned > 0) ctx.filter = 'hue-rotate(160deg) saturate(2)';
  const rot = e.ang != null && !e.boss && !e.elite ? e.ang - Math.PI / 2 : 0;
  const big = e.boss || e.elite;
  const ok = drawLayered(base, e.x, e.y, 2, e.anim, !big && e.shieldHp > 0 && e.shieldFlash > 0, rot, e.ghost ? 0.55 : 1);
  if (!ok) { const col = { corvane: '#8a2c22', ashguard: '#4d6b3a', lattice: '#7a6a5a' }[e.f]; drawVectorShip(e.x, e.y, e.size, col, true, ETYPE[e.type]?.style || 2); }
  ctx.restore();
  if (e.flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(glow('#ffffff', e.r), e.x - e.r * 2, e.y - e.r * 2); ctx.restore(); }
  if (e.frozen > 0 || e.stasis > 0) { ctx.fillStyle = e.stasis > 0 ? 'rgba(154,169,255,.35)' : 'rgba(170,235,255,.35)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.1, 0, TAU); ctx.fill(); }
  if (e.shieldHp > 0 && (big || !(e.shieldFlash > 0 && Sprites.resolve(base + '_shield')))) { const a = 0.18 + 0.25 * e.shieldHp / e.shieldMax + (e.shieldFlash > 0 ? 0.2 : 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(127,227,255,' + a + ')'; ctx.lineWidth = big ? 3 : 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * (big ? 1.5 : 1.25), e.r * (big ? 1.2 : 1.25), 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  let ix = e.x - 18;
  for (const el of ELEMENT_IDS) if (stAct(e, el)) { ctx.fillStyle = ELEMENTS[el].color; ctx.beginPath(); ctx.arc(ix, e.y - e.r - 6, 3.2, 0, TAU); ctx.fill(); ix += 8; }
  if (!e.boss && e.hp < e.maxHp && (e.elite || e.maxHp > 60)) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - 22, e.y + e.r + 4, 44, 4); ctx.fillStyle = '#ff6a3d'; ctx.fillRect(e.x - 22, e.y + e.r + 4, 44 * Math.max(0, e.hp / e.maxHp), 4); }
}
function drawPlayerShip(x, y, scale, t, hullId, hpFrac, moving, weaponKind) {
  const r = Sprites.resolve('player_ship_full');
  if (!r) { drawVectorShip(x, y, 52, '#b9c9e8', false, 0); return; }
  const eng = HULL_ENGINE[hullId] || 'base', h = 48 * scale;
  Sprites.draw('engine_player_' + eng + (moving ? '_powering' : '_idle'), x, y, h, t * 12);
  ctx.save(); ctx.filter = HULL_FILTER[hullId] || 'none';
  Sprites.draw('player_engine_' + eng, x, y, h);
  const hull = hpFrac > 0.75 ? 'player_ship_full' : hpFrac > 0.5 ? 'player_ship_slight_damage' : hpFrac > 0.25 ? 'player_ship_damaged' : 'player_ship_very_damaged';
  Sprites.draw(hull, x, y, h);
  ctx.restore();
  if (weaponKind) Sprites.draw('player_weapon_' + (WEAPON_MOUNT[weaponKind] || 'auto_cannon'), x, y, h, t * 18);
}
function drawPlayer() {
  const blink = P.inv > 0 && Math.floor(C.t * 20) % 2 === 0;
  if (!blink) drawPlayerShip(P.x, P.y, 2, C.t, P.hullId, P.hp / P.S.maxHp, !P.still, WEAPONS[P.weapon].kind);
  if (P.shield > 0 && !Sprites.draw('shield_player_round', P.x, P.y, 128, C.t * 12, 0, 0.75)) { ctx.strokeStyle = 'rgba(127,227,255,.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 40, 0, TAU); ctx.stroke(); }
  if (P.inv > 0.5 && P.hull.passive === 'fold') Sprites.draw('shield_player_invincibility', P.x, P.y, 128, C.t * 12, 0, 0.6);
  if (P.drones) for (const d of P.drones) { ctx.save(); ctx.filter = HULL_FILTER[P.hullId] || 'none'; if (!Sprites.draw('player_ship_full', d.x, d.y, 48)) drawVectorShip(d.x, d.y, 18, '#9fc4ff', false, 1); ctx.restore(); Sprites.draw('engine_player_base_idle', d.x, d.y, 48, C.t * 12); }
  if (P.blades) for (const b of P.blades) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(C.t * 12); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-9, -2, 18, 4); ctx.fillRect(-2, -9, 4, 18); ctx.restore(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y, 3, 0, TAU); ctx.fill();
}
function drawCombat(dt) {
  ctx.save();
  if (C.shake > 0) ctx.translate(rand(-C.shake, C.shake), rand(-C.shake, C.shake));
  drawBackground(dt, C.battle ? C.battle.act : 1);
  // zones
  for (const z of C.zones) {
    if (z.kind === 'elaser') {
      if (z.warn > 0) { ctx.fillStyle = 'rgba(255,80,60,' + (0.15 + 0.15 * Math.sin(C.t * 30)) + ')'; ctx.fillRect(z.x - z.w / 2, 0, z.w, H); ctx.strokeStyle = 'rgba(255,120,90,.6)'; ctx.strokeRect(z.x - z.w / 2, 0, z.w, H); }
      else { const col = FACTION[C.battle ? C.battle.faction : 'corvane'].glow; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(z.x - z.w / 2, 0, z.x + z.w / 2, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(z.x - z.w / 2, 0, z.w, H); ctx.fillStyle = '#fff'; ctx.fillRect(z.x - z.w * 0.12, 0, z.w * 0.24, H); ctx.restore(); }
      continue;
    }
    const col = { sun: '#ff6ad5', blight: '#8dff5a', well: '#b46bff', fire: '#ff7a2e', mine: '#ffd08a' }[z.kind];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (z.kind === 'mine') { ctx.drawImage(glow(col, 6), z.x - 12, z.y - 12); ctx.restore(); continue; }
    ctx.globalAlpha = Math.min(1, z.t * 2) * 0.55;
    const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); g.addColorStop(0, z.kind === 'well' ? '#000' : col); g.addColorStop(0.6, col + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
    if (z.kind === 'well' || z.kind === 'sun') { ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.5 + 0.5 * ((C.t * 2) % 1)), 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  for (const p of C.pickups) {
    if (p.kind === 'xp') { ctx.drawImage(glow(p.v > 3 ? '#4fb8ff' : '#7fe3ff', 3.5), p.x - 7, p.y - 7); }
    else if (p.kind === 'salt') { ctx.fillStyle = '#ffd36a'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(C.t * 3); ctx.fillRect(-4, -4, 8, 8); ctx.restore(); }
    else if (p.kind === 'heal') { if (!Sprites.draw('pickup_shield_generator_all_around_shield', p.x, p.y, 48, C.t * 10)) ctx.drawImage(glow('#8dff5a', 6), p.x - 12, p.y - 12); }
    else if (p.kind === 'core' && Sprites.draw('pickup_weapons_' + ({ zapper: 'zapper', rockets: 'rocket', big_space_gun: 'big_space_gun_2000' }[WEAPON_MOUNT[WEAPONS[P.weapon].kind]] || 'auto_cannons'), p.x, p.y, 56, C.t * 10)) { ctx.fillStyle = '#ffd36a'; ctx.font = 'bold 12px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('POWER CORE', p.x, p.y - 26); }
    else if (p.kind === 'core') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('#ffd36a', 11), p.x - 22, p.y - 22); ctx.restore(); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CORE', p.x, p.y - 16); }
  }
  for (const e of C.enemies) drawEnemy(e);
  // player bullets
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of C.pb) {
    if (b.kind === 'flame') { ctx.globalAlpha = Math.max(0, Math.min(1, b.life * 3)) * 0.7; ctx.drawImage(glow(b.life > 0.25 ? '#ffb36a' : '#ff5a2a', b.r * 0.5), b.x - b.r, b.y - b.r); ctx.globalAlpha = 1; continue; }
    if (b.kind === 'wave') { ctx.strokeStyle = b.color; ctx.lineWidth = 5; ctx.globalAlpha = Math.min(1, b.life); ctx.beginPath(); ctx.ellipse(b.x, b.y + 18, b.ww, 26, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = 1; continue; }
    if (b.kind === 'orb') { ctx.drawImage(glow('#b46bff', b.r * 0.8), b.x - b.r * 1.6, b.y - b.r * 1.6); ctx.fillStyle = '#12002a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU); ctx.fill(); continue; }
    if (b.kind === 'rail') { if (Sprites.draw('proj_player_big_space_gun', b.x, b.y + 20, 72, C.t * 14)) continue; ctx.strokeStyle = '#e9f6ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + 90); ctx.stroke(); continue; }
    const col = b.prism ? ELEMENTS[b.prism].color : b.color;
    if (b.kind === 'missile') { const a = Math.atan2(b.vy, b.vx); if (!Sprites.draw('proj_player_rocket', b.x, b.y, 40, C.t * 10, a + Math.PI / 2)) { ctx.drawImage(glow(col, 4), b.x - 8, b.y - 8); } spark(b.x - Math.cos(a) * 8, b.y - Math.sin(a) * 8, '#ff9b5a', 1); continue; }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 500 && b.r < 7) { ctx.strokeStyle = col; ctx.lineWidth = b.r * 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx / sp * 16, b.y - b.vy / sp * 16); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = b.r * 0.45; ctx.stroke(); }
    else ctx.drawImage(glow(col, b.r), b.x - b.r * 2, b.y - b.r * 2);
  }
  // beam
  if (C.beamOn && C.beams && Game.state === 'play') for (const bm of C.beams) {
    const x0 = bm.x, x1 = bm.x + (bm.ang || 0) * P.y;
    ctx.globalAlpha = 0.85; ctx.strokeStyle = '#4fb8ff'; ctx.lineWidth = bm.w; ctx.beginPath(); ctx.moveTo(x0, P.y - 26); ctx.lineTo(x1, 0); ctx.stroke();
    ctx.strokeStyle = '#e8f7ff'; ctx.lineWidth = bm.w * 0.35; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // bolts
  for (const bt of C.bolts) {
    ctx.strokeStyle = bt.color; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.min(1, bt.t * 10);
    ctx.beginPath(); ctx.moveTo(bt.pts[0].x, bt.pts[0].y);
    for (let i = 1; i < bt.pts.length; i++) { const a = bt.pts[i - 1], c = bt.pts[i]; for (let k = 1; k < 4; k++) ctx.lineTo(lerp(a.x, c.x, k / 4) + rand(-7, 7), lerp(a.y, c.y, k / 4) + rand(-7, 7)); ctx.lineTo(c.x, c.y); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawPlayer();
  // enemy bullets (drawn bright on top for readability)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of C.eb) ctx.drawImage(glow(b.color, b.r), b.x - b.r * 2, b.y - b.r * 2);
  ctx.restore();
  if (C.battle) { const bs = EB_SPRITE[C.battle.faction]; for (const b of C.eb) if (b.r <= 5) Sprites.draw(bs, b.x, b.y, 24, C.t * 10 + b.x, Math.atan2(b.vy, b.vx) - Math.PI / 2); }
  // fx
  for (const f of C.fx) {
    const k = Math.max(0, f.t / f.t0);
    if (f.k === 'p') { ctx.globalAlpha = k; ctx.fillStyle = f.color; ctx.fillRect(f.x, f.y, f.r, f.r); }
    else if (f.k === 'ring') { ctx.globalAlpha = k; ctx.strokeStyle = f.color; ctx.lineWidth = 3 * k + 1; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(1, f.inward ? f.r * k : f.r * (1 - k * 0.7)), 0, TAU); ctx.stroke(); }
    else if (f.k === 'anim') { ctx.globalAlpha = 1; Sprites.draw(f.name, f.x, f.y, f.size, Math.min(f.n - 1, (1 - k) * f.n)); }
    else if (f.k === 'boom') {
      const fr = Sprites.frames('fx_explosion');
      if (!Sprites.draw('fx_explosion', f.x, f.y, f.size, (1 - k) * fr)) { ctx.globalAlpha = k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('#ff9b3a', f.size * 0.3 * (1.4 - k)), f.x - f.size * 0.6 * (1.4 - k), f.y - f.size * 0.6 * (1.4 - k)); ctx.restore(); }
    }
  }
  ctx.globalAlpha = 1;
  for (const t of C.texts) {
    ctx.globalAlpha = Math.min(1, t.t / t.t0 * 2);
    ctx.font = (t.label ? '700 ' : '600 ') + Math.round((t.label ? 15 : 13) * t.scale) + 'px Rajdhani, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.s, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (C.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, C.flash * 2) + ')'; ctx.fillRect(0, 0, W, H); }
  drawHUD();
}
function drawHUD() {
  const S = P.S;
  // hull bar
  ctx.fillStyle = 'rgba(8,6,4,.72)'; ctx.fillRect(12, H - 30, 200, 16);
  ctx.fillStyle = P.hp / S.maxHp < 0.3 ? '#ff5a4a' : '#e8b35a'; ctx.fillRect(14, H - 28, 196 * Math.max(0, P.hp / S.maxHp), 12);
  ctx.font = '600 12px Rajdhani, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText('HULL ' + Math.ceil(P.hp) + ' / ' + S.maxHp, 18, H - 18);
  for (let i = 0; i < S.shieldMax; i++) { ctx.fillStyle = i < P.shield ? '#7fe3ff' : 'rgba(127,227,255,.2)'; ctx.fillRect(14 + i * 18, H - 42, 14, 7); }
  // xp
  ctx.fillStyle = 'rgba(8,6,4,.6)'; ctx.fillRect(0, 0, W, 6); ctx.fillStyle = '#4fb8ff'; ctx.fillRect(0, 0, W * P.xp / P.xpNext, 6);
  ctx.textAlign = 'right'; ctx.font = '700 14px Rajdhani, sans-serif'; ctx.fillStyle = '#ffd36a';
  ctx.fillText('◆ ' + P.salt, W - 14, H - 18);
  ctx.fillStyle = '#e8e2d0'; ctx.fillText('LV ' + P.level, W - 14, 24);
  const Wd = WEAPONS[P.weapon];
  ctx.textAlign = 'left'; ctx.fillStyle = ELEMENTS[Wd.elem].color; ctx.fillText(Wd.name.toUpperCase() + '  ' + '▮'.repeat(P.wlevel) + '▯'.repeat(8 - P.wlevel), 12, 24);
  // wave pips
  const b = C.battle;
  if (b && !b.waves[0].boss) { ctx.textAlign = 'right'; ctx.fillStyle = '#c9c2b2'; ctx.font = '600 12px Rajdhani, sans-serif'; ctx.fillText('WAVE ' + Math.min(C.waveIdx, b.waves.length) + '/' + b.waves.length, W - 14, 42); }
  // boss bar
  const bs = C.bossRef;
  if (bs && bs.mode === 'hover') {
    ctx.fillStyle = 'rgba(8,6,4,.75)'; ctx.fillRect(40, 54, W - 80, 14);
    ctx.fillStyle = '#ff5a4a'; ctx.fillRect(42, 56, (W - 84) * Math.max(0, bs.hp / bs.maxHp), 10);
    if (bs.shieldHp > 0) { ctx.fillStyle = '#7fe3ff'; ctx.fillRect(42, 56, (W - 84) * bs.shieldHp / bs.maxHp, 3); }
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '700 13px Cinzel, serif'; ctx.fillText(bs.name, W / 2, 50);
  }
  if (P.S.flags.foldengine) { ctx.textAlign = 'left'; ctx.fillStyle = P.blinkCd <= 0 ? '#ffffff' : '#666'; ctx.font = '600 11px Rajdhani, sans-serif'; ctx.fillText('FOLD READY', 14, H - 48 - (S.shieldMax ? 8 : 0)); }
}

// ---------- Ambient scene behind menus, map and dialogue ----------
const PLANET_FILTER = { 0: 'sepia(1) saturate(2.4) hue-rotate(-18deg) brightness(0.95)', 1: 'sepia(1) saturate(2.4) hue-rotate(-18deg) brightness(0.95)', 2: 'hue-rotate(160deg) saturate(0.8) brightness(0.8)', 3: 'sepia(1) hue-rotate(50deg) saturate(2) brightness(0.7)' };
const Scene = { t: 0, ships: [] };
function drawScene(dt, act = 0, opts = {}) {
  Scene.t += dt;
  drawBackground(dt, act);
  const pr = Sprites.resolve('fx_planet_earthlike');
  if (pr) {
    ctx.save();
    ctx.filter = PLANET_FILTER[act] || PLANET_FILTER[0];
    const size = opts.planetSize || 560, px = opts.px ?? W * 0.78, py = opts.py ?? H * 0.3;
    Sprites.draw('fx_planet_earthlike', px, py, size, Scene.t * 5);
    ctx.restore();
    // atmosphere rim
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(px, py, size * 0.3, px, py, size * 0.52);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.85, act === 2 ? 'rgba(80,160,255,.18)' : act === 3 ? 'rgba(120,255,120,.14)' : 'rgba(255,170,80,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, size * 0.52, 0, TAU); ctx.fill(); ctx.restore();
  }
  if (opts.ships) {
    if (Scene.act !== act) { Scene.ships = []; Scene.act = act; }
    if (!Scene.ships.length) {
      const fl = ['klaed', 'nairan', 'nautolan'];
      Scene.ships.push({ base: 'boss_' + fl[Math.max(0, act - 1)] + '_dreadnought', x: W * 0.28, y: H * 0.18, s: 2, vx: 6, vy: 3 });
      for (let i = 0; i < 4; i++) Scene.ships.push({ base: 'enemy_' + fl[Math.max(0, act - 1)] + '_' + pick(['fighter', 'scout', 'bomber']), x: rand(40, W - 40), y: rand(-200, H * 0.3), s: 1, vx: rand(-8, 8), vy: rand(18, 30) });
    }
    for (const sh of Scene.ships) {
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      if (sh.y > H + 150) { sh.y = -150; sh.x = rand(40, W - 40); }
      drawLayered(sh.base, sh.x, sh.y, sh.s, Scene.t, false, 0, 0.9);
    }
    drawPlayerShip(W * 0.3 + Math.sin(Scene.t * 0.7) * 50, H * 0.4 + Math.sin(Scene.t * 1.3) * 10, 2, Scene.t, store.get('vf_lasthull', 'kestrel'), 1, true, 'stream');
  }
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
