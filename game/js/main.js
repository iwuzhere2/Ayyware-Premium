// MAIN: run flow, star map, saving, game loop.
function flyRoad(from, id) { const k = from && from.roads && from.roads[id], run = Game.run; if (k === 'seam') { P.salt += 12 * run.act; UI.toast('Salt seam +◆' + 12 * run.act, '#ffd36a'); } if (k === 'scour') { P.hp = Math.max(1, P.hp - 6); UI.toast('Scouring wind: -6 hull', '#ff5a4a'); } if (k === 'watched' && run.hunter) { run.hunter.near = 1; if (!run.hunter.awake) run.hunter.awake = true; UI.toast('You were seen', '#ff5a4a'); } }
const Game = {
  state: 'boot', run: null, flags: {}, pendingLevels: 0,

  // ---------------- Run lifecycle ----------------
  newRun(hullId) {
    Audio2.init();
    P = Player.create(hullId);
    Codex.discover('weapon', P.weapon);
    this.run = { act: 1, map: null, path: [], pos: null, nodesDone: 0, midShown: false, banterSeen: [], eventsSeen: [], stock: null, diff: store.get('vf_diff', 1), totalNodes: 0, folds: 1, keys: 0, hunter: { node: null, awake: false, hp: 1 }, capsMet: [] };
    this.pendingLevels = 0;
    this.startAct(true);
  },
  startAct(withPrologue) {
    const run = this.run; startCampaign(run);
    run.condition = run.act === 1 ? pick(CONDITIONS.slice(0, 4)) : pick(CONDITIONS.slice(1).filter((c) => !run.condition || c.id !== run.condition.id));
    if (run.act > 1) { run.folds = (run.folds || 0) + 1; if (run.hunter) { Object.assign(run.hunter, { awake: false, node: null, reach: [], near: 0 }); } }
    run.map = this.genMap(run.act); run.path = []; run.pos = null; run.nodesDone = 0; run.midShown = false;
    P.resolveUsed = false; SX('play', 'act');
    const A = STORY.acts[run.act - 1];
    const intro = () => this.dialogue(A.intro, () => { this.save(); UI.map(); });
    if (withPrologue) this.dialogue(STORY.prologue, intro); else intro();
  },
  dialogue(steps, done, opts) { UI.dialogue(steps || [], done, opts); },
  availableNodes() {
    const M = this.run.map;
    if (this.run.pos == null) return M.nodes.filter((n) => n.row === 0).map((n) => n.id);
    return M.nodes[this.run.pos].links.filter((i) => !burnt(M.nodes[i]));
  },
  genMap(act) { return genActMap(act); },
  // A Fold reaches any open place up to two rows away that your roads do not.
  canFold(id) {
    const run = this.run; if (!run || !(run.folds > 0) || run.pos == null) return false;
    const n = run.map.nodes[id], at = run.map.nodes[run.pos];
    return n.id !== at.id && !n.done && Math.abs(n.k - at.k) <= 2 && n.k >= at.k && n.type !== 'boss' && !burnt(n) && !at.links.includes(id);
  },
  enterNode(id, fold) {
    const run = this.run, n = run.map.nodes[id];
    if (fold) { if (!this.canFold(id)) return; run.folds--; Audio2.play('warp', 0.7); }
    else if (!this.availableNodes().includes(id)) return;
    if (n.veiled) { n.veiled = false; const pay = cond('eclipse') ? 25 : 15; P.salt += pay; UI.toast('Unknown signal: ' + PLACES[n.type].name + ' · +◆' + pay, '#c79bff'); }
    if (!fold && run.pos != null) flyRoad(run.map.nodes[run.pos], id);
    run.pos = id; run.path.push(id); if (n.cap && !run.capsMet.includes(n.cap)) run.capsMet.push(n.cap);
    if (run.hunter && run.hunter.awake && run.hunter.node === id) { run.hunter.node = null; return hunterFight(n); }
    if (n.done) return this.afterNode(n, true); // ground you already hold: only the day is spent
    const after = () => this.afterNode(n);
    const faction = STORY.acts[run.act - 1].enemyFaction;
    switch (n.type) {
      case 'boss': this.dialogue(STORY.acts[run.act - 1].preBoss, () => this.battle({ act: run.act, row: MAP_ROWS, kind: 'boss', faction }), { music: 'urgent' }); break;
      case 'event': {
        const pool = EVENTS.filter((e) => e.acts.includes(run.act) && !run.eventsSeen.includes(e.id));
        const ev = pick(pool.length ? pool : EVENTS.filter((e) => e.acts.includes(run.act)));
        run.eventsSeen.push(ev.id);
        UI.event(ev, after);
        break;
      }
      case 'market': UI.market(after); break;
      case 'haven': UI.haven(after); break;
      default: enterPlace(n, after);
    }
  },
  // travel: passed through a cleared place. again: a rearguard or an ambush, fought where you stand; no second day for it.
  afterNode(n, travel, again) {
    const run = this.run;
    if (!run || !P) return;
    if (!travel) { run.nodesDone++; run.totalNodes = (run.totalNodes || 0) + 1; n.done = true; }
    const caught = again ? null : passDay(); this.save();
    if (caught === 'rearguard') return this.dialogue([{ who: 'corran', text: pick(['They are on us. The whole southern sky is ships.', 'Too slow, little one. The fleet is here.']) }, { who: 'seren', text: 'Then we make them pay for the road.' }], () => this.battle({ act: run.act, row: n.row, kind: 'battle', faction: 'throne', stage: 'rearguard', place: 'rearguard', again: 1 }), { music: 'urgent' });
    if (caught === 'hunter') { run.hunter.node = null; UI.toast('She has found you', '#ff5a4a'); return hunterFight(n, 1); }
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
    Audio2.playMusic(cfg.kind === 'boss' || cfg.kind === 'elite' || cfg.kind === 'bounty' ? 'urgent' : pick(['combat', 'combat2']));
    startBattle(cfg);
    $('pausebtn').style.display = 'block'; if ($('surgebtn')) $('surgebtn').style.display = '';
    document.body.classList.add('playing');
  },
  onBattleWon() {
    if (this.state !== 'play') return;
    this.state = 'reward'; document.body.classList.remove('playing');
    $('pausebtn').style.display = 'none';
    const b = C.battle, run = this.run, g = gradeOf(b);
    C.battle = null;
    if (P.S.flags.interest) { const g = Math.min(40, Math.round(P.salt * 0.1)); if (g > 0) { P.salt += g; UI.toast('Guild interest +◆' + g, '#ffd36a'); } }
    if (P.S.flags.resolveeach) P.resolveUsed = false;
    let mended = 0; const D = DIFFS.indexOf(diff()), mend = (b.kind === 'boss' ? 0 : [0.16, run.act === 1 ? 0.13 : 0.1, 0][D] || 0) * GRADES[g.i][3]; // the crew patches what it can between fights
    if (mend && P.hp < P.S.maxHp) { const h0 = P.hp; P.heal(P.S.maxHp * mend); if (P.hp - h0 >= 1) mended = Math.round(P.hp - h0); }
    const bonus = [22, 12, 5, 0][g.i] * run.act, dug = b.deep ? Math.round((P.salt - b.salt0) * 0.35 * b.deep) : 0; P.salt += bonus + dug; const pay = [bonus && '◆ ' + bonus + ' for the flying', dug && '◆ ' + dug + ' from the deep', mended && 'Crew repairs ' + mended + ' hull'].filter(Boolean).join('. ') || 'No bonus this time.';
    const earned = P.salt - b.salt0;
    const kept = oathState(b) === 'kept'; if (b.oath) SX('play', kept ? 'oath_kept' : 'oath_broken'); if (b.oath && !kept) UI.toast(OATHS[b.oath].name + ' broken', '#a08a80');
    const finish = () => { const nd = run.map.nodes[run.pos], end = () => { if (b.hold) razed(nd); const go = () => this.afterNode(nd, !!b.again, b.again); b.deep ? deeper(b.deep, go) : go(); }, deeper = (n, cb) => UI.draft('From the Deep', n > 1 ? 'The last captain kept the best of it.' : 'The captain\u2019s own hold, prised open.', Player.draft(P, 3, n > 1 ? 'epic' : 'rare'), cb, { skipSalt: 20 }); if (cond('ironlaw') && b.kind === 'elite' && b.stage !== 'hunter') { run.keys = (run.keys || 0) + 1; UI.toast('Vault Key taken from the wreck', '#ffe08a'); } if (!kept) return end(); P.salt += 35; UI.draft('Oath Kept', OATHS[b.oath].name + '. ◆ 35, and something for your honour.', Player.draft(P, 3, 'rare'), end, { skipSalt: 20 }); };
    const flushLevels = (cb) => UI.tally(b, g, pay, () => this.flushLevels(cb));
    if (b.kind === 'boss') {
      Audio2.play('victory', 0.8);
      if (run.act === 1) { if (!Codex.data.unlocked.wraith) { Codex.data.unlocked.wraith = 1; Codex.save(); UI.toast('New hull unlocked: Foldwright Wraith', '#6ff0ff'); } }
      Codex.data.bestAct = Math.max(Codex.data.bestAct || 0, run.act + (run.act === 3 ? 1 : 0)); Codex.save();
      return flushLevels(() => this.dialogue(STORY.acts[run.act - 1].postBoss, () => {
        P.heal(Math.round(P.S.maxHp * 0.4)); run.totalNodes = (run.totalNodes || 0) + 1;
        UI.draft('Spoils of ' + STORY.acts[run.act - 1].boss.name, 'A relic from the wreck. Hull repaired 40%.', Player.draft(P, 3, 'epic'), () => {
          if (run.act === 3) return this.finale();
          run.act++; this.startAct(false);
        }, { skipSalt: 40 });
      }));
    }
    flushLevels(() => {
      if (stageReward(b, earned, finish)) return;
      if (b.kind === 'elite') {
        const ups = withTrophy(b.cap, Player.draft(P, 3, 'rare'));
        UI.draft('Elite Destroyed', `Salvage recovered: ◆ ${earned}. Claim a rare prize.`, ups, finish, { skipSalt: 25 });
      } else {
        UI.draft('Battle Won', `◆ ${earned} Veyl-salt salvaged. ${b.kills} ships destroyed.`, Player.draft(P, 3), finish, { skipSalt: 12 });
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
    this.state = 'dead'; document.body.classList.remove('playing'); $('pausebtn').style.display = 'none';
    boom(P.x, P.y, 120); C.shake = 16; fxEv('playerDead', { x: P.x, y: P.y });
    SX('play', 'defeat');
    Codex.data.bestAct = Math.max(Codex.data.bestAct || 0, this.run.act); Codex.save();
    this.clearSave();
    setTimeout(() => {
      C.battle = null;
      this.dialogue(pick(STORY.defeat), () => {
        const run = this.run;
        UI.panel(`<h2 style="margin-top:20%">The Thread Is Cut</h2><div class="sub">Act ${run.act} · Level ${P.level} · ${P.kills} ships destroyed · ${Object.values(P.ups).reduce((a, b) => a + b, 0)} upgrades · ${P.convActive.length} convergences</div>
          <div class="list">${P.convActive.map((c) => `<div class="li active">★ ${esc(CONVERGENCES.find((x) => x.id === c).name)}</div>`).join('')}</div>
          <div class="row"><button class="btn primary" id="go-again">Rise Again</button><button class="btn" id="go-title">Title</button></div>`, () => {
          $('go-again').onclick = () => { Game.state = 'title'; UI.hullSelect(); };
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
    if (fx.maxHp) { const nb = Math.max(20, P.base.maxHp + fx.maxHp); P.maxHpBonus = (P.maxHpBonus || 0) + (nb - P.base.maxHp); P.base.maxHp = nb; Player.recompute(P); if (fx.maxHp > 0) P.heal(fx.maxHp); UI.toast((fx.maxHp > 0 ? '+' : '') + fx.maxHp + ' max hull', '#e8b35a'); }
    if (fx.hp) { P.hp = Math.max(1, Math.min(P.S.maxHp, P.hp + fx.hp)); UI.toast((fx.hp > 0 ? '+' : '') + fx.hp + ' hull', fx.hp > 0 ? '#8dff9a' : '#ff5a4a'); }
    if (fx.healPct) P.heal(Math.round(P.S.maxHp * fx.healPct));
    if (fx.flag) P.storyFlags[fx.flag] = 1;
    if (fx.curse && !P.curses.includes(fx.curse)) { P.curses.push(fx.curse); Player.recompute(P); UI.toast('Cursed: ' + fx.curse, '#ff5a4a'); }
    if (fx.removeUpgrade) { const lost = Player.removeRandom(P); if (lost) UI.toast('Lost: ' + lost, '#ff5a4a'); }
    if (fx.core) for (let i = 0; i < fx.core; i++) gainCore();
    if (fx.infuse) { const id = fx.infuse + '_infuse'; if (UPG[id] && (P.ups[id] || 0) < UPG[id].max) { Player.grant(P, id); UI.toast(UPG[id].name, ELEMENTS[fx.infuse].color); } else { const u = Player.draft(P, 1)[0]; if (u) { Player.grant(P, u.id); UI.toast('Gained: ' + u.name, '#ffd36a'); } else { P.salt += 40; UI.toast('+40 Veyl-salt', '#ffd36a'); } } }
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
    const inf = 1 + 0.45 * (this.run.act - 1); // the war makes everything dearer
    const price = { common: 50 * inf, rare: 90 * inf, epic: 160 * inf, legendary: 280 * inf };
    for (const u of ups) items.push({ kind: 'up', id: u.id, price: Math.round(price[u.rarity] + randi(-5, 10)) });
    items.push({ kind: 'repair', name: 'Hull Repair', desc: 'Repair 30% of your hull.', price: Math.round(40 * inf) });
    items.push({ kind: 'core', name: 'Power Core', desc: 'Primary weapon +1 level.', price: Math.round(70 * inf) });
    if (Math.random() < 0.5) items.push({ kind: 'weapon', name: 'Black-Market Armament', desc: 'Choose a new primary weapon from three.', price: Math.round(80 * inf) });
    if (P.curses.length) items.push({ kind: 'cleanse', name: 'Choir Absolution', desc: 'Remove all curses.', price: 90 });
    return items;
  },
  setWeapon(w) { P.weapon = w; Codex.discover('weapon', w); Player.recompute(P); },

  // ---------------- Save / load ----------------
  serialize() {
    if (!this.run || !P) return null;
    return { v: 1, run: this.run, p: { hullId: P.hullId, weapon: P.weapon, wlevel: P.wlevel, aux: P.aux, upOrder: P.upOrder, hp: P.hp, salt: P.salt, xp: P.xp, level: P.level, xpNext: P.xpNext, kills: P.kills, curses: P.curses, storyFlags: P.storyFlags, overchargeBonus: P.overchargeBonus, lastWordUses: P.lastWordUses, maxHpBonus: P.maxHpBonus || 0, resolveUsed: !!P.resolveUsed, surge: P.surge || 0, cores: P.cores || 0 } };
  },
  save() { const d = this.serialize(); if (d) { store.set('vf_run', d); this.hotData = d; } },
  hasSave() { return !!(store.get('vf_run', null) || this.hotData); },
  clearSave() { store.del('vf_run'); this.hotData = null; },
  load() {
    const d = store.get('vf_run', null) || this.hotData;
    if (!d || !HULLS[d.p.hullId]) return false;
    P = Player.create(d.p.hullId);
    const s = d.p;
    Object.assign(P, { weapon: s.weapon, wlevel: s.wlevel, salt: s.salt, xp: s.xp, level: s.level, xpNext: s.xpNext, kills: s.kills, curses: s.curses || [], storyFlags: s.storyFlags || {}, overchargeBonus: s.overchargeBonus || 0, lastWordUses: s.lastWordUses || 0, maxHpBonus: s.maxHpBonus || 0, resolveUsed: !!s.resolveUsed, surge: s.surge || 0, cores: s.cores || 0 });
    P.upOrder = (s.upOrder || []).filter((id) => UPG[id]);
    P.ups = {}; for (const id of P.upOrder) P.ups[id] = (P.ups[id] || 0) + 1;
    P.aux = s.aux || [];
    Player.rebuildBase(P);
    P.hp = Math.min(s.hp, P.S.maxHp);
    this.run = d.run;
    const M = this.run.map; if (!M || this.run.v !== RUN_V) { this.clearSave(); this.run = null; return false; } // map from an older build
    this.run.capsMet = this.run.capsMet || [];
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
      else if (C.hitstop > 0) C.hitstop -= dt;
      else { for (let i = 0, n = window.__speed || 1; i < n && Game.state === 'play' && C.battle; i++) stepCombat(dt); }
      if (C.battle || Game.state === 'play') drawCombat(C.hitstop > 0 ? 0 : dt);
      else drawScene(dt, Game.run ? Game.run.act : 0);
    } else if ((Game.state === 'draft' || Game.state === 'pause') && C.battle) {
      drawCombat(0);
    } else if (Game.state === 'dead') {
      drawCombat(dt * 0.3);
      for (const f of C.fx) f.t -= dt;
    } else {
      const act = Game.run ? Game.run.act : 0;
      const menu = Game.state === 'title' || Game.state === 'boot' || Game.state === 'hull';
      drawScene(dt, act, { ships: menu, dim: !menu });
    }
    present();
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
