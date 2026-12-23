// PLAYER: stat blocks, upgrades, synergy computation, drafting.
function newStats(hull) {
  const per = () => Object.fromEntries(window.ELEMENT_IDS.map((e) => [e, 0]));
  const one = () => Object.fromEntries(window.ELEMENT_IDS.map((e) => [e, 1]));
  return {
    dmg: 1, rate: 1, projSpeed: 1, projSize: 1, extraProj: 0, pierce: 0, crit: 0.05, critMult: 1.75,
    maxHp: hull.hp, armor: 0, regen: 0, shieldMax: 0, shieldRate: 1, speed: hull.speed, magnet: 1, luck: 0,
    xpGain: 1, saltGain: 1, dodge: 0, auxDmg: 1, auxRate: 1, area: 1, reactDmg: 1, dmgTaken: 1, healMult: 1,
    infuse: per(), pot: one(), dur: one(), vsStatus: per(), reactAmp: {},
    frozenAmp: 0, arcJumps: 1, shockAmp: 0.1, toxinCap: 10, riftAmp: 0.15, implodeSize: 1, echoStore: 0.3, echoDelay: 2,
    bulletSlow: 0, ccDur: 1, surgeGain: 1, surgeDur: 1, grazeR: 1, chainTime: 1, closeDmg: 0, farDmg: 0, bigDmg: 0, breakMul: 1, defR: 1, defRate: 1, defT: 0.3, m: {},
    w: { extra: 0, spread: 0, range: 0, home: 0, grow: 0, twin: 0, size: 0, dmg: 0, gen: 0 },
    flags: {},
  };
}
function cloneStats(S) { return JSON.parse(JSON.stringify(S)); }

