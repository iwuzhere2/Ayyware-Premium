// BOSSES: captains (mini-bosses) and their gimmicks, stagger, destructible parts, the pattern library, specialist enemies,
// authored formations, mines, the hunter, and the places that use them (arena, observatory).

// ---------- Captains ----------
// vis = drawn length in world units; turrets = [x, y] offsets from the centre; phases switch at half hull.
// Every captain has one set-piece trick (see GIM below) and one honest way to punish it.
const CAPTAINS = {
  vashti: { name: 'Vashti the Tithe-Taker', sub: 'Corvane privateer', spr: 'cap_vashti', f: 'corvane', acts: [1], vis: 300, taunt: 'Everyone pays, little kestrel. I just keep the ledger.',
    hint: 'Her grapple steals your salt. Make it miss and she is wide open.',
    turrets: [[-74, 26], [74, 26]], phases: [['broadside', 'tithe', 'aimed3', 'curtain'], ['tithe', 'broadside', 'homing', 'aimedStream', 'tithe', 'curtain']] },
  slagmother: { name: 'The Slagmother', sub: 'Furnace barge of House Corvane', spr: 'cap_slagmother', f: 'corvane', acts: [1], vis: 290, taunt: 'She melts down whole towns. Listen: you can hear them in the metal.',
    hint: 'Shoot the ladles while they are still near her. The slag goes where it falls.',
    turrets: [[0, 62]], phases: [['ladle', 'fan', 'pour', 'ring'], ['ladle', 'petals', 'pour', 'lob', 'ladle', 'ring2']] },
  reaver: { name: 'Hook and Halter', sub: 'The Reaver twins', spr: 'cap_reaver', f: 'corvane', acts: [1, 2], vis: 190, twin: true, taunt: 'Hook takes the wings. Halter takes the rest.',
    hint: 'A live chain hangs between them. Break one twin and it drops.',
    turrets: [], phases: [['charge', 'aimedStream', 'chain', 'fan'], ['charge', 'chain', 'aimed3', 'homing']] },
  ironwake: { name: 'Ironwake', sub: 'War-train of the salt roads', spr: 'serpent_head', f: 'corvane', acts: [1, 2], vis: 120, serpent: 7, taunt: 'Forty cars of iron, and every one has a gun.',
    hint: 'The last car is the boiler. Everything behind the engine can be derailed.',
    turrets: [], phases: [['aimed3', 'fan', 'rail'], ['aimedStream', 'ring', 'rail', 'rail', 'aimed3']] },
  jackdaw: { name: 'The Jackdaw', sub: 'Thief of the lanes', spr: 'e_throne_diver', f: 'throne', acts: [1], vis: 132, hpk: 0.8, nimble: true, taunt: 'Watch closely, your grace. Which one of me has your purse?',
    hint: 'Three ships, one thief. Follow the real one through the shuffle.',
    turrets: [], phases: [['aimed3', 'shells', 'fan'], ['shells', 'starburst', 'aimedStream', 'shells', 'homing']] },
  ossuary: { name: 'Ossuary Galleon', sub: 'Ashguard deserters, praying as they fire', spr: 'cap_ossuary', f: 'ashguard', acts: [2], vis: 320, taunt: 'They nail the dead to the hull. It is meant as an honour.',
    hint: 'When the bell tolls, find the shadow the light does not reach.',
    turrets: [[-62, 40], [62, 40]], phases: [['broadside', 'judgement', 'summon', 'sweepLaser'], ['judgement', 'curtain', 'homing', 'judgement', 'ring2']] },
  heliarch: { name: 'The Heliarch', sub: 'Mirror-ship of the Ashguard', spr: 'cap_heliarch', f: 'ashguard', acts: [2], vis: 290, petals: true, taunt: 'When the mirrors close, step aside. It gives back what it is given.',
    hint: 'Break the standing mirrors, or the light will find you twice.',
    turrets: [], phases: [['heliograph', 'petals', 'fan'], ['heliograph', 'cross', 'petals', 'heliograph', 'aimedStream']] },
  pyresaint: { name: 'Pyre-Saint Ordane', sub: 'Ram of the Ninth Legion', spr: 'cap_pyresaint', f: 'ashguard', acts: [2], vis: 280, taunt: 'BURN CLEAN, HERETIC. BURN CLEAN.',
    hint: 'Every charge that misses you costs him. Stay in the lane as long as you dare.',
    turrets: [], phases: [['charge', 'fan', 'charge', 'lob'], ['charge', 'charge', 'starburst', 'charge', 'aimed3']] },
  falseheir: { name: 'The False Heir', sub: 'Your own hull, better paid', spr: 'p_kestrel', f: 'throne', acts: [2], vis: 104, hpk: 0.72, nimble: true, taunt: 'They built me from your flight recordings. You drop your left wing before you turn.',
    hint: 'It carries your gun and knows your habits. It has to reload, too.',
    turrets: [], phases: [['mimic', 'aimed3', 'mimic', 'reload'], ['mimic', 'sortie', 'mimic', 'homing', 'reload']] },
  paladin: { name: 'Paladin of the Ninth Sun', sub: 'Imperial wall-ship', spr: 'cap_paladin', f: 'throne', acts: [2, 3], vis: 320, taunt: 'No shot has ever passed the wall. None has ever had to go round.',
    hint: 'Break all three plates before the first one grows back.',
    walls: true, turrets: [], phases: [['pulse', 'press', 'broadside', 'aimed3'], ['curtain', 'press', 'pulse', 'homing', 'cross']] },
  choir: { name: 'The Unmade Choir', sub: 'Something wearing a ship', spr: 'cap_choir', f: 'riftborn', acts: [3], vis: 310, taunt: 'It is singing your name. It has always been singing your name.',
    hint: 'The noose always has a gap. Go through it early.',
    turrets: [[-60, 10], [56, 34]], phases: [['noose', 'spiral', 'blink', 'homing'], ['noose', 'doubleSpiral', 'blink', 'noose', 'orbit', 'homing']] },
  cantor: { name: 'The Deep Cantor', sub: 'Gravity engine, no crew', spr: 'cap_cantor', f: 'lattice', acts: [3], vis: 280, taunt: 'Down is a matter of opinion. It has a very strong opinion.',
    hint: 'When it pushes instead of pulls, its core is showing.',
    gravity: true, turrets: [], phases: [['orbit', 'pulse', 'petals'], ['orbit', 'spiral', 'pulse', 'starburst']] },
  loom: { name: 'The Loom', sub: 'Weaver of the Lattice', spr: 'cap_loom', f: 'lattice', acts: [3], vis: 310, taunt: 'Eight hands. One pattern. You are the loose thread.',
    hint: 'Threads run between the spindles. Fewer spindles, fewer threads.',
    turrets: [], phases: [['weave', 'aimed3', 'web', 'ring'], ['weave', 'petals', 'web', 'weave', 'ring2']] },
  quorum: { name: 'The Quorum', sub: 'Five minds, one vote at a time', spr: 'e_lattice_heavy', f: 'lattice', acts: [3], vis: 168, hpk: 0.95, taunt: 'WE HAVE DISCUSSED YOU. FOUR ABSTAIN.',
    hint: 'Only the one who speaks can be hurt. The rest are walls.',
    turrets: [], phases: [['aimed3', 'ring', 'petals'], ['starburst', 'spiral', 'aimedStream', 'pulse']] },
  hunter: { name: 'The Carrion Crown', sub: 'Iskarre, Bounty-Reaver', spr: 'cap_hunter', f: 'throne', acts: [], vis: 270, pilot: 'hunter', nimble: true, taunt: 'Nothing personal, Vantaris. That is the whole point of me.',
    hint: 'She counts her shots. When she stops to reload, so does her luck.',
    turrets: [], phases: [['aimed3', 'charge', 'homing', 'reload', 'lasers'], ['starburst', 'charge', 'aimedStream', 'mines', 'web', 'reload', 'homing']] },
};
const CAP_HP = [9200, 62000, 330000];
const CAP_ROLE = { elite: 1, arena: 0.9, bounty: 1.15, warden: 1.3, hunter: 1 };
const capHp = (role) => { const b = C.battle; return CAP_HP[b.act - 1] * (CAP_ROLE[role] || 1) * (1 + 0.09 * b.row) * (0.5 + 0.5 * diff().hp) * threat() * bigScale() * (cond('ironlaw') ? 1.12 : 1); };
const capPool = (act) => Object.keys(CAPTAINS).filter((k) => CAPTAINS[k].acts.includes(act));
// The HUD covers the top of the screen: big hulls hover clear of it and keep most of their width in view.
const hoverY = (vis) => 112 + vis * 0.42;
const swayX = (vis) => Math.max(40, W / 2 - vis * 0.35);
const falseGun = () => WEAPONS[P.weapon].kind;

