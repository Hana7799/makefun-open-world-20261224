# 🏮 SERIBU LENTERA

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Hana7799/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Hana7799/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Ride the Sky Dragon. Light 48 shrines. Push back the night. The map itself grows brighter.**

The archipelago of Nusantara Lentera is drowning in an endless dusk. You are
the Penjaga Lentera, the Lantern Keeper, and your one signature mechanic is
the **Dawnline**: 48 lantern shrines stand dark across nine regions, and
every one you light permanently pushes the dawn across the map — night
darkness recedes, the lit radius around shrines grows, foes inside Dawnlight
weaken and drop more, while foes in the dark hit harder and pay better.
Choosing which shrines to light, and which dark roads to risk for loot, is
the route-planning heart of the game. A full Dawn meter unleashes the
**Ledakan Fajar** (Dawn Burst), a ring of sunrise.

A complete open world in one static page, English-first with Indonesian
flavour names glossed throughout:

| System | Count |
| --- | --- |
| Regions (floating market → duskfire volcano) | 9 |
| Towns / houses | 4 / 51 |
| Lantern shrines (the Dawnline) | 48 |
| Landmarks | 40 |
| Named villagers with dialogue | 28 |
| Quests (12 story + 24 villager) | 36 |
| Foe kinds (charge/spit/fly/ambush/split/tank) | 18 |
| Three-phase bosses, gated by shrines lit | 5 |
| Named Shrine Guardians (mini-bosses) | 8 |
| Resources / gather nodes | 12 / 260 |
| Crafting recipes / upgrades | 24 / 16 |
| Fish species (fishing minigame) | 6 |
| Wind-Ring Trial rings (timed grand tour, medals) | 12 |
| Sky-Lantern Festival (release lanterns, raise the festival) | ∞ lanterns |
| Buried Treasure Caches (red ✖ on the map, dig with T) | 16 |
| Sky Dragon mount (Naga Lentera, summon with Y) | 1 |
| Weathers + day-night cycle | 6 |

Plus: **Naga Lentera, the Sky Dragon** — press Y anywhere to summon and ride
her over sea, peaks and rooftops, faster than boat, buffalo or glider, with
a lantern glowing at her tail; **16 buried Treasure Caches** marked with a
red ✖ on the map — press T for a clue to the nearest, dig it up for gold and
rare resources; the **Wind-Ring Trial** — sail, ride or glide through 12 golden rings
in order on a grand tour of all nine regions against the clock for
gold/silver/bronze medals; the **Sky-Lantern Festival** — press L to release
a glowing sky lantern (1 jasmine), every 10 released raises the festival
level and pays out, until a thousand lanterns burn over the archipelago;
**Kiko the civet**, a companion who follows you and auto-gathers nearby
nodes; a **fishing minigame** (V by water, reel on the bite); **8 named Shrine
Guardians** guarding every sixth shrine and dropping Lantern Embers; a road
network with lantern poles and a golden quest route on minimap and full map;
sailboat on rivers and sea, a buffalo mount, a bamboo glider, synthesized
gamelan-flavoured music, save/load, and a win screen when the Keeper of the
Endless Dusk falls.

## Play

Open `game/index.html` in desktop Chrome (no network, no build step), or:

```sh
node serve.ts   # then open the printed local address
```

- **WASD / arrows** — walk · **Shift** — sprint · **Space** — dodge / glider
- **Mouse** — aim · **Left click / J** — keris slash · **Right click / K** — bow
- **E** — talk, gather, light a shrine (1 🔥 Bara Lentera)
- **F** — Dawn Burst when the Dawn meter is full
- **V** — fish by water (cast, then press V again on the BITE)
- **L** — release a sky lantern (1 🌸 jasmine; every 10 = Festival level up)
- **Y** — summon / land Naga Lentera the Sky Dragon (Shift = dive-fast)
- **T** — dig a buried treasure cache (16 red ✖ on the map; T alone = clue)
- **⭕ Wind rings** — touch ring 1 at the Floating Market to start the timed 12-ring tour
- **G** — ride the buffalo (craft the saddle first); water = sailboat
- **M** map · **I** bag · **C** craft · **Q** quests · **U** upgrades · **H** help
- **1–4** jamu tonic / satay / coffee / lamp oil · **F5/F9** save/load · **P** pause · **R** restart

## Source layout

- `game/src/data-world.js` — 9 regions, terrain, roads, 40 landmarks, 48 shrines, nodes, weather
- `game/src/data-quests.js` — 28 villagers, 18 foes, 5 bosses, 36 quests, 24 recipes, 16 upgrades
- `game/src/state.js` — game state, Dawnline, quests, crafting, upgrades, save/load
- `game/src/combat.js` — foe AI, keris/bow/dodge, Dawn Burst, boss phases
- `game/src/render.js` — terrain, settlements, actors, night darkness cut by Dawnlight
- `game/src/hud.js` — HUD, minimap, full map, bag/craft/quest/upgrade panels, menus
- `game/src/audio.js` — synthesized gamelan music and sound effects
- `game/src/systems.js` — Kiko the companion civet, fishing (6 species), 8 Shrine Guardians
- `game/src/festival.js` — Wind-Ring Trial (12 rings, timer, medals), Sky-Lantern Festival
- `game/src/expedition.js` — Naga Lentera the Sky Dragon mount, 16 buried Treasure Caches
- `game/src/main.js` — loop, input, movement (foot/boat/buffalo/glider), interaction
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier

MIT licensed. Original names, art and sounds; no commercial game assets, no
image files — every pixel is drawn with canvas shapes.
