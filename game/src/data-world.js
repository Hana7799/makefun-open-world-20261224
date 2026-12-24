// data-world.js — the archipelago of Seribu Lentera: 9 named regions, terrain
// generation, settlements, roads, 40 landmarks, 48 lantern shrines, gather
// nodes, weather and the Dawnline that the shrines push across the map.
'use strict';
window.OW = window.OW || {};
const OW = window.OW;

OW.WORLD_W = 4800;
OW.WORLD_H = 3600;
OW.CELL = 40;
OW.GRID_W = OW.WORLD_W / OW.CELL;
OW.GRID_H = OW.WORLD_H / OW.CELL;

// Deterministic RNG so every visit (and every screenshot) sees the same world.
OW.mulberry = function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
OW.hash2 = function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
OW.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
OW.lerp = (a, b, t) => a + (b - a) * t;
OW.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Nine regions. `lift` shapes elevation, `hue` paints the ground, `foes` are
// the enemy kinds that haunt it (see data-quests.js ENEMIES).
OW.REGIONS = [
  { id: 'pasar',    name: 'Pasar Apung Lampion',   sub: 'Floating Lantern Market', x: 950,  y: 2650, lift: 0.16, ground: '#439f66', ground2: '#3d9660', water: '#1d7f9e', tree: '#1e6b3c', foes: ['crab', 'thief', 'spirit'] },
  { id: 'sawah',    name: 'Sawah Seribu Tangga',   sub: 'Thousand-Step Rice Terraces', x: 1650, y: 2000, lift: 0.30, ground: '#7ec850', ground2: '#74ba47', water: '#57b8a2', tree: '#2f7d32', foes: ['boar', 'heron', 'spirit'] },
  { id: 'bambu',    name: 'Hutan Bambu Berbisik',  sub: 'Whispering Bamboo Forest', x: 800,  y: 1150, lift: 0.34, ground: '#2e7d4f', ground2: '#2a7449', water: '#1d7f9e', tree: '#14532d', foes: ['tiger', 'monkey', 'wisp'] },
  { id: 'danau',    name: 'Danau Cermin',          sub: 'Mirror Lake', x: 2200, y: 1150, lift: -0.34, ground: '#4caf7d', ground2: '#3d9668', water: '#2a9dc4', tree: '#1e6b3c', foes: ['croc', 'heron', 'leech'] },
  { id: 'karang',   name: 'Pantai Karang Putih',   sub: 'White Coral Coast', x: 3350, y: 2750, lift: 0.05, ground: '#e8d29a', ground2: '#d9bd7c', water: '#19a7c9', tree: '#2e8b57', foes: ['crab', 'pirate', 'jelly'] },
  { id: 'garam',    name: 'Gurun Garam Merah',     sub: 'Red Salt Desert', x: 3700, y: 1800, lift: 0.26, ground: '#d98a5a', ground2: '#d07f50', water: '#7fd4c1', tree: '#8a5a2b', foes: ['scorpion', 'raider', 'vulture'] },
  { id: 'benteng',  name: 'Kota Benteng Batu',     sub: 'Stone Fortress City', x: 2750, y: 2150, lift: 0.30, ground: '#8fae6b', ground2: '#7a9957', water: '#2a9dc4', tree: '#386641', foes: ['raider', 'thief', 'golem'] },
  { id: 'gunung',   name: 'Gunung Api Senja',      sub: 'Duskfire Volcano', x: 3950, y: 750,  lift: 0.95, ground: '#6b4a4a', ground2: '#634444', water: '#e25822', tree: '#3d2b2b', foes: ['imp', 'golem', 'vulture'] },
  { id: 'kabut',    name: 'Pulau Kabut Wayang',    sub: 'Shadow-Puppet Fog Isle', x: 1450, y: 480,  lift: 0.36, ground: '#4a6b8a', ground2: '#3c5a75', water: '#274b73', tree: '#22384f', foes: ['wisp', 'shadow', 'leech'] },
];

// Four settlements with houses, stalls, docks and named villagers.
OW.TOWNS = [
  { id: 'pasar',   name: 'Pasar Apung Lampion', x: 950,  y: 2650, houses: 14, dock: true },
  { id: 'desa',    name: 'Desa Sawah Tangga',   x: 1650, y: 2050, houses: 10, dock: false },
  { id: 'benteng', name: 'Kota Benteng Batu',   x: 2750, y: 2150, houses: 16, dock: false },
  { id: 'pelabuhan', name: 'Pelabuhan Karang',  x: 3300, y: 2680, houses: 11, dock: true },
];