function spawnCaptain(id, role) {
  const D = CAPTAINS[id], b = C.battle, two = D.twin, hy = hoverY(Math.max(D.vis, 170));
  const make = (sx, hp) => {
    const e = spawnEnemy('heavy', D.f, { mode: 'path', delay: 0.4, p0: { x: sx, y: -200 }, p1: { x: sx, y: 40 }, p2: { x: sx, y: hy - 40 }, slot: { x: sx, y: hy } });
    Object.assign(e, { cap: id, elite: true, champ: null, role, spr: D.spr, vis: D.vis, size: D.vis * 0.62, r: Math.max(30, D.vis * 0.29), hp, maxHp: hp, armor: 0.15, xp: 42, salt: 24, name: D.name, sub: D.sub, pilot: D.pilot, taunt: D.taunt, hint: D.hint, phase: 1, pattern: 0, patT: 1.4, spin: 0, homeX: sx, stagger: 0, broken: 0, open: 0, brImm: 0 });
    e.shieldHp = e.shieldMax = role === 'elite' ? hp * 0.08 : hp * 0.12;
    return e;
  };
  const hp = capHp(role) * (D.serpent ? 0.72 : 1) * (D.hpk || 1), e = make(two ? W * 0.3 : W / 2, two ? hp * 0.56 : hp);
  if (id === 'falseheir') e.spr = 'p_' + (HULLS[P.hullId] ? P.hullId : 'kestrel');
  if (two) { const m = make(W * 0.7, hp * 0.56); e.mate = m; m.mate = e; m.delay = 0.9; m.pattern = 1; m.xp = e.xp = 24; }
  for (const [ox, oy] of D.turrets) addPart(e, { ox, oy, spr: 'turret_' + (D.f === 'riftborn' ? 'lattice' : D.f === 'throne' ? 'ashguard' : D.f), vis: 54, hp: hp * 0.06, gun: 'aim' });
  if (D.walls) raiseWalls(e, 0.075);
  if (D.serpent) {
    e.serpent = true; e.trail = []; e.r = 42; e.armor = 0.05;
    for (let i = 0; i < D.serpent; i++) { const tail = i === D.serpent - 1, s = addPart(e, { ox: 0, oy: 0, spr: tail ? 'serpent_tail' : 'serpent_body', vis: 92, hp: hp * (tail ? 0.08 : 0.045), gun: i % 2 ? 'side' : null }); s.seg = i + 1; s.r = 32; s.boiler = tail; }
  }
  C.bossRef = e; if (role === 'hunter' && Game.run.hunter) e.hp = e.maxHp * clamp(Game.run.hunter.hp || 1, 0.3, 1);
  if (GIM[id] && GIM[id].init) GIM[id].init(e);
  UI.bossBanner(e); fxEv('bossIn', { e, x: e.x, y: hy, r: e.vis / 2, name: e.name, captain: true });
  later(3.2, () => { if (!e.dead && D.hint && !(Game.run.hinted = Game.run.hinted || {})[id]) { Game.run.hinted[id] = 1; UI.toast(D.hint, '#e2cda0'); } });
  return e;
}
function raiseWalls(e, k = 0.075) { e.walls = true; for (const ox of [-92, 0, 92]) addPart(e, { ox, oy: e.vis * 0.29, spr: 'node_shield', vis: 74, hp: e.maxHp * k, wall: true }); }
// Parts ride on a host, take their own damage and go first in the hit order. Losing one hurts the host.
// place(e, host, dt) overrides where a part sits; mute parts cannot be hurt; decoys burst into shots.
function addPart(host, o) {
  const e = spawnEnemy('gunner', host.f, { mode: 'part', delay: host.delay, x: host.x + (o.ox || 0), y: host.y + (o.oy || 0) });
  Object.assign(e, { part: true, champ: null, host, ox: o.ox || 0, oy: o.oy || 0, spr: o.spr, vis: o.vis, r: o.vis * 0.44, size: o.vis, hp: o.hp, maxHp: o.hp, wall: o.wall, gun: o.gun, armor: 0, xp: 5, salt: 1, fireT: rand(1.5, 3), rot: 0, place: o.place, mute: o.mute, decoy: o.decoy, mirror: o.mirror, anchor: o.anchor, rib: o.rib, thief: o.thief });
  C.enemies.splice(C.enemies.indexOf(e), 1); C.enemies.unshift(e);
  return e;
}
const partsOf = (h, k) => C.enemies.filter((o) => o.host === h && !o.dead && (!k || o[k]));
function updatePart(e, dt) {
  const h = e.host;
  if (!h || h.dead) { e.sweep = true; e.hp = 0; killEnemy(e); return; }
  if (e.seg) {
    const tr = h.trail, k = tr[Math.min(tr.length - 1, e.seg * 10)];
    if (k) { const n = tr[Math.max(0, Math.min(tr.length - 1, e.seg * 10) - 4)] || k; e.x = k.x; e.y = k.y; if (n !== k) e.rot = Math.atan2(n.y - k.y, n.x - k.x) - Math.PI / 2; }
  } else if (e.place) e.place(e, h, dt);
  else { e.x = h.x + e.ox; e.y = h.y + e.oy + (e.wall ? Math.sin(C.t * 1.5 + e.ox) * 5 : 0); if (e.gun === 'aim') e.rot = lerp(e.rot, clamp(aimAt(e) - Math.PI / 2, -1.1, 1.1), ease(0.06, dt)); }
  if (!e.gun || h.mode === 'path' || h.mode === 'bridge' || h.broken > 0 || held(h)) return;
  e.fireT -= dt * gunRate();
  if (e.fireT <= 0 && e.y > 20) {
    e.fireT = 2.7 - 0.2 * C.battle.act + rand(0, 0.7);
    if (e.gun === 'aim') { e.tell = 0.25; for (let i = 0; i < 3; i++) later(0.2 + i * 0.1, () => !e.dead && eShoot(e, aimAt(e), 330, 1, 0, 5)); }
    else { eShoot(e, e.rot, 210, 1, 0, 5); eShoot(e, e.rot + Math.PI, 210, 1, 0, 5); }
  }
}
function partLost(e) {
  const h = e.host; if (!h || h.dead) return;
  if (e.decoy) { for (let i = 0; i < 10; i++) eShoot(h, i * TAU / 10, 190, 1, 0, 5, e); boom(e.x, e.y, 60); addText(e.x, e.y - 20, 'A FAKE', '#c8b496', 1, true); fxEv('partlost', { x: e.x, y: e.y, r: e.r, decoy: true }); return; }
  h.hp -= h.maxHp * (e.boiler ? 0.12 : 0.03); h.stun = Math.max(h.stun, 0.5); C.shake = Math.max(C.shake, 9); hitstop(0.06); boom(e.x, e.y, 110); gainSurge(10);
  if (P.S.flags.dismantle) P.heal(4 * P.S.healMult);
  addText(e.x, e.y - 20, e.boiler ? 'BOILER BURST' : e.seg ? 'CAR DERAILED' : e.wall ? 'WALL BROKEN' : e.mirror ? 'MIRROR SHATTERED' : e.rib ? 'BLADE BROKEN' : e.thief ? 'NODE BROKEN' : e.anchor ? 'SPINDLE CUT' : 'GUN DESTROYED', '#ffd36a', 1, true);
  fxEv('partlost', { x: e.x, y: e.y, r: e.r, host: h, spr: e.spr, wall: !!e.wall });
  if (e.rib && !partsOf(h, 'rib').length) { openUp(h, 3, 'EXPOSED'); addStagger(h, 0.3); }
  addStagger(h, e.boiler ? 0.7 : e.rib ? 0.06 : e.wall ? 0.12 : 0.22);
  if (e.wall && !partsOf(h, 'wall').length) { addText(h.x, h.y - 30, 'THE WALL IS DOWN', '#ffd36a', 1.2, true); h.wallT = h.boss ? 0 : 16; breakShip(h); }
  if (h.hp <= 0) killEnemy(h);
}
const held = (e) => e.frozen > 0 || e.stun > 0 || e.stasis > 0;

// ---------- Stagger: the counter-play window every big ship shares ----------
// Damage, lost parts and punished mistakes fill e.stagger (0..1). Full, the ship is BROKEN for a few seconds: silent, helpless, and soft.
// e.open (seconds) is a smaller window a captain gives away by missing or reloading: more damage, double stagger.
function addStagger(e, v) {
  if (!(e.boss || e.cap) || e.dead || e.broken > 0 || e.brImm > 0) return;
  e.stagger = (e.stagger || 0) + v * (P.S.breakMul || 1) * (e.open > 0 ? 1.8 : 1);
  if (e.stagger >= 1) breakShip(e);
}
function breakShip(e) {
  if (e.dead || e.broken > 0 || e.mode === 'bridge') return;
  e.stagger = 0; e.broken = (e.boss ? 3.4 : 3) + (P.S.flags.exploit ? 0.8 : 0); e.brImm = e.broken + 5; e.open = 0; e.charge = null; e.chn = null; e.shut = false; e.shutT = 7; e.patT = Math.max(e.patT || 0, 0.9); e.rot = null;
  C.zones = C.zones.filter((z) => z.src !== e || z.kind === 'lob'); P.tether = null;
  for (const b of C.eb) if (!b.dead && (dist2(b, e) < 240 * 240 || b.orbit)) { b.dead = true; C.pickups.push({ kind: 'xp', x: b.x, y: b.y, vx: 0, vy: 0, v: 0.25 }); }
  addText(e.x, e.y + e.r * 0.5, 'BROKEN', '#ffffff', 1.6, true); ring(e.x, e.y, e.vis * 0.6, '#ffffff'); ring(e.x, e.y, e.vis * 0.9, '#ffd36a'); C.shake = Math.max(C.shake, 12); C.flash = Math.max(C.flash, 0.06); hitstop(0.13); boom(e.x, e.y, 120);
  gainSurge(P.S.flags.exploit ? 30 : 12); fxEv('break', { e, x: e.x, y: e.y, r: e.vis / 2, t: e.broken });
}
function openUp(e, t, label = 'OPEN') { if (e.dead || e.broken > 0) return; e.open = Math.max(e.open || 0, t); addText(e.x, e.y + e.r * 0.4, label, '#ffd36a', 1.1, true); fxEv('open', { e, x: e.x, y: e.y, r: e.r, t }); }

// Adaptive plating: damage beyond a pace that would end the fight too soon is mostly absorbed, so no build skips a boss.
// Broken ships have no plating, which is why skill, not just numbers, ends fights early.
const PACE = { boss: 122, warden: 66, hunter: 46, bounty: 58, arena: 46, elite: 56 };
const weary = () => 1 + Math.max(0, C.t - 190) / 45; // a very long fight wears the big ship down, so a weak build is never stuck
function plating(e, dmg) {
  const cap = weary() * e.maxHp / ((e.boss ? PACE.boss : PACE[e.role] || 38) * (C.battle.act === 3 ? 1.25 : 1)) * (e.broken > 0 ? 2.6 : e.open > 0 ? 1.5 : 1), dt = C.t - (e.plT ?? C.t); e.plT = C.t;
  e.plB = Math.max(0, (e.plB || 0) - dt * cap); const room = Math.max(0, cap * 1.6 - e.plB), full = Math.min(dmg, room);
  e.plL = Math.max(0, (e.plL || 0) - dt * cap * 0.3); const leak = Math.min((dmg - full) * 0.03, Math.max(0, cap * 0.3 - e.plL)); // what seeps past the plating is capped too, or huge builds would ignore it
  e.plB += full; e.plL += leak; return full + leak;
}
function captainDamage(e, dmg) {
  if (e.mode === 'bridge') return 0;
  if (e.shell && e.shell.live) shellFound(e);
  dmg *= 1 + (e.broken > 0 ? 0.6 + (P.S.flags.exploit ? 0.5 : 0) : e.open > 0 ? 0.35 : 0) + (P.S.bigDmg || 0);
  dmg *= weary(); const out = plating(e, guardedDamage(e, dmg)); addStagger(e, out / e.maxHp / 0.34); return out;
}
function guardedDamage(e, dmg) {
  if (e.shut) { if (Math.random() < 0.10) shot(e, aimAt(e) + rand(-0.4, 0.4), 300, { r: 5 }); return dmg * 0.12; }
  if (e.walls && C.enemies.some((o) => o.wall && o.host === e && !o.dead)) return dmg * (e.phase >= 4 ? 0.7 : 0.45);
  return dmg;
}
function captainDeath(e) {
  if (e.mate && !e.mate.dead) { C.bossRef = e.mate; e.mate.enraged = true; e.mate.phase = 2; e.mate.chn = null; UI.toast('The other twin goes mad with grief', '#ff5a4a'); return true; }
  return false;
}
// Common clock for every big ship: windows, walls that grow back, stolen salt.
function bigShipClock(e, dt) {
  e.brImm = Math.max(0, (e.brImm || 0) - dt); e.open = Math.max(0, (e.open || 0) - dt);
  if (e.broken > 0) { e.broken -= dt; if (e.broken <= 0) { fxEv('recover', { e, x: e.x, y: e.y }); e.patT = 0.5; } } else if (e.stagger > 0) e.stagger = Math.max(0, e.stagger - 0.012 * dt);
  if (e.wallT > 0 && !(e.broken > 0)) { e.wallT -= dt; if (e.wallT <= 0 && e.mode === 'hover') { raiseWalls(e, 0.035); addText(e.x, e.y, 'THE WALL REFORMS', '#9fe8ff', 1, true); ring(e.x, e.y, 180, '#9fe8ff', true); } }
  const G = GIM[e.cap || 'boss' + e.boss]; if (G && G.step && e.mode === 'hover' && !(e.broken > 0)) G.step(e, dt);
}

