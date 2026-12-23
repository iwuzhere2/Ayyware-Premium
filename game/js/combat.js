// COMBAT: enemies, waves, weapons, statuses, reactions, bosses, rendering.
const FACTION = {
  riftborn: { bullet: '#c98aff', glow: '#9a5cff', hpMul: 1.0, armorAdd: 0, bspd: 1.12 },
  throne: { bullet: '#8ab4ff', glow: '#5a7aff', hpMul: 1.15, armorAdd: 0.05, bspd: 1.05 },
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

const HIT_R = 0.46; // hit radius per unit of size: matches the drawn hull
const C = {
  sched: [], enemies: [], pb: [], eb: [], pickups: [], fx: [], zones: [], texts: [], bolts: [],
  t: 0, shake: 0, flash: 0, battle: null, waveIdx: 0, waveT: 0, hits: 0, fireT: 0, shotCount: 0,
  eid: 0, squads: [], auxT: {}, beamOn: false, beamX: 0, done: false, bossRef: null, slowmo: 0,
};
let P = null; // the player during a run (set by Game)

// ---------- Battle setup ----------
function startBattle(cfg) {
  C.enemies.length = 0; C.pb.length = 0; C.eb.length = 0; C.pickups.length = 0; C.fx.length = 0; C.zones.length = 0; C.texts.length = 0; C.bolts.length = 0;
  C.sched = []; C.hitstop = 0; C.t = 0; C.dmgDone = 0; C.waveIdx = 0; C.waveT = 0; C.done = false; C.bossRef = null; C.auxT = {}; C.hits = 0; C.shotCount = 0;
  C.battle = cfg; cfg.mods = cfg.mods || []; spiceStart(cfg); cfg.waves = buildWaves(cfg); cfg.kills = 0; cfg.salt0 = P.salt; stageStart(cfg);
  P.x = W / 2; P.y = H - 170; P.inv = 1.5; P.shield = P.S.shieldMax; P.blinkCd = 0;
  if (P.S.flags.resolveeach) P.resolveUsed = false;
  fxEv('battle', { kind: cfg.kind, stage: cfg.stage, act: cfg.act }); nextWave();
}
function buildWaves(cfg) {
  const { act, row, kind } = cfg;
  const f = cfg.faction;
  const waves = [];
  if (kind === 'boss') return stageWaves(cfg, waves);
  if (kind === 'elite') waves.push({ beat: 'open', type: pick(['chevron', 'pincer', 'ribbon2', 'checker']), q: act > 1 ? 1 : 0, f });
  else waves.push(...composeBattle(act, row, f, (hasMod('dense') ? 2 : 0) + (hasMod('rich') ? 1 : 0)));
  if (kind === 'elite') waves.push({ elite: true, f });
  return stageWaves(cfg, waves);
}
const ACT_HP = [1.4, 17, 200];
function scaleHp(base) {
  const b = C.battle; return base * ACT_HP[b.act - 1] * (1 + 0.13 * b.row) * FACTION[b.faction].hpMul * diff().hp * threat() * powerScale();
}
function nextWave() {
  const b = C.battle;
  if (C.waveIdx >= b.waves.length) return;
  const w = b.waves[C.waveIdx++]; C.waveT = 0; C.waveN = 0;
  fxEv('wave', { i: C.waveIdx, n: b.waves.length, beat: w.boss ? 'boss' : w.elite || w.mini || w.hunter ? 'captain' : w.beat || 'build', type: w.type });
  if (w.boss) return spawnBoss(w.boss);
  if (w.elite) return spawnElite();
  if (stageWave(w)) return;
  const f = w.f;
  if (specWave(w)) return;
  if (b.stage === 'rift') for (let i = 0; i < 4; i++) spawnEnemy('phantom', 'riftborn', { mode: 'swarm', delay: 1 + i * 0.5, x: rand(60, W - 60), y: -50 });
  if (P.curses.includes('haunted') && Math.random() < 0.6) for (let i = 0; i < 3; i++) spawnEnemy('phantom', f, { mode: 'swarm', delay: 2 + i * 0.6, x: rand(60, W - 60), y: -50 });
}
function spawnEnemy(type, f, o) {
  const T = ETYPE[type];
  const hp = scaleHp(T.hp);
  const e = {
    type, f, x: o.x ?? o.p0.x, y: o.y ?? o.p0.y, hp, maxHp: hp, size: T.size, r: T.size * HIT_R, armor: Math.min(0.6, T.armor + FACTION[f].armorAdd),
    xp: T.xp, salt: T.salt, mode: o.mode, delay: o.delay || 0, pt: 0, p0: o.p0, p1: o.p1, p2: o.p2, slot: o.slot, vx: 0, vy: 0,
    fireT: rand(0.6, T.fire + 0.6) / (0.6 + 0.4 * C.battle.act), st: {}, frozen: 0, stun: 0, stasis: 0, stasisStore: 0, brittle: 0, superAmp: 0, turned: 0, reactCd: 0,
    flash: 0, tell: 0, id: ++C.eid, anim: Math.random() * 10, melted: false, summonT: 4, diveCd: rand(3, 8), lastHit: 10, noFireT: 0, shieldHp: 0, shieldMax: 0,
  };
  if (type === 'phantom') e.ghost = true;
  maybeChampion(e);
  C.enemies.push(e); return e;
}
function spawnElite() {
  const b = C.battle; if (!CAPTAINS[b.cap]) b.cap = pick(capPool(b.act));
  spawnCaptain(b.cap, b.role || 'elite');
}
const BOSSES = {
  1: { name: 'HARROWCROWN', sub: 'Dreadnought of House Corvane', hp: 52000, size: 230, vis: 420, taunt: 'Everything in that Keep is mine. So are you.', parts: [{ ox: -112, oy: 34, spr: 'turret_corvane', vis: 62, gun: 'aim' }, { ox: 112, oy: 34, spr: 'turret_corvane', vis: 62, gun: 'aim' }, { ox: -52, oy: 82, spr: 'turret_corvane', vis: 54, gun: 'aim' }, { ox: 52, oy: 82, spr: 'turret_corvane', vis: 54, gun: 'aim' }] },
  2: { name: 'SUNSPEAR', sub: 'Battlecruiser of the Ashguard', hp: 330000, size: 235, vis: 440, taunt: 'Kneel in the light, or burn in it.', parts: [{ ox: -96, oy: 8, spr: 'turret_ashguard', vis: 64, gun: 'aim' }, { ox: 96, oy: 8, spr: 'turret_ashguard', vis: 64, gun: 'aim' }, { ox: 0, oy: 20, spr: 'turret_ashguard', vis: 58, gun: 'aim' }] },
  3: { name: 'THE VOICE OF THE LATTICE', sub: 'What sleeps beneath the sand', hp: 1150000, size: 240, vis: 440, taunt: 'WE HAVE READ THE LAST PAGE. YOU ARE NOT ON IT.', parts: [{ ox: -120, oy: 70, spr: 'node_shield', vis: 70, wall: true }, { ox: 120, oy: 70, spr: 'node_shield', vis: 70, wall: true }, { ox: 0, oy: 112, spr: 'node_shield', vis: 70, wall: true }, { ox: -70, oy: -20, spr: 'turret_lattice', vis: 60, gun: 'aim' }, { ox: 70, oy: -20, spr: 'turret_lattice', vis: 60, gun: 'aim' }] },
};
function spawnBoss(act) {
  const B = BOSSES[act];
  const f = C.battle.faction;
  const hy = hoverY(B.vis), e = spawnEnemy('heavy', f, { mode: 'path', delay: 0.5, p0: { x: W / 2, y: -240 }, p1: { x: W / 2, y: 60 }, p2: { x: W / 2, y: hy - 20 }, slot: { x: W / 2, y: hy } });
  e.boss = act; e.champ = null; e.vis = B.vis; e.size = B.size; e.r = B.size * 0.36; e.hp = e.maxHp = B.hp * (0.5 + 0.5 * diff().hp) * threat() * bigScale(); e.armor = 0.15; e.stagger = 0; e.broken = 0; e.open = 0; e.brImm = 0; e.xp = 80; e.salt = 60;
  const SA = window.STORY && STORY.acts[act - 1] && STORY.acts[act - 1].boss;
  e.name = SA ? SA.name : B.name; e.sub = SA ? SA.title : B.sub; e.phase = 1; e.patT = 0; e.pattern = 0; e.spin = 0; e.shieldHp = e.shieldMax = e.maxHp * 0.08;
  e.pilot = SA && SA.pilot; e.taunt = B.taunt;
  for (const p of B.parts) addPart(e, Object.assign({ hp: e.maxHp * 0.04 }, p)); e.walls = act === 3;
  C.bossRef = e; UI.bossBanner(e); fxEv('bossIn', { e, x: e.x, y: hy, r: e.vis / 2, name: e.name, boss: act });
}

// ---------- Player firing ----------
function pDmg() { return P.S.dmg * (P.S.flags.stillsuit && P.still ? 1.35 : 1) * (P.S.flags.conflux ? 1 + 0.07 * distinctElems() : 1) * wrathDmg() * (P.nerve > 0 ? 1.25 : 1) * (P.S.flags.cornered && P.hp < P.S.maxHp * 0.4 ? 1.35 : 1); }
function distinctElems() { let n = 0; for (const e of ELEMENT_IDS) if (P.hasElem(e)) n++; return n; }
function fireRate() { return P.S.rate * (P.S.flags.momentum && !P.still ? 1.2 : 1) * (P.evadeBuff > 0 ? 1.5 : 1) * (P.boon && P.boon.id === 'overdrive' ? 1.8 : 1) * (P.surging > 0 && P.hullId === 'strider' ? 1.7 : 1) * (P.S.flags.cornered && P.hp < P.S.maxHp * 0.4 ? 1.2 : 1) * (P.weapon === 'pulse' && mile(8) ? 1 + 0.1 * (C.tier || 0) : 1) * (P.S.flags.warcrown && C.tier >= 3 ? 1.2 : 1); }
const mile = (n) => P.wlevel >= n; // weapon milestones: see WEAPONS[id].miles
function addPB(o) {
  const b = Object.assign({ vx: 0, vy: -800, r: 5, dmg: 10, pierce: 0, life: 2, el: 'kinetic', hit: null, color: '#cfe8ff', age: 0, home: 0, kind: 'bolt', infuse: true }, o);
  b.r *= P.S.projSize; b.pierce += P.S.pierce;
  if (b.pierce > 0 || b.kind === 'wave' || b.kind === 'orb' || b.kind === 'flame') b.hit = new Set();
  // Prism: periodic random element
  C.shotCount++; C.recoil = 0.04;
  if (b.src !== 'aux' && P.S.flags.prism && C.shotCount % (P.S.flags.prismfast ? 2 : 4) === 0) b.prism = pick(ELEMENT_IDS);
  C.pb.push(b);
  if (P.boon && P.boon.id === 'twin' && b.src !== 'aux' && !b.raw) C.pb.push(Object.assign({}, b, { x: P.twinX + (b.x - P.x), dmg: b.dmg * 0.6, src: 'aux', hit: b.hit ? new Set() : null }));
  return b;
}
function updateWeapon(dt) {
  const Wd = WEAPONS[P.weapon], L = P.wlevel, S = P.S, w = S.w;
  const el = Wd.elem, col = ELEMENTS[el].color;
  const dmg = Wd.dmg * pDmg() * (1 + 0.08 * (L - 1)) * (1 + w.dmg);
  const spd = (Wd.speed || 800) * S.projSpeed;
  C.beamOn = Wd.kind === 'beam'; if (C.beamOn) SX('hold', 'lp_veyl');
  C.fireT -= dt * fireRate();
  if (C.fireT > 0) return;
  C.fireT += 1 / Wd.rate;
  if (C.fireT < -0.2) C.fireT = 0;
  if (P.weapon === 'scatter' && mile(8) && (C.volleyN || 0) % 3 === 2) { C.volleyN++; later(0.1, () => fireVolley(Wd, L, S, w, el, col, dmg, spd)); }
  C.volleyN = (C.volleyN || 0) + 1; fireVolley(Wd, L, S, w, el, col, dmg, spd);
  if (S.flags.afterimage && C.volleyN % 5 === 0) later(0.07, () => fireVolley(Wd, L, S, w, el, col, dmg, spd));
}
function fireVolley(Wd, L, S, w, el, col, dmg, spd) {
  const x = P.x, y = P.y - 30, N = C.volleyN;
  if (Wd.kind === 'flame') SX('hold', 'lp_ember'); else SX('shot', P.weapon, x);
  const xp = S.extraProj + (S.flags.warcrown && C.tier >= 3 ? 1 : 0);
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
      if (P.weapon === 'pulse' && mile(3)) for (const s of [-1, 1]) addPB({ x: x + s * 26, y: y + 14, vx: Math.sin(s * 0.3) * spd, vy: -Math.cos(0.3) * spd, dmg: dmg * 0.7, el, color: '#a9e1ff', r: 5 });
      if (P.weapon === 'pulse' && mile(5) && N % 9 === 0) { addPB({ x, y, vy: -spd * 1.15, dmg: dmg * 7, el, color: '#ffffff', r: 12, pierce: 3, grow: 1 }); }
      if (P.weapon === 'rime' && S.flags.hoarfrost && C.rimeCount % 6 === 0) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.14; addPB({ x, y, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, dmg: dmg * 0.8, el, color: col, r: 4, pierce: 1 }); }
     
      break;
    }
    case 'cone': {
      const n = Wd.pellets + L + w.extra + xp * 2, sp = Wd.spread + w.spread + L * 0.02;
      for (let i = 0; i < n; i++) { const a = -sp / 2 + sp * (i / Math.max(1, n - 1)) + rand(-0.03, 0.03); const s = spd * rand(0.85, 1.1); addPB({ x, y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, dmg, el, color: el === 'kinetic' ? '#ffd9a0' : col, r: 4, life: 1.15, pb: 0.5 + (S.flags.pointblank ? 0.8 : 0), shove: 5 }); }
      if (mile(3)) addPB({ x, y, vy: -spd, dmg: dmg * 4, el, color: '#ffffff', r: 9, life: 1.2, pb: 0.5, pierce: 1, shove: 14 });
      if (mile(5)) for (const b of C.eb) { const dx = b.x - P.x, dy = P.y - b.y; if (!b.dead && dy > 0 && dx * dx + dy * dy < 135 * 135 && Math.abs(dx) < dy * 0.8 + 18) { b.dead = true; spark(b.x, b.y, '#ffd9a0', 2); fxEv('cut', { x: b.x, y: b.y }); } }
     
      break;
    }
    case 'flame': {
      const n = 2 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) { const a = rand(-0.22, 0.22) * (1 + L * 0.03); const s = spd * rand(0.8, 1.15); addPB({ x: x + rand(-6, 6), y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, dmg, el, color: col, r: 9, life: Wd.range * (1 + w.range + (mile(3) ? 0.2 : 0)) * rand(0.85, 1.1), kind: 'flame', pierce: mile(3) ? 9 : 2, burn: mile(8) }); }
      break;
    }
    case 'chain': {
      const jumps = Wd.chains + Math.floor(L / 2) + w.extra;
      if (mile(5)) { let k = 2; for (const b of C.eb) if (k && !b.dead && dist2(b, P) < 210 * 210) { b.dead = true; k--; C.bolts.push({ pts: [{ x, y }, { x: b.x, y: b.y }], t: 0.08, color: col }); fxEv('cut', { x: b.x, y: b.y }); } }
      const shots = 1 + (w.twin ? 1 : 0) + xp;
      const used = new Set();
      for (let s = 0; s < shots; s++) {
        const tgt = nearestEnemy(x, y, 760, used, true);
        if (!tgt) { C.bolts.push({ pts: [{ x, y }, { x: x + rand(-30, 30), y: y - 200 }], t: 0.1, color: col }); continue; }
        chainLightning({ x, y }, tgt, dmg, jumps, el, used, col);
      }
     
      break;
    }
    case 'glob': {
      const n = 1 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 16, y, vx: (i - (n - 1) / 2) * 60, vy: -spd, dmg, el, color: col, r: 9, splash: Wd.splash * (1 + L * 0.05), kind: 'glob', hop: mile(5) ? 1 : 0 });
     
      break;
    }
    case 'orb': {
      const n = 1 + Math.floor((L - 1) / 3) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 40, y, vy: -spd, dmg, el, color: col, r: 18 * (1 + w.size) * (1 + L * 0.04), life: H * 0.95 / spd, kind: 'orb', pull: Wd.pull * (1 + w.size), tick: 0, fed: 1 });
     
      break;
    }
    case 'beam': break; // handled continuously
    case 'rail': {
      const n = 1 + Math.floor((L - 1) / 5) + xp;
      for (let i = 0; i < n; i++) addPB({ x: x + (i - (n - 1) / 2) * 18, y, vy: -spd, dmg: dmg, el, color: '#e9f6ff', r: 7, pierce: 99, kind: 'rail', life: 0.8, ramp: mile(3) ? 1 : 0 });
      C.shake = Math.max(C.shake, 3);
      break;
    }
    case 'missile': {
      const n = Wd.count + Math.floor(L / 2) + w.extra + xp;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.35; addPB({ x, y, vx: Math.sin(a) * 300, vy: -Math.cos(a) * 200, dmg, el, color: col, r: 5, home: 7, kind: 'missile', life: 3, maxSpd: spd, splash: S.flags.clustermissile ? 52 : mile(3) ? 34 : 0 }); }
      if (mile(8) && N % 6 === 0) for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 9); addPB({ x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: dmg * 0.5, el, color: '#ffd08a', r: 4, home: 9, kind: 'missile', life: 2.6, maxSpd: spd * 1.15, src: 'aux', infuse: false }); }
     
      break;
    }
    case 'wave': {
      const reps = 1 + (w.twin ? 1 : 0);
      for (let k = 0; k < reps; k++) addPB({ x, y: y + k * 30, vy: -spd, dmg, el, color: col, r: 10, kind: 'wave', ww: 60 * (1 + w.size) * (1 + L * 0.05) + xp * 20, life: 1.8 * H / 960, pierce: 99, eat: mile(5) && N % 3 === 0, slow: mile(3), back: mile(8) });
     
      break;
    }
    case 'split': {
      const n = 1 + Math.floor(L / 3) + xp;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.12; addPB({ x, y, vx: Math.sin(a) * spd, vy: -Math.cos(a) * spd, dmg, el, color: col, r: 6, kind: 'split', gen: 1 + w.gen, bounce: mile(3), seek: mile(5) }); }
      if (mile(8) && N % 5 === 0) addPB({ x, y, vy: -spd * 0.8, dmg: dmg * 2.2, el, color: '#ffffff', r: 13, kind: 'split', gen: 2 + w.gen, bounce: true, seek: true });
     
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
  if (mile(8)) for (const b of C.eb) if (!b.dead && b.y < P.y && Math.abs(b.x - P.x) < width / 2 + b.r) { b.dead = true; spark(b.x, b.y, '#9ad8ff', 2); }
  // The lance bites deeper the longer it rests on one hull.
  let first = null; for (const e of C.enemies) if (!e.dead && e.delay <= 0 && e.y < P.y && e.y > -30 && !e.mute && Math.abs(e.x - P.x) < width / 2 + e.r && (!first || (e.boss || e.cap ? 1 : 0) > (first.boss || first.cap ? 1 : 0) || (e.y > first.y && !(first.boss || first.cap)))) first = e;
  if (first && first === C.focus) C.focusT = Math.min(1, C.focusT + 1 / Wd.rate / 1.8); else { C.focus = first; C.focusT = 0; }
  const bite = 1 + C.focusT * (mile(3) ? 1 : 0.5);
  for (const bm of beams) for (const e of C.enemies) {
    if (e.dead || e.delay > 0 || e.y > P.y || e.y < -40) continue;
    const bx = bm.x + (bm.ang || 0) * (P.y - e.y);
    if (Math.abs(e.x - bx) < bm.w / 2 + e.r) hitEnemy(e, dmgPerTick * bm.m * (e === first ? bite : 1), { el: 'veyl', canCrit: true, infuse: true, procMult: 0.25 });
  }
  if (mile(5) && first && (C.refr = (C.refr || 0) + 1) % 3 === 0) { const used = new Set([first]); for (let i = 0; i < 2; i++) { const t = nearestEnemy(first.x, first.y, 260, used); if (!t) break; used.add(t); C.bolts.push({ pts: [{ x: first.x, y: first.y }, { x: t.x, y: t.y }], t: 0.07, color: '#9ad8ff' }); hitEnemy(t, dmgPerTick * 1.3, { el: 'veyl', canCrit: true, infuse: true, procMult: 0.4 }); } }
}
function chainLightning(from, tgt, dmg, jumps, el, used, col, decay = 0.85) {
  const pts = [{ x: from.x, y: from.y }];
  let cur = tgt, d = dmg, n = 0;
  const forever = P.S.flags.stormcrown;
  while (cur && (n <= jumps || (forever && n < 40))) {
    used.add(cur); pts.push({ x: cur.x, y: cur.y });
    const was = cur.dead; hitEnemy(cur, d, { el, canCrit: true, infuse: true });
    if (el === 'arc' && P.weapon === 'arccaster' && from.x === P.x) {
      if (mile(3) && !cur.dead) { cur.static = (cur.static || 0) + 1; if (cur.static >= 5) { cur.static = 0; C.bolts.push({ pts: [{ x: cur.x + rand(-40, 40), y: -10 }, { x: cur.x, y: cur.y }], t: 0.2, color: '#fff7a0' }); aoe(cur.x, cur.y, 70 * P.S.area, dmg * 1.6); ring(cur.x, cur.y, 70 * P.S.area, '#ffe95a'); } }
      if (mile(8) && cur.dead && !was) C.fireT = Math.min(C.fireT, 0.06);
    }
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
    if (e.dead || e.mute || e.delay > 0 || (excl && excl.has(e)) || e.y < -20) continue;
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
  if (e.mute) { if (o.canCrit && Math.random() < 0.1) spark(e.x, e.y, '#b9c2cc', 2); return 0; }
  const S = P.S;
  let dmg = base, crit = false;
  if (o.canCrit) {
    const cc = S.crit + (P.coldT > 0 ? 0.04 * (P.cold || 0) : 0) + (S.flags.stillsuit && P.still ? 0.15 : 0);
    if (e.brittle > 0 || Math.random() < cc) { crit = true; dmg *= S.critMult; }
  }
  let amp = 1;
  if (stAct(e, 'arc')) amp += S.shockAmp;
  if (stAct(e, 'void')) amp += S.riftAmp;
  if (e.superAmp > 0) amp += 0.25;
  if (e.frozen > 0) amp += S.frozenAmp + (S.flags.permafrost ? 0.35 : 0);
  if (S.flags.necrosis && stAct(e, 'toxin')) amp += 0.02 * e.st.toxin.stacks;
  for (const el of ELEMENT_IDS) if (S.vsStatus[el] && stAct(e, el)) amp += S.vsStatus[el];
  if (o.pb) amp += Math.max(0, o.pb * (1 - Math.sqrt(dist2(e, P)) / 330));
  if (S.closeDmg || S.farDmg) { const d2 = dist2(e, P); if (S.closeDmg && d2 < 230 * 230) amp += S.closeDmg; if (S.farDmg && d2 > 430 * 430) amp += S.farDmg; }
  if (e.part && S.flags.dismantle) amp += 0.5;
  if (e.frozen > 0 && P.weapon === 'rime' && mile(3) && o.canCrit) amp += 0.6;
  if (P.weapon === 'rail' && mile(8) && o.el === 'kinetic' && !crit && (e.hp > e.maxHp * 0.9 || e.hp < e.maxHp * 0.4)) { crit = true; dmg *= S.critMult; }
  dmg *= amp;
  let arm = e.armor;
  if (stAct(e, 'toxin')) arm -= 0.04 * e.st.toxin.stacks * (S.flags.deepcorrode ? 2 : 1);
  if (o.el === 'kinetic') arm *= 0.5;
  dmg *= 1 - clamp(arm, 0, 0.75);
  if (e.cap || e.boss) dmg = captainDamage(e, dmg);
  if (e.champ === 'mirrored' && o.src !== 'dot' && C.t - (e.mirT || 0) > 0.7) { e.mirT = C.t; shot(e, aimAt(e), 300); }
  if (e.shieldHp > 0 && o.src !== 'dot') {
    const sd = dmg * (o.el === 'kinetic' ? 2 : 1);
    C.dmgDone = (C.dmgDone || 0) + Math.min(sd, e.shieldHp); if (!(e.shieldFlash > 0.25)) SX('play', 'hit_ward', 0.6, 1, 0.08, e.x); e.shieldFlash = 0.35; e.shieldHp -= sd; if (e.shieldHp < 0) SX('play', 'ward_break', 1, 1, 0.05, e.x); if (e.shieldHp < 0) { dmg = -e.shieldHp / (o.el === 'kinetic' ? 2 : 1); e.shieldHp = 0; spark(e.x, e.y, '#9fe8ff', 14); } else dmg = 0;
  }
  if (e.stasis > 0) { e.stasisStore += dmg; return dmg; }
  if (e.ghost && !o.el) dmg *= 0.5;
  e.hp -= dmg; if (C.t - (e.flashT ?? -9) > (e.boss || e.elite ? 0.3 : 0.12)) { e.flash = e.boss || e.elite ? 0.035 : 0.05; e.flashT = C.t; } e.lastHit = base; C.dmgDone = (C.dmgDone || 0) + dmg; if (C.dmgBy) { const k = (o.src || 'hit') + (o.src === 'react' ? ':' + C.curReact : ''); C.dmgBy[k] = (C.dmgBy[k] || 0) + dmg; }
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
  if (o.src !== 'dot' && dmg > 0) fxEv('hit', { x: e.x, y: e.y, r: e.r, dmg, crit, big: !!(e.boss || e.cap), el: o.el });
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
      if (s.stacks >= (S.flags.quickfreeze ? 3 : 5) && e.frozen <= 0 && !e.boss && !e.cap) { e.frozen = 1.2 * pot * (S.flags.permafrost ? 2 : 1) * S.ccDur; s.stacks = 0; spark(e.x, e.y, '#bff4ff', 8); }
      else if (s.stacks >= 5 && (e.boss || e.cap)) { s.stacks = 0; e.stun = 0.25; }
      break;
    case 'arc': {
      s.t = dur;
      const n = S.arcJumps + (S.flags.arcfork ? 2 * S.flags.arcfork : 0);
      const used = new Set([e]);
      let cur = e;
      for (let i = 0; i < n; i++) { const t = nearestEnemy(cur.x, cur.y, 170, used); if (!t) break; used.add(t); C.bolts.push({ pts: [{ x: cur.x, y: cur.y }, { x: t.x, y: t.y }], t: 0.1, color: '#ffe95a' }); hitEnemy(t, hitDmg * 0.35 * pot, { src: 'react', color: '#ffe95a' }); cur = t; }
      break;
    }
    case 'toxin': s.stacks = Math.min(S.toxinCap + (S.flags.necrosis ? 10 : 0), s.stacks + (P.weapon === 'blight' && mile(8) ? 3 : 1)); s.t = dur; s.base = Math.max(s.base * 0.8, hitDmg); break;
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
  SX('react', k, e.x);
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
    case 'arc+cryo': e.stun = Math.max(e.stun, (e.boss || e.cap ? 0.25 : 0.8) * S.ccDur * durM); e.superAmp = 4 * durM; hitEnemy(e, base * 0.8, { src: 'react' }); spark(e.x, e.y, R.color, 10); break;
    case 'cryo+toxin': e.brittle = 3 * durM; spark(e.x, e.y, R.color, 10); hitEnemy(e, base * 0.6, { src: 'react' }); break;
    case 'cryo+void': if (!e.boss) { e.stasis = 2 * durM; e.stasisStore = base; } else hitEnemy(e, base * 2, { src: 'react' }); ring(e.x, e.y, e.r + 10, R.color); break;
    case 'cryo+veyl': for (let i = 0; i < 6; i++) { const a = i * TAU / 6; addPB({ x: e.x, y: e.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, dmg: base * 0.6, el: 'cryo', color: '#bfe9ff', r: 5, life: 0.7, pierce: 1, src: 'aux', infuse: false, raw: true }); } break;
    case 'arc+toxin': { const st = Math.max(3, e.st.toxin ? e.st.toxin.stacks : 3); for (const o of near(170 * A).slice(0, 4)) { for (let i = 0; i < st; i++) applyStatusRaw(o, 'toxin', base); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.15, color: R.color }); } hitEnemy(e, base * 0.5, { src: 'react' }); break; }
    case 'arc+void': for (let i = 0; i < 5; i++) { const pool = near(240 * A); const t = pool.length ? pick(pool) : e; C.bolts.push({ pts: [{ x: t.x + rand(-30, 30), y: t.y - 160 }, { x: t.x, y: t.y }], t: 0.18, color: R.color }); hitEnemy(t, base * 0.8, { src: 'react' }); } break;
    case 'arc+veyl': for (const o of C.enemies) if (!o.dead && stAct(o, 'veyl')) { C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.15, color: R.color }); hitEnemy(o, base * 0.8, { src: 'react' }); } hitEnemy(e, base * 0.8, { src: 'react' }); break;
    case 'toxin+void': C.zones.push({ kind: 'blight', x: e.x, y: e.y, t: 3 * durM, r: 75 * A, dmg: base * 0.9, tick: 0 }); break;
    case 'toxin+veyl': if (!e.boss && !e.cap) e.turned = (S.flags.plaguedreams ? 6 : 3) * durM; else hitEnemy(e, base * 2, { src: 'react' }); break;
    case 'veyl+void': hitEnemy(e, base * 5, { src: 'react' }); ring(e.x, e.y, 70, '#ffffff'); spark(e.x, e.y, '#ffffff', 16); break;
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
  if (e.part) { if (!e.sweep) partLost(e); else { boom(e.x, e.y, 60); return; } }
  if (e.bomb && !e.sweep) { vatBurst(e, true); gainSurge(2); return; }
  if (e.type === 'missile') { spark(e.x, e.y, '#ffb347', 6); if (!e.sweep) gainSurge(1); return; }
  if (e.rb && !e.sweep) ribbonKill(e);
  if (e.purse) spillPurse(e);
  fxEv('kill', { x: e.x, y: e.y, r: e.r, size: e.vis || e.size, f: e.f, type: e.type, big: !!(e.boss || e.cap), boss: e.boss, cap: e.cap, champ: e.champ, part: !!e.part, id: e.id });
  P.kills++; if (C.battle) C.battle.kills++;
  if (!e.sweep && C.battle) chainKill(e);
  // Later acts: the dying fire once more
  if (!e.sweep && !e.elite && !e.boss && C.battle && Math.random() < [0, 0.3, 0.5][C.battle.act - 1] * Math.min(1.4, diff().rate) && P.y - e.y > 230 && !e.part && e.type !== 'diver') shot(e, aimAt(e) + rand(-0.12, 0.12), 215);
  if (e.champ) champDeath(e); if (e.type === 'brood') broodBurst(e);
  if (e.hauler) { C.battle.caught++; for (let i = 0; i < 5; i++) C.pickups.push({ kind: 'salt', x: e.x + rand(-20, 20), y: e.y, vx: rand(-90, 90), vy: rand(-150, -30), v: Math.round(e.haulSalt / 5) }); addText(e.x, e.y - 30, 'HAULER CAUGHT', '#ffd36a', 1, true); }
  if (e.elite) { hitstop(0.05); C.shake = Math.max(C.shake, 7); } else C.shake = Math.max(C.shake, 3.5);
  if (Math.random() < 0.33 || e.elite) boom(e.x, e.y, e.elite ? 130 : Math.min(e.size, 60));
  if (true) boom(e.x, e.y, e.size); else { spark(e.x, e.y, '#fba64c', 6); spark(e.x, e.y, '#dcd1b8', 3); if (e.size > 60) C.shake = Math.max(C.shake, e.size / 14); Audio2.play(e.size > 80 ? 'boom' : 'explode', e.size > 80 ? 0.6 : 0.3, rand(0.9, 1.2), 0.04); }
  if (!e.sweep) {
    const xpv = e.xp * S.xpGain * wrathLoot();
    for (let i = 0, n = Math.min(6, Math.ceil(xpv / 2)); i < n; i++) C.pickups.push({ kind: 'xp', x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), vx: rand(-60, 60), vy: rand(-80, 20), v: xpv / n });
    if (Math.random() < Math.min(1, e.salt * 0.5)) C.pickups.push({ kind: 'salt', x: e.x, y: e.y, vx: rand(-40, 40), vy: rand(-60, 0), v: Math.max(1, Math.round(e.salt * 1.4 * S.saltGain * wrathLoot())) });
    const coreCh = (e.boss || (e.elite && !e.mate) ? 1 : e.type === 'carrier' ? 0.06 : e.type === 'heavy' ? 0.025 : 0.003) * (S.flags.salvage ? 1.4 : 1);
    const owed = C.battle && !C.battle.coreGiven && C.waveIdx >= 2 && C.battle.kind === 'battle' && (C.battle.act === 1 ? C.battle.row <= 1 : C.battle.row === 0);
    if (!e.part && (owed || Math.random() < coreCh)) { if (C.battle) C.battle.coreGiven = true; C.pickups.push({ kind: 'core', x: e.x, y: e.y, vx: 0, vy: -40 }); }
    if (Math.random() < 0.007) C.pickups.push({ kind: 'heal', x: e.x, y: e.y, vx: 0, vy: -30 });
  }
  // On-death mechanics
  if (stAct(e, 'void')) implode(e.x, e.y, e.st.void.base || e.lastHit, 1);
  if (stAct(e, 'thermal') && (S.flags.wildfire || S.flags.wildfireAccord)) { const used = new Set([e]); for (let i = 0; i < (S.flags.wildfire ? 2 : 0) + (S.flags.wildfireAccord ? 1 : 0); i++) { const t = nearestEnemy(e.x, e.y, 180, used); if (!t) break; used.add(t); applyStatusRaw(t, 'thermal', e.st.thermal.base); } }
  if ((stAct(e, 'toxin') && S.flags.pandemic) || S.flags.gravegarden) {
    const st = Math.max(2, Math.floor((e.st.toxin && e.st.toxin.t > 0 ? e.st.toxin.stacks : 2) / 2));
    for (const o of C.enemies) if (!o.dead && o.delay <= 0 && dist2(o, e) < 14400) for (let i = 0; i < st; i++) applyStatusRaw(o, 'toxin', e.lastHit);
  }
  if (e.frozen > 0 && S.flags.shatter) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; addPB({ x: e.x, y: e.y, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, dmg: e.lastHit * 0.8, el: 'cryo', color: '#bff4ff', r: 5, life: 0.6, src: 'aux', infuse: false, freeze: S.flags.shardfreeze, raw: true }); }
  if (S.flags.voidseed && Math.random() < 0.1) C.zones.push({ kind: 'well', x: e.x, y: e.y, t: 2, r: 100 * S.area, dmg: e.lastHit * 0.4, tick: 0, pull: 240 });
  if (e.turned > 0 && S.flags.plaguedreams) for (const o of C.enemies) if (!o.dead && dist2(o, e) < 10000) for (let i = 0; i < 4; i++) applyStatusRaw(o, 'toxin', e.lastHit);
  if (P.weapon === 'ember' && mile(5) && stAct(e, 'thermal') && !e.elite) { ring(e.x, e.y, 64 * S.area, '#ff7a2e'); aoe(e.x, e.y, 64 * S.area, Math.max(e.st.thermal.base * 3, 8 * pDmg()), 'thermal', e); }
  if (P.weapon === 'blight' && mile(3) && stAct(e, 'toxin')) C.zones.push({ kind: 'blight', x: e.x, y: e.y, t: 2, r: 46 * S.area * (S.flags.rotgarden ? 1.6 : 1), dmg: 9 * pDmg(), tick: 0 });
  if (S.flags.hotblood && dist2(e, P) < 230 * 230) P.heal(0.5 * S.healMult);
  if (S.flags.bloodprice && P.kills % 8 === 0) P.heal(1 * S.healMult);
  if (e.cap && !e.boss) for (const o of C.enemies) if (o.host === e && !o.dead) { o.sweep = true; later(rand(0.05, 0.6), () => { if (!o.dead) { o.hp = 0; killEnemy(o); } }); }
  if (e.mate && captainDeath(e)) { boom(e.x, e.y, 200); C.shake = 14; }
  else if (e === C.bossRef) { C.bossRef = null; C.shake = 16; C.flash = 0.2; hitstop(0.15); boom(e.x, e.y, 260); for (let i = 0; i < 10; i++) later(i * 0.09, () => boom(e.x + rand(-80, 80), e.y + rand(-60, 60), 120)); C.zones = C.zones.filter((z) => !['elaser', 'ray', 'lob', 'lane'].includes(z.kind)); SX('play', 'boss_death'); for (const o of C.enemies.slice()) if (!o.dead && e.boss) killEnemy(o); C.eb.length = 0; }
}
// game-time scheduler: pauses with the game and dies with the battle
function hitstop(s) { if (FEEL.hitstop && C.t - (C.lastStop || -9) > 0.2) { C.hitstop = Math.max(C.hitstop || 0, s); C.lastStop = C.t; } }
function later(sec, fn) { C.sched.push({ at: C.t + sec, fn }); }
function implode(x, y, base, scale) {
  const S = P.S;
  const r = 70 * S.implodeSize * S.area * (S.flags.horizon ? 1.6 : 1) * scale;
  const d = base * 1.5 * (S.flags.horizon ? 2 : 1) * scale;
  ring(x, y, r, '#b46bff', true);
  for (const o of C.enemies) if (!o.dead && o.delay <= 0 && dist2(o, { x, y }) < r * r) { const dx = x - o.x, dy = y - o.y; if (!o.boss) { o.x += dx * 0.35; o.y += dy * 0.35; } hitEnemy(o, d, { src: 'react', color: '#b46bff' }); }
  if (S.flags.voidhunger) { for (const b of C.eb) if ((b.x - x) ** 2 + (b.y - y) ** 2 < r * r) b.dead = true; P.heal(1 * S.healMult); }
  if (S.flags.doubleimplode && scale >= 1) later(0.25, () => implode(x, y, base, 0.5));
}

