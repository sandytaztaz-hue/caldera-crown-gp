// Caldera Crown GP — menu screens: title with save slots, the cup route
// map, the between-race upgrade shop, results with grade and points graph,
// and the champion's podium. Each returns its clickable buttons for main.js.

import { RACERS, ITEMS, UPGRADES, TRACKS, CUP_ROUTE, CUP_POINTS, ordinal, seededRandom } from './data.js';
import { drawKart, drawEmberCrown, drawItemGlyph, drawShellCoin, drawSparkle, shade } from './art.js';
import { VIEW_W, VIEW_H } from './render.js';

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(ctx, value, x, y, size, colour, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillStyle = 'rgba(10,10,24,0.5)';
  ctx.fillText(value, x + 2, y + 2);
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function button(ctx, buttons, id, x, y, w, h, label, hover, colour) {
  const hot = hover === id;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, hot ? '#ffe98c' : (colour || '#ffb400'));
  grad.addColorStop(1, hot ? '#ffb400' : shade(colour || '#ffb400', 0.72));
  roundRect(ctx, x, y, w, h, 12, grad, 'rgba(60,35,0,0.8)');
  text(ctx, label, x + w / 2, y + h / 2 + 7, 18, '#3a2200', 'center');
  buttons.push({ id, x, y, w, h });
}

