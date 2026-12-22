// Caldera Crown GP — game shell: screens, input (keyboard + mouse),
// save slots, cup progression, ghost time-trial storage, audio cues and
// the deterministic staged scenes used for the entry screenshots.

import { RACERS, ITEMS, TRACKS, UPGRADES, CUP_POINTS, GRADE_LADDER } from './data.js';
import {
  createRace, stepRace, standings, spawnParticles, SEGMENT_LENGTH, MAX_SPEED,
} from './race.js';
import { drawRace, TOUCH_BUTTONS, VIEW_W, VIEW_H } from './render.js';
import {
  drawTitleScreen, drawCupMapScreen, drawShopScreen, drawResultsScreen, drawPodiumScreen,
} from './screens.js';
import { startMusic, setEngine, silenceEngine, playEffect, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const SLOT_KEY = 'caldera-crown-gp-slot-';
const GHOST_KEY = 'caldera-crown-gp-ghost-';

function freshCup() {
  return {
    raceIndex: 0,
    points: RACERS.map(() => 0),
    racePoints: [],
    coins: 14,
    upgrades: {},
  };
}

function loadSlot(index) {
  try {
    const raw = localStorage.getItem(SLOT_KEY + index);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function saveSlot(index, cup) {
  try {
    localStorage.setItem(SLOT_KEY + index, JSON.stringify(cup));
  } catch (err) { /* storage unavailable: play on without saving */ }
}

function loadGhost(trackIndex) {
  try {
    const raw = localStorage.getItem(GHOST_KEY + trackIndex);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

const game = {
  screen: 'title',
  time: 0,
  slots: [loadSlot(0), loadSlot(1), loadSlot(2)],
  selectedSlot: 0,
  cup: freshCup(),
  race: null,
  raceTrack: 0,
  raceMode: 'cup',
  ghostTrack: 0,
  showHow: false,
  hover: null,
  buttons: [],
  notice: '',
  paused: false,
  finishTimer: 0,
  resultsOrder: null,
  coinsEarned: 0,
  keys: {},
  pedals: {},
  audioStarted: false,
};

function gradeFor(points, racesDone) {
  const projected = racesDone > 0 ? points * 4 / racesDone : points;
  return GRADE_LADDER.find((row) => projected >= row.min) || GRADE_LADDER[GRADE_LADDER.length - 1];
}

function ensureAudio() {
  if (game.audioStarted) return;
  game.audioStarted = true;
  startMusic(game.screen === 'race' ? game.raceTrack : -1);
}

function startRace(trackIndex, mode) {
  game.raceTrack = trackIndex;
  game.raceMode = mode;
  const ghost = mode === 'ghost' ? loadGhost(trackIndex) : null;
  game.race = createRace(trackIndex, {
    mode,
    upgrades: game.cup.upgrades,
    ghostSamples: ghost ? ghost.samples : null,
  });
  game.screen = 'race';
  game.paused = false;
  game.finishTimer = 0;
  game.resultsOrder = null;
  if (game.audioStarted) startMusic(trackIndex);
}

function finishCupRace() {
  const race = game.race;
  const order = standings(race).map((r) => r.index);
  game.resultsOrder = order;
  order.forEach((racerIndex, place) => {
    game.cup.points[racerIndex] += CUP_POINTS[place];
  });
  game.cup.racePoints[game.raceTrack] = CUP_POINTS[order.indexOf(0)];
  game.coinsEarned = race.player.coins;
  game.cup.coins += race.player.coins;
  game.cup.raceIndex = game.raceTrack + 1;
  saveSlot(game.selectedSlot, game.cup);
  game.slots[game.selectedSlot] = game.cup;
  game.screen = 'results';
  silenceEngine();
  if (game.audioStarted) startMusic(-1);
  playEffect('fanfare');
}

function finishGhostRace() {
  const race = game.race;
  const previous = loadGhost(game.raceTrack);
  const beaten = !previous || race.time < previous.time;
  if (beaten) {
    try {
      localStorage.setItem(GHOST_KEY + game.raceTrack, JSON.stringify({
        time: race.time, samples: race.ghostRecord,
      }));
    } catch (err) { /* ignore */ }
    game.notice = 'New ghost saved on ' + TRACKS[game.raceTrack].name + ' — ' +
      race.time.toFixed(1) + 's. Race it again from the title!';
  } else {
    game.notice = 'Ghost wins this time (' + previous.time.toFixed(1) + 's vs your ' +
      race.time.toFixed(1) + 's).';
  }
  game.screen = 'title';
  silenceEngine();
  if (game.audioStarted) startMusic(-1);
  playEffect(beaten ? 'fanfare' : 'lap');
}

// ---------------------------------------------------------------- input
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift',
};

window.addEventListener('keydown', (event) => {
  ensureAudio();
  if (KEYMAP[event.code]) {
    game.keys[KEYMAP[event.code]] = true;
    event.preventDefault();
  }
  if (event.code === 'KeyE' || event.code === 'Enter') game.keys.itemPressed = true;
  if (event.code === 'KeyC') game.keys.crownPressed = true;
  if (event.code === 'KeyP' && game.screen === 'race') game.paused = !game.paused;
  if (event.code === 'KeyM') game.notice = toggleMute() ? 'Sound off (M to unmute)' : 'Sound on';
  if (event.code === 'Escape' && game.screen === 'race') {
    game.screen = 'title';
    silenceEngine();
    if (game.audioStarted) startMusic(-1);
  }
});
window.addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) game.keys[KEYMAP[event.code]] = false;
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}

function buttonAt(point) {
  return game.buttons.find((b) =>
    point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  const hit = buttonAt(point);
  game.hover = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const point = canvasPoint(event);
  if (game.screen === 'race') {
    for (const pedal of TOUCH_BUTTONS) {
      if (point.x >= pedal.x && point.x <= pedal.x + pedal.w &&
          point.y >= pedal.y && point.y <= pedal.y + pedal.h) {
        game.pedals[pedal.id] = true;
        if (pedal.id === 'item') game.keys.itemPressed = true;
      }
    }
    return;
  }
  const hit = buttonAt(point);
  if (hit) activateButton(hit.id);
});
window.addEventListener('mouseup', () => { game.pedals = {}; });
canvas.addEventListener('touchstart', (event) => {
  event.preventDefault();
  const touch = event.changedTouches[0];
  canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: touch.clientX, clientY: touch.clientY }));
}, { passive: false });
canvas.addEventListener('touchend', (event) => {
  event.preventDefault();
  game.pedals = {};
}, { passive: false });

