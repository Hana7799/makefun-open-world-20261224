// data-quests.js — people and trouble: 28 named villagers with dialogue,
// 18 foe kinds, 5 bosses, 12 story quests, 24 side quests, 24 recipes and
// 16 upgrades. Every count in the title is counted from these tables.
'use strict';
const OWQ = window.OW;

// [name, role, town, shirt, line] — talk with E; some hand out side quests.
const NPC_ROWS = [
  ['Nenek Sari', 'Lantern Keeper', 'pasar', '#b23a48', 'Every lantern you light brings the dawn one step closer, child.'],
  ['Pak Haji Darma', 'Market Chief', 'pasar', '#38618c', 'The floating market never sleeps. Boats arrive, and news arrives with them.'],
  ['Mbak Rini', 'Spice Seller', 'pasar', '#e07a3f', 'My spices come from three islands. Smell this nutmeg from the east.'],
  ['Bang Udin', 'Fisherman', 'pasar', '#2a9d8f', 'River fish grew huge once the dock lantern lit again. Press V by water to fish!'],
  ['Dewi Lestari', 'Lantern Maker', 'pasar', '#d9a441', 'My lanterns use whispering-forest bamboo. Light, and hard to snuff out.'],
  ['Ki Broto', 'Shadow Puppeteer', 'pasar', '#7b4b94', 'The shadows on Fog Isle move by themselves. I do not move them.'],
  ['Pak Tani Wardi', 'Rice Farmer', 'desa', '#67ad3e', 'A thousand terrace steps, a thousand little mirrors for the sun.'],
  ['Ibu Lastri', 'Rice Pounder', 'desa', '#c4743f', 'This year the golden rice is heavy. Even the buffalo is smiling.'],
  ['Joko Prasetyo', 'Buffalo Herder', 'desa', '#8a5a2b', 'My buffalo Si Banteng runs for honey. Craft a saddle and ride him with G.'],
  ['Sinta Ayu', 'Village Teacher', 'desa', '#38618c', 'The children draw maps of the isles from their grandmothers stories.'],
  ['Mbah Wiryo', 'Village Elder', 'desa', '#6b4a4a', 'Once dawn reached the volcano. Then the lanterns went out, one by one.'],
  ['Ratna Sari', 'Fortress Guard', 'benteng', '#b23a48', 'This stone fortress was built from stones lifted together.'],
  ['Kapten Bima', 'Watch Commander', 'benteng', '#22384f', 'The salt raiders grow bolder. The east road needs a guardian.'],
  ['Pustakawan Nara', 'Palm-Leaf Librarian', 'benteng', '#7b4b94', 'The oldest palm leaf tells of the forty-eighth lantern.'],
  ['Tukang Besi Guntur', 'Blacksmith', 'benteng', '#573b3b', 'Iron from the salt desert, embers from the volcano. Your blade could be legend.'],
  ['Dokter Maya', 'City Healer', 'benteng', '#2a9d8f', 'Jasmine and wild honey. That is my recipe for almost every wound.'],
  ['Walikota Arga', 'Fortress Mayor', 'benteng', '#d9a441', 'This city is safe while the gate lantern stays lit.'],
  ['Kapten Sari Laut', 'Boat Captain', 'pelabuhan', '#19a7c9', 'My ship wrecked on the white coral. Its shells still sing there.'],
  ['Nelayan Paiman', 'Coral Fisher', 'pelabuhan', '#e8d29a', 'The coral glows at night. Do not step on it; follow its light.'],
  ['Mbak Tuti', 'Fish Seller', 'pelabuhan', '#e07a3f', 'Fresh fish! Caught before dawn, sold before the heat!'],
  ['Pak Selam', 'Pearl Diver', 'pelabuhan', '#38618c', 'Pearls hide in the big shells. A giant crab guards them, careful.'],
  ['Rara Mendut', 'Harbour Singer', 'pelabuhan', '#b23a48', 'My song is about a lantern that crossed the sea. Want to hear it?'],
  ['Kakek Ombak', 'Lighthouse Keeper', 'pelabuhan', '#6b4a4a', 'This lighthouse is our greatest lantern. Guard its flame, child.'],
  ['Petapa Kabut', 'Fog Hermit', 'pasar', '#4a6b8a', 'On Fog Isle your shadow walks ahead of you. Just follow it.'],
  ['Pemburu Laras', 'Forest Hunter', 'desa', '#14532d', 'The bamboo tiger never attacks someone carrying light.'],
  ['Pedagang Kelana', 'Wandering Trader', 'benteng', '#c4743f', 'I sell maps and buy stories. Yours would fetch a high price in the east.'],
  ['Anak Layangan Bimo', 'Kite Kid', 'desa', '#d9a441', 'My kite flew all the way to the hill! I can see the volcano from there!'],
  ['Penambang Bara', 'Ember Miner', 'pelabuhan', '#e25822', 'Lantern embers from the crater never cool. Magic, right?'],
];
OWQ.NPCS = NPC_ROWS.map(([name, role, town, shirt, line], i) => ({
  id: i, name, role, town, shirt, line, x: 0, y: 0, homeX: 0, homeY: 0, phase: i * 1.7,
}));

