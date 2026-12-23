// SORTIE: a place on the map is flown in legs, not in one burst. Each leg is a stretch of country with its own fight and its own worst moment;
// between them you run for a few seconds over open ground. When the last leg is clear two gates drift down: one leads home, one leads deeper.
// Afterwards the flight is graded, and the grade pays. Loaded after sets.js.
const LEG_NAMES = ['The Approach', 'The Press', 'The Heart'], DEEP_NAMES = ['Deeper', 'The Black'];
const GATED = new Set(['battle', 'elite', 'storm', 'asteroid', 'minefield', 'convoy', 'rift']);
const placeOf = (b) => b.place || b.stage || b.kind;

// One leg. i: how far in (0 is the approach), n: legs in all, o.turns: how many turns of events, o.end: what waits at its end
function composeLeg(act, row, f, i, o = {}) {
  const used = [], choose = (k) => { const L = HOUSE_FORMS[k], pool = [...(L[f] || []), ...(L.any || [])].filter((t) => !used.includes(t)), t = pick(pool.length ? pool : L[f] || L.any); used.push(t); return t; };
  const early = act === 1 && row < 2, q = early && i < 2 ? 0 : i || act > 1 ? 1 : 0, w = [], sup = () => (i || act > 1 ? (Math.random() < 0.6 ? pick(HOUSE_FORMS.support) : null) : null), turn = () => w.push({ turn: pickTurn({ act, row }, o.not) }), build = (k = 'build') => w.push({ beat: 'build', type: choose(k), q, with: sup() }), breathe = () => w.push({ beat: 'breathe', type: 'ribbon', q });
  if (i === 0) { w.push({ beat: 'open', type: choose('open'), q }); build(); breathe(); build('open'); build(); if (!early) build('open'); if (o.turns) turn(); }
  else if (o.deep) { build('open'); build(); breathe(); build(); if (o.turns) turn(); }
  else { if (o.turns) turn(); else build('open'); build(); build('open'); breathe(); build(); if (o.turns > 1) turn(); build(); if (act > 1 || row > 3) build('open'); }
  for (let k = 0; k < (o.extra || 0); k++) build();
  if (o.end) w.push(o.end === 'climax' ? { beat: 'climax', type: choose('climax'), q, with: pick(HOUSE_FORMS.support), lead: early ? 0 : 1 + (i > 1 ? 1 : 0) } : o.end);
  for (const x of w) x.f = x.f || f; return w;
}
// The whole flight, as waves with a { leg } marker at the head of each stretch
function composeSortie(cfg) {
  const { act, row, kind, faction: f } = cfg, st = cfg.stage, dense = (cfg.mods.includes('dense') ? 1 : 0), rich = cfg.mods.includes('rich') ? 1 : 0, L = [];
  const add = (name, waves) => L.push({ leg: L.length, name }, ...waves);
  if (st === 'arena' || st === 'gauntlet' || st === 'siege' || st === 'derelict' || st === 'rearguard') return null; // these keep their own clocks
  if (kind === 'boss') { add('The Approach', composeLeg(act, row, f, 0, { turns: 1, end: 'climax' })); add('The Throne Room', [{ boss: act, f }]); }
  else if (st === 'hunter') { add('The Chase', [{ beat: 'open', type: 'chevron', q: 1, f }, { beat: 'build', type: 'hammer', q: 1, f }, { beat: 'breathe', type: 'ribbon', q: 1, f }]); add('The Duel', [{ hunter: 1, f }]); }
  else if (kind === 'elite') { add(LEG_NAMES[0], composeLeg(act, row, f, 0, { turns: 1 })); add(st === 'warden' ? 'The Pass' : 'The Escort', composeLeg(act, row, f, 1, { end: 'climax' })); add(st === 'warden' ? 'The Warden' : 'The Captain', [{ elite: true, f }]); }
  else if (st === 'bounty') { add('The Trail', composeLeg(act, row, f, 0, { turns: 1 })); add('The Screen', composeLeg(act, row, f, 1, {})); add('The Quarry', [{ mini: act, f }]); }
  else if (st === 'convoy') { add('The Tail', [{ beat: 'open', type: 'chevron', q: 0, f }, { convoy: 3, f }, { beat: 'build', type: 'pincer', q: 1, f }, { convoy: 3, f }]); add('The Column', [...composeLeg(act, row, f, 1, { turns: 1, not: ['drop', 'gates'] }), { convoy: 4, f }]); add('The Flagship', [{ convoy: 4, f }, { beat: 'build', type: 'hammer', q: 1, f }, { convoy: 5, f, beat: 'climax' }]); }
  else { add(LEG_NAMES[0], composeLeg(act, row, f, 0, { turns: 0, extra: rich })); add(LEG_NAMES[1], composeLeg(act, row, f, 1, { turns: act > 1 || row >= 4 ? 2 : 1, extra: dense })); add(LEG_NAMES[2], composeLeg(act, row, f, 2, { turns: 0, extra: dense, end: 'climax' })); }
  return L;
}
const legHeat = () => (C.battle && C.battle.legN != null ? C.battle.legN : 0);

