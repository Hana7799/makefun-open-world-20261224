// festival.js — v3 additions: the Wind-Ring Trial (12 golden rings on a
// grand tour of the archipelago, timed, with gold/silver/bronze medals)
// and the Sky-Lantern Festival (press L to release a glowing sky lantern;
// every 10 released raises the festival and pays out). Both are saved.
'use strict';
const OWF = window.OW;

// Twelve rings, one grand tour: market -> terraces -> fortress -> coast ->
// salt desert -> volcano -> mirror lake. Sail, ride or glide through each.
OWF.WIND_RINGS = [
  { name: 'Floating Market', x: 1050, y: 2810 },
  { name: 'Terrace Road', x: 1300, y: 2320 },
  { name: 'Rice Terraces', x: 1420, y: 1860 },
  { name: 'Fortress Road', x: 2200, y: 2075 },
  { name: 'Stone Fortress', x: 2750, y: 2150 },
  { name: 'Harbour Road', x: 3050, y: 2420 },
  { name: 'White Coral Coast', x: 3350, y: 2750 },
  { name: 'Salt Road', x: 3600, y: 2250 },
  { name: 'Red Salt Desert', x: 3700, y: 1800 },
  { name: 'Volcano Road', x: 3825, y: 1275 },
  { name: 'Duskfire Volcano', x: 3950, y: 750 },
  { name: 'Mirror Lake', x: 2200, y: 1150 },
];
OWF.RING_MEDALS = [ // seconds for the full tour
  { medal: '🥇 GOLD', max: 360, gold: 300 },
  { medal: '🥈 SILVER', max: 540, gold: 200 },
  { medal: '🥉 BRONZE', max: 99999, gold: 120 },
];
if (OWF.COUNTS) {
  OWF.COUNTS.rings = OWF.WIND_RINGS.length;
  OWF.COUNTS.festival = 1;
}
OWF.fmtTime = function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};
OWF.festivalLevel = () => Math.floor((OWF.state.skyReleased || 0) / 10);

// Chain onto systems.js init so newGame() sets up pet/fishing/guardians
// and the festival state in one place.
const initSystemsV2 = OWF.initSystems;
OWF.initSystems = function initSystems(S) {
  if (initSystemsV2) initSystemsV2(S);
  S.ringNext = 0;          // index of the next ring; 12 = tour complete
  S.ringTime = 0;          // seconds since ring 1 (0 = not started)
  S.ringBest = 0;          // best full-tour time, seconds (0 = none)
  S.ringTours = 0;         // completed tours
  S.ringMedal = '';        // last medal earned
  S.skyLanterns = [];      // live released lanterns {x,y,vx,vy,t,hue}
  S.skyReleased = 0;       // lifetime lanterns released (festival score)
  S.skyCd = 0;
  return S;
};

// --- Wind-Ring Trial: touch the next ring, the clock runs to ring 12 ------
OWF.nextRing = function nextRing() {
  const S = OWF.state;
  return S.ringNext < OWF.WIND_RINGS.length ? OWF.WIND_RINGS[S.ringNext] : null;
};
OWF.updateWindRings = function updateWindRings(dt) {
  const S = OWF.state, P = S.player;
  if (S.ringNext > 0 && S.ringNext < OWF.WIND_RINGS.length) S.ringTime += dt;
  const ring = OWF.nextRing();
  if (!ring || OWF.dist(P.x, P.y, ring.x, ring.y) > 68) return;
  S.ringNext += 1;
  OWF.burst(ring.x, ring.y - 30, '#ffd94d', 34, 240);
  OWF.sfx('quest');
  if (S.ringNext === 1) {
    S.ringTime = 0.001;
    OWF.toast(`⭕ WIND-RING TRIAL started! Ring 1/12 ${ring.name} — next: ${OWF.WIND_RINGS[1].name} · gold ≤ ${OWF.fmtTime(OWF.RING_MEDALS[0].max)}`, '#ffe066');
  } else if (S.ringNext < OWF.WIND_RINGS.length) {
    OWF.toast(`⭕ Ring ${S.ringNext}/12 ${ring.name} · ${OWF.fmtTime(S.ringTime)} — next: ${OWF.WIND_RINGS[S.ringNext].name}`, '#ffe066');
    OWF.gainXp(12);
  } else {
    const time = S.ringTime;
    const prize = OWF.RING_MEDALS.find((m) => time <= m.max);
    S.ringMedal = prize.medal;
    S.ringTours += 1;
    if (!S.ringBest || time < S.ringBest) S.ringBest = time;
    OWF.toast(`⭕ TOUR COMPLETE 12/12 in ${OWF.fmtTime(time)} — ${prize.medal}! +${prize.gold}🪙 · best ${OWF.fmtTime(S.ringBest)}`, '#ffe066');
    OWF.gainGold(prize.gold);
    OWF.gainXp(80);
    S.ringNext = 0; S.ringTime = 0; // tour resets; run it again faster
  }
};
OWF.drawWindRings = function drawWindRings(ctx) {
  const S = OWF.state;
  OWF.WIND_RINGS.forEach((ring, i) => {
    if (!OWF.onScreen(ring.x, ring.y, 180)) return;
    const [x, y] = OWF.toScreen(ring.x, ring.y);
    const isNext = i === S.ringNext;
    const done = S.ringNext > 0 && i < S.ringNext;
    const pulse = isNext ? 1 + Math.sin(S.time * 4) * 0.07 : 1;
    if (isNext) { // beacon column so the route pulls you forward
      const g = ctx.createLinearGradient(x, y - 240, x, y);
      g.addColorStop(0, 'rgba(255,217,77,0)');
      g.addColorStop(1, 'rgba(255,217,77,0.30)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, y - 240, 52, 240);
    }
    ctx.strokeStyle = done ? 'rgba(126,200,80,0.85)' : isNext ? '#ffd94d' : 'rgba(255,220,150,0.45)';
    ctx.lineWidth = isNext ? 11 : 7;
    ctx.beginPath(); ctx.arc(x, y - 34, 54 * pulse, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = isNext ? '#fff3d6' : 'rgba(255,243,214,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 34, 45 * pulse, 0, 6.29); ctx.stroke();
    // Little pennants on the ring so it reads as a festival gate.
    const cols = ['#e63946', '#2a9d8f', '#ffb347', '#e88ac0'];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.28 + S.time * (isNext ? 0.7 : 0.15);
      const px = x + Math.cos(a) * 54 * pulse, py = y - 34 + Math.sin(a) * 54 * pulse;
      ctx.fillStyle = cols[k % 4];
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px + 13, py + 4); ctx.lineTo(px, py + 9);
      ctx.closePath(); ctx.fill();
    }
    if (isNext || done) {
      OWF.label(ctx, done ? `✓ RING ${i + 1}/12` : `⭕ RING ${i + 1}/12 · ${ring.name.split(' ')[0]}`,
        x, y + 88, isNext ? 16 : 13, done ? '#9fe8a8' : '#ffe066');
    }
  });
};

