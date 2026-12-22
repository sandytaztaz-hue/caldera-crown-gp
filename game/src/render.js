// Caldera Crown GP — pseudo-3D road renderer and race HUD.
// Projects track segments, roadside props, karts, items and particles,
// then layers the full HUD: standings tower, crown heat, drift and
// slipstream meters, item slot, minimap, dialog and event banners.

import { RACERS, ITEMS, DRIFT_TIERS, ordinal, seededRandom } from './data.js';
import { SEGMENT_LENGTH, MAX_SPEED, segmentAt, standings, positionOf, ghostAt, formatRaceTime } from './race.js';
import {
  drawKart, drawRoadsideProp, drawItemBox, drawShellCoin, drawItemGlyph,
  drawFinishArch, drawNameplate, drawSpeechBubble, drawEmberCrown, drawSparkle, shade,
} from './art.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;
const CAMERA_HEIGHT = 1180;
const CAMERA_DEPTH = 0.84;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
const ROAD_WORLD = 2150; // world units per road half-width
const DRAW_DISTANCE = 92;

// On-screen mouse pedals; main.js hit-tests the same rectangles.
export const TOUCH_BUTTONS = [
  { id: 'left', x: 26, y: 392, w: 62, h: 62, label: '◀' },
  { id: 'right', x: 98, y: 392, w: 62, h: 62, label: '▶' },
  { id: 'drift', x: 1052, y: 392, w: 72, h: 62, label: 'DRIFT' },
  { id: 'item', x: 1136, y: 392, w: 72, h: 62, label: 'ITEM' },
  { id: 'gas', x: 1136, y: 318, w: 72, h: 62, label: 'GAS' },
  { id: 'brake', x: 1052, y: 318, w: 72, h: 62, label: 'BRAKE' },
];

