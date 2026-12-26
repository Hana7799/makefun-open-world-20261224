// state.js — one game state: player, inventory, quests, crafting, upgrades,
// save/load. Combat and rendering read this; they never own a second copy.
'use strict';
const OWS = window.OW;

OWS.newGame = function newGame() {
  OWS.buildTerrain(); OWS.buildHouses(); OWS.buildShrines();
  OWS.buildNodes(); OWS.buildAmbient();
  // Villagers stand around their settlement, wandering a small patrol.
  const rng = OWS.mulberry(13579);
  for (const npc of OWS.NPCS) {
    const town = OWS.TOWNS.find((t) => t.id === npc.town);
    const a = rng() * 6.28, r = 75 + rng() * 175;
    npc.homeX = npc.x = town.x + Math.cos(a) * r;
    npc.homeY = npc.y = town.y + Math.sin(a) * r * 0.8;
  }
  for (const lm of OWS.LANDMARKS) lm.found = false;
  const S = {
    mode: 'menu', // menu | play | pause | dead | win
    panel: null, // map | bag | craft | quests | upgrades | help
    time: 0, dayT: 0.32, day: 1, weather: OWS.WEATHERS[0], weatherT: 90,
    cam: { x: 950, y: 2650, shake: 0 },
    player: {
      x: 950, y: 2920, vx: 0, vy: 0, face: -Math.PI / 2, hp: 120, maxHp: 120,
      stamina: 100, maxStamina: 100, level: 1, xp: 0, xpNext: 100, points: 0,
      gold: 60, arrows: 24, dawn: 35, attackCd: 0, bowCd: 0, dodgeT: 0, hurtT: 0,
      mount: null, gliding: false, combo: 0, comboT: 0, dead: false,
    },
    inv: { bara: 2, bambu: 3, ikan: 2, bunga: 2, madu: 1, jamu: 1, sate: 1, kopi: 0, minyak: 0 },
    gear: {}, weaponTier: 0, bowTier: 0, armorTier: 0,
    upgrades: new Set(), story: 0, storyBase: 0,
    side: {}, // id -> {state: offered|active|done, base}
    kills: {}, killsTotal: 0, gathered: 0, lit: 0, found: 0,
    bossesDown: new Set(), enemies: [], projectiles: [], particles: [],
    floaters: [], toasts: [], dialogue: null, boss: null, spawnT: 0,
    region: null, regionT: 0, won: false, killsByRegion: {},
  };
  OWS.state = S;
  if (OWS.initSystems) OWS.initSystems(S);
  return S;
};

OWS.armor = () => [0, 2, 5, 9][OWS.state.armorTier] || 0;
OWS.weaponDmg = () => 16 + [0, 4, 9, 16][OWS.state.weaponTier];
OWS.bowDmg = () => 13 + [0, 6, 13][OWS.state.bowTier];
OWS.litCount = () => OWS.shrines.filter((s) => s.lit).length;
// The Dawnline: 0..1 of the night pushed back. It is the game's signature.
OWS.dawnline = () => OWS.litCount() / OWS.shrines.length;
OWS.inDawnlight = function inDawnlight(x, y) {
  const base = 240 + OWS.dawnline() * 260;
  return OWS.shrines.some((s) => s.lit && OWS.dist(x, y, s.x, s.y) < base);
};

OWS.toast = function toast(text, color) {
  OWS.state.toasts.push({ text, color: color || '#ffe9b0', t: 4.2 });
  if (OWS.state.toasts.length > 5) OWS.state.toasts.shift();
};
OWS.floater = function floater(x, y, text, color, big) {
  OWS.state.floaters.push({ x, y, text, color: color || '#fff', t: 1.1, big: !!big });
};
OWS.burst = function burst(x, y, color, n, speed) {
  const S = OWS.state;
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * 6.28, s = (0.3 + Math.random() * 0.7) * (speed || 160);
    S.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: 0.6 + Math.random() * 0.5, color, r: 2 + Math.random() * 3 });
  }
};

