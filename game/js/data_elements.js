// ELEMENTS & REACTIONS
// Each element applies a status. Two different statuses meeting on one enemy trigger a Reaction.
window.ELEMENTS = {
  kinetic: { name: 'Kinetic', color: '#e8e2d0', glyph: '◆', status: null,
    desc: 'Raw mass-driver force. No status, but ignores 50% armor and shatters shields.' },
  thermal: { name: 'Thermal', color: '#ff7a2e', glyph: '✹', status: 'Burn',
    desc: 'Burn: deals 20% of hit damage per second for 3s. Stacks intensity up to 5.' },
  cryo: { name: 'Cryo', color: '#7fe3ff', glyph: '❄', status: 'Chill',
    desc: 'Chill: slows 8% per stack. At 5 stacks the target Freezes for 1.2s.' },
  arc: { name: 'Arc', color: '#ffe95a', glyph: 'ϟ', status: 'Shock',
    desc: 'Shock: hits arc to 1 nearby enemy for 35% damage. Shocked enemies take +10% damage.' },
  toxin: { name: 'Toxin', color: '#8dff5a', glyph: '☣', status: 'Corrode',
    desc: 'Corrode: stacking poison (up to 10) that strips 4% armor per stack.' },
  void: { name: 'Void', color: '#b46bff', glyph: '◉', status: 'Rift',
    desc: 'Rift: +15% damage taken. When a Rifted enemy dies it implodes, pulling and damaging neighbours.' },
  veyl: { name: 'Veyl', color: '#4fb8ff', glyph: '✧', status: 'Echo',
    desc: 'Echo: stores 30% of damage dealt; after 2s the memory detonates on the target.' },
};
window.ELEMENT_IDS = ['thermal', 'cryo', 'arc', 'toxin', 'void', 'veyl'];

// Reaction key is the two element ids sorted alphabetically joined by '+'
window.REACTIONS = {
  'cryo+thermal': { name: 'Thermal Shock', color: '#ffb38a',
    desc: 'Sudden expansion cracks the hull: 300% burst damage to the target.' },
  'arc+thermal': { name: 'Overload', color: '#ffc04a',
    desc: 'Plasma detonation: 150% damage in a radius.' },
  'thermal+toxin': { name: 'Combustion', color: '#d4ff4a',
    desc: 'Corrosive vapour ignites: Burn spreads to all nearby enemies, toxin stacks deal instant damage.' },
  'thermal+void': { name: 'Solar Collapse', color: '#ff6ad5',
    desc: 'A miniature star forms: pulls enemies in and burns them for 2.5s.' },
  'thermal+veyl': { name: 'Pyre Vision', color: '#ffd1a0',
    desc: 'Echo damage is doubled and the target bursts into a ring of burning motes.' },
  'arc+cryo': { name: 'Superconduct', color: '#c8f7ff',
    desc: 'Stun 0.8s. Target takes +25% damage from all sources for 4s.' },
  'cryo+toxin': { name: 'Embrittle', color: '#b6ffd8',
    desc: 'Frozen poison crystallises: every hit on the target crits for 3s.' },
  'cryo+void': { name: 'Stasis', color: '#9aa9ff',
    desc: 'Held outside time for 2s. Damage taken is stored and released ×1.5.' },
  'cryo+veyl': { name: 'Glacial Memory', color: '#bfe9ff',
    desc: 'Six remembered ice shards burst outward, chilling what they touch.' },
  'arc+toxin': { name: 'Catalyze', color: '#e6ff7a',
    desc: 'Current carries the poison: Corrode stacks copy to 4 nearby enemies.' },
  'arc+void': { name: 'Ion Storm', color: '#d9a0ff',
    desc: 'The rift conducts: 5 lightning strikes on random nearby enemies.' },
  'arc+veyl': { name: 'Synapse', color: '#8fe0ff',
    desc: 'Every enemy carrying Echo on the field is struck for 80% damage.' },
  'toxin+void': { name: 'Blight Rift', color: '#9cff9c',
    desc: 'A wound in space leaks poison: area deals heavy Toxin damage for 3s.' },
  'toxin+veyl': { name: 'Hallucinate', color: '#c6ffee',
    desc: 'Veyl-dreams take the pilot: the enemy is Turned for 3s and rams its allies.' },
  'veyl+void': { name: 'Foldbreak', color: '#ffffff',
    desc: 'The Foldwright trick, weaponised: the target is folded through itself for 500% damage.' },
};
window.reactionKey = (a, b) => [a, b].sort().join('+');
