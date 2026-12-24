// systems.js — v2 additions: Kiko the companion civet who follows and
// auto-gathers, a fishing minigame (V by water, 6 species), and 8 named
// Shrine Guardians (mini-bosses guarding every sixth lantern shrine).
'use strict';
const OWY = window.OW;

// Six catchable fish; rarer ones pay bonus gold on top of the Fresh Fish.
OWY.FISH = [
  { name: 'River Barb', weight: 34, gold: 0, icon: '🐟' },
  { name: 'Mirror Carp', weight: 26, gold: 6, icon: '🐠' },
  { name: 'Golden Arowana', weight: 16, gold: 18, icon: '✨' },
  { name: 'Coral Grouper', weight: 12, gold: 12, icon: '🐡' },
  { name: 'Lantern Eel', weight: 8, gold: 26, icon: '⚡' },
  { name: 'Moon Pearl Koi', weight: 4, gold: 60, icon: '🌙' },
];
// Eight guardians, one on every sixth shrine (ids 0,6,…,42): bigger, named,
// and they drop Lantern Embers so the shrine they guard can be lit.
OWY.GUARDIANS = [
  { name: 'ASHMOUTH, Guardian of the First Flame', kind: 'imp' },
  { name: 'OLD SNAPJAW, Guardian of the Dock Light', kind: 'croc' },
  { name: 'MADAME EMBERWING, Guardian of the Terrace Dawn', kind: 'spirit' },
  { name: 'BRAMBLEHIDE, Guardian of the Bamboo Gate', kind: 'boar' },
  { name: 'THE SALT WIDOW, Guardian of the Red Dunes', kind: 'scorpion' },
  { name: 'CAPTAIN RUSTHOOK, Guardian of the Coral Light', kind: 'pirate' },
  { name: 'GRANITE UNCLE, Guardian of the Fortress Flame', kind: 'golem' },
  { name: 'THE PALE PUPPET, Guardian of the Fog Lantern', kind: 'shadow' },
];
OWY.guardianForShrine = (shrineId) =>
  shrineId % 6 === 0 ? OWY.GUARDIANS[shrineId / 6] : null;
if (OWY.COUNTS) {
  OWY.COUNTS.guardians = OWY.GUARDIANS.length;
  OWY.COUNTS.fish = OWY.FISH.length;
  OWY.COUNTS.companions = 1;
}

OWY.initSystems = function initSystems(S) {
  S.pet = { x: S.player.x - 46, y: S.player.y + 30, t: 0, collectT: 2.5, collected: 0, moving: false };
  S.fishing = null; // {phase:'cast'|'bite', t, max}
  S.fishCaught = 0;
  S.fishSpecies = {};
  S.guardiansDown = new Set();
  return S;
};