// ---------- Movement ----------
// Movement for captains; returns true when it moved the ship itself.
function moveCaptain(e, dt) {
  const D = CAPTAINS[e.cap]; if (!D) return false;
  if (e.broken > 0) { e.x += Math.sin(C.t * 31) * 0.8; e.y += (hoverY(Math.max(D.vis, 170)) + 14 - e.y) * ease(0.03, dt); if (e.serpent) pushTrail(e); return true; }
  if (e.charge) return moveCharge(e, dt);
  if (e.serpent) {
    e.th = (e.th || 0) + dt * (e.phase > 1 ? 1.15 : 0.85);
    const tx = W / 2 + Math.sin(e.th) * 190, ty = H * 0.27 + Math.sin(e.th * 1.7) * 120, px = e.x, py = e.y;
    e.x = lerp(e.x, tx, ease(0.09, dt)); e.y = lerp(e.y, ty, ease(0.09, dt)); if (Math.hypot(e.x - px, e.y - py) > 0.3) e.rot = Math.atan2(e.y - py, e.x - px) - Math.PI / 2;
    pushTrail(e); return true;
  }
  if (e.reloadT > 0) { e.reloadT -= dt; e.y += (hoverY(170) - e.y) * ease(0.05, dt); e.rot = 0; return true; }
  if (D.nimble && !e.shell) { // a duellist: sidesteps, repositions, never sits still
    e.dashT = (e.dashT || 1) - dt;
    if (e.cap === 'falseheir' && Math.abs(e.x - P.x) < 46 && e.dashT > 0.35 && Math.random() < dt * 2.2) e.dashT = 0; // it has seen this shot before
    if (e.dashT <= 0) { e.dashT = rand(0.9, 1.9); e.tx = clamp(P.x + pick([-1, 1]) * rand(50, 190), 80, W - 80); e.ty = hoverY(Math.max(D.vis, 150)) + rand(-6, H * 0.14); }
    e.x += ((e.tx ?? W / 2) - e.x) * Math.min(1, dt * 3.4); e.y += ((e.ty ?? 220) - e.y) * Math.min(1, dt * 3.4); e.rot = clamp(((e.tx ?? e.x) - e.x) * -0.002, -0.3, 0.3);
    return true;
  }
  if (D.twin) {
    const s = e.homeX < W / 2 ? 1 : -1, y0 = hoverY(170) + 20;
    if (e.chn) { const c = e.chn; c.t += dt; const k = c.t < 1.1 ? 0 : Math.sin(clamp((c.t - 1.1) / 4.2, 0, 1) * Math.PI); e.x += (W / 2 - s * (W / 2 - 74) - e.x) * ease(0.07, dt); e.y += (y0 + k * (H * 0.62 - y0) - e.y) * ease(0.12, dt); if (c.t > 5.5 || !e.mate || e.mate.dead) e.chn = null; return true; }
    e.x = lerp(e.x, W / 2 - s * (120 + 70 * Math.sin(C.t * 0.8)) * (e.mate && !e.mate.dead ? 1 : Math.sin(C.t * 0.7)), ease(0.05, dt)); e.y = lerp(e.y, y0 + s * 40 * Math.sin(C.t * 0.9), ease(0.05, dt)); return true;
  }
  return false;
}
function pushTrail(e) { const t = e.trail, k = t[0]; if (!k) { for (let i = 0; i < 90; i++) t.push({ x: e.x, y: e.y - i * 6 }); return; } let d = Math.hypot(e.x - k.x, e.y - k.y); if (d < 6) return; const n = Math.floor(d / 6); for (let i = 1; i <= n; i++) t.unshift({ x: k.x + (e.x - k.x) * i / n, y: k.y + (e.y - k.y) * i / n }); if (t.length > 110) t.length = 110; }
function moveCharge(e, dt) {
  const c = e.charge, hy = e.serpent ? H * 0.22 : hoverY(Math.max(e.vis, 170)); c.t += dt;
  if (c.t < c.warn) { e.x += (c.x - e.x) * Math.min(1, dt * 5); e.y -= 26 * dt; if (e.serpent) { e.rot = 0; pushTrail(e); } return true; }
  if (!c.back) {
    if (!c.go) { c.go = true; c.hits = C.battle.hitsTaken; C.shake = 8; fxEv('charge', { e, x: e.x, y: e.y }); }
    e.y += (e.serpent ? 900 : 980) * dt; if (Math.random() < 0.7) spark(e.x + rand(-40, 40), e.y - 70, '#ff9b3a', 2);
    if (e.serpent) pushTrail(e);
    else if (c.t - (c.wake || 0) > 0.1) { c.wake = c.t; eShoot(e, 0, 120, 1, 0, 6); eShoot(e, Math.PI, 120, 1, 0, 6); if (e.cap === 'pyresaint' && e.y > 260) C.zones.push({ kind: 'lob', hit: true, x: e.x, y: e.y, sx: e.x, sy: e.y, r: 42, warn: 0, w0: 1, t: 3.4 }); }
    if (e.y > H + (e.serpent ? 620 : 150)) {
      c.back = true; e.y = -180; e.x = c.x; if (e.serpent) { e.trail.length = 0; pushTrail(e); }
      c.missed = C.battle.hitsTaken === c.hits;
    }
    return true;
  }
  e.y += (hy - e.y) * dt * 2.6;
  if (e.serpent) { e.rot = 0; pushTrail(e); }
  if (e.y > hy - 34) { e.charge = null; if (c.missed) { if (e.cap === 'pyresaint') { openUp(e, 2.4, 'OVERHEATED'); addStagger(e, 0.22); } else if (!e.serpent) openUp(e, 1.4, 'OVERSHOT'); } }
  return true;
}

// ---------- Gimmicks: what makes each captain a different fight ----------
const GIM = {
  heliarch: {
    step(e, dt) {
      e.shutT = (e.shutT ?? 6) - dt;
      if (e.shutT <= 0) { e.shut = !e.shut; e.shutT = e.shut ? 2.6 : 7; if (e.shut) { ring(e.x, e.y, 150, '#ffe28a', true); addText(e.x, e.y + 40, 'THE MIRRORS CLOSE', '#ffe28a', 1.1, true); fxEv('shut', { e }); } else { runPattern(e, 'starburst', C.battle.act); openUp(e, 2.6, 'UNSHUTTERED'); } }
    } },
  cantor: {
    init(e) { e.grav = 1; e.gravT = 7; },
    step(e, dt) {
      e.gravT -= dt; if (e.gravT < 1 && !e.gravW) { e.gravW = true; ring(e.x, e.y, 260, e.grav > 0 ? '#ffffff' : '#b46bff', e.grav < 0); addText(e.x, e.y + 50, e.grav > 0 ? 'IT INHALES. NOW OUT.' : 'FALLING IN', '#d6a0ff', 1.1, true); }
      if (e.gravT <= 0) { e.grav *= -1; e.gravT = e.grav > 0 ? 7.5 : 3.6; e.gravW = false; if (e.grav < 0) openUp(e, 3.6, 'CORE EXPOSED'); fxEv('gravity', { e, dir: e.grav }); }
      const d = Math.sqrt(dist2(e, P)) || 1, k = e.grav * (e.phase > 1 ? 74 : 50) * dt * (e.grav < 0 ? 1.5 : 1); P.x = clamp(P.x + (e.x - P.x) / d * k, 24, W - 24); P.y = clamp(P.y + (e.y - P.y) / d * k, 120, H - 40);
    } },
  loom: {
    init(e) { e.spinT = 0; spindles(e); },
    step(e, dt) { if (!partsOf(e, 'anchor').length) { e.spinT += dt; if (e.spinT > 11) { e.spinT = 0; spindles(e); addText(e.x, e.y, 'IT SPINS AGAIN', '#9dff7a', 1, true); } } } },
  quorum: {
    init(e) {
      e.seats = [0, 1, 2, 3, 4]; e.seat = 0; e.votes = 5; e.passT = 5; e.noBob = true;
      for (let i = 1; i < 5; i++) addPart(e, { ox: 0, oy: 0, spr: e.spr, vis: 112, hp: e.maxHp, mute: true, gun: i % 2 ? 'aim' : null, place: (p) => { const q = quorumSeat(e, p.seat); p.x = lerp(p.x, q.x, 0.12); p.y = lerp(p.y, q.y, 0.12); p.rot = 0; } }).seat = i;
    },
    step(e, dt) {
      e.passT -= dt; const need = Math.ceil(e.hp / e.maxHp * 5);
      if (need < e.votes && e.votes > 1) { // a mind goes dark
        e.votes--; const m = partsOf(e, 'mute')[0]; if (m) { m.mute = false; m.sweep = true; m.hp = 0; killEnemy(m); boom(m.x, m.y, 120); addText(m.x, m.y, 'A SEAT FALLS EMPTY', '#9dff7a', 1, true); fxEv('partlost', { x: m.x, y: m.y, r: m.r, host: e }); } addStagger(e, 0.5); e.passT = 0; }
      if (e.passT <= 0) { e.passT = 2.4 + e.votes * 0.7; const c = partsOf(e, 'mute'); if (c.length) { const m = pick(c); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: m.x, y: m.y }], t: 0.3, color: '#b6ff8a' }); ring(m.x, m.y, 90, '#b6ff8a', true); const t = { x: e.x, y: e.y, s: e.seat }; e.x = m.x; e.y = m.y; e.seat = m.seat; m.x = t.x; m.y = t.y; m.seat = t.s; Audio2.play('warp', 0.4, 1.5); fxEv('pass', { e, x: e.x, y: e.y }); } }
      const q = quorumSeat(e, e.seat); e.x = lerp(e.x, q.x, ease(0.12, dt)); e.y = lerp(e.y, q.y, ease(0.12, dt));
    } },
  jackdaw: { init(e) { e.purse = 14 + 8 * C.battle.act; }, step(e, dt) {
    for (const p of C.pickups) if (p.kind === 'salt' && !p.dead && dist2(p, e) < 150 * 150 && !(e.shell)) { p.dead = true; e.purse += p.v; spark(p.x, p.y, '#ffd36a', 3); }
    const s = e.shell; if (!s) return; s.t += dt;
    if (s.live) { if (s.t > s.end) endShells(e); return; }
    const all = [e, ...partsOf(e, 'decoy')], n = Math.floor(s.t / s.beat); // shuffle: swap two places each beat
    if (n > s.n && n <= s.swaps && all.length > 1) { s.n = n; const [a, b] = shuffle(all.slice()); const q = a.lane; a.lane = b.lane; b.lane = q; a.arc = 1; b.arc = -1; SX('play', 'mirrors'); }
    for (const o of all) { const u = clamp((s.t % s.beat) / s.beat, 0, 1); o.x = lerp(o.x, W / 2 + (o.lane - 1) * 150, ease(0.16, dt)); o.y = lerp(o.y, s.y + (o.arc || 0) * Math.sin(u * Math.PI) * 60, ease(0.2, dt)); o.rot = 0; }
    if (s.t > s.beat * (s.swaps + 1)) { s.live = true; s.end = s.t + 4.5; for (const o of all) o.arc = 0; addText(W / 2, s.y - 70, 'WHICH ONE?', '#ffd36a', 1.2, true); }
  } },
  vashti: { init(e) { e.purse = 0; } },
};
const quorumSeat = (e, s) => { const a = C.t * (0.35 + 0.08 * (5 - e.votes)) + s * TAU / 5; return { x: W / 2 + Math.cos(a) * 165, y: H * 0.29 + Math.sin(a) * 105 }; };
function spindles(e) { [[66, 0.33], [W - 66, 0.33], [66, 0.56], [W - 66, 0.56]].forEach(([x, k]) => addPart(e, { ox: 0, oy: 0, spr: 'node_shield', vis: 66, hp: e.maxHp * 0.035, anchor: true, place: (p, h, dt) => { p.x = lerp(p.x, x, ease(0.06, dt)); p.y = lerp(p.y, H * k, ease(0.06, dt)); } })); }
function shellFound(e) { endShells(e); addText(e.x, e.y - 40, 'FOUND YOU', '#ffd36a', 1.3, true); openUp(e, 3.2, ''); addStagger(e, 0.4); const n = Math.min(6, Math.ceil(e.purse / 5)); for (let i = 0; i < n; i++) C.pickups.push({ kind: 'salt', x: e.x, y: e.y, vx: rand(-140, 140), vy: rand(-60, 90), v: Math.ceil(e.purse / 2 / n) }); e.purse = Math.floor(e.purse / 2); }
function endShells(e) { e.shell = null; for (const o of partsOf(e, 'decoy')) { o.sweep = true; o.hp = 0; killEnemy(o); } }
function spillPurse(e) { const v = Math.round((e.purse || 0) * 1.5); if (!v) return; const n = Math.min(12, Math.ceil(v / 3)); for (let i = 0; i < n; i++) C.pickups.push({ kind: 'salt', x: e.x + rand(-30, 30), y: e.y, vx: rand(-160, 160), vy: rand(-120, 60), v: Math.ceil(v / n) }); e.purse = 0; }
// Caught on Vashti's hook: dragged upward and robbed until it slips or she breaks.
function tetherUpdate(dt) {
  const T = P.tether; if (!T) return; T.t -= dt;
  if (T.t <= 0 || T.src.dead || T.src.broken > 0) { P.tether = null; addText(P.x, P.y - 40, 'LOOSE', '#9fe8ff', 1, true); return; }
  const d = Math.sqrt(dist2(T.src, P)) || 1; if (d > 210) { P.x = clamp(P.x + (T.src.x - P.x) / d * 150 * dt, 24, W - 24); P.y = clamp(P.y + (T.src.y - P.y) / d * 150 * dt, 120, H - 40); }
  T.b = (T.b || 0) - dt; if (T.b <= 0) { T.b = 0.07; C.bolts.push({ pts: [{ x: T.src.x, y: T.src.y + 30 }, { x: P.x, y: P.y }], t: 0.08, color: '#ffb347' }); }
  T.s = (T.s || 0) - dt; if (T.s <= 0) { T.s = 0.3; const v = Math.min(P.salt, 2 + C.battle.act); P.salt -= v; T.src.purse = (T.src.purse || 0) + v; if (v) addText(P.x + rand(-14, 14), P.y - 30, '-◆' + v, '#ffd36a', 1); }
}

