// combat.js — foes and bosses: spawning by region, behaviour AI, the keris
// arc, bow arrows, dodge, and the Dawn Burst that lit shrines charge up.
// Night foes hit harder; inside Dawnlight they are weakened — that is the
// whole point of lighting the 48 shrines.
'use strict';
const OWC = window.OW;

OWC.spawnEnemy = function spawnEnemy(kindId, x, y, scale) {
  const def = OWC.ENEMIES[kindId];
  const S = OWC.state;
  const nightBoost = OWC.isNight() ? 1.25 : 1;
  const e = {
    kind: kindId, def, x, y, vx: 0, vy: 0,
    hp: Math.round(def.hp * (scale || 1) * (1 + S.player.level * 0.04)),
    maxHp: Math.round(def.hp * (scale || 1) * (1 + S.player.level * 0.04)),
    dmg: Math.round(def.dmg * nightBoost), t: Math.random() * 6.28,
    state: 'roam', stateT: 0, hurtT: 0, burnT: 0, boss: null, phase: 1,
  };
  S.enemies.push(e);
  return e;
};
OWC.spawnBoss = function spawnBoss(bossDef) {
  const S = OWC.state;
  const e = {
    kind: 'boss', def: { name: bossDef.name, behavior: 'boss', color: bossDef.color, speed: 74 },
    boss: bossDef, x: bossDef.x, y: bossDef.y, vx: 0, vy: 0,
    hp: bossDef.hp, maxHp: bossDef.hp, dmg: bossDef.dmg,
    t: 0, state: 'chase', stateT: 2, hurtT: 0, burnT: 0, phase: 1, summonT: 6,
  };
  S.enemies.push(e);
  S.boss = e;
  OWC.toast(`⚠ ${bossDef.name} — ${bossDef.title}`, '#ff9d9d');
  OWC.sfx('boss');
  return e;
};
OWC.isNight = function isNight() {
  const t = OWC.state.dayT; // 0 dawn, 0.5 dusk, 0.75 midnight
  return t > 0.52 && t < 0.97;
};
OWC.darkness = function darkness() {
  const t = OWC.state.dayT;
  let d = 0;
  if (t > 0.45 && t < 0.97) d = Math.min(1, (t - 0.45) / 0.14, (0.97 - t) / 0.08 + 0.4);
  // The Dawnline literally holds the night back as shrines are lit.
  return OWC.clamp(d, 0, 1) * (1 - OWC.dawnline() * 0.55);
};

OWC.updateSpawns = function updateSpawns(dt) {
  const S = OWC.state, P = S.player;
  S.spawnT -= dt;
  // Bosses wake when you enter their arena with enough shrines lit.
  for (const b of OWC.BOSSES) {
    if (S.bossesDown.has(b.id)) continue;
    if (S.enemies.some((e) => e.boss && e.boss.id === b.id)) continue;
    if (OWC.dist(P.x, P.y, b.x, b.y) < 300) {
      if (OWC.litCount() >= b.minLit) OWC.spawnBoss(b);
      else if (!b.warned) {
        b.warned = true;
        OWC.toast(`🏮 ${b.name} sleeps in darkness — light ${b.minLit} shrines first (${OWC.litCount()}/${b.minLit})`, '#ffe9b0');
      }
    }
  }
  if (S.spawnT > 0) return;
  S.spawnT = 1.6;
  const near = S.enemies.filter((e) => !e.boss && OWC.dist(P.x, P.y, e.x, e.y) < 900).length;
  const cap = OWC.isNight() ? 13 : 9;
  if (near >= cap) return;
  const a = Math.random() * 6.28, r = 560 + Math.random() * 260;
  const x = OWC.clamp(P.x + Math.cos(a) * r, 80, OWC.WORLD_W - 80);
  const y = OWC.clamp(P.y + Math.sin(a) * r, 80, OWC.WORLD_H - 80);
  const region = OWC.regionAt(x, y);
  const kind = region.foes[(Math.random() * region.foes.length) | 0];
  const waterKind = kind === 'croc' || kind === 'jelly' || kind === 'crab';
  if (!waterKind && OWC.isWater(x, y)) return;
  if (OWC.TOWNS.some((t) => OWC.dist(x, y, t.x, t.y) < 300)) return; // towns are safe
  OWC.spawnEnemy(kind, x, y, 1 + OWC.dawnline() * 0.5);
};

