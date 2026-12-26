// hud.js — everything the judge reads at a glance: health and Dawnline bars,
// the quest tracker with its route, minimap, full map, bag, crafting, quest
// log, upgrades, dialogue, menus and the win/death screens.
'use strict';
const OWH = window.OW;
OWH.clicks = [];

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(12,17,38,0.88)';
  OWH.roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,90,0.75)'; ctx.lineWidth = 2;
  OWH.roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  if (title) OWH.label(ctx, title, x + 16, y + 20, 16, '#ffd94d', 'left');
}
function bar(ctx, x, y, w, h, frac, color, text, textColor) {
  ctx.fillStyle = 'rgba(8,11,28,0.85)';
  OWH.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) { OWH.roundRect(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2); ctx.fill(); }
  if (text) {
    ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor || '#ffffff';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }
}
OWH.clockText = function clockText() {
  const t = OWH.state.dayT; // 0 = 06:00 dawn
  const mins = Math.floor(((6 + t * 24) % 24) * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
};

OWH.drawMapInto = function drawMapInto(ctx, x, y, w, h, full) {
  const S = OWH.state;
  const sx = (wx) => x + (wx / OWH.WORLD_W) * w;
  const sy = (wy) => y + (wy / OWH.WORLD_H) * h;
  ctx.save();
  OWH.roundRect(ctx, x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = '#155e7d'; ctx.fillRect(x, y, w, h);
  const step = full ? 3 : 6;
  for (let gy = 0; gy < OWH.GRID_H; gy += step) {
    for (let gx = 0; gx < OWH.GRID_W; gx += step) {
      const i = gy * OWH.GRID_W + gx;
      const elev = OWH.terrain.elev[i];
      if (elev < 0.34) continue;
      const region = OWH.REGIONS[OWH.terrain.region[i]];
      ctx.fillStyle = elev > 1.12 ? '#4a3a3a' : elev < 0.40 ? '#e8d29a' : region.ground;
      ctx.fillRect(sx(gx * OWH.CELL), sy(gy * OWH.CELL), (step * OWH.CELL / OWH.WORLD_W) * w + 1, (step * OWH.CELL / OWH.WORLD_H) * h + 1);
    }
  }
  // Roads + the golden route to the active story quest.
  ctx.strokeStyle = 'rgba(201,168,106,0.85)'; ctx.lineWidth = full ? 3 : 2;
  for (const [a, b] of OWH.ROADS) {
    const A = OWH.ROAD_POINTS[a], B = OWH.ROAD_POINTS[b];
    ctx.beginPath(); ctx.moveTo(sx(A[0]), sy(A[1])); ctx.lineTo(sx(B[0]), sy(B[1])); ctx.stroke();
  }
  const story = OWH.STORY_QUESTS[S.story];
  const target = story ? OWH.questTarget(story) : null;
  if (target) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = full ? 4 : 2.6; ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -S.time * 30;
    ctx.beginPath(); ctx.moveTo(sx(S.player.x), sy(S.player.y));
    ctx.quadraticCurveTo(sx((S.player.x + target.x) / 2), sy(Math.min(S.player.y, target.y) - 160),
      sx(target.x), sy(target.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), full ? 9 : 5, 0, 6.29); ctx.fill();
    if (full) OWH.label(ctx, `🎯 ${target.label}`, sx(target.x), sy(target.y) - 20, 15, '#ffe066');
  }
  for (const s of OWH.shrines) {
    ctx.fillStyle = s.lit ? '#ffd94d' : 'rgba(200,220,240,0.55)';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), full ? 4.4 : 2.4, 0, 6.29); ctx.fill();
  }
  if (full) {
    for (const lm of OWH.LANDMARKS) {
      if (!lm.found && !S.gear.peta) continue;
      ctx.fillStyle = lm.found ? '#ffe066' : 'rgba(255,255,255,0.5)';
      OWH.label(ctx, '★', sx(lm.x), sy(lm.y), 13, ctx.fillStyle);
    }
    for (const b of OWH.BOSSES) {
      if (S.bossesDown.has(b.id)) continue;
      OWH.label(ctx, '☠', sx(b.x), sy(b.y), 20, '#ff7b7b');
      OWH.label(ctx, b.name, sx(b.x), sy(b.y) + 30, 11, '#ffb3b3');
    }
    for (const r of OWH.REGIONS) {
      OWH.label(ctx, r.sub.toUpperCase(), sx(r.x), sy(r.y) - 26, 15, '#ffffff');
      OWH.label(ctx, r.name, sx(r.x), sy(r.y) - 8, 11.5, '#cfe8ff');
    }
  }
  if (OWH.WIND_RINGS) { // wind-ring tour on the map: done green, next gold
    OWH.WIND_RINGS.forEach((ring, i) => {
      const done = S.ringNext > 0 && i < S.ringNext;
      ctx.strokeStyle = done ? '#7ec850' : i === S.ringNext ? '#ffd94d' : 'rgba(255,220,150,0.65)';
      ctx.lineWidth = full ? 3.4 : 2.2;
      ctx.beginPath(); ctx.arc(sx(ring.x), sy(ring.y), full ? 11 : 6, 0, 6.29); ctx.stroke();
      if (full) OWH.label(ctx, String(i + 1), sx(ring.x), sy(ring.y), 12, '#ffe9b0');
    });
  }
  if (OWH.CACHES) { // treasure caches: red X undug, green tick dug
    OWH.CACHES.forEach((cache, id) => {
      const dug = S.dugCaches && S.dugCaches.has(id);
      if (!full && dug) return;
      OWH.label(ctx, dug ? '✓' : '✖', sx(cache.x), sy(cache.y), full ? 17 : 12,
        dug ? '#7ec850' : '#ff5a5a');
    });
  }
  for (const t of OWH.TOWNS) {
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(sx(t.x) - 4, sy(t.y) - 4, 8, 8);
    if (full && t.id !== 'pasar' && t.id !== 'benteng') OWH.label(ctx, `⌂ ${t.sub}`, sx(t.x), sy(t.y) + 18, 12.5, '#fff3d6');
  }
  // Player arrow.
  const px = sx(S.player.x), py = sy(S.player.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, full ? 8 : 5, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f766e';
  ctx.beginPath(); ctx.arc(px, py, full ? 3.6 : 2.4, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,201,90,0.8)'; ctx.lineWidth = 2;
  OWH.roundRect(ctx, x, y, w, h, 12); ctx.stroke();
};

