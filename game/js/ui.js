// UI: DOM screens layered over the canvas.
const $ = (id) => document.getElementById(id);
const RARC = { common: 'var(--common)', rare: 'var(--rare)', epic: 'var(--epic)', legendary: 'var(--legendary)' };
const TAGC = Object.assign({ reaction: '#ffd36a', rapid: '#e6dcc6', precision: '#ffcf9a', hull: '#e8b35a', shield: '#7fe3ff', mobility: '#9fc4ff', utility: '#c9c2b2', pierce: '#e6dcc6', spread: '#e6dcc6', area: '#ffb38a', drone: '#9fc4ff', heavy: '#e6dcc6', split: '#bfe9ff', chain: '#ffe95a', homing: '#ff9b5a', control: '#b9a6ff', defense: '#7fe3ff', orbit: '#e8e2d0', aura: '#bfe9ff', beam: '#4fb8ff' }, Object.fromEntries(Object.entries(ELEMENTS).map(([k, v]) => [k, v.color])));
const NODE = PLACES;
const facePath = (f) => 'assets/portraits/face' + String(f).padStart(2, '0') + '.png';

const UI = {
  cur: null,
  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id);
    this.cur = id;
    $('pausebtn').style.display = id === null && Game.state === 'play' ? 'block' : 'none';
  },
  hideAll() { this.show(null); },
  toast(msg, color = '#e8b35a') {
    const d = document.createElement('div'); d.className = 'toast'; d.style.color = color; d.textContent = msg;
    $('toasts').appendChild(d); setTimeout(() => d.remove(), 2700);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  },
  banner(t, s) { $('bn-t').textContent = t; $('bn-s').textContent = s || ''; const b = $('banner'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  bossBanner(e) { this.banner(e.name, e.sub || ''); Audio2.play('warp', 0.7, 0.6); },
  bossPhase(e) { this.toast(e.name + ' — PHASE ' + e.phase, '#ff5a4a'); Audio2.play('boom', 0.6, 0.6); },

  // ---------------- Title / hull select ----------------
  title() {
    Game.state = 'title'; this.show('title'); Audio2.playMusic('title');
    $('tagline').textContent = STORY.tagline || '';
    $('b-cont').style.display = Game.hasSave() ? 'block' : 'none';
  },
  hullSelect() {
    this.show('hull');
    const box = $('hullcards'); box.innerHTML = '';
    let sel = store.get('vf_lasthull', 'kestrel');
    for (const [id, h] of Object.entries(HULLS)) {
      const locked = h.unlock && !Codex.data.unlocked[id];
      if (locked && sel === id) sel = 'kestrel';
      const b = document.createElement('button');
      b.className = 'hullcard' + (locked ? ' lock' : ''); b.dataset.id = id;
      const W0 = WEAPONS[h.weapon];
      b.innerHTML = `<canvas width="320" height="246"></canvas><div class="nm">${esc(h.name)}</div><div class="hs">${esc(h.house)} · Hull ${h.hp} · Speed ${Math.round(h.speed * 100)}%</div>
        <div class="ds" style="color:${ELEMENTS[W0.elem].color}">${esc(W0.name)} (${ELEMENTS[W0.elem].name})</div><div class="ds">${esc(locked ? 'Locked — ' + h.unlock : h.desc)}</div>`;
      b.onclick = () => { if (locked) return; sel = id; for (const c of box.children) c.classList.toggle('sel', c.dataset.id === id); Audio2.play('click', 0.4); };
      box.appendChild(b);
      const c = b.querySelector('canvas'), g = c.getContext('2d');
      const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 320, 246); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; swapCtx(g, () => drawPlayerShip(80, 62, 2.3, performance.now() / 1000, id, 1, true)); };
      draw(); b._draw = draw;
    }
    for (const c of box.children) c.classList.toggle('sel', c.dataset.id === sel);
    const anim = () => { if (this.cur !== 'hull') return; for (const c of box.children) c._draw(); requestAnimationFrame(anim); };
    anim();
    $('b-launch').onclick = () => { store.set('vf_lasthull', sel); Game.newRun(sel); };
    $('b-hullback').onclick = () => this.title();
  },

  // ---------------- Dialogue ----------------
  // Runs a list of steps; opts.onEnding handles {ending:true}; calls done() at the end.
  dialogue(steps, done, opts = {}) {
    const prevState = Game.state;
    Game.state = 'dialogue';
    this.show('dialogue');
    if (!opts.keepMusic) Audio2.playMusic(opts.music || 'transmission');
    const q = steps.slice();
    let typing = null, full = '', waiting = false;
    const flags = P ? P.storyFlags : Game.flags;
    const finish = () => { cleanup(); Game.state = prevState === 'dialogue' ? 'map' : prevState; if (done) done(); };
    const txt = $('dl-txt'), box = $('dl-box'), more = $('dl-more'), ch = $('dl-choices'), face = $('dl-face');
    const next = () => {
      if (typing) { clearInterval(typing); typing = null; txt.textContent = full; more.style.visibility = 'visible'; return; }
      if (waiting) return;
      while (q.length) {
        const s = q.shift();
        if (s.if && !flags[s.if]) continue;
        if (s.ifnot && flags[s.ifnot]) continue;
        if (s.set) { flags[s.set] = 1; continue; }
        if (s.ending) { cleanup(); if (opts.onEnding) opts.onEnding(); return; }
        if (s.choice) return showChoice(s.choice);
        if (s.who) return showLine(s);
      }
      finish();
    };
    const showLine = (s) => {
      const c = CAST[s.who] || CAST.narrator;
      ch.innerHTML = '';
      const narr = !c.face && c.face !== 0;
      box.style.setProperty('--pc', c.color);
      face.style.setProperty('--pc', c.color);
      if (!narr) { face.src = facePath(c.face); face.style.opacity = 1; face.classList.toggle('right', ['malvek', 'draegh', 'morvaine', 'castiel', 'lattice', 'hunter', 'deserter', 'defector', 'broker'].includes(s.who)); face.alt = c.name; }
      else face.style.opacity = 0;
      $('dl-who').textContent = c.name || ''; $('dl-title').textContent = c.title || '';
      txt.classList.toggle('narr', narr);
      full = s.text; txt.textContent = ''; more.style.visibility = 'hidden';
      let i = 0;
      typing = setInterval(() => { i += 2; txt.textContent = full.slice(0, i); if (i % 8 === 0) Audio2.play('blip', 0.05, 2.2, 0.03); if (i >= full.length) { clearInterval(typing); typing = null; more.style.visibility = 'visible'; } }, 16);
    };
    const showChoice = (opts2) => {
      waiting = true; more.style.visibility = 'hidden';
      ch.innerHTML = '';
      for (const o of opts2) {
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = o.text;
        b.onclick = (ev) => { ev.stopPropagation(); Audio2.play('click', 0.5); if (o.set) flags[o.set] = 1; waiting = false; ch.innerHTML = ''; q.unshift(...(o.next || [])); next(); };
        ch.appendChild(b);
      }
    };
    const onClick = () => next();
    const onKey = (e) => { if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); next(); } };
    const skip = (ev) => { ev.stopPropagation(); if (typing) { clearInterval(typing); typing = null; }
      // fast-forward to the next choice or ending, applying silent flags
      while (q.length) { const s = q[0]; if (s.choice || s.ending) break; q.shift(); if (s.set && (!s.if || flags[s.if])) flags[s.set] = 1; }
      waiting = false; next(); };
    const cleanup = () => { if (typing) clearInterval(typing); $('dialogue').removeEventListener('click', onClick); removeEventListener('keydown', onKey); $('dl-skip').onclick = null; };
    $('dialogue').addEventListener('click', onClick);
    addEventListener('keydown', onKey);
    $('dl-skip').onclick = skip;
    next();
  },

  // ---------------- Map ----------------
  map() {
    Game.state = 'map'; this.show('map'); Audio2.playMusic('sector');
    const run = Game.run, A = STORY.acts[run.act - 1];
    $('m-act').textContent = 'Act ' + ['I', 'II', 'III'][run.act - 1] + ' · ' + A.name;
    $('m-sub').textContent = A.subtitle || '';
    const hf = P.hp / P.S.maxHp;
    $('m-hull').innerHTML = `<i class="hb"><i style="width:${Math.round(hf * 100)}%;background:${hf < 0.3 ? '#ff4a3a' : '#e8b35a'}"></i></i>${Math.ceil(P.hp)}/${P.S.maxHp}`;
    $('m-salt').textContent = '◆ ' + P.salt + (run.keys ? '   ⚿ ' + run.keys : '');
    $('m-lv').textContent = 'LV ' + P.level;
    $('b-build').onclick = () => this.build(() => this.map());
    const svg = $('mapsvg'); const M = run.map;
    const avail = Game.availableNodes();
    const top = 70, step = 82, VH = top + MAP_ROWS * step + 60;
    svg.setAttribute('viewBox', `0 0 540 ${VH}`);
    const pos = (n) => ({ x: 78 + n.lane * 128 + (n.jx || 0), y: VH - 50 - n.row * step + (n.jy || 0) - (n.type === 'boss' ? 20 : 0) });
    let h = '<defs><clipPath id="cp"><circle r="1"/></clipPath><radialGradient id="shade" cx=".35" cy=".35" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient></defs>';
    for (const n of M.nodes) for (const t of n.next) {
      const a = pos(n), b = pos(M.nodes[t]); const used = run.path.includes(n.id) && run.path.includes(t);
      const open = run.pos === n.id || (run.pos == null && false);
      const my = (a.y + b.y) / 2;
      h += `<path d="M${a.x},${a.y} C${a.x},${my} ${b.x},${my} ${b.x},${b.y}" fill="none" stroke="${used ? '#e8b35a' : open ? 'rgba(241,230,207,.7)' : 'rgba(232,179,90,.22)'}" stroke-width="${used ? 3 : 2}" stroke-dasharray="${used ? '' : '2 7'}" stroke-linecap="round"/>`;
    }
    for (const n of M.nodes) {
      const p = pos(n), T = NODE[n.type], isAv = avail.includes(n.id), done = run.path.includes(n.id), here = run.pos === n.id;
      const r = n.type === 'boss' ? 38 : 22;
      const planet = n.type === 'boss' ? BOSS_PLANET[run.act] : T.planet;
      const op = isAv || here ? 1 : done ? 0.55 : n.row < (run.pos == null ? 0 : M.nodes[run.pos].row) ? 0.3 : 0.8;
      h += `<g class="node${isAv ? ' avail' : ''}${here ? ' here' : ''}" data-id="${n.id}" transform="translate(${p.x},${p.y})" opacity="${op}" role="button" tabindex="0" aria-label="${T.name}">
        ${isAv ? `<circle class="ring" r="${r + 9}" fill="none" stroke="${T.color}" stroke-width="2"/>` : ''}
        <circle r="${r + 3}" fill="#07060c" stroke="${T.color}" stroke-width="${isAv ? 2.5 : 1.5}" stroke-opacity="${isAv ? 1 : 0.6}"/>
        <image href="assets/hd/planets/${planet}.webp" x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}"/>
        <circle r="${r}" fill="url(#shade)"/>
        ${done && !here ? `<path d="M${-r * 0.45},0 L${-r * 0.1},${r * 0.35} L${r * 0.5},${-r * 0.35}" fill="none" stroke="#f1e6cf" stroke-width="3.5" stroke-linecap="round"/>` : ''}
        <g transform="translate(${r * 0.72},${r * 0.72})"><circle r="${n.type === 'boss' ? 13 : 10}" fill="#0c0a12" stroke="${T.color}" stroke-width="1.5"/><text y="${n.type === 'boss' ? 5 : 4}" text-anchor="middle" font-size="${n.type === 'boss' ? 15 : 12}" fill="${T.color}">${T.icon}</text></g>
        ${here ? `<polygon points="0,${-r - 16} -7,${-r - 27} 7,${-r - 27}" fill="#46e0ff"/>` : ''}</g>`;
    }
    svg.innerHTML = h;
    let sel = null;
    const info = (id) => {
      const n = M.nodes[id], T = NODE[n.type], isAv = avail.includes(id);
      const nm = n.type === 'boss' ? A.boss.name : T.name;
      const bl = n.type === 'boss' ? A.boss.title + '. The end of the act.' : T.blurb;
      $('m-info').innerHTML = `<div class="mi-t" style="color:${T.color}"><span>${T.icon}</span> ${esc(nm)}</div><div class="mi-d">${esc(bl)}</div>${isAv ? `<button class="btn primary" id="m-go">Set Course</button>` : `<div class="mi-n">${run.path.includes(id) ? 'Already visited.' : 'Not reachable from here yet.'}</div>`}`;
      if (isAv) $('m-go').onclick = () => { Audio2.play('click', 0.5); Game.enterNode(id); };
      for (const g of svg.querySelectorAll('.node')) g.classList.toggle('sel', +g.dataset.id === id);
    };
    for (const g of svg.querySelectorAll('.node')) {
      const id = +g.dataset.id;
      const tap = () => { if (sel === id && avail.includes(id)) { Audio2.play('click', 0.5); return Game.enterNode(id); } sel = id; Audio2.play('click', 0.25, 1.6); info(id); };
      g.onclick = tap; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') tap(); };
    }
    $('m-info').innerHTML = `<div class="mi-d">${avail.length > 1 ? 'Choose your course. Tap a world to scout it.' : 'Tap a world to scout it.'}</div>`;
    if (avail.length === 1) { sel = avail[0]; info(avail[0]); }
  },

  // ---------------- Drafts ----------------
  cardHTML(u) {
    const hints = Player.convHints(P, u).map((h) => `<div class="hint${h.done ? ' done' : ''}">${h.done ? '★ Completes' : '◇ Advances'} convergence: ${esc(h.name)}${h.done ? '' : ` (${h.h}/${h.t})`}</div>`).join('');
    const n = P.ups[u.id] || 0;
    const tags = [...new Set(u.tags)].map((t) => `<span class="chip" style="color:${TAGC[t] || '#ccc'}">${esc(ELEMENTS[t] ? ELEMENTS[t].name : t)}</span>`).join('');
    return `<span class="rar">${u.rarity.toUpperCase()}${u.max > 1 ? ` · ${n}/${u.max}` : ''}</span><div class="nm">${esc(u.name)}</div><div class="ds">${esc(u.desc)}</div><div class="chips">${tags}</div>${hints}`;
  },
  draft(title, sub, ups, onPick, extra = {}) {
    const prev = Game.state; Game.state = 'draft';
    this.show('draft');
    $('dr-title').textContent = title; $('dr-sub').textContent = sub;
    const box = $('dr-cards'); box.innerHTML = '';
    let shown = ups;
    const render = (list) => {
      shown = list; box.innerHTML = '';
      if (!list.length) { box.innerHTML = '<div class="li">Nothing left to learn here. Take some salt instead.</div>'; }
      for (const u of list) {
        const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--c', RARC[u.rarity]); b.innerHTML = this.cardHTML(u);
        b.onclick = () => { Audio2.play('power', 0.5); Player.grant(P, u.id); Game.state = prev === 'draft' ? 'map' : prev; onPick(u); };
        box.appendChild(b);
      }
    };
    render(ups);
    const row = $('dr-row'); row.innerHTML = '';
    let cost = extra.rerollCost || 15;
    if (extra.reroll !== false) {
      const rb = document.createElement('button'); rb.className = 'btn small';
      const upd = () => { rb.textContent = `Reroll (◆ ${cost})`; rb.disabled = P.salt < cost; };
      upd();
      rb.onclick = () => { if (P.salt < cost) return; P.salt -= cost; cost += 10; upd(); Audio2.play('click', 0.5); render(extra.regen ? extra.regen() : Player.draft(P, ups.length || 3)); };
      row.appendChild(rb);
    }
    const sk = document.createElement('button'); sk.className = 'btn small'; sk.textContent = `Skip (+◆ ${extra.skipSalt ?? 10})`;
    sk.onclick = () => { P.salt += extra.skipSalt ?? 10; Game.state = prev === 'draft' ? 'map' : prev; onPick(null); };
    row.appendChild(sk);
    if (extra.buildBtn !== false) { const bb = document.createElement('button'); bb.className = 'btn small'; bb.textContent = 'View Build'; bb.onclick = () => this.build(() => this.draft(title, sub, shown, onPick, Object.assign({}, extra, { rerollCost: cost })), true); row.appendChild(bb); }
  },
  weaponChoice(onDone) {
    const prev = Game.state; Game.state = 'draft';
    this.show('draft');
    $('dr-title').textContent = 'New Armament'; $('dr-sub').textContent = 'Replace your primary weapon. Its level carries over.';
    const box = $('dr-cards'); box.innerHTML = '';
    const opts = shuffle(Object.keys(WEAPONS).filter((w) => w !== P.weapon)).slice(0, 3);
    for (const w of opts) {
      const Wd = WEAPONS[w], c = ELEMENTS[Wd.elem].color;
      const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--c', c);
      b.innerHTML = `<span class="rar">${ELEMENTS[Wd.elem].name.toUpperCase()}</span><div class="nm">${esc(Wd.name)}</div><div class="ds">${esc(Wd.desc)}</div><div class="ds muted" style="font-style:italic">${esc(Wd.lore)}</div><div class="chips">${Wd.tags.map((t) => `<span class="chip" style="color:${TAGC[t] || '#ccc'}">${esc(t)}</span>`).join('')}</div>`;
      b.onclick = () => { Audio2.play('power', 0.5); Game.setWeapon(w); Game.state = prev === 'draft' ? 'map' : prev; onDone(); };
      box.appendChild(b);
    }
    $('dr-row').innerHTML = '';
    const k = document.createElement('button'); k.className = 'btn small'; k.textContent = 'Keep ' + WEAPONS[P.weapon].name; k.onclick = () => { Game.state = prev === 'draft' ? 'map' : prev; onDone(); }; $('dr-row').appendChild(k);
  },

  // ---------------- Generic panel ----------------
  panel(html, bind) { const p = $('panel'); p.innerHTML = html; p.scrollTop = 0; this.show('panel'); if (bind) bind(p); },

  event(ev, done) {
    const c = CAST[ev.face] || CAST.narrator;
    const intro = () => this.dialogue(ev.intro, options, { music: 'transmission' });
    const options = () => {
      Game.state = 'event';
      const opts = ev.options.map((o, i) => {
        const okSalt = !o.req || !o.req.salt || P.salt >= o.req.salt, okHp = !o.req || !o.req.hp || P.hp > o.req.hp;
        const dis = !(okSalt && okHp);
        return `<button class="card" data-i="${i}" ${dis ? 'disabled style="opacity:.45"' : ''} style="--c:${c.color}"><div class="nm">${esc(o.text)}</div>${o.hint ? `<div class="ds muted">${esc(o.hint)}</div>` : ''}${o.chance ? `<div class="hint">Chance of success: ${Math.round(o.chance * 100)}%</div>` : ''}${dis ? `<div class="hint">Requires ${o.req.salt ? '◆ ' + o.req.salt : ''}${o.req.hp ? ' more than ' + o.req.hp + ' hull' : ''}</div>` : ''}</button>`;
      }).join('');
      this.panel(`<div class="evhead">${c.face != null ? `<img src="${facePath(c.face)}" alt="">` : ''}<div><h2 style="text-align:left">${esc(ev.title)}</h2><div class="muted">${esc(c.name || '')}${c.title ? ' — ' + esc(c.title) : ''}</div></div></div>
        <div class="cards">${opts}</div><div class="row muted">Hull ${Math.ceil(P.hp)}/${P.S.maxHp} · ◆ ${P.salt}</div>`, (p) => {
        for (const b of p.querySelectorAll('.card')) b.onclick = () => {
          if (b.disabled) return;
          const o = ev.options[+b.dataset.i];
          Audio2.play('click', 0.5);
          const win = o.chance == null || Math.random() < o.chance;
          const lines = (win ? o.outcome : o.failOutcome) || [];
          const fx = (win ? o.fx : o.failFx) || {};
          if (o.chance != null) this.toast(win ? 'SUCCESS' : 'FAILURE', win ? '#8dff9a' : '#ff5a4a');
          this.dialogue(lines, () => Game.applyFx(fx, done), { keepMusic: true });
        };
      });
    };
    intro();
  },

  market(done) {
    Game.state = 'market';
    const stock = Game.run.stock || (Game.run.stock = Game.makeStock());
    const render = () => {
      const items = stock.map((it, i) => {
        if (it.sold) return `<div class="li locked">Sold</div>`;
        const label = it.kind === 'up' ? this.cardHTML(UPG[it.id]) : `<div class="nm">${esc(it.name)}</div><div class="ds">${esc(it.desc)}</div>`;
        const col = it.kind === 'up' ? RARC[UPG[it.id].rarity] : '#ffd36a';
        return `<button class="card" data-i="${i}" style="--c:${col}" ${P.salt < it.price ? 'disabled' : ''}><span class="price">◆ ${it.price}</span>${label}</button>`;
      }).join('');
      this.panel(`<div class="evhead"><img src="${facePath(CAST.rook.face)}" alt=""><div><h2 style="text-align:left">The Mercy of Thieves</h2><div class="muted">Gethin Rook's floating market. "Everything is for sale. Especially loyalty."</div></div></div>
        <div class="row" style="margin:0 0 .8em"><b style="color:#ffd36a">◆ ${P.salt} Veyl-salt</b><span class="muted">Hull ${Math.ceil(P.hp)}/${P.S.maxHp}</span></div>
        <div class="cards">${items}</div><div class="row"><button class="btn" id="mk-build">View Build</button><button class="btn primary" id="mk-leave">Leave</button></div>`, (p) => {
        for (const b of p.querySelectorAll('.card')) b.onclick = () => {
          const it = stock[+b.dataset.i]; if (it.sold || P.salt < it.price) return;
          if (it.kind === 'up' && !Player.eligible(P, UPG[it.id])) { UI.toast('Your ship cannot mount that', '#ff5a4a'); return; }
          P.salt -= it.price; Audio2.play('pickup', 0.6);
          if (it.kind !== 'repair' && it.kind !== 'core') it.sold = true;
          if (it.kind === 'up') Player.grant(P, it.id);
          else if (it.kind === 'repair') { P.heal(Math.round(P.S.maxHp * 0.3)); it.price += 15; }
          else if (it.kind === 'core') { gainCore(); it.price += 25; }
          else if (it.kind === 'cleanse') { P.curses = []; Player.recompute(P); }
          else if (it.kind === 'weapon') return this.weaponChoice(() => render());
          render();
        };
        $('mk-leave').onclick = () => { Game.run.stock = null; done(); };
        $('mk-build').onclick = () => this.build(render, true);
      });
    };
    Audio2.playMusic('pulse');
    render();
  },

  haven(done) {
    Game.state = 'haven';
    const heal = Math.round(P.S.maxHp * 0.35);
    this.panel(`<h2>A Qasirin Haven</h2><div class="sub">A warren cut deep beneath the stormwall. Water is shared here, and the wind cannot follow.</div>
      <div class="cards">
        <button class="card" id="hv-heal" style="--c:#8dff9a"><div class="nm">Rest</div><div class="ds">Repair ${heal} hull (${Math.ceil(P.hp)}/${P.S.maxHp}).</div></button>
        <button class="card" id="hv-core" style="--c:#ffd36a"><div class="nm">Work the Forge</div><div class="ds">Gain a Power Core: ${esc(WEAPONS[P.weapon].name)} +1 level (now ${P.wlevel}/8).</div></button>
        <button class="card" id="hv-train" style="--c:var(--rare)"><div class="nm">Train with Corran</div><div class="ds">Choose one of three Rare-or-better upgrades.</div></button>
      </div>`, () => {
      $('hv-heal').onclick = () => { P.heal(heal); Audio2.play('power', 0.5); done(); };
      $('hv-core').onclick = () => { gainCore(); done(); };
      $('hv-train').onclick = () => this.draft('Corran\'s Lesson', '"Every weapon is an argument. Learn to win it."', Player.draft(P, 3, 'rare'), () => done(), { skipSalt: 10 });
    });
  },

  // ---------------- Build / codex ----------------
  build(back, fromMenu) {
    const prev = Game.state;
    if (Game.state === 'play') Game.state = 'pause';
    let tab = 'build';
    const render = () => {
      const tabs = [['build', 'Build'], ['accords', 'Accords'], ['conv', 'Convergences'], ['react', 'Reactions'], ['elems', 'Elements'], ['lore', 'Lore'], ['settings', 'Settings']];
      let body = '';
      if (tab === 'build') {
        const Wd = WEAPONS[P.weapon];
        body += `<div class="li"><b style="color:${ELEMENTS[Wd.elem].color}">${esc(Wd.name)}</b> · Level ${P.wlevel}/8 · ${ELEMENTS[Wd.elem].name}<br><span class="muted">${esc(Wd.desc)}</span></div>`;
        body += `<div class="li"><b>${esc(P.hull.name)}</b> · ${esc(P.hull.desc)}</div>`;
        const S = P.S;
        body += `<div class="li">Damage ×${S.dmg.toFixed(2)} · Fire rate ×${S.rate.toFixed(2)} · Crit ${Math.round(S.crit * 100)}% ×${S.critMult.toFixed(2)} · Pierce +${S.pierce} · Extra shots +${S.extraProj}<br>Hull ${Math.ceil(P.hp)}/${S.maxHp} · Armor ${S.armor} · Shields ${S.shieldMax} · Evasion ${Math.round(S.dodge * 100)}% · Area ×${S.area.toFixed(2)} · Reactions ×${S.reactDmg.toFixed(2)}<br>Infusions: ${ELEMENT_IDS.filter((e) => S.infuse[e] > 0).map((e) => `<span style="color:${ELEMENTS[e].color}">${ELEMENTS[e].name} ${Math.round(S.infuse[e] * 100)}%</span>`).join(' · ') || '<span class="muted">none</span>'}</div>`;
        if (P.curses.length) body += `<div class="li" style="border-color:#ff5a4a">Curses: ${P.curses.map(esc).join(', ')}</div>`;
        body += P.aux.map((a) => `<div class="li"><b>${AUX[a].icon} ${esc(AUX[a].name)}</b> — ${esc(AUX[a].desc)}</div>`).join('');
        body += Object.entries(P.ups).filter(([id]) => !UPG[id].aux).map(([id, n]) => { const u = UPG[id]; return `<div class="li" style="border-left:3px solid ${RARC[u.rarity]}"><b style="color:${RARC[u.rarity]}">${esc(u.name)}</b>${n > 1 ? ' ×' + n : ''} — <span class="muted">${esc(u.desc)}</span></div>`; }).join('') || '<div class="li muted">No upgrades yet.</div>';
      } else if (tab === 'accords') {
        body += '<div class="li muted">Accords count tags across your weapon (its element counts twice), auxiliaries and upgrades. Reach a threshold to raise that banner.</div>';
        body += Object.entries(ACCORDS).map(([t, a]) => {
          const c = (P.tags || {})[t] || 0, max = a.tiers[a.tiers.length - 1][0], col = TAGC[t] || '#e8b35a';
          return `<div class="li${P.accordsActive[t] ? ' active' : ''}"><b style="color:${col}">${esc(a.name)}</b> <span class="muted">(${esc(ELEMENTS[t] ? ELEMENTS[t].name : t)} ${c})</span><div class="bar" style="--c:${col}"><i style="width:${Math.min(100, c / max * 100)}%"></i></div>${a.tiers.map(([n, d]) => `<div class="tier${c >= n ? ' on' : ''}">${c >= n ? '◆' : '◇'} ${n}: ${esc(d)}</div>`).join('')}</div>`;
        }).join('');
      } else if (tab === 'conv') {
        body += '<div class="li muted">Convergences are named combinations. Assemble every piece to awaken them.</div>';
        body += CONVERGENCES.map((cv) => {
          const [h, t] = Player.convProgress(P, cv), act = P.convActive.includes(cv.id), seen = Codex.data.conv[cv.id];
          const parts = [cv.need.weapon && 'Weapon: ' + WEAPONS[cv.need.weapon].name, cv.need.aux && 'Aux: ' + AUX[cv.need.aux].name, cv.need.hull && 'Hull: ' + HULLS[cv.need.hull].name, ...(cv.need.ups || []).map((r) => { const [id, n] = r.split(':'); return UPG[id].name + (n ? ' ×' + n : ''); })].filter(Boolean);
          return `<div class="li${act ? ' active' : ''}${h === 0 && !seen ? ' locked' : ''}"><b style="color:${act ? '#ffd36a' : '#e6dcc6'}">${act ? '★ ' : ''}${esc(cv.name)}</b> <span class="muted">${h}/${t}</span><br>${esc(cv.desc)}<br><span class="muted" style="font-size:.85em">${parts.map(esc).join(' + ')}</span></div>`;
        }).join('');
      } else if (tab === 'react') {
        body += '<div class="li muted">Apply two different statuses to one enemy and they react. Discovered reactions are marked.</div>';
        body += Object.entries(REACTIONS).map(([k, r]) => { const [a, b] = k.split('+'); const seen = Codex.data.reaction[k]; return `<div class="li${seen ? '' : ' locked'}"><b style="color:${r.color}">${esc(r.name)}</b> — <span style="color:${ELEMENTS[a].color}">${ELEMENTS[a].name}</span> + <span style="color:${ELEMENTS[b].color}">${ELEMENTS[b].name}</span>${(P.S.reactAmp[k] || 1) > 1 ? ` <span style="color:#ffd36a">×${(P.S.reactAmp[k]).toFixed(1)}</span>` : ''}<br>${esc(r.desc)}</div>`; }).join('');
      } else if (tab === 'elems') {
        body += Object.entries(ELEMENTS).map(([k, e]) => `<div class="li"><b style="color:${e.color}">${e.glyph} ${esc(e.name)}</b>${e.status ? ' — ' + esc(e.status) : ''}<br>${esc(e.desc)}</div>`).join('');
      } else if (tab === 'lore') {
        body += '<div class="lore">' + STORY.loreCodex.map((l) => `<div class="li"><b>${esc(l.title)}</b><p>${esc(l.text)}</p></div>`).join('') + '</div>';
      } else if (tab === 'settings') body += UI.settingsHTML();
      const inRun = Game.run && fromMenu !== 'title';
      this.panel(`<h2>${prev === 'play' ? 'Paused' : 'Build & Codex'}</h2><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="list">${body}</div>
        <div class="row"><button class="btn primary" id="bd-back">${prev === 'play' ? 'Resume' : 'Back'}</button>${inRun && prev === 'play' ? '<button class="btn small" id="bd-quit">Abandon Run</button>' : ''}</div>`, (p) => {
        for (const b of p.querySelectorAll('.tabs button')) b.onclick = () => { tab = b.dataset.t; render(); };
        UI.bindSettings();
        $('bd-back').onclick = () => { if (prev === 'play') { Game.state = 'play'; this.hideAll(); } else back(); };
        if ($('bd-quit')) $('bd-quit').onclick = () => { if ($('bd-quit').dataset.sure) { Game.clearSave(); Game.run = null; C.battle = null; C.sched = []; Game.state = 'title'; P = null; this.title(); } else { $('bd-quit').dataset.sure = 1; $('bd-quit').textContent = 'Tap again to abandon'; } };
      });
    };
    render();
  },
  settingsHTML() {
    return `<div class="li"><b>Audio</b><div class="slider"><span>Music</span><input type="range" id="vol-m" min="0" max="1" step="0.05" value="${Audio2.vol.music}"></div><div class="slider"><span>Effects</span><input type="range" id="vol-s" min="0" max="1" step="0.05" value="${Audio2.vol.sfx}"></div></div>
      <div class="li"><b>Controls</b><br>Drag anywhere to fly (relative, like a touchpad). WASD / arrows also work. Fire is automatic. P or Esc opens this screen. Double-tap / double-Shift blinks if you own the Fold-Engine.</div>`;
  },
  bindSettings() {
    if ($('vol-m')) $('vol-m').oninput = (e) => Audio2.setVol('music', +e.target.value);
    if ($('vol-s')) $('vol-s').oninput = (e) => Audio2.setVol('sfx', +e.target.value);
  },
  codex() {
    const d = Codex.data;
    const nR = Object.keys(d.reaction).length, nC = Object.keys(d.conv).length;
    let tab = 'react';
    const render = () => {
      let body = '';
      if (tab === 'react') body = Object.entries(REACTIONS).map(([k, r]) => `<div class="li${d.reaction[k] ? '' : ' locked'}"><b style="color:${r.color}">${d.reaction[k] ? esc(r.name) : '???'}</b> — ${k.split('+').map((e) => `<span style="color:${ELEMENTS[e].color}">${ELEMENTS[e].name}</span>`).join(' + ')}<br>${d.reaction[k] ? esc(r.desc) : '<span class="muted">Undiscovered.</span>'}</div>`).join('');
      if (tab === 'conv') body = CONVERGENCES.map((c) => `<div class="li${d.conv[c.id] ? '' : ' locked'}"><b>${d.conv[c.id] ? esc(c.name) : '???'}</b><br>${d.conv[c.id] ? esc(c.desc) : '<span class="muted">Undiscovered.</span>'}</div>`).join('');
      if (tab === 'ups') body = UPGRADES.map((u) => `<div class="li" style="border-left:3px solid ${RARC[u.rarity]}"><b style="color:${RARC[u.rarity]}">${esc(u.name)}</b> <span class="muted">${u.rarity}${u.max > 1 ? ' · max ' + u.max : ''}</span><br>${esc(u.desc)}</div>`).join('');
      if (tab === 'weapons') body = Object.values(WEAPONS).map((w) => `<div class="li"><b style="color:${ELEMENTS[w.elem].color}">${esc(w.name)}</b> — ${ELEMENTS[w.elem].name}<br>${esc(w.desc)}<br><i class="muted">${esc(w.lore)}</i></div>`).join('') + Object.values(AUX).map((a) => `<div class="li"><b>${a.icon} ${esc(a.name)}</b><br>${esc(a.desc)}</div>`).join('');
      if (tab === 'lore') body = '<div class="lore">' + STORY.loreCodex.map((l) => `<div class="li"><b>${esc(l.title)}</b><p>${esc(l.text)}</p></div>`).join('') + '</div>';
      if (tab === 'endings') body = Object.entries(STORY.endings).map(([k, e]) => `<div class="li${d.ending[k] ? '' : ' locked'}"><b>${d.ending[k] ? esc(e.name) : '???'}</b></div>`).join('') + `<div class="li">Furthest act reached: ${d.bestAct || 0} · Victories: ${d.wins || 0}</div>`;
      if (tab === 'credits') body = CREDITS.map((c) => `<div class="li"><b>${esc(c[0])}</b><br>${esc(c[1])}<br><span class="muted">${esc(c[2])}</span></div>`).join('');
      if (tab === 'settings') body = UI.settingsHTML();
      const tabs = [['react', `Reactions ${nR}/15`], ['conv', `Convergences ${nC}/${CONVERGENCES.length}`], ['ups', `Upgrades ${UPGRADES.length}`], ['weapons', 'Arsenal'], ['lore', 'Lore'], ['endings', 'Endings'], ['credits', 'Credits'], ['settings', 'Settings']];
      this.panel(`<h2>Codex</h2><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="list">${body}</div><div class="row"><button class="btn primary" id="cx-back">Back</button></div>`, (p) => {
        for (const b of p.querySelectorAll('.tabs button')) b.onclick = () => { tab = b.dataset.t; render(); };
        UI.bindSettings();
        $('cx-back').onclick = () => this.title();
      });
    };
    render();
  },
  togglePause() {
    if (Game.state === 'play') { Audio2.play('click', 0.4); this.build(null, true); }
    else if (Game.state === 'pause') { Game.state = 'play'; this.hideAll(); }
  },
};
const CREDITS = [
  ['Ships, enemies, bosses', 'MillionthVector — Faction spaceship packs 1–10 and "Random spaceships" (millionthvector.blogspot.com)', 'CC-BY 3.0 · opengameart.org'],
  ['Nebulae, starfields, planets, suns', 'Screaming Brain Studios — Seamless Space Backgrounds, 2D Planet Pack 2; dog-eared — Space Backgrounds & Planets', 'CC0 · opengameart.org'],
  ['Explosions', 'Sinestesia — 2D Explosion Animations 1 & 2', 'CC0 · opengameart.org'],
  ['Lasers, plasma, missiles', 'Wenrexa — Laser Bullets Pack 2020', 'CC0 · opengameart.org'],
  ['Character portraits', 'Copperhill — Cyberpunk Portraits', 'CC0 · opengameart.org'],
  ['Music', 'srg774 — Dark Sci-Fi Audio Pack; space shooter loop; ansimuz — Warped Space Shooter', 'CC0 · opengameart.org'],
  ['Sound effects', 'rubberduck — 60 CC0 Sci-Fi SFX; ansimuz — Warped Space Shooter', 'CC0 · opengameart.org'],
  ['Fonts', 'Michroma (Vernon Adams), Cormorant Garamond (Christian Thalmann), Saira Condensed (Omnibus-Type)', 'SIL Open Font License'],
];
// Run a drawing function against another 2D context (for previews).
function swapCtx(g, fn) { const old = ctx; try { ctxRef.set(g); fn(); } finally { ctxRef.set(old); } }