// ---------- Enemy behaviour ----------
function eShoot(e, ang, spd, n = 1, spread = 0, r = 5) {
  if (!e.boss && !e.elite && !e.part && dist2(e, P) < 95 * 95) return; // never fire point-blank
  for (let i = 0; i < n; i++) shot(e, ang + (n > 1 ? -spread / 2 + spread * i / (n - 1) : 0), spd, { r });
}
const aimAt = (e) => Math.atan2(P.y - e.y, P.x - e.x);
function bezier(p0, p1, p2, p3, t) { const u = 1 - t; return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y }; }
function updateEnemy(e, dt) {
  if (e.delay > 0) { e.delay -= dt; return; }
  dt *= enemyTime();
  updateStatuses(e, dt);
  if (e.dead) return;
  e.flash -= dt; e.anim += dt; if (e.ky) e.ky = Math.max(0, e.ky - dt * 25); e.noFireT -= dt; if (e.tell > 0) e.tell -= dt; if (e.foldIn) { e.foldIn = false; ring(e.x, e.y, 50, FACTION[e.f].bullet); } e.shieldFlash = (e.shieldFlash || 0) - dt;
  const slowF = 1 - Math.min(0.6, (stAct(e, 'cryo') ? e.st.cryo.stacks * 0.08 * P.S.pot.cryo : 0));
  if ((e.boss || e.cap) && !e.part) bigShipClock(e, dt);
  if (e.boss || e.elite) { // big ships shake off control: at most a short hold, then five seconds of immunity
    if (e.ccImm > 0) { e.ccImm -= dt; e.stun = 0; e.frozen = 0; if (e.stasis > 0) e.stasis = Math.min(e.stasis, 0.01); if (e.noFireT > 0.3) e.noFireT = 0; e.heldT = 0; }
    else if (held(e) || e.noFireT > 0) { e.heldT = (e.heldT || 0) + dt; if (e.heldT > (e.boss ? 0.5 : 0.9)) e.ccImm = 5; }
  }
  if (C.stat) { C.stat.n++; C.stat.eb += C.eb.length / Math.max(1, C.enemies.length); if (held(e)) C.stat.h++; }
  const isHeld = held(e);
  if (e.stun > 0) e.stun -= dt;
  if (e.part) return updatePart(e, dt);
  if (isHeld && !(e.broken > 0)) return;
  const sdt = dt * slowF * (e.champ === 'swift' ? 1.6 : 1);
  const sway = e.sq ? 0 : Math.sin(C.t * 0.7) * 34, bob = e.sq ? 0 : Math.sin(C.t * 1.7 + e.slot?.x * 0.05) * 6;
  if (e.turned > 0) {
    e.turned -= dt;
    const t = C.enemies.find((o) => o !== e && !o.dead && o.delay <= 0 && o.turned <= 0);
    if (t) { const a = Math.atan2(t.y - e.y, t.x - e.x); e.x += Math.cos(a) * 220 * sdt; e.y += Math.sin(a) * 220 * sdt; if (dist2(e, t) < (e.r + t.r) ** 2) hitEnemy(t, (20 + e.maxHp * 0.3) * dt * 2, { src: 'dot', color: '#c6ffee' }); }
    return;
  }
  if (e.boss || e.elite) return updateBigShip(e, sdt, dt);
  if (['ram', 'homing', 'ribbon', 'drop', 'vat'].includes(e.mode) && moveSpecial(e, sdt)) return;
  switch (e.mode) {
    case 'path': {
      if (e.sq && !e.shotIn && e.pt > 0.4 && (e.type === 'fighter' || e.type === 'gunner')) { e.shotIn = true; if (Math.random() < 0.3 + 0.15 * C.battle.act) houseShot(e, e.sq); }
      e.pt += sdt / 1.7 * ETYPE[e.type].speed;
      const tgt = { x: e.slot.x + sway, y: e.slot.y + bob };
      const p = bezier(e.p0, e.p1, e.p2, tgt, Math.min(1, e.pt));
      e.ang = Math.atan2(p.y - e.y, p.x - e.x); e.x = p.x; e.y = p.y;
      if (e.pt >= 1) { e.mode = 'form'; e.ang = null; }
      break;
    }
    case 'form': {
      e.x = lerp(e.x, e.slot.x + sway, ease(0.14, dt)); e.y = lerp(e.y, e.slot.y + bob, ease(0.14, dt));
      e.diveCd -= sdt;
      const divers = C.enemies.filter((o) => o.mode === 'dive').length;
      const few = C.enemies.length <= 6;
      if (e.diveCd <= 0 && (e.type === 'fighter' || e.type === 'diver' || (few && e.type === 'gunner')) && (divers < 3 + C.battle.act || few)) { e.mode = 'dive'; e.dv = { t: 0, sx: e.x }; e.diveCd = few ? rand(1.5, 3) : rand(4, 8); }
      if (few && e.diveCd > 3) e.diveCd = rand(0.5, 2.5);
      break;
    }
    case 'dive': {
      e.dv.t += sdt;
      const spd = 260 * ETYPE[e.type].speed * (0.9 + 0.12 * C.battle.act);
      if (e.dv.t < 0.5) { e.y -= 60 * sdt; e.x += Math.sin(e.dv.t * 8) * 2; }
      else { const tx = e.dv.t < 1.6 ? P.x : e.x; const a = Math.atan2(H + 100 - e.y, (tx - e.x) * 1.6); e.x += Math.cos(a) * spd * sdt; e.y += Math.max(0.5, Math.sin(a)) * spd * sdt; e.ang = Math.PI / 2 - (tx - e.x) * 0.002; }
      if (e.type === 'fighter' && e.dv.t > 0.6 && !e.dv.shot) { e.dv.shot = true; eShoot(e, aimAt(e), 300, C.battle.act, 0.3); }
      if (e.y > H + 60) { e.vx = 0; e.y = -50; e.x = rand(60, W - 60); e.mode = 'path'; e.pt = 0; e.p0 = { x: e.x, y: -50 }; e.p1 = { x: e.x, y: 100 }; e.p2 = { x: e.slot.x, y: e.slot.y - 60 }; e.ang = null; }
      break;
    }
    case 'hauler': moveHauler(e, sdt); return;
    case 'swarm': {
      const spd = 210 * ETYPE[e.type].speed;
      e.vx = lerp(e.vx, clamp(P.x - e.x, -1, 1) * 120, ease(0.03, dt)); e.x += e.vx * sdt; e.y += spd * sdt;
      if (e.y > H + 50) { e.passes = (e.passes || 0) + 1; if (e.passes > 2 && C.battle.stage !== 'siege') { e.dead = true; return; } e.y = -40; e.x = rand(40, W - 40); }
      break;
    }
  }
  // firing
  e.fireT -= sdt;
  if (e.sq && e.sq.fire !== 'free' && (e.type === 'fighter' || e.type === 'gunner')) return;
  if (e.fireT <= 0 && e.y > 20 && e.y < H * 0.62 && (e.mode !== 'path' || (C.battle.act > 1 && e.pt > 0.3 && !ETYPE[e.type].spec))) {
    const T = ETYPE[e.type]; e.fireT = T.fire * rand(0.75, 1.3) / ((0.75 + 0.3 * C.battle.act) * gunRate() * Math.min(1.5, threat()));
    if (T.spec && specialistFire(e)) return;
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
    e.pt += sdt / 2;
    const p = bezier(e.p0, e.p1, e.p2, e.slot, Math.min(1, e.pt)); e.x = p.x; e.y = p.y;
    if (e.pt >= 1) { e.mode = 'hover'; if ((e.boss || e.mini) && window.UI) UI.bossBanner(e); }
    return;
  }
  if (e.mode === 'flee') { e.y -= 170 * dt; e.patT = 9; return; }
  if (e.mode === 'bridge') { e.brT -= dt; const up = e.brT > 0.9; e.y += ((up ? -e.vis * 0.62 : hoverY(e.vis)) - e.y) * ease(up ? 0.035 : 0.09, dt); if (e.brT <= 0) { e.mode = 'hover'; e.patT = 0.6; if (e.boss === 3 && e.phase < 4) { for (const o of partsOf(e, 'wall')) { o.sweep = true; o.hp = 0; killEnemy(o); } raiseWalls(e, 0.03); } fxEv('return', { e, x: e.x, y: hoverY(e.vis) }); C.shake = Math.max(C.shake, 10); } return; }
  if (!e.noBob && !(e.cap && moveCaptain(e, sdt))) {
    const k = ease(e.broken > 0 ? 0.01 : 0.05, dt), vis = e.vis || 300; e.pressT = (e.pressT || 0) - dt;
    const tx = W / 2 + Math.sin(C.t * 0.45 + (e.swayP || 0)) * swayX(vis), ty = hoverY(vis) + Math.sin(C.t * 0.9) * 14 + (e.pressT > 0 ? H * 0.16 : 0);
    e.x += (tx - e.x) * k; e.y += (ty - e.y) * k;
  }
  if (e.broken > 0) return;
  if (e.shut) return;
  if (C.battle.act > 1 && !e.charge && !(e.open > 0) && !e.shell && !e.chn) { e.supT = (e.supT ?? 1) - sdt * gunRate(); if (e.supT <= 0) { e.supT = C.battle.act === 2 ? 1.7 : 1.35; for (const s of [-1, 1]) shot(e, aimAt(e) + s * 0.16, 250, { x: e.x + s * e.r * 0.7, y: e.y + e.r * 0.5 }); } }
  if (e.shell || e.reloadT > 0) return;
  e.patT -= sdt * [0, 0.9, 1.15, 1.5][C.battle.act];
  const act = e.boss || C.battle.act;
  if (e.boss) {
    const fr = e.hp / e.maxHp;
    const ph = fr > 0.66 ? 1 : fr > 0.36 ? 2 : fr > 0.12 ? 3 : 4;
    if (ph !== e.phase) { e.phase = ph; e.shieldHp = e.shieldMax * 0.6; C.eb.length = 0; fxEv('phase', { e, phase: ph, x: e.x, y: e.y, r: e.vis / 2 }); ring(e.x, e.y, 200, '#fff'); C.shake = Math.max(C.shake, 10); hitstop(0.12); if (window.UI) UI.bossPhase(e); if (ph < 4) return bridge(e, ph); }
  } else if (e.cap && e.phase < 2 && e.hp < e.maxHp * 0.5) {
    e.phase = 2; e.pattern = 0; e.shieldHp = e.shieldMax * 0.5; fxEv('phase', { e, phase: 2, x: e.x, y: e.y, r: e.vis / 2 }); ring(e.x, e.y, 200, '#ff9b3a'); C.shake = Math.max(C.shake, 10); hitstop(0.1); UI.toast(e.name + ' is wounded, and angry', '#ff5a4a');
    if (e.role === 'hunter' && !Game.run.hunterBled) { Game.run.hunterBled = true; e.mode = 'flee'; UI.toast('"Not today, then."', '#d9d4c7'); }
  }
  e.spin += sdt * (e.boss === 3 ? 1.6 : 1.1);
  if (e.patT > 0) return;
  const ph = e.phase || 1;
  const pats = e.boss ? BOSS_PATTERNS[e.boss][ph - 1] : CAPTAINS[e.cap].phases[ph - 1];
  const name = pats[e.pattern++ % pats.length];
  runPattern(e, name, act);
  e.patT /= (0.55 + 0.45 * gunRate()) * (e.phase === 4 || e.enraged ? 1.4 : 1) * 1.22 * (1 + 0.16 * (act - 1));
}
function runPattern(e, name, act) {
  const a0 = aimAt(e);
  if (PATTERNS[name]) { e.patT = PATTERNS[name](e, act); return; }
  switch (name) {
    case 'fan': eShoot(e, a0, 250, 9 + act, 1.4, 6); e.patT = 1.3; break;
    case 'aimed3': for (let i = 0; i < 3; i++) later(i * 0.16, () => !e.dead && eShoot(e, aimAt(e), 340, 3, 0.18)); e.patT = 1.1; break;
    case 'aimedStream': for (let i = 0; i < 8; i++) later(i * 0.07, () => !e.dead && eShoot(e, aimAt(e) + rand(-0.08, 0.08), 420, 1, 0, 5)); e.patT = 1; break;
    case 'ring': for (let i = 0; i < 22; i++) eShoot(e, i * TAU / 22 + e.spin, 200, 1, 0, 6); e.patT = 1.2; break;
    case 'ring2': for (let k = 0; k < 2; k++) later(k * 0.26, () => { if (e.dead) return; for (let i = 0; i < 26; i++) eShoot(e, i * TAU / 26 + k * 0.12 + e.spin, 170 + k * 50, 1, 0, 6); }); e.patT = 1.5; break;
    case 'spiral': { for (let n = 1; n <= 27; n++) later(n * 0.07, () => { if (e.dead) return; for (let k = 0; k < 3; k++) eShoot(e, e.spin * 2.4 + n * 0.32 + k * TAU / 3, 220, 1, 0, 5); }); e.patT = 2.4; break; }
    case 'doubleSpiral': { for (let n = 1; n <= 35; n++) later(n * 0.08, () => { if (e.dead) return; for (let k = 0; k < 4; k++) { eShoot(e, n * 0.27 + k * TAU / 4, 210, 1, 0, 5); eShoot(e, -n * 0.27 + k * TAU / 4, 170, 1, 0, 5); } }); e.patT = 3; break; }
    case 'lasers': { const xs = [P.x, rand(40, W - 40), rand(40, W - 40)].slice(0, 1 + act); for (const x of xs) C.zones.push({ kind: 'elaser', x, y: 0, w: 36, src: e, warn: 0.9, t: 1.7, hit: false }); e.patT = 1.6; break; }
    case 'sweepLaser': C.zones.push({ kind: 'elaser', x: e.x, y: 0, w: 46, warn: 0.9, t: 2.8, sweep: P.x > e.x ? 170 : -170, hit: false }); e.patT = 2.2; break;
    case 'lattice': for (let i = 0; i < 7; i++) C.zones.push({ kind: 'elaser', x: 40 + i * 76 + (e.pattern % 2) * 38, y: 0, w: 22, warn: 1.1, t: 1.8, hit: false }); e.patT = 2.4; break;
    case 'summon': if (C.enemies.length < 30) for (let i = 0; i < 4 + act; i++) spawnEnemy(i % 2 ? 'diver' : 'fighter', e.f, { mode: 'swarm', delay: i * 0.2, x: e.x + rand(-80, 80), y: e.y + 40 }); e.patT = 1.2; break;
  }
}