// --- Kiko the civet: follows, and auto-gathers one item from nearby nodes ---
OWY.updatePet = function updatePet(dt) {
  const S = OWY.state, P = S.player, pet = S.pet;
  if (!pet) return;
  pet.t += dt;
  const tx = P.x - Math.cos(P.face) * 58 + Math.sin(pet.t * 1.7) * 14;
  const ty = P.y - Math.sin(P.face) * 58 + 26 + Math.cos(pet.t * 1.3) * 10;
  const d = OWY.dist(pet.x, pet.y, tx, ty);
  pet.moving = d > 16;
  if (d > 520) { pet.x = tx; pet.y = ty; } // never left behind across the sea
  else if (pet.moving) {
    const sp = Math.min(430, 150 + d * 1.6);
    pet.x += ((tx - pet.x) / d) * sp * dt;
    pet.y += ((ty - pet.y) / d) * sp * dt;
  }
  pet.collectT -= dt;
  if (pet.collectT <= 0 && P.mount !== 'boat') {
    pet.collectT = 4.5;
    const node = OWY.nodes
      .filter((n) => n.respawn <= 0 && OWY.dist(pet.x, pet.y, n.x, n.y) < 190)
      .sort((a, b) => OWY.dist(pet.x, pet.y, a.x, a.y) - OWY.dist(pet.x, pet.y, b.x, b.y))[0];
    if (node) {
      node.respawn = 45;
      S.inv[node.kind] = (S.inv[node.kind] || 0) + 1;
      S.gathered += 1;
      pet.collected += 1;
      const res = OWY.RESOURCES.find((r) => r.id === node.kind);
      OWY.floater(pet.x, pet.y - 44, `Kiko +1 ${res.icon} ${res.name}`, '#ffd9a0');
      OWY.burst(node.x, node.y, '#ffd9a0', 8, 110);
      OWY.sfx('gather');
      OWY.checkQuests();
    }
  }
};
OWY.drawPet = function drawPet(ctx) {
  const S = OWY.state, pet = S.pet;
  if (!pet || !OWY.onScreen(pet.x, pet.y, 90)) return;
  const [x, y] = OWY.toScreen(pet.x, pet.y);
  const bob = pet.moving ? Math.abs(Math.sin(pet.t * 11)) * 4 : Math.sin(pet.t * 2.4) * 1.4;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 5, 24, 7, 0, 0, 6.29); ctx.fill();
  // Long striped tail, the civet signature.
  ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 20, y - 14 - bob);
  ctx.quadraticCurveTo(x - 52, y - 26 - bob + Math.sin(pet.t * 5) * 6, x - 62, y - 48 - bob);
  ctx.stroke();
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x - 44, y - 24 - bob); ctx.lineTo(x - 52, y - 34 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 58, y - 40 - bob); ctx.lineTo(x - 62, y - 48 - bob); ctx.stroke();
  // Body, legs, head, ears, mask.
  ctx.fillStyle = '#a97d52';
  ctx.beginPath(); ctx.ellipse(x, y - 16 - bob, 27, 16, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(74,56,38,0.55)';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.ellipse(x + i * 13, y - 20 - bob, 5, 11, 0.3, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 6;
  for (const dx of [-16, -6, 12, 20]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 6 - bob);
    ctx.lineTo(x + dx + (pet.moving ? Math.sin(pet.t * 11 + dx) * 7 : 0), y + 4); ctx.stroke();
  }
  ctx.fillStyle = '#b98a5c';
  ctx.beginPath(); ctx.arc(x + 28, y - 28 - bob, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath(); ctx.moveTo(x + 18, y - 38 - bob); ctx.lineTo(x + 20, y - 52 - bob); ctx.lineTo(x + 28, y - 40 - bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 32, y - 40 - bob); ctx.lineTo(x + 38, y - 52 - bob); ctx.lineTo(x + 40, y - 38 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3c2c1c'; // bandit mask
  ctx.beginPath(); ctx.ellipse(x + 31, y - 29 - bob, 10, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(x + 27, y - 30 - bob, 2.4, 0, 6.29); ctx.arc(x + 36, y - 30 - bob, 2.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e63946'; // little red collar bell
  ctx.beginPath(); ctx.arc(x + 20, y - 14 - bob, 4.5, 0, 6.29); ctx.fill();
  OWY.label(ctx, '🐾 Kiko · companion', x, y - 66 - bob, 12, '#ffd9a0');
};

// --- Fishing: V by water casts, V again on the bite reels in ---------------
OWY.nearWater = function nearWater() {
  const P = OWY.state.player;
  if (P.mount === 'boat') return true;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.28;
    if (OWY.isWater(P.x + Math.cos(a) * 76, P.y + Math.sin(a) * 76)) return true;
  }
  return false;
};
OWY.fishAction = function fishAction() {
  const S = OWY.state, P = S.player;
  if (S.mode !== 'play' || S.panel || S.dialogue) return false;
  if (!S.fishing) {
    if (!OWY.nearWater()) {
      OWY.toast('🎣 Fishing needs water — stand by a dock, river or shore, then press V', '#cfe8ff');
      return false;
    }
    S.fishing = { phase: 'cast', t: 1.4 + Math.random() * 2.2, max: 3.6 };
    OWY.sfx('splash');
    OWY.floater(P.x + Math.cos(P.face) * 70, P.y + Math.sin(P.face) * 70 - 20, '🎣 cast…', '#cfe8ff');
    return true;
  }
  if (S.fishing.phase === 'bite') {
    const total = OWY.FISH.reduce((a, f) => a + f.weight, 0);
    let roll = Math.random() * total, fish = OWY.FISH[0];
    for (const f of OWY.FISH) { roll -= f.weight; if (roll <= 0) { fish = f; break; } }
    S.fishing = null;
    S.fishCaught += 1;
    S.fishSpecies[fish.name] = (S.fishSpecies[fish.name] || 0) + 1;
    S.inv.ikan = (S.inv.ikan || 0) + 1;
    if (fish.gold) OWY.gainGold(fish.gold);
    OWY.toast(`🎣 Caught a ${fish.name}! ${fish.icon} +1 Fresh Fish${fish.gold ? ` · +${fish.gold} gold` : ''} (${S.fishCaught} caught, ${Object.keys(S.fishSpecies).length}/6 species)`, '#9fe8a8');
    OWY.burst(P.x + Math.cos(P.face) * 70, P.y + Math.sin(P.face) * 70, '#9fd8e8', 16, 150);
    OWY.sfx('quest'); OWY.gainXp(10); OWY.checkQuests();
    return true;
  }
  S.fishing = null; // reeled in too early
  OWY.toast('🎣 Too early — wait for the BITE, then press V', '#ff9d9d');
  return true;
};
OWY.updateFishing = function updateFishing(dt) {
  const S = OWY.state;
  if (!S.fishing) return;
  S.fishing.t -= dt;
  if (S.fishing.t > 0) return;
  if (S.fishing.phase === 'cast') {
    S.fishing = { phase: 'bite', t: 0.95, max: 0.95 };
    OWY.sfx('gather');
  } else {
    S.fishing = null;
    OWY.toast('🎣 It slipped away… press V to cast again', '#ff9d9d');
  }
};

// --- Shrine Guardians: wake near their unlit shrine, drop embers ------------
OWY.updateGuardians = function updateGuardians() {
  const S = OWY.state, P = S.player;
  for (const s of OWY.shrines) {
    const g = OWY.guardianForShrine(s.id);
    if (!g || s.lit || S.guardiansDown.has(s.id)) continue;
    if (S.enemies.some((e) => e.guardian && e.guardian.shrineId === s.id)) continue;
    if (OWY.dist(P.x, P.y, s.x, s.y) < 360) {
      const e = OWY.spawnEnemy(g.kind, s.x + 90, s.y + 40, 3.4);
      e.guardian = { shrineId: s.id, name: g.name };
      e.dmg += 6;
      OWY.toast(`⚠ ${g.name} guards this shrine — beat it for Lantern Embers!`, '#ff9d9d');
      OWY.sfx('boss');
    }
  }
};
