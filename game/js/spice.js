// SPICE: difficulty, Surge (the active power), grazing, the Wrath chain, champions and their boons,
// sector conditions, node modifiers and Oaths.

// ---------- Difficulty ----------
const DIFFS = [
  { name: 'Pilgrim', desc: 'For the story. Fewer guns, softer hulls.', hp: 0.8, rate: 0.75, bspd: 0.9, dmg: 0.75, champ: 0.5, salt: 1 },
  { name: 'Warlord', desc: 'The war as it was fought.', hp: 1.2, rate: 1.2, bspd: 1.04, dmg: 1.1, champ: 1, salt: 1 },
  { name: 'Unwritten', desc: 'No one has written of surviving this. +25% Veyl-salt.', hp: 1.6, rate: 1.55, bspd: 1.16, dmg: 1.4, champ: 1.7, salt: 1.25 },
];
function diff() { const r = Game.run; return DIFFS[(r && r.diff) ?? store.get('vf_diff', 1)] || DIFFS[1]; }
// Threat climbs with every place visited, whatever the path (Risk of Rain's clock, without the clock).
function threat() { return 1 + 0.012 * ((Game.run && Game.run.totalNodes) || 0); }
// The war answers strength: hulls thicken with the damage you have been dealing, but only by part of it,
// so a strong build still feels strong and a thin one is not ground down. run.power is measured in finishPower().
const EXPECT = (n) => 105 * Math.pow(1.22, n); // damage per second a sound build deals after n places
function powerScale() { const r = Game.run, p = r && r.power; return p ? clamp(Math.pow(p / EXPECT(r.totalNodes || 0), 0.5), 0.72, 4) : 1; }
// Named ships follow your strength more closely in both directions, so their fights neither fizzle nor drag.
function bigScale() { const r = Game.run, p = r && r.power; return p ? clamp(Math.pow(p / EXPECT(r.totalNodes || 0), 0.7), 0.4, 6) : 1; }
function finishPower() { const r = Game.run; if (!r || C.t < 8) return; const d = (C.dmgDone || 0) / C.t / (C.battle.kind === 'battle' ? 0.62 : 1); r.power = r.power ? r.power * 0.6 + d * 0.4 : d; }
// Tell the renderer and the sound desk what just happened. FX(type, data) is optional and must never break the fight.
function fxEv(type, d) { const cue = CUES[type]; if (cue) cue(d || {}); if (window.FX) try { window.FX(type, d || {}); } catch (e) { /* cosmetic only */ } }
// ---------- Sound desk: every moment above has its cue here. SX is safe when the audio engine is missing (tests).
function SX(m, ...a) { try { if (Audio2[m]) Audio2[m](...a); } catch (e) { /* sound never stops a fight */ } }
const CUES = {
  hit: (d) => { if (d.crit) SX('play', 'hit_crit', 0.6, 1, 0.07, d.x); else SX('play', 'hit_tick', 0.6, 1, 0.05, d.x); },
  kill: (d) => { if (!d.boss) SX('death', d.big ? 120 : d.size, d.f, d.x); },
  playerHit: () => SX('play', 'hit', 0.6), graze: (d) => SX('graze', C.chain, d.x), wrath: (d) => SX('wrath', d.tier), nerve: () => SX('play', 'ward_up'),
  surgeReady: () => SX('surgeReady', P.hullId), surge: () => SX('surge', P.hullId), surgeEnd: () => SX('play', 'surge_end'),
  bossIn: (d) => SX('bossIn', d.e), phase: () => SX('play', 'boss_phase'), partlost: (d) => SX('play', 'part_break', 1, 1, 0.05, d.x), break: (d) => SX('play', 'part_break', 1, 0.8, 0.05, d.x), shut: () => SX('play', 'mirrors'),
  charge: (d) => SX('play', 'ram_go', 1, 1, 0.05, d.x), ray: (d) => SX('play', 'laser_fire', 1, 1, 0.08, d.x), lane: (d) => SX('warn', 'ram', d.x), gravity: () => SX('warn', 'gravity'), hooked: () => SX('play', 'ward_break'),
  wave: (d) => { if (d.i > 1 && d.beat !== 'boss') SX('play', 'wave'); }, cleared: () => SX('play', 'clear'), rout: () => SX('play', 'horn', 0.7), sweep: () => SX('play', 'ui_stamp'), core: () => SX('play', 'pk_core'), boon: () => SX('play', 'pk_boon'),
  pickup: (d) => { if (d.kind === 'xp' || d.kind === 'salt' || d.kind === 'heal' || d.kind === 'key') SX('play', 'pk_' + d.kind, 1, 1, 0.04, d.x); },
};
const ZONE_WARN = { elaser: 'laser', ray: 'laser', lob: 'blast', bolt: 'bolt', emine: 'mine', safe: 'gravity' };
function zoneSounds() { // telegraphs speak when they appear; beams hum while they burn
  for (const z of C.zones) {
    if (!z.heard) { z.heard = 1; const k = ZONE_WARN[z.kind]; if (k && (z.kind === 'emine' || z.warn > 0)) SX('warn', k, z.kind === 'ray' ? P.x : z.x); }
    if (z.heard === 1 && z.warn <= 0) { z.heard = 2; if (z.kind === 'elaser') SX('play', 'laser_fire', 1, 1, 0.1, z.x); else if (z.kind === 'lob') SX('play', 'mine_blow', 0.8, 1, 0.08, z.x); }
    if (z.heard === 2 && (z.kind === 'elaser' || z.kind === 'ray')) SX('hold', 'lp_laser'); else if (z.kind === 'well') SX('hold', 'lp_well');
  }
}
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60); // frame-rate independent lerp factor