// ---------- Effects ----------
function spark(x, y, color, n = 6) { for (let i = 0; i < n && C.fx.length < 700; i++) { const a = rand(0, TAU), s = rand(60, 260); C.fx.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(0.2, 0.5), t0: 0.5, color, r: rand(1.5, 3) }); } }
function ring(x, y, r, color, inward) { C.fx.push({ k: 'ring', x, y, r, t: 0.35, t0: 0.35, color, inward }); }
function boom(x, y, size) {
  const ex = pick(['boom1', 'boom2', 'boom3', 'boom4']);
  if (!playAnim(ex, x, y, Math.max(90, size * 2.2), size > 150 ? 40 : 60)) C.fx.push({ k: 'boom', x, y, size: size * 1.3, t: 0.5, t0: 0.5, f: 0 });
  spark(x, y, '#ffd08a', Math.min(18, 6 + size / 8));
  if (size > 60) C.shake = Math.max(C.shake, size / 14);
}
function addText(x, y, s, color, scale = 1, label = false) {
  if (C.texts.length > 60 && !label) return;
  if (label) for (const t of C.texts) if (t.label && t.s === String(s) && Math.abs(t.x - x) < 120 && Math.abs(t.y - y) < 80 && t.t > t.t0 * 0.4) return;
  C.texts.push({ x, y: Math.max(label ? 96 : 84, y), s: String(s), color, t: label ? 0.9 : 0.6, t0: label ? 0.9 : 0.6, scale, label });
}