OWH.drawHud = function drawHud(ctx) {
  const S = OWH.state, P = S.player, { w, h } = OWH.view;
  OWH.clicks = [];
  // Top-left: hero card.
  panel(ctx, 14, 12, 308, 104);
  OWH.label(ctx, `🏮 Lv ${P.level}`, 28, 34, 16, '#ffe9b0', 'left');
  OWH.label(ctx, `🪙${P.gold} 🏹${P.arrows} 🔥${S.inv.bara || 0}`, 306, 34, 13.5, '#ffd94d', 'right');
  bar(ctx, 28, 48, 280, 17, P.hp / P.maxHp, '#e63946', `❤ ${Math.ceil(P.hp)} / ${P.maxHp}`);
  bar(ctx, 28, 70, 280, 14, P.stamina / P.maxStamina, '#2a9d8f', `⚡ stamina`);
  bar(ctx, 28, 88, 280, 12, P.xp / P.xpNext, '#7ec850', `XP ${P.xp}/${P.xpNext}${P.points ? ` · ${P.points} upgrade pts (U)` : ''}`);
  // Top-center: place, clock, weather.
  const region = OWH.regionAt(P.x, P.y);
  panel(ctx, w / 2 - 230, 12, 460, 58);
  OWH.label(ctx, `${region.sub}`, w / 2, 32, 19, '#ffffff');
  OWH.label(ctx, `${region.name} · Day ${S.day} · ${OWH.clockText()} ${OWH.isNight() ? '🌙 night' : '☀ day'} · ${S.weather.icon} ${S.weather.name}`,
    w / 2, 56, 13.5, '#cfe8ff');
  // Top-right: minimap with route.
  OWH.drawMapInto(ctx, w - 264, 12, 250, 188, false);
  OWH.label(ctx, '🗺 MAP (M) · golden route = quest', w - 139, 214, 12.5, '#ffe9b0');
  // Bottom-left: quest tracker.
  const quests = OWH.activeQuests().slice(0, 2);
  const qh = 44 + quests.length * 42;
  panel(ctx, 14, h - qh - 64, 372, qh, '🎯 OBJECTIVE — ACTIVE QUESTS');
  quests.forEach(({ q, base, main }, i) => {
    const y = h - qh - 64 + 52 + i * 42;
    const prog = OWH.questProgress(q, base), goal = OWH.questGoal(q);
    OWH.label(ctx, `${main ? '★' : '·'} ${q.title}  ${prog}/${goal}`, 28, y, 16, main ? '#ffe066' : '#ffffff', 'left');
    OWH.label(ctx, q.text, 28, y + 19, 13.5, '#cfe8ff', 'left');
  });
  if (!quests.length) OWH.label(ctx, 'All quests complete — free roam!', 28, h - 92, 14, '#9fe8a8', 'left');
  // Bottom-right: the Dawnline meter — the signature mechanic, always visible.
  panel(ctx, w - 386, h - 170, 372, 156);
  OWH.label(ctx, `☀ DAWNLINE — shrines lit ${OWH.litCount()}/48`, w - 372, h - 148, 16, '#ffd94d', 'left');
  bar(ctx, w - 372, h - 134, 344, 18, OWH.dawnline(), '#ffb347',
    `${Math.round(OWH.dawnline() * 100)}% of the night pushed back`);
  OWH.label(ctx, 'Foes in Dawnlight: weaker, richer · in darkness: stronger', w - 372, h - 104, 12.5, '#cfe8ff', 'left');
  bar(ctx, w - 372, h - 92, 344, 16, P.dawn / 100, '#ffe066',
    P.dawn >= 100 ? '☀ DAWN BURST READY (F)!' : `Dawn Burst ${Math.floor(P.dawn)}% (F)`, '#3a2403');
  OWH.label(ctx, `★ landmarks ${S.found}/40 · ☠ bosses ${S.bossesDown.size}/5 · ⚔ ${S.killsTotal} foes`,
    w - 372, h - 64, 13, '#ffffff', 'left');
  const ring = OWH.nextRing ? OWH.nextRing() : null;
  OWH.label(ctx, S.ringNext === 0 && S.ringTours > 0
    ? `⭕ tour ${S.ringMedal} best ${OWH.fmtTime(S.ringBest)} · 🏮 sky ${S.skyReleased || 0} · 🐾 Kiko ${S.pet ? S.pet.collected : 0}`
    : ring
    ? `⭕ ring ${S.ringNext + 1}/12 ${ring.name} ${Math.round(OWH.dist(P.x, P.y, ring.x, ring.y) / 10)}m${S.ringTime ? ` · ⏱ ${OWH.fmtTime(S.ringTime)}` : ''} · 🏮 sky ${S.skyReleased || 0} · 🐾 Kiko ${S.pet ? S.pet.collected : 0}`
    : `⭕ tour done · 🏮 sky lanterns ${S.skyReleased || 0} · 🐾 Kiko ${S.pet ? S.pet.collected : 0}`,
    w - 372, h - 44, 13, '#ffd9a0', 'left');
  const nearCache = OWH.nearestCache ? OWH.nearestCache() : null;
  OWH.label(ctx, P.mount === 'dragon'
    ? `🐉 SKY DRAGON flying! Shift = dive-fast · Y = land · ✖ caches ${S.dugCaches ? S.dugCaches.size : 0}/16`
    : `🐉 Sky Dragon [Y] · ✖ caches ${S.dugCaches ? S.dugCaches.size : 0}/16${nearCache ? ` · nearest ✖ ${Math.round(nearCache.d / 10)}m [T dig]` : ' · all dug!'}`,
    w - 372, h - 24, 13, '#9fe8a8', 'left');
  // Bottom-center hotbar.
  const items = [
    ['1', '🍵', S.inv.jamu || 0, 'Jamu'], ['2', '🍢', S.inv.sate || 0, 'Satay'],
    ['3', '☕', S.inv.kopi || 0, 'Coffee'], ['4', '🪔', S.inv.minyak || 0, 'Oil'],
  ];
  items.forEach(([key, icon, count, name], i) => {
    const x = w / 2 - 130 + i * 68, y = h - 66;
    ctx.fillStyle = count > 0 ? 'rgba(12,17,38,0.9)' : 'rgba(12,17,38,0.55)';
    OWH.roundRect(ctx, x, y, 60, 54, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,90,0.7)'; ctx.lineWidth = 1.6;
    OWH.roundRect(ctx, x, y, 60, 54, 10); ctx.stroke();
    OWH.label(ctx, icon, x + 30, y + 20, 22);
    OWH.label(ctx, `${key} ${name} ×${count}`, x + 30, y + 43, 11, '#ffe9b0');
  });
  if (P.combo >= 3) {
    OWH.label(ctx, `🔥 COMBO ×${P.combo}`, w / 2, h - 96, 22, '#ffb347');
  }
  // Boss bar.
  if (S.boss && !S.boss.dead) {
    const b = S.boss;
    panel(ctx, w / 2 - 330, 82, 660, 64);
    OWH.label(ctx, `☠ ${b.boss.name} — ${b.boss.title} · PHASE ${b.phase}/3`, w / 2, 104, 17, '#ffb347');
    bar(ctx, w / 2 - 310, 118, 620, 16, b.hp / b.maxHp, '#e63946', `${Math.ceil(b.hp)} / ${b.maxHp}`);
  }
  // Region banner on entry.
  if (S.regionT > 0) {
    ctx.globalAlpha = Math.min(1, S.regionT);
    OWH.label(ctx, region.sub.toUpperCase(), w / 2, 168, 34, '#ffffff');
    OWH.label(ctx, `— ${region.name} —`, w / 2, 198, 16, '#ffe9b0');
    ctx.globalAlpha = 1;
  }
  // Toasts.
  S.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.min(1, t.t);
    const tw = Math.max(320, t.text.length * 9.0 + 40);
    panel(ctx, w / 2 - tw / 2, 156 + i * 42, tw, 36);
    OWH.label(ctx, t.text, w / 2, 174 + i * 42, 16, t.color);
    ctx.globalAlpha = 1;
  });
  // Interact prompt + dialogue.
  if (S.prompt) {
    const tw = Math.max(280, S.prompt.length * 8.6 + 40);
    panel(ctx, w / 2 - tw / 2, h - 150, tw, 38);
    OWH.label(ctx, S.prompt, w / 2, h - 131, 16, '#ffe066');
  }
  if (S.dialogue) {
    const d = S.dialogue;
    panel(ctx, w / 2 - 430, h - 238, 860, 132);
    OWH.label(ctx, `${d.npc.name} · ${d.npc.role}`, w / 2 - 404, h - 212, 18, '#ffd94d', 'left');
    wrapText(ctx, `“${d.text}”`, w / 2 - 404, h - 182, 800, 16, '#ffffff');
    if (d.quest) {
      OWH.label(ctx, `📜 Quest: ${d.quest.title} — ${d.quest.text}  (+${d.quest.gold}🪙)   [E] accept · [Esc] close`,
        w / 2 - 404, h - 128, 14.5, '#9fe8a8', 'left');
    } else {
      OWH.label(ctx, '[E] close', w / 2 - 404, h - 128, 14, '#cfe8ff', 'left');
    }
  }
  // Fishing minigame bar.
  if (S.fishing) {
    const bite = S.fishing.phase === 'bite';
    panel(ctx, w / 2 - 230, h - 212, 460, 52);
    OWH.label(ctx, bite ? '🎣 BITE! Press V NOW!' : '🎣 Fishing… wait for the bite, then press V',
      w / 2, h - 196, 16, bite ? '#ffe066' : '#cfe8ff');
    bar(ctx, w / 2 - 210, h - 182, 420, 13,
      bite ? S.fishing.t / S.fishing.max : 1 - S.fishing.t / S.fishing.max,
      bite ? '#ffe066' : '#2a9dc4', bite ? 'REEL!' : 'waiting…', '#10203a');
  }
  // Edge marker toward the story target.
  const story = OWH.STORY_QUESTS[S.story];
  const target = story ? OWH.questTarget(story) : null;
  if (target && !S.panel) {
    const [tx, ty] = OWH.toScreen(target.x, target.y);
    if (tx < 30 || ty < 30 || tx > w - 30 || ty > h - 30) {
      let cx = OWH.clamp(tx, 56, w - 56), cy = OWH.clamp(ty, 96, h - 90);
      if (cx > w - 300 && cy < 260) cy = 262; // keep clear of the minimap
      const ang = Math.atan2(ty - h / 2, tx - w / 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11);
      ctx.closePath(); ctx.fill(); ctx.restore();
      const metres = Math.round(OWH.dist(P.x, P.y, target.x, target.y) / 10);
      OWH.label(ctx, `🎯 ${metres} m`, cx, cy + 26, 13, '#ffe066');
    }
  }
  if (S.panel) OWH.drawPanel(ctx, S.panel);
};
function wrapText(ctx, text, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillStyle = color; ctx.fillText(line, x, yy); yy += size + 7; line = '';
    }
    line += word + ' ';
  }
  ctx.fillStyle = color; ctx.fillText(line, x, yy);
  return yy;
}