// Roads: the route network the map draws and the player follows.
OW.ROADS = [
  ['pasar', 'desa'], ['desa', 'benteng'], ['benteng', 'pelabuhan'],
  ['pasar', 'pelabuhan'], ['desa', 'danau'], ['benteng', 'garam'],
  ['pasar', 'bambu'], ['bambu', 'kabut'], ['danau', 'gunung'],
  ['garam', 'gunung'], ['bambu', 'danau'], ['benteng', 'danau'],
];
OW.ROAD_POINTS = {
  pasar: [950, 2650], desa: [1650, 2050], benteng: [2750, 2150],
  pelabuhan: [3300, 2680], danau: [2200, 1150], garam: [3700, 1800],
  bambu: [800, 1150], kabut: [1450, 480], gunung: [3950, 750],
};

// Forty discoverable landmarks, each pinned to a region offset.
const LM = [
  ['pasar', 'Dermaga Seribu Lampion', -160, 90], ['pasar', 'Menara Genderang', 150, -130],
  ['pasar', 'Jembatan Bambu Melengkung', 260, 60], ['pasar', 'Pohon Beringin Tua', -240, -120],
  ['sawah', 'Tangga Air Tujuh', -200, -160], ['sawah', 'Lumbung Padi Emas', 180, 120],
  ['sawah', 'Kincir Angin Sawah', 300, -80], ['sawah', 'Batu Kerbau Tidur', -320, 140],
  ['bambu', 'Gerbang Bambu Raksasa', 60, 220], ['bambu', 'Air Terjun Berbisik', -220, -140],
  ['bambu', 'Rumpun Bambu Hitam', 240, -180], ['bambu', 'Kuil Lumut Kecil', -80, -300],
  ['danau', 'Dermaga Perahu Kaca', -260, 160], ['danau', 'Pulau Teratai Raksasa', 40, -40],
  ['danau', 'Menara Pengintai Danau', 320, 180], ['danau', 'Sumber Air Hangat', -340, -160],
  ['karang', 'Mercusuar Karang Putih', 220, 160], ['karang', 'Kapal Karam Kapten Sari', -280, 220],
  ['karang', 'Gua Kerang Bernyanyi', 120, -260], ['karang', 'Pasar Ikan Subuh', -140, -120],
  ['garam', 'Danau Garam Merah Muda', -180, 120], ['garam', 'Pilar Garam Kembar', 240, -140],
  ['garam', 'Kuil Matahari Terbenam', 40, -320], ['garam', 'Sumur Karavan Tua', -320, -60],
  ['benteng', 'Gerbang Benteng Batu', -260, 40], ['benteng', 'Menara Jam Gamelan', 60, -180],
  ['benteng', 'Alun-Alun Wayang', 140, 140], ['benteng', 'Perpustakaan Daun Lontar', -120, -260],
  ['gunung', 'Kawah Senja Membara', 0, -60], ['gunung', 'Jembatan Obsidian', -300, 220],
  ['gunung', 'Tambang Belerang Kuning', 260, 200], ['gunung', 'Kuil Api Terakhir', -140, -300],
  ['kabut', 'Panggung Wayang Raksasa', 0, 60], ['kabut', 'Hutan Pohon Bayangan', -280, -120],
  ['kabut', 'Danau Kabut Abadi', 260, 140], ['kabut', 'Menara Lampu Hilang', 120, -280],
  ['sawah', 'Bukit Layang-Layang', 420, 260], ['danau', 'Jembatan Pelangi Kayu', -420, 300],
  ['karang', 'Taman Karang Bercahaya', 380, 320], ['garam', 'Bukit Pasir Bernyanyi', 420, 240],
];
OW.LANDMARKS = LM.map(([region, name, dx, dy], i) => {
  const r = OW.REGIONS.find((x) => x.id === region);
  return { id: i, region, name, x: r.x + dx, y: r.y + dy, found: false };
});

OW.WEATHERS = [
  { id: 'clear', name: 'Cerah · Clear', icon: '☀' },
  { id: 'rain', name: 'Hujan · Rain', icon: '🌧' },
  { id: 'storm', name: 'Badai · Storm', icon: '⛈' },
  { id: 'fog', name: 'Kabut · Fog', icon: '🌫' },
  { id: 'embers', name: 'Hujan Bara · Emberfall', icon: '🔥' },
  { id: 'petals', name: 'Hujan Kelopak · Petalfall', icon: '🌸' },
];

