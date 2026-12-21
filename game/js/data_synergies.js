// SYNERGIES
// 1) ACCORDS: count tags across your weapon (elements count double), auxiliaries and upgrades.
//    Thresholds unlock tiers, like house banners raised as your power grows.
// 2) CONVERGENCES: named combinations of specific pieces that unlock a unique effect.
window.ACCORDS = {
  thermal: { name: 'Accord of the Pyre', tiers: [
    [3, 'Burn +25% potency', (S) => { S.pot.thermal += 0.25; }],
    [6, 'Burn spreads to 1 enemy on death', (S) => { S.flags.wildfire = Math.max(S.flags.wildfire || 0, 1); }],
    [9, 'Burn ticks twice as fast', (S) => { S.flags.fastburn = 1; }]] },
  cryo: { name: 'Accord of Winter', tiers: [
    [3, 'Chill applies 2 stacks', (S) => { S.flags.doublechill = 1; }],
    [6, 'Frozen enemies take +25% damage', (S) => { S.frozenAmp += 0.25; }],
    [9, 'Freeze at 3 stacks instead of 5', (S) => { S.flags.quickfreeze = 1; }]] },
  arc: { name: 'Accord of the Storm', tiers: [
    [3, 'Shock arcs +1 enemy', (S) => { S.arcJumps += 1; }],
    [6, 'Shocked enemies take +20% damage (was 10%)', (S) => { S.shockAmp = 0.2; }],
    [9, '10% of hits call down lightning', (S) => { S.flags.skybolt = 1; }]] },
  toxin: { name: 'Accord of Rot', tiers: [
    [3, 'Corrode max stacks +4', (S) => { S.toxinCap += 4; }],
    [6, 'Corrode strips armor twice as fast', (S) => { S.flags.deepcorrode = 1; }],
    [9, 'Corrode ticks twice as fast', (S) => { S.flags.fasttoxin = 1; }]] },
  void: { name: 'Accord of the Quiet', tiers: [
    [3, 'Rift amplification 15% → 25%', (S) => { S.riftAmp = 0.25; }],
    [6, 'Implosions 40% larger', (S) => { S.implodeSize += 0.4; }],
    [9, '5% of hits open a micro-singularity', (S) => { S.flags.microhole = 1; }]] },
  veyl: { name: 'Accord of the Fold', tiers: [
    [3, 'Echo stores +10% more', (S) => { S.echoStore += 0.1; }],
    [6, 'Echo detonates after 1.2s (was 2s)', (S) => { S.echoDelay = 1.2; }],
    [9, 'Echo detonations leap to another enemy', (S) => { S.flags.echoleap = 1; }]] },
  kinetic: { name: 'Accord of Iron', tiers: [
    [3, '+10% damage', (S) => { S.dmg += 0.1; }],
    [6, '+1 pierce', (S) => { S.pierce += 1; }],
    [9, 'Crits stun for 0.3s', (S) => { S.flags.critstun = 1; }]] },
  reaction: { name: 'Accord of Alchemy', tiers: [
    [3, 'Reactions +20% damage', (S) => { S.reactDmg += 0.2; }],
    [5, 'Reactions +20% area', (S) => { S.area += 0.2; }],
    [8, 'Reactions +50% damage', (S) => { S.reactDmg += 0.5; }]] },
  rapid: { name: 'Accord of the Hail', tiers: [
    [3, '+8% fire rate', (S) => { S.rate += 0.08; }],
    [6, '+15% fire rate', (S) => { S.rate += 0.15; }]] },
  precision: { name: 'Accord of the Duelist', tiers: [
    [3, '+5% crit chance', (S) => { S.crit += 0.05; }],
    [6, '+50% crit damage', (S) => { S.critMult += 0.5; }]] },
  hull: { name: 'Accord of the Keep', tiers: [
    [3, '+2 armor', (S) => { S.armor += 2; }],
    [6, 'Regenerate 1 hull every 2s', (S) => { S.regen += 0.5; }]] },
  area: { name: 'Accord of the Wide Sky', tiers: [
    [3, '+15% area', (S) => { S.area += 0.15; }],
    [6, '+25% area', (S) => { S.area += 0.25; }]] },
  drone: { name: 'Accord of the Swarm', tiers: [
    [2, 'Auxiliaries +25% damage', (S) => { S.auxDmg += 0.25; }],
    [4, 'Auxiliaries +25% speed', (S) => { S.auxRate += 0.25; }]] },
  spread: { name: 'Accord of the Fan', tiers: [[3, '+1 projectile', (S) => { S.extraProj += 1; }]] },
  pierce: { name: 'Accord of the Needle', tiers: [[3, '+1 pierce', (S) => { S.pierce += 1; }]] },
  shield: { name: 'Accord of the Screen', tiers: [[2, 'Shields recharge 30% faster', (S) => { S.shieldRate += 0.3; }], [4, '+1 shield charge', (S) => { S.shieldMax += 1; }]] },
  control: { name: 'Accord of Dominion', tiers: [[2, 'Enemy bullets 10% slower', (S) => { S.bulletSlow += 0.1; }], [4, 'Stuns and freezes last 25% longer', (S) => { S.ccDur += 0.25; }]] },
};