function islandSky(ctx, time, warm) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (warm) {
    sky.addColorStop(0, '#2e6fd8'); sky.addColorStop(0.55, '#7ec8f7'); sky.addColorStop(1, '#ffe9b8');
  } else {
    sky.addColorStop(0, '#141433'); sky.addColorStop(0.6, '#2e2a5e'); sky.addColorStop(1, '#6e3a7d');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sea with glitter
  ctx.fillStyle = warm ? '#2e9ec9' : '#1d2a5e';
  ctx.fillRect(0, VIEW_H - 92, VIEW_W, 92);
  const glitter = seededRandom(11);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 60; i++) {
    const gx = (glitter() * VIEW_W + time * 14) % VIEW_W;
    ctx.fillRect(gx, VIEW_H - 88 + glitter() * 80, 16 + glitter() * 22, 2);
  }
  // volcano island silhouette
  ctx.fillStyle = warm ? '#6e4a5e' : '#241f4a';
  ctx.beginPath();
  ctx.moveTo(-60, VIEW_H - 92);
  ctx.lineTo(210, VIEW_H - 300);
  ctx.lineTo(300, VIEW_H - 300);
  ctx.lineTo(560, VIEW_H - 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a2e';
  ctx.beginPath(); ctx.ellipse(255, VIEW_H - 301, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const rise = (time * 0.12 + i / 5) % 1;
    ctx.fillStyle = 'rgba(245,243,250,' + (0.55 - rise * 0.45) + ')';
    ctx.beginPath();
    ctx.ellipse(255 + rise * 80, VIEW_H - 318 - rise * 90, 20 + rise * 42, 12 + rise * 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // beach foreground
  ctx.fillStyle = warm ? '#f2d492' : '#3a3358';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.quadraticCurveTo(VIEW_W * 0.4, VIEW_H - 74, VIEW_W, VIEW_H - 40);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------- title
export function drawTitleScreen(ctx, view) {
  const buttons = [];
  const time = view.time;
  islandSky(ctx, time, true);

  // palm silhouettes framing the shot
  for (const [px, flip] of [[46, 1], [VIEW_W - 40, -1]]) {
    ctx.save();
    ctx.translate(px, VIEW_H - 30);
    ctx.scale(flip, 1);
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(26, -150, 66, -252); ctx.stroke();
    ctx.strokeStyle = '#1d7a44';
    ctx.lineWidth = 8;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.05 + i * 0.15);
      ctx.beginPath();
      ctx.moveTo(66, -252);
      ctx.quadraticCurveTo(66 + Math.cos(a) * 88, -252 + Math.sin(a) * 66 - 26,
        66 + Math.cos(a) * 138, -252 + Math.sin(a) * 76 + 42);
      ctx.stroke();
    }
    ctx.restore();
  }

  // logo block
  ctx.save();
  ctx.translate(VIEW_W / 2, 86);
  ctx.rotate(-0.015);
  ctx.font = '900 76px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#5c1408';
  ctx.strokeText('CALDERA CROWN', 0, 0);
  const logoGrad = ctx.createLinearGradient(0, -62, 0, 8);
  logoGrad.addColorStop(0, '#fff3b0'); logoGrad.addColorStop(0.55, '#ffb400'); logoGrad.addColorStop(1, '#ff6a2e');
  ctx.fillStyle = logoGrad;
  ctx.fillText('CALDERA CROWN', 0, 0);
  ctx.font = '900 40px Verdana, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeText('G R A N D   P R I X', 0, 46);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('G R A N D   P R I X', 0, 46);
  ctx.restore();
  drawEmberCrown(ctx, VIEW_W / 2 + 330, 34, 74, time, 30);
  text(ctx, '4 volcanic-island tracks · 12 named racers · 8 items · Crown Draft + drift-charge + slipstream',
    VIEW_W / 2, 168, 15, '#123a5e', 'center');
  text(ctx, 'lava vents · monsoon squalls · mirage gates · ash fall · cup ladder · ghost trial · podium',
    VIEW_W / 2, 190, 14, '#5c3a10', 'center');

  // kart line-up on the beach, crown on the leader
  const lineup = [1, 4, 0, 10, 2, 6];
  lineup.forEach((racerIndex, i) => {
    const kx = 218 + i * 148 + Math.sin(time * 2 + i * 1.7) * 3;
    const kw = racerIndex === 0 ? 146 : 122;
    drawKart(ctx, kx, VIEW_H - 30, kw, RACERS[racerIndex], {
      time, crown: racerIndex === 0, crownHeat: 35,
      boost: racerIndex === 10, lean: Math.sin(time * 2 + i) * 0.4,
    });
    text(ctx, RACERS[racerIndex].name, kx, VIEW_H - 12, 11, '#3a2a10', 'center');
  });

  // save slots (left) and menu buttons (right)
  roundRect(ctx, 30, 212, 300, 168, 14, 'rgba(16,18,40,0.78)', 'rgba(255,255,255,0.4)');
  text(ctx, 'SAVE SLOTS', 48, 240, 15, '#ffd94d', 'left');
  view.slots.forEach((slot, i) => {
    const sy = 252 + i * 42;
    const selected = view.selectedSlot === i;
    roundRect(ctx, 44, sy, 272, 36, 9,
      selected ? 'rgba(255,207,63,0.92)' : 'rgba(255,255,255,0.14)',
      selected ? '#8a5a00' : 'rgba(255,255,255,0.35)');
    const label = slot
      ? 'SLOT ' + (i + 1) + ' · race ' + Math.min(4, slot.raceIndex + 1) + '/4 · ' + slot.points[0] + ' pts · ' + slot.coins + ' coins'
      : 'SLOT ' + (i + 1) + ' · empty — new cup';
    text(ctx, label, 58, sy + 23, 13, selected ? '#3a2200' : '#ffffff', 'left');
    buttons.push({ id: 'slot' + i, x: 44, y: sy, w: 272, h: 36 });
  });

  button(ctx, buttons, 'startCup', VIEW_W - 330, 212, 300, 54,
    view.slots[view.selectedSlot] ? 'CONTINUE CUP ▸' : 'START CUP ▸', view.hover);
  button(ctx, buttons, 'ghost', VIEW_W - 330, 278, 300, 50, 'GHOST TIME TRIAL', view.hover, '#8fd8ff');
  button(ctx, buttons, 'how', VIEW_W - 330, 338, 300, 42, 'HOW TO PLAY', view.hover, '#f4f1e6');

  // item strip across the middle
  roundRect(ctx, 356, 212, 568, 76, 14, 'rgba(16,18,40,0.66)', 'rgba(255,255,255,0.35)');
  text(ctx, '8 ITEMS IN THE BOXES', 640, 234, 12, '#a8dcff', 'center');
  ITEMS.forEach((item, i) => {
    const ix = 402 + i * 68;
    drawItemGlyph(ctx, item.glyph, ix, 262, 40, item.colour);
    text(ctx, item.name.split(' ')[0], ix, 292, 9, '#ffffff', 'center');
  });
  // track strip
  TRACKS.forEach((track, i) => {
    const tx = 356 + i * 146;
    roundRect(ctx, tx, 300, 136, 80, 12, 'rgba(16,18,40,0.66)', 'rgba(255,255,255,0.35)');
    text(ctx, (i + 1) + ' · ' + track.name.split(' ')[0], tx + 68, 324, 13, '#ffd94d', 'center');
    text(ctx, track.name.split(' ').slice(1).join(' '), tx + 68, 342, 12, '#ffffff', 'center');
    text(ctx, track.eventName.split(' ')[0] + ' ' + (track.eventName.split(' ')[1] || ''), tx + 68, 362, 10, '#a8dcff', 'center');
  });

  if (view.showHow) {
    roundRect(ctx, 290, 96, 700, 300, 18, 'rgba(12,14,34,0.96)', '#ffd94d');
    text(ctx, 'HOW TO PLAY', VIEW_W / 2, 138, 26, '#ffd94d', 'center');
    const lines = [
      'Arrows / WASD — steer, accelerate, brake      SPACE / SHIFT — drift',
      'E or ENTER — use item      C — drop the Ember Crown      P — pause',
      'Mouse: hold the on-screen pedals, click every menu button.',
      '',
      'CROWN DRAFT: leading wears the Ember Crown — faster, but every',
      'rival aims at you and crown heat builds. Drop it (C) to vent',
      'the heat with a burst, or cook and spin out at 100 heat.',
      '',
      'DRIFT through bends to charge blue, gold, then violet sparks;',
      'release for the boost. Tuck behind a rival to charge a',
      'SLIPSTREAM slingshot. Grab item boxes and shell coins, spend',
      'coins in the shop between races, and take the cup over 4 tracks.',
    ];
    lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 172 + i * 20, 14.5, '#f4f6ff', 'center', 'normal'));
    button(ctx, buttons, 'closeHow', VIEW_W / 2 - 90, 414 - 66, 180, 44, 'GOT IT', view.hover);
  }
  return buttons;
}