// Terrain grid: elevation + region per cell, generated once, deterministically.
OW.buildTerrain = function buildTerrain() {
  const gw = OW.GRID_W, gh = OW.GRID_H;
  const elev = new Float32Array(gw * gh);
  const region = new Uint8Array(gw * gh);
  const valueNoise = (x, y, s) => {
    const xi = Math.floor(x / s), yi = Math.floor(y / s);
    const xf = x / s - xi, yf = y / s - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = OW.hash2(xi, yi), b = OW.hash2(xi + 1, yi);
    const c = OW.hash2(xi, yi + 1), d = OW.hash2(xi + 1, yi + 1);
    return OW.lerp(OW.lerp(a, b, u), OW.lerp(c, d, u), v);
  };
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const x = gx * OW.CELL + 20, y = gy * OW.CELL + 20;
      let best = 0, bestD = 1e18;
      OW.REGIONS.forEach((r, i) => {
        const wob = valueNoise(x + i * 977, y - i * 613, 520) * 420;
        const d = OW.dist(x, y, r.x, r.y) - wob;
        if (d < bestD) { bestD = d; best = i; }
      });
      region[gy * gw + gx] = best;
      const edge = Math.min(x, y, OW.WORLD_W - x, OW.WORLD_H - y);
      let e = 0.30 + valueNoise(x, y, 640) * 0.34 + valueNoise(x, y, 210) * 0.16;
      e += OW.REGIONS[best].lift * Math.max(0, 1 - bestD / 1500) * 0.55;
      // The volcano cone and the mirror lake are carved explicitly.
      const dv = OW.dist(x, y, 3950, 750);
      e += Math.max(0, 1 - dv / 620) * 0.85;
      const dl = OW.dist(x, y, 2200, 1150);
      e -= Math.max(0, 1 - dl / 640) * 0.72;
      // Sea straits so the map reads as an archipelago, crossed by boat.
      const strait1 = Math.abs(y - 790 - Math.sin(x / 420) * 60);
      if (x > 760 && x < 2050) e -= Math.max(0, 1 - strait1 / 130) * 0.62;
      const strait2 = Math.abs(x - 3080 - Math.sin(y / 460) * 70);
      if (y > 1250 && y < 2450) e -= Math.max(0, 1 - strait2 / 120) * 0.58;
      // A river from the lake to the floating market, so boats matter.
      const river = Math.abs((x - 950) * (1150 - 2650) - (2200 - 950) * (y - 2650)) /
        OW.dist(950, 2650, 2200, 1150);
      const along = ((x - 950) * 1250 + (y - 2650) * -1500) / (1250 * 1250 + 1500 * 1500);
      if (along > 0 && along < 1) e -= Math.max(0, 1 - river / 150) * 0.42;
      e -= Math.max(0, 1 - edge / 420) * 0.75; // sea all around the archipelago
      for (const t of OW.TOWNS) { // flatten settlements onto dry land
        const dt = OW.dist(x, y, t.x, t.y);
        if (dt < 340) e = OW.lerp(0.52, e, OW.clamp((dt - 170) / 170, 0, 1));
      }
      elev[gy * gw + gx] = e;
    }
  }
  OW.terrain = { elev, region };
  return OW.terrain;
};
OW.cellAt = function cellAt(x, y) {
  const gx = OW.clamp(Math.floor(x / OW.CELL), 0, OW.GRID_W - 1);
  const gy = OW.clamp(Math.floor(y / OW.CELL), 0, OW.GRID_H - 1);
  const i = gy * OW.GRID_W + gx;
  return { gx, gy, elev: OW.terrain.elev[i], region: OW.REGIONS[OW.terrain.region[i]] };
};
OW.isWater = (x, y) => OW.cellAt(x, y).elev < 0.34;
OW.isPeak = (x, y) => OW.cellAt(x, y).elev > 1.12;
OW.regionAt = (x, y) => OW.cellAt(x, y).region;

OW.distToSegment = function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = OW.clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return OW.dist(px, py, ax + dx * t, ay + dy * t);
};
OW.onRoad = function onRoad(x, y) {
  for (const [a, b] of OW.ROADS) {
    const A = OW.ROAD_POINTS[a], B = OW.ROAD_POINTS[b];
    if (OW.distToSegment(x, y, A[0], A[1], B[0], B[1]) < 30) return true;
  }
  return false;
};