function startLeg(w) {
  const b = C.battle; b.legN = w.leg; b.legAt = C.waveIdx - 1; b.legT0 = C.t; b.paid = 1; C.rush = w.leg ? 1 : 0.4;
  addText(W / 2, H * 0.34, w.name, '#fff1cf', 1.9, true); if (w.leg) { SX('play', 'horn', 0.5, 1.2); C.wipe = { t: 0, l: 1.15 }; C.eb.length = 0; gainSurge(8); for (let i = 0; i < 5; i++) C.pickups.push({ kind: 'salt', x: rand(120, W - 120), y: -20 - i * 34, vx: 0, vy: 150, v: 1 + Math.floor(b.act / 2) }); if (P.hp < P.S.maxHp * 0.8) C.pickups.push({ kind: 'heal', x: W / 2, y: -200, vx: 0, vy: 150 }); }
  fxEv('leg', { n: w.leg });
}
// ---------- the gates
function openGates() {
  const b = C.battle, n = b.deep || 0; C.gates = { y: -110, n, home: W * 0.25, deep: W * 0.75, r: 78, prize: n ? 'An Epic prize more' : 'A Rare prize more' }; b.gated = n + 1; C.waveT = 0; for (const s of C.eb) if (!s.dead) { s.dead = true; C.pickups.push({ kind: 'xp', x: s.x, y: s.y, vx: 0, vy: 0, v: 0.2 }); } SX('play', 'horn', 0.8);
  if (!store.get('vf_gates', 0)) { store.set('vf_gates', 1); UI.toast('Fly through a gate. Left leads home. Right leads to a captain and more loot.', '#ffd36a'); }
}
const maxDeep = (b) => (b.kind === 'elite' || (b.act === 1 && b.row < 2) ? 1 : 2);
function gateHold() { // true while the fight must not end yet
  const b = C.battle; if (C.gates) return true; if (!GATED.has(placeOf(b)) || b.home || (b.deep || 0) >= maxDeep(b) || b.gated > (b.deep || 0)) return false; if (C.waveT < 1.2) return true; openGates(); return true;
}
function gatesUpdate(dt) {
  const G = C.gates, b = C.battle; if (!G) return; const y0 = G.y; G.y += (G.y < H * 0.40 ? 260 : 92) * dt; if (!(y0 < P.y && G.y >= P.y) && G.y < H + 60) return;
  const deep = Math.abs(P.x - G.deep) < G.r && G.y < H + 40; C.gates = null; C.waveT = 9; ring(deep ? G.deep : G.home, P.y, 120, deep ? '#ff7a4a' : '#8dd6a0'); C.shake = Math.max(C.shake, 6);
  if (!deep) { b.home = true; addText(W / 2, H * 0.4, 'Home', '#8dd6a0', 1.7, true); SX('play', 'oath_kept', 0.7); return; }
  b.deep = (b.deep || 0) + 1; const met = Game.run.capsMet = Game.run.capsMet || [], pool = capPool(b.act).filter((c) => c !== b.cap), fresh = pool.filter((c) => !met.includes(c)); b.cap = pick(fresh.length ? fresh : pool); met.push(b.cap); b.role = 'deep'; SX('play', 'act', 0.8);
  b.waves.push({ leg: b.legN + 1, name: DEEP_NAMES[b.deep - 1] }, ...composeLeg(b.act, b.row, b.faction, b.legN + 1, { deep: 1, turns: b.deep - 1 }), { elite: true, f: b.faction });
}
function sortieUpdate(dt) { C.rush = Math.max(0, (C.rush || 0) - dt / 2.4); gatesUpdate(dt); }
function sortieStart(cfg) { C.gates = null; C.wipe = null; C.rush = 0; cfg.legN = 0; cfg.deep = 0; cfg.gated = 0; cfg.dmgTaken = 0; cfg.breaks = 0; cfg.turnsMet = 0; cfg.paid = 1; }