// ---------------------------------------------------------------- cup map
export function drawCupMapScreen(ctx, view) {
  const buttons = [];
  const time = view.time;
  islandSky(ctx, time, true);
  text(ctx, 'EMBER ARCHIPELAGO CUP', VIEW_W / 2, 52, 36, '#ffffff', 'center');
  text(ctx, 'Race ' + Math.min(4, view.cup.raceIndex + 1) + ' of 4 · first to the crown takes the archipelago',
    VIEW_W / 2, 80, 15, '#123a5e', 'center');

  // island chart panel
  roundRect(ctx, 40, 100, 800, 330, 18, 'rgba(18,60,90,0.82)', 'rgba(255,255,255,0.5)');
  const chart = seededRandom(23);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 40; i++) ctx.fillRect(60 + chart() * 760, 118 + chart() * 290, 18, 2);
  // island blobs under each stop
  CUP_ROUTE.forEach((stop, i) => {
    const sx = 40 + stop.x * 800;
    const sy = 100 + stop.y * 330;
    ctx.fillStyle = i === view.cup.raceIndex ? '#f2d492' : '#c9b18a';
    ctx.beginPath(); ctx.ellipse(sx, sy + 26, 92, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8c5a';
    ctx.beginPath(); ctx.ellipse(sx, sy + 18, 74, 24, 0, 0, Math.PI * 2); ctx.fill();
  });
  // dashed sailing route
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  CUP_ROUTE.forEach((stop, i) => {
    const sx = 40 + stop.x * 800;
    const sy = 100 + stop.y * 330;
    if (i === 0) ctx.moveTo(sx, sy);
    else {
      const prev = CUP_ROUTE[i - 1];
      ctx.quadraticCurveTo(40 + (prev.x + stop.x) / 2 * 800, 100 + Math.min(prev.y, stop.y) * 330 - 46, sx, sy);
    }
  });
  ctx.stroke();
  ctx.setLineDash([]);
  CUP_ROUTE.forEach((stop, i) => {
    const sx = 40 + stop.x * 800;
    const sy = 100 + stop.y * 330;
    const done = i < view.cup.raceIndex;
    const next = i === view.cup.raceIndex;
    if (next) drawKart(ctx, sx, sy + 6, 104, RACERS[0], { time, crown: true, crownHeat: 25 });
    ctx.fillStyle = done ? '#2ee6a8' : next ? '#ffb400' : '#8a93a5';
    ctx.beginPath(); ctx.arc(sx, sy - 44, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, done ? '✓' : (i + 1) + '', sx, sy - 37, 18, '#123a2a', 'center');
    text(ctx, stop.label, sx, sy + 52, 14, '#ffffff', 'center');
    text(ctx, TRACKS[i].eventName, sx, sy + 70, 10, '#a8dcff', 'center');
    if (view.cup.racePoints[i] !== undefined) {
      text(ctx, 'you scored ' + view.cup.racePoints[i] + ' pts', sx, sy + 86, 11, '#ffd94d', 'center');
    }
  });
  drawEmberCrown(ctx, 790, 140, 56, time, 20);

  // standings + purse panel
  roundRect(ctx, 864, 100, 376, 330, 18, 'rgba(16,18,40,0.85)', 'rgba(255,255,255,0.4)');
  text(ctx, 'CUP STANDINGS', 1052, 132, 18, '#ffd94d', 'center');
  const order = RACERS.map((r, i) => ({ r, i, pts: view.cup.points[i] }))
    .sort((a, b) => b.pts - a.pts);
  order.forEach((entry, rank) => {
    const ry = 146 + rank * 20;
    if (entry.i === 0) roundRect(ctx, 880, ry - 3, 344, 19, 5, 'rgba(255,207,63,0.9)', null);
    ctx.fillStyle = entry.r.kart;
    ctx.beginPath(); ctx.arc(902, ry + 7, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, (rank + 1) + '. ' + entry.r.name, 916, ry + 12, 13,
      entry.i === 0 ? '#3a2200' : '#f4f6ff', 'left');
    text(ctx, entry.pts + ' pts', 1210, ry + 12, 13, entry.i === 0 ? '#3a2200' : '#ffd94d', 'right');
  });
  drawShellCoin(ctx, 906, 404, 30, time, 2);
  text(ctx, view.cup.coins + ' shell coins to spend', 932, 410, 15, '#ffd94d', 'left');

  button(ctx, buttons, 'toShop', 40, 420, 240, 46, 'UPGRADE SHOP', view.hover, '#8fd8ff');
  button(ctx, buttons, 'toRace', 864, 420, 376, 50,
    'RACE ' + Math.min(4, view.cup.raceIndex + 1) + ': ' + TRACKS[Math.min(3, view.cup.raceIndex)].name + ' ▸', view.hover);
  button(ctx, buttons, 'toTitle', 300, 420, 180, 46, 'TITLE', view.hover, '#f4f1e6');
  return buttons;
}