// The first few places of a run ease the player in.
function gunRate() { const r = Game.run; return diff().rate * (r && r.act === 1 ? Math.min(1, 0.6 + 0.07 * (r.totalNodes || 0)) : r && r.act === 3 ? 1.6 : 1.18); }

// ---------- Sector conditions: one per act, changes how the whole sector plays ----------
const CONDITIONS = [
  { id: 'clear', name: 'Clear Lanes', desc: 'Nothing on the long scan. Enjoy it.' },
  { id: 'saltwind', name: 'Salt Wind', desc: 'Storms are common here. All Veyl-salt found is worth 30% more.' },
  { id: 'ironlaw', name: 'Iron Law', desc: 'More named warships patrol the sector. They fall harder, and drop a Vault Key.' },
  { id: 'veylbloom', name: 'Veyl Bloom', desc: 'The resin is flowering. Twice as many champions, twice as many boons.' },
  { id: 'eclipse', name: 'Eclipse', desc: 'Half the sector is dark to your scanners. Entering an unknown place pays ◆ 25.' },
  { id: 'warpath', name: 'Blood on the Water', desc: 'The hunter is already awake. Bounties are plentiful.' },
];
// Salt picked up in a fight: difficulty, Laden holds and Salt Wind all raise it; fractions pay out by chance.
function saltValue(v) { const x = v * diff().salt * (hasMod('rich') ? 1.6 : 1) * (cond('saltwind') ? 1.3 : 1); return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
const cond = (id) => !!(Game.run && Game.run.condition && Game.run.condition.id === id);

// ---------- Node modifiers ----------
const NODE_MODS = {
  champions: { id: 'champions', name: 'Champions', icon: '✹', color: '#ff9b3a', desc: 'Many named fighters, each carrying a boon.' },
  rich: { id: 'rich', name: 'Laden', icon: '◆', color: '#ffd36a', desc: 'Holds full of salt: +60% Veyl-salt. One extra wave.' },
  swift: { id: 'swift', name: 'Quickfire', icon: '➶', color: '#ff6a5a', desc: 'Their shots fly 20% faster. A better class of prize.' },
  dense: { id: 'dense', name: 'War Host', icon: '⚑', color: '#d98a5a', desc: 'Two more waves. Far more experience.' },
  minelaid: { id: 'minelaid', name: 'Minelaid', icon: '✷', color: '#ffb84a', desc: 'Mines drift through the fight. They hurt everyone.' },
};
const hasMod = (id) => !!(C.battle && C.battle.mods && C.battle.mods.includes(id));

// ---------- Oaths: an optional promise about how you fight ----------
const OATHS = {
  untouched: { name: 'Oath of Glass', desc: 'Take no more than two hits.', reward: '◆ 35 and a Rare choice', ok: (b) => b.hitsTaken <= 2, fail: (b) => b.hitsTaken > 2, show: (b) => b.hitsTaken + '/2 hits' },
  graze: { name: 'Oath of Nerve', desc: 'Let 30 shots graze your hull.', reward: '◆ 35 and a Rare choice', ok: (b) => b.grazes >= 30, show: (b) => Math.min(30, b.grazes) + '/30 grazed' },
  wrath: { name: 'Oath of Wrath', desc: 'Reach Wrath III.', reward: '◆ 35 and a Rare choice', ok: (b) => b.bestTier >= 3, show: (b) => 'Wrath ' + ['0', 'I', 'II', 'III', 'IV'][b.bestTier] },
  silence: { name: 'Oath of Silence', desc: 'Win without using your Surge.', reward: '◆ 35 and a Rare choice', ok: (b) => !b.surged, fail: (b) => b.surged, show: (b) => (b.surged ? 'broken' : 'kept') },
};

// ---------- Surge ----------
const SURGES = {
  kestrel: { name: 'The Kestrels Remember', desc: 'Your father\'s wing flies one more sortie: six ghost interceptors sweep the field and burn every shot they cross.', dur: 3.2 },
  strider: { name: 'Eye of the Storm', desc: 'For four seconds the war slows to a walk and your guns do not.', dur: 4 },
  bulwark: { name: 'Broadside', desc: 'Lock the plates and fire everything. Three seconds of shells in all directions; nothing gets through.', dur: 3 },
  wraith: { name: 'Fold Collapse', desc: 'Tear a hole in the sky. It swallows shots and ships, then gives them all back at once.', dur: 2.6 },
};
for (const k of Object.keys(SURGES)) if (window.HULLS && HULLS[k]) HULLS[k].surge = SURGES[k];
function gainSurge(n) {
  if (!P || P.surging > 0) return;
  const was = P.surge || 0;
  P.surge = Math.min(100, was + n * (P.S.surgeGain || 1));
  if (was < 100 && P.surge >= 100) { UI.toast('SURGE READY', '#3fb4e6'); fxEv('surgeReady', { x: P.x, y: P.y }); }
}
function syncSurge() { // reflects the meter on the DOM button without touching it every frame
  const v = Math.round((P.surging > 0 ? P.surging / P.surgeDur * 100 : P.surge || 0)); if (v === C._sv) return; C._sv = v;
  const b = document.getElementById('surgebtn'); if (b) { b.style.setProperty('--surge', v / 100); b.classList.toggle('ready', v >= 100 && !(P.surging > 0)); }
}
function trySurge() {
  if (Game.state !== 'play' || !P || !C.battle || C.done || (P.surge || 0) < 100 || P.surging > 0) return false;
  const id = P.hullId, S = SURGES[id] || SURGES.kestrel;
  const dur = S.dur * P.S.surgeDur; P.surge = 0; P.surgeDur = P.surging = dur; P.surgeK0 = P.kills; if (P.S.flags.surgemend) P.heal(8 * P.S.healMult); fxEv('surge', { id, x: P.x, y: P.y, r: 190, dur }); P.inv = Math.max(P.inv, 0.9); C.battle.surged = true;
  C.flash = 0.12; C.shake = Math.max(C.shake, 10); hitstop(0.1); ring(P.x, P.y, 320, '#9ad8ff'); ring(P.x, P.y, 180, '#ffffff');
 
  for (const b of C.eb) if (!b.dead && dist2(b, P) < 190 * 190) { b.dead = true; C.pickups.push({ kind: 'xp', x: b.x, y: b.y, vx: 0, vy: 0, v: 0.25 }); }
  C.sfx = { id, t: 0, tick: 0, ghosts: [] };
  if (id === 'kestrel') for (let i = 0; i < 6; i++) C.sfx.ghosts.push({ x: W / 2 + (i - 2.5) * 88, y: H + 60 + Math.abs(i - 2.5) * 46, vy: -(H + 420) / dur });
  if (id === 'bulwark') P.inv = Math.max(P.inv, dur);
  if (id === 'wraith') C.zones.push({ kind: 'well', x: P.x, y: clamp(P.y - 330, 180, H), t: dur, r: 170, dmg: 26 * pDmg() * act3(), tick: 0, pull: 420, eatBullets: true, big: true });
  UI.toast(S.name.toUpperCase(), '#9ad8ff');
  return true;
}
window.trySurge = trySurge;
const act3 = () => [1, 1.9, 3.4][(C.battle ? C.battle.act : 1) - 1]; // Surge keeps pace with enemy hulls
function surgeUpdate(dt) {
  syncSurge();
  if (P.S.flags.perpetual && !(P.surging > 0) && C.enemies.length) gainSurge(2.2 * dt / (P.S.surgeGain || 1));
  if (!(P.surging > 0)) return;
  const F = C.sfx; P.surging -= dt; F.t += dt; F.tick -= dt;
  const d = 30 * pDmg() * act3();
  if (F.id === 'kestrel') {
    for (const g of F.ghosts) {
      g.y += g.vy * dt; if (g.y < -80) continue;
      for (const b of C.eb) if (!b.dead && (b.x - g.x) ** 2 + (b.y - g.y) ** 2 < 58 * 58) { b.dead = true; spark(b.x, b.y, '#9ad8ff', 2); }
    }
    if (F.tick <= 0) { F.tick = 0.09; for (const g of F.ghosts) if (g.y > 40 && g.y < H + 20) addPB({ x: g.x, y: g.y - 26, vy: -1050, dmg: d * 0.5, el: 'veyl', color: '#9ad8ff', r: 5, src: 'aux', infuse: true }); }
  } else if (F.id === 'bulwark') {
    for (const b of C.eb) if (!b.dead && dist2(b, P) < 74 * 74) { b.dead = true; spark(b.x, b.y, '#ffd08a', 2); }
    if (F.tick <= 0) { F.tick = 0.14; C.shake = Math.max(C.shake, 4); for (let i = 0; i < 12; i++) { const a = -Math.PI * i / 11 + rand(-0.06, 0.06); addPB({ x: P.x, y: P.y - 10, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640 - 60, dmg: d * 0.55, el: 'thermal', color: '#ffb347', r: 7, src: 'aux', splash: 34, infuse: false }); } SX('play', 'surge_shell'); }
  } else if (F.id === 'wraith' && P.surging <= 0) {
    const z = C.zones.find((q) => q.big) || { x: P.x, y: P.y - 330 };
    aoe(z.x, z.y, 260, d * 9, 'void'); ring(z.x, z.y, 280, '#ffffff'); ring(z.x, z.y, 200, '#b46bff'); boom(z.x, z.y, 220); SX('play', 'surge_burst'); C.shake = 16; hitstop(0.12);
  }
  if (P.surging <= 0) { // what a Surge leaves behind
    const fl = P.S.flags; fxEv('surgeEnd', { x: P.x, y: P.y });
    if (fl.aftershock) for (let k = 0; k < (fl.stormfront ? 2 : 1); k++) later(k * 0.4, () => { const R = 260 * P.S.area; ring(P.x, P.y, R, '#bfeaff'); C.shake = Math.max(C.shake, 9); aoe(P.x, P.y, R, d * 4, 'veyl'); for (const b of C.eb) if (dist2(b, P) < R * R) b.dead = true; });
    if (fl.secondbreath && P.kills - P.surgeK0 >= 8) gainSurge(40);
  }
}
// Enemy time runs slower in the Eye of the Storm
function enemyTime() { return P.surging > 0 && C.sfx && C.sfx.id === 'strider' ? 0.28 : P.boon && P.boon.id === 'stillness' ? 0.55 : 1; }

// ---------- Grazing ----------
// A shot that skims the hull feeds the Surge and holds the Wrath chain. A run of them is Nerve: a few seconds of colder, faster fire.
const GRAZE_R = 40;
const grazeR = () => GRAZE_R * (P.S.grazeR || 1);
const NERVE_AT = () => (P.S.flags.ironnerve ? 5 : 8) - (P.S.flags.nerveacc ? 1 : 0);
function grazeShot(b) {
  b.grazed = true; const bt = C.battle, S = P.S, fl = S.flags; bt.grazes++;
  gainSurge(2.6 * (fl.graze ? 1.5 : 1)); C.chainT = Math.max(C.chainT || 0, 1.8);
  C.gz = (C.gzT > 0 ? C.gz || 0 : 0) + 1; C.gzT = 2.4;
  C.fx.push({ k: 'p', x: b.x, y: b.y, vx: (b.x - P.x) * 3, vy: (b.y - P.y) * 3, t: 0.25, t0: 0.25, color: '#d9f4ff', r: 4 });
  fxEv('graze', { x: b.x, y: b.y, n: C.gz });
  if (fl.graze) { gainXp(0.4); P.shieldT += 0.4; }
  if (fl.coldblood) { P.cold = Math.min(6, (P.coldT > 0 ? P.cold || 0 : 0) + 1); P.coldT = 3; }
  if (fl.nerveheal) P.heal(0.35 * S.healMult);
  if (fl.flinch || (fl.mirrorskin && P.nerve > 0)) { const t = nearestEnemy(P.x, P.y, 900); if (t) { const a = Math.atan2(t.y - P.y, t.x - P.x); addPB({ x: P.x, y: P.y - 16, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, dmg: 12 * pDmg() * act3(), el: WEAPONS[P.weapon].elem, color: '#d9f4ff', r: 5, src: 'aux', home: 6 }); } }
  if (fl.mirrorskin && P.nerve > 0) { b.dead = true; fxEv('cut', { x: b.x, y: b.y }); }
  if (P.weapon === 'rail' && P.wlevel >= 5) C.fireT -= 0.22;
  if (P.weapon === 'seeker' && P.wlevel >= 5) addPB({ x: P.x, y: P.y, vx: b.x > P.x ? 260 : -260, vy: -120, dmg: WEAPONS.seeker.dmg * pDmg() * 1.2, el: 'thermal', color: ELEMENTS.thermal.color, r: 5, home: 8, kind: 'missile', life: 3, maxSpd: 620, src: 'aux', infuse: true });
  if (C.gz >= NERVE_AT() && !(P.nerve > 0)) { P.nerve = fl.ironnerve ? 5.5 : 3.5; C.gz = 0; addText(P.x, P.y - 56, 'NERVE', '#9ad8ff', 1.2, true); ring(P.x, P.y, 80, '#9ad8ff'); fxEv('nerve', { x: P.x, y: P.y, t: P.nerve }); }
}
function nerveUpdate(dt) { C.gzT = (C.gzT || 0) - dt; P.nerve = (P.nerve || 0) - dt; P.coldT = (P.coldT || 0) - dt; }

// ---------- Wrath: an unbroken chain of kills ----------
const WRATH = [0, 12, 30, 60, 110];
const WRATH_NAME = ['', 'WRATH I', 'WRATH II', 'WRATH III', 'UNWRITTEN'];
function wrathTier() { let t = 0; for (let i = 1; i < WRATH.length; i++) if ((C.chain || 0) >= WRATH[i]) t = i; return t; }
function wrathDmg() { return 1 + (0.06 + 0.05 * (P.S.flags.blooddebt || 0)) * (C.tier || 0); }
const wrathLoot = () => 1 + 0.1 * (C.tier || 0); // anger pays
function chainKill(e) {
  C.chain = (C.chain || 0) + (e.elite || e.boss ? 10 : e.champ ? 4 : 1); C.chainT = 3.4 * (P.S.chainTime || 1); fxEv('chain', { n: C.chain, tier: C.tier || 0, x: e.x, y: e.y });
  const t = wrathTier();
  if (t > (C.tier || 0)) { C.battle.bestTier = Math.max(C.battle.bestTier, t); addText(W / 2, 330, WRATH_NAME[t], ['', '#f3e6c8', '#ffd36a', '#ff9b3a', '#ff4a3a'][t], 1.4, true); C.flash = Math.max(C.flash, 0.04); fxEv('wrath', { tier: t }); }
  C.tier = t;
  gainSurge(e.boss ? 0 : e.elite ? 25 : e.champ ? 8 : 0.9);
  // At the top of the chain every wreck eats the shots around it.
  if (t >= 4) for (const b of C.eb) if (!b.dead && dist2(b, e) < 105 * 105) { b.dead = true; C.pickups.push({ kind: 'xp', x: b.x, y: b.y, vx: 0, vy: 0, v: 0.3 }); }
  if (P.S.flags.redharvest && t >= 2 && C.battle.kills % 9 === 0) { aoe(e.x, e.y, 120 * P.S.area, 45 * pDmg() * act3(), 'thermal'); ring(e.x, e.y, 120 * P.S.area, '#ff7a2e'); boom(e.x, e.y, 110); }
}
function chainUpdate(dt) {
  if (!C.chain) return;
  const live = C.enemies.length; // the chain does not burn down in the gap between waves
  if (live) C.chainT -= dt * (C.bossRef ? 0.35 : 1);
  if (C.chainT <= 0) { C.chain = Math.max(0, C.chain - Math.ceil(C.chain * 0.34) - 1); C.chainT = 1; C.tier = wrathTier(); }
}
function chainBreak() { if (C.tier > 0) SX('wrath', 0); C.chain = Math.floor((C.chain || 0) * (P.S.flags.unbroken ? 0.8 : 0.4)); C.tier = wrathTier(); }

// ---------- Champions: rank-and-file with a name and a trick ----------
const CHAMPS = {
  burning: { name: 'Burning', color: '#ff7a2e', desc: 'bursts into shots' },
  swift: { name: 'Swift', color: '#ffe95a', desc: 'fast and restless' },
  warded: { name: 'Warded', color: '#6fd8ff', desc: 'shielded' },
  mirrored: { name: 'Mirrored', color: '#e6e6f2', desc: 'answers every wound' },
  splitting: { name: 'Splitting', color: '#8dff6a', desc: 'two hearts' },
  colossal: { name: 'Colossal', color: '#ff5a6a', desc: 'too big to miss' },
};
function maybeChampion(e) {
  const b = C.battle; if (!b || e.elite || e.boss || e.part || e.hauler || e.ghost || e.type === 'diver' || e.mode === 'hauler') return;
  const p = 0.028 * diff().champ * (1 + 0.35 * (b.act - 1)) * (b.row >= 1 || b.act > 1 ? 1 : 0) * (hasMod('champions') ? 4 : 1) * (cond('veylbloom') ? 2 : 1);
  if (Math.random() > p) return;
  const id = pick(Object.keys(CHAMPS)); e.champ = id;
  e.hp = e.maxHp *= id === 'colossal' ? 6 : 3.4; e.size *= id === 'colossal' ? 1.65 : 1.28; e.r = e.size * HIT_R; e.xp *= 3; e.salt = 2.5;
  if (id === 'warded') e.shieldHp = e.shieldMax = e.maxHp * 0.8;
}
function champDeath(e) {
  if (e.champ === 'burning') { const n = 12 + 2 * C.battle.act; for (let i = 0; i < n; i++) eShoot(e, i * TAU / n, 190, 1, 0, 6); }
  if (e.champ === 'splitting' && !e.sweep) for (let i = 0; i < 2; i++) { const c = spawnEnemy('fighter', e.f, { mode: 'swarm', delay: 0.05, x: e.x + (i ? 34 : -34), y: e.y }); c.champ = null; c.hp = c.maxHp *= 1.6; }
  if (Math.random() < (P.S.flags.borrowed ? 1 : 0.75 * (cond('veylbloom') ? 1.3 : 1))) C.pickups.push({ kind: 'boon', id: pick(Object.keys(BOONS)), x: e.x, y: e.y, vx: 0, vy: -50 });
}
// Boons: short, loud, and gone. Champions carry them.
const BOONS = {
  overdrive: { name: 'Overdrive', color: '#ff7a2e', icon: '⟰', t: 7, desc: '+80% fire rate' },
  twin: { name: 'Twin Shadow', color: '#9ad8ff', icon: '⧉', t: 9, desc: 'a mirrored hull fights beside you' },
  stillness: { name: 'Stillness', color: '#c79bff', icon: '◐', t: 6, desc: 'enemy shots slow' },
  aegis: { name: 'Aegis', color: '#6fd8ff', icon: '⬡', t: 0, desc: 'two shield plates' },
  surge: { name: 'Raw Veyl', color: '#3fb4e6', icon: '✦', t: 0, desc: '+45 Surge' },
};
function takeBoon(id) {
  const B = BOONS[id]; addText(P.x, P.y - 46, B.name, B.color, 1.15, true); ring(P.x, P.y, 90, B.color);
  fxEv('boon', { id, x: P.x, y: P.y, color: B.color }); if (id === 'aegis') { P.shield = Math.min(P.S.shieldMax + 3, P.shield + 2); return; }
  if (id === 'surge') return gainSurge(45);
  const t = B.t * (P.S.flags.borrowed ? 1.5 : 1); P.boon = { id, t, t0: t };
}
function boonUpdate(dt) {
  if (!P.boon) return; P.boon.t -= dt;
  if (P.boon.id === 'twin') P.twinX = clamp(W - P.x, 24, W - 24);
  if (P.boon.t <= 0) P.boon = null;
}
// Everything the spice layer needs at the start of a fight and every step
function spiceStart(cfg) {
  cfg.hitsTaken = 0; cfg.grazes = 0; cfg.bestTier = 0; cfg.surged = false; C.chain = 0; C.chainT = 0; C.tier = 0; C._sv = null; C.sfx = null;
  P.surging = 0; P.boon = null; P.surge = P.surge ?? 35; P.nerve = 0; P.coldT = 0; P.tether = null; C.gz = 0; C.gzT = 0; C.squads = []; C.focus = null; C.focusT = 0;
  if (P.S.flags.grudgeacc) { C.chain = WRATH[1]; C.chainT = 6; C.tier = 1; cfg.bestTier = 1; }
}
function spiceUpdate(dt) { surgeUpdate(dt); chainUpdate(dt); boonUpdate(dt); nerveUpdate(dt); tetherUpdate(dt); squadsUpdate(dt); }
function oathState(b) { const O = b.oath && OATHS[b.oath]; if (!O) return null; return O.fail && O.fail(b) ? 'broken' : O.ok(b) ? 'kept' : 'open'; }

// ---------- HUD layer (native units, called from drawHUD) ----------
function drawSpiceHUD(g) {
  const b = C.battle; if (!b) return;
  if (C.chain >= 4) {
    const t = C.tier || 0, col = ['#d8c8a4', '#f3e6c8', '#ffd36a', '#ff9b3a', '#ff5a3a'][t];
    const x = PX.fx + FW - 7, y = PX.fy + (PX.overlay ? 70 : 62), next = WRATH[t + 1];
    pText(g, C.chain + '×', x, y, col, 17 + t * 2, 'right', FONT_HEAD);
    if (t) pText(g, WRATH_NAME[t], x, y + 11, col, 8.5, 'right', FONT_HEAD);
    const w = 40, f = clamp(C.chainT / 3.4, 0, 1); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - w, y + 15, w, 2); g.fillStyle = col; g.fillRect(x - w * f, y + 15, w * f, 2);
  }
  if (P.boon) { const B = BOONS[P.boon.id], x = PX.fx + 7, y = PX.fy + (PX.overlay ? 70 : 62); pText(g, B.name, x, y, B.color, 10, 'left', FONT_HEAD); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y + 4, 46, 2); g.fillStyle = B.color; g.fillRect(x, y + 4, 46 * P.boon.t / P.boon.t0, 2); }
  const O = b.oath && OATHS[b.oath];
  if (O && !C.done) { const st = oathState(b); pText(g, O.name + ': ' + O.show(b), PX.fx + 7, PX.fy + (PX.overlay ? 86 : 78), st === 'broken' ? '#a08a80' : st === 'kept' ? '#ffd98a' : '#d8c8a4', 9.5, 'left'); }
}
// World-space layer for ghosts, twin shadow and champion marks (540x960 units)
function drawSpiceWorld() {
  if (P.surging > 0 && C.sfx) {
    if (C.sfx.id === 'kestrel') for (const g of C.sfx.ghosts) { glowAt(g.x, g.y, 62, '#3fb4e6', 0.55); Sprites.draw(hullSprite('kestrel'), g.x, g.y, 78, 0, 0, 0.6); glowAt(g.x, g.y + 40, 26, '#9ad8ff', 0.8); }
    else if (C.sfx.id === 'bulwark') { glowAt(P.x, P.y, 96, '#ffb347', 0.35 + 0.1 * Math.sin(C.t * 30)); ctx.strokeStyle = 'rgba(255,208,138,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, 72, 0, TAU); ctx.stroke(); }
    else if (C.sfx.id === 'strider') { ctx.fillStyle = 'rgba(226,160,70,.10)'; ctx.fillRect(0, 0, W, H); glowAt(P.x, P.y, 110, '#ffd08a', 0.35); }
  }
  if (P.boon && P.boon.id === 'twin') { glowAt(P.twinX, P.y, 50, '#3fb4e6', 0.5); Sprites.draw(hullSprite(P.hullId), P.twinX, P.y, 76, 0, 0, 0.6); }
}