OWS.gainXp = function gainXp(n) {
  const S = OWS.state, P = S.player;
  if (S.gear.kalung) n = Math.round(n * 1.15);
  P.xp += n;
  OWS.floater(P.x, P.y - 46, `+${n} XP`, '#9fe8a8');
  while (P.xp >= P.xpNext) {
    P.xp -= P.xpNext; P.level++; P.points++; P.xpNext = Math.round(P.xpNext * 1.45);
    P.maxHp += 12; P.hp = P.maxHp;
    OWS.toast(`⭐ LEVEL ${P.level}! +1 upgrade point (U)`, '#ffe066');
    OWS.sfx('level'); OWS.burst(P.x, P.y, '#ffe066', 30, 220);
  }
};
OWS.gainGold = function gainGold(n) {
  const S = OWS.state;
  if (S.gear.cincin) n = Math.round(n * 1.25);
  S.player.gold += n;
  OWS.floater(S.player.x, S.player.y - 62, `+${n} 🪙`, '#ffd94d');
};

// --- Quests -----------------------------------------------------------------
OWS.questTarget = function questTarget(q) {
  // Where the route line points for an objective.
  if (q.type === 'talk') { const n = OWS.NPCS[q.npc]; return { x: n.x, y: n.y, label: n.name }; }
  if (q.type === 'boss') { const b = OWS.BOSSES[q.boss]; return { x: b.x, y: b.y, label: b.name }; }
  if (q.type === 'visit') { const l = OWS.LANDMARKS[q.landmark]; return { x: l.x, y: l.y, label: l.name }; }
  if (q.type === 'light') {
    const P = OWS.state.player;
    const unlit = OWS.shrines.filter((s) => !s.lit)
      .sort((a, b) => OWS.dist(P.x, P.y, a.x, a.y) - OWS.dist(P.x, P.y, b.x, b.y))[0];
    return unlit ? { x: unlit.x, y: unlit.y, label: 'Lantern Shrine' } : null;
  }
  if (q.type === 'gather') {
    const P = OWS.state.player;
    const node = OWS.nodes.filter((n) => n.kind === q.item && n.respawn <= 0)
      .sort((a, b) => OWS.dist(P.x, P.y, a.x, a.y) - OWS.dist(P.x, P.y, b.x, b.y))[0];
    return node ? { x: node.x, y: node.y, label: q.item } : null;
  }
  if (q.type === 'kill') {
    const r = OWS.REGIONS.find((x) => x.id === q.region);
    return { x: r.x, y: r.y, label: r.name };
  }
  return null;
};
OWS.questProgress = function questProgress(q, base) {
  const S = OWS.state;
  if (q.type === 'gather') return Math.min(q.n, (S.inv[q.item] || 0));
  if (q.type === 'kill') return Math.min(q.n, (S.killsByRegion[q.region] || 0) - (base || 0));
  if (q.type === 'light') return Math.min(q.n, OWS.litCount());
  if (q.type === 'boss') return S.bossesDown.has(OWS.BOSSES[q.boss].id) ? 1 : 0;
  if (q.type === 'visit') return OWS.LANDMARKS[q.landmark].found ? 1 : 0;
  if (q.type === 'talk') return S.talkedTo === q.npc ? 1 : 0;
  return 0;
};
OWS.questGoal = (q) => (q.type === 'boss' || q.type === 'visit' || q.type === 'talk') ? 1 : q.n;