// --- Sky-Lantern Festival: L releases a lantern (1 jasmine flower) --------
OWF.releaseSkyLantern = function releaseSkyLantern() {
  const S = OWF.state, P = S.player;
  if (S.mode !== 'play' || S.panel || S.dialogue || S.skyCd > 0) return false;
  if ((S.inv.bunga || 0) < 1) {
    OWF.toast('🏮 Sky lantern needs 1 🌸 Jasmine — gather flowers, then press L', '#ff9d9d');
    return false;
  }
  S.inv.bunga -= 1;
  S.skyCd = 1.1;
  S.skyReleased += 1;
  const hues = ['#ffb347', '#ffd94d', '#e88ac0', '#ff9d6b', '#fff3d6'];
  S.skyLanterns.push({
    x: P.x + (Math.random() - 0.5) * 30, y: P.y - 60,
    vx: 14 + Math.random() * 22, vy: -(34 + Math.random() * 22),
    t: 30, hue: hues[S.skyReleased % hues.length], seed: Math.random() * 6.28,
  });
  OWF.sfx('lantern');
  OWF.floater(P.x, P.y - 96, `🏮 sky lantern ${S.skyReleased} released`, '#ffd9a0', true);
  if (S.skyReleased % 10 === 0) {
    const lv = OWF.festivalLevel();
    OWF.toast(`🏮 FESTIVAL LEVEL ${lv}! ${S.skyReleased} sky lanterns — the villages cheer +${40 + lv * 10}🪙`, '#ffe066');
    OWF.gainGold(40 + lv * 10);
    OWF.gainXp(40);
    OWF.burst(P.x, P.y - 80, '#ffd94d', 40, 260);
  }
  return true;
};
OWF.updateSkyLanterns = function updateSkyLanterns(dt) {
  const S = OWF.state;
  S.skyCd = Math.max(0, S.skyCd - dt);
  for (const l of S.skyLanterns) {
    l.t -= dt;
    l.x += (l.vx + Math.sin(S.time * 1.4 + l.seed) * 12) * dt;
    l.y += l.vy * dt;
    l.vy = Math.max(-52, l.vy - dt * 4); // gentle lift, then drift
  }
  S.skyLanterns = S.skyLanterns.filter((l) => l.t > 0);
};
OWF.drawSkyLanterns = function drawSkyLanterns(ctx) {
  const S = OWF.state;
  for (const l of S.skyLanterns) {
    if (!OWF.onScreen(l.x, l.y, 90)) continue;
    const [x, y] = OWF.toScreen(l.x, l.y);
    const sway = Math.sin(S.time * 2 + l.seed) * 4;
    const fade = Math.min(1, l.t / 4);
    const grad = ctx.createRadialGradient(x + sway, y, 2, x + sway, y, 56);
    grad.addColorStop(0, `rgba(255,205,90,${0.75 * fade})`);
    grad.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x + sway, y, 56, 0, 6.29); ctx.fill();
    ctx.globalAlpha = fade;
    ctx.fillStyle = l.hue;
    ctx.beginPath(); ctx.ellipse(x + sway, y, 14, 19, sway * 0.02, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.ellipse(x + sway, y + 2, 5, 8, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + sway, y + 15); ctx.lineTo(x + sway, y + 24); ctx.stroke();
    ctx.globalAlpha = 1;
  }
};
OWF.updateFestival = function updateFestival(dt) {
  OWF.updateWindRings(dt);
  OWF.updateSkyLanterns(dt);
};
