// MAIN: run flow, star map, saving, game loop.
const Game = {
  state: 'boot', run: null, flags: {}, pendingLevels: 0,

  // ---------------- Run lifecycle ----------------
  newRun(hullId) {
    Audio2.init();
    P = Player.create(hullId);
    Codex.discover('weapon', P.weapon);
    this.run = { act: 1, map: null, path: [], pos: null, nodesDone: 0, midShown: false, banterSeen: [], eventsSeen: [], stock: null };
    this.pendingLevels = 0;
    this.startAct(true);
  },
  startAct(withPrologue) {
    const run = this.run;
    run.map = this.genMap(run.act); run.path = []; run.pos = null; run.nodesDone = 0; run.midShown = false;
    P.resolveUsed = false;
    const A = STORY.acts[run.act - 1];
    const intro = () => this.dialogue(A.intro, () => { this.save(); UI.map(); });
    if (withPrologue) this.dialogue(STORY.prologue, intro); else intro();
  },
  dialogue(steps, done, opts) { UI.dialogue(steps || [], done, opts); },
  availableNodes() {
    const M = this.run.map;
    if (this.run.pos == null) return M.nodes.filter((n) => n.row === 0).map((n) => n.id);
    return M.nodes[this.run.pos].next.slice();
  },
  genMap(act) {
    const nodes = [];
    const ROWS = 7; // rows 0..6 then boss row 7
    const rows = [];
    for (let r = 0; r < ROWS; r++) {
      const lanes = shuffle([0, 1, 2, 3]).slice(0, r === 0 ? 3 : randi(2, 4)).sort();
      rows.push(lanes.map((lane) => { const n = { id: nodes.length, row: r, lane, type: 'battle', next: [] }; nodes.push(n); return n; }));
    }
    const boss = { id: nodes.length, row: ROWS, lane: 1.5, type: 'boss', next: [] }; nodes.push(boss);
    for (let r = 0; r < ROWS - 1; r++) {
      const A = rows[r], B = rows[r + 1];
      for (const n of A) {
        const sorted = B.slice().sort((x, y) => Math.abs(x.lane - n.lane) - Math.abs(y.lane - n.lane));
        n.next.push(sorted[0].id);
        if (sorted[1] && Math.abs(sorted[1].lane - n.lane) <= 1 && Math.random() < 0.55) n.next.push(sorted[1].id);
      }
      for (const m of B) if (!A.some((n) => n.next.includes(m.id))) { const near = A.slice().sort((x, y) => Math.abs(x.lane - m.lane) - Math.abs(y.lane - m.lane))[0]; near.next.push(m.id); }
    }
    for (const n of rows[ROWS - 1]) n.next.push(boss.id);
    // node types
    for (const n of nodes) {
      if (n.type === 'boss') continue;
      if (n.row === 0) { n.type = 'battle'; continue; }
      if (n.row === ROWS - 1) { n.type = 'haven'; continue; }
      const w = [['battle', 42], ['event', 26], ['elite', n.row >= 2 ? 14 : 0], ['market', n.row >= 2 ? 10 : 0], ['haven', n.row >= 3 ? 7 : 0]];
      let t = Math.random() * w.reduce((a, b) => a + b[1], 0);
      for (const [k, v] of w) { if ((t -= v) <= 0) { n.type = k; break; } }
    }
    // guarantee at least one market and one elite reachable somewhere in rows 2..5
    const mid = nodes.filter((n) => n.row >= 2 && n.row <= 5);
    if (!mid.some((n) => n.type === 'market')) { const b = mid.filter((n) => n.type === 'battle'); pick(b.length ? b : mid).type = 'market'; }
    if (!mid.some((n) => n.type === 'elite')) { const b = mid.filter((n) => n.type === 'battle'); if (b.length) pick(b).type = 'elite'; }
    for (const n of nodes) if (n.next.length) n.next = [...new Set(n.next)];
    return { nodes };
  },
  enterNode(id) {
    const run = this.run, n = run.map.nodes[id];
    run.pos = id; run.path.push(id);
    const after = () => this.afterNode(n);
    const faction = STORY.acts[run.act - 1].enemyFaction;
    switch (n.type) {
      case 'battle': case 'elite': this.battle({ act: run.act, row: n.row, kind: n.type, faction }); break;
      case 'boss': this.dialogue(STORY.acts[run.act - 1].preBoss, () => this.battle({ act: run.act, row: 7, kind: 'boss', faction }), { music: 'urgent' }); break;
      case 'event': {
        const pool = EVENTS.filter((e) => e.acts.includes(run.act) && !run.eventsSeen.includes(e.id));
        const ev = pick(pool.length ? pool : EVENTS.filter((e) => e.acts.includes(run.act)));
        run.eventsSeen.push(ev.id);
        UI.event(ev, after);
        break;
      }
      case 'market': UI.market(after); break;
      case 'haven': UI.haven(after); break;
    }
  },
  afterNode(n) {
    const run = this.run;
    if (!run || !P) return;
    run.nodesDone++;
    this.save();
    if (!run.midShown && run.nodesDone >= 3) { run.midShown = true; return this.dialogue(STORY.acts[run.act - 1].midpoint, () => { this.save(); UI.map(); }); }
    if ((n.type === 'battle' || n.type === 'elite') && Math.random() < 0.5) {
      const pool = (BANTER[run.act] || []).map((s, i) => i).filter((i) => !run.banterSeen.includes(run.act + ':' + i));
      if (pool.length) { const i = pick(pool); run.banterSeen.push(run.act + ':' + i); return this.dialogue(BANTER[run.act][i], () => UI.map()); }
    }
    UI.map();
  },

  // ---------------- Battles ----------------
  battle(cfg) {
    this.state = 'play'; UI.hideAll();
    Audio2.playMusic(cfg.kind === 'boss' || cfg.kind === 'elite' ? 'urgent' : pick(['combat', 'combat2']));
    startBattle(cfg);
    if (cfg.kind === 'boss') { const A = STORY.acts[cfg.act - 1]; if (C.bossRef) { C.bossRef.name = A.boss.name; C.bossRef.sub = A.boss.title; } }
    $('pausebtn').style.display = 'block';
  },
  onBattleWon() {
    if (this.state !== 'play') return;
    this.state = 'reward';
    $('pausebtn').style.display = 'none';
    const b = C.battle, run = this.run;
    C.battle = null;
    if (P.S.flags.interest) { const g = Math.min(40, Math.round(P.salt * 0.1)); if (g > 0) { P.salt += g; UI.toast('Guild interest +◆' + g, '#ffd36a'); } }
    if (P.S.flags.resolveeach) P.resolveUsed = false;
    const earned = P.salt - b.salt0;
    const flushLevels = (cb) => this.flushLevels(cb);
    if (b.kind === 'boss') {
      Audio2.play('victory', 0.8);
      if (run.act === 1) { if (!Codex.data.unlocked.wraith) { Codex.data.unlocked.wraith = 1; Codex.save(); UI.toast('New hull unlocked: Foldwright Wraith', '#6ff0ff'); } }
      Codex.data.bestAct = Math.max(Codex.data.bestAct || 0, run.act + (run.act === 3 ? 1 : 0)); Codex.save();
      return flushLevels(() => this.dialogue(STORY.acts[run.act - 1].postBoss, () => {
        P.heal(Math.round(P.S.maxHp * 0.5));
        UI.draft('Spoils of ' + STORY.acts[run.act - 1].boss.name, 'A relic from the wreck. Hull repaired 50%.', Player.draft(P, 3, 'epic'), () => {
          if (run.act === 3) return this.finale();
          run.act++; this.startAct(false);
        }, { skipSalt: 40 });
      }));
    }
    flushLevels(() => {
      if (b.kind === 'elite') {
        const ups = Player.draft(P, 3, 'rare');
        UI.draft('Elite Destroyed', `Salvage recovered: ◆ ${earned}. Claim a rare prize.`, ups, () => this.afterNode(run.map.nodes[run.pos]), { skipSalt: 25 });
      } else {
        UI.draft('Battle Won', `◆ ${earned} Veyl-salt salvaged. ${b.kills} ships destroyed.`, Player.draft(P, 3), () => this.afterNode(run.map.nodes[run.pos]), { skipSalt: 12 });
      }
    });
  },
  flushLevels(cb) {
    if (this.pendingLevels <= 0) return cb();
    this.pendingLevels--;
    UI.draft('Level ' + (P.level - this.pendingLevels), 'Your instincts sharpen. Choose one.', Player.draft(P, 3), () => this.flushLevels(cb), { skipSalt: 8 });
  },
  levelUpDuringPlay() {
    if (this.pendingLevels <= 0) return;
    this.pendingLevels--;
    this.state = 'draft';
    Audio2.play('power', 0.6);
    UI.draft('Level ' + (P.level - this.pendingLevels), 'Your instincts sharpen. Choose one.', Player.draft(P, 3), () => {
      if (this.pendingLevels > 0) return this.levelUpDuringPlay();
      this.state = 'play'; UI.hideAll();
    }, { skipSalt: 8, rerollCost: 15 });
    this.state = 'draft';
  },
  onDeath() {
    if (this.state !== 'play') return;
    this.state = 'dead'; $('pausebtn').style.display = 'none';
    boom(P.x, P.y, 120); C.shake = 16;
    Audio2.play('boom', 0.9, 0.6, 0);
    Codex.data.bestAct = Math.max(Codex.data.bestAct || 0, this.run.act); Codex.save();
    this.clearSave();
    setTimeout(() => {
      C.battle = null;
      this.dialogue(pick(STORY.defeat), () => {
        const run = this.run;
        UI.panel(`<h2 style="margin-top:20%">The Thread Is Cut</h2><div class="sub">Act ${run.act} · Level ${P.level} · ${P.kills} ships destroyed · ${Object.values(P.ups).reduce((a, b) => a + b, 0)} upgrades · ${P.convActive.length} convergences</div>
          <div class="list">${P.convActive.map((c) => `<div class="li active">★ ${esc(CONVERGENCES.find((x) => x.id === c).name)}</div>`).join('')}</div>
          <div class="row"><button class="btn primary" id="go-again">Rise Again</button><button class="btn" id="go-title">Title</button></div>`, () => {
          $('go-again').onclick = () => UI.hullSelect();
          $('go-title').onclick = () => UI.title();
        });
        this.run = null;
      }, { music: 'transmission' });
    }, 1400);
  },
  finale() {
    this.state = 'dialogue';
    this.dialogue(STORY.finale, null, { music: 'title', onEnding: () => this.chooseEnding() });
  },
  chooseEnding() {
    const E = STORY.endings, flags = P.storyFlags;
    const opts = Object.entries(E).map(([k, e]) => {
      const ok = !e.req || e.req.some((f) => flags[f]);
      return `<button class="card" data-k="${k}" ${ok ? '' : 'disabled style="opacity:.4"'} style="--c:${k === 'burn' ? '#f0b35a' : k === 'throne' ? '#ff5a4a' : '#9dff7a'}"><div class="nm">${esc(e.choiceText || e.name)}</div>${ok ? '' : '<div class="hint">You have not earned the trust this path requires.</div>'}</button>`;
    }).join('');
    UI.panel(`<h2 style="margin-top:8%">Choose</h2><div class="sub">The Lattice waits for an answer that will outlive you.</div><div class="cards">${opts}</div>`, (p) => {
      for (const b of p.querySelectorAll('.card')) b.onclick = () => {
        if (b.disabled) return;
        const k = b.dataset.k, e = E[k];
        Codex.discover('ending', k); Codex.data.wins = (Codex.data.wins || 0) + 1; Codex.save();
        this.clearSave();
        this.dialogue(e.epilogue, () => {
          UI.panel(`<h2 style="margin-top:22%">${esc(e.name)}</h2><div class="sub">Victory · Level ${P.level} · ${P.kills} ships · ${P.convActive.length} convergences</div><div class="row"><button class="btn primary" id="end-t">Return to Title</button></div>`, () => { $('end-t').onclick = () => { this.run = null; UI.title(); }; });
        }, { music: 'pulse' });
      };
    });
  },

  // ---------------- Events ----------------
  applyFx(fx, done) {
    const q = [];
    if (fx.salt) { P.salt = Math.max(0, P.salt + fx.salt); UI.toast((fx.salt > 0 ? '+' : '') + fx.salt + ' Veyl-salt', '#ffd36a'); }
    if (fx.maxHp) { P.base.maxHp = Math.max(20, P.base.maxHp + fx.maxHp); Player.recompute(P); if (fx.maxHp > 0) P.heal(fx.maxHp); UI.toast((fx.maxHp > 0 ? '+' : '') + fx.maxHp + ' max hull', '#e8b35a'); }
    if (fx.hp) { P.hp = Math.max(1, Math.min(P.S.maxHp, P.hp + fx.hp)); UI.toast((fx.hp > 0 ? '+' : '') + fx.hp + ' hull', fx.hp > 0 ? '#8dff9a' : '#ff5a4a'); }
    if (fx.healPct) P.heal(Math.round(P.S.maxHp * fx.healPct));
    if (fx.flag) P.storyFlags[fx.flag] = 1;
    if (fx.curse && !P.curses.includes(fx.curse)) { P.curses.push(fx.curse); Player.recompute(P); UI.toast('Cursed: ' + fx.curse, '#ff5a4a'); }
    if (fx.removeUpgrade) { const lost = Player.removeRandom(P); if (lost) UI.toast('Lost: ' + lost, '#ff5a4a'); }
    if (fx.core) for (let i = 0; i < fx.core; i++) gainCore();
    if (fx.infuse) { const id = fx.infuse + '_infuse'; if (UPG[id] && (P.ups[id] || 0) < UPG[id].max) { Player.grant(P, id); UI.toast(UPG[id].name, ELEMENTS[fx.infuse].color); } }
    if (fx.upgrade) { const u = Player.draft(P, 1, null, fx.upgrade)[0] || Player.draft(P, 1)[0]; if (u) { Player.grant(P, u.id); UI.toast('Gained: ' + u.name, '#ffd36a'); } }
    if (fx.aux) { const opts = Object.keys(AUX).filter((a) => !P.aux.includes(a)); if (P.aux.length < 3 && opts.length) { const a = pick(opts); Player.grant(P, 'aux_' + a); UI.toast('Auxiliary: ' + AUX[a].name, '#9fc4ff'); } else { P.salt += 40; UI.toast('Auxiliary bays full: +40 Veyl-salt', '#ffd36a'); } }
    if (fx.upgradeChoice) q.push((cb) => { const ups = Player.draft(P, 3, null, fx.upgradeChoice); if (ups.length < 3) ups.push(...Player.draft(P, 3 - ups.length, fx.upgradeChoice).filter((u) => !ups.includes(u))); UI.draft('A Rare Gift', 'Choose one.', ups, cb, { reroll: false, skipSalt: 20, regen: null }); });
    if (fx.weaponSwap) q.push((cb) => UI.weaponChoice(cb));
    if (fx.fight === 'elite') q.push(() => { const run = this.run; this.battle({ act: run.act, row: run.map.nodes[run.pos].row, kind: 'elite', faction: STORY.acts[run.act - 1].enemyFaction }); });
    const runQ = () => { const f = q.shift(); if (!f) return done(); f(runQ); };
    runQ();
  },
  makeStock() {
    const items = [];
    const ups = Player.draft(P, 4);
    const price = { common: 45, rare: 80, epic: 140, legendary: 230 };
    for (const u of ups) items.push({ kind: 'up', id: u.id, price: price[u.rarity] + randi(-5, 10) });
    items.push({ kind: 'repair', name: 'Hull Repair', desc: 'Repair 30% of your hull.', price: 35 });
    items.push({ kind: 'core', name: 'Power Core', desc: 'Primary weapon +1 level.', price: 60 });
    if (Math.random() < 0.5) items.push({ kind: 'weapon', name: 'Black-Market Armament', desc: 'Choose a new primary weapon from three.', price: 70 });
    if (P.curses.length) items.push({ kind: 'cleanse', name: 'Choir Absolution', desc: 'Remove all curses.', price: 90 });
    return items;
  },
  setWeapon(w) { P.weapon = w; Codex.discover('weapon', w); Player.recompute(P); },

  // ---------------- Save / load ----------------
  serialize() {
    if (!this.run || !P) return null;
    return { v: 1, run: this.run, p: { hullId: P.hullId, weapon: P.weapon, wlevel: P.wlevel, aux: P.aux, upOrder: P.upOrder, hp: P.hp, salt: P.salt, xp: P.xp, level: P.level, xpNext: P.xpNext, kills: P.kills, curses: P.curses, storyFlags: P.storyFlags, overchargeBonus: P.overchargeBonus, lastWordUses: P.lastWordUses } };
  },
  save() { const d = this.serialize(); if (d) { store.set('vf_run', d); this.hotData = d; } },
  hasSave() { return !!(store.get('vf_run', null) || this.hotData); },
  clearSave() { store.del('vf_run'); this.hotData = null; },
  load() {
    const d = store.get('vf_run', null) || this.hotData;
    if (!d || !HULLS[d.p.hullId]) return false;
    P = Player.create(d.p.hullId);
    const s = d.p;
    Object.assign(P, { weapon: s.weapon, wlevel: s.wlevel, salt: s.salt, xp: s.xp, level: s.level, xpNext: s.xpNext, kills: s.kills, curses: s.curses || [], storyFlags: s.storyFlags || {}, overchargeBonus: s.overchargeBonus || 0, lastWordUses: s.lastWordUses || 0 });
    P.upOrder = (s.upOrder || []).filter((id) => UPG[id]);
    P.ups = {}; for (const id of P.upOrder) P.ups[id] = (P.ups[id] || 0) + 1;
    P.aux = s.aux || [];
    Player.rebuildBase(P);
    P.hp = Math.min(s.hp, P.S.maxHp);
    this.run = d.run;
    return true;
  },
};