OWS.checkQuests = function checkQuests() {
  const S = OWS.state;
  const story = OWS.STORY_QUESTS[S.story];
  if (story && OWS.questProgress(story, S.storyBase) >= OWS.questGoal(story)) {
    OWS.toast(`📜 QUEST COMPLETE: ${story.title}  +${story.gold}🪙`, '#9fe8a8');
    OWS.sfx('quest'); OWS.gainGold(story.gold); OWS.gainXp(story.xp);
    S.story++;
    const next = OWS.STORY_QUESTS[S.story];
    if (next) {
      S.storyBase = next.type === 'kill' ? (S.killsByRegion[next.region] || 0) : 0;
      OWS.toast(`📜 NEW QUEST: ${next.title} — ${next.text}`, '#ffe9b0');
    } else if (!S.won) {
      S.won = true; S.mode = 'win';
    }
  }
  for (const q of OWS.SIDE_QUESTS) {
    const rec = S.side[q.id];
    if (rec && rec.state === 'active' && OWS.questProgress(q, rec.base) >= OWS.questGoal(q)) {
      rec.state = 'done';
      if (q.type === 'gather') S.inv[q.item] -= q.n;
      OWS.toast(`📜 ${q.title} complete! +${q.gold}🪙`, '#9fe8a8');
      OWS.sfx('quest'); OWS.gainGold(q.gold); OWS.gainXp(q.xp);
    }
  }
};
OWS.activeQuests = function activeQuests() {
  const S = OWS.state, list = [];
  const story = OWS.STORY_QUESTS[S.story];
  if (story) list.push({ q: story, base: S.storyBase, main: true });
  for (const q of OWS.SIDE_QUESTS) {
    const rec = S.side[q.id];
    if (rec && rec.state === 'active') list.push({ q, base: rec.base, main: false });
  }
  return list;
};

// --- Crafting & upgrades ------------------------------------------------------
OWS.canCraft = function canCraft(recipe) {
  const S = OWS.state;
  if (recipe.kind === 'armor' && S.armorTier >= recipe.tier) return false;
  if (recipe.kind === 'weapon' && S.weaponTier >= recipe.tier) return false;
  if (recipe.kind === 'bow' && S.bowTier >= recipe.tier) return false;
  if (recipe.kind === 'gear' && S.gear[recipe.id]) return false;
  return Object.entries(recipe.cost).every(([k, v]) => (S.inv[k] || 0) >= v);
};
OWS.craft = function craft(recipe) {
  const S = OWS.state;
  if (!OWS.canCraft(recipe)) return false;
  for (const [k, v] of Object.entries(recipe.cost)) S.inv[k] -= v;
  if (recipe.kind === 'consumable') S.inv[recipe.id] = (S.inv[recipe.id] || 0) + 1;
  else if (recipe.kind === 'arrows') S.player.arrows += 8;
  else if (recipe.kind === 'armor') S.armorTier = recipe.tier;
  else if (recipe.kind === 'weapon') S.weaponTier = recipe.tier;
  else if (recipe.kind === 'bow') S.bowTier = recipe.tier;
  else S.gear[recipe.id] = true;
  OWS.toast(`${recipe.icon} Crafted: ${recipe.name}`, '#9fe8a8');
  OWS.sfx('craft');
  return true;
};
OWS.buyUpgrade = function buyUpgrade(up) {
  const S = OWS.state, P = S.player;
  if (P.points <= 0 || S.upgrades.has(up.id)) return false;
  P.points--; S.upgrades.add(up.id);
  if (up.id === 0) { P.maxHp += 20; P.hp += 20; }
  if (up.id === 1) { P.maxStamina += 30; P.stamina += 30; }
  OWS.toast(`⭐ Upgrade: ${up.name} — ${up.desc}`, '#ffe066');
  OWS.sfx('level');
  return true;
};
OWS.useConsumable = function useConsumable(id) {
  const S = OWS.state, P = S.player;
  if ((S.inv[id] || 0) <= 0) return false;
  S.inv[id]--;
  if (id === 'jamu') P.hp = Math.min(P.maxHp, P.hp + 60);
  if (id === 'sate') { P.hp = Math.min(P.maxHp, P.hp + 40); P.stamina = P.maxStamina; }
  if (id === 'kopi') { P.stamina = P.maxStamina; P.coffeeT = 20; }
  if (id === 'minyak') P.dawn = 100;
  OWS.floater(P.x, P.y - 40, id === 'minyak' ? '☀ DAWN FULL' : '+restored', '#9fe8a8');
  OWS.sfx('gather');
  return true;
};

