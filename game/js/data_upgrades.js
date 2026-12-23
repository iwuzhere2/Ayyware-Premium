// UPGRADES — drafted on level-up (pick 1 of 3) and from rewards, markets and events.
// S = the player's stat block (see game.js newStats). flags are mechanics the engine checks.
// tags feed the Accord (synergy) counters in data_synergies.js.
(function () {
  const U = [];
  const add = (o) => { o.max = o.max || 1; U.push(o); return o; };
  const E = window.ELEMENTS;

  // ---------- Per-element families (6 elements × 4 = 24) ----------
  const statusName = { thermal: 'Burn', cryo: 'Chill', arc: 'Shock', toxin: 'Corrode', void: 'Rift', veyl: 'Echo' };
  for (const e of window.ELEMENT_IDS) {
    const N = E[e].name, St = statusName[e];
    add({ id: e + '_infuse', name: N + ' Infusion', rarity: 'common', tags: [e], max: 5, elem: e,
      desc: `+20% chance for every hit to apply ${St}.`, apply: (S) => { S.infuse[e] += 0.2; } });
    add({ id: e + '_potency', name: St + ' Potency', rarity: 'common', tags: [e], max: 4, elem: e,
      desc: `${St} effects are 30% stronger.`, req: (P) => P.hasElem(e), apply: (S) => { S.pot[e] += 0.3; } });
    add({ id: e + '_dur', name: 'Lingering ' + St, rarity: 'common', tags: [e], max: 3, elem: e,
      desc: `${St} lasts 35% longer.`, req: (P) => P.hasElem(e), apply: (S) => { S.dur[e] += 0.35; } });
    add({ id: e + '_affinity', name: N + ' Affinity', rarity: 'rare', tags: [e, e], max: 2, elem: e,
      desc: `+12% damage against enemies afflicted with ${St}. Counts as 2 ${N} tags.`,
      req: (P) => P.hasElem(e), apply: (S) => { S.vsStatus[e] += 0.12; } });
  }

  // ---------- Element keystones (12) ----------
  const key = (id, name, e, rarity, desc, flag) => add({ id, name, rarity, tags: [e, e], elem: e, desc,
    req: (P) => P.hasElem(e), apply: (S) => { S.flags[flag] = (S.flags[flag] || 0) + 1; } });
  key('wildfire', 'Wildfire Doctrine', 'thermal', 'rare', 'Burning enemies spread their Burn to the 2 nearest enemies on death.', 'wildfire');
  key('meltdown', 'Meltdown', 'thermal', 'epic', 'Enemies reaching 5 Burn stacks detonate for 250% of the hit in a radius (once each).', 'meltdown');
  key('shatter', 'Shatterpoint', 'cryo', 'rare', 'Frozen enemies that die burst into 5 ice shards.', 'shatter');
  key('permafrost', 'Permafrost', 'cryo', 'epic', 'Freeze lasts twice as long. Frozen enemies take +35% damage.', 'permafrost');
  key('arcfork', 'Forked Current', 'arc', 'rare', 'Shock arcs leap to 2 additional enemies.', 'arcfork');
  key('capacitor', 'Capacitor Bank', 'arc', 'epic', 'Every 30th hit releases a lightning nova that Shocks everything nearby.', 'capacitor');
  key('pandemic', 'Pandemic', 'toxin', 'rare', 'Corroded enemies pass half their stacks to nearby enemies on death.', 'pandemic');
  key('necrosis', 'Necrosis', 'toxin', 'epic', 'Corrode stacks cap at 20, and each stack adds +2% damage taken.', 'necrosis');
  key('horizon', 'Event Horizon', 'void', 'rare', 'Rift implosions are 60% larger and deal double damage.', 'horizon');
  key('voidhunger', 'Void Hunger', 'void', 'epic', 'Rift implosions erase enemy bullets in their radius and heal you 1.', 'voidhunger');
  key('prescience', 'Prescience', 'veyl', 'rare', 'Echo stores 60% of damage instead of 30%.', 'prescience');
  key('foldsight', 'Foldsight', 'veyl', 'epic', 'Echo detonations apply every other element you have infused.', 'foldsight');

  // ---------- Reaction doctrines (15, one per reaction) ----------
  for (const [k, r] of Object.entries(window.REACTIONS)) {
    const [a, b] = k.split('+');
    add({ id: 'doc_' + k, name: r.name + ' Doctrine', rarity: 'rare', tags: [a, b, 'reaction'], max: 3,
      desc: `${r.name} (${E[a].name} + ${E[b].name}) deals +60% damage and its effects last 30% longer.`,
      req: (P) => P.hasElem(a) && P.hasElem(b), apply: (S) => { S.reactAmp[k] = (S.reactAmp[k] || 1) + 0.6; } });
  }

  // ---------- Core stats (24) ----------
  const stat = (id, name, rarity, max, tags, desc, fn) => add({ id, name, rarity, max, tags, desc, apply: fn });
  stat('dmg1', 'Hardened Munitions', 'common', 6, ['kinetic'], '+12% damage.', (S) => { S.dmg += 0.12; });
  stat('rate1', 'Cycler Coils', 'common', 6, ['rapid'], '+10% fire rate.', (S) => { S.rate += 0.1; });
  stat('crit1', 'Calculant Targeting', 'common', 5, ['precision'], '+6% critical chance.', (S) => { S.crit += 0.06; });
  stat('critd', 'Killing Intent', 'rare', 4, ['precision'], '+40% critical damage.', (S) => { S.critMult += 0.4; });
  stat('hp1', 'Reinforced Spars', 'common', 6, ['hull'], '+20 max hull (and repair 20).', (S) => { S.maxHp += 20; });
  stat('armor1', 'Ablative Plating', 'common', 5, ['hull'], '+2 armor (flat damage reduction).', (S) => { S.armor += 2; });
  stat('regen1', 'Nanoweave Sutures', 'rare', 3, ['hull'], 'Regenerate 1 hull every 3 seconds.', (S) => { S.regen += 0.34; });
  stat('shield1', 'Halden-pattern Screen', 'rare', 4, ['shield'], '+1 shield charge (blocks one hit, recharges in 13s).', (S) => { S.shieldMax += 1; });
  stat('shieldr', 'Screen Capacitors', 'common', 3, ['shield'], 'Shields recharge 25% faster.', (S) => { S.shieldRate += 0.25; }).req = (P) => P.S.shieldMax > 0;
  stat('speed1', 'Afterburners', 'common', 4, ['mobility'], '+10% move speed.', (S) => { S.speed += 0.1; });
  stat('magnet', 'Salvage Tethers', 'common', 3, ['utility'], '+60% pickup radius.', (S) => { S.magnet += 0.6; });
  stat('pspeed', 'Mass Accelerators', 'common', 3, ['kinetic'], '+20% projectile speed, +5% damage.', (S) => { S.projSpeed += 0.2; S.dmg += 0.05; });
  stat('pierce1', 'Penetrator Tips', 'rare', 3, ['pierce'], 'Projectiles pierce +1 enemy.', (S) => { S.pierce += 1; });
  stat('multi', 'Split Breech', 'epic', 3, ['spread'], '+1 projectile per volley (weapons fire extra shots).', (S) => { S.extraProj += 1; });
  stat('area1', 'Wide Dispersal', 'common', 4, ['area'], '+15% area of explosions, auras and reactions.', (S) => { S.area += 0.15; });
  stat('luck1', 'Omen of the Choir', 'rare', 3, ['utility'], '+1 luck: better rarity odds in drafts.', (S) => { S.luck += 1; });
  stat('xp1', 'Veteran\'s Instinct', 'common', 3, ['utility'], '+20% experience.', (S) => { S.xpGain += 0.2; });
  stat('salt1', 'Smuggler\'s Ledger', 'common', 3, ['utility'], '+25% Veyl-salt from kills.', (S) => { S.saltGain += 0.25; });
  stat('dodge1', 'Stormwalker\'s Gait', 'rare', 3, ['mobility'], '+7% chance to evade a hit entirely.', (S) => { S.dodge += 0.07; });
  stat('auxd', 'Auxiliary Overdrive', 'rare', 4, ['drone'], 'Auxiliary systems deal +30% damage.', (S) => { S.auxDmg += 0.3; }).req = (P) => P.aux.length > 0;
  stat('auxr', 'Servo Lattice', 'rare', 3, ['drone'], 'Auxiliary systems act 20% faster.', (S) => { S.auxRate += 0.2; }).req = (P) => P.aux.length > 0;
  stat('react1', 'Reactive Chemistry', 'rare', 4, ['reaction'], 'All reactions deal +25% damage.', (S) => { S.reactDmg += 0.25; });
  stat('status1', 'Saturation', 'rare', 3, ['reaction'], 'All status effects +15% potency and duration.', (S) => { for (const e of window.ELEMENT_IDS) { S.pot[e] += 0.15; S.dur[e] += 0.15; } });
  stat('exec', 'Mercy of the Knife', 'epic', 1, ['precision'], 'Non-boss enemies under 12% hull are executed.', (S) => { S.flags.execute = 1; });

  // ---------- Mechanics (20) ----------
  const mech = (id, name, rarity, tags, desc, flag, extra, req) => add({ id, name, rarity, tags, desc, req,
    apply: (S) => { S.flags[flag] = (S.flags[flag] || 0) + 1; if (extra) extra(S); } });
  mech('ricochet', 'Ricochet Rounds', 'rare', ['kinetic', 'precision'], 'Projectiles that hit bounce toward one more enemy.', 'ricochet');
  mech('fracture', 'Fracture Shells', 'rare', ['split'], '20% chance a hit splits the projectile into 2 smaller ones.', 'fracture');
  mech('bigshot', 'Heavy Bore', 'common', ['heavy'], 'Projectiles are 40% larger and deal +15% damage.', 'bigshot', (S) => { S.dmg += 0.15; S.projSize += 0.4; });
  mech('prism', 'Prismatic Breech', 'rare', ['reaction'], 'Every 4th shot carries a random element (100% apply).', 'prism');
  mech('conflux', 'Elemental Conflux', 'epic', ['reaction'], '+7% damage for each distinct element you wield.', 'conflux');
  mech('catalyst', 'Catalyst Core', 'legendary', ['reaction'], 'Reactions no longer consume statuses (0.6s cooldown per enemy).', 'catalyst');
  mech('chainreact', 'Cascade Theory', 'epic', ['reaction'], 'Reactions have a 35% chance to trigger again on a nearby enemy.', 'cascade');
  mech('aegis', 'Reactive Aegis', 'rare', ['shield', 'reaction'], 'Each reaction you cause has a 15% chance to restore a shield charge.', 'aegis', null, (P) => P.S.shieldMax > 0);
  mech('stillsuit', 'Stillcloak Discipline', 'rare', ['precision'], 'While not moving, +35% damage and +15% crit chance.', 'stillsuit');
  mech('momentum', 'Sandrunner Momentum', 'rare', ['mobility'], 'While moving, +20% fire rate.', 'momentum');
  mech('graze', 'Razor\'s Edge', 'rare', ['mobility'], 'Enemy bullets that pass close to you grant experience and charge your shield.', 'graze');
  mech('bloodprice', 'Blood Price', 'epic', ['hull'], 'Heal 1 hull for every 8 kills.', 'bloodprice');
  mech('glass', 'Glass Covenant', 'epic', ['precision'], '+50% damage, -30% max hull.', 'glass', (S) => { S.dmg += 0.5; S.maxHp = Math.round(S.maxHp * 0.7); });
  mech('overclock', 'Overclocked Reactor', 'epic', ['rapid'], '+35% fire rate, but you take +20% damage.', 'overclock', (S) => { S.rate += 0.35; S.dmgTaken += 0.2; });
  mech('thorns', 'Barbed Hull', 'common', ['hull'], 'Enemies that ram you take 400% damage.', 'thorns');
  mech('salvage', 'Salvager\'s Eye', 'common', ['utility'], 'Power Cores drop 40% more often.', 'salvage');
  mech('interest', 'Guild Interest', 'rare', ['utility'], 'Gain 10% of your Veyl-salt after each battle (max 40).', 'interest');
  mech('lastword', 'The Last Word', 'legendary', ['hull'], 'Once per run, survive death at 50% hull and release a Foldbreak nova.', 'lastword');
  mech('overcharge', 'Overcharged Cores', 'rare', ['utility'], 'Each Power Core beyond max level grants +4% damage permanently.', 'overcharge');
  mech('bulletcut', 'Severance Field', 'epic', ['defense'], 'Your projectiles have a 25% chance to destroy enemy bullets they touch.', 'bulletcut');

  // ---------- Surge, nerve, wrath, range and breaking: how you fly, not what you fire ----------
  const more = (id, name, rarity, max, tags, desc, fn, req) => add({ id, name, rarity, max, tags, desc, req, apply: fn });
  const fl = (f) => (S) => { S.flags[f] = (S.flags[f] || 0) + 1; };
  more('surge1', 'Veyl Conduit', 'common', 3, ['surge'], 'Surge charges 20% faster.', (S) => { S.surgeGain += 0.2; });
  more('surgelong', 'The Longer Song', 'rare', 2, ['surge'], 'Surge lasts 25% longer.', (S) => { S.surgeDur += 0.25; });
  more('surgemend', 'Breathing Space', 'rare', 1, ['surge', 'hull'], 'Using your Surge repairs 8 hull.', fl('surgemend'));
  more('aftershock', 'Aftershock', 'epic', 1, ['surge', 'area'], 'When a Surge ends, a shockwave erases nearby shots and marks ships with Echo.', fl('aftershock'));
  more('secondbreath', 'Second Breath', 'epic', 1, ['surge'], 'A Surge that destroys 8 ships gives back 40% of its charge.', fl('secondbreath'));
  more('grazewide', 'Thin Skin', 'common', 2, ['nerve'], 'Shots graze you from 25% further away.', (S) => { S.grazeR += 0.25; });
  more('flinch', 'Flinch', 'rare', 1, ['nerve'], 'Every graze fires a homing dart back.', fl('flinch'));
  more('coldblood', 'Cold Blood', 'rare', 1, ['nerve', 'precision'], 'Each graze adds 4% crit chance for 3 seconds, up to 24%.', fl('coldblood'));
  more('ironnerve', 'Iron Nerve', 'epic', 1, ['nerve'], 'Nerve needs 5 grazes instead of 8 and lasts 2 seconds longer.', fl('ironnerve'));
  more('grudge', 'Long Grudge', 'common', 2, ['wrath'], 'The Wrath chain holds 30% longer.', (S) => { S.chainTime += 0.3; });
  more('blooddebt', 'Blood Debt', 'rare', 2, ['wrath'], 'Each tier of Wrath adds another 5% damage.', fl('blooddebt'));
  more('unbroken', 'Unbowed', 'rare', 1, ['wrath', 'hull'], 'Taking a hit costs a fifth of your Wrath chain instead of most of it.', fl('unbroken'));
  more('redharvest', 'Red Harvest', 'epic', 1, ['wrath', 'area'], 'At Wrath II and above, every ninth kill detonates.', fl('redharvest'));
  more('close1', 'Boarding Range', 'rare', 2, ['wrath', 'spread'], '+20% damage to ships close to you.', (S) => { S.closeDmg += 0.2; });
  more('far1', 'Long Guns', 'common', 2, ['precision', 'pierce'], '+14% damage to distant ships.', (S) => { S.farDmg += 0.14; });
  more('kingslayer', 'Kingslayer', 'rare', 3, ['heavy'], '+16% damage to captains and bosses.', (S) => { S.bigDmg += 0.16; });
  more('breaching', 'Breaching Charges', 'rare', 2, ['heavy'], 'Captains and bosses stagger 35% faster.', (S) => { S.breakMul += 0.35; });
  more('exploit', 'No Quarter', 'epic', 1, ['heavy', 'surge'], 'Broken ships stay broken longer, take far more damage and fill your Surge.', fl('exploit'));
  more('dismantle', 'Dismantler', 'rare', 1, ['heavy', 'hull'], '+50% damage to guns, walls and other parts. Each one destroyed repairs 4 hull.', fl('dismantle'));
  more('lastplate', 'Last Plate', 'rare', 1, ['shield', 'defense'], 'Losing a shield charge erases every shot near you.', fl('lastplate'), (P) => P.S.shieldMax > 0);
  more('cornered', 'Cornered', 'epic', 1, ['wrath', 'hull'], 'Below 40% hull: +35% damage and +20% fire rate.', fl('cornered'));
  more('borrowed', 'Borrowed Time', 'rare', 1, ['utility'], 'Champions always drop a boon, and boons last 50% longer.', fl('borrowed'));
  more('afterimage', 'Afterimage', 'epic', 1, ['rapid', 'veyl'], 'Every fifth volley fires again.', fl('afterimage'));

  // ---------- Weapon-specific mods (24) ----------
  const wmod = (w, id, name, rarity, desc, fn, max) => add({ id, name, rarity, max: max || 1, tags: (window.WEAPONS[w].tags || []).slice(0, 1),
    desc: `[${window.WEAPONS[w].name}] ${desc}`, req: (P) => P.weapon === w, apply: fn });
  wmod('pulse', 'pulse_a', 'Twin-linked Feed', 'rare', '+2 streams.', (S) => { S.w.extra += 2; });
  wmod('pulse', 'pulse_b', 'Tracer Rounds', 'common', 'Bolts gently home and +15% fire rate.', (S) => { S.w.home += 1; S.rate += 0.15; }, 2);
  wmod('scatter', 'scat_a', 'Choke Removed', 'rare', '+3 pellets, wider cone.', (S) => { S.w.extra += 3; S.w.spread += 0.2; });
  wmod('scatter', 'scat_b', 'Point-Blank Doctrine', 'rare', 'Pellets deal up to +80% damage at close range.', (S) => { S.flags.pointblank = 1; });
  wmod('ember', 'ember_a', 'Promethium Feed', 'rare', '+40% flame range.', (S) => { S.w.range += 0.4; }, 2);
  wmod('ember', 'ember_b', 'Napalm Gel', 'epic', 'Flames leave burning pools.', (S) => { S.flags.napalm = 1; });
  wmod('rime', 'rime_a', 'Glacier Core', 'rare', '+2 pierce, needles grow as they travel.', (S) => { S.pierce += 2; S.w.grow = 1; });
  wmod('rime', 'rime_b', 'Hoarfrost Volley', 'rare', 'Every 6th shot is a 7-needle fan.', (S) => { S.flags.hoarfrost = 1; });
  wmod('arccaster', 'arc_a', 'Branching Bolt', 'rare', '+2 chain jumps.', (S) => { S.w.extra += 2; }, 2);
  wmod('arccaster', 'arc_b', 'Storm Conductor', 'epic', 'Fires a second bolt at another target.', (S) => { S.w.twin = 1; });
  wmod('blight', 'blight_a', 'Sludge Pools', 'rare', 'Globs leave corrosive pools for 2.5s.', (S) => { S.flags.sludge = 1; });
  wmod('blight', 'blight_b', 'Cluster Globs', 'rare', 'Splashes release 3 mini-globs.', (S) => { S.flags.cluster = 1; });
  wmod('rift', 'rift_a', 'Deep Fold', 'rare', 'Orbs are 50% larger and pull harder.', (S) => { S.w.size += 0.5; });
  wmod('rift', 'rift_b', 'Collapse Point', 'epic', 'Orbs implode when they expire for 300% damage.', (S) => { S.flags.orbcollapse = 1; });
  wmod('veyllance', 'lance_a', 'Lens of Oss', 'rare', 'Beam is 60% wider and +20% damage.', (S) => { S.w.size += 0.6; S.dmg += 0.2; });
  wmod('veyllance', 'lance_b', 'Splitting Sight', 'epic', 'Beam splits into 2 side-beams at 40% power.', (S) => { S.w.twin = 1; });
  wmod('rail', 'rail_a', 'Capacitor Rail', 'rare', '+60% rail damage.', (S) => { S.w.dmg += 0.6; }, 2);
  wmod('rail', 'rail_b', 'Shockwake', 'epic', 'Rails leave a shockwave line that damages again 0.4s later.', (S) => { S.flags.shockwake = 1; });
  wmod('seeker', 'seek_a', 'Swarm Logic', 'rare', '+2 missiles per volley.', (S) => { S.w.extra += 2; }, 2);
  wmod('seeker', 'seek_b', 'Cluster Warheads', 'epic', 'Missiles explode in a radius.', (S) => { S.flags.clustermissile = 1; });
  wmod('wave', 'wave_a', 'Harmonic Doubling', 'rare', 'Fires a second wave behind the first.', (S) => { S.w.twin = 1; });
  wmod('wave', 'wave_b', 'Choir Frequency', 'rare', 'Waves are 50% wider and slow enemies.', (S) => { S.w.size += 0.5; S.flags.wavechill = 1; });
  wmod('shard', 'shard_a', 'Crystal Lattice', 'rare', 'Shards split again (2 generations).', (S) => { S.w.gen += 1; });
  wmod('shard', 'shard_b', 'Diamond Edge', 'rare', '+30% damage, +1 pierce.', (S) => { S.dmg += 0.3; S.pierce += 1; });

  // ---------- Auxiliary unlocks (10) ----------
  for (const [id, a] of Object.entries(window.AUX)) {
    add({ id: 'aux_' + id, name: a.name, rarity: 'rare', tags: a.tags, aux: id,
      desc: `Auxiliary: ${a.desc}`, req: (P) => P.aux.length < 3 && !P.aux.includes(id), apply: (S, P) => { P.aux.push(id); } });
  }

  // ---------- Legendary relics (10) ----------
  const leg = (id, name, tags, desc, flag, extra, req) => add({ id, name, rarity: 'legendary', tags, desc, req,
    apply: (S) => { S.flags[flag] = 1; if (extra) extra(S); } });
  leg('crown', 'Crown of the Unwritten', ['veyl', 'reaction'], 'Every reaction applies Echo. Echo detonations can trigger reactions.', 'crown');
  leg('sunheart', 'Heart of Kharasset', ['thermal', 'hull'], 'Immune to your own fire; Burn on enemies heals you 0.2/s per burning enemy (max 2/s).', 'sunheart');
  leg('winterwrit', 'The Winter Writ', ['cryo', 'control'], 'Enemy bullets are slowed 30%. Frozen enemies cannot fire for 3s after thawing.', 'winterwrit');
  leg('stormcrown', 'Storm Crown', ['arc', 'chain'], 'Shock arcs chain forever while each jump finds a new enemy (damage decays 15% per jump).', 'stormcrown');
  leg('plaguewind', 'Plague Wind', ['toxin', 'area'], 'Corrode now ticks on all enemies within 90px of any Corroded enemy.', 'plaguewind');
  leg('voidseed', 'Seed of the Quiet', ['void', 'control'], 'Kills have a 10% chance to open a black hole for 2s.', 'voidseed');
  leg('foldengine', 'Stolen Fold-Engine', ['veyl', 'mobility'], 'Double-tap Shift / two-finger tap to blink 160px. Blinking leaves a Foldbreak scar.', 'foldengine');
  leg('chorusblade', 'Chorus Blade', ['kinetic', 'precision'], 'Crits fire a spectral blade at the nearest other enemy for 100% damage.', 'chorusblade');
  leg('ducalsigil', 'Ducal Sigil of Vantaris', ['hull', 'utility'], '+50 max hull, +1 shield, +15% damage. Your father\'s seal still commands loyalty.', 'ducal', (S) => { S.maxHp += 50; S.shieldMax += 1; S.dmg += 0.15; });
  leg('omnivorous', 'Omnivorous Reactor', ['reaction'], 'All infusion chances +15% for every element. You are the storm.', 'omni', (S) => { for (const e of window.ELEMENT_IDS) S.infuse[e] += 0.15; });

  leg('perpetual', 'Heart of the Wyrm', ['surge'], 'Your Surge slowly charges itself, all the time.', 'perpetual');
  leg('mirrorskin', 'Mirrorskin', ['nerve', 'defense'], 'While Nerve lasts, every shot that grazes you turns into one of yours.', 'mirrorskin');
  leg('warcrown', 'The War Crown', ['wrath', 'spread'], 'At Wrath III and above: +1 projectile and +20% fire rate.', 'warcrown');

  window.UPGRADES = U;
  window.UPG = Object.fromEntries(U.map((u) => [u.id, u]));
})();