OWC.damageEnemy = function damageEnemy(e, dmg, angle, knock) {
  const S = OWC.state, P = S.player;
  if (OWC.inDawnlight(e.x, e.y)) dmg = Math.round(dmg * 1.2); // light hurts them
  e.hp -= dmg; e.hurtT = 0.18;
  e.vx += Math.cos(angle) * (knock || 180); e.vy += Math.sin(angle) * (knock || 180);
  OWC.floater(e.x, e.y - 34, `${dmg}`, e.boss ? '#ffb347' : '#ffffff', !!e.boss);
  OWC.burst(e.x, e.y, e.def.color, 6, 130);
  P.combo++; P.comboT = 2.5;
  P.dawn = Math.min(100, P.dawn + (e.boss ? 3 : 5));
  OWC.sfx('hit');
  if (e.hp <= 0) OWC.killEnemy(e);
};
OWC.killEnemy = function killEnemy(e) {
  const S = OWC.state, P = S.player;
  e.dead = true;
  S.killsTotal++;
  const region = OWC.regionAt(e.x, e.y).id;
  S.killsByRegion[region] = (S.killsByRegion[region] || 0) + 1;
  OWC.burst(e.x, e.y, '#ffe066', e.boss ? 70 : 20, e.boss ? 320 : 200);
  if (e.boss) {
    S.bossesDown.add(e.boss.id); S.boss = null;
    OWC.toast(`🏆 ${e.boss.name} DEFEATED! +${e.boss.reward}🪙`, '#ffe066');
    OWC.gainGold(e.boss.reward); OWC.gainXp(160);
    S.inv.bara = (S.inv.bara || 0) + 4;
    OWC.toast('🔥 +4 Lantern Embers from the boss', '#ffb347');
    S.cam.shake = 14; OWC.sfx('lantern');
  } else if (e.guardian) {
    S.guardiansDown.add(e.guardian.shrineId);
    OWC.toast(`🏆 SHRINE GUARDIAN DOWN: ${e.guardian.name} (${S.guardiansDown.size}/8)`, '#ffe066');
    OWC.gainGold(90); OWC.gainXp(70);
    S.inv.bara = (S.inv.bara || 0) + 2;
    OWC.toast('🔥 +2 Lantern Embers — now light its shrine (E)', '#ffb347');
    S.cam.shake = 9; OWC.sfx('lantern');
  } else {
    const gold = 6 + ((Math.random() * 14) | 0) + (OWC.isNight() ? 6 : 0);
    OWC.gainGold(gold); OWC.gainXp(14 + ((Math.random() * 10) | 0));
    if (Math.random() < 0.34) { S.inv.bara = (S.inv.bara || 0) + 1; OWC.floater(e.x, e.y - 52, '+1 🔥 Ember', '#ffb347'); }
    if (Math.random() < 0.18) { P.arrows += 2; OWC.floater(e.x, e.y - 52, '+2 🏹', '#9fd8e8'); }
    if (e.def.behavior === 'split' && !e.child) {
      for (let i = 0; i < 2; i++) {
        const c = OWC.spawnEnemy(e.kind, e.x + (i ? 26 : -26), e.y, 0.45);
        c.child = true;
      }
    }
  }
  OWC.checkQuests();
};
OWC.hurtPlayer = function hurtPlayer(dmg, angle) {
  const S = OWC.state, P = S.player;
  if (P.dodgeT > 0 || P.hurtT > 0.25 || S.mode !== 'play') return;
  let d = Math.max(1, dmg - OWC.armor());
  if (OWC.inDawnlight(P.x, P.y) && S.upgrades.has(10)) d = Math.round(d * 0.65);
  P.hp -= d; P.hurtT = 0.55; P.combo = 0;
  P.vx += Math.cos(angle) * 240; P.vy += Math.sin(angle) * 240;
  S.cam.shake = Math.max(S.cam.shake, 6);
  OWC.floater(P.x, P.y - 48, `-${d}`, '#ff7b7b', true);
  OWC.burst(P.x, P.y, '#ff7b7b', 10, 160);
  OWC.sfx('hurt');
  if (P.hp <= 0) { P.hp = 0; S.mode = 'dead'; }
};

