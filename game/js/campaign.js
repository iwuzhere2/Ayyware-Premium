// CAMPAIGN: the country between you and the act's ruler, and the war moving through it.
// You may fly any road in any direction. Every flight costs a day, and every day the Throne's fleet burns its way north behind you.
// Three strongholds feed the ruler at the top; each one you raze is a strength they will not have. Loaded after stages.js and bosses.js.
const ROWS = [0, 2, 4, 5, 7, 9], PASS = 5, MAP_ROWS = 10, RUN_V = 3; // painted rows in use (js/map_data.js); the ruler sits on row 10
const FRONT = { start: -2.4, pace: [1.3, 1.4, 1.5] };
const HOLDS = {
  yard: { name: 'Shipyard', short: 'Shipyard', desc: 'Their yards plate the ruler in fresh armour.', up: '20% more hull', down: 'No fresh plate: 20% less hull' },
  guns: { name: 'Gun Battery', short: 'Batteries', desc: 'Long guns that reach the throne room.', up: 'Lance batteries fire through the whole fight', down: 'The batteries are silent' },
  tower: { name: 'Signal Tower', short: 'Tower', desc: 'It calls the fleets in. Raze it and the fleet behind you loses two days.', up: 'Reinforcements keep arriving', down: 'No help is coming' },
};
const standing = (k) => !!(Game.run && Game.run.holds && Game.run.holds[k]);
const burnt = (n) => n.type !== 'boss' && n.row <= (Game.run.front ?? -9);
const daysLeft = (row) => { const run = Game.run, p = FRONT.pace[run.act - 1]; return Math.max(0, Math.ceil((row - run.front) / p - 1e-6)); };
const mapPath = (from, to, cost) => { // cheapest way over open roads: [ids], not counting the start
  const N = Game.run.map.nodes, D = new Map([[from, 0]]), B = new Map(), Q = [from]; while (Q.length) { Q.sort((a, b) => D.get(a) - D.get(b)); const i = Q.shift(); if (i === to) break; for (const j of N[i].links) { if (burnt(N[j]) || (N[j].type === 'boss' && j !== to)) continue; const c = D.get(i) + 1 + (cost ? cost(N[j]) : 0); if (!D.has(j) || c < D.get(j)) { D.set(j, c); B.set(j, i); if (!Q.includes(j)) Q.push(j); } } }
  if (!B.has(to)) return null; const o = []; for (let i = to; i !== from; i = B.get(i)) o.unshift(i); return o;
};

function genActMap(act) {
  const nodes = [], rows = ROWS.map((r, k) => (r === PASS ? [0.75, 2.25] : (() => { const all = [0, 1, 2, 3]; if (k === 0 || Math.random() < 0.45) all.splice(k === 0 ? pick([1, 2]) : randi(0, 3), 1); return all; })()).map((lane) => { const n = { id: nodes.length, row: r, k, lane, type: 'battle', next: [], links: [] }; nodes.push(n); return n; }));
  const boss = { id: nodes.length, row: MAP_ROWS, k: ROWS.length, lane: 1.5, type: 'boss', next: [], links: [] }; nodes.push(boss);
  const link = (a, b, fwd) => { if (!a.links.includes(b.id)) { a.links.push(b.id); b.links.push(a.id); if (fwd) a.next.push(b.id); } };
  for (let k = 0; k < rows.length - 1; k++) { const A = rows[k], B = rows[k + 1], near = (n, L) => L.slice().sort((x, y) => Math.abs(x.lane - n.lane) - Math.abs(y.lane - n.lane));
    for (const n of A) { const s = near(n, B); link(n, s[0], 1); if (s[1] && Math.abs(s[1].lane - n.lane) <= 1.3 && Math.random() < 0.45) link(n, s[1], 1); }
    for (const m of B) if (!A.some((n) => n.next.includes(m.id))) link(near(m, A)[0], m, 1); }
  for (const n of rows[rows.length - 1]) link(n, boss, 1);
  for (const R of rows) if (R[0].row !== PASS) for (let i = 1; i < R.length; i++) if (R[i].lane - R[i - 1].lane <= 1.1 && Math.random() < 0.72) link(R[i - 1], R[i]); // roads that run sideways
  // what stands where: the strongholds first, off the straight road; then one each of the places a country needs; then war
  const free = new Set(nodes.filter((n) => n.type !== 'boss' && n.row !== PASS)), put = (type, ok, o) => { const L = [...free].filter(ok); if (!L.length) return null; const n = pick(L); n.type = type; Object.assign(n, o || {}); free.delete(n); return n; };
  for (const n of rows[ROWS.indexOf(PASS)]) n.type = 'warden';
  const seats = shuffle(Object.keys(HOLDS)); [1, 2, 4].forEach((k, i) => put('elite', (n) => n.k === k && (n.lane === 0 || n.lane === 3 || Math.random() < 0.3), { hold: seats[i] }) || put('elite', (n) => n.k === k, { hold: seats[i] }));
  for (const n of rows[0]) { n.type = pick(['battle', 'battle', 'asteroid', 'convoy']); free.delete(n); } rows[0][1].type = 'battle';
  const mid = (n) => n.k > 0 && n.k < 5, late = (n) => n.k >= 2;
  put('haven', (n) => n.k === 5); put('haven', (n) => n.k === 2 || n.k === 4); put('market', (n) => n.k === 1 || n.k === 2); put('market', (n) => n.k >= 4); put('bounty', late); put('siege', mid); put('event', mid); put(pick(['arena', 'observatory']), mid); put(pick(['shrine', 'derelict']), mid); put('vault', late);
  const W_ = [['battle', 30], ['storm', cond('saltwind') ? 26 : 11], ['asteroid', 10], ['minefield', 11], ['convoy', 10], ['rift', act === 1 ? 4 : 11], ['event', 9], ['derelict', 5], ['shrine', 5], ['bounty', cond('warpath') ? 14 : 3], ['elite', cond('ironlaw') ? 16 : 5]];
  for (const n of free) { const by = new Set(n.links.map((i) => nodes[i].type)), w = W_.filter(([t]) => t === 'battle' || !by.has(t)); let t = Math.random() * w.reduce((a, b) => a + b[1], 0); for (const [k, v] of w) if ((t -= v) <= 0) { n.type = k; break; } }
  decorateMap(nodes, act); for (const n of nodes) if (n.hold) n.veiled = false; return { nodes };
}
function startCampaign(run) { run.v = RUN_V; run.day = 0; run.front = FRONT.start; run.frontWas = FRONT.start; run.holds = { yard: 1, guns: 1, tower: 1 }; }