// ---------- Pattern library ----------
// shot(): one bullet with optional behaviour. ac = speed change per second, turn = rad/s, hold = drift then fly at the player,
// wait = stand still first, split = burst after s seconds, orbit = circles its owner before release.
function shot(e, ang, spd, o = {}) {
  if (e.turned > 0 || e.noFireT > 0 || e.broken > 0 || C.eb.length > 420) return null;
  const F = FACTION[e.f], b = C.battle, d = diff();
  const s = spd * F.bspd * d.bspd * (hasMod('swift') ? 1.2 : 1) * (1 - P.S.bulletSlow) * (P.S.flags.winterwrit ? 0.7 : 1) * (0.92 + 0.1 * b.act);
  const q = { x: o.x ?? e.x, y: o.y ?? e.y + (o.x == null ? e.r * 0.5 : 0), vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r: o.r || 5, f: e.f, color: F.bullet, dmg: shotDmg(), life: 8, sp: s };
  for (const k of ['ac', 'turn', 'hold', 'split', 'orbit', 'wait']) if (o[k]) q[k] = o[k];
  C.eb.push(q); if (!o.orbit) SX('foe', e.f, q.x); return q;
}
const shotDmg = () => [0, 10, 24, 49][C.battle.act] * diff().dmg;
function bulletStep(b, dt) {
  if (b.orbit) { const o = b.orbit; o.t -= dt; o.a += o.w * dt; o.R = Math.min(o.max, o.R + 130 * dt); if (o.host.dead) { b.dead = true; return; } b.x = o.host.x + Math.cos(o.a) * o.R; b.y = o.host.y + Math.sin(o.a) * o.R; if (o.t <= 0) { const a = o.aim ? Math.atan2(P.y - b.y, P.x - b.x) : o.a; b.vx = Math.cos(a) * b.sp; b.vy = Math.sin(a) * b.sp; b.orbit = null; } return; }
  if (b.wait > 0) { b.wait -= dt; b.x -= b.vx * dt; b.y -= b.vy * dt; return; }
  if (b.hold > 0) { b.hold -= dt; b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt); if (b.hold <= 0) { const a = Math.atan2(P.y - b.y, P.x - b.x); b.vx = Math.cos(a) * b.sp * 1.25; b.vy = Math.sin(a) * b.sp * 1.25; } }
  if (b.ac) { const k = 1 + b.ac * dt; b.vx *= k; b.vy *= k; }
  if (b.turn) { const c = Math.cos(b.turn * dt), s = Math.sin(b.turn * dt), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; }
  if (b.split) { b.split.t -= dt; if (b.split.t <= 0) { b.dead = true; const n = b.split.n, a0 = Math.random() * TAU; ring(b.x, b.y, 34, b.color); for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; C.eb.push({ x: b.x, y: b.y, vx: Math.cos(a) * b.sp * 0.8, vy: Math.sin(a) * b.sp * 0.8, r: 4.5, f: b.f, color: b.color, dmg: b.dmg, life: 7, sp: b.sp }); } } }
}
// Rays: src rides a ship, len limits the reach, to ties the far end to another ship, track aims during the warning, rotv/hunt turn it while live.
function rayHits(z) { const dx = P.x - z.x, dy = P.y - z.y, c = Math.cos(z.ang), s = Math.sin(z.ang), al = dx * c + dy * s; return al > 0 && (!z.len || al < z.len) && Math.abs(dx * s - dy * c) < z.w / 2 + 6; }
const turnTo = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); };
function rayStep(z, dt) {
  if (z.src) { if (z.src.dead || z.src.broken > 0 || z.src.mode === 'bridge' || held(z.src)) { z.t = 0; return; } z.x = z.src.x; z.y = z.src.y + (z.oy || 0); }
  if (z.to) { if (z.to.dead) { z.t = 0; return; } z.ang = Math.atan2(z.to.y - z.y, z.to.x - z.x); z.len = Math.hypot(z.to.y - z.y, z.to.x - z.x); }
  const at = Math.atan2(P.y - z.y, P.x - z.x);
  if (z.warn > 0 && z.track && z.warn > 0.35) z.ang = turnTo(z.ang, at, z.track * dt);
  if (z.warn > 0) {
    z.warn -= dt;
    if (z.warn <= 0) { C.shake = Math.max(C.shake, z.w > 40 ? 10 : 5); fxEv('ray', { x: z.x, y: z.y, ang: z.ang, w: z.w });
      if (z.hook) { z.t = 0.18; if (rayHits(z) && P.inv <= 0) { P.tether = { src: z.src, t: 2.6 }; addText(P.x, P.y - 40, 'HOOKED', '#ffb347', 1.3, true); fxEv('hooked', { x: P.x, y: P.y, src: z.src }); } else { openUp(z.src, 2.4, 'SHE MISSED'); addStagger(z.src, 0.12); } } }
  } else {
    z.ang += (z.rotv || 0) * dt; if (z.hunt) z.ang = turnTo(z.ang, at, z.hunt * dt);
    if (!z.hook && P.inv <= 0 && rayHits(z)) hurtPlayer((9 + 5 * C.battle.act) * diff().dmg);
  }
}
const ray = (o) => { const z = Object.assign({ kind: 'ray', w: 20, warn: 0.9, t: 1.6 }, o); C.zones.push(z); return z; };
const column = (x, w, warn, live, o) => C.zones.push(Object.assign({ kind: 'elaser', x, y: 0, w, warn, t: warn + live, hit: false }, o));
const PATTERNS = {
  broadside(e, act) { for (let k = 0; k < 4; k++) later(k * 0.2, () => { if (e.dead) return; for (const s of [-1, 1]) for (let i = 0; i < 4 + act; i++) shot(e, Math.PI / 2 + s * (0.16 + i * 0.17) + (k % 2) * 0.08, 250, { x: e.x + s * (20 + i * 16), y: e.y + 26, r: 6 }); }); return 1.9; },
  curtain(e, act) { // a falling wall with one door
    const n = 15, gap = clamp(Math.round((P.x + rand(-130, 130)) / (W / n)), 1, n - 2);
    for (let k = 0; k < 2 + (act > 1 ? 1 : 0); k++) later(k * 0.75, () => { if (e.dead) return; const g = clamp(gap + (k % 2 ? 3 : 0) * (gap > n / 2 ? -1 : 1), 1, n - 2); for (let i = 0; i < n; i++) if (Math.abs(i - g) > 1) shot(e, Math.PI / 2, 205, { x: (i + 0.5) * W / n, y: -10, r: 6 }); }); return 2.6; },
  petals(e, act) { const m = 5 + act; for (let k = 0; k < 7; k++) later(k * 0.13, () => { if (e.dead) return; for (let i = 0; i < m; i++) { const a = i * TAU / m + e.spin; shot(e, a + k * 0.07, 170 + k * 12, { turn: 0.5, r: 5 }); shot(e, a - k * 0.07, 170 + k * 12, { turn: -0.5, r: 5 }); } }); return 2.3; },
  cross(e) { const dir = Math.random() < 0.5 ? 1 : -1, a0 = rand(0, 1.5); for (let i = 0; i < 4; i++) ray({ src: e, x: e.x, y: e.y, ang: a0 + i * TAU / 4, w: 20, warn: 1.1, t: 4.3, rotv: 0.42 * dir }); return 3.9; },
  sunwheel(e) { const dir = Math.random() < 0.5 ? 1 : -1, a0 = aimAt(e) + TAU / 12; for (let i = 0; i < 6; i++) ray({ src: e, x: e.x, y: e.y, ang: a0 + i * TAU / 6, w: 16, warn: 1.3, t: 5.6, rotv: 0.3 * dir }); later(1.6, () => { if (!e.dead) PATTERNS.ringSlow(e); }); later(3.4, () => { if (!e.dead) PATTERNS.ringSlow(e); }); return 5; },
  ringSlow(e) { for (let i = 0; i < 18; i++) shot(e, i * TAU / 18 + e.spin, 150, { r: 6 }); return 1; },
  starburst(e, act) { for (let i = 0; i < 3 + act; i++) shot(e, aimAt(e) + (i - (2 + act) / 2) * 0.36, 210, { r: 9, split: { t: rand(0.9, 1.3), n: 8 + act } }); return 1.8; },
  orbit(e, act) { const n = 12 + 4 * act; for (let i = 0; i < n; i++) shot(e, 0, 260, { r: 6, orbit: { host: e, a: i * TAU / n, R: 20, max: i % 2 ? 128 : 92, w: i % 2 ? 1.7 : -1.7, t: 1.6 + (i % 4) * 0.28, aim: i % 2 === 0 } }); return 2.9; },
  pulse(e, act) { for (let k = 0; k < 3; k++) later(k * 0.55, () => { if (e.dead) return; const g = aimAt(e) + (k - 1) * 0.55 * (e.pattern % 2 ? 1 : -1), n = 34; for (let i = 0; i < n; i++) { const a = i * TAU / n; let d = Math.abs(a - g) % TAU; if (d > Math.PI) d = TAU - d; if (d > 0.27) shot(e, a, 185 + 8 * act, { r: 6 }); } }); return 2.5; },
  lob(e, act) { for (let i = 0; i < 3 + act; i++) { const x = i ? clamp(P.x + rand(-170, 170), 40, W - 40) : P.x, y = i ? clamp(P.y + rand(-170, 70), H * 0.32, H - 60) : P.y; C.zones.push({ kind: 'lob', x, y, sx: e.x, sy: e.y + 30, r: 58, warn: 1.15 + i * 0.13, w0: 1.15 + i * 0.13, t: 3.4 + i * 0.13, src: e }); } return 2.1; },
  charge(e) { if (e.charge) return 0.5; const x = clamp(P.x, 80, W - 80), warn = e.cap === 'pyresaint' && e.phase > 1 ? 0.8 : 0.95; e.charge = { t: 0, warn, x }; C.zones.push({ kind: 'lane', x, w: e.vis * 0.44, warn, t: warn }); return e.cap === 'pyresaint' ? 2.4 : 3; },
  rail(e) { if (e.charge) return 0.5; const x = clamp(P.x, 70, W - 70); e.charge = { t: 0, warn: 1.1, x }; C.zones.push({ kind: 'lane', x, w: 84, warn: 1.1, t: 2.1 }); return 4.2; },
  homing(e, act) { for (let i = 0; i < 2 + act; i++) later(i * 0.18, () => { if (e.dead || e.broken > 0) return; const m = spawnEnemy('missile', e.f, { mode: 'homing', delay: 0, x: e.x + (i % 2 ? 40 : -40), y: e.y + 10 }); m.vx = i % 2 ? 190 : -190; m.vy = 40; }); return 1.9; },
  web(e, act) { const n = 3 + act; for (let i = 0; i < n; i++) { const left = i % 2 === 0, y = rand(H * 0.2, H * 0.7), tx = clamp(P.x + rand(-90, 90), 60, W - 60), ty = clamp(P.y + rand(-80, 80), H * 0.33, H - 40); ray({ x: left ? -10 : W + 10, y, ang: Math.atan2(ty - y, tx - (left ? -10 : W + 10)), w: 13, warn: 1.05 + i * 0.12, t: 1.9 + i * 0.12 }); } return 2.2; },
  mines(e, act) { for (let i = 0; i < 4 + act; i++) spawnMine(rand(40, W - 40), e.y + rand(-10, 40), rand(60, 105)); return 1.4; },
  rain(e, act) { for (let i = 0; i < 26 + 6 * act; i++) later(i * 0.06, () => !e.dead && shot(e, Math.PI / 2 + rand(-0.12, 0.12), rand(180, 270), { x: rand(10, W - 10), y: -8, r: 5 })); return 2.3; },
  // --- set pieces ---
  tithe(e) { ray({ src: e, x: e.x, y: e.y, oy: 30, ang: aimAt(e), w: 26, warn: 1.05, track: 1.3, t: 1.4, hook: true }); later(1.1, () => !e.dead && !P.tether && eShoot(e, aimAt(e), 220, 5, 1.1, 6)); return 2.4; },
  ladle(e, act) { // vats of melt drift down: crack them early and she wears it
    const n = 2 + (e.phase > 1 ? 1 : 0); for (let i = 0; i < n; i++) later(i * 0.5, () => { if (e.dead || e.broken > 0) return; const m = spawnEnemy('missile', e.f, { mode: 'vat', delay: 0, x: e.x + (i - (n - 1) / 2) * 70, y: e.y + 50 }); Object.assign(m, { bomb: e, spr: 'mine', vis: 62, r: 32, hp: e.maxHp * 0.02, maxHp: e.maxHp * 0.02, tx: clamp(P.x + (i - (n - 1) / 2) * 120, 50, W - 50) }); }); later(0.7, () => !e.dead && eShoot(e, aimAt(e), 250, 5 + act, 0.9, 6)); return 2.2; },
  pour(e, act) { // the belly opens: columns of melt, and a soft place to shoot
    const n = 2 + (act > 1 ? 1 : 0), slots = shuffle([0, 1, 2, 3, 4, 5]).filter((s) => Math.abs((s + 0.5) * 90 - P.x) > 46).slice(0, n - 1); slots.push(clamp(Math.floor(P.x / 90), 0, 5));
    for (const s of slots) column((s + 0.5) * 90, 84, 1.25, 2.2); later(1.25, () => { if (!e.dead) openUp(e, 2.6, 'FURNACE OPEN'); }); for (let k = 0; k < 4; k++) later(1.4 + k * 0.5, () => !e.dead && eShoot(e, aimAt(e), 210, 3, 0.7, 6)); return 3.4; },
  chain(e) { const m = e.mate; if (!m || m.dead || m.broken > 0 || e.chn) return PATTERNS.charge(e); e.charge = m.charge = null; e.chn = { t: 0 }; m.chn = { t: 0 }; m.patT = Math.max(m.patT, 3.2); ray({ src: e, to: m, x: e.x, y: e.y, ang: 0, w: 15, warn: 1.1, t: 5.4 }); for (let k = 0; k < 4; k++) later(1.4 + k * 0.9, () => { if (!e.dead) eShoot(e, aimAt(e), 200, 2, 0.5, 5); if (!m.dead) eShoot(m, aimAt(m), 200, 2, 0.5, 5); }); return 5.2; },
  judgement(e, act) { // light fills the sky except for two shadows
    const w = 104, a = clamp(P.x + pick([-1, 1]) * rand(110, 200), w / 2 + 6, W - w / 2 - 6), b = clamp(a > W / 2 ? a - rand(210, 290) : a + rand(210, 290), w / 2 + 6, W - w / 2 - 6), safe = [a, b].sort((x, y) => x - y);
    let x0 = 0; for (const s of [...safe, null]) { const x1 = s == null ? W : s - w / 2, n = Math.ceil((x1 - x0) / 62); for (let i = 0; i < n; i++) { const cw = (x1 - x0) / n; if (cw > 8) column(x0 + (i + 0.5) * cw, cw - 3, 1.75, 0.8); } if (s != null) x0 = s + w / 2; }
    for (let i = 0; i < 3; i++) later(i * 0.5, () => { if (!e.dead) { ring(e.x, e.y, 120 + i * 60, '#ffe9a8'); Audio2.play('reaction', 0.6, 0.5); } }); for (const s of safe) for (let i = 0; i < 3; i++) later(1.8 + i * 0.3, () => !e.dead && shot(e, Math.PI / 2, 190 + 10 * act, { x: s + rand(-30, 30), y: -8, r: 5 })); return 3; },
  heliograph(e) { // light goes to a standing mirror, then to you
    let ms = partsOf(e, 'mirror'); if (!ms.length) { if (C.t - (e.mirAt ?? -99) < 12) return 0.3; e.mirAt = C.t; for (const x of [62, W - 62]) addPart(e, { ox: 0, oy: 0, spr: 'node_shield', vis: 66, hp: e.maxHp * 0.04, mirror: true, place: (p, h, dt) => { p.x = lerp(p.x, x, ease(0.07, dt)); p.y = lerp(p.y, H * 0.4, ease(0.07, dt)); } }); ms = partsOf(e, 'mirror'); }
    e.mirAt = C.t; later(0.7, () => { for (const m of ms) if (!m.dead && !e.dead) { ray({ src: e, to: m, x: e.x, y: e.y, ang: 0, w: 14, warn: 1.1, t: 2.1 }); ray({ src: m, x: m.x, y: m.y, ang: aimAt(m), w: 18, warn: 1.1, t: 2.1, track: 1.8, hunt: 0.22 }); } }); return 3; },
  mimic(e, act) { // your own gun, pointed the other way
    const k = falseGun(), n = 2 + act;
    if (k === 'cone' || k === 'flame') for (let j = 0; j < 3; j++) later(j * 0.4, () => { if (!e.dead) for (let i = 0; i < 9 + act; i++) shot(e, aimAt(e) + rand(-0.36, 0.36), rand(210, 340), { r: 5 }); });
    else if (k === 'beam') ray({ src: e, x: e.x, y: e.y, ang: aimAt(e), w: 26, warn: 1, track: 1.6, t: 3, hunt: 0.35 });
    else if (k === 'rail') { for (let j = 0; j < 3; j++) later(j * 0.55, () => !e.dead && ray({ src: e, x: e.x, y: e.y, ang: aimAt(e), w: 16, warn: 0.75, t: 0.95 })); }
    else if (k === 'chain' || k === 'wave') { for (let j = 0; j < 3; j++) later(j * 0.5, () => { if (!e.dead) for (let i = 0; i < 13; i++) shot(e, aimAt(e) + (i - 6) * 0.1, 230, { r: 6 }); }); }
    else if (k === 'missile') return PATTERNS.homing(e, act + 1);
    else if (k === 'orb') { for (let i = 0; i < 3; i++) later(i * 0.4, () => !e.dead && shot(e, aimAt(e), 150, { r: 13, split: { t: 1.7, n: 12 } })); }
    else if (k === 'split' || k === 'glob') { for (let i = 0; i < 3; i++) later(i * 0.45, () => { if (!e.dead) for (const d of [-0.25, 0, 0.25]) shot(e, aimAt(e) + d, 250, { r: 8, split: { t: 0.9, n: 6 } }); }); }
    else for (let j = 0; j < 9; j++) later(j * 0.13, () => { if (!e.dead) for (let i = 0; i < n; i++) shot(e, Math.PI / 2 + (P.x - e.x) * 0.0006, 390, { x: e.x + (i - (n - 1) / 2) * 24, y: e.y + 30, r: 5 }); });
    return 1.9; },
  sortie(e) { // its father's wing, too: six lanes, one clear
    UI.toast('THE KESTRELS REMEMBER?', '#9ad8ff'); const gap = clamp(Math.floor(P.x / 90) + pick([-1, 1]), 0, 5); for (let i = 0; i < 6; i++) if (i !== gap) { C.zones.push({ kind: 'lane', x: (i + 0.5) * 90, w: 62, warn: 1.15, t: 1.15 }); later(1.15 + Math.abs(i - gap) * 0.05, () => { if (!e.dead) for (let k = 0; k < 5; k++) for (const s of [-16, 16]) shot(e, Math.PI / 2, 560, { x: (i + 0.5) * 90 + s, y: -10 - k * 26, r: 6 }); }); } return 3; },
  reload(e) { e.reloadT = 2.3; openUp(e, 2.3, 'RELOADING'); return 2.4; },
  shells(e) {
    if (e.shell) return 1; const ds = [0, 2].map((lane) => { const d = addPart(e, { ox: 0, oy: 0, spr: e.spr, vis: e.vis, hp: e.maxHp * 0.012, decoy: true, place() {} }); d.lane = lane; d.x = e.x; d.y = e.y; d.r = e.r; return d; });
    e.lane = 1; e.shell = { t: 0, n: 0, y: hoverY(180), beat: e.phase > 1 ? 0.42 : 0.55, swaps: 4 + (e.phase > 1 ? 2 : 0) }; addText(e.x, e.y + 44, 'KEEP YOUR EYE ON THIS ONE', '#ffd36a', 1, true); ring(e.x, e.y, 80, '#ffd36a', true); const len = e.shell.beat * (e.shell.swaps + 1); fxEv('shells', { e });
    for (let k = 0; k < 6; k++) later(len + k * 0.7, () => { if (!e.shell || e.dead) return; for (const o of [e, ...ds]) if (!o.dead) for (const d of [-0.16, 0.16]) shot(e, Math.atan2(P.y - o.y, P.x - o.x) + d, 260, { x: o.x, y: o.y + 20 }); }); return len + 4.3; },
  press(e) { e.pressT = 3.6; for (let k = 0; k < 5; k++) later(0.5 + k * 0.6, () => { if (!e.dead) for (let i = 0; i < 7; i++) shot(e, Math.PI / 2 + (i - 3) * 0.05, 200, { x: e.x + (i - 3) * 44, y: e.y + e.vis * 0.3, r: 6 }); }); return 3.8; },
  noose(e, act) { // a ring of notes closes on where you stand; it always leaves a door
    for (let k = 0; k < (e.phase > 1 ? 2 : 1); k++) later(k * 1.5, () => { if (e.dead) return; const cx = clamp(P.x, 120, W - 120), cy = clamp(P.y, H * 0.45, H - 150), n = 26, R = 255, g = rand(0, TAU); for (let i = 0; i < n; i++) { const a = i * TAU / n; let d = Math.abs(a - g) % TAU; if (d > Math.PI) d = TAU - d; if (d < 0.42) continue; shot(e, a + Math.PI, 118 + 8 * act, { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, r: 6, wait: 0.75 }); } ring(cx, cy, R, '#d6a0ff', true); Audio2.play('warp', 0.5, 0.6); }); return e.phase > 1 ? 3.4 : 2.4; },
  blink(e) { const x0 = e.x, y0 = e.y; ring(x0, y0, 150, '#c98aff', true); fxEv('foldOut', { e, x: x0, y: y0 }); e.x = clamp(W - e.x + rand(-60, 60), 120, W - 120); e.swayP = rand(0, 6); ring(e.x, e.y, 150, '#c98aff'); fxEv('foldIn', { x: e.x, y: e.y, r: e.r }); for (let i = 0; i < 16; i++) shot(e, i * TAU / 16, 130, { x: x0, y: y0, r: 6, ac: 0.35 }); for (let i = 0; i < 2 + C.battle.act - 2; i++) { const g = spawnEnemy('phantom', 'riftborn', { mode: 'swarm', delay: 0.3 + i * 0.3, x: x0 + (i - 1) * 50, y: y0 }); g.ghost = true; } openUp(e, 1.6, 'HALF HERE'); return 1.7; },
  weave(e) { const a = partsOf(e, 'anchor'); if (a.length < 2) return 0.3; const pairs = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) pairs.push([a[i], a[j]]); for (const [p, q] of shuffle(pairs).slice(0, Math.min(3, a.length - 1))) ray({ src: p, to: q, x: p.x, y: p.y, ang: 0, w: 12, warn: 1.2, t: 5 }); for (let k = 0; k < 3; k++) later(1.4 + k * 0.9, () => !e.dead && eShoot(e, aimAt(e), 220, 5, 0.9, 5)); return 4; },
  // --- the three powers ---
  crownfall(e) { // the crown sheds its spikes, one lane after another
    const dir = P.x < W / 2 ? 1 : -1; for (let i = 0; i < 6; i++) { const x = dir > 0 ? 45 + i * 90 : W - 45 - i * 90; C.zones.push({ kind: 'lane', x, w: 66, warn: 0.8 + i * 0.26, t: 0.8 + i * 0.26 }); later(0.8 + i * 0.26, () => { if (e.dead) return; C.shake = Math.max(C.shake, 5); for (let k = 0; k < 4; k++) shot(e, Math.PI / 2, 640, { x: x + (k % 2 ? 18 : -18), y: -10 - k * 24, r: 9 }); }); } later(0.4, () => !e.dead && eShoot(e, aimAt(e), 200, 5, 1, 6)); return 3; },
  sunlance(e) { ray({ src: e, x: e.x, y: e.y, oy: e.vis * 0.3, ang: aimAt(e), w: 66, warn: 1.55, track: 1.1, t: 2.9, hunt: 0.16 }); for (let k = 0; k < 5; k++) later(1.6 + k * 0.22, () => { if (!e.dead) for (const s of [-1, 1]) shot(e, Math.PI / 2 + s * (0.5 + k * 0.12), 210, { r: 6 }); }); later(2.9, () => { if (!e.dead) openUp(e, 2.8, 'THE LANCE COOLS'); }); return 4.6; },
  stare(e) { addText(e.x, e.y + 60, 'IT LOOKS AT YOU', '#b6ff8a', 1.2, true); ray({ src: e, x: e.x, y: e.y, ang: aimAt(e), w: 54, warn: 1.3, track: 1.4, t: 5.2, hunt: 0.42 }); for (let k = 0; k < 4; k++) later(1.6 + k * 0.85, () => { if (!e.dead) for (let i = 0; i < 12; i++) shot(e, i * TAU / 12 + k * 0.26, 170, { r: 5, turn: k % 2 ? 0.3 : -0.3 }); }); later(5.2, () => { if (!e.dead) openUp(e, 2.2, 'IT BLINKS'); }); return 5.6; },
  unwrite(e, act) { PATTERNS.noose(e, act); later(1.3, () => !e.dead && PATTERNS.noose(e, act)); later(0.6, () => !e.dead && PATTERNS.ringSlow(e)); return 3.8; },
};
// Boss phases: what each power does at each stage of its fall. Between phases the boss withdraws for a few seconds (see bridge()).
const BOSS_PATTERNS = {
  1: [['broadside', 'aimed3', 'crownfall', 'fan', 'lob'], ['pour', 'homing', 'broadside', 'crownfall', 'curtain'], ['crownfall', 'spiral', 'pour', 'ladle', 'ring2', 'lasers'], ['rain', 'petals', 'crownfall', 'ring2']],
  2: [['aimedStream', 'sunlance', 'fan', 'starburst'], ['sunwheel', 'aimedStream', 'pulse', 'sunlance', 'homing'], ['judgement', 'spiral', 'sunlance', 'sweepLaser', 'judgement', 'starburst'], ['sweepLaser', 'petals', 'judgement', 'pulse']],
  3: [['ring2', 'web', 'spiral', 'orbit'], ['stare', 'petals', 'lattice', 'homing', 'pulse'], ['unwrite', 'doubleSpiral', 'stare', 'orbit', 'lattice'], ['unwrite', 'doubleSpiral', 'web', 'petals']],
};
const BRIDGE = [null, ['The crown closes ranks', 'The furnaces overrun'], ['The Ninth Legion answers', 'The sun turns its face'], ['The roots remember you', 'It begins to forget you']];
// Between phases a boss pulls out of reach and lets its fleet speak. Four to five seconds of a different fight, then it drops back in.
function bridge(e, ph) {
  e.mode = 'bridge'; e.brT = 5; e.charge = null; e.open = 0; e.broken = 0; e.stagger = 0; C.zones = C.zones.filter((z) => !['elaser', 'ray', 'lane'].includes(z.kind)); P.tether = null;
  UI.toast(BRIDGE[e.boss][ph - 2] || '', '#ff9b3a'); fxEv('bridge', { e, phase: ph });
  for (const o of partsOf(e)) o.fireT = 6;
  const f = e.f, act = e.boss;
  if (ph === 2) { FORMS.ribbon(f, act, 1); later(1.2, () => FORMS.ribbon(f, act, 1)); } else { FORMS.bells(f, act, 1); later(1.4, () => FORMS.flankers(f, act, 0)); }
  if (act === 1) later(1, () => PATTERNS.lob(e, 2)); if (act === 2) later(1.6, () => !e.dead && PATTERNS.judgement(e, 2)); if (act === 3) later(1.2, () => !e.dead && PATTERNS.web(e, 3));
}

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
    case 'warder': { let n = 0; for (const o of C.enemies) if (o !== e && o.type !== 'warder' && (o.wards || 0) < 3 && !o.dead && !o.part && !o.elite && o.delay <= 0 && o.shieldHp <= 0 && dist2(o, e) < 190 * 190 && n < 4) { n++; o.wards = (o.wards || 0) + 1; o.shieldHp = o.shieldMax = Math.max(o.maxHp * 0.6, 8); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: o.x, y: o.y }], t: 0.18, color: '#ffd36a' }); } if (!n) eShoot(e, aimAt(e), 240, 3, 0.4); return true; }
    case 'sapper': spawnMine(e.x, e.y + 20, rand(70, 110)); if (act > 1) spawnMine(e.x + rand(-60, 60), e.y, rand(60, 100)); return true;
    case 'ram': e.mode = 'ram'; e.rm = { t: 0, x: P.x }; C.zones.push({ kind: 'lane', x: P.x, w: 46, warn: 0.8, t: 0.8, src: e }); return true;
    case 'brood': for (let i = 0; i < 6 + act; i++) shot(e, Math.PI / 2 + rand(-0.9, 0.9), rand(110, 180), { r: 6, hold: rand(0.7, 1.3) }); return true;
  }
  return false;
}
function moveSpecial(e, dt) {
  if (e.mode === 'ribbon') return moveRibbon(e, dt);
  if (e.mode === 'drop') { e.y += 560 * dt; e.x += (e.dropX - e.x) * dt * 4; e.ang = Math.PI / 2; e.vy = 560; if (e.y > H + 50) { if (e.dropped || C.battle.act < 2) e.dead = true; else { e.dropped = true; e.y = -40; e.dropX = clamp(P.x + rand(-60, 60), 40, W - 40); e.x = e.dropX; e.delay = 0.8; C.zones.push({ kind: 'lane', x: e.dropX, w: 44, warn: 0.8, t: 0.8 }); } } return true; }
  if (e.mode === 'vat') { // slag: crack it near its mother and she wears it
    e.y += 105 * dt; e.x += ((e.tx ?? e.x) - e.x) * dt * 0.9; e.vy = 105; if (e.y > H * 0.7 || dist2(e, P) < 74 * 74) vatBurst(e, false); return true; }
  if (e.mode === 'ram') {
    const m = e.rm; m.t += dt;
    if (m.t < 0.8) { e.x += (m.x - e.x) * dt * 7; e.y -= 30 * dt; e.vy = 0; } else { e.y += 860 * dt; e.vy = 860; if (Math.random() < 0.5) spark(e.x, e.y - 24, '#ff9b3a', 1); }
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
function vatBurst(e, shotDown) {
  const h = e.bomb; e.sweep = true; e.hp = 0; e.dead = true; boom(e.x, e.y, 100); ring(e.x, e.y, 90, '#ff8a2a'); C.shake = Math.max(C.shake, 6);
  if (shotDown && h && !h.dead && dist2(e, h) < 300 * 300) { addText(h.x, h.y + 40, 'HER OWN SLAG', '#ffd36a', 1.2, true); C.bolts.push({ pts: [{ x: e.x, y: e.y }, { x: h.x, y: h.y }], t: 0.25, color: '#ff8a2a' }); h.hp -= h.maxHp * 0.025; addStagger(h, 0.3); if (h.hp <= 0) killEnemy(h); return; }
  C.zones.push({ kind: 'lob', hit: true, x: e.x, y: e.y, sx: e.x, sy: e.y, r: shotDown ? 40 : 66, warn: 0, w0: 1, t: 3 }); if (!shotDown && h) for (let i = 0; i < 10; i++) shot(h, i * TAU / 10, 170, { x: e.x, y: e.y, r: 6 });
}
function broodBurst(e) { for (let i = 0; i < 3 + C.battle.act; i++) { const d = spawnEnemy('diver', e.f, { mode: 'swarm', delay: 0.05 + i * 0.06, x: e.x + rand(-26, 26), y: e.y + rand(-20, 20) }); d.xp = 0.6; d.salt = 0; } }

// ---------- Mines: they hurt everyone ----------
function spawnMine(x, y, vy) { if (C.zones.filter((z) => z.kind === 'emine').length > 26) return; C.zones.push({ kind: 'emine', x, y, vy, r: 15, hp: 26 * (1 + 0.9 * (C.battle.act - 1)), t: 20, spin: rand(0, 6) }); }
function mineBlow(z) {
  if (z.t <= 0) return; z.t = 0; const R = 92; boom(z.x, z.y, 84); ring(z.x, z.y, R, '#ffb84a');
  for (const e of C.enemies) if (!e.dead && e.delay <= 0 && dist2(e, z) < (R + e.r) ** 2) hitEnemy(e, 55 * act3() * pDmg() * (e.elite || e.boss ? 1.5 : 1), { src: 'react', color: '#ffb84a' });
  if (dist2(P, z) < (R * 0.72) ** 2) hurtPlayer((9 + 4 * C.battle.act) * diff().dmg);
  SX('play', 'mine_blow', 1, 1, 0.05, z.x);
  for (const o of C.zones) if (o.kind === 'emine' && o !== z && o.t > 0 && dist2(o, z) < R * R) later(0.12, () => mineBlow(o));
}
function mineStep(z) {
  if (z.y > H + 40) { z.t = 0; return; }
  if (P.inv <= 0 && dist2(P, z) < 30 * 30) return mineBlow(z);
  for (const b of C.pb) if (!b.dead && b.kind !== 'wave' && b.kind !== 'orb' && dist2(b, z) < (z.r + b.r + 4) ** 2) { z.hp -= b.dmg; b.dead = true; spark(b.x, b.y, '#ffb84a', 2); if (z.hp <= 0) return mineBlow(z); }
  if (C.beamOn && C.beams && Math.abs(P.x - z.x) < 20 && z.y < P.y) { z.hp -= 2 * pDmg(); if (z.hp <= 0) mineBlow(z); }
}

// ---------- Authored formations ----------
// A squad flies as one body (move) and shoots as one body (fire). Its leader calls the volleys: kill the leader and the rest are routed.
// Slots are offsets from the squad's centre; rows sit 66 apart and columns at least 68, the width of a drawn fighter.
const HOUSE = { corvane: { fire: 'ripple', spd: 0.92, r: 6.5 }, ashguard: { fire: 'volley', spd: 1.12, r: 4.5 }, throne: { fire: 'volley', spd: 1, r: 5 }, lattice: { fire: 'alternate', spd: 0.95, r: 5, turn: 0.3 }, riftborn: { fire: 'alternate', spd: 0.8, r: 5.5, ac: 0.45 } };
function newSquad(f, o) { const S = Object.assign({ f, x: W / 2, y: 180, t: 0, move: 'sway', fire: HOUSE[f].fire, vt: rand(0.6, 1.2), w: 0.5, members: [], leader: null, rout: 0, dir: 1, amp: 60 }, o); S.x0 = S.x; S.y0 = S.y; C.squads.push(S); return S; }
function squadSlot(S, off) {
  let dx = off.x, dy = off.y; const t = S.t;
  if (S.move === 'wheel') { const a = t * S.w, c = Math.cos(a), s = Math.sin(a); [dx, dy] = [dx * c - dy * s, dx * s + dy * c]; }
  if (S.move === 'breathe' || S.breathe) { const k = 1 + 0.2 * Math.sin(t * 1.2); dx *= k; dy *= k; }
  if (S.move === 'shuttle') dx += Math.sin(t * 0.9) * 42 * (Math.round(off.y / 66) % 2 ? 1 : -1);
  if (S.move === 'sway' || S.move === 'march') dx += Math.sin(t * 0.7) * 32;
  return { x: clamp(S.x + dx, 30, W - 30), y: S.y + dy + Math.sin(t * 1.7 + off.x * 0.05) * 5 };
}
function join(S, type, dx, dy, delay, entry = 'swoop', o = {}) {
  const s = { x: clamp(S.x + dx, 30, W - 30), y: S.y + dy }, left = entry === 'left' || entry === 'lowL' || (entry !== 'right' && entry !== 'lowR' && dx < 0), sx = left ? -60 : W + 60;
  const E = entry === 'top' ? { p0: { x: s.x, y: -70 }, p1: { x: s.x, y: H * 0.05 }, p2: { x: s.x, y: s.y - 40 } }
    : entry === 'dive' ? { p0: { x: W / 2 + dx * 0.3, y: -70 }, p1: { x: W - s.x, y: H * 0.5 }, p2: { x: s.x, y: H * 0.46 } }
    : entry === 'lowL' || entry === 'lowR' ? { p0: { x: sx, y: H * 0.6 }, p1: { x: left ? W * 0.35 : W * 0.65, y: H * 0.5 }, p2: { x: s.x, y: s.y + 120 } }
    : { p0: { x: sx, y: H * 0.1 }, p1: { x: left ? W * 0.4 : W * 0.6, y: H * 0.56 }, p2: { x: s.x, y: H * 0.34 } };
  const e = spawnEnemy(type, S.f, { mode: 'path', delay, p0: E.p0, p1: E.p1, p2: E.p2, slot: s });
  if (entry === 'fold') { e.mode = 'form'; e.x = s.x; e.y = s.y; e.foldIn = true; later(Math.max(0, delay - 0.55), () => { ring(s.x, s.y, 56, FACTION[S.f].bullet, true); fxEv('foldIn', { x: s.x, y: s.y, r: 30, t: 0.55 }); }); }
  e.sq = S; e.off = { x: dx, y: dy }; S.members.push(e);
  if (o.leader && !e.champ) { e.leader = true; S.leader = e; e.hp = e.maxHp *= type === 'heavy' || type === 'carrier' ? 1.25 : 2.2; e.xp *= 1.8; e.salt += 0.8; }
  return e;
}
const RIPPLE_CAP = () => 7 + 5 * C.battle.act;
function squadsUpdate(dt) {
  dt *= enemyTime();
  for (const S of C.squads) {
    S.members = S.members.filter((e) => !e.dead); if (!S.members.length) { S.done = true; continue; }
    S.t += dt; S.rout -= dt;
    if (S.move === 'march') S.y = Math.min(S.y0 + H * 0.13, S.y + 13 * dt);
    if (S.move === 'stalk') S.x += (clamp(P.x, 190, W - 190) - S.x) * Math.min(1, 0.7 * dt);
    if (S.move === 'drift' || S.move === 'wheel') { S.x = S.x0 + Math.sin(S.t * 0.5) * S.amp * S.dir; S.y = S.y0 + Math.sin(S.t * 0.8) * 22; }
    if (S.move === 'squeeze') S.x = S.x0 + S.dir * Math.min(1, Math.max(0, S.t - 2) / 5) * S.amp;
    for (const e of S.members) if (e.slot) { const p = squadSlot(S, e.off); e.slot.x = p.x; e.slot.y = p.y; }
    if (S.leader && S.leader.dead && !S.routed) {
      S.routed = true; S.rout = 2.6; S.fire = 'free'; for (const e of S.members) { e.noFireT = 2.6; e.tell = 0; e.stun = Math.max(e.stun, 0.35); e.diveCd = rand(0.6, 4); }
      addText(S.leader.x, S.leader.y - 24, 'ROUTED', '#ffd36a', 1.1, true); gainSurge(7); fxEv('rout', { x: S.leader.x, y: S.leader.y, n: S.members.length });
    }
    if (S.fire === 'free') continue;
    S.vt -= dt * gunRate(); if (S.vt > 0) continue;
    const guns = S.members.filter((e) => (e.type === 'fighter' || e.type === 'gunner') && (e.mode === 'form') && e.delay <= 0 && e.y > 40 && !held(e) && !(e.turned > 0)); if (!guns.length) { S.vt = 0.5; continue; }
    S.volley = (S.volley || 0) + 1; S.vt = (1.75 - 0.25 * C.battle.act) + rand(0, 0.35) + guns.length * 0.03;
    let g = guns.sort((a, b) => (a.off.x - b.off.x) * (S.volley % 2 ? 1 : -1)); if (S.fire === 'alternate') g = g.filter((e, i) => i % 2 === S.volley % 2);
    if (g.length > RIPPLE_CAP()) g = shuffle(g.slice()).slice(0, RIPPLE_CAP());
    g.forEach((e, i) => { const d = S.fire === 'ripple' ? i * 0.1 : 0; e.tell = 0.32 + d; later(0.32 + d, () => { if (!e.dead && !(e.noFireT > 0) && e.y < H * 0.62) houseShot(e, S); }); });
  }
  C.squads = C.squads.filter((S) => !S.done);
}
// Each house shoots like itself: Corvane heavy and slow, Ashguard fast and straight, Lattice in curves, the riftborn late and sudden.
function houseShot(e, S) {
  const h = HOUSE[e.f] || HOUSE.corvane, a = aimAt(e), act = C.battle.act, o = { r: h.r }; if (h.turn) o.turn = h.turn * (e.off && e.off.x < 0 ? -1 : 1); if (h.ac) o.ac = h.ac;
  if (dist2(e, P) < 95 * 95) return;
  if (e.type === 'gunner') { const n = act === 1 && C.battle.row < 3 ? 2 : act + 2; for (let i = 0; i < n; i++) shot(e, a + (i - (n - 1) / 2) * 0.19, 300 * h.spd, o); }
  else if (act > 1 && (S.volley + (e.id || 0)) % 3 === 0) for (const d of act > 2 ? [-0.3, 0, 0.3] : [-0.14, 0.14]) shot(e, a + d, 285 * h.spd, o); else if (e.f === 'throne') for (const d of [-9, 9]) shot(e, a, 270 * h.spd, { ...o, x: e.x + d, y: e.y + 16 }); else shot(e, a, 275 * h.spd, o);
}
// Ribbons: a string of light ships on one drawn path. They never stop, never form. Take the whole string for a clean sweep.
const PATHS = {
  snake: [[-0.12, 0.12], [0.3, 0.13], [0.85, 0.19], [0.82, 0.33], [0.2, 0.35], [0.16, 0.49], [0.6, 0.53], [1.14, 0.48]],
  loop: [[1.12, 0.09], [0.7, 0.15], [0.28, 0.27], [0.32, 0.46], [0.66, 0.46], [0.72, 0.28], [0.35, 0.15], [-0.14, 0.1]],
  climb: [[-0.12, 0.6], [0.25, 0.52], [0.55, 0.37], [0.8, 0.22], [0.6, 0.12], [0.3, 0.16], [0.2, -0.08]],
  hook: [[0.8, -0.08], [0.82, 0.2], [0.7, 0.44], [0.42, 0.5], [0.2, 0.38], [0.22, 0.18], [0.24, -0.08]],
};
const _path = {};
function pathOf(id) {
  const key = id + H; if (_path[key]) return _path[key]; const p = PATHS[id], out = []; const at = (i) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push({ x: f(0) * W, y: f(1) * H }); }
  let L = 0; out[0].d = 0; for (let i = 1; i < out.length; i++) out[i].d = L += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y); out.len = L; return (_path[key] = out);
}
function moveRibbon(e, dt) {
  const R = e.rb; R.d += R.v * dt; const p = pathOf(R.path); if (R.d >= p.len) { e.dead = true; R.S.lost = true; return true; }
  let i = R.i || 1; while (i < p.length - 1 && p[i].d < R.d) i++; R.i = i; const a = p[i - 1], b = p[i], t = clamp((R.d - a.d) / (b.d - a.d || 1), 0, 1), x = lerp(a.x, b.x, t), nx = R.flip ? W - x : x, ny = lerp(a.y, b.y, t);
  if (dt > 0) { e.ang = Math.atan2(ny - e.y, nx - e.x); e.vx = clamp((nx - e.x) / dt, -500, 500); } e.x = nx; e.y = ny;
  R.f -= dt * gunRate(); if (R.f <= 0) { R.f = rand(1.6, 3.2); if (e.y < H * 0.5) shot(e, aimAt(e), 230 * HOUSE[e.f].spd, { r: HOUSE[e.f].r }); }
  return true;
}
function ribbonKill(e) { const S = e.rb.S; S.left--; if (S.left > 0 || S.lost) return; // clean sweep
  addText(e.x, e.y - 26, 'CLEAN SWEEP', '#ffd36a', 1.3, true); gainSurge(14); C.chain = (C.chain || 0) + 5; fxEv('sweep', { x: e.x, y: e.y, n: S.n });
  for (let i = 0; i < 4 + C.battle.act; i++) C.pickups.push({ kind: 'salt', x: e.x, y: e.y, vx: rand(-120, 120), vy: rand(-120, 20), v: 1 }); }