function activateButton(id) {
  playEffect('click');
  if (id.startsWith('slot')) {
    game.selectedSlot = Number(id.slice(4));
    return;
  }
  if (id.startsWith('buy:')) {
    const upgradeId = id.slice(4);
    const upgrade = game.cup && upgradeById(upgradeId);
    if (!upgrade) return;
    const level = game.cup.upgrades[upgradeId] || 0;
    if (level >= 3) return;
    const cost = upgrade.cost[level];
    if (game.cup.coins >= cost) {
      game.cup.coins -= cost;
      game.cup.upgrades[upgradeId] = level + 1;
      saveSlot(game.selectedSlot, game.cup);
      playEffect('buy');
    } else {
      playEffect('denied');
    }
    return;
  }
  switch (id) {
    case 'startCup': {
      const saved = game.slots[game.selectedSlot];
      game.cup = saved && saved.raceIndex < 4 ? saved : freshCup();
      if (!saved || saved.raceIndex >= 4) saveSlot(game.selectedSlot, game.cup);
      game.screen = 'map';
      break;
    }
    case 'ghost':
      game.cup = game.slots[game.selectedSlot] || freshCup();
      startRace(game.ghostTrack, 'ghost');
      break;
    case 'how': game.showHow = true; break;
    case 'closeHow': game.showHow = false; break;
    case 'toShop': game.screen = 'shop'; break;
    case 'shopDone': game.screen = 'map'; break;
    case 'toTitle': game.screen = 'title'; break;
    case 'toRace': startRace(Math.min(3, game.cup.raceIndex), 'cup'); break;
    case 'resultsNext': game.screen = 'shop'; break;
    case 'toPodium': {
      game.resultsOrder = RACERS.map((r, i) => i)
        .sort((a, b) => game.cup.points[b] - game.cup.points[a]);
      game.screen = 'podium';
      playEffect('fanfare');
      break;
    }
    case 'podiumTitle':
      game.slots[game.selectedSlot] = null;
      try { localStorage.removeItem(SLOT_KEY + game.selectedSlot); } catch (err) { /* ignore */ }
      game.screen = 'title';
      break;
    default:
      if (id.startsWith('track')) game.ghostTrack = Number(id.slice(5));
  }
}

