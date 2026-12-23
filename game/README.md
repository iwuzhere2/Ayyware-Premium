# The Unwritten

A vertical top-down space-shooter roguelike in the vein of *Galaxy Attack* and *Phoenix 2*, with a feudal far-future story: betrayed Great Houses, a storm-desert world, and the blue resin called Veyl that lets ships fold space.

Built for iPhone in portrait (add it to the Home Screen to play full-screen), and it also runs in any desktop browser.

Open `index.html` through any static web server (`python3 -m http.server` in this folder, then visit `http://localhost:8000`). The built game is committed, so there is nothing to install to play.

## How a run works

- **Pick a hull**: Kestrel, Sandstrider or Bulwark. The Foldwright Wraith unlocks after you beat the Act I boss.
- **Three acts**, each a country you cross by any road you like, forward, sideways or back (`js/campaign.js`, `js/map.js`). Every flight costs a day. Behind you the Throne's fleet burns its way north; if it catches you, you fight a rearguard. Iskarre the hunter flies the same roads and shows her next move. Three strongholds feed the act boss (Shipyard: hull, Gun Battery: lance fire, Signal Tower: reinforcements), and each one you raze weakens that fight.
- **Flights** are flown in legs, about three minutes each (`js/sortie.js`). At the end two gates come down: Home, or Deeper for a captain and an extra prize. Then the flight is graded S to C, and the grade pays in salt and repairs.
- **Tap a place** to scout it before you commit. The places:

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

  Every act guarantees three strongholds, Smugglers, Havens, a Bounty, a Vault and a Pilgrim Ship.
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
| Upgrades | 203 (common / rare / epic / legendary), 21 of them stacking shot forms, 15 captain trophies | `js/data_upgrades.js` |
| Accords (tag-threshold synergies, up to 3 tiers) | 23 | `js/data_synergies.js` |
| Weapon evolutions (level 5 and two of the right form) | 12 | `js/data_forms.js` |
| Convergences (named multi-piece combos) | 48 | `js/data_synergies.js` |

**How they connect.**
- **Reactions:** every hit applies its weapon's element plus any infused elements. Two different statuses meeting on one enemy trigger a reaction, e.g. Cryo + Thermal is Thermal Shock and Void + Veyl is Foldbreak.
- **Accords:** upgrades carry tags, which are counted into banners.
- **Shot forms:** stack Open Hand, Twin Serpents, Saw Teeth and the rest; each one changes how shots leave the ship, fly or land (`js/shots.js`).
- **Deflect:** a second finger, the button or Q throws nearby shots back.
- **Turns:** every battle changes halfway: an ace, a beacon to hold, a crosswind (`js/turns.js`). **Set pieces:** bosses close the walls, steal a form, or burn everything outside a shelter (`js/sets.js`).
- **Convergences:** specific pieces (a weapon, an aux, a hull, named upgrades) combine into a convergence.
- **Drafts** lean toward your strongest tags and flag cards that would complete a convergence.

## Art direction

The whole game is drawn as a hand-inked European sci-fi comic: flat gouache colour, brushed outlines, hatching and paper grain. Every asset was made for this game; nothing comes from a stock game-art pack.

- **Fights** are real-time 3D (three.js) drawn by an ink shader: `src/ink.js` prints colour, light and outlines from two render targets. Ships are Blender models built by the scripts in `tools/blender/ink_*.py`, one shape language per house.
- **Worlds**: eleven landscapes scroll under the fight (`src/world.js`, `src/world_biomes.js`).
- **Characters**: 25 inked portraits (`tools/blender/ink_people.py`), built on the MakeHuman base mesh (CC0).
- **Scenes, map and menus**: `tools/ink`, `tools/map`, `tools/ui`.
- **Sound and music** are synthesised by `tools/audio`; see `assets/music/LICENSE-audio.txt`.
- **Lettering**: Chela One, Shantell Sans and Londrina Solid (SIL Open Font License; texts in `assets/fonts`).

## Code

| Path | What it is |
|---|---|
| `js/` | The simulation, story, map and menus. Plain scripts, no build step. |
| `src/` | The 3D renderer and in-fight HUD. `npm install && npm run build` bundles it into `app.js`, which is committed. |
| `tools/` | Scripts that generate the art and sound. Not needed to play. |