function project(worldX, worldY, worldZ, cameraX, cameraY, cameraZ) {
  const dz = worldZ - cameraZ;
  const scale = CAMERA_DEPTH / Math.max(1, dz);
  return {
    scale, dz,
    x: VIEW_W / 2 + scale * (worldX - cameraX) * VIEW_W / 2,
    y: VIEW_H / 2 - scale * (worldY - cameraY) * VIEW_H / 2,
    w: scale * ROAD_WORLD * VIEW_W / 2,
  };
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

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

function panelText(ctx, text, x, y, size, colour, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillStyle = 'rgba(10,10,24,0.55)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

// ---------------------------------------------------------------- backdrop
function drawBackdrop(ctx, state, skyOffset, hillOffset) {
  const def = state.track.def;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  sky.addColorStop(0, def.sky[0]);
  sky.addColorStop(0.62, def.sky[1]);
  sky.addColorStop(1, def.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const night = def.id === 'obsidian';
  if (night) {
    const stars = seededRandom(42);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 130; i++) {
      const sx = ((stars() * VIEW_W * 1.4 - skyOffset * 0.3) % VIEW_W + VIEW_W) % VIEW_W;
      const sy = stars() * VIEW_H * 0.42;
      const r = stars() * 1.7 + 0.4;
      ctx.globalAlpha = 0.35 + stars() * 0.65;
      ctx.fillRect(sx, sy, r, r);
    }
    ctx.globalAlpha = 1;
    // aurora ribbons over the falls
    for (let band = 0; band < 3; band++) {
      ctx.fillStyle = 'rgba(' + (80 + band * 40) + ',255,190,' + (0.10 - band * 0.025) + ')';
      ctx.beginPath();
      for (let x = 0; x <= VIEW_W; x += 40) {
        const y = 36 + band * 22 + Math.sin(x / 190 + state.time * 0.4 + band) * 16;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = VIEW_W; x >= 0; x -= 40) {
        const y = 74 + band * 22 + Math.sin(x / 190 + state.time * 0.4 + band) * 16;
        ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
  }

  // sun or moon with a halo
  const sunX = VIEW_W * 0.80 - (skyOffset % (VIEW_W * 2)) * 0.12;
  const sunY = night ? 64 : 74;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, night ? 90 : 150);
  halo.addColorStop(0, night ? 'rgba(220,225,255,0.55)' : 'rgba(255,244,190,0.85)');
  halo.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 170, sunY - 170, 340, 340);
  ctx.fillStyle = def.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, night ? 30 : 40, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(190,198,230,0.8)';
    for (const [cx, cy, cr] of [[-10, -6, 7], [12, 8, 5], [4, -14, 4]]) {
      ctx.beginPath(); ctx.arc(sunX + cx, sunY + cy, cr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // clouds drifting with parallax (skipped on the clear saltpan noon)
  if (def.id !== 'saltpan') {
    const clouds = seededRandom(7);
    for (let i = 0; i < 11; i++) {
      const baseX = clouds() * (VIEW_W + 360);
      const cy = 26 + clouds() * 105;
      const cw = 90 + clouds() * 170;
      const cx = ((baseX - skyOffset * 0.55 - state.time * 4) % (VIEW_W + 360) + VIEW_W + 360) % (VIEW_W + 360) - 180;
      ctx.fillStyle = night ? 'rgba(60,55,110,0.75)' : 'rgba(255,255,255,0.88)';
      for (const [ox, oy, orr] of [[0, 0, 0.30], [-0.32, 0.08, 0.22], [0.34, 0.07, 0.24], [0.05, -0.14, 0.24]]) {
        ctx.beginPath();
        ctx.ellipse(cx + ox * cw, cy + oy * cw * 0.4, orr * cw, orr * cw * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const horizon = VIEW_H * 0.52;
  // far silhouette layer, themed per island
  ctx.fillStyle = def.far;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  const farSeed = seededRandom(99);
  const peaks = [];
  for (let i = 0; i <= 16; i++) peaks.push(0.35 + farSeed() * 0.65);
  for (let i = 0; i <= 16; i++) {
    const px = (i / 16) * (VIEW_W + 240) - 120 - ((skyOffset * 0.8) % 80);
    ctx.lineTo(px, horizon - peaks[i] * (def.id === 'saltpan' ? 52 : 96));
    ctx.lineTo(px + 40, horizon - peaks[i] * 30);
  }
  ctx.lineTo(VIEW_W, horizon);
  ctx.closePath(); ctx.fill();

  if (def.id === 'caldera') {
    // the great volcano, smoking, with a lava seam
    const vx = VIEW_W * 0.30 - (hillOffset % 500) * 0.35;
    ctx.fillStyle = '#6e4a5e';
    ctx.beginPath();
    ctx.moveTo(vx - 300, horizon);
    ctx.lineTo(vx - 62, horizon - 196);
    ctx.lineTo(vx + 62, horizon - 196);
    ctx.lineTo(vx + 310, horizon);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(vx - 62, horizon - 196); ctx.lineTo(vx, horizon - 196);
    ctx.lineTo(vx - 90, horizon); ctx.lineTo(vx - 300, horizon);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d2a3a';
    ctx.beginPath(); ctx.ellipse(vx, horizon - 196, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath(); ctx.ellipse(vx, horizon - 197, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,122,46,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(vx + 18, horizon - 192);
    ctx.quadraticCurveTo(vx + 66, horizon - 120, vx + 40, horizon - 30);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const rise = (state.time * 0.14 + i / 6) % 1;
      ctx.fillStyle = 'rgba(240,238,245,' + (0.5 - rise * 0.4) + ')';
      ctx.beginPath();
      ctx.ellipse(vx + rise * 90 + Math.sin(i * 3) * 12, horizon - 210 - rise * 95,
        22 + rise * 46, 13 + rise * 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // sea glitter on the right
    ctx.fillStyle = 'rgba(64,170,220,0.75)';
    ctx.fillRect(VIEW_W * 0.72, horizon - 26, VIEW_W * 0.28, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const glitter = seededRandom(5);
    for (let i = 0; i < 26; i++) {
      ctx.fillRect(VIEW_W * 0.73 + glitter() * VIEW_W * 0.25, horizon - 24 + glitter() * 20, 14, 2);
    }
  }
  if (def.id === 'obsidian') {
    // glowing falls on the far cliffs
    for (let i = 0; i < 5; i++) {
      const fx = ((i * 300 + 120 - hillOffset * 0.7) % (VIEW_W + 200) + VIEW_W + 200) % (VIEW_W + 200) - 100;
      const grad = ctx.createLinearGradient(0, horizon - 130, 0, horizon);
      grad.addColorStop(0, 'rgba(160,240,255,0.9)');
      grad.addColorStop(1, 'rgba(90,140,255,0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx, horizon - 128, 15, 128);
      ctx.fillRect(fx + 22, horizon - 96, 8, 96);
    }
  }
  if (def.id === 'saltpan') {
    // heat-shimmer mirage lake on the horizon
    ctx.fillStyle = 'rgba(140,210,245,0.55)';
    ctx.beginPath(); ctx.ellipse(VIEW_W * 0.62, horizon - 8, 300, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let x = 0; x <= VIEW_W; x += 32) {
        const y = horizon - 30 - i * 13 + Math.sin(x / 60 + state.time * 6 + i * 2) * 2.4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  if (def.id === 'mangrove') {
    // mist bands over the river canopy
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(235,250,240,' + (0.20 - i * 0.05) + ')';
      const my = horizon - 58 + i * 22 + Math.sin(state.time * 0.5 + i) * 3;
      ctx.fillRect(0, my, VIEW_W, 15);
    }
  }

  // mid hills
  ctx.fillStyle = def.mid;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 6);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const y = horizon + 6 - (Math.sin((x + hillOffset) / 210) * 0.5 + 0.5) * 44
      - (Math.sin((x + hillOffset * 1.7) / 97) * 0.5 + 0.5) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, horizon + 6);
  ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------- road
function drawRoadAndSprites(ctx, state) {
  const track = state.track;
  const def = track.def;
  const player = state.player;
  const baseSegment = segmentAt(track, player.z - PLAYER_Z);
  const basePercent = ((player.z - PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = segmentAt(track, player.z);
  const playerPercent = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.y1 + (playerSegment.y2 - playerSegment.y1) * playerPercent;

  const shakeX = state.cameraShake > 0 ? (Math.random() - 0.5) * state.cameraShake * 22 : 0;
  const shakeY = state.cameraShake > 0 ? (Math.random() - 0.5) * state.cameraShake * 14 : 0;
  const cameraX = player.x * ROAD_WORLD * 0.80 + shakeX * 6;
  const cameraY = CAMERA_HEIGHT + playerY + shakeY * 4;
  const cameraZ = player.z - PLAYER_Z;

  let maxY = VIEW_H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];

  const baseWorldZ = Math.floor(cameraZ / SEGMENT_LENGTH) * SEGMENT_LENGTH;
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.count];
    const segWorldZ = baseWorldZ + n * SEGMENT_LENGTH;
    const q1 = project(x, seg.y1, segWorldZ, cameraX, cameraY, cameraZ);
    const q2 = project(x + dx, seg.y2, segWorldZ + SEGMENT_LENGTH, cameraX, cameraY, cameraZ);
    x += dx;
    dx += seg.curve;
    seg._screen = { p1: q1, p2: q2, clip: maxY, fog: Math.pow(n / DRAW_DISTANCE, 1.6) };
    if (q1.dz <= CAMERA_DEPTH || q2.y >= q1.y || q2.y >= maxY) {
      seg._screen.hidden = true;
      continue;
    }
    drawn.push(seg);
    const r1 = q1.w * 0.085, r2 = q2.w * 0.085;
    const ground = seg.band ? def.groundA : def.groundB;
    ctx.fillStyle = ground;
    ctx.fillRect(0, q2.y, VIEW_W, q1.y - q2.y + 1);
    // deterministic ground texture: speckles and tufts either side of the road
    if (q1.y - q2.y > 3) {
      const speckle = seededRandom(seg.index * 31 + 7);
      ctx.fillStyle = seg.band ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.13)';
      for (let i = 0; i < 7; i++) {
        const gx = speckle() * VIEW_W;
        if (Math.abs(gx - q1.x) < q1.w * 1.25) continue;
        const gw = 4 + speckle() * q1.w * 0.16;
        ctx.fillRect(gx, q2.y + speckle() * (q1.y - q2.y), gw, Math.max(1, (q1.y - q2.y) * 0.22));
      }
    }
    // boardwalk planks on the mangrove, salt crust sparkle, lava cracks
    if (def.id === 'mangrove' && seg.index % 2 === 0) {
      ctx.fillStyle = 'rgba(46,90,64,0.35)';
      ctx.fillRect(0, q2.y, VIEW_W, Math.max(1, (q1.y - q2.y) * 0.3));
    }
    polygon(ctx, q1.x - q1.w - r1, q1.y, q1.x - q1.w, q1.y, q2.x - q2.w, q2.y, q2.x - q2.w - r2, q2.y,
      seg.band ? def.rumbleA : def.rumbleB);
    polygon(ctx, q1.x + q1.w + r1, q1.y, q1.x + q1.w, q1.y, q2.x + q2.w, q2.y, q2.x + q2.w + r2, q2.y,
      seg.band ? def.rumbleA : def.rumbleB);
    polygon(ctx, q1.x - q1.w, q1.y, q1.x + q1.w, q1.y, q2.x + q2.w, q2.y, q2.x - q2.w, q2.y,
      seg.band ? def.roadA : def.roadB);
    if (seg.band) {
      for (const laneX of [-0.34, 0.34]) {
        const lw1 = q1.w * 0.022, lw2 = q2.w * 0.022;
        polygon(ctx,
          q1.x + laneX * q1.w - lw1, q1.y, q1.x + laneX * q1.w + lw1, q1.y,
          q2.x + laneX * q2.w + lw2, q2.y, q2.x + laneX * q2.w - lw2, q2.y, def.lane);
      }
    }
    // chequered start/finish line
    if (seg.index === 0 || seg.index === 1) {
      const squares = 10;
      for (let i = 0; i < squares; i++) {
        const fx1 = -1 + (i / squares) * 2;
        const fx2 = -1 + ((i + 1) / squares) * 2;
        polygon(ctx,
          q1.x + fx1 * q1.w, q1.y, q1.x + fx2 * q1.w, q1.y,
          q2.x + fx2 * q2.w, q2.y, q2.x + fx1 * q2.w, q2.y,
          (i + seg.index) % 2 ? '#23232e' : '#f4f1e6');
      }
    }
    // lava vent glow bleeding onto the road
    if (seg.hazard) {
      const cycle = (state.time + seg.hazard.phase) % 7;
      const hot = cycle < 2.4 ? 1 : 0.35;
      const hx1 = q1.x + seg.hazard.x * q1.w;
      const hx2 = q2.x + seg.hazard.x * q2.w;
      const hw1 = q1.w * 0.34, hw2 = q2.w * 0.34;
      polygon(ctx, hx1 - hw1, q1.y, hx1 + hw1, q1.y, hx2 + hw2, q2.y, hx2 - hw2, q2.y,
        'rgba(255,' + Math.round(90 + hot * 60) + ',30,' + (0.35 + hot * 0.45) + ')');
    }
    maxY = q1.y;
  }

  // distance fog in the island's sky colour
  const fogColour = def.id === 'obsidian' ? '46,42,94' : def.id === 'mangrove' ? '143,208,194' : '168,220,255';

  // sprites, karts and pickups, far to near
  const kartScreen = new Map();
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scr = seg._screen;
    const scale = scr.p1.scale;
    const clipY = scr.clip;

    const drawClipped = (drawFn) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, clipY);
      ctx.clip();
      drawFn();
      ctx.restore();
    };

    for (const sprite of seg.sprites) {
      const sx = scr.p1.x + sprite.offset * scr.p1.w;
      const worldH = sprite.type === 'stand' ? 2350 : sprite.type === 'falls' ? 3600
        : sprite.type === 'sign' ? 1650 : sprite.type === 'banner' ? 2200 : 2750;
      const propH = Math.min(330, scale * worldH * VIEW_H / 2);
      if (propH < 3 || sx < -420 || sx > VIEW_W + 420) continue;
      drawClipped(() => {
        drawRoadsideProp(ctx, sprite.type, sx, scr.p1.y, propH, sprite.seed, state.time,
          { signText: def.name.split(' ')[0] });
      });
    }
    // finish arch over the start straight
    if (seg.index === 3) {
      drawClipped(() => {
        drawFinishArch(ctx, scr.p1.x, scr.p1.y, scr.p1.w * 1.12, scr.p1.w * 0.92, def.name, state.time);
      });
    }
    // mirage gate: shimmering arch you can boost through
    if (seg.gate) {
      const open = Math.sin(state.time * 0.7 + seg.gate.phase) > -0.2;
      const gx = scr.p1.x + seg.gate.x * scr.p1.w;
      const gw = scr.p1.w * 0.46;
      const gh = scr.p1.w * 0.62;
      drawClipped(() => {
        ctx.strokeStyle = open ? 'rgba(90,215,255,0.98)' : 'rgba(140,230,255,0.25)';
        ctx.lineWidth = Math.max(3, scr.p1.w * 0.045);
        ctx.beginPath();
        ctx.moveTo(gx - gw, scr.p1.y);
        ctx.quadraticCurveTo(gx - gw, scr.p1.y - gh, gx, scr.p1.y - gh);
        ctx.quadraticCurveTo(gx + gw, scr.p1.y - gh, gx + gw, scr.p1.y);
        ctx.stroke();
        if (open) {
          ctx.fillStyle = 'rgba(120,220,255,0.30)';
          ctx.beginPath();
          ctx.moveTo(gx - gw, scr.p1.y);
          ctx.quadraticCurveTo(gx, scr.p1.y - gh * 1.25, gx + gw, scr.p1.y);
          ctx.closePath(); ctx.fill();
          drawSparkle(ctx, gx, scr.p1.y - gh - 8, Math.max(4, gw * 0.14), '#a8dcff');
        }
      });
    }
    for (const box of seg.boxes) {
      if (box.taken > 0) continue;
      const bx = scr.p1.x + box.x * scr.p1.w;
      const size = Math.min(104, scale * 640 * VIEW_H / 2);
      if (size < 4) continue;
      drawClipped(() => drawItemBox(ctx, bx, scr.p1.y - size * 0.85, size, state.time, box.seed));
    }
    for (const coin of seg.coins) {
      if (coin.taken) continue;
      const cx = scr.p1.x + coin.x * scr.p1.w;
      const size = Math.min(76, scale * 440 * VIEW_H / 2);
      if (size < 3) continue;
      drawClipped(() => drawShellCoin(ctx, cx, scr.p1.y - size * 0.8, size, state.time, coin.seed));
    }
    // traps and projectiles sitting on this segment
    for (const trap of state.traps) {
      if (segmentAt(track, trap.z).index !== seg.index) continue;
      const tx = scr.p1.x + trap.x * scr.p1.w;
      const tw = scr.p1.w * 0.42;
      drawClipped(() => {
        ctx.fillStyle = 'rgba(46,125,79,0.85)';
        ctx.beginPath(); ctx.ellipse(tx, scr.p1.y, tw, tw * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1d5233';
        ctx.lineWidth = Math.max(1, tw * 0.05);
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(tx + i * tw * 0.4, scr.p1.y - tw * 0.2);
          ctx.lineTo(tx + i * tw * 0.4, scr.p1.y + tw * 0.2);
          ctx.stroke();
        }
        drawItemGlyph(ctx, 'net', tx, scr.p1.y - tw * 0.35, tw * 0.5, '#2e7d4f');
      });
    }
    for (const shell of state.projectiles) {
      if (segmentAt(track, shell.z).index !== seg.index) continue;
      const sx = scr.p1.x + shell.x * scr.p1.w;
      const size = scale * 620 * VIEW_H / 2;
      drawClipped(() => {
        drawItemGlyph(ctx, 'shell', sx, scr.p1.y - size * 0.55, size, '#8a5a2b');
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = Math.max(1, size * 0.05);
        ctx.beginPath();
        ctx.moveTo(sx - size * 0.3, scr.p1.y - size * 0.4);
        ctx.lineTo(sx - size * 0.9, scr.p1.y - size * 0.25);
        ctx.stroke();
      });
    }
    for (const wave of state.waves) {
      if (segmentAt(track, wave.z).index !== seg.index) continue;
      drawClipped(() => {
        const grad = ctx.createLinearGradient(0, scr.p1.y - scr.p1.w * 0.8, 0, scr.p1.y);
        grad.addColorStop(0, 'rgba(160,240,255,0.95)');
        grad.addColorStop(1, 'rgba(25,140,201,0.85)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(scr.p1.x - scr.p1.w * 1.15, scr.p1.y);
        for (let i = 0; i <= 8; i++) {
          const wx = scr.p1.x - scr.p1.w * 1.15 + (i / 8) * scr.p1.w * 2.3;
          const wy = scr.p1.y - scr.p1.w * (0.55 + Math.sin(i * 1.4 + state.time * 9) * 0.16);
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(scr.p1.x + scr.p1.w * 1.15, scr.p1.y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(scr.p1.x - scr.p1.w + i * scr.p1.w * 0.33,
            scr.p1.y - scr.p1.w * (0.62 + Math.sin(i * 1.4 + state.time * 9) * 0.16),
            scr.p1.w * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // rival karts whose segment this is (player drawn separately, biggest)
    for (const racer of state.racers) {
      if (racer.index === 0) continue;
      if (segmentAt(track, racer.z).index !== seg.index) continue;
      const dz = racer.z - player.z;
      if (dz < SEGMENT_LENGTH * 0.4 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
      const kx = scr.p1.x + racer.x * scr.p1.w;
      const kw = scale * 660 * VIEW_W / 2;
      if (kw < 4) continue;
      const bounce = Math.abs(Math.sin(state.time * 14 + racer.wobble)) * kw * 0.012 * (racer.speed / MAX_SPEED);
      drawClipped(() => {
        // slipstream cone behind the kart the player is drafting
        if (state.player.slipTarget === racer.index) {
          ctx.fillStyle = 'rgba(140,220,255,0.20)';
          ctx.beginPath();
          ctx.moveTo(kx - kw * 0.3, scr.p1.y - kw * 0.3);
          ctx.lineTo(kx + kw * 0.3, scr.p1.y - kw * 0.3);
          ctx.lineTo(VIEW_W / 2 + kw * 0.55, VIEW_H - 30);
          ctx.lineTo(VIEW_W / 2 - kw * 0.55, VIEW_H - 30);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(180,235,255,0.65)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        drawKart(ctx, kx, scr.p1.y - bounce, kw, racer.def, {
          lean: racer.lean || 0, time: state.time,
          boost: racer.boostT > 0, spin: racer.spinT > 0 ? state.time : 0,
          crown: state.crownHolder === racer.index, crownHeat: racer.crownHeat,
          shield: racer.shieldT > 0, star: racer.starT > 0,
        });
      });
      kartScreen.set(racer.index, { x: kx, y: scr.p1.y - kw * 0.86, w: kw });
      if (kw > 42 && dz > 0) {
        drawNameplate(ctx, kx, scr.p1.y - kw * 0.92, racer.name, racer.def.kart,
          state.crownHolder === racer.index);
      }
    }

    // fog wash over far segments
    if (scr.fog > 0.03) {
      ctx.fillStyle = 'rgba(' + fogColour + ',' + (scr.fog * 0.55) + ')';
      ctx.fillRect(0, scr.p2.y, VIEW_W, scr.p1.y - scr.p2.y + 1);
    }
  }

  // ghost kart in time-trial mode
  if (state.mode === 'ghost') {
    const ghost = ghostAt(state);
    if (ghost) {
      const dz = ghost.z - player.z;
      if (dz > -SEGMENT_LENGTH && dz < DRAW_DISTANCE * SEGMENT_LENGTH) {
        const seg = segmentAt(track, ghost.z);
        if (seg._screen && !seg._screen.hidden) {
          const scr = seg._screen;
          const kx = scr.p1.x + ghost.x * scr.p1.w;
          const kw = scr.p1.scale * 660 * VIEW_W / 2;
          if (kw > 6) {
            drawKart(ctx, kx, scr.p1.y, kw, RACERS[0], { alpha: 0.42, time: state.time });
            drawNameplate(ctx, kx, scr.p1.y - kw * 0.92, 'GHOST', '#cfd8ff', false);
          }
        }
      }
    }
  }

  // particles projected into the world
  for (const particle of state.particles) {
    const dz = particle.z - player.z;
    if (dz < -SEGMENT_LENGTH * 2 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
    const seg = segmentAt(track, particle.z);
    if (!seg._screen || seg._screen.hidden) continue;
    const scr = seg._screen;
    const px = scr.p1.x + particle.x * scr.p1.w;
    const py = scr.p1.y - particle.y * scr.p1.w * 0.55;
    const pr = Math.max(1.2, scr.p1.scale * 130 * VIEW_H / 2);
    ctx.globalAlpha = Math.min(1, particle.life * 1.6);
    if (particle.kind === 'confetti') {
      ctx.fillStyle = particle.colour;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(particle.life * 9 + particle.x * 7);
      ctx.fillRect(-pr, -pr * 0.4, pr * 2, pr * 0.8);
      ctx.restore();
    } else {
      ctx.fillStyle = particle.colour;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { kartScreen, playerY };
}

// ---------------------------------------------------------------- HUD
function drawMinimap(ctx, state, x, y, w, h) {
  const def = state.track.def;
  roundRect(ctx, x, y, w, h, 10, 'rgba(14,16,34,0.62)', 'rgba(255,255,255,0.35)');
  panelText(ctx, def.name, x + w / 2, y + 15, 10, '#ffd94d', 'center');
  const shape = def.mapShape;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  shape.forEach(([sx, sy], i) => {
    const px = x + 12 + sx * (w - 24);
    const py = y + 22 + sy * (h - 34);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,60,80,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // racer dots placed by lap progress along the outline
  const pointAt = (fraction) => {
    const total = shape.length;
    const pos = ((fraction % 1) + 1) % 1 * total;
    const i = Math.floor(pos) % total;
    const j = (i + 1) % total;
    const f = pos - Math.floor(pos);
    return [
      x + 12 + (shape[i][0] + (shape[j][0] - shape[i][0]) * f) * (w - 24),
      y + 22 + (shape[i][1] + (shape[j][1] - shape[i][1]) * f) * (h - 34),
    ];
  };
  for (const racer of state.racers) {
    if (racer.index === 0) continue;
    const [px, py] = pointAt(racer.z / state.track.length);
    ctx.fillStyle = racer.def.kart;
    ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  const [px, py] = pointAt(state.player.z / state.track.length);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e33f2e'; ctx.lineWidth = 2.4; ctx.stroke();
}

function drawStandingsTower(ctx, state) {
  const order = standings(state);
  const x = VIEW_W - 196;
  const y = 14;
  const rowH = 19;
  roundRect(ctx, x, y, 182, rowH * order.length + 30, 10, 'rgba(14,16,34,0.66)', 'rgba(255,255,255,0.35)');
  panelText(ctx, 'STANDINGS', x + 12, y + 19, 12, '#ffd94d', 'left');
  panelText(ctx, state.track.def.name, x + 170, y + 19, 9, '#a8dcff', 'right');
  order.forEach((racer, i) => {
    const ry = y + 28 + i * rowH;
    if (racer.index === 0) {
      roundRect(ctx, x + 5, ry - 2, 172, rowH - 1, 5, 'rgba(255,207,63,0.85)', null);
    }
    ctx.fillStyle = racer.def.kart;
    ctx.beginPath(); ctx.arc(x + 20, ry + 7, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    panelText(ctx, (i + 1) + '', x + 8, ry + 12, 11, racer.index === 0 ? '#3a2a00' : '#ffffff', 'left');
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = racer.index === 0 ? '#3a2a00' : '#f4f6ff';
    ctx.fillText(racer.name, x + 32, ry + 12);
    if (state.crownHolder === racer.index) {
      drawEmberCrown(ctx, x + 162, ry + 8, 17, state.time, racer.crownHeat);
    } else if (racer.finished) {
      panelText(ctx, 'FIN', x + 170, ry + 12, 9, '#2ee6a8', 'right');
    }
  });
}

function drawCrownMeter(ctx, state) {
  const holder = state.racers[state.crownHolder];
  const x = VIEW_W / 2 - 190;
  const y = 12;
  roundRect(ctx, x, y, 380, 46, 12, 'rgba(40,24,4,0.72)', 'rgba(255,180,0,0.8)');
  drawEmberCrown(ctx, x + 30, y + 24, 34, state.time, holder ? holder.crownHeat : 0);
  if (!holder) {
    panelText(ctx, 'THE EMBER CROWN AWAITS A LEADER', x + 56, y + 29, 13, '#ffe9a8', 'left');
    return;
  }
  const mine = holder.index === 0;
  panelText(ctx, mine ? 'CROWN DRAFT: YOU LEAD! +SPEED' : 'CROWN DRAFT: ' + holder.name + ' LEADS',
    x + 56, y + 20, 13, mine ? '#ffd94d' : '#ffe9a8', 'left');
  // heat bar
  const barX = x + 56, barY = y + 27, barW = 250;
  roundRect(ctx, barX, barY, barW, 10, 5, 'rgba(0,0,0,0.55)', null);
  const heat = Math.min(100, holder.crownHeat) / 100;
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#ffb400'); grad.addColorStop(0.7, '#ff7a2e'); grad.addColorStop(1, '#ff2e2e');
  if (heat > 0.01) roundRect(ctx, barX, barY, barW * heat, 10, 5, grad, null);
  panelText(ctx, 'HEAT', barX + barW + 8, barY + 10, 10, '#ffb400', 'left');
  if (mine) panelText(ctx, 'C = drop crown', x + 370, y + 20, 10, '#ffffff', 'right');
}

function drawPlayerCluster(ctx, state) {
  const p = state.player;
  // position + lap + clock, top-left
  roundRect(ctx, 14, 12, 196, 96, 12, 'rgba(14,16,34,0.66)', 'rgba(255,255,255,0.35)');
  const place = positionOf(state, p);
  panelText(ctx, ordinal(place), 28, 62, 44, place === 1 ? '#ffd94d' : '#ffffff', 'left');
  panelText(ctx, '/ ' + state.racers.length, 118, 62, 17, '#a8dcff', 'left');
  const lap = Math.min(state.track.def.laps, Math.max(1, p.lap));
  panelText(ctx, 'LAP ' + lap + ' / ' + state.track.def.laps, 28, 88, 16, '#ffffff', 'left');
  panelText(ctx, formatRaceTime(state.time), 196, 88, 15, '#a8dcff', 'right');
  panelText(ctx, state.mode === 'ghost' ? 'GHOST TRIAL' : state.track.def.place.toUpperCase(), 28, 30, 10, '#ffd94d', 'left');

  // speed + drift + slipstream, bottom-left above the pedals
  const bx = 14, by = 244;
  roundRect(ctx, bx, by, 196, 136, 12, 'rgba(14,16,34,0.62)', 'rgba(255,255,255,0.30)');
  const kmh = Math.round(p.speed / MAX_SPEED * 148);
  panelText(ctx, kmh + '', bx + 16, by + 44, 38, '#ffffff', 'left');
  panelText(ctx, 'km/h', bx + 16, by + 62, 12, '#a8dcff', 'left');
  if (p.boostT > 0) panelText(ctx, 'BOOST!', bx + 182, by + 26, 14, '#ffb400', 'right');
  if (p.starT > 0) panelText(ctx, 'SALT STAR!', bx + 182, by + 46, 12, '#fff3b0', 'right');
  if (p.shieldT > 0) panelText(ctx, 'SHIELD', bx + 182, by + 62, 11, '#8fd8ff', 'right');
  // drift charge bar with tier colours
  panelText(ctx, 'DRIFT', bx + 16, by + 80, 11, '#a8dcff', 'left');
  const tierColours = DRIFT_TIERS.map((tier) => tier.colour);
  roundRect(ctx, bx + 16, by + 86, 164, 11, 5, 'rgba(0,0,0,0.55)', null);
  const driftFrac = p.drifting ? Math.min(1, p.driftCharge / 2.5) : 0;
  if (driftFrac > 0.01) {
    roundRect(ctx, bx + 16, by + 86, 164 * driftFrac, 11, 5, tierColours[p.driftTier], null);
  }
  for (const mark of [0.65 / 2.5, 1.5 / 2.5]) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(bx + 16 + 164 * mark, by + 86, 2, 11);
  }
  panelText(ctx, DRIFT_TIERS[p.driftTier].name,
    bx + 182, by + 80, 11, tierColours[p.driftTier], 'right');
  // slipstream bar
  panelText(ctx, 'SLIP', bx + 16, by + 114, 11, '#a8dcff', 'left');
  roundRect(ctx, bx + 16, by + 120, 164, 9, 4, 'rgba(0,0,0,0.55)', null);
  if (p.slipCharge > 0.01) {
    roundRect(ctx, bx + 16, by + 120, 164 * Math.min(1, p.slipCharge), 9, 4, '#8fd8ff', null);
  }
  if (p.slipTarget >= 0) {
    panelText(ctx, 'drafting ' + state.racers[p.slipTarget].name, bx + 182, by + 114, 10, '#8fd8ff', 'right');
  }
}

function drawItemSlot(ctx, state) {
  const p = state.player;
  const x = VIEW_W - 348;
  const y = 326;
  roundRect(ctx, x, y, 104, 104, 14, 'rgba(14,16,34,0.66)', 'rgba(255,255,255,0.4)');
  panelText(ctx, 'ITEM', x + 52, y + 18, 11, '#a8dcff', 'center');
  if (p.roulette > 0) {
    const spin = ITEMS[Math.floor(state.time * 14) % ITEMS.length];
    drawItemGlyph(ctx, spin.glyph, x + 52, y + 56, 56, spin.colour);
    panelText(ctx, '...', x + 52, y + 96, 13, '#ffffff', 'center');
  } else if (p.item) {
    const pulse = 1 + Math.sin(state.time * 6) * 0.05;
    ctx.save();
    ctx.translate(x + 52, y + 54);
    ctx.scale(pulse, pulse);
    drawItemGlyph(ctx, p.item.glyph, 0, 0, 58, p.item.colour);
    ctx.restore();
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.item.name.toUpperCase(), x + 52, y + 96);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(x + 22, y + 28, 60, 48);
    ctx.setLineDash([]);
    panelText(ctx, 'hit a box!', x + 52, y + 96, 11, '#a8dcff', 'center');
  }
  // shell coins purse above the slot, clear of the pedals
  roundRect(ctx, x - 6, y - 40, 116, 30, 9, 'rgba(14,16,34,0.62)', 'rgba(255,217,77,0.55)');
  drawShellCoin(ctx, x + 14, y - 25, 24, state.time, 1);
  panelText(ctx, 'x ' + p.coins, x + 32, y - 18, 15, '#ffd94d', 'left');
}

function drawTouchPedals(ctx, pressed) {
  for (const button of TOUCH_BUTTONS) {
    const active = pressed && pressed[button.id];
    roundRect(ctx, button.x, button.y, button.w, button.h, 14,
      active ? 'rgba(255,207,63,0.75)' : 'rgba(14,16,34,0.45)',
      'rgba(255,255,255,0.45)');
    panelText(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 6,
      button.label.length > 2 ? 13 : 22, active ? '#3a2a00' : '#ffffff', 'center');
  }
}

function drawWeather(ctx, state) {
  const kind = state.track.def.event;
  if (kind === 'monsoon' && state.eventActive > 0) {
    ctx.strokeStyle = 'rgba(190,225,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const random = seededRandom(Math.floor(state.time * 24));
    for (let i = 0; i < 150; i++) {
      const rx = random() * VIEW_W;
      const ry = random() * VIEW_H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + state.windDir * 14, ry + 26);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,110,140,0.18)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (kind === 'ash' && state.eventActive > 0) {
    const random = seededRandom(Math.floor(state.time * 12));
    ctx.fillStyle = 'rgba(220,215,230,0.8)';
    for (let i = 0; i < 170; i++) {
      const ax = (random() * VIEW_W + state.time * 26) % VIEW_W;
      const ay = (random() * VIEW_H + state.time * 44) % VIEW_H;
      ctx.beginPath(); ctx.arc(ax, ay, 1.6 + random() * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(50,45,80,0.16)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (kind === 'lava') {
    const glow = ctx.createLinearGradient(0, VIEW_H, 0, VIEW_H - 130);
    glow.addColorStop(0, 'rgba(255,90,30,0.20)');
    glow.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, VIEW_H - 130, VIEW_W, 130);
  }
  // speed lines at full boost
  const p = state.player;
  if (p.boostT > 0 && p.speed > MAX_SPEED * 0.95) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    const random = seededRandom(Math.floor(state.time * 30));
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const side = random() < 0.5 ? 0 : 1;
      const sx = side ? VIEW_W - random() * 190 : random() * 190;
      const sy = random() * VIEW_H;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (side ? 46 : -46), sy + 6);
    }
    ctx.stroke();
  }
}

// Full race frame: backdrop, road, karts, weather, HUD.
export function drawRace(ctx, state, pressed) {
  const player = state.player;
  const seg = segmentAt(state.track, player.z);
  if (state._skyOffset === undefined) { state._skyOffset = 0; state._hillOffset = 0; }
  state._skyOffset += seg.curve * (player.speed / MAX_SPEED) * 1.9;
  state._hillOffset += seg.curve * (player.speed / MAX_SPEED) * 4.2;

  drawBackdrop(ctx, state, state._skyOffset, state._hillOffset);
  const { kartScreen } = drawRoadAndSprites(ctx, state);

  // the player's kart, big at the bottom, leaning and bouncing
  const speedRatio = player.speed / MAX_SPEED;
  const bounce = Math.abs(Math.sin(state.time * 16)) * 3.2 * speedRatio;
  const offroadShake = Math.abs(player.x) > 1 && speedRatio > 0.25
    ? Math.sin(state.time * 47) * 2.4 : 0;
  const playerScreenX = VIEW_W / 2 + player.x * ROAD_WORLD * 0.20 * CAMERA_DEPTH / CAMERA_HEIGHT * VIEW_W / 2
    + (player.lean || 0) * 9;
  drawKart(ctx, playerScreenX, VIEW_H - 10 - bounce + offroadShake, 284, RACERS[0], {
    lean: player.lean || 0, time: state.time,
    boost: player.boostT > 0, spin: player.spinT > 0 ? state.time : 0,
    crown: state.crownHolder === 0, crownHeat: player.crownHeat,
    shield: player.shieldT > 0, star: player.starT > 0,
  });
  if (player.drifting) {
    const colours = ['#bfe8ff', '#4db8ff', '#ffd94d', '#c77dff'];
    for (let i = 0; i < 7; i++) {
      const sx = playerScreenX - player.driftDir * (95 + Math.random() * 70);
      const sy = VIEW_H - 26 - Math.random() * 26;
      drawSparkle(ctx, sx, sy, 5 + Math.random() * 7, colours[player.driftTier]);
    }
  }

  drawWeather(ctx, state);

  // rival dialog bubble anchored to its kart when visible
  if (state.dialog) {
    const spot = kartScreen.get(state.dialog.racerIndex);
    const racer = state.racers[state.dialog.racerIndex];
    const bx = spot ? Math.max(170, Math.min(VIEW_W - 380, spot.x)) : VIEW_W * 0.36;
    const by = spot ? Math.max(246, spot.y - 16) : 262;
    drawSpeechBubble(ctx, bx, by, racer.name + ': ' + state.dialog.text, 240);
  }

  drawPlayerCluster(ctx, state);
  if (state.mode !== 'ghost') drawStandingsTower(ctx, state);
  else {
    roundRect(ctx, VIEW_W - 330, 14, 316, 64, 12, 'rgba(14,16,34,0.66)', 'rgba(255,255,255,0.35)');
    panelText(ctx, 'GHOST TIME TRIAL', VIEW_W - 172, 40, 16, '#cfd8ff', 'center');
    panelText(ctx, state.ghostSamples ? 'beat your best ghost!' : 'set a ghost time!', VIEW_W - 172, 62, 13, '#ffffff', 'center');
  }
  drawCrownMeter(ctx, state);
  drawMinimap(ctx, state, 226, 352, 168, 112);
  drawItemSlot(ctx, state);
  drawTouchPedals(ctx, pressed);

  // centre banner + countdown
  if (!state.started) {
    const count = Math.ceil(state.countdown);
    ctx.fillStyle = 'rgba(10,10,26,0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panelText(ctx, state.track.def.name, VIEW_W / 2, 118, 40, '#ffffff', 'center');
    panelText(ctx, state.track.def.tagline, VIEW_W / 2, 148, 17, '#ffd94d', 'center');
    panelText(ctx, count > 0 ? count + '' : 'GO!', VIEW_W / 2, 268, 104,
      count > 0 ? '#ff5d5d' : '#2ee6a8', 'center');
    panelText(ctx, 'Arrows/WASD drive · SPACE drift · E item · C drop crown',
      VIEW_W / 2, 316, 15, '#ffffff', 'center');
  } else if (state.banner && state.time < state.bannerUntil) {
    const age = state.bannerUntil - state.time;
    const scaleIn = Math.min(1, (2.4 - age) * 6 + 0.2);
    ctx.save();
    ctx.translate(VIEW_W / 2, 150);
    ctx.scale(scaleIn, scaleIn);
    ctx.font = 'bold 34px Verdana, sans-serif';
    const w = ctx.measureText(state.banner).width + 52;
    roundRect(ctx, -w / 2, -30, w, 52, 14, 'rgba(20,14,40,0.82)', 'rgba(255,217,77,0.9)');
    panelText(ctx, state.banner, 0, 8, 30, '#ffd94d', 'center');
    ctx.restore();
  }
  void shade;
}