// Player attacks ---------------------------------------------------------------
OWC.playerAttack = function playerAttack() {
  const S = OWC.state, P = S.player;
  if (P.attackCd > 0 || S.mode !== 'play') return false;
  P.attackCd = S.upgrades.has(5) ? 0.26 : 0.34;
  P.swingT = 0.18;
  OWC.sfx('swing');
  const reach = S.upgrades.has(4) ? 118 : 92;
  let hitAny = false;
  for (const e of [...S.enemies]) {
    const d = OWC.dist(P.x, P.y, e.x, e.y);
    const ang = Math.atan2(e.y - P.y, e.x - P.x);
    let diff = Math.abs(ang - P.face);
    while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
    if (d < reach + (e.boss ? 46 : 18) && diff < 1.25) {
      OWC.damageEnemy(e, OWC.weaponDmg() + ((Math.random() * 6) | 0), ang, e.boss ? 40 : 230);
      if ((S.weaponTier >= 3 || S.upgrades.has(7)) && !e.dead) e.burnT = 3;
      hitAny = true;
    }
  }
  return hitAny;
};
OWC.playerShoot = function playerShoot() {
  const S = OWC.state, P = S.player;
  if (P.bowCd > 0 || P.arrows <= 0 || S.mode !== 'play') return false;
  P.bowCd = 0.42; P.arrows--;
  S.projectiles.push({
    x: P.x + Math.cos(P.face) * 26, y: P.y + Math.sin(P.face) * 26,
    vx: Math.cos(P.face) * 760, vy: Math.sin(P.face) * 760,
    dmg: OWC.bowDmg(), from: 'player', t: 1.1, pierce: S.upgrades.has(6),
  });
  OWC.sfx('bow');
  return true;
};
// The signature move: spend a full Dawn meter on a ring of sunrise.
OWC.dawnBurst = function dawnBurst() {
  const S = OWC.state, P = S.player;
  if (P.dawn < 100 || S.mode !== 'play') return false;
  P.dawn = 0;
  const radius = 300, base = 70 * (S.upgrades.has(8) ? 1.25 : 1) * (S.gear.gendang ? 1.4 : 1);
  S.burstFx = { x: P.x, y: P.y, t: 0.55, radius };
  OWC.sfx('burst'); S.cam.shake = 10;
  for (const e of [...S.enemies]) {
    const d = OWC.dist(P.x, P.y, e.x, e.y);
    if (d < radius) OWC.damageEnemy(e, Math.round(base * (1 - d / radius * 0.4)), Math.atan2(e.y - P.y, e.x - P.x), 420);
  }
  if (S.upgrades.has(11)) P.hp = Math.min(P.maxHp, P.hp + 30);
  OWC.toast('☀ DAWN BURST!', '#ffe066');
  return true;
};