function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id);
}

// ---------------------------------------------------------------- race loop
function currentInput() {
  return {
    left: !!(game.keys.left || game.pedals.left),
    right: !!(game.keys.right || game.pedals.right),
    up: !!(game.keys.up || game.pedals.gas),
    down: !!(game.keys.down || game.pedals.brake),
    drift: !!(game.keys.drift || game.pedals.drift),
    itemPressed: !!game.keys.itemPressed,
    crownPressed: !!game.keys.crownPressed,
  };
}

function playRaceCues(state) {
  if (!game.audioStarted) return;
  if (state.countEvent > 0) playEffect('countBeep');
  if (state.countEvent === 0 && state.started) playEffect('countGo');
  if (state.boxPicked) playEffect('roulette');
  if (state.itemGranted) playEffect('itemBox');
  if (state.coinPicked) playEffect('coin');
  if (state.driftTierUp) playEffect('driftTier');
  if (state.driftReleased || state.slipFired) playEffect('boost');
  if (state.crownEvent) playEffect(state.crownEvent);
  if (state.lapEvent) playEffect('lap');
  if (state.weatherEvent) playEffect('splash');
  if (state.itemUsed) {
    const kind = state.itemUsed.kind;
    playEffect(kind === 'boost' || kind === 'star' ? 'boost'
      : kind === 'shot' ? 'shellFire'
      : kind === 'shield' ? 'shield'
      : kind === 'wave' || kind === 'squall' ? 'splash' : 'itemBox');
  }
  setEngine(state.player.speed / MAX_SPEED, state.player.drifting);
}

function stepGame(dt) {
  game.time += dt;
  if (game.screen !== 'race' || !game.race || game.paused) return;
  const state = game.race;
  const input = currentInput();
  const subSteps = 2;
  for (let i = 0; i < subSteps; i++) {
    stepRace(state, i === 0 ? input : { ...input, itemPressed: false, crownPressed: false }, dt / subSteps);
  }
  game.keys.itemPressed = false;
  game.keys.crownPressed = false;
  playRaceCues(state);
  if (state.finished) {
    game.finishTimer += dt;
    if (game.finishTimer > 2.6) {
      if (game.raceMode === 'ghost') finishGhostRace();
      else finishCupRace();
    }
  }
}

function drawGame() {
  game.buttons = [];
  if (game.screen === 'title') {
    game.buttons = drawTitleScreen(ctx, {
      time: game.time, slots: game.slots, selectedSlot: game.selectedSlot,
      hover: game.hover, showHow: game.showHow,
    });
    // track cards double as the ghost-trial track picker
    TRACKS.forEach((track, i) => {
      game.buttons.push({ id: 'track' + i, x: 356 + i * 146, y: 300, w: 136, h: 80 });
      if (game.ghostTrack === i) {
        ctx.strokeStyle = '#8fd8ff';
        ctx.lineWidth = 3;
        ctx.strokeRect(356 + i * 146, 300, 136, 80);
      }
    });
    if (game.notice) {
      ctx.font = 'bold 15px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(16,18,40,0.85)';
      const w = ctx.measureText(game.notice).width + 36;
      ctx.fillRect(VIEW_W / 2 - w / 2, 392, w, 34);
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(game.notice, VIEW_W / 2, 414);
    }
  } else if (game.screen === 'map') {
    game.buttons = drawCupMapScreen(ctx, { time: game.time, cup: game.cup, hover: game.hover });
  } else if (game.screen === 'shop') {
    game.buttons = drawShopScreen(ctx, { time: game.time, cup: game.cup, hover: game.hover });
  } else if (game.screen === 'results') {
    game.buttons = drawResultsScreen(ctx, {
      time: game.time, cup: game.cup, order: game.resultsOrder,
      trackIndex: game.raceTrack, coinsEarned: game.coinsEarned,
      grade: gradeFor(game.cup.points[0], game.cup.raceIndex),
      hover: game.hover,
    });
  } else if (game.screen === 'podium') {
    game.buttons = drawPodiumScreen(ctx, {
      time: game.time, cup: game.cup, order: game.resultsOrder, hover: game.hover,
    });
  } else if (game.screen === 'race' && game.race) {
    drawRace(ctx, game.race, {
      left: game.pedals.left, right: game.pedals.right, drift: game.pedals.drift,
      item: game.pedals.item, gas: game.pedals.gas, brake: game.pedals.brake,
    });
    if (game.paused) {
      ctx.fillStyle = 'rgba(10,10,26,0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.font = 'bold 44px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PAUSED', VIEW_W / 2, 220);
      ctx.font = 'bold 16px Verdana, sans-serif';
      ctx.fillText('P to resume · ESC to quit to title', VIEW_W / 2, 256);
    }
    if (game.race.finished) {
      ctx.font = 'bold 40px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,10,26,0.45)';
      ctx.fillRect(VIEW_W / 2 - 260, 96, 520, 64);
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('FINISH!', VIEW_W / 2, 142);
    }
  }
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 0.016);
  lastTimestamp = timestamp;
  stepGame(dt);
  drawGame();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- shots