// ---------------------------------------------------------------- shop
export function drawShopScreen(ctx, view) {
  const buttons = [];
  const time = view.time;
  islandSky(ctx, time, true);
  // market awning
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? '#e33f2e' : '#f4f1e6';
    ctx.beginPath();
    ctx.moveTo(i * 80, 0);
    ctx.lineTo(i * 80 + 80, 0);
    ctx.lineTo(i * 80 + 66, 44);
    ctx.lineTo(i * 80 + 14, 44);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, 'HARBOUR UPGRADE SHOP', VIEW_W / 2, 88, 34, '#ffffff', 'center');
  drawShellCoin(ctx, VIEW_W / 2 - 190, 112, 30, time, 3);
  text(ctx, view.cup.coins + ' shell coins · upgrades last the whole cup', VIEW_W / 2 + 8, 119, 16, '#123a5e', 'center');

  // your kart on display
  roundRect(ctx, 36, 140, 300, 286, 18, 'rgba(16,18,40,0.82)', 'rgba(255,255,255,0.4)');
  text(ctx, 'YOUR KART', 186, 168, 16, '#ffd94d', 'center');
  drawKart(ctx, 186, 336, 196, RACERS[0], { time, crown: true, crownHeat: 20, boost: true });
  const fitted = UPGRADES.filter((u) => (view.cup.upgrades[u.id] || 0) > 0);
  if (fitted.length) {
    const half = Math.ceil(fitted.length / 2);
    text(ctx, fitted.slice(0, half).map((u) => u.name + ' Lv' + view.cup.upgrades[u.id]).join(' · '),
      186, 356, 11.5, '#a8dcff', 'center');
    if (fitted.length > half) {
      text(ctx, fitted.slice(half).map((u) => u.name + ' Lv' + view.cup.upgrades[u.id]).join(' · '),
        186, 372, 11.5, '#a8dcff', 'center');
    }
  } else {
    text(ctx, 'stock kart — no upgrades yet', 186, 362, 12, '#a8dcff', 'center');
  }
  text(ctx, 'Next: ' + TRACKS[Math.min(3, view.cup.raceIndex)].name, 186, 392, 14, '#ffffff', 'center');
  text(ctx, TRACKS[Math.min(3, view.cup.raceIndex)].tagline, 186, 412, 12, '#ffd94d', 'center');

  UPGRADES.forEach((upgrade, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 362 + col * 296;
    const cy = 140 + row * 150;
    const level = view.cup.upgrades[upgrade.id] || 0;
    const maxed = level >= 3;
    const cost = maxed ? null : upgrade.cost[level];
    const afford = cost !== null && view.cup.coins >= cost;
    roundRect(ctx, cx, cy, 282, 136, 14, 'rgba(16,18,40,0.85)',
      afford ? 'rgba(255,217,77,0.85)' : 'rgba(255,255,255,0.35)');
    text(ctx, upgrade.name, cx + 18, cy + 32, 17, '#ffffff', 'left');
    // level pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffb400' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(cx + 24 + p * 22, cy + 52, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    }
    text(ctx, 'Lv ' + level + '/3', cx + 96, cy + 57, 12, '#a8dcff', 'left');
    text(ctx, upgrade.blurb, cx + 18, cy + 82, 12.5, '#d8e6ff', 'left', 'normal');
    if (maxed) {
      text(ctx, 'MAXED OUT', cx + 141, cy + 116, 15, '#2ee6a8', 'center');
    } else {
      drawShellCoin(ctx, cx + 52, cy + 110, 24, time, i);
      text(ctx, cost + '', cx + 72, cy + 116, 16, afford ? '#ffd94d' : '#ff8a8a', 'left');
      button(ctx, buttons, 'buy:' + upgrade.id, cx + 140, cy + 92, 124, 36,
        afford ? 'BUY ▸' : 'NEED COINS', view.hover, afford ? '#ffb400' : '#8a93a5');
    }
  });

  button(ctx, buttons, 'shopDone', VIEW_W / 2 - 170, 442 - 22, 340, 50,
    'DONE — TO THE CUP MAP ▸', view.hover);
  return buttons;
}

