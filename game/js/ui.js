// UI: every screen that is not the battle or the map, told as pages of an inked graphic novel.
// Title and hull select are covers, dialogue is a comic page, drafts are illustrated cards, defeat and victory are last pages.
// Borders, balloons and buttons are drawn by js/inkline.js from data-ink attributes. Emblems: tools/ui/emblems.js. Ship drawings: tools/ui/ships.py.
const $ = (id) => document.getElementById(id);
const RARC = { common: '#a08a62', rare: '#2f8f8a', epic: '#e0a030', legendary: '#c23b22' };
const RARN = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
const TAGC = Object.assign({ reaction: '#e0a030', rapid: '#b5502c', precision: '#2f8f8a', hull: '#e0a030', shield: '#46c2ee', mobility: '#2f62b5', utility: '#2f8f8a', pierce: '#c23b22', spread: '#2f8f8a', area: '#b5502c', drone: '#2f62b5', heavy: '#b5502c', split: '#2f8f8a', chain: '#e0a030', homing: '#c23b22', control: '#7d4bb8', defense: '#46c2ee', orbit: '#d8a94c', aura: '#46c2ee', beam: '#46c2ee' }, Object.fromEntries(Object.entries(ELEMENTS).map(([k, v]) => [k, v.color])));
const NODE = PLACES;
const ASSET = 'assets/', UIA = 'assets/ui/';
const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
const hsl = (hex) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return null; let s = m[1]; if (s.length === 3) s = s.replace(/./g, '$&$&'); const [r, g, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; return [!d ? 30 : mx === r ? 60 * (((g - b) / d + 6) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4), d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
// Game colours are tuned for dark ground. On paper: pig() is ink for lettering, gou() a flat gouache of the same hue.
const pig = (hex, max = 0.3) => { const c = hsl(hex); return c ? `hsl(${Math.round(c[0])} ${Math.round(Math.min(c[1], 0.72) * 100)}% ${Math.round(Math.min(c[2], max - (c[0] > 45 && c[0] < 190 ? 0.06 : 0)) * 100)}%)` : hex || '#8c2a1c'; };
const gou = (hex, l = 0.55, s = 0.62) => { const c = hsl(hex); return c ? `hsl(${Math.round(c[0])} ${Math.round(Math.min(c[1], s) * 100)}% ${Math.round(l * 100)}%)` : hex || '#b5502c'; };
const IC = (k) => `<i class="ic ${k}"></i>`;
const icons = (html) => html.replace(/◆\s?/g, IC('salt') + '\u2009').replace(/⚿\uFE0E?\s?/g, IC('key') + '\u2009');
const salt = (n) => IC('salt') + '\u2009' + n;
const quote = (s) => (/^["“]/.test(s) ? s.replace(/^"/, '“').replace(/"$/, '”') : '“' + s + '”');
// A title set by hand: each letter turned and nudged a little, always the same way for the same words.
const letter = (s) => { const r = Ink.rng(Ink.hash(s)); return `<span aria-hidden="true">${String(s).split(' ').map((w) => `<span class="wd">${[...w].map((c) => `<span class="lt" style="--r:${((r() - 0.5) * 6).toFixed(1)}deg;--y:${((r() - 0.5) * 0.07).toFixed(3)}em">${esc(c)}</span>`).join('')}</span>`).join(' ')}</span>`; };
const setTitle = (el, s) => { el.classList.add('brush'); el.setAttribute('aria-label', s); el.innerHTML = letter(s); };
// Images that may not exist yet: try each in turn, remember what worked.
const Pic = {
  ok: {},
  set(img, list, done) {
    list = list.filter(Boolean); const key = list.join('|'); if (img._k === key) return; img._k = key;
    const go = (i) => {
      if (img._k !== key) return; if (i >= list.length) { img.removeAttribute('src'); if (done) done(false); return; }
      if (this.ok[list[i]] === 0) return go(i + 1);
      img.onload = () => { if (img._k === key) { this.ok[list[i]] = 1; img.classList.toggle('none', /\/em_/.test(list[i])); if (done) done(true, list[i]); } };
      img.onerror = () => { this.ok[list[i]] = 0; go(i + 1); };
      img.src = list[i];
    }; go(0);
  },
  tag(list, attrs = '') { list = list.filter((s) => s && this.ok[s] !== 0); return `<img ${attrs} src="${list[0] || ''}" data-alt="${list.slice(1).join('|')}" onerror="picNext(this)">`; },
};
function picNext(el) {
  const a = (el.getAttribute('data-alt') || '').split('|').filter(Boolean); Pic.ok[el.getAttribute('src')] = 0;
  if (!a.length) { el.onerror = null; el.style.visibility = 'hidden'; return; }
  el.setAttribute('data-alt', a.slice(1).join('|')); el.setAttribute('src', a[0]); if (/\/em_/.test(a[0])) el.classList.add('none');
}
const castOf = (f) => (typeof f === 'string' && CAST[f] ? f : Object.keys(CAST).find((k) => CAST[k].face === f && f != null) || null);
const facePath = (f) => { const id = castOf(f); return id && id !== 'narrator' ? `${ASSET}portraits/${id}.webp` : ''; };
const faceList = (f) => { const p = facePath(f); return p ? [p, UIA + 'em_mask.webp'] : []; };
const SCENES = new Set(['act1', 'act2', 'act3', 'arena', 'defeat', 'derelict', 'haven', 'market', 'observatory', 'prologue', 'shrine', 'title', 'vault', 'victory']);
const sceneList = (k) => { const act = 'act' + ((Game.run && Game.run.act) || 1); return [SCENES.has(k) && `${ASSET}scenes/${k}.webp`, `${ASSET}scenes/${act}.webp`, UIA + 'vista.webp']; };
const hullArt = (id) => [UIA + `ship_p_${id}.webp`];
const captain = (id) => (typeof CAPTAINS !== 'undefined' && CAPTAINS[id]) || null;

// ---------------- Emblems and card art ----------------
const EMB = { thermal: 'thermal', cryo: 'cryo', arc: 'arc', toxin: 'toxin', void: 'void', veyl: 'veyl', reaction: 'reaction', kinetic: 'kinetic', rapid: 'rapid', precision: 'precision', hull: 'hull', shield: 'shield', defense: 'shield', mobility: 'mobility', utility: 'utility', pierce: 'pierce', heavy: 'heavy', spread: 'split', split: 'split', area: 'area', drone: 'drone', homing: 'homing', chain: 'arc', control: 'control', orbit: 'orbit', aura: 'orbit', beam: 'beam' };
const EMW = [[/core|reactor|overcharge/i, 'core'], [/heart|blood|heal|mend|regen/i, 'heart'], [/salt|guild|interest|coin/i, 'salt'], [/fold/i, 'fold'], [/sigil|kestrel|heir|sovereign|crown/i, 'sovereign'], [/choir|saint|penitent|last ?word|vow|martyr/i, 'mask']];
const EMX = ['utility', 'orbit', 'core', 'control', 'beam', 'fold', 'heavy', 'salt', 'homing'];
// Every upgrade has its own picture; only the four levels of one element's family share theirs, told apart by a stamp.
const OWN = (u) => { const id = u.id || ''; if (!UPG[id] || /_(infuse|potency|dur|affinity)$/.test(id)) return null; if (id.startsWith('t_') && !['t_ironwake', 't_jackdaw', 't_falseheir', 't_quorum'].includes(id)) return 'ship_cap_' + id.slice(2); if (id.startsWith('doc_')) { const O = ['thermal', 'cryo', 'arc', 'toxin', 'void', 'veyl']; return 'em_u_doc_' + id.slice(4).split('+').sort((a, b) => O.indexOf(a) - O.indexOf(b)).join('-'); } return SHARED[id] ? null : 'em_u_' + id; };
const SHARED = { hp1: 'hull', shield1: 'shield', speed1: 'mobility', pierce1: 'pierce', area1: 'area', luck1: 'mask', react1: 'reaction', aux_wingmen: 'drone', aux_missiles: 'homing', ducalsigil: 'sovereign' };
const COMMON1 = new Set(['dmg1', 'rate1', 'crit1', 'critd', 'armor1', 'regen1', 'magnet', 'pspeed', 'xp1', 'salt1', 'dodge1', 'surge1', 'grazewide', 'grudge', 'close1', 'far1', 'd_wide', 'd_quick'].map((k) => 'em_u_' + k));
function emblemFor(u, used) {
  if (SHARED[u.id]) return SHARED[u.id]; const own = OWN(u); if (own) return own;
  const t = [...new Set(u.tags || [])], c = []; if (u.rarity === 'legendary' && !u.elem) c.push('sovereign');
  if (!u.elem) for (const [re, k] of EMW) if (re.test(u.id + ' ' + u.name)) c.push(k);
  if (t.includes('reaction')) c.push('reaction'); c.push(EMB[u.elem]); for (const k of t) c.push(EMB[k]); const h = Ink.hash(u.id || u.name || ''); for (let i = 0; i < EMX.length; i++) c.push(EMX[(h + i) % EMX.length]);
  const l = c.filter(Boolean), a = used ? l.find((x) => !used.has(x)) || l[0] : l[0]; if (used) used.add(a); return a;
}
// Emblems come as one bundle when hosted, single files otherwise. A picture asked for before the bundle lands is filled in when it does.
const EMP = {}, empReady = typeof fetch === 'function' ? fetch('assets/packs/emblems.json').then((r) => (r.ok ? r.json() : {})).then((j) => { for (const k in j) EMP[k] = 'data:image/webp;base64,' + j[k]; }).catch(() => {}) : null;
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('error', (e) => { const m = e.target.tagName === 'IMG' && /(em_u_[^/]+)\.webp$/.exec(e.target.src); if (m && empReady) empReady.then(() => { if (EMP[m[1]]) e.target.src = EMP[m[1]]; }); }, true);
const emb = (k, one) => { const f = k + (one && COMMON1.has(k) ? '_1' : ''); return EMP[f] || embPath(k, one); };
const embPath = (k, one) => /^(em_u_|ship_)/.test(k) ? `${UIA}${k}${one && COMMON1.has(k) ? '_1' : ''}.webp` : `${UIA}em_${k}${one ? '_1' : ''}.webp`;
const badge = (u) => { const m = /_(infuse|potency|dur|affinity)$/.exec(u.id || ''); return m ? `<img class="bd" src="${UIA}em_b_${m[1]}.webp" alt="">` : ''; };
const scenery = (u, w, h) => { const s = Ink.hash(u.id || u.name || 'x'), k = u.rarity === 'legendary' || u.rarity === 'epic' ? 'rays' : ['dunes', 'dots', 'speed', 'rings', 'dunes'][s % 5]; return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Ink.backdrop(k, w, h, s)}</svg>`; };
const SLASH = '<svg class="slash" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M98.500-1L102-1 86.500 101 82.500 101 89 55z"/></svg>';
const tagName = (t) => (ELEMENTS[t] ? ELEMENTS[t].name : t[0].toUpperCase() + t.slice(1));
const hintsFor = (u) => Player.convHints(P, u).map((h) => h.evo ? `<div class="hint">${h.h ? 'Ready to become' : 'Can become'} ${esc(h.name)} at weapon level ${EVO_LEVEL}</div>` : `<div class="hint${h.done ? ' done' : ''}">${h.done ? 'Completes' : 'Toward'} ${esc(h.name)}${h.done ? '' : ` ${h.h}/${h.t}`}</div>`).join('');
const HOUSEC = { corvane: ['#d9622b', '#e98a4b', '#46424c'], ashguard: ['#b3262b', '#cf4a3a', '#e3ae3f'], throne: ['#2a3d6b', '#41578c', '#ece0c6'], lattice: ['#1f5a55', '#2f7a70', '#e8dcc0'], riftborn: ['#43265f', '#61408a', '#eab7c4'] };
const HULLC = { kestrel: ['#e6a558', '#f0bd78', '#d08a42'], strider: ['#7fb9ae', '#98cabd', '#5f9f96'], bulwark: ['#d98a5a', '#e6a273', '#b96a40'], wraith: ['#a58ac4', '#b9a2d3', '#8469a6'] };

const UI = {
  cur: null,
  // True while a page covers the 3D canvas completely (the lead stops drawing behind it).
  opaque() { return this.cur !== null; },
  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id);
    this.cur = id; $('ui').classList.toggle('covered', id !== null);
    $('pausebtn').style.display = id === null && Game.state === 'play' ? 'block' : 'none';
    const sb = $('surgebtn'); sb.classList.toggle('can', id === null && typeof trySurge === 'function'); sb.classList.toggle('lefty', !!store.get('vf_left', 0)); $('deflectbtn').classList.toggle('can', id === null); $('deflectbtn').classList.toggle('lefty', !!store.get('vf_left', 0));
  },
  hideAll() { this.show(null); },
  toast(msg, color = '#c23b22') {
    msg = String(msg); if (msg === msg.toUpperCase() && /[A-Z]{3}/.test(msg)) msg = msg[0] + msg.slice(1).toLowerCase();
    msg = msg.replace(/^([A-Z][A-Z' ]{3,}) [—-] /, (m, w) => w[0] + w.slice(1).toLowerCase() + ': ');
    const d = document.createElement('div'); d.className = 'toast'; d.dataset.ink = 'cap'; d.style.cssText = `--fill:${gou(color, 0.76, 0.75)};--r:${(Math.random() * 3 - 1.5).toFixed(1)}deg`; d.innerHTML = icons(esc(msg));
    const T = $('toasts'); T.appendChild(d); setTimeout(() => d.remove(), 2600); while (T.children.length > 3) T.firstChild.remove();
  },
  banner(t, s) { $('bn-t').textContent = t; $('bn-s').innerHTML = icons(esc(s || '')); const b = $('banner'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(this._bn); this._bn = setTimeout(() => b.classList.remove('on'), 2800); },
  // A splash panel thrown across the page. Never blocks play.
  bossBanner(e) {
    const c = e.pilot && CAST[e.pilot], b = $('bosscard'), w = innerWidth, h = 328 * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, r = Ink.rng(Ink.hash(e.name || 'x')), col = (HOUSEC[e.f] || HOUSEC.corvane);
    const TL = [-20, 40], TR = [w + 20, 6], BR = [w + 20, h - 44], BL = [-20, h - 8], mt = [w * 0.53, 22], mb = [w * 0.36, h - 27], P_ = (p) => 'polygon(' + p.map((q) => q.map((v) => v.toFixed(0) + 'px').join(' ')).join(',') + ')';
    const line = (a, z, k) => Ink.stroke([a, z], k, r, { amp: 1.6, step: 24, press: 0.4 });
    const CS = c ? [[mt[0] + 7, mt[1]], TR, BR, [mb[0] + 7, mb[1]]] : [TL, TR, BR, BL]; b.className = c ? '' : 'solo'; b.style.setProperty('--cf', P_([TL, mt, mb, BL])); b.style.setProperty('--cs', P_(CS));
    b.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="--b1:${col[1]}"><path d="${Ink.P([TL, TR, BR, BL])}" fill="#f3e6cb"/><defs><clipPath id="bcs"><path d="${Ink.P(CS)}"/></clipPath><clipPath id="bcf"><path d="${Ink.P([TL, mt, mb, BL])}"/></clipPath></defs><g clip-path="url(#bcs)"><path d="M0 0H${w}V${h}H0z" fill="${col[0]}"/>${Ink.backdrop('rays', w, h, 5, { cx: w * 0.72, cy: h * 0.42, n: 17 })}</g><g clip-path="url(#bcf)"><path d="M0 0H${w}V${h}H0z" fill="${col[2]}"/></g></svg>
      ${e.spr ? `<div class="cut s">${Pic.tag([`${UIA}ship_${e.spr}.webp`], 'class="shp" alt=""')}</div>` : ''}${c ? `<div class="cut f">${Pic.tag(faceList(e.pilot), 'class="face" alt=""')}</div>` : ''}
      <svg viewBox="0 0 ${w} ${h}"><path fill="#1a1117" d="${line(TL, TR, 9)}${line(BL, BR, 11)}${c ? line([mt[0] + 3, mt[1] - 5], [mb[0] + 3, mb[1] + 5], 7) : ''}"/></svg>
      <div class="t">${e.taunt ? `<div class="bal q" data-ink="bal">${esc(quote(e.taunt))}</div>` : ''}<h2 class="brush">${letter(this.titleCase(e.name || ''))}</h2>${e.sub ? `<div class="s" data-ink="cap">${esc(e.sub)}</div>` : ''}</div>`;
    const q = b.querySelector('.q'); if (q) q._tail = { x: -34, y: 6 };
    $('banner').classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(this._bc); this._bc = setTimeout(() => { b.classList.remove('on'); b.innerHTML = ''; }, 2200);
    Audio2.play('warp', 0.7, 0.6);
  },
  bossPhase(e) { this.toast(this.titleCase(e.name) + (e.phase >= 3 ? ', at bay' : ', wounded and raging'), '#ff5a4a'); Audio2.play('boom', 0.6, 0.6); },
  titleCase(s) { return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : s; },

  // ---------------- Covers ----------------
  title() {
    Game.state = 'title'; this.show('title'); Audio2.playMusic('title');
    Pic.set($('title').querySelector('.scene'), [ASSET + 'scenes/title.webp', UIA + 'vista.webp']);
    const t = STORY.tagline || ''; $('tagline').textContent = t.includes('. ') ? t.slice(0, t.indexOf('. ') + 1) : t;
    $('b-cont').style.display = Game.hasSave() ? 'block' : 'none';
  },
  hullSelect() {
    this.show('hull');
    const ids = Object.keys(HULLS), locked = (id) => HULLS[id].unlock && !Codex.data.unlocked[id], root = $('hull');
    let sel = store.get('vf_lasthull', 'kestrel'); if (!HULLS[sel] || locked(sel)) sel = 'kestrel';
    let view = sel; const box = $('hullcards'), body = $('hl-body');
    box.innerHTML = ids.map((id) => `<button class="hullcard${locked(id) ? ' lock' : ''}" data-ink="pic" data-w="3.6" data-id="${id}" style="--hc:${(HULLC[id] || HULLC.kestrel)[0]}" aria-label="${esc(HULLS[id].name)}"><div class="clip">${Pic.tag(hullArt(id), 'alt="" draggable="false"')}</div></button>`).join('');
    const render = (dir) => {
      const h = HULLS[view], W0 = WEAPONS[h.weapon], lk = locked(view), E = ELEMENTS[W0.elem], ps = h.desc.replace(/^(.*?)Hull passive [—-] /, (m, a) => (a ? a.trim() + '|' : '|')).split('|'), HC = HULLC[view] || HULLC.kestrel;
      const pas = ps[ps.length - 1], i = pas.indexOf(':'), pn = i > 0 ? [pas.slice(0, i), pas.slice(i + 1).trim()] : ['', pas], nm = h.name.split(' ');
      const cl = $('hl-cover').querySelector('.clip'); cl.style.setProperty('--hc', HC[0]); cl.style.setProperty('--b1', HC[1]); cl.style.setProperty('--b2', HC[2]);
      cl.innerHTML = `<svg viewBox="0 0 370 480" preserveAspectRatio="xMidYMid slice">${Ink.backdrop('rays', 370, 480, Ink.hash(view), { cx: 190, cy: 215, n: 13 })}${Ink.backdrop('dunes', 370, 480, Ink.hash(view) + 3)}</svg>`;
      body.innerHTML = `<div class="house cap" data-ink="cap">${esc(h.house)}</div><h2 class="name brush" aria-label="${esc(h.name)}">${letter(nm[0])}${nm[1] ? `<small>${letter(nm.slice(1).join(' '))}</small>` : ''}</h2>
        ${Pic.tag(hullArt(view), `class="ship${lk ? ' lock' : ''}" alt="" style="--dx:${(dir || 1) * 60}px"`)}
        <div class="stat s1" data-ink="burst"><b>${h.hp}</b>hull</div><div class="stat s2" data-ink="round" data-w="3"><b>${Math.round(h.speed * 100)}%</b>speed</div>
        <div class="txt">${lk ? `<p class="cap" data-ink="cap"><b>Sealed.</b> ${esc(h.unlock)}</p>` : `<p class="cap" data-ink="cap"><b>${esc(W0.name)}.</b> ${esc(E.name)} gun. <b>${esc(pn[0])}${pn[0] ? '.' : ''}</b> ${esc(pn[1][0].toUpperCase() + pn[1].slice(1))}</p>${h.surge ? `<p class="cap" data-ink="cap"><b>Surge: ${esc(h.surge.name)}.</b> ${esc(h.surge.desc || '')}</p>` : ''}`}</div>`;
      for (const c of box.children) c.classList.toggle('cur', c.dataset.id === view);
      const go = $('b-launch'); go.disabled = !!lk; go.textContent = lk ? 'Sealed' : 'Launch';
    };
    const step = (d) => { view = ids[(ids.indexOf(view) + d + ids.length) % ids.length]; if (!locked(view)) sel = view; Audio2.play('click', 0.4); render(d); };
    $('hl-p').onclick = () => step(-1); $('hl-n').onclick = () => step(1);
    for (const b of box.children) b.onclick = () => { const d = ids.indexOf(b.dataset.id) - ids.indexOf(view); if (!d) return; view = b.dataset.id; if (!locked(view)) sel = view; Audio2.play('click', 0.4); render(Math.sign(d)); };
    let x0 = null; root.onpointerdown = (e) => { x0 = e.clientX; }; root.onpointerup = (e) => { if (x0 != null && Math.abs(e.clientX - x0) > 45) step(e.clientX < x0 ? 1 : -1); x0 = null; };
    render(1); this.diffPicker($('hull-diffs'), $('hull-diffd'));
    $('b-launch').onclick = () => { if (locked(view)) return; store.set('vf_lasthull', view); Game.newRun(view); };
    $('b-hullback').onclick = () => this.title();
  },
  diffPicker(box, desc, cls = '') {
    const D = typeof DIFFS !== 'undefined' && DIFFS.length ? DIFFS : [{ name: 'Pilgrim', desc: '' }, { name: 'Warlord', desc: '' }, { name: 'Unwritten', desc: '' }], v = store.get('vf_diff', 1);
    box.innerHTML = D.map((d, i) => `<button data-d="${i}" data-ink="tab" class="${cls}">${esc(d.name)}</button>`).join('');
    const mark = (v) => { for (const b of box.children) { const on = +b.dataset.d === v; b.classList.toggle(cls ? 'primary' : 'cur', on); b.setAttribute('aria-pressed', on); } if (desc) desc.textContent = (D[v] || D[1]).desc || ''; };
    for (const b of box.children) b.onclick = () => { store.set('vf_diff', +b.dataset.d); Audio2.play('click', 0.4); mark(+b.dataset.d); }; mark(v);
  },

  // ---------------- Dialogue: a comic page ----------------
  // Runs a list of steps; opts.onEnding handles {ending:true}; opts.scene names the picture behind; calls done() at the end.
  // The one who speaks fills the big panel, the one who listens shrinks to an inset; balloons pop in one under another; narration cuts to the wide shot.
  dialogue(steps, done, opts = {}) {
    const prevState = Game.state; if (this._dlg) this._dlg(); // a new scene replaces one still open
    Game.state = 'dialogue'; this.show('dialogue');
    const act = 'act' + ((Game.run && Game.run.act) || 1), key = opts.scene || (steps === STORY.prologue ? 'prologue' : steps === STORY.finale ? 'act3' : (STORY.defeat || []).includes(steps) ? 'defeat' : Object.values(STORY.endings || {}).some((e) => e.epilogue === steps) ? 'victory' : act);
    Pic.set($('dl-splash').querySelector('.scene'), sceneList(key));
    if (!opts.keepMusic) Audio2.playMusic(opts.music || 'transmission');
    const q = steps.slice(), flags = P ? P.storyFlags : Game.flags, root = $('dialogue'), flow = $('dl-flow'), figs = $('dl-figs'), more = $('dl-more'); let waiting = false, last = null, tNext = 0; const slot = { L: null, R: null };
    figs.innerHTML = ['L', 'R'].map((s) => `<div class="fig ${s}" data-ink="pic" data-w="5.5" data-k="${s === 'L' ? '0 8 5 -3 -6 4 3 -5' : '4 -3 0 9 -2 -6 6 5'}"><div class="clip"><img alt=""></div><div class="plate" data-ink="cap" data-w="3"><b></b><span></span></div></div>`).join(''); flow.innerHTML = '';
    for (const id of new Set(steps.map((s) => s.who))) if (id && id !== 'narrator') new Image().src = facePath(id);
    const finish = () => { cleanup(); Game.state = prevState === 'dialogue' ? 'map' : prevState; if (done) done(); };
    const next = () => {
      if (waiting) return; more.classList.remove('on');
      while (q.length) {
        const s = q.shift(); if (s.if && !flags[s.if]) continue; if (s.ifnot && flags[s.ifnot]) continue;
        if (s.set) { flags[s.set] = 1; continue; }
        if (s.ending) { cleanup(); if (opts.onEnding) opts.onEnding(); return; }
        if (s.choice) return showChoice(s.choice);
        if (s.who) return showLine(s);
      }
      finish();
    };
    const fit = () => { while (flow.children.length > 1 && flow.scrollHeight > flow.clientHeight + 4) { flow.firstChild.remove(); const b = flow.firstChild; if (b._long) { b._tail = b._long; Ink.redraw(b); } } };
    const seat = (who) => {
      let side = slot.L === who ? 'L' : slot.R === who ? 'R' : who === 'seren' && slot.L == null ? 'L' : slot.L == null && who !== 'seren' && slot.R ? 'L' : last && slot.L === last ? 'R' : last && slot.R === last ? 'L' : slot.L == null ? 'L' : 'R';
      const f = figs.querySelector('.' + side), c = CAST[who], fresh = slot[side] !== who; slot[side] = who;
      if (fresh) { f.style.setProperty('--fc', gou(c.color, 0.5)); const im = f.querySelector('img'); Pic.set(im, faceList(who)); im.alt = c.name; f.querySelector('b').textContent = c.name; f.querySelector('span').textContent = c.title || ''; f.classList.remove('slam'); void f.offsetWidth; f.classList.add('slam'); }
      for (const g of figs.children) { const on = g === f; g.classList.toggle('on', on); g.classList.toggle('off', !on && !!slot[g.classList.contains('L') ? 'L' : 'R']); }
      return side;
    };
    const showLine = (s) => {
      const who = CAST[s.who] ? s.who : 'narrator', c = CAST[who], narr = who === 'narrator', d = document.createElement('div');
      if (who !== last) flow.innerHTML = ''; else for (const o of flow.children) o.classList.add('old');
      if (narr) { for (const g of figs.children) g.classList.remove('on', 'off'); if (last !== who) slot.L = slot.R = null; d.className = 'cap narr'; d.dataset.ink = 'cap'; d.dataset.w = 3; d.textContent = s.text; flow.appendChild(d); }
      else { const side = seat(who); d.className = 'bal ' + side + (who === 'comms' ? ' radio' : ''); d.dataset.ink = who === 'comms' ? 'jag' : 'bal'; d.textContent = s.text; const first = !flow.children.length; flow.appendChild(d); const w = d.offsetWidth; d._long = { x: side === 'L' ? Math.min(w * 0.8, innerWidth * 0.6) : Math.max(w * 0.2, w - innerWidth * 0.6), y: -44 }; d._tail = first ? d._long : { x: side === 'L' ? w * 0.3 : w * 0.7, y: -19 }; d.style.setProperty('--tx', side === 'L' ? '65%' : '35%'); }
      last = who; fit(); more.classList.toggle('on', true); tNext = performance.now(); Audio2.play('blip', 0.16, narr ? 1.3 : 1.9, 0.02);
    };
    const showChoice = (list) => {
      waiting = true; root.classList.add('choosing');
      const clear = () => { for (const b of [...flow.querySelectorAll('.choice')]) b.remove(); root.classList.remove('choosing'); };
      for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.dataset.ink = 'slip'; b.textContent = o.text;
        b.onclick = (ev) => { ev.stopPropagation(); Audio2.play('click', 0.5); if (o.set) flags[o.set] = 1; waiting = false; clear(); q.unshift(...(o.next || [])); next(); }; flow.appendChild(b); }
      while (flow.children.length > list.length && flow.scrollHeight > flow.clientHeight + 4) flow.firstChild.remove(); const b = flow.firstChild; if (b._long) { b._tail = b._long; Ink.redraw(b); }
    };
    const onClick = () => { if (performance.now() - tNext > 110) next(); };
    const onKey = (e) => { if (['Space', 'Enter'].includes(e.code) && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); onClick(); } };
    const skip = (ev) => { ev.stopPropagation(); if (waiting) return; // forward to the next choice or ending, applying silent flags
      while (q.length) { const s = q[0]; if (s.choice || s.ending) break; q.shift(); if (s.set && (!s.if || flags[s.if])) flags[s.set] = 1; }
      next(); };
    const cleanup = () => { more.classList.remove('on'); root.classList.remove('choosing'); root.removeEventListener('click', onClick); removeEventListener('keydown', onKey); $('dl-skip').onclick = null; if (this._dlg === cleanup) this._dlg = null; };
    this._dlg = cleanup; root.addEventListener('click', onClick); addEventListener('keydown', onKey); $('dl-skip').onclick = skip; next();
  },

  // ---------------- Map: js/map.js replaces UI.map ----------------
  map() { console.error('js/map.js is missing'); },
  nodeInfo(n) {
    const A = STORY.acts[Game.run.act - 1];
    if (n.type === 'boss') return { name: this.titleCase(A.boss.name), short: '', color: '#ff2a2a', sub: A.boss.title, blurb: 'The end of the act.', art: [UIA + `ship_boss_${Game.run.act}.webp`] };
    if (n.veiled) return { name: 'Unknown', short: 'Unknown', color: '#8a7a5a', blurb: 'Your scanners find nothing they will admit to.', art: [] };
    const T = NODE[n.type] || NODE.battle, D = n.cap && captain(n.cap);
    return { name: D ? D.name : T.name, short: T.name, color: T.color, sub: D ? T.name + '. ' + (D.sub || '') : '', blurb: T.blurb || '', art: D ? [UIA + `ship_${D.spr}.webp`] : [] };
  },

  // ---------------- Drafts ----------------
  cardHTML(u, used, o = {}) {
    const live = u.form && !o.plain, n = P.ups[u.id] || 0, k = o.emb || emblemFor(u, used), t = ((Ink.hash(u.id || u.name) % 9) - 4) + 'deg';
    return `<div class="clip"><div class="scn">${scenery(u, 150, 180)}${live ? `<canvas class="shots" data-form="${u.id}" width="300" height="276"></canvas>` : ''}</div>${SLASH}</div><div class="tx"><h3>${esc(u.name)}</h3><div class="ds">${icons(esc(u.desc))}</div>${o.plain ? '' : hintsFor(u)}<div class="tags">${[...new Set(u.tags)].map(tagName).map(esc).join(', ')}</div></div>
      ${`<img class="em${live ? ' hi' : ''}" style="--tilt:${t}" src="${emb(k, u.rarity === 'common')}" alt="" draggable="false">`}${badge(u)}<div class="rar" data-ink="${{ epic: 'burst', legendary: 'burst' }[u.rarity] || 'tab'}" data-w="2.8">${o.rar || RARN[u.rarity] + (u.max > 1 ? ` ${n}/${u.max}` : '')}</div>`;
  },
  deal(items, onPick) {
    const box = $('dr-cards'); box.innerHTML = ''; box.className = 'cards'; let picked = false;
    items.forEach((it, i) => {
      const b = document.createElement('button'); b.className = 'up ' + (it.rarity || 'common'); b.dataset.ink = 'card'; b.dataset.seed = it.seed || i; if (it.rarity === 'epic' || it.rarity === 'legendary') b.dataset.w = 6; b.dataset.k = ['0 0 -3 5 0 -2 2 0', '3 3 0 -2 -4 0 0 4', '0 -2 -2 4 0 0 4 -3'][i % 3]; b.innerHTML = it.html;
      b.onclick = () => { if (picked) return; picked = true; Audio2.play('power', 0.5); b.classList.add('pick'); box.classList.remove('deal'); box.classList.add('drop'); if (REDUCED) onPick(it); else setTimeout(() => onPick(it), 330); };
      box.appendChild(b);
    });
    for (const c of box.querySelectorAll('canvas.shots')) try { formPreview(c, c.dataset.form); } catch (e) { /* a picture, nothing more */ }
    void box.offsetWidth; box.classList.add('deal');
  },
  small(text, fn, cls = '') { const b = document.createElement('button'); b.className = 'btn small ' + cls; b.dataset.ink = 'btn'; b.innerHTML = text; b.onclick = fn; $('dr-row').appendChild(b); return b; },
  draft(title, sub, ups, onPick, extra = {}) {
    const prev = extra._prev || Game.state; Game.state = 'draft'; this.show('draft');
    setTitle($('dr-title'), title); $('dr-sub').innerHTML = icons(esc(sub)); $('dr-row').innerHTML = '';
    const back = () => { Game.state = prev === 'draft' ? 'map' : prev; }; let shown = ups;
    const render = (list) => {
      shown = list; const used = new Set();
      this.deal(list.map((u) => ({ u, seed: u.id, rarity: u.rarity, html: this.cardHTML(u, used) })), (it) => { if (Game.state !== 'draft') return; Player.grant(P, it.u.id); back(); onPick(it.u); });
      if (!list.length) $('dr-cards').innerHTML = '<div class="cap none-left" data-ink="cap">Nothing left to learn here. Take some salt instead.</div>';
    };
    render(ups); let cost = extra.rerollCost || 15;
    if (extra.reroll !== false) {
      const rb = this.small('', () => { if (P.salt < cost) return; P.salt -= cost; cost += 10; upd(); Audio2.play('click', 0.5); render(extra.regen ? extra.regen() : Player.draft(P, ups.length || 3)); });
      const upd = () => { rb.innerHTML = `Redraw ${salt(cost)}`; rb.disabled = P.salt < cost; }; upd();
    }
    this.small(`Pass +${salt(extra.skipSalt ?? 10)}`, () => { P.salt += extra.skipSalt ?? 10; back(); onPick(null); });
    if (extra.buildBtn !== false) this.small('Build', () => this.build(() => this.draft(title, sub, shown, onPick, Object.assign({}, extra, { rerollCost: cost, _prev: prev })), true));
  },
  weaponChoice(onDone) {
    const prev = Game.state; Game.state = 'draft'; this.show('draft');
    setTitle($('dr-title'), 'New armament'); $('dr-sub').textContent = 'Replace your main gun. Its level carries over.'; $('dr-row').innerHTML = '';
    const opts = shuffle(Object.keys(WEAPONS).filter((w) => w !== P.weapon)).slice(0, 3), used = new Set(), back = () => { Game.state = prev === 'draft' ? 'map' : prev; };
    this.deal(opts.map((w) => { const D = WEAPONS[w], u = { id: w, name: D.name, desc: D.desc, tags: D.tags, rarity: 'epic', elem: D.elem === 'kinetic' ? null : D.elem }; return { w, seed: w, rarity: 'epic', html: this.cardHTML(u, used, { plain: 1, rar: esc(ELEMENTS[D.elem].name) }) }; }), (it) => { Game.setWeapon(it.w); back(); onDone(); });
    this.small('Keep ' + esc(WEAPONS[P.weapon].name), () => { back(); onDone(); });
  },

  // ---------------- Panels: places, events, market, last pages, books ----------------
  // Other files pass simple markup (h2, .sub, .cards > .card, .row); it is reset here as a page. kind: place, event, market, book, end.
  panel(html, bind, kind, place, scene) {
    const p = $('panel'), run = Game.run; if (!kind) kind = /placehead/.test(html) ? 'place' : /go-again|id="end-t"|data-k="/.test(html) ? 'end' : /st-back/.test(html) ? 'book' : 'event';
    p.dataset.kind = kind; p.innerHTML = kind === 'market' || kind === 'book' ? html : icons(html); p.scrollTop = 0;
    if (!p.querySelector('.bk') && kind !== 'market') this.reset(p, kind, place, scene);
    for (const b of p.querySelectorAll('.btn:not([data-ink])')) b.dataset.ink = 'btn';
    this.show('panel'); if (bind) bind(p);
  },
  reset(p, kind, place, scene) {
    const run = Game.run, h2 = p.querySelector('h2'), title = h2 ? h2.textContent : '', sub = p.querySelector('.sub'), subH = sub ? sub.innerHTML : '', cards = p.querySelector('.cards'), row = p.querySelector('.row:not(.muted)'), purse = p.querySelector('.row.muted'), list = p.querySelector('.list');
    if (cards) { cards.className = 'opts cards'; for (const c of cards.querySelectorAll('.card')) { c.className = 'opt card'; c.dataset.ink = 'slip'; const cc = c.style.getPropertyValue('--c').trim(); if (cc) c.style.setProperty('--c', gou(cc, 0.52, 0.66)); c.style.opacity = ''; const n = c.querySelector('.nm'); if (n) n.outerHTML = `<h3>${n.innerHTML}</h3>`; } }
    if (purse) { purse.className = 'purse'; purse.innerHTML = this.purseHTML(); }
    const el = (h) => { const t = document.createElement('div'); t.innerHTML = h; return t.firstElementChild; }, out = [];
    if (kind === 'book') { p.innerHTML = ''; const bk = el(`<div class="bk"><h2 class="pg-h brush">${letter(title)}</h2><div class="leaf" data-ink="leaf"></div></div>`); bk.querySelector('.leaf').appendChild(list); if (row) bk.appendChild(row); p.appendChild(bk); return; }
    if (kind === 'end') {
      const dead = /go-again/.test(p.innerHTML), page = el('<div class="last" data-ink="pic" data-w="5.5"><div class="clip"><img class="scene" alt=""></div></div>'), h = el(`<h2 class="brush" aria-label="${esc(title)}">${letter(title)}</h2>`); page.appendChild(h);
      Pic.set(page.querySelector('img'), sceneList(dead ? 'defeat' : cards ? 'act3' : 'victory'));
      const st = subH.split(' · '); if (st.length > 2) { page.appendChild(el(`<div class="tally">${st.map((s) => { const m = /^(.*?)(\d+)(.*)$/.exec(s); return m ? `<div data-ink="cap"><b>${m[2]}</b>${(m[1] + m[3]).trim().toLowerCase().replace('ships destroyed', 'ships').replace('convergences', 'converged')}</div>` : ''; }).join('')}</div>`)); } else if (subH) page.appendChild(el(`<p class="cap" data-ink="cap">${subH}</p>`));
      const won = list ? [...list.children].map((l) => l.textContent.replace(/^★\s*/, '')) : []; if (won.length) page.appendChild(el(`<div class="won">${won.map((w) => `<span data-ink="tab">${esc(w)}</span>`).join('')}</div>`));
      if (cards) page.appendChild(cards); if (row) page.appendChild(row); p.innerHTML = ''; p.appendChild(page); return;
    }
    if (!place) place = /Derelict|Wreck/i.test(title) ? 'derelict' : /Sanctum|Shrine/i.test(title) ? 'shrine' : /Vault/i.test(title) ? 'vault' : /Observator/i.test(title) ? 'observatory' : /Arena|Ring|Pit/i.test(title) ? 'arena' : (run && run.map && run.pos != null && run.map.nodes[run.pos].type) || '';
    const face = p.querySelector('[data-face]'), c = face && CAST[face.dataset.face];
    const v = el(`<div class="vista" data-ink="pic" data-w="5.5"><div class="clip"><img class="scene" alt=""></div>${c && facePath(face.dataset.face) ? `<div class="who2" data-ink="pic" data-w="5" data-k="14 0 0 0 0 0 -14 0" style="--fc:${gou(c.color, 0.5)}"><div class="clip">${Pic.tag(faceList(face.dataset.face), 'alt=""')}</div></div>` : ''}</div>`);
    Pic.set(v.querySelector('.scene'), sceneList(scene || place)); out.push(v, el(`<h2 class="pg-t brush" aria-label="${esc(title)}">${letter(title)}</h2>`)); if (subH) out.push(el(`<p class="pg-s cap" data-ink="cap">${subH}</p>`)); if (cards) out.push(cards); if (purse) out.push(purse); if (row) out.push(row);
    p.innerHTML = ''; p.append(...out);
  },
  purseHTML() { return `<span>${IC('hull')} ${Math.ceil(P.hp)}/${P.S.maxHp}</span><span>${salt(P.salt)}</span>${Game.run && Game.run.keys ? `<span>${IC('key')} ${Game.run.keys}</span>` : ''}`; },
  event(ev, done) {
    const who = castOf(ev.face), c = CAST[who] || CAST.narrator, scene = ev.scene;
    const options = () => {
      Game.state = 'event';
      const opts = ev.options.map((o, i) => {
        const dis = !((!o.req || !o.req.salt || P.salt >= o.req.salt) && (!o.req || !o.req.hp || P.hp > o.req.hp));
        return `<button class="card" data-i="${i}" ${dis ? 'disabled' : ''} style="--c:${['#c23b22', '#2f8f8a', '#e0a030', '#7d4bb8'][i % 4]}"><h3>${esc(o.text)}</h3>${o.hint ? `<div class="ds">${esc(o.hint)}</div>` : ''}${o.chance ? `<div class="hint">${Math.round(o.chance * 100)}% chance of success</div>` : ''}${dis ? `<div class="hint">Needs ${o.req.salt ? '◆ ' + o.req.salt : ''}${o.req.hp ? ' more than ' + o.req.hp + ' hull' : ''}</div>` : ''}</button>`;
      }).join('');
      this.panel(`<i data-face="${who || ''}"></i><h2>${esc(ev.title)}</h2><div class="sub">${esc([c.name, c.title].filter(Boolean).join(', '))}</div><div class="cards">${opts}</div><div class="row muted"></div>`, (p) => {
        for (const b of p.querySelectorAll('.opt')) b.onclick = () => {
          if (b.disabled) return; const o = ev.options[+b.dataset.i]; Audio2.play('click', 0.5);
          const win = o.chance == null || Math.random() < o.chance, lines = (win ? o.outcome : o.failOutcome) || [], fx = (win ? o.fx : o.failFx) || {};
          if (o.chance != null) this.toast(win ? 'Success' : 'Failure', win ? '#8dff9a' : '#ff5a4a');
          this.dialogue(lines, () => Game.applyFx(fx, done), { keepMusic: true, scene });
        };
      }, 'event', '', scene);
    };
    this.dialogue(ev.intro, options, { music: 'transmission', scene });
  },
  market(done) {
    Game.state = 'market'; const stock = Game.run.stock || (Game.run.stock = Game.makeStock()), OBJ = { repair: 'hull', core: 'core', weapon: 'heavy', cleanse: 'mask', key: 'key', fold: 'fold' }; let first = true;
    const render = () => {
      const used = new Set(), top = first ? 0 : $('panel').scrollTop; first = false;
      const items = stock.map((it, i) => {
        if (it.sold) return '<div class="good sold" data-ink="slip"><b>Sold</b></div>';
        const u = it.kind === 'up' && UPG[it.id], k = u ? emblemFor(u, used) : OBJ[it.kind] || 'utility', r = u ? u.rarity : 'common';
        return `<button class="good ${r}" data-ink="card" data-seed="g${i}" data-i="${i}" ${P.salt < it.price ? 'disabled' : ''}><div class="clip"><div class="scn">${scenery(u || { id: it.kind }, 170, 100)}</div></div><img class="em" src="${emb(k)}" alt="">${u ? badge(u) : ''}<h3>${esc(u ? u.name : it.name)}</h3>${u ? `<div class="rr">${RARN[u.rarity]}${u.max > 1 ? ` ${P.ups[u.id] || 0}/${u.max}` : ''}</div>` : ''}<div class="ds">${esc(u ? u.desc : it.desc)}</div>${u ? hintsFor(u) : ''}<div class="price" data-ink="tab" data-w="3">${salt(it.price)}</div></button>`;
      }).join('');
      this.panel(`<div class="mk"><div class="por" data-ink="pic" data-w="5" data-k="0 0 -4 4 6 -2 0 0"><div class="clip">${Pic.tag(faceList('rook'), 'alt="Gethin Rook"')}</div></div><div class="say"><div class="bal" data-ink="bal">Everything is for sale. Especially loyalty.</div><h2 class="brush" aria-label="The Mercy of Thieves">${letter('The Mercy of Thieves')}</h2></div></div>
        <div class="purse" data-ink="cap">${this.purseHTML()}</div><div class="goods">${items}</div><div class="row"><button class="btn" id="mk-build">Build</button><button class="btn primary" id="mk-leave">Leave</button></div>`, (p) => {
        const b0 = p.querySelector('.bal'); b0._tail = { x: -22, y: b0.offsetHeight * 0.62 || 40 }; p.scrollTop = top;
        for (const b of p.querySelectorAll('.good[data-i]')) b.onclick = () => {
          const it = stock[+b.dataset.i]; if (it.sold || P.salt < it.price) return;
          if (it.kind === 'up' && !Player.eligible(P, UPG[it.id])) { UI.toast('Your ship cannot mount that', '#ff5a4a'); return; }
          P.salt -= it.price; Audio2.play('pickup', 0.6); if (it.kind !== 'repair' && it.kind !== 'core') it.sold = true;
          if (it.kind === 'up') Player.grant(P, it.id);
          else if (it.kind === 'repair') { P.heal(Math.round(P.S.maxHp * 0.3)); it.price += 15; }
          else if (it.kind === 'core') { gainCore(); it.price += 25; }
          else if (it.kind === 'cleanse') { P.curses = []; Player.recompute(P); }
          else if (it.kind === 'weapon') return this.weaponChoice(() => render());
          else if (it.fx) return Game.applyFx(it.fx, render);
          render();
        };
        $('mk-leave').onclick = () => { Game.run.stock = null; done(); }; $('mk-build').onclick = () => this.build(render, true);
      }, 'market');
    };
    Audio2.playMusic('pulse'); render();
  },
  haven(done) {
    Game.state = 'haven'; const heal = Math.round(P.S.maxHp * 0.35);
    this.panel(`<h2>A Qasirin Haven</h2><div class="sub">A warren cut deep beneath the stormwall. Water is shared here, and the wind cannot follow.</div><div class="cards">
        <button class="card" id="hv-heal" style="--c:#2f8f8a"><h3>Rest</h3><div class="ds">Repair ${heal} hull (${Math.ceil(P.hp)}/${P.S.maxHp}).</div></button>
        <button class="card" id="hv-core" style="--c:#e0a030"><h3>Work the forge</h3><div class="ds">A Power Core: ${esc(WEAPONS[P.weapon].name)} +1 level (now ${P.wlevel}/8).</div></button>
        <button class="card" id="hv-train" style="--c:#c23b22"><h3>Train with Corran</h3><div class="ds">Choose one of three Rare-or-better upgrades.</div></button></div><div class="row muted"></div>`, () => {
      $('hv-heal').onclick = () => { P.heal(heal); Audio2.play('power', 0.5); done(); };
      $('hv-core').onclick = () => { gainCore(); done(); };
      $('hv-train').onclick = () => this.draft('Corran\'s lesson', '“Every weapon is an argument. Learn to win it.”', Player.draft(P, 3, 'rare'), () => done(), { skipSalt: 10 });
    }, 'place', 'haven');
  },

  // ---------------- Pause, build, codex, settings ----------------
  book(title, tabs, tab, body, foot, bind, set) {
    const st = this._tabx || 0;
    this.panel(`<div class="bk"><h2 class="pg-h brush" aria-label="${esc(title)}">${letter(title)}</h2><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}" data-ink="tab" class="${tab === k ? 'cur' : ''}">${n}</button>`).join('')}</div><div class="leaf" data-ink="leaf"><div class="list">${body}</div></div><div class="row">${foot}</div></div>`, (p) => {
      const t = p.querySelector('.tabs'), on = t.querySelector('.cur'); t.scrollLeft = st; if (on) { const a = on.offsetLeft; if (a < t.scrollLeft || a + on.offsetWidth > t.scrollLeft + t.clientWidth) t.scrollLeft = a - 60; }
      for (const b of t.children) b.onclick = () => { this._tabx = t.scrollLeft; Audio2.play('click', 0.35, 0.8); set(b.dataset.t); };
      this.bindSettings(); bind(p);
    }, 'book');
  },
  upLi(u, n, extra = '') { return `<div class="li emb"><img src="${emb(emblemFor(u), u.rarity === 'common')}" alt="" loading="lazy"><b style="color:${pig(RARC[u.rarity], 0.34)}">${esc(u.name)}</b><span class="rr">${n}</span>${extra}<br>${esc(u.desc)}</div>`; },
  el(k) { return `<span style="color:${pig(ELEMENTS[k].color)};font-weight:700">${ELEMENTS[k].name}</span>`; },
  loreHTML() { return '<div class="lore">' + STORY.loreCodex.map((l) => `<div class="li"><b style="color:#8c2a1c">${esc(l.title)}</b><p>${esc(l.text)}</p></div>`).join('') + '</div>'; },
  build(back, fromMenu) {
    const prev = Game.state;
    if (Game.state === 'play') Game.state = 'pause';
    let tab = 'build';
    const render = () => {
      const tabs = [['build', 'Ship'], ['accords', 'Accords'], ['conv', 'Convergences'], ['react', 'Reactions'], ['elems', 'Elements'], ['lore', 'Lore'], ['settings', 'Settings']];
      let body = '';
      if (tab === 'build') {
        const Wd = WEAPONS[P.weapon], S = P.S, st = (n, v) => `<div><span>${n}</span><b>${v}</b></div>`;
        body += `<div class="li"><b style="color:#8c2a1c">${esc(Wd.name)}</b><span class="rr">Level ${P.wlevel}/8</span> ${this.el(Wd.elem)}<br>${esc(Wd.desc)}</div>`;
        { const EV = EVOLUTIONS[P.weapon], u = UPG['f_' + EV.form] || UPG[EV.form]; body += `<div class="li${P.evo ? ' active' : ''}"><b style="color:#8c2a1c">${esc(EV.name)}</b><span class="rr">${P.evo ? 'Evolved' : `${Math.min(2, P.ups[u.id] || 0)}/2, level ${P.wlevel}/${EVO_LEVEL}`}</span><br>${esc(EV.desc)}<br><i class="muted">${esc(Wd.name)} at level ${EVO_LEVEL} with two of ${esc(u.name)}</i></div>`; }
        body += `<div class="li"><b style="color:#8c2a1c">${esc(P.hull.name)}</b><br>${esc(P.hull.desc)}</div>`;
        body += `<div class="li"><div class="stats">${st('Hull', Math.ceil(P.hp) + '/' + S.maxHp)}${st('Armour', S.armor)}${st('Damage', '×' + S.dmg.toFixed(2))}${st('Fire rate', '×' + S.rate.toFixed(2))}${st('Critical', Math.round(S.crit * 100) + '%')}${st('Crit damage', '×' + S.critMult.toFixed(2))}${st('Pierce', '+' + S.pierce)}${st('Extra shots', '+' + S.extraProj)}${st('Shields', S.shieldMax)}${st('Evasion', Math.round(S.dodge * 100) + '%')}${st('Area', '×' + S.area.toFixed(2))}${st('Reactions', '×' + S.reactDmg.toFixed(2))}</div>
          ${ELEMENT_IDS.some((e) => S.infuse[e] > 0) ? 'Infusions: ' + ELEMENT_IDS.filter((e) => S.infuse[e] > 0).map((e) => this.el(e) + ' ' + Math.round(S.infuse[e] * 100) + '%').join(', ') : ''}</div>`;
        if (P.curses.length) body += `<div class="li"><b style="color:#a32c18">Curses</b><br>${P.curses.map(esc).join(', ')}</div>`;
        body += P.aux.map((a) => `<div class="li"><b>${esc(AUX[a].name)}</b><span class="rr">Auxiliary</span><br>${esc(AUX[a].desc)}</div>`).join('');
        body += Object.entries(P.ups).filter(([id]) => UPG[id] && !UPG[id].aux).map(([id, n]) => this.upLi(UPG[id], n > 1 ? '×' + n : '')).join('') || '<div class="li intro">No upgrades yet.</div>';
      } else if (tab === 'accords') {
        body += '<div class="li intro">Accords count tags across your weapon (its element counts twice), auxiliaries and upgrades. Reach a threshold to raise that banner.</div>';
        body += Object.entries(ACCORDS).map(([t, a]) => [t, a, (P.tags || {})[t] || 0]).sort((x, y) => y[2] - x[2]).map(([t, a, c]) => {
          const max = a.tiers[a.tiers.length - 1][0], col = pig(TAGC[t] || '#e8b35a', 0.36);
          return `<div class="li${P.accordsActive[t] ? ' active' : ''}"><b style="color:${pig(TAGC[t] || '#e8b35a')}">${esc(a.name)}</b><span class="rr">${esc(tagName(t))} ${c}</span><div class="bar" style="--c:${col}"><i style="width:${Math.min(100, c / max * 100)}%"></i></div>${a.tiers.map(([n, d]) => `<div class="tier${c >= n ? ' on' : ''}">${n}. ${esc(d)}</div>`).join('')}</div>`;
        }).join('');
      } else if (tab === 'conv') {
        body += '<div class="li intro">Convergences are named combinations. Assemble every piece to wake them.</div>';
        body += CONVERGENCES.map((cv) => { const [h, t] = Player.convProgress(P, cv); return [cv, h, t, P.convActive.includes(cv.id)]; }).sort((a, b) => b[1] / b[2] - a[1] / a[2]).map(([cv, h, t, act]) => {
          const seen = Codex.data.conv[cv.id];
          const parts = [cv.need.weapon && 'Weapon: ' + WEAPONS[cv.need.weapon].name, cv.need.aux && 'Auxiliary: ' + AUX[cv.need.aux].name, cv.need.hull && 'Hull: ' + HULLS[cv.need.hull].name, ...(cv.need.ups || []).map((r) => { const [id, n] = r.split(':'); return UPG[id].name + (n ? ' ×' + n : ''); })].filter(Boolean);
          return `<div class="li${act ? ' active' : ''}${h === 0 && !seen ? ' locked' : ''}"><b style="color:${act ? '#a32c18' : '#1a1117'}">${esc(cv.name)}</b><span class="rr">${h}/${t}</span><br>${esc(cv.desc)}<br><i class="muted">${parts.map(esc).join(', ')}</i></div>`;
        }).join('');
      } else if (tab === 'react') {
        body += '<div class="li intro">Put two different statuses on one enemy and they react.</div>';
        body += Object.entries(REACTIONS).map(([k, r]) => { const [a, b] = k.split('+'), seen = Codex.data.reaction[k], amp = P.S.reactAmp[k] || 1; return `<div class="li${seen ? '' : ' locked'}"><b style="color:${pig(r.color)}">${esc(r.name)}</b>${amp > 1 ? `<span class="rr">×${amp.toFixed(1)}</span>` : ''}<br>${this.el(a)} and ${this.el(b)}. ${esc(r.desc)}</div>`; }).join('');
      } else if (tab === 'elems') body += Object.entries(ELEMENTS).map(([k, e]) => `<div class="li emb"><img src="${UIA}em_${k}.webp" alt=""><b style="color:${pig(e.color)}">${esc(e.name)}</b>${e.status ? `<span class="rr">${esc(e.status)}</span>` : ''}<br>${esc(e.desc)}</div>`).join('');
      else if (tab === 'lore') body += this.loreHTML();
      else if (tab === 'settings') body += UI.settingsHTML();
      const inRun = Game.run && fromMenu !== 'title';
      this.book(prev === 'play' ? 'Paused' : 'Ship’s book', tabs, tab, body, `${inRun && prev === 'play' ? '<button class="btn" id="bd-quit">Abandon</button>' : ''}<button class="btn primary" id="bd-back">${prev === 'play' ? 'Resume' : 'Back'}</button>`, () => {
        $('bd-back').onclick = () => { if (prev === 'play') { Game.state = 'play'; this.hideAll(); } else back(); };
        if ($('bd-quit')) $('bd-quit').onclick = () => { if ($('bd-quit').dataset.sure) { Game.clearSave(); Game.run = null; C.battle = null; C.sched = []; Game.state = 'title'; P = null; this.title(); } else { $('bd-quit').dataset.sure = 1; $('bd-quit').textContent = 'End this run?'; } };
      }, (t) => { tab = t; render(); });
    };
    render();
  },
  settingsHTML() {
    const left = !!store.get('vf_left', 0), F = typeof FEEL !== 'undefined' ? FEEL : null;
    return `<div class="li"><b style="color:#8c2a1c">Sound</b><div class="slider"><span>Music</span><input type="range" id="vol-m" min="0" max="1" step="0.05" value="${Audio2.vol.music}" aria-label="Music volume"></div><div class="slider"><span>Effects</span><input type="range" id="vol-s" min="0" max="1" step="0.05" value="${Audio2.vol.sfx}" aria-label="Effects volume"></div>${F ? `<div class="slider"><span>Shake</span><input type="range" id="st-shake" min="0" max="1.5" step="0.1" value="${F.shake}" aria-label="Screen shake"></div>` : ''}</div>
      <div class="li"><b style="color:#8c2a1c">Surge button</b><div class="pickrow" id="st-hand"><button class="btn small${left ? ' on primary' : ''}" data-l="1">Left hand</button><button class="btn small${left ? '' : ' on primary'}" data-l="0">Right hand</button></div></div>
      <div class="li"><b style="color:#8c2a1c">Difficulty</b><br><span class="muted">For the next run.</span><div class="pickrow" id="st-diff"></div><div id="st-diffd" class="muted"></div></div>
      <div class="li"><b style="color:#8c2a1c">Controls</b><br>Drag anywhere to fly; the ship follows your finger’s movement, not its place. Fire is automatic. Tap the bolt to Surge. Double-tap blinks if you own the Fold-Engine. On a keyboard: WASD or arrows, P or Esc for this book.</div>`;
  },
  bindSettings() {
    if ($('vol-m')) $('vol-m').oninput = (e) => Audio2.setVol('music', +e.target.value);
    if ($('vol-s')) $('vol-s').oninput = (e) => Audio2.setVol('sfx', +e.target.value);
    if ($('st-shake')) $('st-shake').oninput = (e) => { FEEL.shake = +e.target.value; store.set('vf_feel', { shake: FEEL.shake, hitstop: FEEL.hitstop }); };
    if ($('st-hand')) for (const b of $('st-hand').children) b.onclick = () => { store.set('vf_left', +b.dataset.l); for (const q of ['surgebtn', 'deflectbtn']) $(q).classList.toggle('lefty', b.dataset.l === '1'); for (const o of $('st-hand').children) for (const k of ['on', 'primary']) o.classList.toggle(k, o === b); };
    if ($('st-diff')) this.diffPicker($('st-diff'), $('st-diffd'), 'btn small');
  },
  codex() {
    const d = Codex.data;
    const nR = Object.keys(d.reaction).length, nC = Object.keys(d.conv).length;
    let tab = 'lore';
    const render = () => {
      let body = '';
      if (tab === 'react') body = Object.entries(REACTIONS).map(([k, r]) => `<div class="li${d.reaction[k] ? '' : ' locked'}"><b style="color:${pig(r.color)}">${d.reaction[k] ? esc(r.name) : 'Not yet seen'}</b><br>${k.split('+').map((e) => this.el(e)).join(' and ')}. ${d.reaction[k] ? esc(r.desc) : ''}</div>`).join('');
      if (tab === 'conv') body = CONVERGENCES.map((c) => `<div class="li${d.conv[c.id] ? '' : ' locked'}"><b style="color:#1a1117">${d.conv[c.id] ? esc(c.name) : 'Not yet found'}</b>${d.conv[c.id] ? '<br>' + esc(c.desc) : ''}</div>`).join('');
      if (tab === 'ups') body = UPGRADES.map((u) => this.upLi(u, RARN[u.rarity] + (u.max > 1 ? ', up to ' + u.max : ''))).join('');
      if (tab === 'weapons') body = Object.values(WEAPONS).map((w) => `<div class="li"><b style="color:${pig(ELEMENTS[w.elem].color)}">${esc(w.name)}</b><span class="rr">${ELEMENTS[w.elem].name}</span><br>${esc(w.desc)}<br><i class="muted">${esc(w.lore)}</i></div>`).join('') + Object.values(AUX).map((a) => `<div class="li"><b>${esc(a.name)}</b><span class="rr">Auxiliary</span><br>${esc(a.desc)}</div>`).join('');
      if (tab === 'lore') body = this.loreHTML();
      if (tab === 'endings') body = Object.entries(STORY.endings).map(([k, e]) => `<div class="li${d.ending[k] ? ' active' : ' locked'}"><b>${d.ending[k] ? esc(e.name) : 'Unwritten'}</b></div>`).join('') + `<div class="li">Furthest act reached: ${d.bestAct || 0}. Victories: ${d.wins || 0}.</div>`;
      if (tab === 'credits') body = CREDITS.map((c) => `<div class="li"><b style="color:#8c2a1c">${esc(c[0])}</b><br>${esc(c[1])}<br><span class="muted">${esc(c[2])}</span></div>`).join('');
      if (tab === 'settings') body = UI.settingsHTML();
      const tabs = [['lore', 'Lore'], ['react', `Reactions ${nR}/${Object.keys(REACTIONS).length}`], ['conv', `Convergences ${nC}/${CONVERGENCES.length}`], ['ups', 'Upgrades'], ['weapons', 'Arsenal'], ['endings', 'Endings'], ['credits', 'Credits'], ['settings', 'Settings']];
      this.book('Codex', tabs, tab, body, '<button class="btn primary" id="cx-back">Close</button>', () => { $('cx-back').onclick = () => this.title(); }, (t) => { tab = t; render(); });
    };
    render();
  },
  togglePause() {
    if (Game.state === 'play') { Audio2.play('click', 0.4); this.build(null, true); }
    else if (Game.state === 'pause') { Game.state = 'play'; this.hideAll(); }
  },
};
{ // Surge: its own finger, never the one that is steering.
  const sb = $('surgebtn');
  sb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const f = window.trySurge || (typeof trySurge === 'function' ? trySurge : null); if (f) f(); });
  const db = $('deflectbtn'); db.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (window.tryDeflect) tryDeflect(); });
  for (const q of [sb, db]) for (const t of ['touchstart', 'click', 'dblclick']) q.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, { passive: false });
Ink.watch($('frame'));
  // decode what a first draft will need before it is asked for
  addEventListener('load', () => setTimeout(() => { for (const n of ['em_reaction', 'em_mask', 'em_kinetic_1', 'em_hull_1', 'em_thermal_1', 'ship_p_kestrel']) new Image().src = UIA + n + '.webp'; }, 900));
}
const CREDITS = [
  ['Drawing', 'Ships, people, places, map, emblems and lettering drawn for this game', 'Original'],
  ['Type', 'Based on Chela One (LatinoType), Shantell Sans (Shantell Martin, Arrow Type) and Londrina Solid (Marcelo Magalhães)', 'SIL Open Font License'],
  ['Music and sound', 'Composed and synthesised for this game', 'Original'],
  ['Portraits', 'Posed on the MakeHuman base mesh, then drawn for this game', 'CC0, makehumancommunity.org'],
  ['Engine', 'three.js by the three.js authors', 'MIT License'],
];
// Run a drawing function against another 2D context (for previews).
function swapCtx(g, fn) { const old = ctx; try { ctxRef.set(g); fn(); } finally { ctxRef.set(old); } }
window.UI = UI;
