// render.js — drawing the archipelago: terrain, roads, settlements, shrines,
// villagers, foes, bosses, the hero (foot / boat / buffalo / glider), night
// darkness cut by Dawnlight, and weather. Everything is drawn with canvas
// shapes; the game ships no image files at all.
'use strict';
const OWR = window.OW;
OWR.view = { w: 1280, h: 720 };
OWR.darkCanvas = null;

OWR.toScreen = function toScreen(x, y) {
  const S = OWR.state;
  return [x - S.cam.x + OWR.view.w / 2, y - S.cam.y + OWR.view.h / 2];
};
OWR.onScreen = function onScreen(x, y, pad) {
  const [sx, sy] = OWR.toScreen(x, y);
  return sx > -(pad || 90) && sy > -(pad || 90) && sx < OWR.view.w + (pad || 90) && sy < OWR.view.h + (pad || 90);
};
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
OWR.roundRect = rr;
OWR.label = function label(ctx, text, x, y, size, color, align) {
  ctx.font = `700 ${size || 13}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  // Clamp inside the frame so no name/callout is ever clipped by an edge.
  const tw = ctx.measureText(text).width;
  if (ctx.textAlign === 'center') x = OWR.clamp(x, tw / 2 + 6, OWR.view.w - tw / 2 - 6);
  else if (ctx.textAlign === 'left') x = Math.max(6, Math.min(x, OWR.view.w - tw - 6));
  else x = Math.min(OWR.view.w - 6, Math.max(x, tw + 6));
  y = OWR.clamp(y, 16, OWR.view.h - 16);
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,14,30,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || '#fff'; ctx.fillText(text, x, y);
};

// --- Terrain ------------------------------------------------------------------
OWR.drawTerrain = function drawTerrain(ctx) {
  const S = OWR.state, { w, h } = OWR.view;
  const x0 = S.cam.x - w / 2, y0 = S.cam.y - h / 2;
  const gx0 = Math.max(0, Math.floor(x0 / OWR.CELL)), gy0 = Math.max(0, Math.floor(y0 / OWR.CELL));
  const gx1 = Math.min(OWR.GRID_W - 1, gx0 + Math.ceil(w / OWR.CELL) + 1);
  const gy1 = Math.min(OWR.GRID_H - 1, gy0 + Math.ceil(h / OWR.CELL) + 1);
  ctx.fillStyle = '#155e7d'; ctx.fillRect(0, 0, w, h); // open sea
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const i = gy * OWR.GRID_W + gx;
      const elev = OWR.terrain.elev[i];
      const region = OWR.REGIONS[OWR.terrain.region[i]];
      const sx = gx * OWR.CELL - x0, sy = gy * OWR.CELL - y0;
      const v = OWR.hash2(gx * 3 + 1, gy * 3 + 7);
      if (elev < 0.34) {
        ctx.fillStyle = elev < 0.22 ? '#14607f' : region.water;
        ctx.fillRect(sx, sy, OWR.CELL + 1, OWR.CELL + 1);
        if (v > 0.45) { // sparkle / wave flecks, drifting with time
          ctx.fillStyle = 'rgba(255,255,255,0.38)';
          const ox = (v * 40 + S.time * 14) % 36;
          ctx.fillRect(sx + ox, sy + 8 + v * 22, 10, 2);
          ctx.fillRect(sx + ((ox + 19) % 36), sy + 26 - v * 14, 7, 2);
        }
        if (elev > 0.27) { // shore foam lapping the sand edge
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
          const foam = Math.sin(S.time * 2.2 + gx * 1.7 + gy) * 3;
          ctx.beginPath(); ctx.arc(sx + 20, sy + 20, 15 + foam, 0.4, 2.6); ctx.stroke();
        }
      } else {
        let base = v > 0.5 ? region.ground : region.ground2;
        if (elev < 0.40) base = '#e8d29a'; // sandy shore
        else if (elev > 1.12) base = '#4a3a3a'; // volcano rock
        else if (elev > 0.92) base = '#8d8577'; // high stone
        else if (region.id === 'sawah' && (gy % 3 === 0)) base = '#9be15d'; // terrace bands
        ctx.fillStyle = base;
        ctx.fillRect(sx, sy, OWR.CELL + 1, OWR.CELL + 1);
        if (elev >= 0.40) { // dense ground detail: tufts, flowers, terrace water
          const v2 = OWR.hash2(gx * 7 + 3, gy * 11 + 5);
          if (region.id === 'sawah' && gy % 3 === 1) { // flooded terrace mirror
            ctx.fillStyle = 'rgba(140,220,230,0.55)';
            ctx.fillRect(sx + 2, sy + 6, OWR.CELL - 4, 12);
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fillRect(sx + 6 + v * 18, sy + 10, 9, 2);
          }
          ctx.strokeStyle = 'rgba(20,80,40,0.34)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
          for (let i = 0; i < 2; i++) {
            const tx = sx + 6 + OWR.hash2(gx * 13 + i, gy * 17) * 28;
            const ty = sy + 12 + OWR.hash2(gx * 19, gy * 13 + i) * 24;
            const sway = Math.sin(S.time * 2 + tx * 0.05) * 2;
            ctx.beginPath(); ctx.moveTo(tx, ty);
            ctx.quadraticCurveTo(tx + sway, ty - 7, tx + sway * 1.6, ty - 12); ctx.stroke();
          }
          if (v > 0.74) { // flower patch
            const cols = ['#ff9ecb', '#ffd94d', '#ffffff', '#e88ac0'];
            for (let i = 0; i < 4; i++) {
              ctx.fillStyle = cols[(i + gx + gy) % 4];
              ctx.beginPath();
              ctx.arc(sx + 8 + OWR.hash2(gx + i * 31, gy) * 26,
                sy + 8 + OWR.hash2(gx, gy + i * 37) * 26, 2.6, 0, 6.29); ctx.fill();
            }
          }
          if (v2 > 0.9) { // pale stones / shell specks
            ctx.fillStyle = 'rgba(255,244,214,0.7)';
            ctx.beginPath(); ctx.arc(sx + v2 * 32, sy + (1 - v2) * 32, 3, 0, 6.29); ctx.fill();
          }
        }
        if (region.id === 'gunung' && elev > 0.8 && v > 0.8) { // lava cracks
          ctx.strokeStyle = '#ff7847'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(sx + 4, sy + v * 30);
          ctx.lineTo(sx + 20, sy + 18); ctx.lineTo(sx + 36, sy + (1 - v) * 30); ctx.stroke();
        }
        if (region.id === 'garam' && v > 0.78) { // salt crystals
          ctx.fillStyle = 'rgba(255,240,230,0.8)';
          ctx.beginPath(); ctx.moveTo(sx + 20, sy + 8); ctx.lineTo(sx + 27, sy + 26);
          ctx.lineTo(sx + 13, sy + 26); ctx.closePath(); ctx.fill();
        }
      }
    }
  }
  // Roads: the route network, drawn as a worn dirt path with edge stones.
  ctx.lineCap = 'round';
  for (const [a, b] of OWR.ROADS) {
    const A = OWR.ROAD_POINTS[a], B = OWR.ROAD_POINTS[b];
    const [ax, ay] = OWR.toScreen(A[0], A[1]), [bx, by] = OWR.toScreen(B[0], B[1]);
    if (Math.max(ax, bx) < -80 || Math.min(ax, bx) > w + 80 ||
        Math.max(ay, by) < -80 || Math.min(ay, by) > h + 80) continue;
    const mx = (ax + bx) / 2 + (B[1] - A[1]) * 0.06, my = (ay + by) / 2 - (B[0] - A[0]) * 0.06;
    ctx.strokeStyle = 'rgba(120,90,55,0.55)'; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    ctx.setLineDash([]);
    // Edge stones + lit lantern poles marching along every road.
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, u = 1 - t;
      const px = u * u * ax + 2 * u * t * mx + t * t * bx;
      const py = u * u * ay + 2 * u * t * my + t * t * by;
      if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;
      ctx.fillStyle = 'rgba(240,230,205,0.85)';
      ctx.beginPath(); ctx.arc(px - 17, py + 6, 3.2, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 17, py - 6, 3.2, 0, 6.29); ctx.fill();
      if (i % 2 === 0 && i > 0 && i < 14) {
        const side = i % 4 === 0 ? -26 : 26;
        ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(px + side, py); ctx.lineTo(px + side, py - 44); ctx.stroke();
        const flick = 0.8 + Math.sin(S.time * 5 + px * 0.1) * 0.2;
        ctx.fillStyle = `rgba(255,190,80,${0.32 * flick})`;
        ctx.beginPath(); ctx.arc(px + side, py - 50, 16, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ffb347';
        ctx.beginPath(); ctx.ellipse(px + side, py - 50, 6, 8, 0, 0, 6.29); ctx.fill();
      }
    }
  }
};

// --- Props, houses, shrines -----------------------------------------------------
OWR.drawTree = function drawTree(ctx, x, y, region, v) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 20, 7, 0, 0, 6.29); ctx.fill();
  if (region.id === 'bambu') {
    ctx.strokeStyle = '#2f9e5f'; ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 7, y);
      ctx.quadraticCurveTo(x + i * 9, y - 44, x + i * 13, y - 74 - Math.abs(i) * -6); ctx.stroke();
    }
    ctx.fillStyle = '#57c785';
    ctx.beginPath(); ctx.ellipse(x, y - 76, 30, 13, 0, 0, 6.29); ctx.fill();
  } else if (region.id === 'karang' || region.id === 'pasar') { // palm
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 34, x + 16, y - 58); ctx.stroke();
    ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + v;
      ctx.beginPath(); ctx.moveTo(x + 16, y - 58);
      ctx.quadraticCurveTo(x + 16 + Math.cos(a) * 26, y - 66 + Math.sin(a) * 10,
        x + 16 + Math.cos(a) * 42, y - 48 + Math.sin(a) * 16); ctx.stroke();
    }
  } else if (region.id === 'garam') { // dead tree / cactus
    ctx.strokeStyle = '#5f7d4f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x - 16, y - 26); ctx.lineTo(x - 16, y - 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 15, y - 34); ctx.lineTo(x + 15, y - 50); ctx.stroke();
  } else {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 5, y - 30, 10, 30);
    ctx.fillStyle = region.tree;
    ctx.beginPath(); ctx.arc(x, y - 52, 30 + v * 9, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 22, y - 38, 19, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 22, y - 40, 20, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x - 11, y - 64, 17, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y - 56, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.arc(x + 6, y - 34, 18, 0, 6.29); ctx.fill();
    if (v > 0.55) { // fruit / blossom dots
      ctx.fillStyle = v > 0.8 ? '#ffb347' : '#ff9ecb';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x - 20 + OWR.hash2(x + i * 7, y) * 40, y - 66 + OWR.hash2(x, y + i * 11) * 30, 3.4, 0, 6.29);
        ctx.fill();
      }
    }
  }
};
OWR.drawProps = function drawProps(ctx) {
  const S = OWR.state, { w, h } = OWR.view;
  const x0 = S.cam.x - w / 2, y0 = S.cam.y - h / 2;
  const gx0 = Math.floor(x0 / 62), gy0 = Math.floor(y0 / 62);
  for (let gy = gy0; gy < gy0 + h / 62 + 2; gy++) {
    for (let gx = gx0; gx < gx0 + w / 62 + 2; gx++) {
      const v = OWR.hash2(gx * 13 + 5, gy * 13 + 11);
      if (v > 0.52) continue;
      const x = gx * 62 + OWR.hash2(gx, gy) * 42 + 10;
      const y = gy * 62 + OWR.hash2(gy, gx) * 42 + 10;
      if (OWR.isWater(x, y) || OWR.onRoad(x, y)) continue;
      if (OWR.TOWNS.some((t) => OWR.dist(x, y, t.x, t.y) < 235)) continue;
      const [sx, sy] = OWR.toScreen(x, y);
      const region = OWR.regionAt(x, y);
      if (v < 0.30 && region.id !== 'gunung') OWR.drawTree(ctx, sx, sy, region, v * 3);
      else if (v < 0.30) { // obsidian spike
        ctx.fillStyle = '#2e2430';
        ctx.beginPath(); ctx.moveTo(sx - 13, sy); ctx.lineTo(sx, sy - 52 - v * 60); ctx.lineTo(sx + 13, sy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,120,71,0.55)';
        ctx.beginPath(); ctx.moveTo(sx, sy - 52 - v * 60); ctx.lineTo(sx + 13, sy); ctx.lineTo(sx + 3, sy); ctx.closePath(); ctx.fill();
      }
      else if (v < 0.46) { // flowering bush
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 4, 22, 6, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = region.tree;
        ctx.beginPath(); ctx.arc(sx - 12, sy - 10, 14, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 4, sy - 16, 17, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 16, sy - 8, 12, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ff9ecb';
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(sx - 18 + OWR.hash2(gx + i * 3, gy) * 38, sy - 24 + OWR.hash2(gx, gy + i * 5) * 18, 3, 0, 6.29);
          ctx.fill();
        }
      } else { // rock
        ctx.fillStyle = '#8d99ae';
        ctx.beginPath(); ctx.moveTo(sx - 16, sy); ctx.lineTo(sx - 6, sy - 20);
        ctx.lineTo(sx + 10, sy - 24); ctx.lineTo(sx + 18, sy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.moveTo(sx - 6, sy - 20); ctx.lineTo(sx + 10, sy - 24); ctx.lineTo(sx + 4, sy - 6); ctx.closePath(); ctx.fill();
      }
    }
  }
};
OWR.drawHouse = function drawHouse(ctx, house) {
  const [x, y] = OWR.toScreen(house.x, house.y);
  const w = house.w, h = house.h;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + h / 2, w * 0.62, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = house.stall ? '#f2e2c4' : '#f7ead2';
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  // Steep archipelago roof.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 10, y - h / 2 + 4); ctx.lineTo(x, y - h / 2 - 30);
  ctx.lineTo(x + w / 2 + 10, y - h / 2 + 4); ctx.lineTo(x + w / 2 - 4, y - h / 2 + 12);
  ctx.lineTo(x - w / 2 + 4, y - h / 2 + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(x, y - h / 2 - 30); ctx.lineTo(x + w / 2 + 10, y - h / 2 + 4);
  ctx.lineTo(x + w / 2 - 4, y - h / 2 + 12); ctx.lineTo(x, y - h / 2 + 12); ctx.closePath(); ctx.fill();
  if (house.stall) { // striped market awning + goods
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#fff3d6' : house.roof;
      ctx.fillRect(x - w / 2 + i * (w / 5), y + h / 2 - 16, w / 5, 14);
    }
    const goods = ['#e25822', '#7ec850', '#ffd94d', '#e88ac0'];
    goods.forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.arc(x - w / 3 + i * (w / 4.5), y + h / 2 - 2, 6, 0, 6.29); ctx.fill();
    });
  } else {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 8, y + h / 2 - 26, 16, 26);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(x - w / 2 + 8, y - 6, 12, 12); ctx.fillRect(x + w / 2 - 20, y - 6, 12, 12);
  }
  // Crates, barrels, a little fence and garden flowers by every house.
  ctx.fillStyle = '#a97d52'; ctx.fillRect(x - w / 2 - 16, y + h / 2 - 18, 15, 15);
  ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x - w / 2 - 16, y + h / 2 - 18, 15, 15);
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 16, y + h / 2 - 18);
  ctx.lineTo(x - w / 2 - 1, y + h / 2 - 3); ctx.stroke();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(x + w / 2 + 12, y + h / 2 - 9, 9, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5b4632';
  ctx.beginPath(); ctx.ellipse(x + w / 2 + 12, y + h / 2 - 9, 9, 11, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const fx = x - w / 2 + 4 + i * (w / 3.4);
    ctx.beginPath(); ctx.moveTo(fx, y + h / 2 + 14); ctx.lineTo(fx, y + h / 2 + 2); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x - w / 2, y + h / 2 + 8); ctx.lineTo(x + w / 2, y + h / 2 + 8); ctx.stroke();
  const gcols = ['#ff9ecb', '#ffd94d', '#e63946', '#ffffff'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = gcols[(i + ((house.seed * 10) | 0)) % 4];
    ctx.beginPath(); ctx.arc(x - w / 2 + 8 + i * (w / 4.6), y + h / 2 + 18, 3.4, 0, 6.29); ctx.fill();
  }
  // A lit paper lantern by every door.
  const flick = 0.75 + Math.sin(OWR.state.time * 5 + house.seed * 20) * 0.25;
  ctx.fillStyle = `rgba(255,190,80,${0.35 * flick})`;
  ctx.beginPath(); ctx.arc(x + w / 2 - 2, y + h / 2 - 18, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.ellipse(x + w / 2 - 2, y + h / 2 - 18, 6, 8, 0, 0, 6.29); ctx.fill();
};
OWR.drawShrine = function drawShrine(ctx, s) {
  const [x, y] = OWR.toScreen(s.x, s.y);
  const S = OWR.state;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 30, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8d99ae'; ctx.fillRect(x - 24, y - 6, 48, 12);
  ctx.fillStyle = '#6e7a8c'; ctx.fillRect(x - 17, y - 16, 34, 10);
  ctx.fillStyle = '#5b4632'; ctx.fillRect(x - 4, y - 74, 8, 60);
  ctx.fillStyle = '#b23a48';
  ctx.beginPath(); ctx.moveTo(x - 30, y - 74); ctx.lineTo(x, y - 98); ctx.lineTo(x + 30, y - 74); ctx.closePath(); ctx.fill();
  if (s.lit) {
    const flick = 0.8 + Math.sin(S.time * 6 + s.id) * 0.2;
    const grad = ctx.createRadialGradient(x, y - 56, 4, x, y - 56, 74 * flick);
    grad.addColorStop(0, 'rgba(255,205,90,0.75)');
    grad.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - 56, 74 * flick, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(x, y - 56, 13, 17, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b23a48'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y - 56, 13, 17, 0, 0, 6.29); ctx.stroke();
  } else {
    ctx.fillStyle = '#3c4657';
    ctx.beginPath(); ctx.ellipse(x, y - 56, 13, 17, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#9fd8e8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y - 56, 13, 17, 0, 0, 6.29); ctx.stroke();
    const pulse = 1 + Math.sin(S.time * 3 + s.id) * 0.15;
    OWR.label(ctx, '🏮', x, y - 118 * pulse, 22);
  }
};
OWR.drawNode = function drawNode(ctx, n) {
  if (n.respawn > 0) return;
  const [x, y] = OWR.toScreen(n.x, n.y);
  const res = OWR.RESOURCES.find((r) => r.id === n.kind);
  const bob = Math.sin(OWR.state.time * 2.4 + n.id) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 5, 0, 0, 6.29); ctx.fill();
  if (n.kind === 'ikan' || n.kind === 'kerang') {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 4, 20 + bob * 2, 7, 0, 0, 6.29); ctx.stroke();
  } else {
    ctx.fillStyle = n.kind === 'bara' ? '#ff7847' : '#2f7d32';
    ctx.beginPath(); ctx.arc(x, y + 2, 13, 0, 6.29); ctx.fill();
  }
  OWR.label(ctx, res.icon, x, y - 12 + bob, 20);
};
OWR.drawLandmark = function drawLandmark(ctx, lm) {
  const [x, y] = OWR.toScreen(lm.x, lm.y);
  const S = OWR.state;
  ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 74); ctx.stroke();
  const wave = Math.sin(S.time * 4 + lm.id) * 5;
  ctx.fillStyle = lm.found ? '#ffd94d' : '#2a9d8f';
  ctx.beginPath(); ctx.moveTo(x, y - 74); ctx.lineTo(x + 44, y - 64 + wave);
  ctx.lineTo(x, y - 50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7ead2'; ctx.fillRect(x - 20, y - 8, 40, 10);
  if (OWR.dist(S.player.x, S.player.y, lm.x, lm.y) < 255) {
    OWR.label(ctx, `${lm.found ? '★' : '☆'} ${lm.name}`, x, y - 96, 14, lm.found ? '#ffe066' : '#cfe8ff');
  }
};

// --- People and foes --------------------------------------------------------------
OWR.drawPerson = function drawPerson(ctx, x, y, opts) {
  const t = OWR.state.time;
  const bob = opts.moving ? Math.abs(Math.sin(t * 9 + (opts.phase || 0))) * 4 : Math.sin(t * 2 + (opts.phase || 0)) * 1.2;
  const s = opts.scale || 1;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 17 * s, 6 * s, 0, 0, 6.29); ctx.fill();
  const legSwing = opts.moving ? Math.sin(t * 9 + (opts.phase || 0)) * 9 : 0;
  ctx.strokeStyle = '#3c4657'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 16 * s - bob); ctx.lineTo(x - 5 * s + legSwing * s, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5 * s, y - 16 * s - bob); ctx.lineTo(x + 5 * s - legSwing * s, y); ctx.stroke();
  ctx.fillStyle = opts.shirt; // body
  rr(ctx, x - 12 * s, y - 42 * s - bob, 24 * s, 28 * s, 8 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, x - 12 * s, y - 42 * s - bob, 24 * s, 9 * s, 8 * s); ctx.fill();
  ctx.strokeStyle = opts.shirt; ctx.lineWidth = 6 * s; // arms
  ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 38 * s - bob);
  ctx.lineTo(x - 17 * s, y - 20 * s - bob + legSwing * 0.5 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11 * s, y - 38 * s - bob);
  ctx.lineTo(x + 17 * s, y - 20 * s - bob - legSwing * 0.5 * s); ctx.stroke();
  ctx.fillStyle = '#e8b08a'; // head
  ctx.beginPath(); ctx.arc(x, y - 52 * s - bob, 11 * s, 0, 6.29); ctx.fill();
  if (opts.hat !== false) { // caping straw hat
    ctx.fillStyle = opts.hatColor || '#e8d29a';
    ctx.beginPath(); ctx.ellipse(x, y - 60 * s - bob, 19 * s, 6 * s, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 61 * s - bob, 10 * s, Math.PI, 0); ctx.fill();
  }
  if (opts.scarf) {
    ctx.fillStyle = opts.scarf;
    ctx.fillRect(x - 10 * s, y - 46 * s - bob, 20 * s, 6 * s);
    const flap = Math.sin(t * 6) * 4 * s;
    ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 42 * s - bob);
    ctx.lineTo(x - 22 * s, y - 30 * s - bob + flap); ctx.lineTo(x - 6 * s, y - 32 * s - bob);
    ctx.closePath(); ctx.fill();
  }
};
OWR.drawPlayer = function drawPlayer(ctx) {
  const S = OWR.state, P = S.player;
  const [x, y] = OWR.toScreen(P.x, P.y);
  const moving = Math.hypot(P.vx, P.vy) > 24;
  if (P.mount === 'dragon' && OWR.drawDragon) {
    OWR.drawDragon(ctx, x, y);
  } else if (P.mount === 'boat') {
    // Sailboat: hull, mast, striped sail, wake.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 12, 52, 14, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.moveTo(x - 46, y + 2); ctx.lineTo(x + 46, y + 2);
    ctx.lineTo(x + 30, y + 20); ctx.lineTo(x - 30, y + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b23a48'; ctx.fillRect(x - 46, y - 4, 92, 7);
    ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 92); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.moveTo(x + 3, y - 90); ctx.lineTo(x + 3, y - 14);
    ctx.quadraticCurveTo(x + 52, y - 48, x + 3, y - 90); ctx.fill();
    ctx.fillStyle = '#e07a3f';
    ctx.beginPath(); ctx.moveTo(x - 3, y - 84); ctx.lineTo(x - 3, y - 16);
    ctx.quadraticCurveTo(x - 38, y - 46, x - 3, y - 84); ctx.fill();
    OWR.drawPerson(ctx, x - 14, y - 2, { shirt: '#0f766e', scarf: '#e63946', moving: false, scale: 1.15 });
    OWR.label(ctx, '⛵ SAILBOAT — rivers & sea open', x, y - 118, 13, '#cfe8ff');
  } else if (P.mount === 'buffalo') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + 10, 46, 11, 0, 0, 6.29); ctx.fill();
    const gallop = moving ? Math.sin(S.time * 10) * 4 : 0;
    ctx.fillStyle = '#5b4a42';
    ctx.beginPath(); ctx.ellipse(x, y - 22 + gallop * 0.4, 44, 24, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 46, y - 30 + gallop * 0.4, 19, 15, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + 50, y - 44 + gallop * 0.4, 17, 3.4, 5.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 50, y - 44 + gallop * 0.4, 17, -0.5, 1.2); ctx.stroke();
    ctx.strokeStyle = '#4a3a34'; ctx.lineWidth = 8;
    for (const dx of [-30, -16, 24, 36]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y - 8);
      ctx.lineTo(x + dx + (moving ? Math.sin(S.time * 10 + dx) * 10 : 0), y + 12); ctx.stroke();
    }
    ctx.fillStyle = '#b23a48'; ctx.fillRect(x - 18, y - 48 + gallop * 0.4, 36, 10);
    OWR.drawPerson(ctx, x, y - 34 + gallop * 0.4, { shirt: '#0f766e', scarf: '#e63946', moving: false, scale: 1.25 });
    OWR.label(ctx, '🐃 SI BANTENG THE BUFFALO', x, y - 122, 13, '#ffe9b0');
  } else {
    if (P.gliding) {
      ctx.fillStyle = '#e07a3f';
      ctx.beginPath(); ctx.moveTo(x - 62, y - 66); ctx.quadraticCurveTo(x, y - 96, x + 62, y - 66);
      ctx.quadraticCurveTo(x, y - 80, x - 62, y - 66); ctx.fill();
      OWR.label(ctx, '🪁 BAMBOO GLIDER', x, y - 118, 13, '#ffe9b0');
    }
    if (P.dodgeT > 0) { // roll trail
      ctx.fillStyle = 'rgba(159,216,232,0.35)';
      ctx.beginPath(); ctx.arc(x, y - 26, 26, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,217,77,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -S.time * 26;
    ctx.beginPath(); ctx.ellipse(x, y + 6, 34, 12, 0, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
    OWR.drawPerson(ctx, x, y, { shirt: '#0f766e', scarf: '#e63946', moving, scale: 1.78 });
    OWR.label(ctx, '🏮 YOU · Lantern Keeper', x, y + 34, 14, '#ffe9b0');
    // Hand lantern: the hero carries the dawn with them.
    const lx = x + 34, ly = y - 38 + Math.sin(S.time * 3) * 3;
    const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
    grad.addColorStop(0, 'rgba(255,205,90,0.8)'); grad.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, 46, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(lx, ly, 9, 12, 0, 0, 6.29); ctx.fill();
    // Keris swing arc toward the mouse.
    if (P.swingT > 0) {
      ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y - 30, 56, P.face - 1.1, P.face + 0.4); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y - 30, 66, P.face - 0.8, P.face + 0.2); ctx.stroke();
    }
  }
  if (P.hurtT > 0.3) {
    ctx.strokeStyle = 'rgba(255,80,80,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 30, 34, 0, 6.29); ctx.stroke();
  }
};
OWR.drawEnemy = function drawEnemy(ctx, e) {
  const S = OWR.state, P = S.player;
  const [x, y] = OWR.toScreen(e.x, e.y);
  const boss = !!e.boss;
  const s = boss ? 2.9 : e.guardian ? 2.2 : 1.55;
  const bob = Math.sin(e.t * 6) * 3 * s;
  const flash = e.hurtT > 0.08;
  const col = flash ? '#ffffff' : e.def.color;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 5, 22 * s, 7 * s, 0, 0, 6.29); ctx.fill();
  if (e.state === 'windup') { // telegraph: named threat, about to strike
    ctx.strokeStyle = 'rgba(255,70,70,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(x, y - 26 * s, 44 * s, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
    OWR.label(ctx, '⚠ CHARGING — DODGE SIDEWAYS (SPACE)!', x, y - 92 * s, boss ? 17 : 13, '#ff9d9d');
  }
  const kind = e.kind;
  ctx.fillStyle = col;
  if (kind === 'crab' || (boss && e.boss.id === 'kepiting')) {
    ctx.beginPath(); ctx.ellipse(x, y - 16 * s + bob * 0.3, 30 * s, 19 * s, 0, 0, 6.29); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(x + side * 40 * s, y - 34 * s + bob, 15 * s, 0, 6.29); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 5 * s;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + side * 24 * s, y - 8 * s);
        ctx.lineTo(x + side * (40 + i * 6) * s, y + 4 * s); ctx.stroke();
      }
    }
    ctx.fillStyle = '#1c2438';
    ctx.beginPath(); ctx.arc(x - 9 * s, y - 34 * s, 4 * s, 0, 6.29); ctx.arc(x + 9 * s, y - 34 * s, 4 * s, 0, 6.29); ctx.fill();
  } else if (e.def.behavior === 'fly' || kind === 'spirit' || kind === 'wisp') {
    const flap = Math.sin(e.t * 14) * 16 * s;
    ctx.beginPath(); ctx.ellipse(x, y - 40 * s + bob, 17 * s, 14 * s, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 44 * s + bob);
    ctx.lineTo(x - 44 * s, y - 58 * s - flap); ctx.lineTo(x - 16 * s, y - 30 * s + bob); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 44 * s + bob);
    ctx.lineTo(x + 44 * s, y - 58 * s - flap); ctx.lineTo(x + 16 * s, y - 30 * s + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2438';
    ctx.beginPath(); ctx.arc(x - 6 * s, y - 42 * s + bob, 3 * s, 0, 6.29); ctx.arc(x + 6 * s, y - 42 * s + bob, 3 * s, 0, 6.29); ctx.fill();
  } else if (kind === 'golem' || (boss && e.boss.id === 'senja')) {
    if (boss) { // dark silhouette, flame crown and glowing core: reads at a glance
      ctx.fillStyle = 'rgba(255,120,71,0.30)';
      ctx.beginPath(); ctx.arc(x, y - 52 * s, 62 * s, 0, 6.29); ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#2e2430';
    }
    if (boss) {
      ctx.beginPath(); ctx.ellipse(x, y - 36 * s + bob * 0.3, 30 * s, 30 * s, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 36 * s, y - 30 * s, 11 * s, 24 * s, 0.35, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 36 * s, y - 30 * s, 11 * s, 24 * s, -0.35, 0, 6.29); ctx.fill();
    } else {
      ctx.fillRect(x - 24 * s, y - 62 * s + bob * 0.3, 48 * s, 52 * s);
    }
    if (boss) {
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y - 36 * s + bob * 0.3, 30 * s, 30 * s, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = '#ff7847'; ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 14 * s, y - 58 * s);
        ctx.lineTo(x + i * 14 * s + 7 * s, y - 34 * s); ctx.lineTo(x + i * 14 * s - 4 * s, y - 14 * s); ctx.stroke();
      }
    }
    ctx.fillRect(x - 15 * s, y - 88 * s + bob * 0.3, 30 * s, 28 * s);
    ctx.fillRect(x - 42 * s, y - 58 * s + bob * 0.3, 16 * s, 44 * s);
    ctx.fillRect(x + 26 * s, y - 58 * s + bob * 0.3, 16 * s, 44 * s);
    ctx.fillStyle = boss ? '#ffd94d' : '#ff7847';
    ctx.beginPath(); ctx.arc(x, y - 40 * s, 8 * s, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(x - 10 * s, y - 78 * s, 6 * s, 6 * s); ctx.fillRect(x + 5 * s, y - 78 * s, 6 * s, 6 * s);
    if (boss) { // crown of flame
      ctx.fillStyle = '#ff7847';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 12 * s - 6 * s, y - 88 * s);
        ctx.lineTo(x + i * 12 * s, y - (112 + Math.sin(e.t * 8 + i) * 8) * s);
        ctx.lineTo(x + i * 12 * s + 6 * s, y - 88 * s); ctx.closePath(); ctx.fill();
      }
    }
  } else if (kind === 'shadow' || kind === 'leech' || (boss && e.boss.id === 'wayang')) {
    ctx.beginPath(); ctx.ellipse(x, y - 34 * s + bob, 20 * s, 32 * s, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + side * 16 * s, y - 44 * s + bob);
      ctx.quadraticCurveTo(x + side * 44 * s, y - 60 * s + Math.sin(e.t * 5 + side) * 10 * s,
        x + side * 52 * s, y - 24 * s); ctx.stroke();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x - 7 * s, y - 48 * s + bob, 3.4 * s, 0, 6.29);
    ctx.arc(x + 7 * s, y - 48 * s + bob, 3.4 * s, 0, 6.29); ctx.fill();
    if (boss) OWR.label(ctx, '🎭', x, y - 96 * s, 30);
  } else { // four-legged beasts and humanoid raiders
    const humanoid = ['thief', 'pirate', 'raider', 'imp', 'monkey'].includes(kind);
    if (humanoid) {
      OWR.drawPerson(ctx, x, y, { shirt: col, moving: true, phase: e.t, hatColor: '#3c4657', scale: s });
      ctx.strokeStyle = '#e8e3d5'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(x + 18 * s, y - 34 * s); ctx.lineTo(x + 34 * s, y - 52 * s); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(x, y - 22 * s + bob * 0.4, 30 * s, 18 * s, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 30 * s, y - 32 * s + bob * 0.4, 14 * s, 12 * s, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
      for (const dx of [-20, -8, 14, 24]) {
        ctx.beginPath(); ctx.moveTo(x + dx * s, y - 10 * s);
        ctx.lineTo(x + dx * s + Math.sin(e.t * 9 + dx) * 6 * s, y + 3 * s); ctx.stroke();
      }
      if (kind === 'tiger' || (boss && e.boss.id === 'harimau')) {
        ctx.strokeStyle = '#1c2438'; ctx.lineWidth = 4 * s;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(x + i * 12 * s, y - 38 * s); ctx.lineTo(x + i * 12 * s + 6 * s, y - 14 * s); ctx.stroke();
        }
      }
      if (kind === 'boar' || kind === 'croc' || (boss && e.boss.id === 'buaya')) {
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath(); ctx.moveTo(x + 40 * s, y - 26 * s); ctx.lineTo(x + 52 * s, y - 34 * s);
        ctx.lineTo(x + 44 * s, y - 20 * s); ctx.closePath(); ctx.fill();
      }
      if (kind === 'scorpion') {
        ctx.strokeStyle = col; ctx.lineWidth = 7 * s;
        ctx.beginPath(); ctx.moveTo(x - 28 * s, y - 26 * s);
        ctx.quadraticCurveTo(x - 52 * s, y - 60 * s, x - 30 * s, y - 72 * s); ctx.stroke();
        ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x - 30 * s, y - 74 * s, 6 * s, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#1c2438';
      ctx.beginPath(); ctx.arc(x + 34 * s, y - 36 * s, 3 * s, 0, 6.29); ctx.fill();
    }
  }
  // Name + health for anything close or hurt; bosses always named.
  const d = OWR.dist(P.x, P.y, e.x, e.y);
  if (boss) { // callout under the boss: phase + counter, bar lives in the HUD
    OWR.label(ctx, `☠ PHASE ${e.phase}/3 · ${Math.round(d / 10)} m · counter: Dawn Burst (F) + dodge the charge`,
      x, y + 66, 16, '#ffb347');
  } else if (d < 520 || e.hp < e.maxHp) {
    const nameY = y - 84 * s - 14;
    const counters = { charge: 'dodge sideways', spit: 'close the gap', fly: 'bow (K) grounds it',
      ambush: 'strike first', split: 'burst it down', tank: 'Dawnlight weakens it', chase: 'keris combo' };
    OWR.label(ctx, e.guardian ? `⚠ ${e.guardian.name.split(',')[0]} · SHRINE GUARDIAN` : e.def.name,
      x, nameY, e.guardian ? 16.5 : 14.5, e.guardian ? '#ffb347' : '#ffd9d9');
    const bw = e.guardian ? 150 : 84;
    ctx.fillStyle = 'rgba(10,14,30,0.75)'; ctx.fillRect(x - bw / 2, nameY + 11, bw, 7);
    ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#e63946' : '#ff7847';
    ctx.fillRect(x - bw / 2 + 1, nameY + 12, (bw - 2) * Math.max(0, e.hp / e.maxHp), 5);
    if (d < 380) {
      OWR.label(ctx, `${Math.round(d / 10)} m · ${OWR.inDawnlight(e.x, e.y) ? 'in Dawnlight: weakened' : 'in darkness: stronger'} · counter: ${counters[e.def.behavior] || 'keris'}`,
        x, nameY + 30, 12.5, '#cfe8ff');
    }
  }
};

// --- Whole frame ------------------------------------------------------------------
OWR.drawWorld = function drawWorld(ctx) {
  const S = OWR.state, { w, h } = OWR.view;
  ctx.save();
  if (S.cam.shake > 0) {
    ctx.translate((Math.random() - 0.5) * S.cam.shake, (Math.random() - 0.5) * S.cam.shake);
  }
  OWR.drawTerrain(ctx);
  OWR.drawProps(ctx);
  // Ambient market boats on the river and coast.
  for (const b of OWR.boats) {
    const t = (b.t + S.time * b.speed) % 1;
    const x = OWR.lerp(950, 2200, t) + (b.lane - 1) * 46;
    const y = OWR.lerp(2650, 1150, t) + Math.sin(t * 20) * 30;
    if (!OWR.onScreen(x, y, 120)) continue;
    const [sx, sy] = OWR.toScreen(x, y);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.moveTo(sx - 30, sy); ctx.lineTo(sx + 30, sy);
    ctx.lineTo(sx + 18, sy + 13); ctx.lineTo(sx - 18, sy + 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = b.hue;
    ctx.beginPath(); ctx.moveTo(sx, sy - 52); ctx.lineTo(sx, sy - 4);
    ctx.quadraticCurveTo(sx + 30, sy - 26, sx, sy - 52); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(sx - 24, sy - 10, 4, 0, 6.29); ctx.fill();
  }
  // Festival lantern strings strung across every settlement centre.
  for (const t of OWR.TOWNS) {
    if (!OWR.onScreen(t.x, t.y, 420)) continue;
    const cols = ['#ffb347', '#e63946', '#2a9d8f', '#ffd94d', '#e88ac0'];
    for (let ring = 0; ring < 2; ring++) {
      const rad = 150 + ring * 110;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28 + ring * 0.22;
        const lx = t.x + Math.cos(a) * rad, ly = t.y + Math.sin(a) * rad * 0.78 - 66;
        const [sx2, sy2] = OWR.toScreen(lx, ly);
        const sway = Math.sin(S.time * 2 + i * 1.3 + ring) * 3;
        ctx.strokeStyle = 'rgba(60,44,28,0.65)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx2, sy2 - 26); ctx.lineTo(sx2 + sway, sy2 - 8); ctx.stroke();
        ctx.fillStyle = cols[(i + ring * 2) % cols.length];
        ctx.beginPath(); ctx.ellipse(sx2 + sway, sy2, 8, 11, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,200,0.9)';
        ctx.beginPath(); ctx.ellipse(sx2 + sway, sy2, 3.6, 5.4, 0, 0, 6.29); ctx.fill();
      }
    }
  }
  if (OWR.drawSkyLanterns) OWR.drawSkyLanterns(ctx); // under rings + actor labels
  if (OWR.drawWindRings) OWR.drawWindRings(ctx);
  if (OWR.drawCaches) OWR.drawCaches(ctx); // red-X treasure mounds under actors
  // Y-sorted actors and structures.
  const drawables = [];
  for (const house of OWR.houses) if (OWR.onScreen(house.x, house.y, 140)) drawables.push([house.y, () => OWR.drawHouse(ctx, house)]);
  for (const s of OWR.shrines) if (OWR.onScreen(s.x, s.y, 160)) drawables.push([s.y, () => OWR.drawShrine(ctx, s)]);
  for (const n of OWR.nodes) if (OWR.onScreen(n.x, n.y, 80)) drawables.push([n.y, () => OWR.drawNode(ctx, n)]);
  for (const lm of OWR.LANDMARKS) if (OWR.onScreen(lm.x, lm.y, 160)) drawables.push([lm.y, () => OWR.drawLandmark(ctx, lm)]);
  for (const npc of OWR.NPCS) {
    if (!OWR.onScreen(npc.x, npc.y, 120)) continue;
    drawables.push([npc.y, () => {
      const [x, y] = OWR.toScreen(npc.x, npc.y);
      OWR.drawPerson(ctx, x, y, { shirt: npc.shirt, moving: npc.moving, phase: npc.phase, scale: 1.42 });
      const quest = OWR.SIDE_QUESTS.some((q) => q.giver === npc.id && !S.side[q.id]);
      const nd = OWR.dist(S.player.x, S.player.y, npc.x, npc.y);
      if (nd < 260 || (quest && nd < 430)) {
        OWR.label(ctx, `${quest ? '❗ ' : ''}${npc.name}`, x, y - 112, 13.5, quest ? '#ffe066' : '#ffffff');
        if (nd < 185) OWR.label(ctx, npc.role, x, y - 95, 11.5, '#cfe8ff');
      }
    }]);
  }
  for (const e of S.enemies) if (OWR.onScreen(e.x, e.y, 220)) drawables.push([e.y, () => OWR.drawEnemy(ctx, e)]);
  if (OWR.drawPet) drawables.push([S.pet.y, () => OWR.drawPet(ctx)]);
  drawables.push([S.player.y + 1, () => OWR.drawPlayer(ctx)]);
  drawables.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
  // Birds overhead.
  ctx.strokeStyle = 'rgba(20,28,48,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const b of OWR.birds) {
    if (!OWR.onScreen(b.x, b.y, 60)) continue;
    const [x, y] = OWR.toScreen(b.x, b.y);
    const flap = Math.sin(S.time * 9 + b.x) * 6;
    ctx.beginPath(); ctx.moveTo(x - 11, y - flap); ctx.quadraticCurveTo(x, y + 3, x + 11, y - flap); ctx.stroke();
  }
  // Projectiles, particles, floaters.
  for (const p of S.projectiles) {
    const [x, y] = OWR.toScreen(p.x, p.y);
    if (p.from === 'player') {
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - p.vx * 0.03, y - p.vy * 0.03); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = p.color || '#ff7847';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,217,77,0.7)';
      ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.29); ctx.fill();
    }
  }
  for (const p of S.particles) {
    const [x, y] = OWR.toScreen(p.x, p.y);
    ctx.globalAlpha = Math.min(1, p.t * 1.6);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (S.burstFx) {
    const [x, y] = OWR.toScreen(S.burstFx.x, S.burstFx.y);
    const t = 1 - S.burstFx.t / 0.55;
    ctx.strokeStyle = `rgba(255,217,77,${1 - t})`; ctx.lineWidth = 12 * (1 - t) + 2;
    ctx.beginPath(); ctx.arc(x, y - 20, S.burstFx.radius * t, 0, 6.29); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,80,${0.24 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(x, y - 20, S.burstFx.radius * t, 0, 6.29); ctx.fill();
  }
  for (const f of S.floaters) {
    const [x, y] = OWR.toScreen(f.x, f.y);
    ctx.globalAlpha = Math.min(1, f.t * 1.8);
    OWR.label(ctx, f.text, x, y - (1.1 - f.t) * 42, f.big ? 20 : 15, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  OWR.drawNightAndWeather(ctx);
};

OWR.drawNightAndWeather = function drawNightAndWeather(ctx) {
  const S = OWR.state, { w, h } = OWR.view;
  const dark = OWR.darkness();
  if (dark > 0.02) {
    if (!OWR.darkCanvas) OWR.darkCanvas = document.createElement('canvas');
    const dc = OWR.darkCanvas;
    if (dc.width !== w || dc.height !== h) { dc.width = w; dc.height = h; }
    const d = dc.getContext('2d');
    d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(9,12,44,${dark * 0.78})`;
    d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r, a) => {
      const [sx, sy] = OWR.toScreen(x, y);
      if (sx < -r || sy < -r || sx > w + r || sy > h + r) return;
      const g = d.createRadialGradient(sx, sy, 4, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.beginPath(); d.arc(sx, sy, r, 0, 6.29); d.fill();
    };
    cut(S.player.x, S.player.y - 24, S.gear.lentera ? 330 : 250, 0.96);
    for (const s of OWR.shrines) if (s.lit) cut(s.x, s.y - 50, 300 + OWR.dawnline() * 220, 0.92);
    for (const t of OWR.TOWNS) cut(t.x, t.y, 330, 0.55);
    if (S.boss && !S.boss.dead) cut(S.boss.x, S.boss.y - 40, 340, 0.9);
    d.globalCompositeOperation = 'source-over';
    ctx.drawImage(dc, 0, 0);
    // Fireflies in the dark.
    ctx.fillStyle = 'rgba(255,230,140,0.9)';
    for (let i = 0; i < 34; i++) {
      const fx = (OWR.hash2(i, 7) * w + Math.sin(S.time * 0.7 + i * 2) * 34 + w) % w;
      const fy = (OWR.hash2(i, 13) * h + Math.cos(S.time * 0.9 + i) * 24 + h) % h;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(S.time * 2 + i * 1.7));
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const weather = S.weather.id;
  if (weather === 'rain' || weather === 'storm') {
    ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (OWR.hash2(i, 31) * (w + 200) + S.time * 260) % (w + 200) - 100;
      const y = (OWR.hash2(i, 47) * h + S.time * 720) % h;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
    if (weather === 'storm' && Math.sin(S.time * 0.9) > 0.985) {
      ctx.fillStyle = 'rgba(255,255,240,0.35)'; ctx.fillRect(0, 0, w, h);
    }
  } else if (weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const y = (i / 7) * h + Math.sin(S.time * 0.24 + i * 2) * 26;
      const g = ctx.createLinearGradient(0, y - 60, 0, y + 60);
      g.addColorStop(0, 'rgba(220,235,245,0)');
      g.addColorStop(0.5, 'rgba(220,235,245,0.34)');
      g.addColorStop(1, 'rgba(220,235,245,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 60, w, 120);
    }
  } else if (weather === 'embers' || weather === 'petals') {
    ctx.fillStyle = weather === 'embers' ? '#ffb347' : '#ffb7d5';
    for (let i = 0; i < 70; i++) {
      const x = (OWR.hash2(i, 61) * w + Math.sin(S.time + i) * 44 + S.time * 26) % w;
      const y = (OWR.hash2(i, 71) * h + S.time * (weather === 'embers' ? -34 : 44)) % h;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(S.time * 3 + i);
      ctx.beginPath(); ctx.arc(x, (y + h) % h, weather === 'embers' ? 2.4 : 3.6, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Warm vignette so the frame always reads as a place, not a grid.
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,10,30,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
};
