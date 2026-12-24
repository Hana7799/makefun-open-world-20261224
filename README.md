# 🏮 SERIBU LENTERA

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Hana7799/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Hana7799/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Light 48 shrines. Push back the night. The map itself grows brighter.**

The archipelago of Nusantara Lentera is drowning in an endless dusk. You are
the Penjaga Lentera, the Lantern Keeper, and your one signature mechanic is
the **Dawnline**: 48 lantern shrines stand dark across nine regions, and
every one you light permanently pushes the dawn across the map — night
darkness recedes, the lit radius around shrines grows, foes inside Dawnlight
weaken and drop more, while foes in the dark hit harder and pay better.
Choosing which shrines to light, and which dark roads to risk for loot, is
the route-planning heart of the game. A full Dawn meter unleashes the
**Ledakan Fajar** (Dawn Burst), a ring of sunrise.

A complete open world in one static page: 9 named regions (floating lantern
market, thousand-step rice terraces, whispering bamboo forest, mirror lake,
white coral coast, red salt desert, stone fortress city, duskfire volcano,
shadow-puppet fog isle), 4 settlements, a road network with a golden quest
route on minimap and full map, 40 discoverable landmarks, 28 named villagers
with dialogue, 36 quests (12 story + 24 from villagers), 18 foe kinds with
charge/spit/fly/ambush/split/tank behaviours, 5 three-phase bosses gated by
shrines lit, 12 gatherable resources across 260 nodes, 24 crafting recipes,
16 upgrades in 4 tracks, sailboat on rivers and sea, a buffalo mount, a
bamboo glider, day-night cycle, 6 weathers, synthesized gamelan-flavoured
music, save/load, and a win screen when the Keeper of the Endless Dusk falls.

## Play

Open `game/index.html` in desktop Chrome (no network, no build step), or:

```sh
node serve.ts   # then open the printed local address
```

- **WASD / arrows** — walk · **Shift** — sprint · **Space** — dodge / glider
- **Mouse** — aim · **Left click / J** — keris slash · **Right click / K** — bow
- **E** — talk, gather, light a shrine (1 🔥 Bara Lentera)
- **F** — Ledakan Fajar when the Dawn meter is full
- **G** — ride the buffalo (craft the Pelana first); water = sailboat
- **M** map · **I** bag · **C** craft · **Q** quests · **U** upgrades · **H** help
- **1–4** jamu / sate / kopi / minyak · **F5/F9** save/load · **P** pause · **R** restart

## Source layout

- `game/src/data-world.js` — 9 regions, terrain, roads, 40 landmarks, 48 shrines, nodes, weather
- `game/src/data-quests.js` — 28 villagers, 18 foes, 5 bosses, 36 quests, 24 recipes, 16 upgrades
- `game/src/state.js` — game state, Dawnline, quests, crafting, upgrades, save/load
- `game/src/combat.js` — foe AI, keris/bow/dodge, Dawn Burst, boss phases
- `game/src/render.js` — terrain, settlements, actors, night darkness cut by Dawnlight
- `game/src/hud.js` — HUD, minimap, full map, bag/craft/quest/upgrade panels, menus
- `game/src/audio.js` — synthesized gamelan music and sound effects
- `game/src/main.js` — loop, input, movement (foot/boat/buffalo/glider), interaction
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier

MIT licensed. Original names, art and sounds; no commercial game assets, no
image files — every pixel is drawn with canvas shapes.
