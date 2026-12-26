// expedition.js — v4 additions: Naga Lentera, the Sky Dragon you can summon
// and ride anywhere (press Y: flies over water, peaks and rooftops, faster
// than boat, buffalo or glider), and 16 buried Treasure Caches marked with
// a red X on the map (press T to dig when close, or T anywhere for a clue
// to the nearest cache). Both are saved.
'use strict';
const OWE = window.OW;

// Sixteen caches, at least one per region, each with named loot.
OWE.CACHES = [
  { name: 'Market Dock Cache', x: 790, y: 2760, gold: 90, item: 'madu', n: 2 },
  { name: 'Banyan Root Cache', x: 700, y: 2520, gold: 110, item: 'rempah', n: 2 },
  { name: 'Terrace Steps Cache', x: 1545, y: 2355, gold: 130, item: 'padi', n: 3 },
  { name: 'Rice Barn Cache', x: 1860, y: 2180, gold: 120, item: 'bunga', n: 3 },
  { name: 'Bamboo Gate Cache', x: 880, y: 1400, gold: 140, item: 'bambu', n: 4 },
  { name: 'Waterfall Cache', x: 560, y: 980, gold: 160, item: 'madu', n: 3 },
  { name: 'Fog Isle Cache', x: 1320, y: 560, gold: 200, item: 'bara', n: 3 },
  { name: 'Lotus Isle Cache', x: 2260, y: 1080, gold: 170, item: 'ikan', n: 3 },
  { name: 'Lake Watchtower Cache', x: 2540, y: 1280, gold: 150, item: 'kayu', n: 3 },
  { name: 'Fortress Wall Cache', x: 2620, y: 1990, gold: 180, item: 'besi', n: 3 },
  { name: 'Harbour Wreck Cache', x: 3060, y: 2960, gold: 190, item: 'kerang', n: 3 },
  { name: 'Coral Lighthouse Cache', x: 3580, y: 2920, gold: 210, item: 'kerang', n: 4 },
  { name: 'Salt Flat Cache', x: 3520, y: 1640, gold: 180, item: 'garam', n: 4 },
  { name: 'Red Dune Cache', x: 3880, y: 1980, gold: 220, item: 'rempah', n: 3 },
  { name: 'Ember Slope Cache', x: 3740, y: 1020, gold: 240, item: 'belerang', n: 3 },
  { name: 'Crater Rim Cache', x: 4080, y: 620, gold: 300, item: 'bara', n: 4 },
];
if (OWE.COUNTS) {
  OWE.COUNTS.caches = OWE.CACHES.length;
  OWE.COUNTS.dragon = 1;
}

// Chain onto festival.js init so newGame() sets up every system at once.
const initSystemsV3 = OWE.initSystems;
OWE.initSystems = function initSystems(S) {
  if (initSystemsV3) initSystemsV3(S);
  S.dugCaches = new Set(); // ids of treasure caches already dug up
  S.dragonFlights = 0;     // lifetime Sky Dragon summons
  return S;
};