// Deterministic staged scenes for the entry screenshots: ?shot=1..4.
// Each stages a dense mid-race moment with the game's own renderer.
function stageShot(which) {
  const trackIndex = which - 1;
  game.cup = freshCup();
  game.cup.coins = 37;
  game.cup.upgrades = { grip: 2, engine: 1, fin: 2 };
  startRace(trackIndex, 'cup');
  const state = game.race;
  const seg = SEGMENT_LENGTH;
  const length = state.track.length;
  state.started = true;
  state.countdown = 0;

  const place = (racerIndex, z, x, speedRatio) => {
    const racer = state.racers[racerIndex];
    racer.z = z;
    racer.x = x;
    racer.speed = MAX_SPEED * speedRatio;
    racer.lap = Math.floor(Math.max(0, z) / length) + 1;
    return racer;
  };
  const cluster = (baseZ, layout) => {
    layout.forEach(([racerIndex, dzSeg, x, speedRatio]) => {
      place(racerIndex, baseZ + dzSeg * seg, x, speedRatio);
    });
  };

  if (which === 1) {
    // Caldera cover: violet drift, crowned leader ahead, item boxes, vents.
    state.time = 64.2;
    const base = length + 21 * seg;
    cluster(base, [
      [0, 0, 0.18, 0.97], [1, 12, -0.25, 0.99], [10, 7.5, 0.55, 0.96],
      [4, 4.5, -0.62, 0.95], [2, -3, 0.35, 0.98], [6, -6, -0.5, 0.94],
      [8, -9, -0.1, 0.99], [3, -12, 0.6, 0.92], [5, -15, 0.78, 0.93],
      [7, -18, -0.2, 0.91], [9, -21, 0.5, 1.0], [11, -25, 0.1, 0.90],
    ]);
    state.track.segments[34].hazard = { kind: 'vent', x: -0.55, phase: 1 };
    state.track.segments[34].sprites.push({ type: 'vent', offset: -1.5, seed: 4 });
    const p = state.player;
    p.drifting = true; p.driftDir = 1; p.driftCharge = 2.7; p.driftTier = 3; p.lean = 1.15;
    p.item = ITEMS[0]; p.coins = 17;
    state.crownHolder = 1;
    state.racers[1].crownHeat = 58;
    state.banner = 'LAP 2 / 3';
    state.bannerUntil = state.time + 2;
    state.dialog = { racerIndex: 10, text: 'The mountain likes me. It told me so.', until: state.time + 3 };
    spawnParticles(state, 'spark', p.z, p.x, 26, '#c77dff');
    spawnParticles(state, 'flame', state.racers[1].z, state.racers[1].x, 12, '#ffb400');
  } else if (which === 2) {
    // Mangrove monsoon: rain, net trap and shell in flight, dialog, tower.
    state.time = 88.6;
    const base = length + 74 * seg;
    cluster(base, [
      [0, 0, -0.15, 0.94], [7, 13.5, 0.3, 0.96], [3, 9.5, -0.45, 0.95],
      [9, 6, 0.72, 0.93], [5, 3.5, 0.58, 0.92], [1, -4, 0.15, 0.98],
      [2, -8, -0.3, 0.97], [10, -11, -0.65, 0.91], [4, -14, 0.55, 0.99],
      [6, -17, 0.05, 0.90], [8, -20, -0.05, 1.0], [11, -24, -0.35, 0.89],
    ]);
    const p = state.player;
    p.item = ITEMS[2]; p.coins = 23; p.lean = -0.5;
    p.shieldT = 8;
    state.crownHolder = 7;
    state.racers[7].crownHeat = 41;
    state.eventActive = 5;
    state.windDir = 1;
    state.traps.push({ z: base + 4.6 * seg, x: -0.58, owner: 3, life: 20 });
    state.projectiles.push({
      z: base + 7.6 * seg, x: 0.05, speed: MAX_SPEED * 1.5, owner: 0, target: 7, life: 5,
    });
    state.banner = 'MONSOON SQUALL!';
    state.bannerUntil = state.time + 2;
    state.dialog = { racerIndex: 3, text: 'The river always collects its toll, child.', until: state.time + 3 };
    spawnParticles(state, 'splash', p.z + 3 * seg, p.x, 20, '#8fd8ff');
  } else if (which === 3) {
    // Saltpan speed: slipstream cone, Salt Star, mirage gate, final lap.
    state.time = 121.4;
    const base = 2 * length + 41 * seg;
    cluster(base, [
      [0, 0, -0.08, 1.08], [4, 6, 0.34, 1.0], [8, 11.5, -0.45, 0.99],
      [1, -4, 0.45, 1.0], [2, -7, -0.6, 0.95], [10, -10, -0.15, 1.01],
      [6, -13, 0.55, 0.93], [3, -16, 0.3, 0.98], [7, -19, -0.25, 0.92],
      [5, -22, -0.55, 0.99], [9, -25, 0.2, 0.91], [11, -29, -0.5, 0.90],
    ]);
    const p = state.player;
    p.starT = 4.2; p.boostT = 3.4; p.coins = 31;
    p.slipTarget = 4; p.slipCharge = 0.72;
    p.item = ITEMS[7];
    state.crownHolder = 8;
    state.racers[8].crownHeat = 66;
    state.banner = 'FINAL LAP!';
    state.bannerUntil = state.time + 2;
    state.dialog = { racerIndex: 4, text: 'Blink and I am a mirage, darling.', until: state.time + 3 };
    spawnParticles(state, 'spark', p.z, p.x, 24, '#fff3b0');
  } else {
    // Obsidian Falls finish: chequered line, arch, crown heat, confetti.
    state.time = 149.8;
    const base = 3 * length - 13 * seg;
    cluster(base, [
      [0, 0, 0.1, 1.02], [6, 9, -0.35, 0.99], [4, 4.5, 0.55, 1.01],
      [1, -3, 0.62, 0.96], [10, -6, -0.1, 1.0], [2, -9, -0.55, 0.94],
      [8, -12, 0.3, 1.0], [3, -15, 0.15, 0.92], [7, -18, -0.5, 0.99],
      [5, -21, -0.3, 0.91], [9, -24, 0.6, 0.98], [11, -28, 0.45, 0.90],
    ]);
    const p = state.player;
    p.boostT = 1.6; p.coins = 42; p.item = ITEMS[0];
    state.crownHolder = 6;
    state.racers[6].crownHeat = 84;
    state.eventActive = 6;
    state.projectiles.push({
      z: base + 6.5 * seg, x: -0.1, speed: MAX_SPEED * 1.5, owner: 0, target: 6, life: 5,
    });
    state.banner = 'FINISH IN SIGHT — STEAL THE CROWN!';
    state.bannerUntil = state.time + 2;
    state.dialog = { racerIndex: 6, text: 'I mapped this falls road in my sleep.', until: state.time + 3 };
    spawnParticles(state, 'confetti', base + 10 * seg, 0, 40, '#ffd94d');
    spawnParticles(state, 'spark', p.z, p.x, 18, '#ffb400');
  }
  game.time = state.time;
  drawGame();
  window.__shotReady = true;
}

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot || params.get('screen')) document.body.classList.add('shot');
if (shot >= 1 && shot <= 4) {
  stageShot(shot);
} else if (params.get('screen') === 'map' || params.get('screen') === 'shop' ||
           params.get('screen') === 'results' || params.get('screen') === 'podium') {
  // Staged menu screens for review captures.
  game.cup = freshCup();
  game.cup.raceIndex = 2;
  game.cup.coins = 46;
  game.cup.upgrades = { grip: 2, engine: 1, fin: 1, polish: 1 };
  game.cup.points = [27, 24, 19, 15, 22, 11, 17, 13, 20, 9, 25, 6];
  game.cup.racePoints = [15, 12];
  game.resultsOrder = [0, 10, 1, 4, 8, 2, 6, 3, 7, 5, 9, 11];
  game.coinsEarned = 19;
  game.raceTrack = 1;
  game.screen = params.get('screen');
  game.time = 12.5;
  drawGame();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