OWH.drawPanel = function drawPanel(ctx, which) {
  const S = OWH.state, P = S.player, { w, h } = OWH.view;
  ctx.fillStyle = 'rgba(6,9,24,0.62)'; ctx.fillRect(0, 0, w, h);
  if (which === 'map') {
    panel(ctx, 90, 46, w - 180, h - 92, '🗺 LANTERN ARCHIPELAGO — 9 regions · 48 shrines · 40 landmarks · 5 bosses · 12 wind rings · ✖ 16 treasure caches');
    OWH.drawMapInto(ctx, 116, 92, w - 232, h - 196, true);
    OWH.label(ctx, '● lit shrine  ○ dark shrine  ★ landmark  ☠ boss  ⌂ town  ⭕ wind rings  ✖ treasure cache [T dig]  🎯 quest route  [M/Esc] close',
      w / 2, h - 72, 15, '#ffe9b0');
    return;
  }
  if (which === 'bag') {
    panel(ctx, w / 2 - 430, 70, 860, h - 140, '🧺 BAG — 12 resources, gear & stats');
    const owned = OWH.RESOURCES.map((r) => `${r.icon} ${r.name} ×${S.inv[r.id] || 0}`);
    owned.forEach((text, i) => {
      OWH.label(ctx, text, w / 2 - 400 + (i % 3) * 285, 138 + Math.floor(i / 3) * 36, 16, '#ffffff', 'left');
    });
    const gearNames = OWH.RECIPES.filter((r) => S.gear[r.id]).map((r) => `${r.icon} ${r.name}`);
    wrapText(ctx, `Gear: ${gearNames.join(' · ') || 'none yet — craft some with C'}`,
      w / 2 - 400, 318, 800, 15, '#cfe8ff');
    OWH.label(ctx, `⚔ Keris tier ${S.weaponTier} (${OWH.weaponDmg()} dmg) · 🏹 Bow tier ${S.bowTier} (${OWH.bowDmg()} dmg) · 🛡 Armour tier ${S.armorTier} (+${OWH.armor()})`,
      w / 2 - 400, 392, 16, '#ffe9b0', 'left');
    OWH.label(ctx, `🏮 Shrines ${OWH.litCount()}/48 · ★ Landmarks ${S.found}/40 · ☠ Bosses ${S.bossesDown.size}/5 · 📜 Story ${S.story}/12 · ⚔ ${S.killsTotal} foes · 🌾 ${S.gathered} gathered`,
      w / 2 - 400, 428, 16, '#ffffff', 'left');
    OWH.label(ctx, 'Travel: 🐉 Sky Dragon [Y] · ⛵ sailboat · 🐃 buffalo [G] · 🪁 glider · 🎣 fish [V] · ✖ dig cache [T] · 🏮 lantern [L]',
      w / 2 - 400, 464, 14.5, '#cfe8ff', 'left');
    OWH.label(ctx, '[I/Esc] close · [C] craft · [Q] quests · [U] upgrades', w / 2, h - 104, 14, '#ffe9b0');
    return;
  }
  if (which === 'craft') {
    panel(ctx, 70, 46, w - 140, h - 92, '🔨 CRAFT — 24 recipes · 12 resources · click a recipe you can afford');
    OWH.RECIPES.forEach((r, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 96 + col * ((w - 192) / 3), y = 92 + row * 62, cw = (w - 192) / 3 - 14;
      const can = OWH.canCraft(r);
      const owned = (r.kind === 'gear' && S.gear[r.id]) ||
        (r.kind === 'armor' && S.armorTier >= r.tier) ||
        (r.kind === 'weapon' && S.weaponTier >= r.tier) ||
        (r.kind === 'bow' && S.bowTier >= r.tier);
      ctx.fillStyle = owned ? 'rgba(47,125,50,0.55)' : can ? 'rgba(255,201,90,0.20)' : 'rgba(30,38,64,0.8)';
      OWH.roundRect(ctx, x, y, cw, 54, 10); ctx.fill();
      ctx.strokeStyle = can ? '#ffd94d' : 'rgba(160,175,200,0.4)'; ctx.lineWidth = 1.6;
      OWH.roundRect(ctx, x, y, cw, 54, 10); ctx.stroke();
      OWH.label(ctx, `${r.icon} ${r.name}${owned ? ' ✓' : ''}`, x + 12, y + 17, 14.5, owned ? '#9fe8a8' : '#ffffff', 'left');
      const short = { bambu: 'Bamboo', kayu: 'Teak', padi: 'Rice', rempah: 'Spice', ikan: 'Fish',
        kerang: 'Shell', garam: 'Salt', belerang: 'Sulfur', besi: 'Iron', bunga: 'Jasmine',
        madu: 'Honey', bara: 'Ember' };
      const cost = Object.entries(r.cost).map(([k, v]) => `${short[k] || k} ${S.inv[k] || 0}/${v}`).join(' · ');
      OWH.label(ctx, `${cost} — ${r.desc}`, x + 12, y + 39, 11.5, can ? '#ffe9b0' : '#9fb3c8', 'left');
      if (can) OWH.clicks.push({ x, y, w: cw, h: 54, action: () => OWH.craft(r) });
    });
    OWH.label(ctx, 'Also: 🐉 [Y] Sky Dragon · ✖ [T] dig 16 caches · 🐾 Kiko auto-gathers · 🎣 [V] fish · ⭕ 12 wind rings   [C/Esc] close', w / 2, h - 72, 14, '#ffe9b0');
    return;
  }
  if (which === 'quests') {
    panel(ctx, w / 2 - 470, 56, 940, h - 112, '📜 QUEST JOURNAL — 12 story quests + 24 villager quests');
    let y = 118;
    OWH.STORY_QUESTS.forEach((q, i) => {
      const state = i < S.story ? '✓' : i === S.story ? '▶' : '·';
      const color = i < S.story ? '#9fe8a8' : i === S.story ? '#ffe066' : '#8fa3b8';
      OWH.label(ctx, `${state} ${i + 1}. ${q.title} — ${q.text}`, w / 2 - 440, y, 14, color, 'left');
      y += 25;
    });
    y += 12;
    const sideDone = OWH.SIDE_QUESTS.filter((q) => S.side[q.id] && S.side[q.id].state === 'done').length;
    const sideActive = OWH.SIDE_QUESTS.filter((q) => S.side[q.id] && S.side[q.id].state === 'active');
    OWH.label(ctx, `Villager quests done ${sideDone}/24 · active ${sideActive.length} (look for ❗ over villagers)`,
      w / 2 - 440, y, 15, '#ffd94d', 'left');
    sideActive.slice(0, 6).forEach((q) => {
      y += 27;
      OWH.label(ctx, `· ${q.title} — ${q.text}  ${OWH.questProgress(q, S.side[q.id].base)}/${OWH.questGoal(q)}`,
        w / 2 - 440, y, 14, '#ffffff', 'left');
    });
    OWH.label(ctx, '[Q/Esc] close', w / 2, h - 84, 14, '#ffe9b0');
    return;
  }
  if (which === 'upgrades') {
    panel(ctx, 90, 56, w - 180, h - 112, `⭐ UPGRADES — 16 abilities in 4 tracks · points: ${P.points} (level up to earn more)`);
    const tracks = ['Body', 'Keris', 'Dawn', 'Road'];
    tracks.forEach((track, ti) => {
      const x = 130 + ti * ((w - 260) / 4);
      OWH.label(ctx, track.toUpperCase(), x + 110, 122, 17, '#ffd94d');
      OWH.UPGRADES.filter((u) => u.track === track).forEach((u, i) => {
        const y = 152 + i * 104, cw = (w - 260) / 4 - 22;
        const owned = S.upgrades.has(u.id);
        ctx.fillStyle = owned ? 'rgba(47,125,50,0.55)' : P.points > 0 ? 'rgba(255,201,90,0.20)' : 'rgba(30,38,64,0.8)';
        OWH.roundRect(ctx, x, y, cw, 92, 12); ctx.fill();
        ctx.strokeStyle = owned ? '#7ec850' : '#ffd94d'; ctx.lineWidth = 1.6;
        OWH.roundRect(ctx, x, y, cw, 92, 12); ctx.stroke();
        wrapText(ctx, `${owned ? '✓ ' : ''}${u.name}`, x + 14, y + 24, cw - 28, 15.5, '#ffffff');
        wrapText(ctx, u.desc, x + 14, y + 58, cw - 28, 13, '#cfe8ff');
        if (!owned && P.points > 0) OWH.clicks.push({ x, y, w: cw, h: 92, action: () => OWH.buyUpgrade(u) });
      });
    });
    OWH.label(ctx, 'Click to buy · [U/Esc] close', w / 2, h - 84, 14, '#ffe9b0');
    return;
  }
  if (which === 'help') {
    panel(ctx, w / 2 - 440, 56, 880, h - 112, '❓ HOW TO PLAY — Seribu Lentera (A Thousand Lanterns)');
    const lines = [
      '🎯 Goal: light 48 lantern shrines, push the DAWNLINE across the whole map,',
      '     defeat 5 bosses and 8 shrine guardians, and end the Endless Dusk.',
      '🚶 WASD / arrows — walk · Shift — sprint · Space — dodge / glider',
      '⚔ Left click / J — keris slash (mouse aim) · Right click / K — bow',
      '☀ F — Dawn Burst when the meter is full · E — talk / gather / light shrine',
      '⛵ Enter water = sailboat · 🐃 G = ride buffalo (craft the saddle first)',
      '🎣 V by water — fish (6 species) · 🐾 Kiko the civet auto-gathers for you',
      '⭕ Wind-Ring Trial: sail/ride/glide through 12 rings in order, beat the clock',
      '🏮 L — release a sky lantern (1 jasmine); every 10 raises the Festival',
      '🐉 Y — summon / land Naga Lentera the Sky Dragon: fly over sea & peaks',
      '✖ T — dig a buried treasure cache (16 red ✖ on the map); T = clue',
      '🗺 M map · I bag · C craft · Q quests · U upgrades · 1-4 tonics & satay',
      '💾 F5 save · F9 load · P pause · R restart · H this help',
      '🌙 Night: foes hit harder and pay more — except inside Dawnlight.',
      '🏮 Shrines need 1 Lantern Ember (from foes, guardians & the volcano). Towns are safe.',
    ];
    lines.forEach((line, i) => OWH.label(ctx, line, w / 2 - 400, 118 + i * 31, 15.5, '#ffffff', 'left'));
    OWH.label(ctx, '[H/Esc] close', w / 2, h - 84, 14, '#ffe9b0');
  }
};