// 18 foe kinds. behavior: chase | charge | spit | fly | tank | split | ambush
const ENEMY_ROWS = [
  ['crab', 'Giant Reef Crab', 46, 9, 62, 'ambush', '#e25822'],
  ['thief', 'Market Thief', 38, 8, 118, 'chase', '#7b4b94'],
  ['spirit', 'Snuffed-Lantern Spirit', 34, 11, 84, 'fly', '#9fd8e8'],
  ['boar', 'Terrace Boar', 58, 12, 96, 'charge', '#8a5a2b'],
  ['heron', 'Angry Heron', 30, 8, 132, 'fly', '#e8e3d5'],
  ['tiger', 'Bamboo Tiger', 72, 16, 124, 'charge', '#e07a3f'],
  ['monkey', 'Fruit-Thief Monkey', 28, 6, 148, 'chase', '#a9713f'],
  ['wisp', 'Fog Wisp', 26, 13, 92, 'spit', '#7fd4c1'],
  ['croc', 'Mirror-Lake Crocodile', 88, 18, 70, 'ambush', '#386641'],
  ['leech', 'Black Swamp Leech', 24, 7, 76, 'split', '#3c5a75'],
  ['pirate', 'Coral Pirate', 64, 14, 104, 'chase', '#22384f'],
  ['jelly', 'Glow Jellyfish', 32, 12, 58, 'spit', '#e88ac0'],
  ['scorpion', 'Salt Scorpion', 52, 15, 88, 'ambush', '#b23a48'],
  ['raider', 'Salt Raider', 68, 15, 110, 'charge', '#c4743f'],
  ['vulture', 'Desert Vulture', 36, 10, 140, 'fly', '#6b4a4a'],
  ['golem', 'Fortress Stone Golem', 130, 20, 52, 'tank', '#8d99ae'],
  ['imp', 'Little Ember Imp', 42, 14, 116, 'spit', '#e25822'],
  ['shadow', 'Shadow Puppet', 56, 17, 126, 'split', '#1c2438'],
];
OWQ.ENEMIES = {};
for (const [id, name, hp, dmg, speed, behavior, color] of ENEMY_ROWS) {
  OWQ.ENEMIES[id] = { id, name, hp, dmg, speed, behavior, color };
}
OWQ.ENEMY_COUNT = ENEMY_ROWS.length;

// Five bosses, each with three phases and a named arena on the map.
OWQ.BOSSES = [
  { id: 'kepiting', name: 'KING OF THE WHITE CORAL', title: 'Raja Kepiting Karang', x: 3560, y: 2980, hp: 520, dmg: 20, color: '#e25822', minLit: 0, reward: 220 },
  { id: 'harimau', name: 'WHITE BAMBOO TIGER', title: 'Harimau Bambu Putih', x: 620, y: 880, hp: 760, dmg: 24, color: '#f2ead8', minLit: 6, reward: 340 },
  { id: 'buaya', name: 'MIRROR LAKE LEVIATHAN', title: 'Buaya Danau Cermin', x: 2200, y: 980, hp: 980, dmg: 27, color: '#2f7d32', minLit: 14, reward: 480 },
  { id: 'wayang', name: 'THE SHADOW PUPPETEER', title: 'Dalang Bayangan', x: 1450, y: 420, hp: 1240, dmg: 30, color: '#1c2438', minLit: 24, reward: 650 },
  { id: 'senja', name: 'KEEPER OF THE ENDLESS DUSK', title: 'Penjaga Senja Abadi', x: 3950, y: 620, hp: 1680, dmg: 34, color: '#ff7847', minLit: 36, reward: 1000 },
];