// --- Treasure caches: T digs when close, otherwise gives a clue ------------
OWE.nearestCache = function nearestCache() {
  const S = OWE.state, P = S.player;
  let best = null;
  OWE.CACHES.forEach((cache, id) => {
    if (S.dugCaches.has(id)) return;
    const d = OWE.dist(P.x, P.y, cache.x, cache.y);
    if (!best || d < best.d) best = { cache, id, d };
  });
  return best;
};
OWE.compass = function compass(dx, dy) {
  const dirs = ['east', 'south-east', 'south', 'south-west',
    'west', 'north-west', 'north', 'north-east'];
  return dirs[Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8];
};
OWE.digTreasure = function digTreasure() {
  const S = OWE.state, P = S.player;
  if (S.mode !== 'play' || S.panel || S.dialogue) return false;
  const near = OWE.nearestCache();
  if (!near) {
    OWE.toast('✖ All 16 treasure caches dug — the archipelago keeps no secrets!', '#ffe066');
    return false;
  }
  if (near.d > 95) {
    const metres = Math.round(near.d / 10);
    const way = OWE.compass(near.cache.x - P.x, near.cache.y - P.y);
    OWE.toast(`✖ TREASURE CLUE: ${near.cache.name} is ${metres} m ${way} — follow the red ✖ on the map (M), dig with T`, '#ffd9a0');
    OWE.sfx('gather');
    return false;
  }
  S.dugCaches.add(near.id);
  S.inv[near.cache.item] = (S.inv[near.cache.item] || 0) + near.cache.n;
  const res = OWE.RESOURCES.find((r) => r.id === near.cache.item);
  OWE.gainGold(near.cache.gold);
  OWE.gainXp(45);
  OWE.burst(near.cache.x, near.cache.y - 24, '#ffd94d', 44, 260);
  OWE.floater(near.cache.x, near.cache.y - 86,
    `✖ CACHE ${S.dugCaches.size}/16 +${near.cache.gold}🪙`, '#ffe066', true);
  OWE.toast(`✖ ${near.cache.name} dug up! +${near.cache.gold}🪙 +${near.cache.n} ${res.icon} ${res.name} · caches ${S.dugCaches.size}/16`, '#ffe066');
  OWE.sfx('quest');
  return true;
};
OWE.drawCaches = function drawCaches(ctx) {
  const S = OWE.state, P = S.player;
  const near = OWE.nearestCache();
  OWE.CACHES.forEach((cache, id) => {
    if (!OWE.onScreen(cache.x, cache.y, 170)) return;
    const [x, y] = OWE.toScreen(cache.x, cache.y);
    if (S.dugCaches.has(id)) {
      // Open chest left behind: lid up, gold glinting.
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x - 26, y - 14, 52, 26);
      ctx.fillStyle = '#6b4226';
      ctx.save(); ctx.translate(x - 26, y - 14); ctx.rotate(-0.85);
      ctx.fillRect(0, -12, 52, 12); ctx.restore();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.ellipse(x, y - 14, 22, 8, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 3;
      ctx.strokeRect(x - 26, y - 14, 52, 26);
      OWE.label(ctx, '✖ CACHE DUG ✓', x, y + 32, 13, '#9fe8a8');
      return;
    }
    // Undug: sandy mound, a big red X, sparkles so it reads at a glance.
    ctx.fillStyle = 'rgba(232,210,154,0.95)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 42, 16, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(201,168,106,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, 30, 12, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 26); ctx.lineTo(x + 24, y + 14);
    ctx.moveTo(x + 24, y - 26); ctx.lineTo(x - 24, y + 14);
    ctx.stroke();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 26); ctx.lineTo(x + 24, y + 14);
    ctx.moveTo(x + 24, y - 26); ctx.lineTo(x - 24, y + 14);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = S.time * 2.4 + i * 2.1 + id;
      const sx = x + Math.cos(a) * 34, sy = y - 18 + Math.sin(a * 1.7) * 12;
      OWE.label(ctx, '✦', sx, sy, 15, '#ffe066');
    }
    const d = OWE.dist(P.x, P.y, cache.x, cache.y);
    if (near && near.id === id && d < 560 && y > 110 && x < OWE.view.w - 290) {
      OWE.label(ctx, d < 95
        ? `✖ ${cache.name} — DIG HERE [T]`
        : `✖ BURIED CACHE · ${Math.round(d / 10)} m`,
        x, y - 52, 15, '#ffb3b3');
    }
  });
};

