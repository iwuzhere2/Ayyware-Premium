// AUDIO: layered effects, stem-based score, ducking and a limiter. Sounds are made by tools/audio (see assets/music/LICENSE-audio.txt).
// Everything runs through one AudioContext, so iOS volume, mute recovery and seamless loops all work.
//   play(name, vol, rate, gap, x)   any name in assets/sfx/sfx.json, or an old name; x = game x (0..540) for stereo
//   hold(name, vol)                 a looped sound; call it while it lasts (each frame or shot) and it fades by itself
//   playMusic(track)                title map dialogue haven act1 act2 act3 boss, or an old name; setIntensity(0..1) brings the layers in
window.Audio2 = (() => {
  const SFX = 'assets/sfx/', MUS = 'assets/music/', HIJ = [0, 1, 4, 5, 7, 8, 10];
  const TRACK = { sector: 'map', transmission: 'dialogue', pulse: 'haven', urgent: 'boss' };
  const TRANS = { act2: -3, act3: -1 }; // tonal effects are in D; follow the key of the score
  const CAP = { w: 7, hit: 5, die: 7, dl: 5, ef: 4, el: 4, react: 3, pk: 5, ui: 6, graze: 3 };
  // music dB, seconds held, and whether player guns step back as well
  const DUCK = [[/^(boss_|surge_(k|s|b|w)|death|victory|defeat|act$|converge)/, -9, 1.6, 1], [/^warn_|^laser_fire|^ram_go|^horn/, -5, .55, 1], [/^(die_l|bolt_hit|mine_blow|part_break|implode|hurt|ui_stamp)/, -5, .3, 1], [/^(wrath|levelup|clear|oath_|pk_core|fold_map|surge_ready)/, -4, .7, 0]];
  const LAZY = /^(boss_|surge_|amb_|lp_|victory|defeat|act$|clear|death|oath|converge|horn|fold_map)/;
  const db = (x) => Math.pow(10, x / 20), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), now = () => performance.now();
  const G = { // game globals are script-scoped, and absent in tools
    get P() { try { return P; } catch (e) { return null; } }, get C() { try { return C; } catch (e) { return null; } }, get Game() { try { return Game; } catch (e) { return null; } },
    get act() { const g = this.Game; return cl((g && g.run && g.run.act) || 1, 1, 3); },
  };
  const readVol = () => { try { return Object.assign({ music: 0.5, sfx: 0.6 }, JSON.parse(localStorage.getItem('vf_vol')) || {}); } catch (e) { return { music: 0.5, sfx: 0.6 }; } };
  const A = {
    ctx: null, buffers: {}, last: {}, vol: readVol(), music: null, musicName: null, intensity: 0.4,
    list: null, tracks: null, _wait: {}, _on: {}, _n: {}, _loops: {}, _pos: {}, _cache: new Map(), _tok: 0, _gest: -1e9, _setAt: -1e9,

    init() {
      if (this.ctx) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older iOS */ }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
      const c = this.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
      const comp = (th, kn, ra, at, re, to) => { const n = c.createDynamicsCompressor(); n.threshold.value = th; n.knee.value = kn; n.ratio.value = ra; n.attack.value = at; n.release.value = re; n.connect(to); return n; };
      // last stage: a limiter, then a soft clip that nothing can pass
      const clip = c.createWaveShaper(), N = 2049, cv = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); cv[i] = a < 0.8 ? x : Math.sign(x) * (0.8 + 0.17 * Math.tanh((a - 0.8) / 0.17)); } clip.curve = cv; clip.connect(c.destination);
      this.out = g(0.86, clip); const lim = comp(-4, 3, 20, 0.002, 0.14, this.out);
      this.master = g(this.vol.sfx, lim); const glue = comp(-16, 10, 3, 0.004, 0.12, g(0.82, this.master));
      this.bus = { gun: g(1, glue), fx: g(1, glue), top: g(1, this.master) };
      this.musGain = g(this.vol.music * 1.6, lim); this.duckGain = g(1, this.musGain);
      this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 20000; this.tone.Q.value = 0.3; this.tone.connect(this.duckGain);
      const j = (u) => fetch(u).then((r) => r.json());
      this._ready = Promise.all([j(SFX + 'sfx.json'), j(MUS + 'loops.json')]).then(([a, b]) => {
        this.list = a; this.tracks = b;
        const q = Object.keys(a).filter((n) => !LAZY.test(n)).sort((x, y) => /^(ui|w_)/.test(y) - /^(ui|w_)/.test(x)), next = () => { const n = q.shift(); if (n) this.load(n).then(next); }; for (let i = 0; i < 5; i++) next();
      }).catch(() => {});
      const wake = () => { this._gest = now(); if (c.state !== 'running' && !document.hidden) c.resume().catch(() => {}); };
      for (const e of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(e, wake, { capture: true, passive: true }); // iOS counts these as gestures, not pointerdown
      document.addEventListener('visibilitychange', () => { document.hidden ? c.suspend().catch(() => {}) : c.resume().catch(() => {}); });
      window.addEventListener('pageshow', () => { if (c.state !== 'running') c.resume().catch(() => {}); });
      this._gest = now(); if (c.state !== 'running') c.resume().catch(() => {});
      setInterval(() => this._tick(), 100);
    },
    _pack() { return this._pk = this._pk || fetch('assets/packs/sfx.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); }, // one bundle when hosted, single files otherwise
    _sfx(n) { return this._pack().then((P) => { const b = P[n]; if (!b) return this._file(SFX + n + '.mp3'); const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Promise((ok, no) => this.ctx.decodeAudioData(u.buffer, ok, no)); }); },
    _file(url) { return fetch(url).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no))); },
    // Decoders disagree about MP3 lead-in, so measure it.
    load(n) {
      if (!this.list || !this.list[n]) return Promise.resolve();
      return this._wait[n] = this._wait[n] || Promise.all(Array.from({ length: this.list[n][0] }, (_, i) => this._sfx(n + '_' + (i + 1)))).then((bs) => {
        for (const b of bs) { if (this.list[n][2]) continue; const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.0012) i++; b.lead = Math.max(0, i / b.sampleRate - 0.001); }
        this.buffers[n] = bs;
      }).catch(() => { delete this._wait[n]; });
    },
    prep(...names) { if (this._ready) this._ready.then(() => { for (const n of names) this.load(n); }); },

    play(n, vol = 1, rate = 1, gap = 0.05, x = null) {
      if (!this.ctx || !this.list) return;
      if (!this.list[n] || n === 'hit' || n === 'victory') { const o = this._old(n, vol, rate); if (!o) return; [n, vol, rate] = o; if (gap === 0.05 && /^w_/.test(n)) gap = 0.07; }
      this._go(n, vol, rate, gap, x);
    },
    _go(n, vol = 1, rate = 1, gap = 0.04, x = null) {
      const c = this.ctx, m = this.list && this.list[n]; if (!c || !m || document.hidden) return;
      if (c.state !== 'running' && now() - this._gest > 700) return;
      const t = c.currentTime; if (this.last[n] != null && t - this.last[n] < gap) return;
      const bs = this.buffers[n]; if (!bs) { const t0 = now(), late = LAZY.test(n) ? 1500 : 250; this.last[n] = t; this.load(n).then(() => { if (this.buffers[n] && now() - t0 < late) { this.last[n] = null; this._go(n, vol, rate, 0, x); } }); return; }
      const fam = n.split('_')[0], live = this._on[fam] = this._on[fam] || new Set();
      if (live.size >= (CAP[fam] || 9)) { if (/^(w|hit|ef|graze|pk)$/.test(fam)) return; const v = live.values().next().value; live.delete(v); try { v.g.gain.setTargetAtTime(0, t, 0.02); v.s.stop(t + 0.1); } catch (e) { /* ended */ } }
      this.last[n] = t; let i = Math.floor(Math.random() * bs.length); if (bs.length > 1 && i === this._n[n]) i = (i + 1) % bs.length; this._n[n] = i;
      const b = bs[i], s = c.createBufferSource(), g = c.createGain(), v = { s, g };
      s.buffer = b; s.playbackRate.value = rate * (m[1] ? Math.pow(2, (TRANS[this.musicName] || 0) / 12) : 0.965 + Math.random() * 0.07); g.gain.value = vol;
      let to = /^(w|hit|ef)$/.test(fam) ? this.bus.gun : /^(warn|ui|surge|victory|defeat|act|clear|boss|laser)$/.test(fam) ? this.bus.top : this.bus.fx;
      if (x != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = cl((x - 270) / 270, -1, 1) * 0.55; g.connect(p); p.connect(to); v.p = p; } else g.connect(to);
      s.connect(g); s.start(0, b.lead || 0); live.add(v); s.onended = () => { live.delete(v); g.disconnect(); if (v.p) v.p.disconnect(); };
      if (vol > 0.3) for (const [re, d, hold, guns] of DUCK) if (re.test(n)) { this.duck(d, hold, guns); break; }
    },
    // Old call sites keep working: the name and pitch they used tell us which moment it was.
    _old(n, v, r) {
      const P = G.P, C = G.C, hull = (P && P.hullId) || 'kestrel', near = (a) => Math.abs(r - a) < 0.02;
      switch (n) {
        case 'shoot': return ['w_' + ({ veyllance: 'veyl', arccaster: 'arc' }[P && P.weapon] || (P && P.weapon) || 'pulse'), 1, 1].map((q) => (this.list[q] || typeof q !== 'string' ? q : 'w_pulse'));
        case 'zap': return near(0.7) ? ['laser_fire', 1, 1] : ['w_arc', 1, r];
        case 'blip': return r > 2 ? ['ui_type', 1, 1] : near(0.6) ? ['ward_hit', 1, 1] : ['w_blight', 1, 1];
        case 'hit': return ['hurt', 1, 1]; // the player's wound; an enemy being struck is 'hit_tick'
        case 'hit_tick': return ['hit', v, r];
        case 'explode': return ['die_s', 1, r];
        case 'boom': return near(2) ? ['w_rail', 1, 1] : near(1.6) ? ['bolt_hit', 0.8, 1] : near(0.6) ? [v > 0.8 ? 'death' : 'boss_phase', 1, 1] : v > 0.55 && near(1.2) && P && P.surging > 0 ? null : ['die_l', 0.8, r];
        case 'warp': if (near(1.4)) return ['w_rift', 1, 1]; if (near(1.8)) return ['w_wave', 1, 1];
          if (near(0.7) && P && P.surging > 0) return ['surge_' + hull, 1, 1];
          if (near(0.6)) { const b = C && C.bossRef; if (b && b.charge) return ['ram_go', 1, 1]; this.bossIn(b); return null; }
          return [G.Game && G.Game.state === 'play' ? 'fold' : 'fold_map', 1, 1];
        case 'pickup': return near(1.5) ? ['pk_xp', 1, 1] : v > 0.5 ? ['ui_buy', 1, 1] : ['pk_salt', 1, r];
        case 'power': return near(1.4) ? ['surge_ready_' + hull, 1, 1] : near(1.2) ? ['pk_boon', 1, 1] : v > 0.7 ? ['converge', 1, 1] : v > 0.55 ? ['levelup', 1, 1] : ['ui_pick', 1, 1];
        case 'reaction': return v > 0.45 ? ['wrath_' + cl(Math.round((r - 0.8) / 0.15), 1, 4), 1, 1] : ['react', 0.8, r];
        case 'hover': this.graze(C ? C.chain : 0); return null;
        case 'click': return [r > 1.3 ? 'ui_node' : r < 0.9 ? 'ui_card' : 'ui_tap', 1, 1];
        case 'victory': return ['victory', 1, 1];
      }
      return null;
    },

    // ---- moments (optional shortcuts)
    shot(weapon, x) { this.play('w_' + ({ arccaster: 'arc' }[weapon] || weapon), 1, 1, 0.07, x); },
    death(size, house, x) { this._go(size > 80 ? 'die_l' : size > 48 ? 'die_m' : 'die_s', 1, 1, 0.045, x); if (house) this._go('dl_' + house, 1, 1, 0.09, x); },
    foe(house, x) { this._go('ef_' + house, 1, 1, 0.09, x); },
    react(key, x) { this._go('react', 0.8, 1, 0.08, x); for (const e of String(key).split('+')) this._go('el_' + e, 0.8, 1, 0.12, x); },
    graze(chain = 0, x) { // climbs the scale with the Wrath chain, and a little with each quick graze
      const t = now(); this._gr = t - (this._grT || 0) < 700 ? Math.min(4, (this._gr || 0) + 1) : 0; this._grT = t; const k = Math.min(10, Math.floor((chain || 0) / 14) + this._gr);
      this._go('graze', 1, Math.pow(2, (HIJ[k % 7] + 12 * Math.floor(k / 7)) / 12), 0.05, x);
    },
    wrath(t) { this._go(t > 0 ? 'wrath_' + cl(t, 1, 4) : 'wrath_lost'); },
    surgeReady(hull) { this._go('surge_ready_' + hull); this.prep('surge_' + hull); },
    surge(hull) { this._go('surge_' + hull); },
    bossIn(e) { const f = typeof e === 'string' ? e : e ? (e.pilot === 'hunter' || e.cap === 'hunter' ? 'hunter' : e.f) : 'corvane'; this._go(this.list['boss_' + f] ? 'boss_' + f : 'boss_corvane', 1, 1, 1); },
    warn(kind, x) { this._go('warn_' + kind, 1, 1, 0.15, x); }, // laser ram mine bolt blast gravity

    // ---- loops
    _loop(b, L, to, at, from) { // the file holds spare signal on both sides, so pick the cleanest place to jump
      const d = b.getChannelData(0), r = b.sampleRate, n = Math.round(L * r); let best = 0.13, m = 1e9;
      for (let i = Math.floor(0.13 * r); i < 0.24 * r && i + n + 1 < d.length; i++) { const q = Math.abs(d[i] - d[i + n]) + Math.abs(d[i + 1] - d[i + n + 1]) + Math.abs(d[i]) * 0.1; if (q < m) { m = q; best = i / r; } }
      const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = best; s.loopEnd = best + L; s.connect(to); s.start(at, 0.12 + (from % L)); return s;
    },
    hold(n, vol = 1) {
      if (!this.ctx || !this.list || !this.list[n]) return; const t = this.ctx.currentTime, l = this._loops[n];
      if (l) { l.seen = now(); if (l.vol !== vol) { l.vol = vol; l.g.gain.setTargetAtTime(vol, t, 0.03); } return; }
      if (!this.buffers[n]) { this.load(n); return; }
      const g = this.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, t, /^amb/.test(n) ? 1 : 0.03); g.connect(this.bus[/^amb/.test(n) ? 'top' : 'gun']);
      this._loops[n] = { g, vol, seen: now(), s: this._loop(this.buffers[n][0], this.list[n][2], g, t, 0) };
    },
    setAmbience(n) { this.amb = n ? (n.startsWith('amb_') ? n : 'amb_' + n) : null; }, // wind storm forge rift, or null

    // ---- score
    playMusic(name) {
      if (/^combat/.test(name || '')) name = 'act' + G.act; else if (name) name = TRACK[name] || name;
      if (this.musicName === name) return;
      this.musicName = name || null; const tok = ++this._tok, c = this.ctx, fight = /^(act\d|boss)$/.test(name || '');
      if (!this._setBy || now() - this._setAt > 3000) this.intensity = fight ? 0.4 : 0;
      this.setAmbience(fight && name !== 'boss' ? ['', 'wind', 'forge', 'rift'][+name.slice(3)] : null);
      const old = this._mus; this._mus = null; this.music = null;
      if (old) { this._pos[old.name] = (c.currentTime - old.t0) % old.L; old.g.gain.cancelScheduledValues(c.currentTime); old.g.gain.setTargetAtTime(0, c.currentTime, fight ? 0.18 : 0.4); setTimeout(() => { for (const s of old.src) try { s.stop(); s.disconnect(); } catch (e) { /* ended */ } old.g.disconnect(); }, fight ? 1200 : 2400); }
      if (!name || !c) return;
      if (fight) { const h = (G.P && G.P.hullId) || 'kestrel', f = ['', 'corvane', 'ashguard', 'lattice'][G.act]; this.prep('surge_ready_' + h, 'surge_' + h, 'boss_' + f, 'death'); if (h === 'bulwark') this.prep('surge_shell'); if (h === 'wraith') this.prep('surge_burst'); }
      const self = this, face = this.music = { name, get paused() { return c.state !== 'running'; }, play() { return c.resume(); }, pause() { self.playMusic(null); }, get volume() { return self.vol.music; }, set volume(v) { self.setVol('music', v); } };
      this._ready.then(() => { const T = this.tracks && this.tracks[name]; if (!T) return null; if (!this._cache.has(name)) { this._cache.set(name, Promise.all([...T.stems].map((q) => this._file(MUS + name + '_' + q + '.mp3')))); for (const k of this._cache.keys()) if (this._cache.size > 2 && k !== name) this._cache.delete(k); }
        return this._cache.get(name).then((bs) => {
          if (tok !== this._tok) return; const t = c.currentTime + 0.06, g = c.createGain(), from = fight ? 0 : this._pos[name] || 0;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (fight ? 0.12 : 1.4)); g.connect(this.tone);
          const lay = bs.map((_, i) => { const l = c.createGain(); l.gain.value = this._layer(i, name); l.connect(g); return l; });
          this._mus = { name, g, lay, L: T.len, t0: t - from, src: bs.map((b, i) => this._loop(b, T.len, lay[i], t, from)), face };
        }); }).catch(() => { this._cache.delete(name); if (tok === this._tok) this.musicName = null; });
    },
    _layer(i, name) { const v = this.intensity, s = (a, b) => { const u = cl((v - a) / (b - a)); return Math.sin(u * Math.PI / 2); }; return i === 0 ? (/^(act|boss)/.test(name) ? 1 - 0.2 * s(0.6, 1) : 1) : i === 1 ? s(0.12, 0.45) : s(0.5, 0.85); },
    setIntensity(v, auto) { if (!auto) { this._setBy = 1; this._setAt = now(); } this.intensity = cl(+v || 0); const m = this._mus; if (!m) return; const t = this.ctx.currentTime; m.lay.forEach((l, i) => l.gain.setTargetAtTime(this._layer(i, m.name), t, 0.7)); },
    duck(d = -6, hold = 0.5, guns = 0) {
      if (!this.ctx) return; const t = this.ctx.currentTime, end = t + hold, go = (p, k, v) => { const o = this[k]; if (o && o.end > t && o.v < v) { if (o.end >= end) return; v = o.v; } this[k] = { v, end }; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.025); p.setTargetAtTime(1, end, 0.3); };
      go(this.duckGain.gain, '_dm', db(d)); if (guns) go(this.bus.gun.gain, '_dg', 0.55);
    },
    muffle(on) { if (this._muf === !!on || !this.ctx) return; this._muf = !!on; const p = this.tone.frequency, t = this.ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(on ? 520 : 20000, t, on ? 0.12 : 0.25); },
    // Ten times a second: end quiet loops, follow the fight, and thump when the hull is nearly gone.
    _tick() {
      const t = this.ctx.currentTime, n = now(); if (document.hidden) return;
      const P = G.P, C = G.C, st = G.Game && G.Game.state, fight = !!(C && C.battle), m = this._mus;
      if (this.amb && (!fight || st === 'play')) this.hold(this.amb, 0.8);
      for (const k in this._loops) { const l = this._loops[k], amb = /^amb/.test(k); if (n - l.seen > (amb ? 400 : 170)) { delete this._loops[k]; l.g.gain.setTargetAtTime(0, t, amb ? 0.5 : 0.05); setTimeout(() => { try { l.s.stop(); } catch (e) { /* ended */ } l.g.disconnect(); }, amb ? 2500 : 400); } }
      this.muffle(!!(m && fight && st && st !== 'play' && /^(act\d|boss)$/.test(m.name)));
      if (!fight || st !== 'play' || !P) { if (m && m.name === 'boss' && !fight && n - this._setAt > 3000 && this.intensity > 0.1) this.setIntensity(0.1, true); return; }
      const low = P.S && P.hp > 0 && P.hp < P.S.maxHp * 0.25; if (low && n - (this._hb || 0) > 950) { this._hb = n; this._go('heart', 1); }
      if (n - this._setAt > 3000 && n - (this._auto || 0) > 500) { this._auto = n; const b = C.bossRef; this.setIntensity(cl((b ? 0.6 + (b.phase > 1 ? 0.3 : 0) : 0.2 + 0.03 * ((C.enemies || []).length)) + 0.0015 * ((C.eb || []).length) + 0.07 * (C.tier || 0) + (low ? 0.15 : 0)), true); }
    },
    setVol(kind, v) {
      this.vol[kind] = v; try { localStorage.setItem('vf_vol', JSON.stringify(this.vol)); } catch (e) { /* private mode */ }
      if (!this.ctx) return; const t = this.ctx.currentTime; (kind === 'sfx' ? this.master : this.musGain).gain.setTargetAtTime(kind === 'sfx' ? v : v * 1.6, t, 0.02);
    },
  };
  return A;
})();