// Enemy AI ---------------------------------------------------------------------
OWC.updateEnemies = function updateEnemies(dt) {
  const S = OWC.state, P = S.player;
  for (const e of S.enemies) {
    if (e.dead) continue;
    e.t += dt; e.hurtT = Math.max(0, e.hurtT - dt); e.stateT -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt; e.hp -= 9 * dt;
      if (Math.random() < 0.3) OWC.burst(e.x, e.y - 10, '#ff7847', 2, 60);
      if (e.hp <= 0) { OWC.killEnemy(e); continue; }
    }
    const d = OWC.dist(P.x, P.y, e.x, e.y);
    const ang = Math.atan2(P.y - e.y, P.x - e.x);
    const speed = e.def.speed * (e.boss ? (0.8 + e.phase * 0.22) : 1);
    let mx = 0, my = 0;
    const aggro = e.boss ? 720 : (e.def.behavior === 'ambush' ? 240 : 430);
    if (d < aggro && S.mode === 'play') {
      const b = e.def.behavior;
      if (b === 'charge' || b === 'boss') {
        if (e.state === 'roam' || e.state === 'chase') {
          mx = Math.cos(ang); my = Math.sin(ang);
          if (d < 300 && e.stateT <= 0) { e.state = 'windup'; e.stateT = 0.55; e.chargeAng = ang; }
        } else if (e.state === 'windup') {
          e.chargeAng = ang;
          if (e.stateT <= 0) { e.state = 'charging'; e.stateT = 0.5; }
        } else if (e.state === 'charging') {
          mx = Math.cos(e.chargeAng) * 3.4; my = Math.sin(e.chargeAng) * 3.4;
          if (e.stateT <= 0) { e.state = 'chase'; e.stateT = e.boss ? 2.2 : 2.8; }
        }
      } else if (b === 'spit') {
        const want = 260;
        mx = Math.cos(ang) * (d > want ? 1 : d < want - 60 ? -0.8 : 0);
        my = Math.sin(ang) * (d > want ? 1 : d < want - 60 ? -0.8 : 0);
        if (e.stateT <= 0 && d < 460) {
          e.stateT = 2.1;
          S.projectiles.push({ x: e.x, y: e.y - 14, vx: Math.cos(ang) * 330, vy: Math.sin(ang) * 330, dmg: e.dmg, from: 'enemy', t: 2.2, color: e.def.color });
        }
      } else if (b === 'fly') {
        const wob = Math.sin(e.t * 3.1) * 0.7;
        mx = Math.cos(ang + wob); my = Math.sin(ang + wob);
      } else { // chase, tank, ambush, split
        mx = Math.cos(ang); my = Math.sin(ang);
        if (b === 'ambush' && d > 150) { mx *= 0.25; my *= 0.25; }
      }
      // Boss patterns by phase.
      if (e.boss) {
        const frac = e.hp / e.maxHp;
        const newPhase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
        if (newPhase > e.phase) {
          e.phase = newPhase;
          OWC.toast(`⚠ ${e.boss.name} — PHASE ${newPhase}/3!`, '#ff9d9d');
          OWC.sfx('boss'); S.cam.shake = 10;
          const n = 10 + newPhase * 4;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28 + e.t;
            S.projectiles.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, dmg: Math.round(e.dmg * 0.7), from: 'enemy', t: 2.4, color: '#ffb347' });
          }
        }
        e.summonT -= dt;
        if (e.phase >= 2 && e.summonT <= 0) {
          e.summonT = 9;
          const region = OWC.regionAt(e.x, e.y);
          for (let i = 0; i < 2; i++) OWC.spawnEnemy(region.foes[i % region.foes.length], e.x + (i ? 90 : -90), e.y + 40, 1.2);
          OWC.toast(`${e.boss.name} summons help!`, '#ff9d9d');
        }
        if (e.phase === 3 && e.stateT <= 0 && d > 340) {
          e.stateT = 3.4;
          for (let i = -2; i <= 2; i++) {
            S.projectiles.push({ x: e.x, y: e.y - 20, vx: Math.cos(ang + i * 0.16) * 380, vy: Math.sin(ang + i * 0.16) * 380, dmg: Math.round(e.dmg * 0.8), from: 'enemy', t: 2, color: '#ff7847' });
          }
        }
      }
    } else {
      mx = Math.cos(e.t * 0.4) * 0.25; my = Math.sin(e.t * 0.33) * 0.25;
    }
    e.vx += (mx * speed - e.vx) * Math.min(1, dt * 4);
    e.vy += (my * speed - e.vy) * Math.min(1, dt * 4);
    e.x = OWC.clamp(e.x + e.vx * dt, 40, OWC.WORLD_W - 40);
    e.y = OWC.clamp(e.y + e.vy * dt, 40, OWC.WORLD_H - 40);
    // Contact damage.
    const touch = e.boss ? 62 : 30;
    if (d < touch && S.mode === 'play') OWC.hurtPlayer(e.dmg, ang);
  }
  S.enemies = S.enemies.filter((e) => !e.dead &&
    (e.boss || OWC.dist(P.x, P.y, e.x, e.y) < 1500));
  if (S.boss && S.boss.dead) S.boss = null;
};
OWC.updateProjectiles = function updateProjectiles(dt) {
  const S = OWC.state, P = S.player;
  for (const p of S.projectiles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
    if (p.from === 'player') {
      for (const e of [...S.enemies]) {
        if (e.dead || p.hitSet && p.hitSet.has(e)) continue;
        if (OWC.dist(p.x, p.y, e.x, e.y - 12) < (e.boss ? 58 : 26)) {
          OWC.damageEnemy(e, p.dmg + ((Math.random() * 5) | 0), Math.atan2(p.vy, p.vx), 120);
          if (!p.pierce) { p.t = 0; break; }
          (p.hitSet = p.hitSet || new Set()).add(e);
        }
      }
    } else if (OWC.dist(p.x, p.y, P.x, P.y - 12) < 24) {
      OWC.hurtPlayer(p.dmg, Math.atan2(p.vy, p.vx));
      p.t = 0;
    }
  }
  S.projectiles = S.projectiles.filter((p) => p.t > 0);
};