// ---------------------------------------------------------------- results
export function drawResultsScreen(ctx, view) {
  const buttons = [];
  const time = view.time;
  const night = view.trackIndex === 3;
  islandSky(ctx, time, !night);
  text(ctx, TRACKS[view.trackIndex].name + ' — RESULTS', VIEW_W / 2, 54, 34, '#ffffff', 'center');

  // full finishing order with cup points
  roundRect(ctx, 40, 78, 560, 352, 16, 'rgba(16,18,40,0.88)', 'rgba(255,255,255,0.4)');
  text(ctx, 'FINISH ORDER', 64, 108, 15, '#ffd94d', 'left');
  text(ctx, 'RACE PTS', 430, 108, 12, '#a8dcff', 'right');
  text(ctx, 'CUP TOTAL', 576, 108, 12, '#a8dcff', 'right');
  view.order.forEach((racerIndex, place) => {
    const ry = 116 + place * 24.5;
    const racer = RACERS[racerIndex];
    if (racerIndex === 0) roundRect(ctx, 54, ry - 3, 532, 24, 6, 'rgba(255,207,63,0.92)', null);
    if (place === 0) drawEmberCrown(ctx, 86, ry + 10, 26, time, 15);
    ctx.fillStyle = racer.kart;
    ctx.beginPath(); ctx.arc(118, ry + 10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, ordinal(place + 1) + '  ' + racer.name, 136, ry + 16, 15,
      racerIndex === 0 ? '#3a2200' : '#f4f6ff', 'left');
    text(ctx, '+' + CUP_POINTS[place], 430, ry + 16, 15, racerIndex === 0 ? '#3a2200' : '#ffd94d', 'right');
    text(ctx, view.cup.points[racerIndex] + ' pts', 576, ry + 16, 15,
      racerIndex === 0 ? '#3a2200' : '#ffffff', 'right');
  });

  // grade card + per-race points graph
  roundRect(ctx, 628, 78, 612, 352, 16, 'rgba(16,18,40,0.88)', 'rgba(255,255,255,0.4)');
  const playerPlace = view.order.indexOf(0) + 1;
  text(ctx, 'YOU FINISHED ' + ordinal(playerPlace).toUpperCase(), 934, 116, 20, '#ffffff', 'center');
  ctx.save();
  ctx.translate(742, 196);
  ctx.rotate(-0.06);
  roundRect(ctx, -58, -58, 116, 116, 16, 'rgba(255,180,0,0.16)', '#ffb400');
  text(ctx, view.grade.grade, 0, 34, 84, '#ffd94d', 'center');
  ctx.restore();
  text(ctx, view.grade.word, 742, 282, 15, '#ffe9a8', 'center');
  text(ctx, 'cup points so far: ' + view.cup.points[0], 742, 306, 13, '#a8dcff', 'center');
  drawShellCoin(ctx, 700, 336, 26, time, 4);
  text(ctx, '+' + view.coinsEarned + ' shell coins this race', 722, 342, 14, '#ffd94d', 'left');
  text(ctx, 'purse: ' + view.cup.coins, 742, 368, 13, '#ffffff', 'center');

  text(ctx, 'YOUR POINTS PER RACE', 1036, 150, 13, '#a8dcff', 'center');
  const graphX = 872, graphY = 168, graphW = 328, graphH = 150;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(graphX, graphY); ctx.lineTo(graphX, graphY + graphH); ctx.lineTo(graphX + graphW, graphY + graphH);
  ctx.stroke();
  for (let g = 0; g <= 3; g++) {
    const gy = graphY + graphH - (g / 3) * graphH;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.moveTo(graphX, gy); ctx.lineTo(graphX + graphW, gy); ctx.stroke();
    text(ctx, (g * 5) + '', graphX - 8, gy + 4, 10, '#a8dcff', 'right');
  }
  TRACKS.forEach((track, i) => {
    const pts = view.cup.racePoints[i];
    const barW = 52;
    const bx = graphX + 24 + i * 78;
    if (pts === undefined) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(bx, graphY + 12, barW, graphH - 12);
      ctx.setLineDash([]);
      text(ctx, '?', bx + barW / 2, graphY + graphH / 2, 20, '#8a93a5', 'center');
    } else {
      const barH = (pts / 15) * (graphH - 8);
      const grad = ctx.createLinearGradient(0, graphY + graphH - barH, 0, graphY + graphH);
      grad.addColorStop(0, '#ffe98c'); grad.addColorStop(1, '#ff7a2e');
      roundRect(ctx, bx, graphY + graphH - barH, barW, barH, 6, grad, null);
      text(ctx, pts + '', bx + barW / 2, graphY + graphH - barH - 8, 16, '#ffd94d', 'center');
    }
    text(ctx, track.name.split(' ')[0], bx + barW / 2, graphY + graphH + 20, 10.5, '#ffffff', 'center');
  });
  // leader comparison line
  const leaderPts = Math.max(...view.cup.points);
  text(ctx, 'cup leader: ' + leaderPts + ' pts · gap to first: ' + (leaderPts - view.cup.points[0]),
    1036, 378, 13, '#ffe9a8', 'center');

  const last = view.cup.raceIndex >= 4;
  button(ctx, buttons, last ? 'toPodium' : 'resultsNext', VIEW_W / 2 - 220, 442 - 22, 440, 50,
    last ? 'TO THE PODIUM ▸' : 'SHOP, THEN RACE ' + (view.cup.raceIndex + 1) + ' ▸', view.hover);
  return buttons;
}