// Houses, stalls and docks for the four settlements (collision + drawing).
OW.buildHouses = function buildHouses() {
  const rng = OW.mulberry(20261224);
  const houses = [];
  const roofs = ['#b23a48', '#e07a3f', '#2a9d8f', '#7b4b94', '#d9a441', '#38618c'];
  for (const t of OW.TOWNS) {
    for (let i = 0; i < t.houses; i++) {
      const ang = (i / t.houses) * Math.PI * 2 + rng() * 0.5;
      const rad = 95 + rng() * 150;
      houses.push({
        town: t.id, x: t.x + Math.cos(ang) * rad, y: t.y + Math.sin(ang) * rad * 0.8,
        w: 54 + rng() * 30, h: 44 + rng() * 22, roof: roofs[(rng() * roofs.length) | 0],
        stall: rng() < 0.35, seed: rng(),
      });
    }
  }
  OW.houses = houses;
  return houses;
};

// 48 lantern shrines: the Dawnline. Lighting one permanently widens the lit
// radius around it, weakens night foes inside, and moves the dawn east.
OW.buildShrines = function buildShrines() {
  const rng = OW.mulberry(48151623);
  const shrines = [];
  let guard = 0;
  while (shrines.length < 48 && guard++ < 4000) {
    const x = 260 + rng() * (OW.WORLD_W - 520);
    const y = 260 + rng() * (OW.WORLD_H - 520);
    if (OW.isWater(x, y) || OW.isPeak(x, y)) continue;
    if (shrines.some((s) => OW.dist(x, y, s.x, s.y) < 330)) continue;
    shrines.push({ id: shrines.length, x, y, lit: false, region: OW.regionAt(x, y).id });
  }
  OW.shrines = shrines;
  return shrines;
};

// Gather nodes: 12 resource kinds, scattered by biome, respawning.
OW.RESOURCES = [
  { id: 'bambu', name: 'Bambu', icon: '🎋' }, { id: 'kayu', name: 'Kayu Jati', icon: '🟫' },
  { id: 'padi', name: 'Padi Emas', icon: '🌾' }, { id: 'rempah', name: 'Rempah', icon: '🌶' },
  { id: 'ikan', name: 'Ikan Segar', icon: '🐟' }, { id: 'kerang', name: 'Kerang Mutiara', icon: '🐚' },
  { id: 'garam', name: 'Garam Merah', icon: '⬜' }, { id: 'belerang', name: 'Belerang', icon: '🟡' },
  { id: 'besi', name: 'Bijih Besi', icon: '⬛' }, { id: 'bunga', name: 'Bunga Melati', icon: '🌸' },
  { id: 'madu', name: 'Madu Hutan', icon: '🍯' }, { id: 'bara', name: 'Bara Lentera', icon: '🔥' },
];
const NODE_BY_REGION = {
  pasar: ['ikan', 'rempah', 'bunga'], sawah: ['padi', 'madu', 'bambu'],
  bambu: ['bambu', 'kayu', 'madu'], danau: ['ikan', 'bunga', 'kerang'],
  karang: ['kerang', 'ikan', 'rempah'], garam: ['garam', 'besi', 'rempah'],
  benteng: ['besi', 'kayu', 'padi'], gunung: ['belerang', 'besi', 'bara'],
  kabut: ['bunga', 'bara', 'kayu'],
};
OW.buildNodes = function buildNodes() {
  const rng = OW.mulberry(777001);
  const nodes = [];
  let guard = 0;
  while (nodes.length < 260 && guard++ < 6000) {
    const x = 180 + rng() * (OW.WORLD_W - 360);
    const y = 180 + rng() * (OW.WORLD_H - 360);
    const region = OW.regionAt(x, y);
    const kinds = NODE_BY_REGION[region.id];
    const kind = kinds[(rng() * kinds.length) | 0];
    const waterKind = kind === 'ikan' || kind === 'kerang';
    if (waterKind !== OW.isWater(x, y) && rng() < 0.8) continue;
    if (OW.isPeak(x, y)) continue;
    nodes.push({ id: nodes.length, x, y, kind, amount: 2 + ((rng() * 3) | 0), respawn: 0 });
  }
  OW.nodes = nodes;
  return nodes;
};

// Ambient life: birds, fireflies and market boats that never fight you.
OW.buildAmbient = function buildAmbient() {
  const rng = OW.mulberry(424242);
  OW.birds = Array.from({ length: 26 }, () => ({
    x: rng() * OW.WORLD_W, y: rng() * OW.WORLD_H, a: rng() * 6.28, s: 26 + rng() * 30,
  }));
  OW.boats = Array.from({ length: 9 }, (_, i) => ({
    t: rng(), lane: i % 3, speed: 0.008 + rng() * 0.01, hue: ['#e07a3f', '#2a9d8f', '#b23a48'][i % 3],
  }));
  return OW.birds;
};