// ---------------- Loop ----------------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, (now - lastT) / 1000); lastT = now;
  try {
    if (Game.state === 'play') {
      if (Game.pendingLevels > 0 && !C.done) Game.levelUpDuringPlay();
      else { for (let i = 0, n = window.__speed || 1; i < n && Game.state === 'play' && C.battle; i++) stepCombat(dt); }
      if (C.battle || Game.state === 'play') drawCombat(dt);
      else drawScene(dt, Game.run ? Game.run.act : 0);
    } else if ((Game.state === 'draft' || Game.state === 'pause') && C.battle) {
      drawCombat(0);
    } else if (Game.state === 'dead') {
      drawCombat(dt * 0.3);
      for (const f of C.fx) f.t -= dt;
    } else {
      const act = Game.run ? Game.run.act : 0;
      const menu = Game.state === 'title' || Game.state === 'boot';
      drawScene(dt, act, { ships: menu, px: menu ? W * 0.72 : W * 0.8, py: menu ? H * 0.24 : H * 0.16, planetSize: menu ? 620 : 420 });
    }
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}

// ---------------- Boot ----------------
function boot(hot) {
  if (hot && hot.run) Game.hotData = hot;
  fitCanvas();
  $('b-new').onclick = () => { Audio2.init(); Audio2.play('click', 0.5); UI.hullSelect(); };
  $('b-cont').onclick = () => { Audio2.init(); if (Game.load()) UI.map(); else UI.title(); };
  $('b-codex').onclick = () => { Audio2.init(); UI.codex(); };
  $('b-settings').onclick = () => { Audio2.init(); UI.panel(`<h2 style="margin-top:20%">Settings</h2><div class="list">${UI.settingsHTML()}</div><div class="row"><button class="btn primary" id="st-back">Back</button></div>`, () => { UI.bindSettings(); $('st-back').onclick = () => UI.title(); }); };
  $('pausebtn').onclick = () => UI.togglePause();
  document.addEventListener('pointerdown', () => { Audio2.init(); if (Audio2.ctx && Audio2.ctx.state === 'suspended') Audio2.ctx.resume(); if (Audio2.music && Audio2.music.paused && Audio2.musicName) Audio2.music.play().catch(() => {}); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'play') UI.togglePause(); });
  window.claude?.hot?.snapshot?.(() => Game.serialize() || {});
  Sprites.load().then(() => { UI.title(); });
  UI.title();
  requestAnimationFrame(frame);
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
