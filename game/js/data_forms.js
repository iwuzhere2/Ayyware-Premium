// FORMS: upgrades that change what your guns fire and where it goes. Every one stacks with itself and with every other,
// on every weapon. S.m[id] is the number of stacks; js/shots.js turns those numbers into volleys.
// Also here: deflection upgrades, the trophies captains leave behind, and weapon evolutions.
(function () {
  const U = window.UPGRADES, add = (o) => { o.max = o.max || 1; U.push(o); window.UPG[o.id] = o; return o; };
  const form = (k, name, rarity, max, tags, desc, more) => add({ id: 'f_' + k, form: k, name, rarity, max, tags, desc: desc + (more ? ' More: ' + more : ''), apply: (S) => { S.m[k] = (S.m[k] || 0) + 1; } });
  // Patterns: where the shots go
  form('fan', 'Open Hand', 'common', 4, ['pattern', 'spread'], 'Two more shots fly out at an angle.', 'two more, wider.');
  form('flank', 'Flank Guns', 'rare', 3, ['pattern', 'spread'], 'Shots leave both wings and curve in on the enemy.', 'another pair.');
  form('helix', 'Twin Serpents', 'rare', 3, ['pattern', 'rapid'], 'Every shot splits into two that weave around each other.', 'wider, then a third strand.');
  form('ring', 'Crown of Thorns', 'rare', 3, ['pattern', 'area'], 'Every fifth volley bursts out in a full circle.', 'sooner, and more shots.');
  form('echo', 'Stutter Breech', 'epic', 3, ['pattern', 'rapid'], 'Each volley fires again at 22% damage.', 'one more repeat.');
  form('moon', 'Orrery', 'rare', 3, ['pattern', 'orbit'], 'Shots circle your ship, block enemy fire, then launch.', 'two more moons.');
  form('rain', 'Falling Sky', 'epic', 3, ['pattern', 'area'], 'Hits can call a heavy bolt down from above.', 'more often.');
  form('mitosis', 'Mitosis', 'epic', 2, ['pattern', 'split'], 'Shots divide in two as they fly.', 'they divide again.');
  // Payloads: what each shot is
  form('boom', 'Homeward', 'rare', 3, ['payload', 'kinetic'], 'Shots turn back at the top of the field. Catch them to throw them again.', 'one more trip.');
  form('wall', 'Bank Shot', 'common', 3, ['payload', 'kinetic'], 'Shots bounce off the edges and gain 20% damage.', 'one more bounce.');
  form('grow', 'Snowball', 'rare', 3, ['payload', 'heavy'], 'Shots swell as they fly, and hit harder the further they go.', 'faster.');
  form('blast', 'Powder Tips', 'rare', 3, ['payload', 'area'], 'Every hit explodes.', 'bigger.');
  form('trail', 'Comet Tails', 'rare', 3, ['payload', 'thermal'], 'Shots leave burning tails that hurt whatever touches them.', 'longer, hotter.');
  form('saw', 'Saw Teeth', 'rare', 3, ['payload', 'pierce'], 'Shots stick in the hull and grind before moving on.', 'two more bites.');
  form('barb', 'Quills', 'rare', 3, ['payload', 'heavy'], 'Shots leave quills. Enough quills, and they all burst.', 'fewer needed.');
  form('seek', 'Hungry Shots', 'rare', 3, ['payload', 'homing'], 'Shots bend toward the nearest ship.', 'a tighter turn.');
  form('wire', 'Live Wire', 'epic', 3, ['payload', 'arc'], 'Current runs between your shots and lashes ships they pass.', 'longer reach.');
  // Older upgrades that belong to the same family now stack too
  Object.assign(UPG.ricochet, { max: 3, desc: 'Shots that hit bounce to another ship, 10% stronger each time. More: one more bounce.' }); UPG.ricochet.tags.push('payload');
  Object.assign(UPG.fracture, { max: 3, desc: '20% chance a hit breaks the shot into fragments. More: 10% likelier, one more fragment.' }); UPG.fracture.tags.push('payload');
  UPG.bigshot.max = 4; UPG.bigshot.desc = 'Shots are 40% larger and hit 15% harder.'; UPG.bigshot.tags.push('payload'); UPG.multi.max = 4;
  for (const k of ['ricochet', 'fracture', 'bigshot', 'multi']) UPG[k].form = k;

  // ---------- Deflection ----------
  const def = (id, name, rarity, max, tags, desc, fn) => add({ id, name, rarity, max, tags, desc, apply: fn }), fl = (f) => (S) => { S.flags[f] = (S.flags[f] || 0) + 1; };
  def('d_wide', 'Open Palm', 'common', 3, ['nerve', 'defense'], 'Deflect reaches 20% further.', (S) => { S.defR += 0.2; });
  def('d_quick', 'Quick Wrist', 'common', 3, ['nerve'], 'Deflect recharges 20% faster.', (S) => { S.defRate += 0.2; });
  def('d_twofold', 'Twofold Return', 'rare', 2, ['nerve', 'spread'], 'Each deflected shot comes back as one more.', fl('twofold'));
  def('d_kind', 'Taken Kindly', 'rare', 2, ['nerve', 'hull'], 'Deflecting four or more shots repairs 3 hull.', fl('takenkindly'));
  def('d_answer', 'The Answer', 'epic', 1, ['nerve', 'pattern'], 'A clean deflection fires your guns in every direction.', fl('answer'));
  def('d_long', 'Standing Palm', 'epic', 1, ['nerve', 'defense'], 'Deflect lasts twice as long.', (S) => { S.defT *= 2; });

  // ---------- Trophies: what a captain leaves in the wreck. Never drafted; offered once, by whoever you beat. ----------
  const m = (o) => (S) => { for (const k in o) S.m[k] = (S.m[k] || 0) + o[k]; };
  const tro = (cap, name, tags, desc, fn) => add({ id: 't_' + cap, trophy: cap, name, rarity: 'legendary', tags, desc, req: () => false, apply: fn });
  tro('vashti', 'The Tithe Ledger', ['utility'], '+40% salt. Every 25 salt you hold adds 1% damage, up to 25%.', (S) => { S.saltGain += 0.4; S.flags.ledger = 1; });
  tro('slagmother', 'A Ladle of Melt', ['thermal', 'area'], 'Every fifth volley also throws a vat of melt.', fl('ladle'));
  tro('reaver', 'Halter’s Chain', ['payload', 'arc'], 'Two stacks of Live Wire.', m({ wire: 2 }));
  tro('ironwake', 'Broadside Cars', ['pattern', 'hull'], 'Two stacks of Flank Guns and +3 armour.', (S) => { m({ flank: 2 })(S); S.armor += 3; });
  tro('jackdaw', 'The Third Shell', ['drone'], 'A shadow of your ship flies opposite you and fires at 30%.', fl('shadow'));
  tro('ossuary', 'A Set of Ribs', ['payload', 'pierce'], 'Two stacks of Saw Teeth. Shots pierce one more.', (S) => { m({ saw: 2 })(S); S.pierce += 1; });
  tro('heliarch', 'Shutter Glass', ['nerve', 'defense'], 'Deflect recharges 50% faster and reaches 25% further.', (S) => { S.defRate += 0.5; S.defR += 0.25; });
  tro('pyresaint', 'The Unburnt Cloth', ['thermal', 'payload'], 'Two stacks of Comet Tails. +20% Thermal infusion.', (S) => { m({ trail: 2 })(S); S.infuse.thermal += 0.2; });
  tro('falseheir', 'Your Own Face', ['pattern', 'rapid'], 'Two stacks of Stutter Breech.', m({ echo: 2 }));
  tro('paladin', 'A Piece of the Wall', ['shield', 'hull'], '+2 shield charges. They recharge 30% faster.', (S) => { S.shieldMax += 2; S.shieldRate += 0.3; });
  tro('choir', 'The Unmade Hymn', ['pattern', 'void'], 'Two stacks of Crown of Thorns. +20% Void infusion.', (S) => { m({ ring: 2 })(S); S.infuse.void += 0.2; });
  tro('cantor', 'The Cantor’s Weight', ['pattern', 'orbit'], 'Two stacks of Orrery and one of Snowball.', m({ moon: 2, grow: 1 }));
  tro('loom', 'The Loose Thread', ['pattern', 'payload'], 'One stack each of Twin Serpents and Live Wire.', m({ helix: 1, wire: 1 }));
  tro('quorum', 'The Fifth Vote', ['spread'], '+2 projectiles.', (S) => { S.extraProj += 2; });
  tro('hunter', 'The Carrion Crown', ['precision', 'heavy'], '+30% damage to captains and bosses. +10% critical chance.', (S) => { S.bigDmg += 0.3; S.crit += 0.1; });
})();

