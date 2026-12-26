// main.js — game loop, keyboard/mouse input, movement on foot / boat /
// buffalo / glider, interaction (talk, gather, light shrines), day-night and
// weather cycles, landmark discovery, and staged screenshot poses (?shot=).
'use strict';
const OWM = window.OW;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = {};
const mouse = { x: 640, y: 300, down: false };
let lastTs = 0, interactCd = 0;

OWM.newGame();
const S = () => OWM.state;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  OWM.view.w = canvas.width;
  OWM.view.h = canvas.height;
}
window.addEventListener('resize', resize);
resize();

OWM.menuAction = function menuAction(action) {
  const st = S();
  OWM.startAudio();
  if (action === 'start') {
    OWM.newGame();
    S().mode = 'play';
    OWM.toast('🏮 Talk to Nenek Sari · light shrines · 🐉 Y = ride the Sky Dragon · ✖ T = dig treasure', '#ffe9b0');
  } else if (action === 'load') {
    OWM.newGame();
    if (OWM.loadGame()) { S().mode = 'play'; OWM.toast('💾 Save loaded', '#9fe8a8'); }
  } else if (action === 'help') {
    st.panel = 'help';
  }
};

function nearestInteract() {
  const st = S(), P = st.player;
  let best = null;
  const consider = (kind, obj, x, y, prompt) => {
    const d = OWM.dist(P.x, P.y, x, y);
    if (d < 86 && (!best || d < best.d)) best = { kind, obj, d, prompt };
  };
  for (const npc of OWM.NPCS) consider('npc', npc, npc.x, npc.y, `[E] Talk — ${npc.name} · ${npc.role}`);
  for (const s of OWM.shrines) {
    if (!s.lit) consider('shrine', s, s.x, s.y,
      `[E] Light Lantern Shrine (${OWM.litCount()}/48)${st.upgrades.has(9) ? '' : ' · needs 1 🔥 Ember'}${OWM.guardianForShrine && OWM.guardianForShrine(s.id) && !st.guardiansDown.has(s.id) ? ' · ⚠ GUARDED' : ''}`);
  }
  if (OWM.CACHES) OWM.CACHES.forEach((cache, id) => {
    if (!st.dugCaches.has(id)) consider('cache', id, cache.x, cache.y,
      `[T] Dig buried treasure — ${cache.name} (caches ${st.dugCaches.size}/16)`);
  });
  for (const n of OWM.nodes) {
    if (n.respawn <= 0) {
      const res = OWM.RESOURCES.find((r) => r.id === n.kind);
      consider('node', n, n.x, n.y, `[E] Gather ${res.icon} ${res.name}`);
    }
  }
  return best;
}
function doInteract() {
  const st = S(), P = st.player;
  if (st.dialogue) {
    const d = st.dialogue;
    if (d.quest) {
      const q = d.quest;
      st.side[q.id] = {
        state: 'active',
        base: q.type === 'kill' ? (st.killsByRegion[q.region] || 0) : 0,
      };
      OWM.toast(`📜 Quest accepted: ${q.title} — ${q.text}`, '#ffe9b0');
      OWM.sfx('quest');
    }
    st.dialogue = null;
    interactCd = 0.22;
    return;
  }
  const target = nearestInteract();
  if (!target) return;
  if (target.kind === 'npc') {
    const npc = target.obj;
    st.talkedTo = npc.id;
    const quest = OWM.SIDE_QUESTS.find((q) => q.giver === npc.id && !st.side[q.id]);
    st.dialogue = { npc, text: npc.line, quest: quest || null };
    OWM.sfx('gather');
    OWM.checkQuests();
  } else if (target.kind === 'shrine') {
    const s = target.obj;
    if (!st.upgrades.has(9) && (st.inv.bara || 0) < 1) {
      OWM.toast('🔥 Needs 1 Lantern Ember — defeat foes or gather at the volcano', '#ff9d9d');
      return;
    }
    if (!st.upgrades.has(9)) st.inv.bara--;
    s.lit = true;
    st.lit = OWM.litCount();
    P.dawn = Math.min(100, P.dawn + 30);
    OWM.burst(s.x, s.y - 56, '#ffd94d', 46, 260);
    OWM.toast(`🏮 SHRINE LIT ${st.lit}/48 — Dawnline ${Math.round(OWM.dawnline() * 100)}% · night pushed back`, '#ffe066');
    OWM.sfx('lantern');
    OWM.gainXp(26);
    OWM.checkQuests();
  } else if (target.kind === 'cache') {
    OWM.digTreasure();
  } else if (target.kind === 'node') {
    const n = target.obj;
    const amount = n.amount + (st.gear.tas ? 1 : 0);
    st.inv[n.kind] = (st.inv[n.kind] || 0) + amount;
    st.gathered += amount;
    n.respawn = 45;
    const res = OWM.RESOURCES.find((r) => r.id === n.kind);
    OWM.floater(n.x, n.y - 30, `+${amount} ${res.icon} ${res.name}`, '#9fe8a8');
    OWM.burst(n.x, n.y, '#7ec850', 12, 130);
    OWM.sfx('gather');
    OWM.gainXp(6);
    OWM.checkQuests();
  }
  interactCd = 0.22;
}