// ---------- how the systems feed each other
// Wrath pays once a leg at each height: II mends, III arms, IV fills the Surge. A kill on a Broken ship is a Finish. Shots thrown back count toward Nerve.
function wrathPays(t) {
  const b = C.battle; while (b.paid < t) { b.paid++; const at = { x: clamp(P.x + rand(-60, 60), 40, W - 40), y: Math.max(120, P.y - 320), vx: 0, vy: 40, v: 1 }; if (b.paid === 2) C.pickups.push(Object.assign({ kind: 'heal' }, at)); else if (b.paid === 3) C.pickups.push(Object.assign({ kind: 'boon', id: pick(Object.keys(BOONS)) }, at)); else if (b.paid === 4) gainSurge(100); }
}
function finishKill(e) { addText(e.x, e.y - 30, 'FINISHED', '#ffd36a', 1.4, true); P.heal((e.boss || e.cap ? 10 : 4) * P.S.healMult); gainSurge(15); C.chain = (C.chain || 0) + 6; C.chainT = 4; }
function throwBack(n) { C.gz = (C.gzT > 0 ? C.gz || 0 : 0) + n; C.gzT = 2.4; C.chainT = Math.max(C.chainT || 0, 2.4); if (C.gz >= NERVE_AT() && !(P.nerve > 0)) { P.nerve = 3.5; C.gz = 0; addText(P.x, P.y - 56, 'NERVE', '#9ad8ff', 1.2, true); fxEv('nerve', { x: P.x, y: P.y, t: P.nerve }); } }
function promoteLeads(n, from) { // the worst of a climax: its biggest ships are champions
  const L = C.enemies.slice(from).filter((e) => !e.part && !e.champ && !e.cap && e.type !== 'missile' && !e.crate).sort((a, b) => b.maxHp - a.maxHp).slice(0, n); for (const e of L) { e.champ = pick(['warded', 'burning', 'mirrored', 'colossal']); e.hp = e.maxHp *= 5; e.size *= 1.45; e.r = e.size * HIT_R; e.xp *= 4; e.salt = 4; }
}

// ---------- the grade
const GRADES = [['S', 'Unwritten', '#c23b22', 1.6], ['A', 'Masterful', '#e0a030', 1.25], ['B', 'Clean', '#2f8f8a', 1], ['C', 'Alive', '#6b5358', 0.7]];
function gradeOf(b) {
  const loss = b.dmgTaken / P.S.maxHp, turns = b.turnsMet ? (b.turnsWon || 0) / b.turnsMet : 1, skill = Math.min(1, (b.grazes || 0) / 30) + Math.min(1, (b.deflected || 0) / 10) + Math.min(1, (b.breaks || 0) / 2);
  const p = { hull: loss < 0.06 ? 4 : loss < 0.2 ? 3 : loss < 0.4 ? 2 : loss < 0.7 ? 1 : 0, wrath: Math.min(3, b.bestTier || 0), turns: turns * 2, skill: Math.min(2, skill), deep: b.deep || 0 }, sum = p.hull + p.wrath + p.turns + p.skill + p.deep;
  return { i: sum >= 9 ? 0 : sum >= 7 ? 1 : sum >= 4.5 ? 2 : 3, sum, p, loss };
}
UI.tally = function (b, g, pay, done) {
  const G = GRADES[g.i], pip = (v, n) => `<span class="pp">${Array.from({ length: n }, (_, i) => `<i class="${i < Math.round(v) ? 'on' : ''}"></i>`).join('')}</span>`, mm = Math.floor(C.t / 60) + ':' + String(Math.floor(C.t % 60)).padStart(2, '0');
  const row = (a, v, p, n) => `<li><b>${a}</b><span>${v}</span>${pip(p, n)}</li>`;
  this.panel(`<div class="bk ty"><div class="ty-g" style="--g:${G[2]}"><b>${G[0]}</b><small>${G[1]}</small></div><ul class="leaf" data-ink="leaf">
    ${row('Hull', b.dmgTaken ? Math.round(b.dmgTaken) + ' lost' : 'Untouched', g.p.hull, 4)}${row('Wrath', ['None', 'I', 'II', 'III', 'Unwritten'][b.bestTier || 0], g.p.wrath, 3)}${b.turnsMet ? row('Turns', (b.turnsWon || 0) + ' of ' + b.turnsMet, g.p.turns, 2) : ''}${row('Nerve', `${b.grazes || 0} grazed, ${b.deflected || 0} thrown back${b.breaks ? ', ' + b.breaks + ' broken' : ''}`, g.p.skill, 2)}
    <li class="sum"><b>${b.kills} ships in ${mm}</b><span>${b.deep ? (b.deep > 1 ? 'Twice deeper' : 'Went deeper') : ''}</span></li></ul><p class="cap" data-ink="cap">${pay}</p><div class="row"><button class="btn primary" id="ty-go">Take the spoils</button></div></div>`, () => { $('ty-go').onclick = () => { Audio2.play('click', 0.5); done(); }; }, 'tally');
};