// ---------------------------------------------------------------- podium
export function drawPodiumScreen(ctx, view) {
  const buttons = [];
  const time = view.time;
  islandSky(ctx, time, false);
  // confetti rain
  const confetti = seededRandom(31);
  const colours = ['#ff5d8f', '#37c8d9', '#ffb400', '#2ee6a8', '#f4f1e6', '#ff8a3d'];
  for (let i = 0; i < 110; i++) {
    const cx = (confetti() * VIEW_W + time * 18) % VIEW_W;
    const cy = (confetti() * VIEW_H + time * 52) % VIEW_H;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 3 + i);
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
  text(ctx, 'EMBER ARCHIPELAGO CUP — CHAMPION', VIEW_W / 2, 56, 34, '#ffd94d', 'center');

  const order = view.order;
  const steps = [
    { place: 1, x: 470, h: 128, colour: '#ffb400' },
    { place: 0, x: 640, h: 168, colour: '#ffd94d' },
    { place: 2, x: 810, h: 102, colour: '#c97e4a' },
  ];
  const baseY = 442;
  for (const step of steps) {
    const racerIndex = order[step.place];
    const racer = RACERS[racerIndex];
    roundRect(ctx, step.x - 82, baseY - step.h, 164, step.h, 10,
      shade(step.colour, 0.85), 'rgba(255,255,255,0.6)');
    text(ctx, (step.place + 1) + '', step.x, baseY - step.h + 52, 44, '#3a2200', 'center');
    drawKart(ctx, step.x, baseY - step.h + 4, step.place === 0 ? 158 : 138, racer, {
      time, crown: step.place === 0, crownHeat: 18, boost: step.place === 0,
    });
    text(ctx, racer.name, step.x, baseY - step.h - 112, 16, '#ffffff', 'center');
    text(ctx, view.cup.points[racerIndex] + ' pts', step.x, baseY - step.h - 94, 13, '#ffd94d', 'center');
  }
  // trophy beside the champion
  const tx = 758, ty = 168;
  const gold = ctx.createLinearGradient(0, ty - 40, 0, ty + 50);
  gold.addColorStop(0, '#ffe98c'); gold.addColorStop(1, '#c97e00');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(tx - 34, ty - 38); ctx.lineTo(tx + 34, ty - 38);
  ctx.quadraticCurveTo(tx + 32, ty + 12, tx + 10, ty + 22);
  ctx.lineTo(tx + 10, ty + 36); ctx.lineTo(tx + 24, ty + 36);
  ctx.lineTo(tx + 24, ty + 48); ctx.lineTo(tx - 24, ty + 48);
  ctx.lineTo(tx - 24, ty + 36); ctx.lineTo(tx - 10, ty + 36);
  ctx.lineTo(tx - 10, ty + 22);
  ctx.quadraticCurveTo(tx - 32, ty + 12, tx - 34, ty - 38);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c97e00'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(tx - 42, ty - 18, 15, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(tx + 42, ty - 18, 15, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
  drawSparkle(ctx, tx - 52, ty - 46, 12, '#ffe98c');
  drawSparkle(ctx, tx + 56, ty - 30, 9, '#ffffff');
  const champion = RACERS[order[0]];
  text(ctx, champion.name + ' TAKES THE EMBER CROWN!', VIEW_W / 2, 92, 21, '#ffffff', 'center');
  text(ctx, '"' + champion.line + '"', VIEW_W / 2, 116, 14, '#ffe9a8', 'center');

  // final table, left and right of the podium
  const drawTable = (x, from, to) => {
    roundRect(ctx, x, 120, 300, (to - from) * 34 + 44, 14, 'rgba(16,18,40,0.85)', 'rgba(255,255,255,0.4)');
    text(ctx, from === 0 ? 'FINAL STANDINGS' : 'ALSO RAN', x + 150, 148, 14, '#ffd94d', 'center');
    for (let place = from; place < to; place++) {
      const racerIndex = order[place];
      const racer = RACERS[racerIndex];
      const ry = 160 + (place - from) * 34;
      if (racerIndex === 0) roundRect(ctx, x + 10, ry - 4, 280, 30, 6, 'rgba(255,207,63,0.92)', null);
      ctx.fillStyle = racer.kart;
      ctx.beginPath(); ctx.arc(x + 34, ry + 11, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, ordinal(place + 1) + '  ' + racer.name, x + 50, ry + 17, 14,
        racerIndex === 0 ? '#3a2200' : '#f4f6ff', 'left');
      text(ctx, view.cup.points[racerIndex] + ' pts', x + 282, ry + 17, 14,
        racerIndex === 0 ? '#3a2200' : '#ffd94d', 'right');
    }
  };
  drawTable(36, 0, 6);
  drawTable(VIEW_W - 336, 6, 12);

  button(ctx, buttons, 'podiumTitle', VIEW_W / 2 - 170, 442 - 22, 340, 50, 'BACK TO TITLE ▸', view.hover);
  return buttons;
}