window.addEventListener('keydown', (ev) => {
  const st = S(), P = st.player;
  const k = ev.key.toLowerCase();
  keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'f5', 'f9'].includes(k)) ev.preventDefault();
  OWM.startAudio();
  if (st.mode === 'menu') {
    if (k === 'enter') OWM.menuAction('start');
    if (k === 'h' || k === 'escape') st.panel = st.panel === 'help' ? null : 'help';
    return;
  }
  if (st.mode === 'dead' && k === 'enter') {
    P.x = 950; P.y = 2920; P.hp = P.maxHp; P.gold = Math.floor(P.gold * 0.9);
    st.enemies = st.enemies.filter((e) => e.boss);
    st.mode = 'play';
    OWM.toast('🏮 Nenek Sari relights your lantern. Rise again!', '#ffe9b0');
    return;
  }
  if (st.mode === 'win' && k === 'enter') { st.mode = 'play'; return; }
  if (k === 'escape') {
    if (st.dialogue) st.dialogue = null;
    else if (st.panel) st.panel = null;
    else st.mode = st.mode === 'pause' ? 'play' : 'pause';
    return;
  }
  if (k === 'p') { st.mode = st.mode === 'pause' ? 'play' : 'pause'; return; }
  if (st.mode !== 'play') return;
  const panels = { m: 'map', i: 'bag', c: 'craft', q: 'quests', u: 'upgrades', h: 'help' };
  if (panels[k]) { st.panel = st.panel === panels[k] ? null : panels[k]; return; }
  if (st.panel) return;
  if (k === 'e' && interactCd <= 0) doInteract();
  if (k === 'j') OWM.playerAttack();
  if (k === 'k') OWM.playerShoot();
  if (k === 'f') OWM.dawnBurst();
  if (k === 'v') OWM.fishAction();
  if (k === 'l') OWM.releaseSkyLantern();
  if (k === 'y') OWM.toggleDragon();
  if (k === 't') OWM.digTreasure();
  if (k === '1') OWM.useConsumable('jamu');
  if (k === '2') OWM.useConsumable('sate');
  if (k === '3') OWM.useConsumable('kopi');
  if (k === '4') OWM.useConsumable('minyak');
  if (k === 'g') {
    if (P.mount === 'buffalo') { P.mount = null; OWM.toast('🐃 Dismounted the buffalo', '#ffe9b0'); }
    else if (!st.gear.pelana) OWM.toast('🐃 Craft a Buffalo Saddle first (C) — teak + rice', '#ff9d9d');
    else if (OWM.isWater(P.x, P.y)) OWM.toast('🐃 The buffalo refuses to swim', '#ff9d9d');
    else { P.mount = 'buffalo'; OWM.toast('🐃 Riding Si Banteng the buffalo!', '#ffe9b0'); OWM.sfx('gather'); }
  }
  if (k === 'f5') OWM.saveGame();
  if (k === 'f9') { if (OWM.loadGame()) OWM.toast('💾 Save loaded', '#9fe8a8'); }
  if (k === 'r') { OWM.newGame(); S().mode = 'play'; }
});
window.addEventListener('keyup', (ev) => { keys[ev.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (ev) => { mouse.x = ev.clientX; mouse.y = ev.clientY; });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
canvas.addEventListener('mousedown', (ev) => {
  OWM.startAudio();
  const st = S();
  for (const c of OWM.clicks) {
    if (mouse.x >= c.x && mouse.x <= c.x + c.w && mouse.y >= c.y && mouse.y <= c.y + c.h) {
      c.action(); return;
    }
  }
  if (st.mode !== 'play' || st.panel || st.dialogue) return;
  if (ev.button === 0) OWM.playerAttack();
  if (ev.button === 2) OWM.playerShoot();
});

function updatePlayer(dt) {
  const st = S(), P = st.player;
  let mx = 0, my = 0;
  if (!st.dialogue && !st.panel) {
    if (keys.w || keys.arrowup) my -= 1;
    if (keys.s || keys.arrowdown) my += 1;
    if (keys.a || keys.arrowleft) mx -= 1;
    if (keys.d || keys.arrowright) mx += 1;
  }
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  const inWater = OWM.isWater(P.x, P.y);
  if (inWater && P.mount !== 'boat' && P.mount !== 'dragon') {
    P.mount = 'boat';
    OWM.toast('⛵ Aboard the sailboat — rivers and sea are open!', '#cfe8ff');
    OWM.sfx('splash');
  } else if (!inWater && P.mount === 'boat') {
    P.mount = null;
    OWM.toast('🚶 Back on land', '#ffe9b0');
  }
  const sprinting = (keys.shift) && (mx || my) && P.mount !== 'boat' && (P.mount === 'dragon' || P.stamina > 1);
  let speed = 218;
  if (P.mount === 'boat') speed = st.gear.layar ? 430 : 300;
  if (st.upgrades.has(12) && P.mount === 'boat') speed *= 1.25;
  if (P.mount === 'buffalo') speed = 348 * (st.upgrades.has(13) ? 1.25 : 1);
  if (P.mount === 'dragon') speed = sprinting ? 690 : 545; // fastest ride in the archipelago
  if (sprinting && P.mount !== 'dragon') speed *= P.mount === 'buffalo' ? 1.18 : 1.48;
  if (st.gear.sepatu) speed *= 1.12;
  if (st.upgrades.has(2)) speed *= 1.08;
  if (P.coffeeT > 0) speed *= 1.22;
  if (st.weather.id === 'storm' && !st.gear.topi) speed *= 0.82;
  if (OWM.onRoad(P.x, P.y) && P.mount !== 'boat') speed *= 1.14; // roads reward route choice
  // Glider: hold Space on high ground, ride the wind downhill.
  const elev = OWM.cellAt(P.x, P.y).elev;
  P.gliding = false;
  if (keys[' '] && P.mount !== 'dragon' && st.gear.layang && !inWater && (elev > 0.72 || P.glideT > 0) && P.stamina > 1) {
    P.gliding = true;
    P.glideT = st.upgrades.has(14) ? 4.5 : 3;
    speed = Math.max(speed, 385);
    P.stamina -= dt * 16;
    if (!mx && !my) { mx = Math.cos(P.face); my = Math.sin(P.face); }
  } else if (P.glideT > 0) P.glideT -= dt;
  // Dodge roll.
  if (keys[' '] && P.mount !== 'dragon' && !P.gliding && P.dodgeCd <= 0 && P.stamina >= 18 && (mx || my)) {
    P.dodgeT = 0.34; P.dodgeCd = 0.75; P.stamina -= 18;
    P.vx = mx * 620; P.vy = my * 620;
    OWM.burst(P.x, P.y, '#9fd8e8', 10, 120);
  }
  P.dodgeCd = Math.max(0, (P.dodgeCd || 0) - dt);
  P.dodgeT = Math.max(0, P.dodgeT - dt);
  if (P.dodgeT <= 0) {
    P.vx += (mx * speed - P.vx) * Math.min(1, dt * 9);
    P.vy += (my * speed - P.vy) * Math.min(1, dt * 9);
  }
  if (sprinting && P.mount !== 'buffalo') P.stamina -= dt * 22;
  else P.stamina = Math.min(P.maxStamina, P.stamina + dt * 17);
  if (P.coffeeT > 0) P.coffeeT -= dt;
  const nx = OWM.clamp(P.x + P.vx * dt, 50, OWM.WORLD_W - 50);
  const ny = OWM.clamp(P.y + P.vy * dt, 50, OWM.WORLD_H - 50);
  const blocked = (x, y) => {
    if (P.mount === 'boat' || P.mount === 'dragon' || P.gliding) return false;
    if (OWM.isPeak(x, y) && !OWM.onRoad(x, y)) return true;
    return OWM.houses.some((house) => OWM.dist(x, y, house.x, house.y) < house.w * 0.52);
  };
  if (!blocked(nx, P.y)) P.x = nx;
  if (!blocked(P.x, ny)) P.y = ny;
  // Aim at the mouse; move facing when using keyboard only.
  P.face = Math.atan2(mouse.y - OWM.view.h / 2, mouse.x - OWM.view.w / 2);
  P.attackCd = Math.max(0, P.attackCd - dt);
  P.bowCd = Math.max(0, P.bowCd - dt);
  P.hurtT = Math.max(0, P.hurtT - dt);
  P.swingT = Math.max(0, (P.swingT || 0) - dt);
  P.comboT -= dt;
  if (P.comboT <= 0) P.combo = 0;
  P.dawn = Math.min(100, P.dawn + dt * (OWM.inDawnlight(P.x, P.y) ? 2.6 : 1.1));
  if (st.upgrades.has(3)) P.hp = Math.min(P.maxHp, P.hp + dt * 1.6);
  if (OWM.inDawnlight(P.x, P.y)) P.hp = Math.min(P.maxHp, P.hp + dt * 0.7);
  // Landmark discovery.
  for (const lm of OWM.LANDMARKS) {
    if (!lm.found && OWM.dist(P.x, P.y, lm.x, lm.y) < 105) {
      lm.found = true;
      st.found = OWM.LANDMARKS.filter((l) => l.found).length;
      OWM.toast(`★ LANDMARK ${st.found}/40: ${lm.name}`, '#ffe066');
      OWM.gainXp(st.upgrades.has(15) ? 70 : 35);
      OWM.sfx('quest');
      OWM.checkQuests();
    }
  }
}

function update(dt) {
  const st = S();
  st.time += dt;
  interactCd = Math.max(0, interactCd - dt);
  st.cam.shake = Math.max(0, st.cam.shake - dt * 34);
  for (const t of st.toasts) t.t -= dt;
  st.toasts = st.toasts.filter((t) => t.t > 0);
  for (const p of st.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.t -= dt;
  }
  st.particles = st.particles.filter((p) => p.t > 0);
  for (const f of st.floaters) f.t -= dt;
  st.floaters = st.floaters.filter((f) => f.t > 0);
  if (st.burstFx) { st.burstFx.t -= dt; if (st.burstFx.t <= 0) st.burstFx = null; }
  // Villagers wander their settlement.
  for (const npc of OWM.NPCS) {
    const tx = npc.homeX + Math.sin(st.time * 0.16 + npc.phase) * 85;
    const ty = npc.homeY + Math.cos(st.time * 0.13 + npc.phase * 1.4) * 58;
    const d = OWM.dist(npc.x, npc.y, tx, ty);
    npc.moving = d > 8 && !st.dialogue;
    if (npc.moving) {
      npc.x += ((tx - npc.x) / d) * 42 * dt;
      npc.y += ((ty - npc.y) / d) * 42 * dt;
    }
  }
  for (const b of OWM.birds) {
    b.x += Math.cos(b.a) * b.s * dt; b.y += Math.sin(b.a) * b.s * dt;
    if (b.x < -60) b.x = OWM.WORLD_W + 60;
    if (b.x > OWM.WORLD_W + 60) b.x = -60;
    if (b.y < -60) b.y = OWM.WORLD_H + 60;
    if (b.y > OWM.WORLD_H + 60) b.y = -60;
  }
  if (st.mode === 'menu') {
    // Slow pan over the floating market behind the title.
    st.cam.x = 950 + Math.sin(st.time * 0.07) * 210;
    st.cam.y = 2620 + Math.cos(st.time * 0.05) * 120;
    st.dayT = 0.16 + Math.sin(st.time * 0.02) * 0.03;
    return;
  }
  if (st.mode !== 'play') return;
  if (!st.shotMode) {
    updatePlayer(dt);
    OWM.updatePet(dt);
    OWM.updateFishing(dt);
    OWM.updateGuardians();
    OWM.updateFestival(dt);
    if (OWM.updateExpedition) OWM.updateExpedition(dt);
    OWM.updateSpawns(dt);
    OWM.updateEnemies(dt);
    OWM.updateProjectiles(dt);
    for (const n of OWM.nodes) if (n.respawn > 0) n.respawn -= dt;
    // Day-night: one full day is five minutes.
    st.dayT += dt / 300;
    if (st.dayT >= 1) { st.dayT -= 1; st.day++; OWM.toast(`☀ Day ${st.day} in the Lantern Archipelago`, '#ffe9b0'); }
    st.weatherT -= dt;
    if (st.weatherT <= 0) {
      st.weatherT = 75 + Math.random() * 45;
      st.weather = OWM.WEATHERS[(Math.random() * OWM.WEATHERS.length) | 0];
      OWM.toast(`${st.weather.icon} Weather: ${st.weather.name}`, '#cfe8ff');
    }
    const region = OWM.regionAt(st.player.x, st.player.y);
    if (!st.region || st.region.id !== region.id) {
      st.region = region; st.regionT = 3.2;
    }
    st.regionT = Math.max(0, st.regionT - dt);
    const target = nearestInteract();
    st.prompt = st.dialogue || st.panel ? null : (target ? target.prompt :
      (!st.fishing && OWM.nearWater() ? '[V] Fish here — 6 species to catch' : null));
  }
  // Camera follows with a little mouse lookahead.
  const lookX = (mouse.x - OWM.view.w / 2) * 0.14;
  const lookY = (mouse.y - OWM.view.h / 2) * 0.14;
  st.cam.x += (st.player.x + lookX - st.cam.x) * Math.min(1, dt * 5.5);
  st.cam.y += (st.player.y + lookY - st.cam.y) * Math.min(1, dt * 5.5);
  OWM.updateMusic(OWM.isNight());
}

function frame(ts) {
  const dt = Math.min(0.066, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  update(dt);
  const st = S();
  OWM.drawWorld(ctx);
  if (st.mode === 'menu') {
    OWM.drawMenu(ctx);
    if (st.panel) OWM.drawPanel(ctx, st.panel);
  } else {
    OWM.drawHud(ctx);
    if (st.mode !== 'play') OWM.drawOverlayScreen(ctx);
  }
  requestAnimationFrame(frame);
}

// --- Staged screenshot poses (real game state, real renders) -------------------
function stageShot(name) {
  OWM.newGame();
  const st = S(), P = st.player;
  st.mode = 'play'; st.shotMode = true;
  const lightNearest = (x, y, n) => {
    [...OWM.shrines].sort((a, b) => OWM.dist(x, y, a.x, a.y) - OWM.dist(x, y, b.x, b.y))
      .slice(0, n).forEach((s) => { s.lit = true; });
    st.lit = OWM.litCount();
  };
  // A sky already full of released festival lanterns (real entities).
  const seedSky = (cx, cy, n, spread) => {
    const hues = ['#ffb347', '#ffd94d', '#e88ac0', '#ff9d6b', '#fff3d6'];
    const rng = OWM.mulberry(4242);
    for (let i = 0; i < n; i++) {
      st.skyLanterns.push({
        x: cx + (rng() - 0.5) * spread, y: cy - 30 - rng() * 280,
        vx: 18, vy: -40, t: 28, hue: hues[i % hues.length], seed: rng() * 6.28,
      });
    }
  };
  if (name === 'cover') {
    // Dusk at the Floating Market: hero riding Naga Lentera the Sky Dragon
    // big and central, Kiko below, the named Shrine Guardian closing from
    // the left, a Giant Reef Crab on the right, a red-X treasure cache in
    // frame, ring 1 behind, sky lanterns rising, Dawnline 23/48.
    P.x = 900; P.y = 2935; P.level = 7; P.gold = 486; P.arrows = 31;
    P.mount = 'dragon'; P.vx = 190; P.vy = -30;
    P.hp = 132; P.maxHp = 156; P.xp = 210; P.xpNext = 420; P.dawn = 100; P.combo = 9;
    P.swingT = 0.16;
    st.inv.bara = 6; st.inv.bunga = 4; st.story = 7; st.found = 11;
    st.inv.ikan = 2; st.inv.madu = 1;
    OWM.LANDMARKS.slice(0, 11).forEach((l) => { l.found = true; });
    st.side[0] = { state: 'active', base: 0 };
    lightNearest(P.x, P.y, 24);
    const nearShrine = OWM.shrines.reduce((a, b) => OWM.dist(P.x, P.y, a.x, a.y) < OWM.dist(P.x, P.y, b.x, b.y) ? a : b);
    nearShrine.lit = false; st.lit = OWM.litCount(); // 23 lit, next shrine in frame
    st.dayT = 0.56; st.weather = OWM.WEATHERS[5]; // dusk, petalfall
    st.region = OWM.regionAt(P.x, P.y); st.regionT = 0;
    st.pet.x = P.x - 110; st.pet.y = P.y + 64; st.pet.collected = 17;
    st.fishCaught = 9;
    st.fishSpecies = { 'River Barb': 4, 'Mirror Carp': 3, 'Golden Arowana': 1, 'Lantern Eel': 1 };
    st.guardiansDown = new Set([0, 6]);
    st.skyReleased = 27;
    seedSky(P.x, P.y, 12, 1200);
    st.dugCaches = new Set([1, 4]); st.dragonFlights = 6;
    const nenek = OWM.NPCS[0]; nenek.x = nenek.homeX = P.x + 300; nenek.y = nenek.homeY = P.y - 90;
    mouse.x = 920; mouse.y = 280;
    OWM.spawnEnemy('crab', P.x + 430, P.y + 50, 1.2);
    const guardian = OWM.spawnEnemy('pirate', P.x - 345, P.y + 55, 3.4);
    guardian.guardian = { shrineId: 30, name: OWM.GUARDIANS[5].name };
    guardian.dmg += 6;
    st.toasts = [
      { text: '🐉 SKY DRAGON · 🏮 SHRINE LIT 23/48 — Dawnline 48% · ✖ cache ahead!', color: '#ffe066', t: 9 },
    ];
    st.prompt = '[Y] Sky Dragon · [T] dig the ✖ treasure cache · [E] talk';
    st.camOffsetY = -40;
  } else if (name === 'map') {
    P.x = 2750; P.y = 2150; P.level = 9; P.gold = 720;
    st.story = 10; st.found = 27;
    OWM.LANDMARKS.slice(0, 27).forEach((l) => { l.found = true; });
    st.gear.peta = true;
    lightNearest(2400, 1900, 31);
    st.pet.collected = 29; st.fishCaught = 17;
    st.fishSpecies = { 'River Barb': 7, 'Mirror Carp': 5, 'Golden Arowana': 2, 'Coral Grouper': 2, 'Lantern Eel': 1 };
    st.guardiansDown = new Set([0, 6, 12, 18]);
    st.ringNext = 5; st.ringTime = 132; st.skyReleased = 34;
    st.dugCaches = new Set([0, 2, 4, 9, 10]); st.dragonFlights = 11;
    st.dayT = 0.2; st.panel = 'map';
  } else if (name === 'boss') {
    P.x = 3740; P.y = 940; P.level = 12; P.gold = 980; P.arrows = 26;
    P.hp = 118; P.maxHp = 204; P.dawn = 100; P.combo = 14; P.swingT = 0.16;
    st.inv.bara = 9; st.story = 11; st.found = 34;
    lightNearest(P.x, P.y, 38);
    st.dayT = 0.63; st.weather = OWM.WEATHERS[4]; // emberfall night
    const boss = OWM.spawnBoss(OWM.BOSSES[4]);
    boss.x = 4010; boss.y = 1030; boss.hp = Math.round(boss.maxHp * 0.52); boss.phase = 2;
    st.pet.x = P.x - 118; st.pet.y = P.y + 86; st.pet.collected = 41;
    st.fishCaught = 23;
    st.fishSpecies = { 'River Barb': 9, 'Mirror Carp': 6, 'Golden Arowana': 3, 'Coral Grouper': 2, 'Lantern Eel': 2, 'Moon Pearl Koi': 1 };
    st.guardiansDown = new Set([0, 6, 12, 18, 24, 30]);
    st.ringNext = 0; st.ringTours = 1; st.ringMedal = '🥇 GOLD'; st.ringBest = 284; st.skyReleased = 52;
    st.dugCaches = new Set([0, 2, 4, 6, 9, 10, 12, 14]); st.dragonFlights = 19;
    seedSky(P.x, P.y, 12, 1000);
    OWM.spawnEnemy('imp', P.x - 330, P.y + 210, 1.2);
    OWM.spawnEnemy('imp', P.x - 380, P.y + 40, 1.2);
    st.toasts = [
      { text: '🏮 SHRINE LIT 38/48 — Dawnline 79% · the volcano night is thinning', color: '#ffe066', t: 9 },
    ];
    st.projectiles.push(
      { x: P.x + 140, y: P.y - 80, vx: 500, vy: -260, dmg: 20, from: 'player', t: 1 },
      { x: P.x + 100, y: P.y - 46, vx: 520, vy: -180, dmg: 20, from: 'player', t: 1 },
      { x: boss.x - 130, y: boss.y + 46, vx: -300, vy: 160, dmg: 20, from: 'enemy', t: 1, color: '#ffb347' },
      { x: boss.x - 190, y: boss.y - 66, vx: -320, vy: 60, dmg: 20, from: 'enemy', t: 1, color: '#ffb347' },
    );
    mouse.x = 920; mouse.y = 260;
  } else if (name === 'rings') {
    // Treasure dig over the rice terraces: hero beside the just-opened
    // Terrace Steps cache (gold bursting out), ring 3 of the Wind-Ring
    // Trial ahead, timer in the banner, Kiko and a Terrace Boar nearby.
    P.x = 1395; P.y = 2415; P.level = 8; P.gold = 770; P.arrows = 24;
    P.hp = 140; P.maxHp = 168; P.dawn = 72; P.combo = 5;
    st.gear = { pelana: true, layar: true, sepatu: true, lentera: true, layang: true };
    st.weaponTier = 2; st.armorTier = 1; st.bowTier = 1;
    st.inv.bara = 5; st.inv.bunga = 6;
    st.story = 5; st.found = 18;
    OWM.LANDMARKS.slice(0, 18).forEach((l) => { l.found = true; });
    st.side[4] = { state: 'active', base: 0 };
    lightNearest(P.x, P.y, 17);
    st.pet.x = P.x - 130; st.pet.y = P.y + 120; st.pet.collected = 23;
    st.fishCaught = 14;
    st.fishSpecies = { 'River Barb': 6, 'Mirror Carp': 4, 'Golden Arowana': 2, 'Coral Grouper': 1, 'Lantern Eel': 1 };
    st.guardiansDown = new Set([0, 6, 12]);
    st.ringNext = 2; st.ringTime = 74; st.skyReleased = 19;
    st.dugCaches = new Set([0, 1, 2, 4]); st.dragonFlights = 8;
    for (let i = 0; i < 34; i++) { // gold burst from the opened cache
      const a = (i / 34) * 6.28;
      st.particles.push({ x: 1545 + Math.cos(a) * 52, y: 2336 + Math.sin(a) * 30,
        vx: Math.cos(a) * 90, vy: -70 - (i % 5) * 22, t: 1.5,
        color: i % 3 ? '#ffd94d' : '#ffb347', r: 3.4 });
    }
    st.floaters.push({ x: 1545, y: 2282, text: '✖ CACHE 4/16 +130🪙', color: '#ffe066', t: 1.1, big: true });
    seedSky(P.x, P.y, 10, 1050);
    st.dayT = 0.3; st.weather = OWM.WEATHERS[0];
    st.region = OWM.regionAt(P.x, P.y); st.regionT = 0;
    OWM.spawnEnemy('boar', P.x + 430, P.y + 150, 1.1);
    st.prompt = '[T] Dig treasure · [Y] Sky Dragon · next ✖ cache on the map (M)';
    st.toasts = [
      { text: '✖ Terrace Steps Cache dug! +130🪙 · caches 4/16 · ⭕ ring 3 ahead', color: '#ffe066', t: 9 },
    ];
    mouse.x = 940; mouse.y = 300;
    st.camOffsetY = -30;
  }
  st.cam.x = P.x; st.cam.y = P.y + (st.camOffsetY || 0);
  P.face = Math.atan2(mouse.y - OWM.view.h / 2, mouse.x - OWM.view.w / 2);
}

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(shotName);

// Test hooks for the headless playtest driver (outside the repo).
window.__game = {
  OW: OWM,
  state: () => S(),
  start: () => OWM.menuAction('start'),
  teleport: (x, y) => { const P = S().player; P.x = x; P.y = y; S().cam.x = x; S().cam.y = y; },
  give: (item, n) => { S().inv[item] = (S().inv[item] || 0) + n; },
  setLit: (n) => { OWM.shrines.slice(0, n).forEach((s) => { s.lit = true; }); S().lit = OWM.litCount(); },
  interact: () => doInteract(),
  counts: () => ({ ...OWM.COUNTS, shrines: OWM.shrines.length, nodes: OWM.nodes.length, houses: OWM.houses.length }),
  fish: () => OWM.fishAction(),
};
requestAnimationFrame(frame);