const Player = {
  create(hullId) {
    const hull = HULLS[hullId];
    const P = {
      hullId, hull, weapon: hull.weapon, wlevel: 1, aux: [], ups: {}, upOrder: [],
      base: newStats(hull), S: null, hp: hull.hp, shield: 0, shieldT: 0,
      x: W / 2, y: H - 140, vx: 0, inv: 0, salt: 40, xp: 0, level: 1, xpNext: 10, kills: 0,
      resolveUsed: false, lastWordUses: 0, foldCd: 0, blinkCd: 0, curses: [], storyFlags: {},
      accordsActive: {}, convActive: [], cores: 0, overchargeBonus: 0, maxHpBonus: 0,
      hasElem(e) { return WEAPONS[this.weapon].elem === e || this.S.infuse[e] > 0 || this.aux.some((a) => AUX[a].tags.includes(e)); },
      heal(n) { this.hp = Math.min(this.S ? this.S.maxHp : this.base.maxHp, this.hp + n); },
    };
    if (hull.passive === 'siege') { P.base.armor += 4; P.aux.push('wingmen'); }
    if (hull.passive === 'stormwalker') P.base.crit += 0.15;
    if (hull.passive === 'fold') P.base.reactDmg += 0.2;
    Player.recompute(P);
    P.hp = P.S.maxHp;
    return P;
  },
  // Rebuild effective stats = base (upgrades applied) + curses + accords + convergences.
  recompute(P) {
    const S = cloneStats(P.base);
    S.dmg += P.overchargeBonus;
    if (P.curses.includes('brittle')) S.dmgTaken += 0.15;
    if (P.curses.includes('drained')) S.rate -= 0.1;
    // tag counts
    const tags = {};
    const addT = (t, n = 1) => { tags[t] = (tags[t] || 0) + n; };
    const W0 = WEAPONS[P.weapon];
    for (const t of W0.tags) addT(t, t === W0.elem ? 2 : 1);
    for (const a of P.aux) for (const t of AUX[a].tags) addT(t);
    for (const [id, n] of Object.entries(P.ups)) { const u = UPG[id]; if (u) for (const t of u.tags) addT(t, n); }
    P.tags = tags;
    P.accordsActive = {};
    for (const [t, acc] of Object.entries(ACCORDS)) {
      const c = tags[t] || 0; let tier = 0;
      for (const [need, , fx] of acc.tiers) if (c >= need) { fx(S); tier++; }
      if (tier) P.accordsActive[t] = tier;
    }
    P.convActive = [];
    for (const cv of CONVERGENCES) if (Player.meets(P, cv.need)) { cv.fx(S); P.convActive.push(cv.id); }
    // Evolution: the right weapon, far enough along, with the right form
    const EV = EVOLUTIONS[P.weapon], was = P.evo; P.evo = EV && P.wlevel >= EVO_LEVEL && (S.m[EV.form] || 0) >= 2 ? P.weapon : null;
    if (P.evo) { for (const k in EV.m) S.m[k] = (S.m[k] || 0) + EV.m[k]; if (EV.fx) EV.fx(S); S.dmg += 0.15; }
    if (P.evo && was !== P.evo && P.S && window.fxEv) evolved(P, EV);
    if (P.stolen) S.m[P.stolen] = 0; // the Lattice can borrow a form (see 'theft' in js/sets.js)
    if (S.flags.siegelord) S.dmg += S.armor * 0.03;
    S.rate = Math.max(0.3, S.rate);
    P.S = S;
    if (P.hp > S.maxHp) P.hp = S.maxHp;
    if (P.shield > S.shieldMax) P.shield = S.shieldMax;
  },
  meets(P, need) {
    if (need.weapon && P.weapon !== need.weapon) return false;
    if (need.aux && !P.aux.includes(need.aux)) return false;
    if (need.hull && P.hullId !== need.hull) return false;
    for (const r of need.ups || []) { const [id, n] = r.split(':'); if ((P.ups[id] || 0) < (+n || 1)) return false; }
    return true;
  },
  // Partial progress toward a convergence (for hints in drafts / codex).
  convProgress(P, cv) {
    let have = 0, total = 0;
    const n = cv.need;
    if (n.weapon) { total++; if (P.weapon === n.weapon) have++; }
    if (n.aux) { total++; if (P.aux.includes(n.aux)) have++; }
    if (n.hull) { total++; if (P.hullId === n.hull) have++; }
    for (const r of n.ups || []) { total++; const [id, k] = r.split(':'); if ((P.ups[id] || 0) >= (+k || 1)) have++; }
    return [have, total];
  },
  grant(P, id) {
    const u = UPG[id]; if (!u) return;
    const before = new Set(P.convActive);
    P.ups[id] = (P.ups[id] || 0) + 1; P.upOrder.push(id);
    const oldMax = P.S.maxHp;
    u.apply(P.base, P);
    Player.recompute(P);
    if (P.S.maxHp > oldMax) P.hp = Math.min(P.S.maxHp, P.hp + (P.S.maxHp - oldMax));
    const fresh = P.convActive.filter((c) => !before.has(c));
    for (const c of fresh) { Codex.discover('conv', c); if (window.UI) UI.toast('CONVERGENCE — ' + CONVERGENCES.find((x) => x.id === c).name, '#ffd36a'); Audio2.play('power', 0.8); }
    if (P.ups[id] === 1 && u.aux) Codex.discover('aux', u.aux);
  },
  removeRandom(P) {
    const ids = Object.keys(P.ups).filter((id) => !UPG[id].aux);
    if (!ids.length) return null;
    const id = pick(ids);
    // Rebuild base from scratch without one stack of id
    const idx = P.upOrder.lastIndexOf(id); P.upOrder.splice(idx, 1);
    P.ups[id]--; if (!P.ups[id]) delete P.ups[id];
    Player.rebuildBase(P);
    return UPG[id].name;
  },
  rebuildBase(P) {
    const hp = P.hp, aux = P.aux.slice();
    P.base = newStats(P.hull);
    if (P.hull.passive === 'siege') P.base.armor += 4;
    if (P.hull.passive === 'stormwalker') P.base.crit += 0.15;
    if (P.hull.passive === 'fold') P.base.reactDmg += 0.2;
    P.base.maxHp += P.maxHpBonus || 0;
    const fakeP = Object.assign({}, P, { aux: [], heal() {} });
    for (const id of P.upOrder) UPG[id].apply(P.base, fakeP);
    P.aux = aux; P.hp = hp;
    Player.recompute(P);
  },
  // ---------- Drafting ----------
  rarityWeights(P, floor) {
    const L = P.S.luck;
    const w = { common: Math.max(10, 60 - L * 8), rare: 28 + L * 4, epic: 9 + L * 3, legendary: 3 + L * 1.2 };
    const order = ['common', 'rare', 'epic', 'legendary'];
    if (floor) for (const r of order) { if (r === floor) break; w[r] = 0; }
    return w;
  },
  eligible(P, u) {
    if ((P.ups[u.id] || 0) >= u.max) return false;
    if (u.trophy) return false;
    if (u.req && !u.req(P)) return false;
    return true;
  },
  draft(P, n = 3, floor = null, exact = null) {
    const W8 = Player.rarityWeights(P, floor);
    const pool = UPGRADES.filter((u) => Player.eligible(P, u) && (!exact || u.rarity === exact));
    const topTags = Object.entries(P.tags || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    const out = [];
    const taken = new Set();
    const forms = !exact && n > 1 && Math.random() < 0.85 ? pool.filter((u) => u.form && W8[u.rarity] > 0) : []; // most drafts put at least one new way to shoot on the table
    for (let k = 0; k < n; k++) {
      const cands = k === 0 && forms.length ? forms : pool.filter((u) => !taken.has(u.id));
      if (!cands.length) break;
      let total = 0;
      const ws = cands.map((u) => {
        let w = exact ? 1 : W8[u.rarity];
        if (u.tags.some((t) => topTags.includes(t))) w *= 1.7; // synergy-seeking
        if (CONVERGENCES.some((c) => (c.need.ups || []).some((r) => r.split(':')[0] === u.id) && Player.convProgress(P, c)[0] > 0)) w *= 1.8;
        if (u.aux) w *= 0.6;
        const EV = EVOLUTIONS[P.weapon]; if (u.form && EV && EV.form === u.form && !P.evo) w *= 2.2;
        total += w; return w;
      });
      if (total <= 0) break;
      let r = Math.random() * total, i = 0;
      while (r > ws[i] && i < ws.length - 1) { r -= ws[i]; i++; }
      out.push(cands[i]); taken.add(cands[i].id);
    }
    return shuffle(out);
  },
  // Which convergences a given upgrade would advance or complete for P
  convHints(P, u) {
    const res = [], EV = EVOLUTIONS[P.weapon];
    if (u.form && EV && EV.form === u.form && !P.evo) { const h = (P.S.m[u.form] || 0) + 1; res.push({ name: EV.name, done: h >= 2 && P.wlevel >= EVO_LEVEL, h: Math.min(2, h - 1), t: 2, evo: P.wlevel < EVO_LEVEL }); }
    for (const c of CONVERGENCES) {
      if (P.convActive.includes(c.id)) continue;
      const rel = (c.need.ups || []).find((r) => r.split(':')[0] === u.id);
      const auxRel = u.aux && c.need.aux === u.aux;
      if (!rel && !auxRel) continue;
      const [h, t] = Player.convProgress(P, c);
      const sim = Object.assign({}, P, { ups: Object.assign({}, P.ups, { [u.id]: (P.ups[u.id] || 0) + 1 }), aux: u.aux ? P.aux.concat(u.aux) : P.aux });
      const done = Player.meets(sim, c.need);
      res.push({ name: c.name, done, h, t });
    }
    return res;
  },
};

// ---------- Codex / meta progression ----------
const Codex = {
  data: store.get('vf_codex', { reaction: {}, conv: {}, aux: {}, weapon: {}, ending: {}, bestAct: 0, wins: 0, unlocked: {} }),
  discover(kind, id) {
    if (!this.data[kind]) this.data[kind] = {};
    if (this.data[kind][id]) return false;
    this.data[kind][id] = 1; store.set('vf_codex', this.data); return true;
  },
  save() { store.set('vf_codex', this.data); },
};
for (const k of ['reaction', 'conv', 'aux', 'weapon', 'ending', 'unlocked']) if (!Codex.data[k] || typeof Codex.data[k] !== 'object') Codex.data[k] = {};