// Quest objectives: talk(npc) gather(item,n) kill(region,n) light(total)
// visit(landmark) boss(index). Rewards: gold + xp (+ item sometimes).
OWQ.STORY_QUESTS = [
  { title: 'The First Lantern', text: 'Talk to Nenek Sari at the Floating Market', type: 'talk', npc: 0, gold: 40, xp: 30 },
  { title: 'Embers for the Dock', text: 'Gather 3 Lantern Embers', type: 'gather', item: 'bara', n: 3, gold: 60, xp: 45 },
  { title: 'Dawn, One Step', text: 'Light shrines until 3 are burning', type: 'light', n: 3, gold: 90, xp: 70 },
  { title: 'Road to the Terraces', text: 'Visit the Golden Rice Barn', type: 'visit', landmark: 5, gold: 80, xp: 60 },
  { title: 'Boars on the Steps', text: 'Defeat 5 foes in the Thousand-Step Terraces', type: 'kill', region: 'sawah', n: 5, gold: 120, xp: 90 },
  { title: 'The Palm-Leaf Map', text: 'Talk to Librarian Nara in Stone Fortress City', type: 'talk', npc: 13, gold: 110, xp: 85 },
  { title: 'Ten Lanterns', text: 'Light shrines until 10 are burning', type: 'light', n: 10, gold: 180, xp: 140 },
  { title: 'King of White Coral', text: 'Defeat the KING OF THE WHITE CORAL', type: 'boss', boss: 0, gold: 260, xp: 200 },
  { title: 'The White Tiger', text: 'Defeat the WHITE BAMBOO TIGER (needs 6 lit shrines)', type: 'boss', boss: 1, gold: 340, xp: 260 },
  { title: 'Twenty-Four Dawns', text: 'Light shrines until 24 are burning', type: 'light', n: 24, gold: 420, xp: 320 },
  { title: 'The Shadow Puppeteer', text: 'Defeat THE SHADOW PUPPETEER on Fog Isle (needs 24 lit)', type: 'boss', boss: 3, gold: 650, xp: 480 },
  { title: 'The Last Dusk', text: 'Defeat the KEEPER OF THE ENDLESS DUSK (needs 36 lit)', type: 'boss', boss: 4, gold: 1200, xp: 900 },
];