// ---------- Player update ----------
function hurtPlayer(dmg) {
  if (P.inv > 0 || Game.state !== 'play' || C.done) return;
  const S = P.S; if (C.battle) C.battle.hitsTaken++;
  if (Math.random() < S.dodge) { addText(P.x, P.y - 40, 'EVADE', '#9fc4ff', 1, true); P.inv = 0.3; if (S.flags.evadeblade) { P.evadeBuff = 0.5; const t = nearestEnemy(P.x, P.y, 600); if (t) { C.bolts.push({ pts: [{ x: P.x, y: P.y }, { x: t.x, y: t.y }], t: 0.12, color: '#fff' }); hitEnemy(t, 30 * pDmg(), { src: 'blade', el: 'kinetic' }); } } return; }
  if (P.shield > 0) { fxEv('shieldHit', { x: P.x, y: P.y }); if (S.flags.lastplate) { ring(P.x, P.y, 170, '#7fe3ff'); for (const b of C.eb) if (dist2(b, P) < 170 * 170) b.dead = true; } P.shield--; P.shieldT = 0; P.inv = 0.6; ring(P.x, P.y, 50, '#7fe3ff'); SX('play', 'ward_hit'); return; }
  if (P.hull.passive === 'fold' && P.foldCd <= 0) {
    P.foldCd = S.flags.navigator ? 3 : 6; P.inv = 1;
    const ox = P.x, oy = P.y; P.x = clamp(P.x + (P.x < W / 2 ? 140 : -140), 30, W - 30); P.y = clamp(P.y + 40, 200, H - 60);
    ring(ox, oy, 40, '#4fb8ff'); ring(P.x, P.y, 40, '#4fb8ff'); Audio2.play('warp', 0.5);
    if (S.flags.navigator) for (const e of C.enemies) if (!e.dead && stAct(e, 'veyl')) { e.st.veyl.t = 0.001; }
    dmg *= 0.5;
  }
  const taken = Math.max(1, Math.round(dmg * S.dmgTaken - S.armor));
  P.hp -= taken; P.inv = 0.9; chainBreak(); C.shake = Math.max(C.shake, 10); C.flash = 0.06; hitstop(0.09); fxEv('playerHit', { x: P.x, y: P.y, dmg: taken, hp: P.hp, max: S.maxHp });
  addText(P.x, P.y - 30, '-' + taken, '#ff5a4a', 1.2, true);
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
  if (S.shieldMax > 0 && P.shield < S.shieldMax) { P.shieldT += dt * S.shieldRate; if (P.shieldT >= 13) { P.shieldT = 0; P.shield++; } }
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
  C.t += dt; C.waveT += dt; if (C.recoil > 0) C.recoil -= dt;
  if (C.sched.length) { const due = C.sched.filter((j) => j.at <= C.t); if (due.length) { C.sched = C.sched.filter((j) => j.at > C.t); for (const j of due) j.fn(); } }
  updatePlayer(dt); zoneSounds();
  updateWeapon(dt); updateBeam(dt); updateAux(dt); spiceUpdate(dt); stageUpdate(dt);
  const S = P.S;
  // player bullets
  for (const b of C.pb) {
    if (b.dead) continue;
    b.age += dt; b.life -= dt;
    if (b.life <= 0) { if (b.kind === 'orb' && (S.flags.orbcollapse || mile(8))) { aoe(b.x, b.y, b.r * 2.2, b.dmg * 3 * (S.flags.orbcollapse && mile(8) ? 2 : 1) * (b.fed || 1), 'void'); ring(b.x, b.y, b.r * 2.2, '#b46bff', true); } b.dead = true; continue; }
    if (b.home || b.kind === 'missile') {
      const t = nearestEnemy(b.x, b.y, b.kind === 'missile' ? 700 : 260);
      if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), cur = Math.atan2(b.vy, b.vx); let d = a - cur; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const na = cur + clamp(d, -b.home * dt, b.home * dt); const sp = b.kind === 'missile' ? Math.min(b.maxSpd, Math.hypot(b.vx, b.vy) + 900 * dt) : Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
      else if (b.kind === 'missile') b.vy -= 600 * dt;
    }
    if (b.kind === 'flame') { const k = Math.pow(0.6, dt); b.vx *= k; b.vy *= k; b.r += 22 * dt; }
    if (b.grow) b.r += 6 * dt;
    if (b.kind === 'wave') { b.ww += 90 * dt; if (b.back && b.y < 60 && b.vy < 0) { b.back = false; b.vy *= -1; b.dmg *= 0.7; b.hit = new Set(); b.life = Math.max(b.life, 1.5); } }
    if (b.kind === 'split' && b.bounce && (b.x < 6 || b.x > W - 6)) { b.vx = Math.abs(b.vx) * (b.x < 6 ? 1 : -1); b.life += 0.15; }
    if (b.kind === 'orb' && mile(3)) for (const eb of C.eb) if (!eb.dead && dist2(eb, b) < (b.r + 30) ** 2) { eb.dead = true; b.fed = Math.min(mile(5) ? 2.2 : 1, b.fed + 0.06); if (mile(5)) b.r = Math.min(b.r + 0.5, 46); }
    if (b.kind === 'orb') {
      b.vy *= 0.995; b.tick -= dt;
      if (C.bossRef && !C.bossRef.dead && dist2(C.bossRef, b) < (C.bossRef.r + b.r) ** 2) { b.vy *= 0.9; b.x += (C.bossRef.x - b.x) * 0.05; }
      for (const e of C.enemies) { if (e.dead || e.delay > 0 || e.boss || e.elite) continue; const d2 = dist2(e, b); if (d2 < b.pull * b.pull) { const d = Math.sqrt(d2) || 1; e.x += (b.x - e.x) / d * 120 * dt; e.y += (b.y - e.y) / d * 120 * dt; } }
      if (b.tick <= 0) { b.tick = 0.12; for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, b) < (b.r + e.r) ** 2) hitEnemy(e, b.dmg * (b.fed || 1) * (e.boss || e.elite ? 2 : 1), { el: 'void', canCrit: true, infuse: true, procMult: 0.4, prism: b.prism }); }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < -60 || b.y > H + 60 || b.x < -60 || b.x > W + 60) { b.dead = true; continue; }
    if (b.kind === 'orb') continue;
    if (S.flags.bulletcut && b.src !== 'aux') for (const eb of C.eb) if (!eb.dead && (eb.x - b.x) ** 2 + (eb.y - b.y) ** 2 < (b.r + eb.r) ** 2 && Math.random() < 0.25) { eb.dead = true; spark(eb.x, eb.y, '#fff', 3); }
    if (b.burn) for (const eb of C.eb) if (!eb.dead && (eb.x - b.x) ** 2 + (eb.y - b.y) ** 2 < (b.r + eb.r) ** 2 && Math.random() < 0.3) eb.dead = true;
    if (b.slow) for (const eb of C.eb) if (!eb.slowed && !eb.orbit && Math.abs(eb.y - b.y) < 16 && Math.abs(eb.x - b.x) < b.ww) { eb.slowed = true; eb.vx *= 0.6; eb.vy *= 0.6; }
    if (P.weapon === 'rime' && mile(8) && b.src !== 'aux' && b.kind === 'bolt') for (const eb of C.eb) if (!eb.slowed && !eb.orbit && (eb.x - b.x) ** 2 + (eb.y - b.y) ** 2 < 900) { eb.slowed = true; eb.vx *= 0.55; eb.vy *= 0.55; }
    if (b.kind === 'wave' && (S.flags.wavecut || b.eat)) for (const eb of C.eb) if (!eb.dead && Math.abs(eb.y - b.y) < 14 && Math.abs(eb.x - b.x) < b.ww) eb.dead = true;
    for (const e of C.enemies) {
      if (e.dead || e.delay > 0 || e.y < -30) continue;
      let hit;
      if (b.kind === 'wave') hit = Math.abs(e.y - b.y) < e.r + 10 && Math.abs(e.x - b.x) < b.ww + e.r;
      else hit = (e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2;
      if (!hit || (b.hit && b.hit.has(e))) continue;
      if (b.hit) b.hit.add(e);
      if (b.raw) { hitEnemy(e, b.dmg, { src: 'react', color: b.color }); if (!e.dead && b.el !== 'kinetic') applyStatusRaw(e, b.el, b.dmg); }
      else hitEnemy(e, b.dmg * (b.ramp ? 1 + 0.25 * Math.min(6, b.hit.size - 1) : 1), { el: b.el, canCrit: true, infuse: b.infuse, prism: b.prism, src: b.src, pb: b.pb, procMult: b.kind === 'flame' ? 0.3 : 1, color: ELEMENTS[b.el]?.color });
      if (b.shove && !e.boss && !e.elite && !e.part && e.mode === 'form') e.y -= b.shove;
      if (P.weapon === 'rime' && mile(5) && e.frozen > 0 && b.kind === 'bolt' && b.src !== 'aux') for (const s of [-1, 1]) { const nb = addPB({ x: b.x, y: b.y, vx: s * 520, vy: -620, dmg: b.dmg * 0.6, el: 'cryo', color: '#bff4ff', r: 4, life: 0.6, src: 'aux', infuse: false }); nb.hit = nb.hit || new Set(); nb.hit.add(e); }
      if (b.freeze && !e.dead && !e.boss && !e.cap) e.frozen = Math.max(e.frozen, 1);
      if (b.kind === 'wave' && S.flags.wavechill) applyStatusRaw(e, 'cryo', b.dmg);
      if (b.kind !== 'flame') { spark(b.x, b.y, b.color, 2); if (Math.random() < 0.35) C.fx.push({ k: 'p', x: b.x, y: b.y - 6, vx: 0, vy: 0, t: 0.12, t0: 0.12, color: '#ffffff', r: 7 }); if (!e.boss && !e.elite) e.ky = 2; }
      if (b.splash) { aoe(b.x, b.y, b.splash * S.area, b.dmg * 0.6, b.el === 'kinetic' ? null : b.el, e); ring(b.x, b.y, b.splash * S.area, b.color);
        if (b.hop) { const nb = addPB({ x: b.x, y: b.y, vx: rand(-60, 60), vy: -360, dmg: b.dmg * 0.75, el: b.el, color: b.color, r: 7, splash: b.splash * 0.85, kind: 'glob', mini: true, life: 0.34, src: 'aux', pop: true }); nb.hit = new Set([e]); }
        if (b.kind === 'glob' && S.flags.sludge) C.zones.push({ kind: 'blight', x: b.x, y: b.y, t: 2.5, r: 40 * S.area, dmg: b.dmg * 0.3, tick: 0 });
        if (b.kind === 'glob' && S.flags.cluster && !b.mini) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.6; addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, dmg: b.dmg * 0.4, el: b.el, color: b.color, r: 6, splash: 30, kind: 'glob', mini: true, life: 0.4, src: 'aux' }); } }
      if (b.kind === 'split' && b.gen > 0) for (let i = 0; i < 3; i++) { const a = Math.atan2(b.vy, b.vx) + (i - 1) * 0.6; const nb = addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: b.dmg * 0.5, el: b.el, color: b.color, r: 4, kind: 'split', gen: b.gen - 1, life: b.bounce ? 0.8 : 0.5, src: 'aux', bounce: b.bounce, seek: b.seek, home: b.seek ? 5 : 0 }); nb.hit = new Set([e]); }
      if (S.flags.fracture && b.src !== 'aux' && Math.random() < 0.2) for (let i = -1; i <= 1; i += 2) { const a = Math.atan2(b.vy, b.vx) + i * 0.5; const nb = addPB({ x: b.x, y: b.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, dmg: b.dmg * 0.5, el: b.el, color: b.color, r: 3, life: 0.5, src: 'aux' }); nb.hit = new Set([e]); }
      if (S.flags.ricochet && !b.ric && b.kind !== 'wave' && b.kind !== 'flame') { const t = nearestEnemy(b.x, b.y, 300, b.hit || new Set([e])); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.ric = true; if (!b.hit) b.hit = new Set(); b.hit.add(e); continue; } }
      if (b.pierce > 0) { b.pierce--; if (b.kind === 'rail' && S.flags.shockwake) { const ex = e.x, ey = e.y, dd = b.dmg * 0.5; later(0.4, () => { aoe(ex, ey, 30, dd); ring(ex, ey, 30, '#e9f6ff'); }); } continue; }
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
    if (e.bomb) continue;
    if (dist2(e, P) < (e.r * (e.boss || e.cap ? 0.8 : 0.62) + 13) ** 2) {
      if (S.flags.wyrm && !e.boss) { hitEnemy(e, 60 * pDmg() * 3 * dt * 10, { src: 'dot' }); continue; }
      if (S.flags.thorns) hitEnemy(e, 60 * pDmg() * 4, { src: 'react' });
      if (P.inv <= 0) { hurtPlayer((e.boss || e.elite ? 22 + 6 * C.battle.act : 13 + 5 * C.battle.act) * diff().dmg); if (!e.boss && !e.elite && e.type !== 'heavy' && e.type !== 'carrier') { e.hp = 0; killEnemy(e); } }
    }
  }
  // enemy bullets
  const edt = dt * enemyTime();
  for (const b of C.eb) {
    if (b.dead) continue;
    bulletStep(b, edt); b.x += b.vx * edt; b.y += b.vy * edt; b.life -= edt;
    if (b.life <= 0 || b.y > H + 20 || b.y < -40 || b.x < -30 || b.x > W + 30) { b.dead = true; continue; }
    const d2 = (b.x - P.x) ** 2 + (b.y - P.y) ** 2;
    if (d2 < (b.r + 7) ** 2) { b.dead = true; hurtPlayer(b.dmg); continue; }
    if (!b.grazed && P.inv <= 0 && d2 < grazeR() ** 2) grazeShot(b);
  }
  // zones
  for (const z of C.zones) {
    z.t -= dt;
    if (z.vy) z.y += z.vy * dt;
    if (z.src && z.kind === 'elaser' && (z.src.dead || z.src.broken > 0)) { z.t = 0; continue; }
    if (z.kind === 'ray') { rayStep(z, edt); z.t += dt - edt; continue; }
    if (z.kind === 'lane') { z.warn -= dt; continue; }
    if (z.kind === 'emine') { mineStep(z); continue; }
    if (z.kind === 'lob') { z.warn -= dt; if (z.warn <= 0 && !z.hit) { z.hit = true; z.t = 2.2; boom(z.x, z.y, 90); C.shake = Math.max(C.shake, 6); if (z.src && !z.src.dead) for (let i = 0; i < 6; i++) shot(z.src, i * TAU / 6 + z.x, 150, { x: z.x, y: z.y }); } if (z.hit && P.inv <= 0 && dist2(P, z) < (z.r * 0.8) ** 2) hurtPlayer((8 + 4 * C.battle.act) * diff().dmg); continue; }
    if (z.kind === 'elaser') {
      if (z.sweep && z.warn <= 0) z.x = clamp(z.x + z.sweep * dt, 20, W - 20);
      z.warn -= dt;
      if (z.warn <= 0 && Math.abs(P.x - z.x) < z.w / 2 + 5 && P.inv <= 0) hurtPlayer([0, 14, 24, 52][C.battle.act] * diff().dmg);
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
    if (d < mag || C.done || (p.kind !== 'core' && p.kind !== 'heal' && p.kind !== 'boon' && p.kind !== 'key' && p.age > 1.7)) { const s = C.done ? 1400 : d < mag ? 700 : 520; p.vx = (P.x - p.x) / d * s; p.vy = (P.y - p.y) / d * s; }
    else { p.vx *= 0.96; p.vy = p.vy * 0.96 + 60 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y > H + 30) { p.dead = true; continue; }
    if (d < 22 || dist2(p, P) < 484 || (C.done && d <= 1400 * dt)) {
      p.dead = true; const reach = !C.done && P.y < H * 0.6 ? 1.5 : 1; // flying up into the wreckage pays half again
      fxEv('pickup', { kind: p.kind, x: p.x, y: p.y, v: p.v, reach: reach > 1 });
      if (p.kind === 'xp') { gainXp(p.v * reach); }
      else if (p.kind === 'salt') { P.salt += saltValue(p.v * reach); }
      else if (p.kind === 'boon') takeBoon(p.id);
      else if (p.kind === 'heal') { P.heal(10 * S.healMult); addText(P.x, P.y - 30, '+10', '#8dff5a', 1, true); }
      else if (p.kind === 'core') coreCharge();
      else if (p.kind === 'key') { Game.run.keys = (Game.run.keys || 0) + 1; UI.toast('Vault Key acquired', '#ffe08a'); }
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
  const live = C.enemies.filter((e) => !e.ghost && e.type !== 'missile').length;
  if (!C.done) {
    // The next beat comes in on the heels of the last one, or on the clock if you are slow. Big ships wait for a clear sky.
    const nx = b.waves[C.waveIdx], big = nx && (nx.elite || nx.boss || nx.mini || nx.hunter), few = nx && nx.beat === 'climax' ? 3 : 3 + b.act, minT = nx && nx.beat === 'breathe' ? 2 : 3.6;
    if (nx && !C.bossRef && C.waveT > minT && live <= (big ? 0 : few)) nextWave();
    else if (nx && !big && !C.bossRef && C.waveT > (nx.beat === 'climax' ? 13 : 10.5) && live < 30) nextWave();
    else if (live && live <= 2 && C.waveIdx >= b.waves.length && C.waveT > 14 && !C.bossRef) for (const e of C.enemies) { if (e.mode === 'form' && e.type !== 'heavy' && e.type !== 'carrier') e.diveCd = Math.min(e.diveCd, 0.4); }
    else if (live === 0 && C.waveIdx >= b.waves.length && stageHold()) { /* stage keeps the fight going */ }
    else if (live === 0 && C.waveIdx >= b.waves.length && C.waveT > 3.6) { C.done = true; finishPower(); fxEv('cleared', {}); C.doneT = 1.6; for (const e of C.enemies) e.dead = true; C.eb.length = 0; C.zones = C.zones.filter((z) => !['elaser', 'ray', 'lob', 'lane', 'emine'].includes(z.kind)); }
  } else {
    C.doneT -= dt;
    if (C.doneT <= 0 && C.pickups.length === 0) Game.onBattleWon();
  }
}
function gainXp(v) {
  P.xp += v;
  while (P.xp >= P.xpNext) { P.xp -= P.xpNext; P.level++; P.xpNext = Math.round(8 + P.level * 6 + P.level ** 1.7); Game.pendingLevels++; }
}
// Cores won in battle charge the weapon: the later levels need two or three. Cores bought or forged (gainCore) are always a full level.
const coreNeed = () => (P.wlevel < 3 ? 1 : P.wlevel < 6 ? 2 : 3);
function coreCharge() {
  if (P.wlevel >= 8) return gainCore();
  P.cores = (P.cores || 0) + 1; if (P.cores >= coreNeed()) { P.cores = 0; return gainCore(); }
  addText(P.x, P.y - 46, 'CORE ' + P.cores + ' OF ' + coreNeed(), '#ffd36a', 1.1, true); fxEv('core', { x: P.x, y: P.y, n: P.cores, need: coreNeed() });
}
function gainCore() {
  Audio2.play('power', 0.6); const Wd = WEAPONS[P.weapon];
  if (P.wlevel < 8) { P.wlevel++; const m = Wd.miles && Wd.miles[P.wlevel]; UI.toast(m ? `${Wd.name} ${P.wlevel}: ${m[0]}. ${m[1]}` : Wd.name + ', level ' + P.wlevel, ELEMENTS[Wd.elem].color); fxEv('weaponUp', { level: P.wlevel, milestone: m ? m[0] : null }); }
  else if (P.S.flags.overcharge) { P.overchargeBonus += 0.04; Player.recompute(P); UI.toast('Overcharge +4% damage', '#ffd36a'); }
  else { P.salt += 15; UI.toast('+15 Veyl-salt (weapon at max)', '#ffd36a'); }
}

// ---------- Rendering (HD) ----------
const SNAP = (v) => v;
const FONT_NUM = 'Rajdhani, sans-serif', FONT_HEAD = 'Michroma, sans-serif';
function pText(g, s, x, y, col, size = 16, align = 'center', font = FONT_NUM, stroke = 'rgba(5,4,10,.85)', weight = '700') {
  g.font = weight + ' ' + size + 'px ' + font; g.textAlign = align; g.textBaseline = 'alphabetic';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = Math.max(2, size / 5); g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}

// ----- Backgrounds: layered HD nebula + starfield + a world drifting below -----
const BG = { y: 0, t: 0, dust: null };
const THEMES = {
  1: { neb: 'neb_gold', nebA: 0.7, stars: 'stars', planet: 'pl_arid_big', px: 0.72, tint: 'rgba(40,20,6,.25)' },
  2: { neb: 'neb_red', nebA: 0.8, stars: 'stars', planet: 'pl_magma_big', px: 0.2, tint: 'rgba(30,6,6,.2)' },
  3: { neb: 'neb_green', nebA: 0.75, stars: 'stars2', planet: 'pl_greengiant_big', px: 0.78, tint: 'rgba(4,20,12,.2)' },
  storm: { neb: 'neb_gold', nebA: 1, stars: 'stars', planet: 'pl_dry_big', px: 0.5, tint: 'rgba(80,50,15,.25)', sand: true },
  asteroid: { neb: 'neb_blue', nebA: 0.8, stars: 'stars', planet: 'pl_lunar_big', px: 0.8 },
  rift: { neb: 'neb_purple', nebA: 1, stars: 'stars2', planet: null, tint: 'rgba(30,8,40,.2)' },
  derelict: { neb: 'neb_blue', nebA: 0.7, stars: 'stars2', planet: 'pl_lunar_big', px: 0.25 },
  title: { neb: 'neb_gold', nebA: 0.55, stars: 'stars', planet: 'pl_arid_big', px: 0.5 },
};
function tile(g, name, w, h, scroll, alpha = 1, size = 300, comp) {
  const im = Sprites.img[name]; if (!im || !im.naturalWidth) return;
  g.save(); g.globalAlpha = alpha; if (comp) g.globalCompositeOperation = comp;
  const y0 = (scroll % size) - size;
  for (let y = y0; y < h; y += size) for (let x = 0; x < w; x += size) g.drawImage(im, x, y, size + 0.5, size + 0.5);
  g.restore();
}
// Painted-in-3D ground passing below: one seamless 1:2 loop per place, loaded when first needed.
const ACT_BG = { 0: ['desert'], 1: ['desert', 'desert', 'graveyard'], 2: ['magma', 'magma', 'ice'], 3: ['lattice', 'lattice', 'throne'] };
const STAGE_BG = { storm: 'storm', asteroid: 'graveyard', derelict: 'graveyard', rift: 'rift', minefield: 'minefield', convoy: 'throne', hunter: 'graveyard', arena: 'throne', siege: 'desert', bossDesert: 'desert', bossSun: 'magma', bossLattice: 'lattice' };
function pickBackdrop(cfg) { const k = 'bg_' + (cfg.kind === 'boss' ? ['desert', 'magma', 'lattice'][cfg.act - 1] : STAGE_BG[cfg.stage] || pick(ACT_BG[cfg.act])); Sprites.lazy(k); return k; }
function drawGround(g, w, h, name) {
  const im = Sprites.lazy(name); if (!im || !im.complete || !im.naturalWidth) return false;
  const th = w * im.naturalHeight / im.naturalWidth, y0 = (BG.y * 30) % th - th;
  for (let y = y0; y < h; y += th) g.drawImage(im, 0, y, w, th + 0.6);
  return true;
}
function drawBackgroundN(g, w, h, dt, act = 1, stage = null, ox = 0, oy = 0) {
  BG.y += dt; BG.t += dt;
  const T = THEMES[stage] || THEMES[act] || THEMES[1];
  nativeT(g, ox, oy);
  g.fillStyle = PAL.ink; g.fillRect(0, 0, w, h);
  const ground = drawGround(g, w, h, (C.battle && C.battle.bg) || 'bg_' + (ACT_BG[act] || ACT_BG[0])[0]);
  if (!ground) {
  tile(g, T.neb, w, h, BG.y * 6, T.nebA, 340);
  const pl = T.planet && Sprites.img[T.planet];
  if (pl && pl.naturalWidth) { const sz = Math.max(w, 300) * 0.95, per = h + sz * 1.6; const py = ((BG.y * 5 + h * 0.55) % per) - sz * 0.6; g.globalAlpha = C.battle && Game.state !== 'title' ? 0.6 : 1; g.drawImage(pl, w * T.px - sz / 2, py - sz / 2, sz, sz); g.globalAlpha = 1; }
  tile(g, T.stars, w, h, BG.y * 14, 1, 260, 'lighter');
  tile(g, T.stars === 'stars' ? 'stars2' : 'stars', w, h, BG.y * 34, 0.8, 300, 'lighter');
  }
  if (!ground && T.tint) { g.fillStyle = T.tint; g.fillRect(0, 0, w, h); }
  if (T.sand) { // salt storm: wind-driven grit
    if (!BG.dust) BG.dust = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), l: rand(6, 26), v: rand(0.6, 1.6) }));
    g.strokeStyle = 'rgba(230,190,120,.35)'; g.lineWidth = 1; g.beginPath();
    for (const d of BG.dust) { const yy = ((d.y * h) + BG.t * 140 * d.v) % h, xx = ((d.x * w) + BG.t * 90 * d.v) % (w + 30) - 15; g.moveTo(xx, yy); g.lineTo(xx + d.l * 0.6, yy + d.l); }
    g.stroke();
  }
}