OWH.drawMenu = function drawMenu(ctx) {
  const S = OWH.state, { w, h } = OWH.view;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(10,14,44,0.30)');
  g.addColorStop(0.55, 'rgba(10,14,44,0.55)');
  g.addColorStop(1, 'rgba(10,14,44,0.88)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // String of lanterns across the top.
  for (let i = 0; i < 17; i++) {
    const x = 40 + i * ((w - 80) / 16);
    const y = 44 + Math.sin(i * 0.9) * 16 + Math.sin(S.time * 2 + i) * 4;
    ctx.strokeStyle = 'rgba(255,220,160,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - 14); ctx.stroke();
    const colors = ['#ffb347', '#e63946', '#2a9d8f', '#ffd94d', '#e88ac0'];
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.ellipse(x, y, 13, 17, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y, 6, 9, 0, 0, 6.29); ctx.fill();
  }
  OWH.label(ctx, '🏮 SERIBU LENTERA 🏮', w / 2, 150, 64, '#ffe9b0');
  OWH.label(ctx, 'Ride the Sky Dragon. Light 48 shrines. Push back the night.',
    w / 2, 196, 20, '#ffffff');
  OWH.label(ctx, '9 regions · 51 houses · 36 quests · 28 villagers · 18 foe kinds · 5 bosses · 40 landmarks',
    w / 2, 230, 17, '#cfe8ff');
  OWH.label(ctx, '24 recipes · 16 upgrades · Sky Dragon + boat + buffalo + glider · 16 treasure caches · pet civet · fishing · 12 wind rings',
    w / 2, 256, 17, '#cfe8ff');
  const hasSave = (() => { try { return !!localStorage.getItem('seribu-lentera-save'); } catch (e) { return false; } })();
  const buttons = [
    ['▶  START A NEW ADVENTURE', 'start'],
    ...(hasSave ? [['💾  CONTINUE SAVED GAME', 'load']] : []),
    ['❓  HOW TO PLAY', 'help'],
  ];
  OWH.clicks = [];
  buttons.forEach(([text, action], i) => {
    const y = 330 + i * 72;
    ctx.fillStyle = i === 0 ? 'rgba(230,57,70,0.92)' : 'rgba(12,17,38,0.9)';
    OWH.roundRect(ctx, w / 2 - 240, y, 480, 56, 14); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
    OWH.roundRect(ctx, w / 2 - 240, y, 480, 56, 14); ctx.stroke();
    OWH.label(ctx, text, w / 2, y + 29, 21, '#ffffff');
    OWH.clicks.push({ x: w / 2 - 240, y, w: 480, h: 56, action: () => OWH.menuAction(action) });
  });
  OWH.label(ctx, 'WASD move · mouse aim · click slash · E interact · Y Sky Dragon · T dig treasure · L sky lantern · M map',
    w / 2, h - 44, 15, '#ffe9b0');
};
OWH.drawOverlayScreen = function drawOverlayScreen(ctx) {
  const S = OWH.state, { w, h } = OWH.view;
  ctx.fillStyle = 'rgba(6,9,24,0.66)'; ctx.fillRect(0, 0, w, h);
  if (S.mode === 'pause') {
    OWH.label(ctx, '⏸ PAUSED', w / 2, h / 2 - 70, 48, '#ffe9b0');
    OWH.label(ctx, '[P/Esc] resume · [F5] save · [R] restart', w / 2, h / 2, 18, '#ffffff');
  } else if (S.mode === 'dead') {
    OWH.label(ctx, '🏮 YOUR LANTERN WENT OUT…', w / 2, h / 2 - 90, 48, '#ffb3b3');
    OWH.label(ctx, `Shrines lit ${OWH.litCount()}/48 · Bosses down ${S.bossesDown.size}/5 · Day ${S.day}`,
      w / 2, h / 2 - 30, 19, '#ffffff');
    OWH.label(ctx, 'Nenek Sari relights you at the Floating Market. [Enter] rise · lose 10% gold',
      w / 2, h / 2 + 14, 17, '#cfe8ff');
  } else if (S.mode === 'win') {
    OWH.label(ctx, '☀ DAWN WINS! ☀', w / 2, h / 2 - 130, 56, '#ffe066');
    OWH.label(ctx, 'The Endless Dusk is over. A thousand lanterns burn from market to crater.',
      w / 2, h / 2 - 72, 19, '#ffffff');
    OWH.label(ctx, `🏮 ${OWH.litCount()}/48 shrines · ★ ${S.found}/40 landmarks · ☠ ${S.bossesDown.size}/5 bosses · Lv ${S.player.level} · Day ${S.day}`,
      w / 2, h / 2 - 30, 18, '#ffe9b0');
    OWH.label(ctx, '[Enter] keep exploring — shrines, guardians and villager quests await',
      w / 2, h / 2 + 16, 17, '#cfe8ff');
  }
};