const rowOf = (n, gap = 72) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
const foldy = (f) => (f === 'riftborn' || (f === 'lattice' && Math.random() < 0.5) ? 'fold' : 'swoop');
// q: 0 for the light version used early or as a second squad, 1 for the full one.
const FORMS = {
  phalanx(f, act, q) { const S = newSquad(f, { move: 'march', y: 165 }), rows = 2 + q, en = foldy(f); for (let r = 0; r < rows; r++) rowOf(r ? 6 : 5).forEach((x, i) => join(S, r === 0 ? 'gunner' : 'fighter', x, r * 66, r * 0.35 + i * 0.08, en, { leader: r === 0 && i === 2 })); },
  chevron(f, act, q) { const S = newSquad(f, { move: 'stalk', y: 290, fire: 'volley' }), n = 3 + q; join(S, 'gunner', 0, 0, 0, 'top', { leader: true }); for (let i = 1; i <= n; i++) for (const s of [-1, 1]) join(S, i % 2 ? 'fighter' : 'gunner', s * i * 50, -i * 48 + (i > 3 ? 48 : 0), 0.12 * i, 'top'); },
  checker(f, act, q) { const S = newSquad(f, { move: 'shuttle', y: 150 }), en = foldy(f); for (let r = 0; r < 2 + q; r++) rowOf(5, 88).forEach((x, i) => join(S, (r + i) % 3 === 0 ? 'gunner' : 'fighter', x, r * 66, r * 0.4 + (r % 2 ? 4 - i : i) * 0.1, en, { leader: r === 0 && i === 2 })); },
  pincer(f, act, q) { for (const s of [-1, 1]) { const S = newSquad(f, { x: W / 2 + s * 215, y: 160, move: 'squeeze', dir: -s, amp: 95, fire: 'alternate', vt: s > 0 ? 1.4 : 2.6 }); for (let i = 0; i < 4 + q; i++) join(S, i === 1 ? 'gunner' : 'fighter', 0, i * 64, i * 0.16, s < 0 ? 'left' : 'right', { leader: i === 1 }); } },
  wheel(f, act, q) { const S = newSquad(f, { move: 'wheel', y: 250, w: (Math.random() < 0.5 ? 1 : -1) * 0.75, amp: 46 }), n = 6 + 2 * q, en = foldy(f); join(S, q ? 'heavy' : 'gunner', 0, 0, 0, 'top', { leader: true }); for (let i = 0; i < n; i++) { const a = i * TAU / n; join(S, i % 3 === 0 && act > 1 ? 'gunner' : 'fighter', Math.cos(a) * 112, Math.sin(a) * 112, 0.3 + i * 0.12, en); } },
  twinwheels(f, act) { for (const s of [-1, 1]) { const S = newSquad(f, { x: W / 2 + s * 132, y: 235, move: 'wheel', w: s * 0.9, amp: 24, vt: s > 0 ? 1.4 : 2.6 }); join(S, 'gunner', 0, 0, 0, 'top', { leader: true }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; join(S, 'fighter', Math.cos(a) * 86, Math.sin(a) * 86, 0.2 + i * 0.12, foldy(f)); } } },
  ring(f, act, q) { const S = newSquad(f, { move: 'wheel', breathe: true, y: 270, w: 0.55, amp: 30, fire: 'alternate' }), n = 9 + q * 2, en = foldy(f); for (let i = 0; i < n; i++) { const a = i * TAU / n - Math.PI / 2; join(S, i === 0 ? 'gunner' : 'fighter', Math.cos(a) * 150, Math.sin(a) * 120, i * 0.13, en, { leader: i === 0 }); } },
  crossfire(f, act, q) { for (const s of [-1, 1]) { const S = newSquad(f, { x: W / 2 + s * 165, y: 160, move: 'sway', fire: 'volley', vt: s > 0 ? 1.2 : 2.5 }); for (let i = 0; i < 3 + (act > 1 ? 1 : 0); i++) join(S, 'gunner', (i % 2) * 76 * -s, Math.floor(i / 2) * 70 + (i % 2) * 26, i * 0.18, s < 0 ? 'left' : 'right', { leader: i === 0 }); }
    if (q) { const S = newSquad(f, { y: 235, move: 'sway' }); for (const x of act > 1 ? [-62, 62] : [0]) join(S, 'heavy', x, 0, 0.8, 'top'); } },
  hammer(f, act, q) { const A = newSquad(f, { y: 160, fire: 'volley' }); rowOf(5, 84).forEach((x, i) => join(A, 'gunner', x, 0, i * 0.1, 'swoop', { leader: i === 2 })); const B = newSquad(f, { y: 250, move: 'drift' }); rowOf(1 + act + q, 104).forEach((x, i) => join(B, 'ram', x, 0, 1 + i * 0.35, 'dive')); },
  snipers(f, act, q) { const A = newSquad(f, { y: 140 }); rowOf(1 + act + q, 118).forEach((x, i) => join(A, 'lancer', x, 0, i * 0.3, 'top')); const B = newSquad(f, { y: 225, move: 'shuttle' }); for (let r = 0; r < 1 + q; r++) rowOf(5, 84).forEach((x, i) => join(B, 'fighter', x, r * 66, 0.4 + i * 0.1, 'swoop')); },
  warded(f, act, q) { const S = newSquad(f, { y: 150, move: 'breathe' }); for (const x of [-95, 95]) join(S, 'warder', x, 0, 0.1, 'top'); join(S, 'gunner', 0, 0, 0, 'top', { leader: true }); rowOf(5, 82).forEach((x, i) => join(S, 'gunner', x, 72, 0.4 + i * 0.1)); if (q) rowOf(6).forEach((x, i) => join(S, 'fighter', x, 140, 0.8 + i * 0.1)); },
  sappers(f, act, q) { const S = newSquad(f, { y: 145, move: 'drift', amp: 90 }); rowOf(1 + act + q, 120).forEach((x, i) => join(S, 'sapper', x, 0, i * 0.3, 'left')); const B = newSquad(f, { y: 230 }); rowOf(5, 82).forEach((x, i) => join(B, i % 2 ? 'gunner' : 'fighter', x, 0, 0.5 + i * 0.1)); },
  broodnest(f, act, q) { const S = newSquad(f, { y: 175, move: 'drift', amp: 40 }); rowOf(act + q, 128).forEach((x, i) => join(S, 'brood', x, (i % 2) * 40, i * 0.3, foldy(f))); const B = newSquad(f, { y: 285, move: 'shuttle' }); rowOf(5, 84).forEach((x, i) => join(B, 'fighter', x, 0, 0.6 + i * 0.1)); },
  carrier(f, act, q) { const S = newSquad(f, { y: 180, move: 'drift', amp: 50 }); join(S, 'carrier', 0, 0, 0, 'top', { leader: true }); for (const s of [-1, 1]) for (let i = 0; i < 2 + q; i++) join(S, i ? 'fighter' : 'gunner', s * (118 + i * 34), 20 + i * 62, 0.6 + i * 0.2, s < 0 ? 'left' : 'right'); },
  wire(f, act, q) { // two ships drag a live wire down the field in pulses; cut either end
    const S = newSquad(f, { y: 200, x: W / 2, move: 'still' }), a = join(S, 'heavy', -(W / 2 - 42), 0, 0, 'top'), b = join(S, 'heavy', W / 2 - 42, 0, 0, 'top'); a.hp = a.maxHp *= 0.7; b.hp = b.maxHp *= 0.7; a.fireT = b.fireT = 99; S.move = 'wire';
    for (let k = 0; k < 7; k++) later(2 + k * 2.7, () => { if (!a.dead && !b.dead) { ray({ src: a, to: b, x: a.x, y: a.y, ang: 0, w: 14, warn: 1, t: 2.2, wire: true }); S.y = Math.min(H * 0.55, S.y + H * 0.045); } });
    const B = newSquad(f, { y: 160 }); rowOf(4 + q, 78).forEach((x, i) => join(B, 'gunner', x, 0, 0.5 + i * 0.12, 'top')); },
  bells(f, act, q) { const cols = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4 + q); cols.forEach((c, k) => { const x = 45 + c * 90; later(k * 0.75, () => { C.zones.push({ kind: 'lane', x, w: 44, warn: 0.75, t: 0.75 }); fxEv('lane', { x }); }); for (let i = 0; i < 3; i++) { const e = spawnEnemy('diver', f, { mode: 'drop', delay: 0.75 + k * 0.75 + i * 0.13, x, y: -40 }); e.dropX = x; } }); },
  swarm(f, act, q) { for (let k = 0; k < 2 + act + q; k++) { const cx = clamp(rand(90, W - 90), 90, W - 90); for (let i = 0; i < 5; i++) spawnEnemy('diver', f, { mode: 'swarm', delay: k * 1.25 + Math.abs(i - 2) * 0.12, x: cx + (i - 2) * 40, y: -50 }); } },
  flankers(f, act, q) { for (const s of [-1, 1]) { const S = newSquad(f, { x: W / 2 + s * 200, y: H * 0.2, move: 'drift', amp: 26, dir: s, fire: 'ripple', vt: s > 0 ? 1.4 : 2.4 }); for (let i = 0; i < 3 + q; i++) join(S, i === 2 && act > 1 ? 'gunner' : 'fighter', 0, i * 68, i * 0.2 + (s > 0 ? 0.5 : 0), s < 0 ? 'lowL' : 'lowR'); } },
  ribbon(f, act, q) { const path = pick(Object.keys(PATHS)), flip = Math.random() < 0.5, n = 7 + act + q, S = { n, left: n }; for (let i = 0; i < n; i++) { const e = spawnEnemy(i % 4 === 3 ? 'diver' : 'fighter', f, { mode: 'ribbon', delay: i * 0.2, x: -80, y: -80 }); e.champ = null; e.hp = e.maxHp = scaleHp(ETYPE.fighter.hp) * 0.7; e.size = ETYPE.fighter.size; e.r = e.size * HIT_R; e.shieldHp = 0; e.xp = 2.4; e.rb = { S, path, flip, d: 0, v: 250 + 20 * act, f: rand(1.2, 3) }; } },
};
// What each house likes to bring, by moment in the fight.
const HOUSE_FORMS = {
  open: { any: ['phalanx', 'chevron', 'checker', 'pincer', 'ribbon2'], lattice: ['ring', 'wheel'], riftborn: ['ring', 'checker'], ashguard: ['chevron', 'pincer'] },
  build: { corvane: ['hammer', 'wheel', 'crossfire', 'sappers', 'hammer'], ashguard: ['snipers', 'crossfire', 'hammer', 'wire', 'snipers'], throne: ['warded', 'phalanx', 'wire', 'snipers'], lattice: ['twinwheels', 'ring', 'broodnest', 'warded', 'wheel'], riftborn: ['ring', 'broodnest', 'swarm', 'wheel'] },
  climax: { corvane: ['carrier', 'crossfire', 'wheel', 'sappers'], ashguard: ['crossfire', 'snipers', 'wire', 'carrier'], throne: ['carrier', 'warded', 'wire'], lattice: ['twinwheels', 'broodnest', 'carrier', 'warded'], riftborn: ['broodnest', 'ring', 'carrier'] },
  support: ['flankers', 'bells', 'swarm', 'ribbon'],
};
const ALIAS = { grid: 'phalanx', stream: 'ribbon2', heavy: 'crossfire', lancers: 'snipers', rams: 'hammer', brood: 'broodnest', flank: 'flankers', escort: 'wheel' };
FORMS.ribbon2 = (f, act, q) => { FORMS.ribbon(f, act, q); later(1.6, () => FORMS.ribbon(f, act, q)); };
// The score of a regular fight: open, build, breathe, (build again), climax.
// A battle is a story in beats: contact, pressure, a turn of events, and the worst of it. Later and denser places add beats.
function composeBattle(act, row, f, extra) {
  const used = [], choose = (k) => { const L = HOUSE_FORMS[k], pool = [...(L[f] || []), ...(L.any || [])].filter((t) => !used.includes(t)), t = pick(pool.length ? pool : L[f] || L.any); used.push(t); return t; }, soft = act === 1 && row < 2 ? 0 : 1, turn = () => ({ turn: pickTurn({ act, row }) });
  const q = act === 1 && row < 5 ? 0 : 1, breathe = (k) => ({ beat: 'breathe', type: 'ribbon', q: k });
  const w = [{ beat: 'open', type: choose('open'), q: act > 1 ? 1 : 0 }, { beat: 'build', type: choose('build'), q }, breathe(soft), { beat: 'build', type: choose('open'), q }, turn(), { beat: 'build', type: choose('build'), q: soft }];
  if (soft) w.push(breathe(1), { beat: 'build', type: choose('open'), q: 1, with: act > 1 ? pick(HOUSE_FORMS.support) : null });
  for (let i = 0; i < (act > 1 ? 1 : 0) + extra; i++) { if (i) w.push(breathe(0)); w.push({ beat: 'build', type: choose('build'), q: 1 }); }
  if (act > 1 && row >= 4) w.push(turn());
  w.push({ beat: 'climax', type: choose('climax'), q: soft, with: pick(HOUSE_FORMS.support) });
  for (const x of w) x.f = f; return w;
}
function specWave(w) { // returns true when handled
  const act = C.battle.act, t = FORMS[w.type] ? w.type : ALIAS[w.type]; if (!FORMS[t]) return false;
  FORMS[t](w.f, act, w.q ?? (act > 1 || C.battle.row > 3 ? 1 : 0));
  if (w.with) later(3.2, () => { if (!C.done) FORMS[w.with](w.f, act, act > 1 ? 1 : 0); });
  return true;
}