// ----- Ships -----
function shipSprite(e) {
  if (e.spr) return e.spr;
  if (e.boss) return 'boss_' + e.boss;
  if (ETYPE[e.type]?.spec) return 'sp_' + e.type;
  const f = e.ghost ? 'riftborn' : e.f;
  if (e.elite) return 'elite_' + f;
  return 'e_' + f + '_' + (e.type === 'phantom' ? 'diver' : e.type);
}
const shipBase = shipSprite;
function playAnim(name, x, y, size, fps = 50) {
  const r = Sprites.resolve(name); if (!r) return false;
  if (C.fx.length > 400) return true;
  const n = r.m.frames || 1;
  C.fx.push({ k: 'anim', name, x, y, size, t: n / fps, t0: n / fps, n, rot: rand(0, TAU) });
  return true;
}
function drawEnemy(e) {
  if (e.delay > 0) return;
  const big = e.boss || e.elite || e.mini;
  if (e.type === 'missile') { Sprites.draw('m_orange', e.x, e.y, 46, 0, (e.ang || 0) + Math.PI / 2); return; }
  const rot = e.rot != null ? e.rot : e.ang != null && !big ? e.ang - Math.PI / 2 : 0;
  const x = e.x + (e.kx || 0), y = e.y - (e.ky || 0);
  const asp = Sprites.aspect(shipSprite(e));
  const size = e.vis || e.size * (e.boss ? 1.75 : big ? 1.6 : e.type === 'carrier' ? 1.5 : 1.22) * (!big && asp < 0.75 ? 0.82 : 1);
  ctx.save(); if (e.ghost) ctx.globalAlpha = 0.5;
  const name = shipSprite(e);
  if (e.champ) { const c = CHAMPS[e.champ].color; glowAt(x, y, e.size * 0.95, c, 0.45 + 0.12 * Math.sin(C.t * 6)); }
  if (e.enraged) glowAt(x, y, e.vis * 0.5, '#ff3a1a', 0.4);
  const lift = big ? 22 : 12; // drop shadow on the void below: separates hulls from the backdrop
  Sprites.mode = 'shadow'; Sprites.draw(name, x + lift * 0.4, y + lift, size * 0.96, 0, rot, 0.4);
  Sprites.mode = e.turned > 0 ? 'turned' : null;
  const ok = Sprites.draw(name, x, y, size, 0, rot);
  Sprites.mode = null;
  if (ok && e.flash > 0.01) { Sprites.mode = 'white'; Sprites.draw(name, x, y, size, 0, rot, 0.55); Sprites.mode = null; }
  ctx.restore();
  if (!ok) drawVectorShip(x, y, e.size, { corvane: '#c04a2a', ashguard: '#8a5ca8', lattice: '#4fbf6a', riftborn: '#9a5cff', throne: '#5a7aff' }[e.f] || '#888', true, ETYPE[e.type]?.style || 2);
  if (e.shut) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,226,138,.28)'; ctx.strokeStyle = 'rgba(255,244,210,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, e.vis * 0.42, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (e.champ) pText(ctx, CHAMPS[e.champ].name, x, y - e.r - 20, CHAMPS[e.champ].color, 19);
  if (e.frozen > 0 || e.stasis > 0) glowAt(x, y, e.r * 1.6, e.stasis > 0 ? '#9a9aff' : '#bff4ff', 0.55);
  if (e.shieldHp > 0) {
    // energy shield: a faint hex-lit bubble that flares when struck
    const a = 0.12 + 0.18 * e.shieldHp / e.shieldMax + (e.shieldFlash > 0 ? 0.4 : 0);
    const rx = e.r * (big ? 1.5 : 1.3), ry = e.r * (big ? 1.35 : 1.3);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, Math.min(rx, ry) * 0.55, x, y, Math.max(rx, ry));
    gr.addColorStop(0, 'rgba(70,200,255,0)'); gr.addColorStop(0.85, 'rgba(70,200,255,' + a * 0.6 + ')'); gr.addColorStop(1, 'rgba(160,235,255,' + a * 1.6 + ')');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  let ix = x - 16;
  for (const el of ELEMENT_IDS) if (stAct(e, el)) { glowAt(ix, y - e.r - 12, 8, ELEMENTS[el].color, 0.9); ctx.fillStyle = ELEMENTS[el].color; ctx.beginPath(); ctx.arc(ix, y - e.r - 12, 3.5, 0, TAU); ctx.fill(); ix += 11; }
  if (!e.boss && !e.cap && e.hp < e.maxHp && (e.part || e.champ || ETYPE[e.type]?.style === 2)) { const bw = 48, bx = x - bw / 2, by = y + e.r + 10; ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = e.part ? '#ffb347' : '#ff4a3a'; ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 5); }
}
const hullSprite = (id, vx = 0) => { const k = 'p_' + (HULLS[id] ? id : 'kestrel'), b = vx < -140 ? k + '_l' : vx > 140 ? k + '_r' : k; return Sprites.img[b] ? b : k; };
const HULL_SIZE = { kestrel: 84, strider: 80, bulwark: 96, wraith: 92 };
function drawPlayerShip(x, y, scale, t, hullId, hpFrac, moving, vx = 0) {
  const spr = hullSprite(hullId, vx);
  const sz = (HULL_SIZE[hullId] || 86) * scale / 2;
  const fl = 0.75 + 0.25 * Math.sin(t * 40) + (moving ? 0.25 : 0);
  glowAt(x - sz * 0.14, y + sz * 0.5, sz * 0.26 * fl, '#46e0ff', 0.9);
  glowAt(x + sz * 0.14, y + sz * 0.5, sz * 0.26 * fl, '#46e0ff', 0.9);
  glowAt(x, y + sz * 0.56, sz * 0.18 * fl, '#ffffff', 0.8);
  Sprites.mode = 'shadow'; Sprites.draw(spr, x + sz * 0.1, y + sz * 0.22, sz * 0.96, 0, 0, 0.4); Sprites.mode = null;
  if (!Sprites.draw(spr, x, y, sz)) drawVectorShip(x, y, 52, '#b9c9e8', false, 0);
  if (hpFrac < 0.35) { glowAt(x + rand(-10, 10) * scale / 2, y + rand(-10, 10) * scale / 2, 10 * scale / 2, '#ff6a2a', 0.5 + Math.random() * 0.4); }
}
function drawPlayer() {
  const blink = P.inv > 0 && Math.floor(C.t * 20) % 2 === 0;
  const x = P.x, y = P.y + (C.recoil > 0 ? 2 : 0);
  if (!blink) drawPlayerShip(x, y, 2, C.t, P.hullId, P.hp / P.S.maxHp, !P.still, P.vx);
  if (P.shield > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(70,224,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 52, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.25; ctx.lineWidth = 10; ctx.stroke(); ctx.restore(); }
  if (P.inv > 0.5 && P.hull.passive === 'fold') glowAt(x, y, 70, '#9ad8ff', 0.4);
  if (P.drones) for (const d of P.drones) { glowAt(d.x, d.y + 16, 10, '#46e0ff', 0.8); Sprites.draw('drone', d.x, d.y, 42); }
  if (P.blades) for (const b of P.blades) { glowAt(b.x, b.y, 18, '#bff4ff', 0.6); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(C.t * 12); ctx.fillStyle = '#eef6ff'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, -3); ctx.lineTo(12, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.rotate(Math.PI / 2); ctx.fill(); ctx.restore(); }
  if (Input.pointerActive) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill(); glowAt(x, y, 9, '#46e0ff', 0.9); }
}
const EL_SHOT = { kinetic: 'p_cyan', thermal: 'p_orange', cryo: 'p_teal', arc: 'p_yellow', toxin: 'p_green', void: 'p_violet', veyl: 'p_white' };
// Enemy shots: a dark rim, a saturated ring and a hot centre, baked once per colour, so they read over any ground.
const _orb = {};
function shotOrb(col) {
  let c = _orb[col]; if (c) return c; c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  const disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(48, 48, r, 0, TAU); g.fill(); };
  const gr = g.createRadialGradient(48, 48, 14, 48, 48, 48); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00'); disc(48, gr);
  disc(27, 'rgba(20,6,6,.9)'); disc(23, col); const g2 = g.createRadialGradient(44, 43, 0, 48, 48, 17); g2.addColorStop(0, '#fff'); g2.addColorStop(0.55, '#fff'); g2.addColorStop(1, col); disc(17, g2);
  return (_orb[col] = c);
}
const EB_SHOT = { corvane: 'e_red', ashguard: 'e_yellow', lattice: 'e_green', riftborn: 'e_purple', throne: 'e_blue' };
const EB_CORE = { corvane: '#ff8a6a', ashguard: '#ffe28a', lattice: '#b4ff9a', riftborn: '#d6a0ff', throne: '#9ab4ff' };