// 24 side quests handed out by named villagers (giver = NPC index).
const SIDE_ROWS = [
  [3, 'Fish for the Market', 'gather', 'ikan', 4, 70], [4, 'Bamboo for Lanterns', 'gather', 'bambu', 5, 80],
  [2, 'Spices from the East', 'gather', 'rempah', 3, 90], [7, 'Rice for the Barn', 'gather', 'padi', 6, 85],
  [8, 'Honey for Si Banteng', 'gather', 'madu', 2, 75], [15, 'Jasmine for Medicine', 'gather', 'bunga', 4, 95],
  [14, 'Iron for a Blade', 'gather', 'besi', 4, 130], [20, 'Pearl Shells', 'gather', 'kerang', 3, 140],
  [27, 'Crater Sulfur', 'gather', 'belerang', 3, 160], [18, 'Pink Salt', 'gather', 'garam', 4, 110],
  [12, 'Make the East Road Safe', 'kill', 'garam', 6, 170], [11, 'Thieves at the Gate', 'kill', 'benteng', 5, 140],
  [24, 'The Stalking Tiger', 'kill', 'bambu', 6, 180], [17, 'Coral Pirates', 'kill', 'karang', 6, 190],
  [22, 'Lighthouse Light', 'light', '', 8, 200], [0, 'Grandmothers Lanterns', 'light', '', 16, 320],
  [13, 'The Lost Palm Leaf', 'visit', 27, 0, 120], [21, 'Song at the Lighthouse', 'visit', 16, 0, 130],
  [26, 'Bimos Kite', 'visit', 36, 0, 90], [5, 'The Puppet Stage', 'visit', 32, 0, 210],
  [16, 'Shadow-Puppet Square', 'visit', 26, 0, 100], [9, 'The Childrens Map', 'visit', 13, 0, 110],
  [19, 'Dawn Fish', 'gather', 'ikan', 6, 120], [25, 'Stories from the East', 'kill', 'gunung', 6, 260],
];
OWQ.SIDE_QUESTS = SIDE_ROWS.map(([giver, title, type, target, n, gold], i) => ({
  id: i, giver, title, type,
  item: type === 'gather' ? target : null,
  region: type === 'kill' ? target : null,
  landmark: type === 'visit' ? target : null,
  n, gold, xp: Math.round(gold * 0.75),
  text: type === 'gather' ? `Gather ${n} × ${(OWQ.RESOURCES.find((r) => r.id === target) || {}).name || target}` :
    type === 'kill' ? `Defeat ${n} foes in ${(OWQ.REGIONS.find((r) => r.id === target) || {}).sub || target}` :
    type === 'light' ? `Light shrines until ${n} are burning` : 'Visit the marked landmark',
}));

// 24 crafting recipes. Effects are real: stats, consumables, traversal gear.
OWQ.RECIPES = [
  { id: 'jamu', name: 'Jamu Herbal Tonic', icon: '✚', cost: { bunga: 1, madu: 1 }, kind: 'consumable', desc: '+60 HP when used (1)' },
  { id: 'sate', name: 'Grilled Fish Satay', icon: '🍢', cost: { ikan: 2, rempah: 1 }, kind: 'consumable', desc: '+40 HP, full stamina (2)' },
  { id: 'kopi', name: 'Kopi Tubruk Coffee', icon: '☕', cost: { rempah: 1, madu: 1 }, kind: 'consumable', desc: 'Full stamina + fast run 20s (3)' },
  { id: 'anakpanah', name: 'Bamboo Arrows ×8', icon: '🏹', cost: { bambu: 2 }, kind: 'arrows', desc: '+8 arrows' },
  { id: 'minyak', name: 'Lantern Oil', icon: '☀', cost: { bara: 1, bunga: 1 }, kind: 'consumable', desc: 'Dawn Burst fully charged (4)' },
  { id: 'perisai', name: 'Rattan Shield', icon: '⬟', cost: { bambu: 4, kayu: 2 }, kind: 'armor', tier: 1, desc: 'Armor +2' },
  { id: 'zirah', name: 'Salt-Iron Armour', icon: '◆', cost: { besi: 5, garam: 2 }, kind: 'armor', tier: 2, desc: 'Armor +5' },
  { id: 'zirah2', name: 'Obsidian Armour', icon: '▲', cost: { besi: 6, belerang: 3 }, kind: 'armor', tier: 3, desc: 'Armor +9' },
  { id: 'pedang1', name: 'Sharp Bamboo Keris', icon: '†', cost: { bambu: 3, besi: 1 }, kind: 'weapon', tier: 1, desc: 'Attack +4' },
  { id: 'pedang2', name: 'Fortress Iron Sword', icon: '⚔', cost: { besi: 5, kayu: 2 }, kind: 'weapon', tier: 2, desc: 'Attack +9' },
  { id: 'pedang3', name: 'Dusk-Ember Keris', icon: '🔥', cost: { besi: 6, bara: 3, belerang: 2 }, kind: 'weapon', tier: 3, desc: 'Attack +16, burning hits' },
  { id: 'busur1', name: 'Bamboo Bow', icon: '🏹', cost: { bambu: 4, bunga: 1 }, kind: 'bow', tier: 1, desc: 'Arrows +6 dmg' },
  { id: 'busur2', name: 'Teak Bow', icon: '◎', cost: { kayu: 5, besi: 2 }, kind: 'bow', tier: 2, desc: 'Arrows +13 dmg' },
  { id: 'layar', name: 'Fast Sail', icon: '⛵', cost: { bambu: 4, kayu: 3 }, kind: 'gear', desc: 'Boat +45% speed' },
  { id: 'pelana', name: 'Buffalo Saddle', icon: '🐃', cost: { kayu: 3, padi: 3 }, kind: 'gear', desc: 'Ride the buffalo (G), +60% speed' },
  { id: 'layang', name: 'Bamboo Glider Wing', icon: '🪁', cost: { bambu: 6, bunga: 2 }, kind: 'gear', desc: 'Glider: hold Space up high' },
  { id: 'sepatu', name: 'Woven Shoes', icon: '»', cost: { bambu: 2, bunga: 2 }, kind: 'gear', desc: 'Run +12%' },
  { id: 'tas', name: 'Big Woven Bag', icon: '▣', cost: { bambu: 3, padi: 2 }, kind: 'gear', desc: 'Gather +1 per node' },
  { id: 'kalung', name: 'Pearl-Shell Necklace', icon: '○', cost: { kerang: 3, bunga: 1 }, kind: 'gear', desc: 'XP +15%' },
  { id: 'cincin', name: 'Red Salt Ring', icon: '◎', cost: { garam: 3, besi: 1 }, kind: 'gear', desc: 'Foe gold +25%' },
  { id: 'topi', name: 'Rain Hat', icon: '△', cost: { bambu: 2, padi: 2 }, kind: 'gear', desc: 'Storms no longer slow you' },
  { id: 'lentera', name: 'Hand Lantern', icon: '🏮', cost: { bambu: 2, bara: 1 }, kind: 'gear', desc: 'Wider personal light at night' },
  { id: 'gendang', name: 'Little Gamelan Drum', icon: '●', cost: { kayu: 3, rempah: 1 }, kind: 'gear', desc: 'Dawn Burst +40% dmg' },
  { id: 'peta', name: 'Palm-Leaf Map', icon: '✦', cost: { kayu: 1, bunga: 2 }, kind: 'gear', desc: 'All landmarks shown on the map' },
];

