# The Unwritten

A vertical top-down space-shooter roguelike in the vein of *Galaxy Attack* and *Phoenix 2*, with a feudal far-future story: betrayed Great Houses, a storm-desert world, and the blue resin called Veyl that lets ships fold space.

Built for iPhone in portrait (add it to the Home Screen to play full-screen), and it also runs in any desktop browser.

Open `index.html` through any static web server (`python3 -m http.server` in this folder, then visit `http://localhost:8000`). No build step: every script is plain JavaScript.

## How a run works

- **Pick a hull**: Kestrel, Sandstrider or Bulwark. The Foldwright Wraith unlocks after you beat the Act I boss.
- **Three acts**, each a branching sector map of 8 rows and a boss. Tap a world to scout it before you commit. The places:

  | Place | What happens |
  |---|---|
  | Skirmish | A standard formation battle. Salvage and an upgrade draft. |
  | Elite | A named warship. A Rare-or-better prize. |
  | Salt Storm | Lightning strikes are telegraphed, then land, and they hurt enemies too. Sand cuts visibility. Pays double salt and an Epic prize. |
  | Debris Field | Drifting rock blocks shots both ways and breaks into salt. One glinting rock holds a Vault Key. |
  | Convoy | Imperial haulers cross the screen under escort. Each one caught spills salt; the ones that reach the bottom are gone. |
  | Veyl Rift | Costs 8 max hull to enter. Riftborn ships and phasing phantoms; two prize drafts. |
  | Bounty | A mini-boss with its own attack patterns. Kill it within about a minute or it folds away. Pays a bounty, a Vault Key and a Legendary choice. |
  | Vault | Open with a Vault Key for a Legendary relic, or breach it by surviving 35 seconds of endless attack. |
  | Derelict | Risky salvage: strip the reactor, search the hold (maybe an ambush) or pull the black box. |
  | Sanctum | One of four Choir shrines: Thorns (bleed for Epics), Chance (pay salt, roll a random rarity), Order (unmake two upgrades, remake two), Water (heal, max hull or salt). |
  | Encounter | A story event with choices. |
  | Smuggler | Buy upgrades, repairs, cores and weapon swaps. |
  | Haven | Rest, forge or train. The row before every boss is all Havens. |
  | Boss | An escort wave, then the act boss in its own arena: lightning over the desert world, solar storms over the magma world, gravity wells around the Lattice. |

  The map follows Slay the Spire's rule that a special place never follows itself, and every act guarantees a Smuggler, an Elite, a Bounty and a Vault.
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

## Art direction

Rendered, high-resolution art in place of pixel art:
- Ships are hand-shaded HD sprites by MillionthVector. Each faction has its own hull family: Corvane orange plate, Ashguard black and red, Lattice green circuitry, Riftborn alien shells, Imperial blue.
- Each act and stage has its own sky: painted nebulae, two star layers in parallax and a large planet drifting past.
- Shots are additive-blended glowing lasers. Enemy fire is a faction-colored orb with a white core, so it reads on any background.
- Hits use a white flash, short hitstop, screenshake and animated explosion sheets.
- The world renders at up to 3× device resolution with smoothing, and the HUD sits in bands clear of the notch and home indicator.
- The interface uses brass-edged, clipped-corner plates. Type is Michroma for titles, Saira Condensed for the interface and Cormorant Garamond for voices and lore. The fonts are self-hosted, so the game works offline as a Home Screen app.

## Code map

- `js/core.js`: HD canvas pipeline, input (drag/keys), audio, sprite loader (`assets/hd/`)
- `js/player.js`: stat block, upgrade granting, Accord and Convergence computation, drafting, codex
- `js/combat.js`: waves, formations, enemy AI, weapons, statuses, reactions, bosses, rendering, HUD
- `js/stages.js`: place types, sector map generation, stage hazards (storms, debris, rifts, convoys, bounties, vault gauntlets, boss arenas), shrines, derelicts and vaults
- `js/ui.js`: title, hull select, dialogue, star map, drafts, events, market, haven, build and codex screens
- `js/main.js`: run flow, save/continue (localStorage), game loop
- `js/story.js`: cast, script, events, banter and lore

## Asset credits

- Ships, enemies, elites, mini-bosses and bosses: **MillionthVector**, faction ship packs 1–10 and *Random spaceships*. CC-BY 3.0, [millionthvector.blogspot.de](http://millionthvector.blogspot.de); sources on OpenGameArt are listed in `assets/hd/CREDITS.txt`. Cropped, rotated, resized and in places hue-shifted.
- Nebulae, starfields and planets: **Screaming Brain Studios**, *Seamless Space Backgrounds* and *2D Planet Pack 2* (CC0). Gold and red backdrops: **dog-eared**, *Space Backgrounds & Planets* (CC0).
- Explosions: **Sinestesia**, *2D Explosion Animations* 1 and 2 (CC0).
- Lasers, plasma and missiles: **Wenrexa**, *Laser Bullets Pack 2020* (CC0).
- Character portraits: **Copperhill**, *Cyberpunk Portraits* (CC0).
- Music: **srg774**, *Dark Sci-Fi Audio Pack*; *space shooter loop*; **ansimuz**, *Warped Space Shooter* (CC0).
- Sound effects: **rubberduck**, *60 CC0 Sci-Fi SFX*; **ansimuz** (CC0).
- Fonts: **Michroma** (Vernon Adams), **Cormorant Garamond** (Christian Thalmann), **Saira Condensed** (Omnibus-Type), all under the SIL Open Font License (texts in `assets/fonts/`).

Full license notes are in `assets/hd/CREDITS.txt` and `assets/LICENSE-*.txt`.