// ---------- Evolutions: a weapon at level 5 with two stacks of the right form becomes something else ----------
window.EVO_LEVEL = 5;
window.EVOLUTIONS = {
  pulse: { form: 'helix', name: 'The Hymnal', color: '#ffd36a', desc: 'A third strand, and every volley repeats.', m: { helix: 1, echo: 1 } },
  scatter: { form: 'ring', name: 'Sunflower', color: '#ffb83a', desc: 'It fires in full circles, far more often.', m: { ring: 3 } },
  ember: { form: 'trail', name: 'Wyrmbreath', color: '#ff6a2a', desc: 'Half again the reach, and the ground stays lit.', m: { trail: 2 }, fx: (S) => { S.w.range += 0.5; } },
  rime: { form: 'mitosis', name: 'Whiteout', color: '#d8fbff', desc: 'Needles divide a third time. +20% fire rate.', m: { mitosis: 1 }, fx: (S) => { S.rate += 0.2; } },
  arccaster: { form: 'wire', name: 'Storm Cage', color: '#fff07a', desc: '+3 jumps, and a cage of current around every spark.', m: { wire: 2, fan: 1 }, fx: (S) => { S.w.extra += 3; } },
  blight: { form: 'barb', name: 'The Garden', color: '#a6ff5a', desc: 'Quills grow twice as fast and every glob seeds more.', m: { barb: 2, mitosis: 1 } },
  rift: { form: 'moon', name: 'The Night Court', color: '#c98aff', desc: 'Four more moons, and larger orbs.', m: { moon: 2 }, fx: (S) => { S.w.size += 0.4; } },
  veyllance: { form: 'fan', name: 'Crown of Light', color: '#8fe6ff', desc: 'Two more beams on each side, all of them wider.', m: { fan: 2 }, fx: (S) => { S.w.size += 0.4; } },
  rail: { form: 'wall', name: 'Cat’s Cradle', color: '#f4fbff', desc: 'Slugs bounce three more times. One more rail.', m: { wall: 3 }, fx: (S) => { S.extraProj += 1; } },
  seeker: { form: 'blast', name: 'Locusts', color: '#ff9a4a', desc: '+4 missiles, all of them hungrier.', m: { seek: 1, blast: 1 }, fx: (S) => { S.w.extra += 4; } },
  wave: { form: 'echo', name: 'The Cathedral', color: '#fff3a0', desc: 'Another repeat, and much wider waves.', m: { echo: 1 }, fx: (S) => { S.w.size += 0.5; } },
  shard: { form: 'boom', name: 'Glass Garden', color: '#a8f4ff', desc: 'Crystals make two more trips and shatter once more.', m: { boom: 2 }, fx: (S) => { S.w.gen += 1; } },
};