// ----- World -----
function drawWorld(dt) {
  const act = C.battle ? C.battle.act : 1;
  drawBackgroundN(fctx, FW + 12, PX.BH + 12, dt, act, C.battle && C.battle.stage, FO.x - 6, FO.y - PX.fy - 6);
  beginField();
  for (const z of C.zones) {
    if (z.kind === 'elaser') {
      if (z.warn > 0) {
        ctx.fillStyle = 'rgba(255,40,70,' + (0.1 + 0.1 * Math.sin(C.t * 30)) + ')'; ctx.fillRect(z.x - z.w / 2, 0, z.w, H);
        ctx.strokeStyle = 'rgba(255,90,110,.75)'; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -C.t * 60; ctx.lineWidth = 2; ctx.strokeRect(z.x - z.w / 2, -10, z.w, H + 20); ctx.setLineDash([]);
      } else {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createLinearGradient(z.x - z.w, 0, z.x + z.w, 0); gr.addColorStop(0, 'rgba(255,30,60,0)'); gr.addColorStop(0.3, 'rgba(255,30,60,.55)'); gr.addColorStop(0.5, 'rgba(255,220,230,1)'); gr.addColorStop(0.7, 'rgba(255,30,60,.55)'); gr.addColorStop(1, 'rgba(255,30,60,0)');
        ctx.fillStyle = gr; ctx.fillRect(z.x - z.w, -120, z.w * 2, H + 320); ctx.restore();
      }
      continue;
    }
    if (z.kind === 'rock') continue;
    if (z.kind === 'emine') { glowAt(z.x, z.y, 26, '#ff7a2e', 0.4 + 0.3 * Math.sin(C.t * 7 + z.spin)); if (!Sprites.draw('mine', z.x, z.y, 44, 0, z.spin + C.t * 0.6)) { ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(z.x, z.y, 14, 0, TAU); ctx.fill(); } continue; }
    if (z.kind === 'ray') { drawRay(z); continue; }
    if (z.kind === 'lane') { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,90,40,.05)'); g.addColorStop(1, 'rgba(255,90,40,.42)'); ctx.fillStyle = g; ctx.fillRect(z.x - z.w / 2, 0, z.w, H); ctx.fillStyle = 'rgba(255,170,90,.9)'; for (let i = 0; i < 6; i++) { const y = ((C.t * 700 + i * 170) % (H + 100)) - 50; ctx.beginPath(); ctx.moveTo(z.x - 16, y); ctx.lineTo(z.x, y + 18); ctx.lineTo(z.x + 16, y); ctx.lineTo(z.x, y + 8); ctx.fill(); } continue; }
    if (z.kind === 'lob') { const k = clamp(1 - z.warn / z.w0, 0, 1); if (!z.hit) { ctx.strokeStyle = 'rgba(255,140,60,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,110,40,.22)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, TAU); ctx.fill(); const bx = lerp(z.sx, z.x, k), by = lerp(z.sy, z.y, k) - Math.sin(k * Math.PI) * 130; glowAt(bx, by, 30, '#ff7a2e', 1); glowAt(bx, by, 14, '#fff2c0', 1); } else { glowAt(z.x, z.y, z.r * 1.25, '#ff5a1a', Math.min(0.85, z.t)); glowAt(z.x, z.y, z.r * 0.6, '#ffd08a', Math.min(0.6, z.t * 0.5)); } continue; }
    if (z.kind === 'bolt') { // storm lightning telegraph / strike
      if (z.warn > 0) { ctx.strokeStyle = 'rgba(255,230,150,' + (0.3 + 0.3 * Math.sin(C.t * 40)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      else { glowAt(z.x, z.y, z.r * 1.4, '#fff2c0', Math.min(1, z.t * 4)); }
      continue;
    }
    const col = { sun: '#ff6ad5', blight: '#8dff5a', well: '#b46bff', fire: '#ff7a2e', mine: '#ffd08a' }[z.kind] || '#ffffff';
    if (z.kind === 'mine') { glowAt(z.x, z.y, 16, col, 0.9); ctx.fillStyle = Math.floor(C.t * 6) % 2 ? '#fff' : col; ctx.beginPath(); ctx.arc(z.x, z.y, 4, 0, TAU); ctx.fill(); continue; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, z.t * 2) * 0.55;
    const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); g.addColorStop(0, z.kind === 'well' ? '#000' : col); g.addColorStop(0.6, col + '55'); g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
    if (z.kind === 'well' || z.kind === 'sun') { ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.5 + 0.5 * ((C.t * 2) % 1)), 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  // asteroids (stage hazard)
  for (const z of C.zones) if (z.kind === 'rock') { Sprites.draw(z.spr2 && Sprites.resolve(z.spr2) ? z.spr2 : z.spr, z.x, z.y, z.r * 2.4, 0, z.rot); if (z.flash > 0) glowAt(z.x, z.y, z.r, '#ffffff', 0.4); }
  // pickups
  for (const p of C.pickups) {
    const art = PK_ART[p.kind];
    if (art && Sprites.resolve(art[0])) { const sz = p.kind === 'xp' && p.v > 3 ? 30 : art[1]; glowAt(p.x, p.y, sz * 0.75, art[2], 0.6); Sprites.draw(art[0], p.x, p.y, sz, 0, p.kind === 'xp' || p.kind === 'salt' ? C.t * 2 + p.x : Math.sin(C.t * 3) * 0.15); if (art[3]) pText(ctx, art[3], p.x, p.y - 30, '#ffd98a', 22); continue; }
    if (p.kind === 'boon') { const B = BOONS[p.id], s = 1 + 0.1 * Math.sin(C.t * 7); glowAt(p.x, p.y, 40 * s, B.color, 0.85); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#1b1410'; ctx.strokeStyle = B.color; ctx.lineWidth = 3; ctx.fillRect(-14, -14, 28, 28); ctx.strokeRect(-14, -14, 28, 28); ctx.restore(); pText(ctx, B.icon + '\uFE0E', p.x, p.y + 8, B.color, 24, 'center', 'sans-serif'); pText(ctx, B.name, p.x, p.y - 28, B.color, 21); continue; }
    if (p.kind === 'xp') { const big = p.v > 3; glowAt(p.x, p.y, big ? 16 : 11, '#46e0ff', 0.9); ctx.fillStyle = '#eaffff'; ctx.beginPath(); ctx.arc(p.x, p.y, big ? 3.5 : 2.5, 0, TAU); ctx.fill(); }
    else if (p.kind === 'salt') { glowAt(p.x, p.y, 16, '#ffb347', 0.8); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(C.t * 3); ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 0); ctx.lineTo(0, 7); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff6dc'; ctx.fillRect(-1.5, -3, 3, 3); ctx.restore(); }
    else if (p.kind === 'heal') { glowAt(p.x, p.y, 24, '#6aff8a', 0.9); ctx.fillStyle = '#e8ffe8'; ctx.fillRect(p.x - 7, p.y - 2.5, 14, 5); ctx.fillRect(p.x - 2.5, p.y - 7, 5, 14); }
    else if (p.kind === 'core') { const pu = 1 + 0.15 * Math.sin(C.t * 8); glowAt(p.x, p.y, 34 * pu, '#ffb347', 0.95); glowAt(p.x, p.y, 14, '#ffffff', 0.9); pText(ctx, 'POWER CORE', p.x, p.y - 30, '#ffd98a', 22); }
    else if (p.kind === 'key') { glowAt(p.x, p.y, 30, '#ffd36a', 0.9); Sprites.draw('pl_yellowsun', p.x, p.y, 26); pText(ctx, 'VAULT KEY', p.x, p.y - 26, '#ffd98a', 20); }
  }
  for (const e of C.enemies) drawEnemy(e);
  // player shots
  ctx.save();
  for (const b of C.pb) {
    const col = b.prism ? ELEMENTS[b.prism].color : b.color;
    if (b.kind === 'flame') { glowAt(b.x, b.y, b.r * 1.3, b.life > 0.25 ? '#ffb347' : '#ff4a1a', Math.min(1, b.life * 3) * 0.8); continue; }
    if (b.kind === 'wave') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, b.life); ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.ellipse(b.x, b.y + 18, b.ww, 26, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = Math.min(1, b.life); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore(); continue; }
    if (b.kind === 'orb') { glowAt(b.x, b.y, b.r * 2.4, '#b46bff', 0.9); Sprites.draw('plasma_violet', b.x, b.y, b.r * 3.2, 0, C.t * 4); ctx.fillStyle = '#12002a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, TAU); ctx.fill(); continue; }
    if (b.kind === 'rail') { glowAt(b.x, b.y + 40, 40, '#bfe8ff', 0.6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,200,255,.5)'; ctx.fillRect(b.x - 7, b.y, 14, 100); ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 2.5, b.y, 5, 100); ctx.restore(); continue; }
    const a = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    if (b.kind === 'missile') { Sprites.draw('m_orange', b.x, b.y, 44, 0, a); glowAt(b.x - Math.sin(a) * 0, b.y + 12, 10, '#ffb347', 0.7); continue; }
    ctx.globalCompositeOperation = 'lighter';
    const spr = b.prism ? EL_SHOT[b.prism] : EL_SHOT[b.el] || 'p_cyan';
    if (!Sprites.draw(spr, b.x, b.y, Math.max(26, b.r * 7), 0, a)) glowAt(b.x, b.y, b.r * 2, col, 1);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  if (C.beamOn && C.beams && Game.state === 'play') for (const bm of C.beams) {
    const x0 = bm.x, x1 = bm.x + (bm.ang || 0) * P.y;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(79,184,255,.35)'; ctx.lineWidth = bm.w * 2.2; ctx.beginPath(); ctx.moveTo(x0, P.y - 26); ctx.lineTo(x1, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,210,255,.9)'; ctx.lineWidth = bm.w; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = bm.w * 0.35; ctx.stroke(); ctx.restore();
    glowAt(x0, P.y - 30, bm.w * 2, '#bfe8ff', 0.8);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const bt of C.bolts) {
    ctx.globalAlpha = Math.min(1, bt.t * 10);
    ctx.beginPath(); ctx.moveTo(bt.pts[0].x, bt.pts[0].y);
    for (let i = 1; i < bt.pts.length; i++) { const a = bt.pts[i - 1], c = bt.pts[i]; for (let k = 1; k < 4; k++) ctx.lineTo(lerp(a.x, c.x, k / 4) + rand(-8, 8), lerp(a.y, c.y, k / 4) + rand(-8, 8)); ctx.lineTo(c.x, c.y); }
    ctx.strokeStyle = bt.color; ctx.lineWidth = 6; ctx.globalAlpha *= 0.35; ctx.stroke(); ctx.globalAlpha = Math.min(1, bt.t * 10); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  drawSpiceWorld();
  drawPlayer();
  // enemy shots: glowing faction orbs with a bright core so they always read on top
  const fac = C.battle ? C.battle.faction : 'corvane';
  for (const b of C.eb) {
    const age = 8 - (b.life ?? 8), sc = age < 0.08 ? 0.5 + age * 6 : 1, d = b.r * 5.4 * sc, im = shotOrb(b.color);
    ctx.drawImage(im, b.x - d / 2, b.y - d / 2, d, d);
  }
  // effects
  ctx.save();
  for (const f of C.fx) {
    const k = Math.max(0, f.t / f.t0);
    if (f.k === 'p') { glowAt(f.x, f.y, f.r * 2.2, f.color, k); }
    else if (f.k === 'ring') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.strokeStyle = f.color; ctx.lineWidth = 4 * k + 1; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(1, f.inward ? f.r * k : f.r * (1 - k * 0.7)), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'anim') { ctx.globalCompositeOperation = 'lighter'; Sprites.draw(f.name, f.x, f.y, f.size, Math.min(f.n - 1, (1 - k) * f.n), f.rot); ctx.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'boom') glowAt(f.x, f.y, f.size * 0.6 * (1.4 - k), '#ff9b3a', k);
  }
  ctx.restore();
  for (const t of C.texts) {
    ctx.globalAlpha = Math.min(1, t.t / t.t0 * 2.5);
    const pop = t.t0 - t.t < 0.08 ? 1.25 : 1;
    pText(ctx, t.label ? t.s.toUpperCase() : t.s, t.x, t.y, t.color, Math.round((t.label ? 26 : 24) * t.scale * pop));
  }
  ctx.globalAlpha = 1;
  if (C.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.45, C.flash * 2) + ')'; ctx.fillRect(0, 0, W, H); }
  if (C.battle && C.battle.stage === 'storm') { // closing visibility vignette
    const g = ctx.createRadialGradient(P.x, P.y, 160, P.x, P.y, 720); g.addColorStop(0, 'rgba(60,35,10,0)'); g.addColorStop(1, 'rgba(60,35,10,.72)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
const PK_ART = { xp: ['pk_xp', 22, '#3fb4e6'], salt: ['pk_salt', 26, '#ffb347'], heal: ['pk_heal', 42, '#6aff8a'], core: ['pk_core', 52, '#ffb347', 'POWER CORE'], key: ['pk_key', 50, '#ffd36a', 'VAULT KEY'] };
function drawRay(z) {
  const L = 1400; ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.ang);
  if (z.warn > 0) { ctx.fillStyle = 'rgba(255,70,50,' + (0.10 + 0.08 * Math.sin(C.t * 28)) + ')'; ctx.fillRect(0, -z.w / 2, L, z.w); ctx.fillStyle = 'rgba(255,190,150,.85)'; ctx.fillRect(0, -1, L, 2); }
  else { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, -z.w, 0, z.w); g.addColorStop(0, 'rgba(255,60,30,0)'); g.addColorStop(0.32, 'rgba(255,80,40,.6)'); g.addColorStop(0.5, 'rgba(255,245,225,1)'); g.addColorStop(0.68, 'rgba(255,80,40,.6)'); g.addColorStop(1, 'rgba(255,60,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, -z.w, L, z.w * 2); }
  ctx.restore();
}
function drawCombat(dt) {
  drawFrameBezel();
  const amp = Math.min(6, C.shake / 3) * FEEL.shake;
  FO.x = PX.fx + (amp ? rand(-amp, amp) : 0); FO.y = PX.fy + (amp ? rand(-amp, amp) : 0);
  out.save(); nativeT(out); if (PX.fx > 6) { out.beginPath(); out.rect(PX.fx - 3, 0, FW + 6, PX.BH); out.clip(); }
  drawWorld(dt);
  out.restore();
  FO.x = PX.fx; FO.y = PX.fy;
  drawFrameLines();
  drawHUD();
}
function drawFrameBezel() {
  out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
  out.fillStyle = '#05040a'; out.fillRect(0, 0, cv.width, cv.height);
}
function drawFrameLines() {
  const g = pctx; nativeT(g);
  const x0 = PX.fx, y0 = PX.fy;
  // ink washes behind the instruments, top and bottom
  const top = Math.max(26, y0 + 4), bot = Math.max(26, PX.BH - y0 - FH + 6);
  let gr = g.createLinearGradient(0, 0, 0, top + 12); gr.addColorStop(0, 'rgba(20,14,11,.94)'); gr.addColorStop(0.7, 'rgba(20,14,11,.74)'); gr.addColorStop(1, 'rgba(20,14,11,0)'); g.fillStyle = gr; g.fillRect(x0 - 3, 0, FW + 6, top + 12);
  gr = g.createLinearGradient(0, PX.BH - bot - 14, 0, PX.BH); gr.addColorStop(0, 'rgba(20,14,11,0)'); gr.addColorStop(0.4, 'rgba(20,14,11,.76)'); gr.addColorStop(1, 'rgba(20,14,11,.95)'); g.fillStyle = gr; g.fillRect(x0 - 3, PX.BH - bot - 14, FW + 6, bot + 14);
}
function hudBar(g, x, y, w, h, frac, col, col2) {
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, w, h);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col2 || '#fff'); gr.addColorStop(0.35, col); gr.addColorStop(1, col);
  g.fillStyle = gr; g.fillRect(x, y, w * clamp(frac, 0, 1), h);
}
function drawHUD() {
  const S = P.S, g = pctx; nativeT(g);
  const L = PX.fx + 2, R0 = PX.fx + FW - 2;
  const ty = PX.overlay ? PX.fy + 13 : PX.fy - 7;
  const R = Math.min(R0, (window.innerWidth - 58) / PX.cssPx + 28); // keep LV and wave pips clear of the pause button
  const Wd = WEAPONS[P.weapon];
  pText(g, Wd.name.toUpperCase(), L, ty, ELEMENTS[Wd.elem].color, 9, 'left', FONT_HEAD, 'rgba(0,0,0,.8)', '400');
  const nw = g.measureText(Wd.name.toUpperCase()).width + 6;
  for (let i = 0; i < 8; i++) { g.fillStyle = i < P.wlevel ? PAL.amber : 'rgba(255,255,255,.14)'; g.fillRect(L + nw + i * 5, ty - 7, 3.5, 7); }
  pText(g, 'LV ' + P.level, R - 30, ty, '#f1e6cf', 11, 'right');
  const b = C.battle;
  if (b && !b.waves[0].boss) { const n = b.waves.length, wx = R - 62 - n * 6; for (let i = 0; i < n; i++) { g.fillStyle = i < C.waveIdx ? '#f1e6cf' : 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(wx + i * 6, ty - 3.5, 2, 0, TAU); g.fill(); } }
  // xp line along the field's top edge
  g.fillStyle = 'rgba(70,224,255,.15)'; g.fillRect(PX.fx, PX.fy - 3, FW, 1.5); g.fillStyle = PAL.cyan; g.fillRect(PX.fx, PX.fy - 3, FW * P.xp / P.xpNext, 1.5);
  const by = PX.overlay ? PX.fy + FH - 9 : PX.fy + FH + 14;
  const hf = P.hp / S.maxHp;
  hudBar(g, L + 1, by - 7, 96, 6, hf, hf < 0.3 ? '#ff4a3a' : '#e8b35a', hf < 0.3 ? '#ffb0a0' : '#fff2c8');
  pText(g, Math.ceil(P.hp) + ' / ' + S.maxHp, L + 102, by, '#f1e6cf', 11, 'left');
  for (let i = 0; i < S.shieldMax; i++) { g.fillStyle = i < P.shield ? PAL.cyan : 'rgba(70,224,255,.18)'; g.fillRect(L + 1 + i * 9, by - 14, 7, 3); }
  pText(g, '◆ ' + P.salt, R0 - 2, by, '#ffd36a', 12, 'right');
  if (Game.run && Game.run.keys) pText(g, '⚿ ' + Game.run.keys, R0 - 46, by, '#ffe08a', 11, 'right');
  if (P.S.flags.foldengine) pText(g, P.blinkCd <= 0 ? 'FOLD READY' : 'FOLD ' + Math.ceil(P.blinkCd), PX.fx + FW / 2, by, P.blinkCd <= 0 ? PAL.cyan : '#666', 10);
  const bs = C.bossRef;
  if (bs && bs.mode === 'hover') {
    const y = PX.fy + (PX.overlay ? 24 : 8), x = PX.fx + 24, w = FW - 48;
    pText(g, bs.name, PX.fx + FW / 2, y + 7, bs.cap ? '#ffd98a' : '#f1e6cf', 8, 'center', FONT_HEAD, 'rgba(0,0,0,.85)', '400');
    hudBar(g, x, y + 12, w, 4, bs.hp / bs.maxHp, bs.cap ? '#ffb347' : '#ff3a4a', '#ffd0d0');
    if (bs.shieldHp > 0) { g.fillStyle = PAL.cyan; g.fillRect(x, y + 17, w * bs.shieldHp / bs.maxHp, 1.2); }
    if (!bs.cap) for (const ph of [2 / 3, 1 / 3]) { g.fillStyle = '#000'; g.fillRect(x + w * ph, y + 11, 0.8, 6); }
  }
  drawSpiceHUD(g);
  if (b && b.fort) { const fw = 120, fx = PX.fx + FW / 2 - fw / 2, fy = PX.fy + FH - 14; hudBar(g, fx, fy, fw, 4, b.fort.hp / b.fort.max, '#8dc7a0', '#e8fff0'); pText(g, 'Pilgrim ship', PX.fx + FW / 2, fy - 4, '#d8efd8', 9.5); }
  if (b && b.timer != null && !C.done) pText(g, 'HOLD ' + Math.max(0, Math.ceil(b.timer - C.stageT)) + 's', PX.fx + FW / 2, PX.fy + (PX.overlay ? 44 : 30), '#ffd98a', 15);
}

// ---------- Ambient scene behind menus, map and dialogue (whole screen) ----------
const Scene = { t: 0, ships: [] };
function drawScene(dt, act = 0, opts = {}) {
  Scene.t += dt;
  const g = pctx;
  drawBackgroundN(g, PX.BW + 1, PX.BH + 1, dt, act, opts.ships ? 'title' : null);
  if (opts.ships) {
    const ww = PX.BW * 2, hh = PX.BH * 2;
    if (Scene.act !== act || Scene.w !== ww) { Scene.ships = []; Scene.act = act; Scene.w = ww; }
    if (!Scene.ships.length) {
      const fac = ['corvane', 'ashguard', 'lattice'][Math.max(0, act - 1)];
      for (let i = 0; i < 4; i++) Scene.ships.push({ spr: 'e_' + fac + '_' + pick(['fighter', 'diver', 'gunner']), x: rand(40, ww - 40), y: rand(-hh * 0.6, hh * 0.2), vy: rand(40, 80), vx: rand(-6, 6), s: rand(60, 76) });
    }
    ctx = pctx; nativeT(pctx); pctx.scale(0.5, 0.5);
    for (const sh of Scene.ships) {
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      if (sh.y > hh + 80) { sh.y = -80; sh.x = rand(40, ww - 40); }
      Sprites.draw(sh.spr, sh.x, sh.y, sh.s);
    }
    drawPlayerShip(ww * 0.5 + Math.sin(Scene.t * 0.7) * 40, hh * 0.6 + Math.sin(Scene.t * 1.3) * 8, 2.4, Scene.t, store.get('vf_lasthull', 'kestrel'), 1, true);
    ctx = fctx;
  }
  nativeT(g);
  const v = g.createRadialGradient(PX.BW / 2, PX.BH / 2, PX.BH * 0.25, PX.BW / 2, PX.BH / 2, PX.BH * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, opts.dim ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.45)');
  g.fillStyle = v; g.fillRect(0, 0, PX.BW, PX.BH);
}