// ---------- The hunter on the map ----------
function hunterReach(h, row) {
  const N = Game.run.map.nodes, out = new Set(), seen = new Set([h.node]);
  const walk = (id) => { for (const n of N) { if (seen.has(n.id) || n.row <= row || !(N[id].next.includes(n.id) || n.next.includes(id))) continue; seen.add(n.id); if (n.type === 'boss' || n.type === 'haven') continue; n.type === 'warden' ? walk(n.id) : out.add(n.id); } }; // she slips past Wardens
  walk(h.node); return [...out];
}
function hunterStep() {
  const run = Game.run, h = run.hunter; if (!h) return;
  const N = run.map.nodes, pos = N[run.pos]; if (!pos) return;
  if (!h.awake) { if (run.nodesDone >= (cond('warpath') ? 0 : 3)) { h.awake = true; h.node = null; UI.toast('A hunter has your scent', '#ff5a4a'); } else return; }
  if (h.lost > 0) { h.lost--; h.node = null; h.reach = []; return; }
  const ahead = new Set(); const mark = (id) => { for (const n of N[id].next) if (!ahead.has(n)) { ahead.add(n); mark(n); } }; mark(run.pos);
  const sole = pos.next.length === 1 ? pos.next[0] : -1, ok = (id) => N[id].row > pos.row && id !== sole; // never block the only road
  let c = h.node != null ? (h.reach || []).filter(ok) : [];
  if (h.near) { h.near = 0; const k = pos.next.filter((id) => ok(id) && !['boss', 'warden', 'haven'].includes(N[id].type)); if (k.length) c = k; } // a watched road calls her in
  if (!c.length) c = N.filter((n) => ok(n.id) && n.row >= pos.row + 2 && n.row <= pos.row + 3 && !['boss', 'warden', 'haven'].includes(n.type)).map((n) => n.id);
  const near = c.filter((id) => ahead.has(id)); if (near.length && Math.random() < 0.75) c = near;
  h.node = c.length ? pick(c) : null; h.reach = h.node != null ? hunterReach(h, pos.row) : [];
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