// --- Save / load (localStorage; the game also runs fine without it) ----------
OWS.saveGame = function saveGame() {
  const S = OWS.state, P = S.player;
  try {
    localStorage.setItem('seribu-lentera-save', JSON.stringify({
      x: P.x, y: P.y, hp: P.hp, maxHp: P.maxHp, level: P.level, xp: P.xp,
      xpNext: P.xpNext, points: P.points, gold: P.gold, arrows: P.arrows,
      inv: S.inv, gear: S.gear, weaponTier: S.weaponTier, bowTier: S.bowTier,
      armorTier: S.armorTier, upgrades: [...S.upgrades], story: S.story,
      storyBase: S.storyBase, side: S.side, lit: OWS.shrines.map((s) => s.lit),
      found: OWS.LANDMARKS.map((l) => l.found), bossesDown: [...S.bossesDown],
      killsTotal: S.killsTotal, killsByRegion: S.killsByRegion, day: S.day, won: S.won,
      petCollected: S.pet ? S.pet.collected : 0, fishCaught: S.fishCaught || 0,
      fishSpecies: S.fishSpecies || {}, guardiansDown: [...(S.guardiansDown || [])],
      ringNext: S.ringNext || 0, ringTime: S.ringTime || 0, ringBest: S.ringBest || 0,
      ringTours: S.ringTours || 0, ringMedal: S.ringMedal || '', skyReleased: S.skyReleased || 0,
      dugCaches: [...(S.dugCaches || [])], dragonFlights: S.dragonFlights || 0,
    }));
    OWS.toast('💾 Saved', '#9fd8e8');
  } catch (e) { OWS.toast('Save failed in this browser', '#ff9d9d'); }
};
OWS.loadGame = function loadGame() {
  try {
    const raw = localStorage.getItem('seribu-lentera-save');
    if (!raw) return false;
    const d = JSON.parse(raw), S = OWS.state, P = S.player;
    Object.assign(P, { x: d.x, y: d.y, hp: d.hp, maxHp: d.maxHp, level: d.level,
      xp: d.xp, xpNext: d.xpNext, points: d.points, gold: d.gold, arrows: d.arrows });
    Object.assign(S, { inv: d.inv, gear: d.gear, weaponTier: d.weaponTier,
      bowTier: d.bowTier, armorTier: d.armorTier, story: d.story,
      storyBase: d.storyBase, side: d.side, killsTotal: d.killsTotal,
      killsByRegion: d.killsByRegion || {}, day: d.day, won: d.won });
    S.upgrades = new Set(d.upgrades); S.bossesDown = new Set(d.bossesDown);
    d.lit.forEach((v, i) => { if (OWS.shrines[i]) OWS.shrines[i].lit = v; });
    d.found.forEach((v, i) => { if (OWS.LANDMARKS[i]) OWS.LANDMARKS[i].found = v; });
    S.lit = OWS.litCount(); S.found = OWS.LANDMARKS.filter((l) => l.found).length;
    if (S.pet) S.pet.collected = d.petCollected || 0;
    S.fishCaught = d.fishCaught || 0; S.fishSpecies = d.fishSpecies || {};
    S.guardiansDown = new Set(d.guardiansDown || []);
    S.ringNext = d.ringNext || 0; S.ringTime = d.ringTime || 0;
    S.ringBest = d.ringBest || 0; S.ringTours = d.ringTours || 0;
    S.ringMedal = d.ringMedal || ''; S.skyReleased = d.skyReleased || 0;
    S.dugCaches = new Set(d.dugCaches || []); S.dragonFlights = d.dragonFlights || 0;
    return true;
  } catch (e) { return false; }
};