// need: list of upgrade ids (optionally 'id:N' for N stacks), weapon, aux, hull.
window.CONVERGENCES = [
  { id: 'twinsuns', name: 'Twin Suns', need: { weapon: 'seeker', ups: ['meltdown'] },
    desc: '+2 missiles; Meltdown radius +20%.', fx: (S) => { S.w.extra += 2; S.area += 0.2; } },
  { id: 'abszero', name: 'Absolute Zero', need: { ups: ['permafrost', 'shatter'] },
    desc: 'Shatter shards Freeze whatever they hit instantly.', fx: (S) => { S.flags.shardfreeze = 1; } },
  { id: 'tempest', name: 'Tempest Engine', need: { ups: ['arcfork', 'capacitor'] },
    desc: 'Capacitor triggers every 15 hits instead of 30.', fx: (S) => { S.flags.capfast = 1; } },
  { id: 'gravegarden', name: 'Grave Garden', need: { ups: ['pandemic', 'necrosis'] },
    desc: '+30% Corrode potency. Every death spreads Corrode, afflicted or not.', fx: (S) => { S.pot.toxin += 0.3; S.flags.gravegarden = 1; } },
  { id: 'singularity', name: 'Singularity Protocol', need: { ups: ['horizon', 'voidhunger'] },
    desc: 'Every implosion triggers a second, half-size implosion.', fx: (S) => { S.flags.doubleimplode = 1; } },
  { id: 'unwrittensight', name: 'The Unwritten Sight', need: { ups: ['prescience', 'foldsight'] },
    desc: 'Echo detonates after 0.8s and is 50% stronger.', fx: (S) => { S.echoDelay = Math.min(S.echoDelay, 0.8); S.pot.veyl += 0.5; } },
  { id: 'steamlance', name: 'Steam Lance', need: { ups: ['thermal_infuse', 'cryo_infuse', 'doc_cryo+thermal'] },
    desc: 'Thermal Shock also detonates in a radius and +60% damage.', fx: (S) => { S.flags.shockburst = 1; S.reactAmp['cryo+thermal'] = (S.reactAmp['cryo+thermal'] || 1) + 0.6; } },
  { id: 'stormglass', name: 'Storm Glass', need: { weapon: 'shard', ups: ['arc_infuse'] },
    desc: 'Shards Shock everything they touch and ricochet.', fx: (S) => { S.infuse.arc += 0.5; S.flags.ricochet = (S.flags.ricochet || 0) + 1; } },
  { id: 'hunterseeker', name: 'Hunter-Seeker', need: { weapon: 'seeker', ups: ['ricochet'] },
    desc: 'Missiles retarget after each hit, up to 3 times.', fx: (S) => { S.pierce += 3; } },
  { id: 'emberbox', name: 'Rite of the Ember Box', need: { ups: ['sunheart', 'bloodprice'] },
    desc: 'All healing from kills and burning is doubled.', fx: (S) => { S.healMult += 1; } },
  { id: 'foldgun', name: 'Fold Gun', need: { weapon: 'rift', ups: ['veyl_infuse'] },
    desc: 'Rift orbs collapse on expiry and Foldbreak deals +100%.', fx: (S) => { S.flags.orbcollapse = 1; S.reactAmp['veyl+void'] = (S.reactAmp['veyl+void'] || 1) + 1; } },
  { id: 'dronechorus', name: 'Drone Chorus', need: { aux: 'wingmen', ups: ['auxd:2'] },
    desc: 'A third wing drone joins. Drones carry your infusions.', fx: (S) => { S.flags.threedrones = 1; } },
  { id: 'ironhalo', name: 'Iron Halo', need: { aux: 'orbitals', ups: ['armor1:2'] },
    desc: '+2 Halo Blades; blades deal bonus damage equal to 5× your armor.', fx: (S) => { S.flags.morblades = 1; } },
  { id: 'gunline', name: 'The Gunline', need: { weapon: 'pulse', ups: ['multi'] },
    desc: '+2 streams and +10% fire rate.', fx: (S) => { S.w.extra += 2; S.rate += 0.1; } },
  { id: 'dissonance', name: 'Choir Dissonance', need: { weapon: 'wave', ups: ['bulletcut'] },
    desc: 'Resonance waves erase every enemy bullet they pass through.', fx: (S) => { S.flags.wavecut = 1; } },
  { id: 'glasssaint', name: 'Glass Saint', need: { ups: ['glass', 'stillsuit'] },
    desc: '+20% crit chance. The still blade cuts deepest.', fx: (S) => { S.crit += 0.2; } },
  { id: 'plaguedreams', name: 'Plague Dreams', need: { ups: ['toxin_infuse', 'veyl_infuse', 'doc_toxin+veyl'] },
    desc: 'Hallucinate lasts 6s; Turned enemies explode in Corrode on death.', fx: (S) => { S.flags.plaguedreams = 1; } },
  { id: 'livingstorm', name: 'Living Storm', need: { ups: ['stormcrown', 'capacitor'] },
    desc: 'Capacitor triggers every 10 hits.', fx: (S) => { S.flags.capfaster = 1; } },
  { id: 'wyrm', name: 'Hunger of the Wyrm', need: { ups: ['momentum', 'speed1:2'] },
    desc: 'You ram for 300% damage without taking hull damage; +10% evasion.', fx: (S) => { S.flags.wyrm = 1; S.dodge += 0.1; } },
  { id: 'restoration', name: 'Ducal Restoration', need: { ups: ['ducalsigil', 'lastword'] },
    desc: 'The Last Word can be spoken twice.', fx: (S) => { S.flags.lastwordx2 = 1; } },
  { id: 'prismheart', name: 'Prism Heart', need: { ups: ['prism', 'conflux'] },
    desc: 'Every 2nd shot carries a random element.', fx: (S) => { S.flags.prismfast = 1; } },
  { id: 'blacksun', name: 'Black Sun', need: { ups: ['doc_thermal+void', 'horizon'] },
    desc: 'Solar Collapse pulls twice as hard and lasts twice as long.', fx: (S) => { S.flags.blacksun = 1; } },
  { id: 'sanctum', name: 'Sanctum Wall', need: { aux: 'pointdef', ups: ['shield1:2'] },
    desc: 'Point Defense fires twice as fast; shields recharge 50% faster.', fx: (S) => { S.flags.pdfast = 1; S.shieldRate += 0.5; } },
  { id: 'minefield', name: 'Minefield Doctrine', need: { aux: 'mines', ups: ['area1:2'] },
    desc: 'Mines drop in pairs and carry every element you have infused.', fx: (S) => { S.flags.minepairs = 1; } },
  { id: 'heirsflame', name: 'The Heir\'s Flame', need: { hull: 'kestrel', ups: ['ducalsigil'] },
    desc: 'Heir\'s Resolve recharges after every battle instead of every sector, +10% damage.', fx: (S) => { S.flags.resolveeach = 1; S.dmg += 0.1; } },
  { id: 'stormwall', name: 'Walker of the Stormwall', need: { hull: 'strider', ups: ['dodge1:2'] },
    desc: 'Evading a hit fires a Chorus Blade and grants 0.5s of +50% fire rate.', fx: (S) => { S.flags.evadeblade = 1; } },
  { id: 'siegelord', name: 'Siegelord', need: { hull: 'bulwark', ups: ['armor1:3'] },
    desc: 'Armor also adds +3% damage per point.', fx: (S) => { S.flags.siegelord = 1; } },
  { id: 'navigator', name: 'Sight of the Navigator', need: { hull: 'wraith', ups: ['veyl_potency:2'] },
    desc: 'Short Fold cooldown halved; each fold detonates all Echo on the field.', fx: (S) => { S.flags.navigator = 1; } },
];