// --- Naga Lentera, the Sky Dragon: Y summons / lands -----------------------
OWE.toggleDragon = function toggleDragon() {
  const S = OWE.state, P = S.player;
  if (S.mode !== 'play' || S.panel || S.dialogue) return false;
  if (P.mount === 'dragon') {
    P.mount = null;
    OWE.toast('🐉 Naga Lentera lands — press Y to fly again', '#cfe8ff');
    OWE.sfx('gather');
    return true;
  }
  P.mount = 'dragon';
  P.gliding = false;
  S.dragonFlights += 1;
  OWE.burst(P.x, P.y - 40, '#7ec850', 36, 240);
  OWE.toast('🐉 NAGA LENTERA, THE SKY DRAGON! Fly anywhere — Shift = dive-fast · Y = land', '#9fe8a8');
  OWE.sfx('lantern');
  return true;
};
OWE.updateExpedition = function updateExpedition(dt) {
  const S = OWE.state, P = S.player;
  // Golden wing-trail while the dragon is moving.
  if (P.mount === 'dragon' && Math.hypot(P.vx, P.vy) > 60 && Math.random() < 0.55) {
    S.particles.push({
      x: P.x - P.vx * 0.16 + (Math.random() - 0.5) * 70,
      y: P.y - P.vy * 0.16 + 18 + (Math.random() - 0.5) * 26,
      vx: -P.vx * 0.12, vy: 26, t: 0.7, color: '#ffd94d', r: 3 + Math.random() * 3,
    });
  }
  if (P.mount === 'dragon') P.dawn = Math.min(100, P.dawn + dt * 1.6);
};
OWE.drawDragon = function drawDragon(ctx, x, y) {
  const S = OWE.state, P = S.player;
  const moving = Math.hypot(P.vx, P.vy) > 24;
  const flap = Math.sin(S.time * (moving ? 7.5 : 3.2)) * 26;
  const bob = Math.sin(S.time * 2.6) * 6;
  // Ground shadow far below: the dragon is airborne.
  ctx.fillStyle = 'rgba(10,20,30,0.30)';
  ctx.beginPath(); ctx.ellipse(x + 16, y + 64, 108, 24, 0, 0, 6.29); ctx.fill();
  const by = y - 26 + bob; // body centre, hero seated on top
  // Tail sweeping back with a lantern tip.
  ctx.strokeStyle = '#1e7a5a'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 62, by + 8);
  ctx.quadraticCurveTo(x - 142, by + 34 + flap * 0.35, x - 188, by - 8 + flap * 0.5);
  ctx.stroke();
  ctx.strokeStyle = '#2a9d6e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x - 62, by + 2);
  ctx.quadraticCurveTo(x - 138, by + 24 + flap * 0.35, x - 184, by - 12 + flap * 0.5);
  ctx.stroke();
  const tipX = x - 192, tipY = by - 16 + flap * 0.5;
  const glow = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, 40);
  glow.addColorStop(0, 'rgba(255,205,90,0.85)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(tipX, tipY, 40, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.ellipse(tipX, tipY, 10, 14, 0, 0, 6.29); ctx.fill();
  // Wings: big bat-like membranes, flapping.
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? 'rgba(230,57,70,0.88)' : 'rgba(255,122,89,0.92)';
    ctx.beginPath();
    ctx.moveTo(x + side * 18, by - 16);
    ctx.quadraticCurveTo(x + side * 104, by - 118 - flap, x + side * 192, by - 88 - flap * 1.25);
    ctx.quadraticCurveTo(x + side * 140, by - 34 - flap * 0.55, x + side * 112, by - 42 - flap * 0.5);
    ctx.quadraticCurveTo(x + side * 76, by - 4 - flap * 0.3, x + side * 44, by + 10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + side * 18, by - 16);
    ctx.quadraticCurveTo(x + side * 104, by - 118 - flap, x + side * 192, by - 88 - flap * 1.25);
    ctx.stroke();
  }
  // Serpent body with a golden belly and scale arcs.
  ctx.fillStyle = '#1e7a5a';
  ctx.beginPath(); ctx.ellipse(x, by, 86, 34, -0.06, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.ellipse(x + 8, by + 17, 62, 17, -0.06, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,83,45,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x - 52 + i * 21, by - 8, 13, 0.25, 2.7);
    ctx.stroke();
  }
  // Legs tucked, claws out.
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = 9;
  for (const dx of [-42, 44]) {
    ctx.beginPath(); ctx.moveTo(x + dx, by + 24);
    ctx.lineTo(x + dx - 8, by + 48); ctx.stroke();
  }
  // Neck + head with horns, whiskers and a lantern crest.
  ctx.strokeStyle = '#1e7a5a'; ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(x + 66, by - 10);
  ctx.quadraticCurveTo(x + 108, by - 42, x + 132, by - 52);
  ctx.stroke();
  const hx = x + 148, hy = by - 56;
  ctx.fillStyle = '#1e7a5a';
  ctx.beginPath(); ctx.ellipse(hx, hy, 34, 23, 0.12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2a9d6e';
  ctx.beginPath(); ctx.ellipse(hx + 22, hy + 8, 20, 13, 0.1, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff3d6'; // teeth
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(hx + 12 + i * 10, hy + 15);
    ctx.lineTo(hx + 17 + i * 10, hy + 24);
    ctx.lineTo(hx + 22 + i * 10, hy + 15);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 6; // horns swept back
  ctx.beginPath(); ctx.moveTo(hx - 12, hy - 18);
  ctx.quadraticCurveTo(hx - 40, hy - 44, hx - 62, hy - 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 2, hy - 21);
  ctx.quadraticCurveTo(hx - 20, hy - 50, hx - 42, hy - 52); ctx.stroke();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4; // whiskers
  ctx.beginPath(); ctx.moveTo(hx + 34, hy + 4);
  ctx.quadraticCurveTo(hx + 66, hy - 2, hx + 82, hy - 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 34, hy + 12);
  ctx.quadraticCurveTo(hx + 62, hy + 22, hx + 76, hy + 12); ctx.stroke();
  ctx.fillStyle = '#ffffff'; // eye
  ctx.beginPath(); ctx.arc(hx + 10, hy - 8, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1c2438';
  ctx.beginPath(); ctx.arc(hx + 13, hy - 8, 4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e63946'; // crest fins
  for (let i = 0; i < 4; i++) {
    const fx = x + 96 - i * 30, fy = by - 48 + i * 9;
    ctx.beginPath();
    ctx.moveTo(fx, fy); ctx.lineTo(fx - 10, fy - 26); ctx.lineTo(fx + 14, fy - 6);
    ctx.closePath(); ctx.fill();
  }
  // Saddle + hero seated big and central.
  ctx.fillStyle = '#b23a48';
  ctx.fillRect(x - 26, by - 38, 54, 15);
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 26, by - 38, 54, 15);
  OWE.drawPerson(ctx, x, by - 30, { shirt: '#0f766e', scarf: '#e63946', moving: false, scale: 1.68 });
  OWE.label(ctx, '🐉 NAGA LENTERA · SKY DRAGON [Y]', x, y - 166 + bob, 16, '#9fe8a8');
  OWE.label(ctx, '🏮 YOU · Lantern Keeper', x, y + 44, 14, '#ffe9b0');
};