// A day passes: the fleet moves, then the hunter. Returns 'rearguard' or 'hunter' when one of them has caught you.
function passDay() {
  const run = Game.run, n = run.map.nodes[run.pos]; run.day++; run.frontWas = run.front; run.front += FRONT.pace[run.act - 1]; hunterStep();
  if (burnt(n)) return 'rearguard'; if (run.hunter && run.hunter.awake && run.hunter.node === run.pos) return 'hunter'; return null;
}
const pushBack = (rows) => { const run = Game.run; run.frontWas = run.front; run.front = Math.max(FRONT.start, run.front - rows); };
function razed(n) { const run = Game.run, H_ = HOLDS[n.hold]; if (!run.holds || !run.holds[n.hold]) return; delete run.holds[n.hold]; if (n.hold === 'tower') pushBack(FRONT.pace[run.act - 1] * 2); UI.toast(H_.name + ' razed. ' + H_.down + '.', '#8dd6a0'); }

// ---------- the hunter: she flies the same roads, one a day, and shows her next move
function hunterStep() {
  const run = Game.run, h = run.hunter; if (!h) return; const N = run.map.nodes, at = N[run.pos]; if (!at || at.type === 'boss') return;
  const no = (n) => n.type === 'boss' || n.type === 'haven';
  if (!h.awake) { if (run.nodesDone < (cond('warpath') ? 1 : 3)) return; h.awake = true; h.node = null; UI.toast('A hunter has your scent', '#ff5a4a'); }
  if (h.lost > 0) { h.lost--; h.node = null; h.reach = []; return; }
  if (h.node == null) { const far = N.filter((n) => !no(n) && !burnt(n) && n.id !== run.pos && !at.links.includes(n.id) && n.row >= at.row - 1 && n.row <= at.row + 5), c = far.length ? far : N.filter((n) => !no(n) && n.id !== run.pos && !at.links.includes(n.id)); h.node = c.length ? pick(c).id : null; }
  else for (let k = 0; k < (h.near ? 2 : 1); k++) { if (h.reach && h.reach.length && !k) h.node = h.reach[0]; else { const p = mapPath(h.node, run.pos); if (p && p.length) h.node = p[0]; } if (h.node === run.pos) break; }
  h.near = 0; h.reach = []; if (h.node == null || h.node === run.pos) return;
  const open = at.links.filter((i) => !burnt(N[i])), cut = open.length > 1 ? N[h.node].links.filter((i) => open.includes(i) && !no(N[i]) && N[i].row >= at.row) : [], p = mapPath(h.node, run.pos); // she likes to cut you off
  h.reach = cut.length && Math.random() < 0.6 ? [pick(cut)] : p && p.length && !no(N[p[0]]) ? [p[0]] : [];
}

// ---------- the ruler, fed by whatever still stands
const bossHull = () => (standing('yard') ? 1.2 : 1);
function holdsUpdate(dt) {
  const e = C.bossRef, b = C.battle; if (!e || !e.boss || e.dead || C.done || e.mode === 'bridge' || C.t - (C.bigT || 0) < 6) return;
  if (standing('guns')) { b.gunT = (b.gunT ?? 5) - dt; if (b.gunT <= 0) { b.gunT = 8.5 - b.act; const x = clamp(P.x, 40, W - 40); column(x, 40, 1.25, 0.8); if (b.act > 1) column(x < W / 2 ? x + 150 : x - 150, 40, 1.5, 0.8); } }
  if (standing('tower')) { b.towT = (b.towT ?? 14) - dt; if (b.towT <= 0) { b.towT = 24; FORMS[pick(['flankers', 'ribbon', 'swarm'])](b.faction, b.act, 1); addText(W / 2, H * 0.3, 'Reinforcements', '#ffb199', 1.2, true); } }
}
