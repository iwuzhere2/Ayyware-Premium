# The Unwritten

A vertical top-down space-shooter roguelike in the vein of *Galaxy Attack* and *Phoenix 2*, with a feudal far-future story: betrayed Great Houses, a storm-desert world, and the blue resin called Veyl that lets ships fold space.

Open `index.html` through any static web server (`python3 -m http.server` in this folder, then visit `http://localhost:8000`). No build step: every script is plain JavaScript.

## How a run works

- **Pick a hull**: Kestrel, Sandstrider or Bulwark. The Foldwright Wraith unlocks after you beat the Act I boss.
- **Three acts**, each a branching star map: Battles, Elites, Encounters (story events with choices), Smuggler markets, Havens and a Boss.
- **In battle**, formations fly in and dive like *Galaxy Attack*. XP gems level you up mid-fight, and each level offers a draft of 3 upgrades. Power Cores raise your primary weapon from level 1 to 8.
- **Story** plays between nodes: a prologue, 3 acts with midpoint, pre-boss and post-boss scenes, banter, 23 encounters and 3 endings. Choices set flags that change later scenes and decide which endings are open.

## The build system

| System | Count | Where |
|---|---|---|
| Elements (statuses) | 6 + Kinetic | `js/data_elements.js` |
| Elemental reactions (every pair) | 15 | `js/data_elements.js` |
| Primary weapons | 12 | `js/data_weapons.js` |
| Auxiliary systems (3 slots) | 10 | `js/data_weapons.js` |
| Hulls | 4 | `js/data_weapons.js` |
| Upgrades | 139 (common / rare / epic / legendary) | `js/data_upgrades.js` |
| Accords (tag-threshold synergies, up to 3 tiers) | 17 | `js/data_synergies.js` |
| Convergences (named multi-piece combos) | 28 | `js/data_synergies.js` |

**How they connect.**
- **Reactions:** every hit applies its weapon's element plus any infused elements. Two different statuses meeting on one enemy trigger a reaction, e.g. Cryo + Thermal is Thermal Shock and Void + Veyl is Foldbreak.
- **Accords:** upgrades carry tags, which are counted into banners.
- **Convergences:** specific pieces (a weapon, an aux, a hull, named upgrades) combine into a convergence.
- **Drafts** lean toward your strongest tags and flag cards that would complete a convergence.

## Code map

- `js/core.js`: canvas scaling, input (drag/keys), audio, sprite loader (`assets/sprites/manifest.json`)
- `js/player.js`: stat block, upgrade granting, Accord and Convergence computation, drafting, codex
- `js/combat.js`: waves, formations, enemy AI, weapons, statuses, reactions, bosses, rendering, HUD
- `js/ui.js`: title, hull select, dialogue, star map, drafts, events, market, haven, build and codex screens
- `js/main.js`: run flow, map generation, save/continue (localStorage), game loop
- `js/story.js`: cast, script, events, banter and lore

## Asset credits (all CC0)

- Ships, enemies, bosses, projectiles, pickups: **Foozle** — Void series (foozlecc.itch.io)
- Explosion and warp effects: **lordfitoi** via Foozle — Pixel Magic Sprite Effects
- Character portraits: **Copperhill** — Cyberpunk Portraits (opengameart.org)
- Backgrounds: *3 layer parallax star and nebula field* (opengameart.org)
- Music: **srg774** — Dark Sci-Fi Audio Pack; *space shooter loop*; **ansimuz** — Warped Space Shooter
- Sound effects: **rubberduck** — 60 CC0 Sci-Fi SFX; **ansimuz**
- Fonts: Cinzel, Cormorant Garamond, Rajdhani (SIL OFL, Google Fonts)

License texts are in `assets/LICENSE-*.txt`.