// 16 upgrades: four tracks of four, bought with level-up points (U).
OWQ.UPGRADES = [
  ['Body', 'Teakwood Skin', '+20 max HP'], ['Body', 'Long Breath', '+30 stamina'],
  ['Body', 'Light Steps', '+8% speed'], ['Body', 'Banyan Heart', 'HP regeneration'],
  ['Keris', 'Wide Slash', 'Keris arc +30%'], ['Keris', 'Fast Hands', 'Attack 20% faster'],
  ['Keris', 'Eagle Eye', 'Arrows pierce foes'], ['Keris', 'Ember-Tipped Keris', 'Hits set foes burning'],
  ['Dawn', 'Little Flame', 'Dawn Burst +25%'], ['Dawn', 'Self-Lighting Lantern', 'Shrines need no ember'],
  ['Dawn', 'Dawn on Your Back', 'Foes in light deal -35% dmg'], ['Dawn', 'Sunrise', 'Dawn Burst also heals you'],
  ['Road', 'Sailor Legs', 'Boat +25% speed'], ['Road', 'Buffalo Friend', 'Buffalo +25%, never tires'],
  ['Road', 'Kite Wind', 'Glider lasts longer'], ['Road', 'Pathfinder', 'Landmarks give 2× XP'],
].map(([track, name, desc], i) => ({ id: i, track, name, desc }));

OWQ.COUNTS = {
  regions: OWQ.REGIONS.length, landmarks: OWQ.LANDMARKS.length,
  npcs: OWQ.NPCS.length, enemies: OWQ.ENEMY_COUNT, bosses: OWQ.BOSSES.length,
  storyQuests: OWQ.STORY_QUESTS.length, sideQuests: OWQ.SIDE_QUESTS.length,
  recipes: OWQ.RECIPES.length, upgrades: OWQ.UPGRADES.length,
  resources: OWQ.RESOURCES.length, weathers: OWQ.WEATHERS.length, towns: OWQ.TOWNS.length,
};
