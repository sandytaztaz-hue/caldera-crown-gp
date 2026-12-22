// Caldera Crown GP — race simulation: pseudo-3D track building, kart
// physics, rival AI, the Crown Draft, drift-charge tiers, slipstream,
// eight items, island events, laps and standings. Pure logic, no drawing,
// so the same code can be playtested headlessly in Node.

import { RACERS, ITEMS, TRACKS, RIVAL_LINES, seededRandom } from './data.js';

export const SEGMENT_LENGTH = 240;
export const ROAD_HALF_WIDTH = 1; // kart x is measured in road half-widths
export const MAX_SPEED = 11800;
const ACCEL = MAX_SPEED / 4.2;
const BRAKE = -MAX_SPEED / 1.1;
const DECEL = -MAX_SPEED / 6;
const OFFROAD_LIMIT = MAX_SPEED * 0.34;
const CENTRIFUGAL = 0.34;

// ---------------------------------------------------------------- track
// Expand a track's section list into segments with eased curves and hills,
// then dress the roadside: props, item-box rows, shell-coin arcs, hazards.
export function buildTrack(trackIndex) {
  const def = TRACKS[trackIndex];
  const segments = [];
  let lastY = 0;
  let lastCurve = 0;
  const pushSegment = (curve, y) => {
    const index = segments.length;
    segments.push({
      index, curve, y1: lastY, y2: y,
      sprites: [], boxes: [], coins: [], hazard: null, gate: null,
      band: Math.floor(index / 3) % 2 === 0,
    });
    lastY = y;
  };
  for (const [count, curve, hill] of def.sections) {
    const startY = lastY;
    const endY = lastY + hill * SEGMENT_LENGTH * 0.55;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const ease = t * t * (3 - 2 * t);
      const c = lastCurve + (curve - lastCurve) * Math.min(1, t * 2.2);
      pushSegment(c, startY + (endY - startY) * ease);
    }
    lastCurve = curve;
  }
  // Close the loop: bleed the total climb back to zero across the lap.
  const totalClimb = lastY;
  segments.forEach((seg, i) => {
    const f = i / segments.length;
    seg.y1 -= totalClimb * f;
    seg.y2 -= totalClimb * ((i + 1) / segments.length);
  });
  // Smooth the seam so the start line is flat.
  for (let i = 0; i < 14; i++) {
    const seg = segments[segments.length - 14 + i];
    const f = i / 14;
    seg.y1 *= 1 - f; seg.y2 *= 1 - f;
    segments[i].y1 *= f; segments[i].y2 *= f;
  }

  const random = seededRandom(1234 + trackIndex * 777);
  const n = segments.length;
  for (let i = 6; i < n; i++) {
    const seg = segments[i];
    // Roadside dressing, denser near the start/finish straight.
    if (i % 2 === 0 || random() < 0.4) {
      const type = def.sprites[Math.floor(random() * def.sprites.length)];
      seg.sprites.push({ type, offset: -(1.7 + random() * 1.6), seed: random() * 10 });
    }
    if (i % 2 === 1 || random() < 0.4) {
      const type = def.sprites[Math.floor(random() * def.sprites.length)];
      seg.sprites.push({ type, offset: 1.7 + random() * 1.6, seed: random() * 10 });
    }
    if (i % 46 === 20) seg.sprites.push({ type: 'stand', offset: i % 92 === 20 ? -3.4 : 3.4, seed: random() * 10 });
    if (i % 30 === 12) seg.sprites.push({ type: 'banner', offset: -1.45, seed: random() * 10 });
    if (i % 30 === 27) seg.sprites.push({ type: 'banner', offset: 1.45, seed: random() * 10 });
    // Item-box rows of four across the road.
    if (i % 52 === 30) {
      for (const bx of [-0.66, -0.22, 0.22, 0.66]) seg.boxes.push({ x: bx, taken: 0, seed: random() * 10 });
    }
    // Shell-coin arcs that reward the racing line.
    if (i % 64 >= 40 && i % 64 < 46) {
      const arcX = Math.sin((i % 64 - 40) / 5 * Math.PI) * 0.55 - seg.curve * 0.06;
      seg.coins.push({ x: Math.max(-0.8, Math.min(0.8, arcX)), taken: false, seed: random() * 10 });
    }
    // Island event furniture.
    if (def.event === 'lava' && i % 58 === 44) {
      seg.hazard = { kind: 'vent', x: (random() - 0.5) * 1.1, phase: random() * 7 };
      seg.sprites.push({ type: 'vent', offset: seg.hazard.x > 0 ? 1.5 : -1.5, seed: random() * 10 });
    }
    if (def.event === 'mirage' && i % 74 === 50) {
      seg.gate = { x: (random() - 0.5) * 0.9, phase: random() * 10 };
    }
  }
  // Start grid dressing.
  segments[2].sprites.push({ type: 'stand', offset: -3.6, seed: 3 });
  segments[2].sprites.push({ type: 'stand', offset: 3.6, seed: 7 });
  segments[8].sprites.push({ type: 'sign', offset: -1.8, seed: 1 });
  segments[8].sprites.push({ type: 'sign', offset: 1.8, seed: 2 });

  return { def, segments, length: n * SEGMENT_LENGTH, count: n };
}

export function segmentAt(track, z) {
  const n = track.count;
  const index = Math.floor(z / SEGMENT_LENGTH) % n;
  return track.segments[(index + n) % n];
}

// ---------------------------------------------------------------- racers
function createRacer(index, gridSlot, upgrades) {
  const def = RACERS[index];
  const row = Math.floor(gridSlot / 3);
  const col = gridSlot % 3;
  return {
    index, def, name: def.name,
    z: -row * SEGMENT_LENGTH * 2.6,
    x: (col - 1) * 0.55,
    speed: 0, lap: 1, finished: false, finishTime: 0,
    item: null, roulette: 0, itemDelay: 0,
    boostT: 0, spinT: 0, shieldT: 0, starT: 0, slowT: 0, magnetT: 0, invulnT: 0,
    drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0,
    slipCharge: 0, slipTarget: -1,
    crownHeat: 0, crownCooldown: 0,
    laneBias: ((index * 37) % 10) / 10 - 0.5,
    wobble: index * 1.7,
    coins: 0, hits: 0, topSpeedBonus: 0,
    upgrades: index === 0 ? upgrades : null,
    lastDialogAt: -99,
  };
}

// A fresh race. Options: { mode: 'cup'|'ghost', upgrades, ghostSamples }.
export function createRace(trackIndex, options) {
  const opts = options || {};
  const track = buildTrack(trackIndex);
  const racers = [];
  const gridOrder = opts.mode === 'ghost' ? [0] : [3, 6, 9, 1, 4, 0, 7, 10, 2, 5, 8, 11];
  gridOrder.forEach((racerIndex, slot) => {
    racers.push(createRacer(racerIndex, slot, opts.upgrades || {}));
  });
  racers.sort((a, b) => a.index - b.index);
  return {
    track, trackIndex, mode: opts.mode || 'cup',
    racers, player: racers[0],
    time: 0, countdown: 3.4, started: false, finished: false,
    crownHolder: -1, crownSince: 0,
    projectiles: [], traps: [], waves: [], particles: [],
    dialog: null, banner: null, bannerUntil: 0,
    eventT: 9, eventActive: 0, windDir: 1,
    ghostSamples: opts.ghostSamples || null,
    ghostRecord: [], ghostClock: 0,
    cameraShake: 0, finalLapAnnounced: false,
    random: seededRandom(9000 + trackIndex * 131),
    results: null,
  };
}

export function standings(state) {
  return [...state.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
}

export function positionOf(state, racer) {
  return standings(state).indexOf(racer) + 1;
}

function upgradeLevel(racer, id) {
  return racer.upgrades ? (racer.upgrades[id] || 0) : 0;
}

function topSpeedOf(state, racer) {
  let top = MAX_SPEED * (racer.index === 0 ? 1.0 : racer.def.skill);
  top *= 1 + upgradeLevel(racer, 'engine') * 0.022;
  if (state.crownHolder === racer.index) top *= 1.055; // Crown Draft bonus
  if (racer.boostT > 0) top *= 1.38;
  if (racer.starT > 0) top *= 1.30;
  if (racer.slowT > 0) top *= 0.55;
  return top;
}

function sayDialog(state, racer, pool) {
  if (state.time - racer.lastDialogAt < 7) return;
  if (state.dialog && state.time < state.dialog.until) return;
  racer.lastDialogAt = state.time;
  const lines = RIVAL_LINES[pool];
  state.dialog = {
    racerIndex: racer.index,
    text: lines[Math.floor(state.random() * lines.length)],
    until: state.time + 3.2,
  };
}

function showBanner(state, text, seconds) {
  state.banner = text;
  state.bannerUntil = state.time + (seconds || 2.4);
}

export function spawnParticles(state, kind, z, x, count, colour) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind, z, x,
      vx: (state.random() - 0.5) * 2.4,
      vz: (state.random() - 0.5) * 2600,
      vy: state.random() * 1.6,
      y: 0.1, life: 0.5 + state.random() * 0.7, colour,
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

// ---------------------------------------------------------------- items
function grantItem(state, racer) {
  const place = positionOf(state, racer);
  const weights = ITEMS.map((item) => {
    if (place <= 2) return item.kind === 'boost' || item.kind === 'shield' || item.kind === 'trap' ? 3 : 0.4;
    if (place >= 9) return item.kind === 'wave' || item.kind === 'star' || item.kind === 'squall' ? 3.4 : 1;
    return 1.6;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = state.random() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { racer.item = ITEMS[i]; return; }
  }
  racer.item = ITEMS[0];
}

function hitRacer(state, victim, attacker) {
  if (victim.finished || victim.invulnT > 0) return false;
  if (victim.starT > 0) return false;
  if (victim.shieldT > 0) {
    victim.shieldT = 0;
    victim.invulnT = 1.6;
    spawnParticles(state, 'shard', victim.z, victim.x, 14, '#8fd8ff');
    if (victim.index === 0) showBanner(state, 'OBSIDIAN SHIELD ATE THE HIT!', 1.6);
    return true;
  }
  victim.spinT = 1.15;
  victim.speed *= 0.22;
  victim.boostT = 0;
  victim.drifting = false;
  victim.driftCharge = 0;
  victim.hits += 1;
  victim.invulnT = 2.0;
  spawnParticles(state, 'star', victim.z, victim.x, 16, '#ffd94d');
  if (victim.index === 0) {
    state.cameraShake = 0.55;
    showBanner(state, attacker ? attacker.name + ' GOT YOU!' : 'SPUN OUT!', 1.7);
  } else {
    sayDialog(state, victim, 'hit');
    if (attacker && attacker.index === 0) showBanner(state, 'DIRECT HIT ON ' + victim.name + '!', 1.6);
  }
  // A spun crown holder drops the crown to the nearest chaser.
  if (state.crownHolder === victim.index) passCrown(state, victim, 'knocked loose');
  return true;
}

function passCrown(state, fromRacer, reason) {
  const order = standings(state).filter((r) => r.index !== fromRacer.index && !r.finished);
  const next = order.find((r) => r.z <= fromRacer.z + SEGMENT_LENGTH) || order[0];
  fromRacer.crownHeat = 0;
  fromRacer.crownCooldown = 7;
  if (!next) { state.crownHolder = -1; return; }
  state.crownHolder = next.index;
  state.crownSince = state.time;
  next.crownHeat = Math.min(next.crownHeat, 25);
  spawnParticles(state, 'spark', next.z, next.x, 22, '#ffb400');
  if (next.index === 0) {
    showBanner(state, 'YOU WEAR THE EMBER CROWN!', 2.2);
    state.crownEvent = 'crown';
  } else {
    sayDialog(state, next, 'crowned');
    if (fromRacer.index === 0) showBanner(state, next.name + ' TAKES THE CROWN!', 2.0);
  }
  void reason;
}

// The player (or an AI) fires their held item.
export function useItem(state, racer) {
  if (!racer.item || racer.spinT > 0 || racer.finished) return null;
  const item = racer.item;
  racer.item = null;
  const others = state.racers.filter((r) => r.index !== racer.index);
  switch (item.kind) {
    case 'boost':
      racer.boostT = Math.max(racer.boostT, 1.7);
      spawnParticles(state, 'flame', racer.z, racer.x, 18, '#ff7a2e');
      break;
    case 'shot': {
      const holder = state.racers[state.crownHolder];
      const homing = holder && holder.index !== racer.index && holder.z > racer.z &&
        holder.z - racer.z < SEGMENT_LENGTH * 90 && racer.def.temper > 0.55;
      state.projectiles.push({
        z: racer.z + SEGMENT_LENGTH * 1.6, x: racer.x,
        speed: MAX_SPEED * 1.5, owner: racer.index,
        target: homing ? holder.index : -1, life: 6,
      });
      break;
    }
    case 'trap':
      state.traps.push({ z: racer.z - SEGMENT_LENGTH * 1.8, x: racer.x, owner: racer.index, life: 26 });
      break;
    case 'squall':
      for (const other of others) other.slowT = Math.max(other.slowT, 2.3);
      state.eventActive = Math.max(state.eventActive, 3.5);
      showBanner(state, racer.name + ' BEATS THE RAIN DRUM!', 2.0);
      break;
    case 'shield':
      racer.shieldT = 14;
      break;
    case 'star':
      racer.starT = 5.2;
      racer.boostT = Math.max(racer.boostT, 5.2);
      spawnParticles(state, 'spark', racer.z, racer.x, 26, '#fff3b0');
      break;
    case 'wave':
      state.waves.push({ z: racer.z + SEGMENT_LENGTH * 2, owner: racer.index, hitSet: new Set(), life: 7 });
      showBanner(state, 'TIDAL WAVE!', 1.8);
      break;
    case 'magnet': {
      racer.magnetT = 6;
      const holder = state.racers[state.crownHolder];
      if (holder && holder.index !== racer.index &&
          Math.abs(holder.z - racer.z) < SEGMENT_LENGTH * 55) {
        holder.crownHeat = 0;
        holder.crownCooldown = 7;
        state.crownHolder = racer.index;
        state.crownSince = state.time;
        racer.crownHeat = 30;
        showBanner(state, racer.name + ' MAGNETISED THE CROWN!', 2.2);
        if (racer.index === 0) state.crownEvent = 'crown';
      }
      break;
    }
  }
  return item;
}

// Drop the crown on purpose: vent the heat, take a burst, hand it back.
export function dropCrown(state, racer) {
  if (state.crownHolder !== racer.index) return false;
  racer.boostT = Math.max(racer.boostT, 0.9);
  spawnParticles(state, 'spark', racer.z, racer.x, 20, '#ffb400');
  passCrown(state, racer, 'dropped');
  if (racer.index === 0) {
    showBanner(state, 'CROWN DROPPED — HEAT VENTED!', 1.8);
    state.crownEvent = 'crownDrop';
  }
  return true;
}

// ---------------------------------------------------------------- AI
function stepRival(state, racer, dt) {
  const seg = segmentAt(state.track, racer.z + SEGMENT_LENGTH * 6);
  const curveAhead = Math.abs(seg.curve);
  const nerve = racer.def.nerve;
  let target = topSpeedOf(state, racer);
  target *= 1 - Math.max(0, curveAhead - 2.2) * 0.055 * (1.25 - nerve);
  // Gentle rubber-banding keeps the pack — and the crown fight — together.
  const gap = state.player.z - racer.z;
  if (gap > SEGMENT_LENGTH * 55) target *= 1.045;
  else if (gap < -SEGMENT_LENGTH * 55) target *= 0.962;
  if (racer.spinT > 0) target = MAX_SPEED * 0.08;
  if (Math.abs(racer.x) > 1) target = Math.min(target, OFFROAD_LIMIT * 1.15);

  const accelRate = racer.speed < target ? ACCEL * 0.82 : BRAKE * 0.7;
  racer.speed += Math.sign(target - racer.speed) * Math.min(Math.abs(target - racer.speed), Math.abs(accelRate) * dt);

  // Racing line: lean into the bend, keep a personal lane, dodge traps.
  let wantX = Math.max(-0.72, Math.min(0.72, -seg.curve * 0.11)) + racer.laneBias * 0.35;
  wantX += Math.sin(state.time * 0.6 + racer.wobble) * 0.08;
  for (const trap of state.traps) {
    const dz = trap.z - racer.z;
    if (dz > 0 && dz < SEGMENT_LENGTH * 7 && Math.abs(trap.x - racer.x) < 0.4) {
      wantX = trap.x + (racer.x >= trap.x ? 0.62 : -0.62);
    }
  }
  for (const other of state.racers) {
    if (other.index === racer.index) continue;
    const dz = other.z - racer.z;
    if (dz > 0 && dz < SEGMENT_LENGTH * 2.2 && Math.abs(other.x - racer.x) < 0.34) {
      wantX = other.x + (racer.x >= other.x ? 0.55 : -0.55);
      if (racer.starT <= 0 && other.starT <= 0) racer.speed = Math.min(racer.speed, other.speed * 1.01);
    }
  }
  const steerRate = 1.15 + nerve * 0.5;
  racer.x += Math.max(-steerRate * dt, Math.min(steerRate * dt, (wantX - racer.x) * dt * 2.2));
  racer.x -= seg.curve * (racer.speed / MAX_SPEED) * CENTRIFUGAL * dt * 0.55;
  racer.x = Math.max(-1.85, Math.min(1.85, racer.x));
  racer.lean = Math.max(-1, Math.min(1, (wantX - racer.x) * 1.6));

  // Item brain: fire with intent, especially at the crown holder.
  if (racer.item && state.started) {
    racer.itemDelay -= dt;
    const holder = state.racers[state.crownHolder];
    const holderAhead = holder && holder.index !== racer.index &&
      holder.z > racer.z && holder.z - racer.z < SEGMENT_LENGTH * 70;
    const someoneCloseBehind = state.racers.some((r) =>
      r.index !== racer.index && racer.z - r.z > 0 && racer.z - r.z < SEGMENT_LENGTH * 9);
    const kind = racer.item.kind;
    let fire = racer.itemDelay <= 0;
    if (kind === 'shot') fire = fire && (holderAhead || state.racers.some((r) =>
      r.index !== racer.index && r.z > racer.z && r.z - racer.z < SEGMENT_LENGTH * 26 &&
      Math.abs(r.x - racer.x) < 0.5));
    if (kind === 'trap') fire = fire && someoneCloseBehind;
    if (kind === 'magnet') fire = fire && holderAhead;
    if (kind === 'wave' || kind === 'squall') fire = fire && positionOf(state, racer) >= 4;
    if (fire) useItem(state, racer);
  }
  // Crown heat makes rivals drop it before it cooks them.
  if (state.crownHolder === racer.index && racer.crownHeat > 82 && state.random() < dt * 0.8) {
    dropCrown(state, racer);
  }
}

// ---------------------------------------------------------------- player
function stepPlayer(state, input, dt) {
  const p = state.player;
  const seg = segmentAt(state.track, p.z);
  const speedRatio = p.speed / MAX_SPEED;
  const grip = (1 + upgradeLevel(p, 'grip') * 0.14) *
    (state.eventActive > 0 && upgradeLevel(p, 'treads') === 0 ? 0.78 : 1);

  if (p.spinT > 0) {
    p.speed += DECEL * 2.2 * dt;
    p.drifting = false;
  } else if (state.started) {
    if (input.up) p.speed += ACCEL * (1 + upgradeLevel(p, 'frame') * 0.16) * dt;
    else if (input.down) p.speed += BRAKE * dt;
    else p.speed += DECEL * dt;
  }

  const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const steerPower = (1.55 + speedRatio * 1.15) * grip;

  // Drift: hold drift + steer at speed to charge blue -> gold -> violet.
  if (!p.drifting && input.drift && steerInput !== 0 && speedRatio > 0.42 && p.spinT <= 0) {
    p.drifting = true;
    p.driftDir = steerInput;
    p.driftCharge = 0;
    p.driftTier = 0;
  }
  if (p.drifting) {
    if (!input.drift || speedRatio < 0.30) {
      if (p.driftTier > 0) {
        p.boostT = Math.max(p.boostT, 0.55 + p.driftTier * 0.55);
        spawnParticles(state, 'flame', p.z, p.x, 16 + p.driftTier * 8, '#ffb400');
        state.driftReleased = p.driftTier;
      }
      p.drifting = false;
      p.driftCharge = 0;
      p.driftTier = 0;
    } else {
      p.driftCharge += dt * (1 + Math.abs(seg.curve) * 0.12);
      const tier = p.driftCharge > 2.5 ? 3 : p.driftCharge > 1.5 ? 2 : p.driftCharge > 0.65 ? 1 : 0;
      if (tier > p.driftTier) { p.driftTier = tier; state.driftTierUp = tier; }
      p.x += p.driftDir * steerPower * 0.92 * dt;
      if (steerInput === -p.driftDir) p.x += steerInput * steerPower * 0.35 * dt;
      p.speed -= MAX_SPEED * 0.028 * dt * (1 - upgradeLevel(p, 'grip') * 0.18);
      const sparkColour = ['#bfe8ff', '#4db8ff', '#ffd94d', '#c77dff'][p.driftTier];
      spawnParticles(state, 'spark', p.z - SEGMENT_LENGTH * 0.4, p.x - p.driftDir * 0.3, 3, sparkColour);
    }
  }
  if (!p.drifting && p.spinT <= 0) {
    p.x += steerInput * steerPower * dt * (0.35 + speedRatio * 0.85);
  }
  p.lean = p.drifting ? p.driftDir * 1.15 : steerInput;

  // Centrifugal push and offroad drag.
  p.x -= seg.curve * speedRatio * CENTRIFUGAL * dt * (p.drifting ? 0.45 : 1);
  if (Math.abs(p.x) > 1 && p.starT <= 0) {
    if (p.speed > OFFROAD_LIMIT) p.speed += DECEL * 2.6 * dt;
    if (speedRatio > 0.3) spawnParticles(state, 'dust', p.z, p.x, 2, '#c9b18a');
  }
  p.x = Math.max(-2.1, Math.min(2.1, p.x));

  // Slipstream: tuck in behind a rival to charge a slingshot boost.
  p.slipTarget = -1;
  if (p.spinT <= 0 && speedRatio > 0.4) {
    for (const other of state.racers) {
      if (other.index === 0) continue;
      const dz = other.z - p.z;
      if (dz > SEGMENT_LENGTH * 1.2 && dz < SEGMENT_LENGTH * 11 && Math.abs(other.x - p.x) < 0.36) {
        p.slipTarget = other.index;
        p.slipCharge += dt * (0.55 + upgradeLevel(p, 'fin') * 0.22);
        p.speed += MAX_SPEED * 0.05 * dt;
        if (p.slipCharge >= 1) {
          p.slipCharge = 0;
          p.boostT = Math.max(p.boostT, 1.25);
          showBanner(state, 'SLIPSTREAM SLINGSHOT!', 1.5);
          state.slipFired = true;
          spawnParticles(state, 'spark', p.z, p.x, 20, '#8fd8ff');
        }
        break;
      }
    }
  }
  if (p.slipTarget < 0) p.slipCharge = Math.max(0, p.slipCharge - dt * 0.5);

  if (input.itemPressed) {
    const used = useItem(state, p);
    if (used) state.itemUsed = used;
  }
  if (input.crownPressed) dropCrown(state, p);
}

// ---------------------------------------------------------------- shared
function stepRacerCommon(state, racer, dt) {
  for (const key of ['boostT', 'spinT', 'shieldT', 'starT', 'slowT', 'magnetT', 'invulnT', 'crownCooldown']) {
    if (racer[key] > 0) racer[key] = Math.max(0, racer[key] - dt);
  }
  if (racer.roulette > 0) {
    racer.roulette -= dt;
    if (racer.roulette <= 0) {
      grantItem(state, racer);
      racer.itemDelay = 1.2 + state.random() * 3.2;
      if (racer.index === 0) state.itemGranted = racer.item;
    }
  }
  const top = topSpeedOf(state, racer);
  if (racer.speed > top) racer.speed = Math.max(top, racer.speed - MAX_SPEED * 0.55 * dt);
  racer.speed = Math.max(0, racer.speed);
  if (state.started && !racer.finished) racer.z += racer.speed * dt;

  // Lap and finish bookkeeping.
  const lapNow = Math.floor(Math.max(0, racer.z) / state.track.length) + 1;
  if (lapNow > racer.lap && racer.z > 0) {
    racer.lap = lapNow;
    if (racer.index === 0 && lapNow <= state.track.def.laps) {
      showBanner(state, lapNow === state.track.def.laps ? 'FINAL LAP!' : 'LAP ' + lapNow + ' / ' + state.track.def.laps, 2.0);
      state.lapEvent = lapNow;
      if (lapNow === state.track.def.laps && !state.finalLapAnnounced) {
        state.finalLapAnnounced = true;
        const leader = standings(state)[0];
        if (leader.index !== 0) sayDialog(state, leader, 'finalLap');
      }
    }
  }
  if (!racer.finished && racer.z >= state.track.def.laps * state.track.length) {
    racer.finished = true;
    racer.finishTime = state.time;
    spawnParticles(state, 'confetti', racer.z, racer.x, 30, racer.def.kart);
    if (racer.index === 0) {
      state.finished = true;
      state.results = standings(state).map((r) => r.index);
    }
  }

  // Pickups on the segment under the kart.
  const seg = segmentAt(state.track, racer.z);
  if (!racer.item && racer.roulette <= 0 && racer.spinT <= 0) {
    for (const box of seg.boxes) {
      if (box.taken <= 0 && Math.abs(box.x - racer.x) < 0.34) {
        box.taken = 6;
        racer.roulette = racer.index === 0 ? 0.85 : 0.5;
        if (racer.index === 0) state.boxPicked = true;
        spawnParticles(state, 'spark', racer.z, racer.x, 10, '#8fd8ff');
        break;
      }
    }
  }
  if (racer.index === 0) {
    for (const coin of seg.coins) {
      if (!coin.taken && Math.abs(coin.x - racer.x) < 0.34) {
        coin.taken = true;
        racer.coins += 1;
        state.coinPicked = racer.coins;
        spawnParticles(state, 'spark', racer.z, racer.x, 6, '#ffd94d');
      }
    }
    // Crown magnet drags nearby shell coins in.
    if (racer.magnetT > 0) {
      for (let ahead = 0; ahead < 9; ahead++) {
        const near = segmentAt(state.track, racer.z + ahead * SEGMENT_LENGTH);
        for (const coin of near.coins) {
          if (!coin.taken && Math.abs(coin.x - racer.x) < 0.95) {
            coin.taken = true;
            racer.coins += 1;
            state.coinPicked = racer.coins;
          }
        }
      }
    }
  }

  // Island event furniture under the kart.
  if (seg.hazard && seg.hazard.kind === 'vent' && racer.spinT <= 0 && racer.invulnT <= 0) {
    const cycle = (state.time + seg.hazard.phase) % 7;
    if (cycle < 2.4 && Math.abs(seg.hazard.x - racer.x) < 0.38 && racer.speed > MAX_SPEED * 0.3) {
      if (racer.shieldT > 0 || racer.starT > 0) {
        racer.boostT = Math.max(racer.boostT, 0.8);
      } else {
        racer.spinT = 0.85;
        racer.speed *= 0.4;
        racer.invulnT = 2;
        spawnParticles(state, 'flame', racer.z, racer.x, 22, '#ff7a2e');
        if (racer.index === 0) {
          state.cameraShake = 0.5;
          showBanner(state, 'LAVA VENT! TOASTED!', 1.7);
        }
      }
    }
  }
  if (seg.gate && racer.spinT <= 0) {
    const open = Math.sin(state.time * 0.7 + seg.gate.phase) > -0.2;
    if (open && Math.abs(seg.gate.x - racer.x) < 0.42 && racer.speed > MAX_SPEED * 0.35) {
      if (!seg.gate.cool || state.time > seg.gate.cool) {
        seg.gate.cool = state.time + 4;
        racer.boostT = Math.max(racer.boostT, 1.1);
        spawnParticles(state, 'spark', racer.z, racer.x, 18, '#a8dcff');
        if (racer.index === 0) showBanner(state, 'MIRAGE GATE SHORTCUT!', 1.6);
      }
    }
  }
}

function stepProjectiles(state, dt) {
  for (const shell of state.projectiles) {
    shell.life -= dt;
    shell.z += shell.speed * dt;
    if (shell.target >= 0) {
      const target = state.racers[shell.target];
      shell.x += Math.max(-dt * 1.6, Math.min(dt * 1.6, (target.x - shell.x) * dt * 3));
    }
    for (const racer of state.racers) {
      if (racer.index === shell.owner || racer.finished) continue;
      if (Math.abs(racer.z - shell.z) < SEGMENT_LENGTH * 0.9 && Math.abs(racer.x - shell.x) < 0.36) {
        hitRacer(state, racer, state.racers[shell.owner]);
        shell.life = 0;
        break;
      }
    }
  }
  state.projectiles = state.projectiles.filter((s) => s.life > 0);

  for (const trap of state.traps) {
    trap.life -= dt;
    for (const racer of state.racers) {
      if (racer.index === trap.owner || racer.finished) continue;
      if (Math.abs(racer.z - trap.z) < SEGMENT_LENGTH * 0.8 && Math.abs(racer.x - trap.x) < 0.38) {
        if (racer.starT > 0) { trap.life = 0; break; }
        if (racer.shieldT > 0) {
          hitRacer(state, racer, state.racers[trap.owner]);
        } else {
          racer.slowT = Math.max(racer.slowT, 2.6);
          racer.speed *= 0.45;
          spawnParticles(state, 'leaf', racer.z, racer.x, 16, '#2e7d4f');
          if (racer.index === 0) showBanner(state, 'TANGLED IN A MANGROVE NET!', 1.7);
          else sayDialog(state, racer, 'hit');
        }
        trap.life = 0;
        break;
      }
    }
  }
  state.traps = state.traps.filter((t) => t.life > 0);

  for (const wave of state.waves) {
    wave.life -= dt;
    wave.z += MAX_SPEED * 1.34 * dt;
    for (const racer of state.racers) {
      if (racer.index === wave.owner || wave.hitSet.has(racer.index) || racer.finished) continue;
      if (Math.abs(racer.z - wave.z) < SEGMENT_LENGTH * 1.1) {
        wave.hitSet.add(racer.index);
        if (racer.starT <= 0 && racer.shieldT <= 0) {
          racer.x += racer.x >= 0 ? 0.55 : -0.55;
          racer.slowT = Math.max(racer.slowT, 1.3);
          racer.speed *= 0.62;
          spawnParticles(state, 'splash', racer.z, racer.x, 18, '#19b8c9');
          if (racer.index === 0) { state.cameraShake = 0.4; showBanner(state, 'WAVE GOT YOU!', 1.5); }
        } else if (racer.shieldT > 0) {
          hitRacer(state, racer, state.racers[wave.owner]);
        }
      }
    }
  }
  state.waves = state.waves.filter((w) => w.life > 0);
}

function stepCrown(state, dt) {
  if (!state.started || state.mode === 'ghost') return;
  const leader = standings(state).find((r) => !r.finished);
  if (!leader) return;
  if (state.crownHolder < 0) {
    if (state.time > 4) {
      state.crownHolder = leader.index;
      state.crownSince = state.time;
      leader.crownHeat = 0;
      showBanner(state, leader.name + ' CLAIMS THE EMBER CROWN!', 2.2);
      if (leader.index === 0) state.crownEvent = 'crown';
      else sayDialog(state, leader, 'playerCrowned');
    }
    return;
  }
  const holder = state.racers[state.crownHolder];
  // Losing the lead hands the crown over — with a taunt.
  if (leader.index !== holder.index && leader.z > holder.z + SEGMENT_LENGTH * 2 &&
      holder.crownCooldown <= 0 && state.time - state.crownSince > 2.5) {
    const previous = holder;
    state.crownHolder = leader.index;
    state.crownSince = state.time;
    leader.crownHeat = Math.min(leader.crownHeat, 20);
    previous.crownHeat = 0;
    spawnParticles(state, 'spark', leader.z, leader.x, 22, '#ffb400');
    if (leader.index === 0) {
      showBanner(state, 'YOU STEAL THE EMBER CROWN!', 2.2);
      state.crownEvent = 'crown';
      sayDialog(state, previous, 'overtaken');
    } else if (previous.index === 0) {
      showBanner(state, leader.name + ' STEALS YOUR CROWN!', 2.2);
      sayDialog(state, leader, 'crowned');
    }
    return;
  }
  // Heat: the price of the Crown Draft speed bonus.
  const polish = 1 + upgradeLevel(holder, 'polish') * 0.55;
  holder.crownHeat += dt * (100 / 15) / polish;
  if (holder.crownHeat >= 100) {
    holder.crownHeat = 0;
    holder.spinT = Math.max(holder.spinT, 1.0);
    holder.speed *= 0.35;
    spawnParticles(state, 'flame', holder.z, holder.x, 30, '#ff4b2e');
    if (holder.index === 0) {
      state.cameraShake = 0.6;
      showBanner(state, 'CROWN OVERHEATED!', 2.0);
    }
    passCrown(state, holder, 'overheated');
  }
}

function stepIslandEvent(state, dt) {
  const kind = state.track.def.event;
  if (state.eventActive > 0) {
    state.eventActive -= dt;
    if (kind === 'monsoon') {
      const p = state.player;
      if (upgradeLevel(p, 'treads') === 0) p.x += state.windDir * dt * 0.30;
      for (const racer of state.racers) {
        if (racer.index !== 0) racer.x += state.windDir * dt * 0.16;
      }
    }
    return;
  }
  state.eventT -= dt;
  if (state.eventT > 0 || !state.started) return;
  state.eventT = 15 + state.random() * 7;
  if (kind === 'monsoon') {
    state.eventActive = 6;
    state.windDir = state.random() < 0.5 ? -1 : 1;
    showBanner(state, 'MONSOON SQUALL!', 2.4);
    state.weatherEvent = 'splash';
  } else if (kind === 'ash') {
    state.eventActive = 8;
    showBanner(state, 'ASH FALL — LOW GRIP!', 2.4);
  } else if (kind === 'lava') {
    showBanner(state, 'THE VENTS ARE ERUPTING!', 2.2);
  } else if (kind === 'mirage') {
    showBanner(state, 'MIRAGE GATES SHIMMER OPEN!', 2.2);
  }
}

function stepParticles(state, dt) {
  for (const particle of state.particles) {
    particle.life -= dt;
    particle.z += particle.vz * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy -= dt * 2.6;
    if (particle.y < 0) { particle.y = 0; particle.vy *= -0.35; }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

// Kart-to-kart contact: bumps shove, a star kart bowls rivals aside.
function stepContact(state) {
  const racers = state.racers;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i], b = racers[j];
      const dz = Math.abs(a.z - b.z);
      if (dz > SEGMENT_LENGTH * 0.95) continue;
      const dx = b.x - a.x;
      if (Math.abs(dx) > 0.42) continue;
      if (a.starT > 0 && b.starT <= 0) { hitRacer(state, b, a); continue; }
      if (b.starT > 0 && a.starT <= 0) { hitRacer(state, a, b); continue; }
      const push = (0.42 - Math.abs(dx)) * 0.5 * (dx >= 0 ? 1 : -1);
      a.x -= push; b.x += push;
      const slower = Math.min(a.speed, b.speed);
      if (a.z < b.z) a.speed = Math.min(a.speed, slower + MAX_SPEED * 0.04);
      else b.speed = Math.min(b.speed, slower + MAX_SPEED * 0.04);
      if ((a.index === 0 || b.index === 0) && Math.abs(a.speed - b.speed) > MAX_SPEED * 0.12) {
        state.cameraShake = Math.max(state.cameraShake, 0.22);
      }
    }
  }
}

// One simulation tick. Input: {left,right,up,down,drift,itemPressed,crownPressed}.
export function stepRace(state, input, dt) {
  state.boxPicked = false;
  state.coinPicked = 0;
  state.itemGranted = null;
  state.itemUsed = null;
  state.crownEvent = null;
  state.lapEvent = 0;
  state.driftTierUp = 0;
  state.driftReleased = 0;
  state.slipFired = false;
  state.weatherEvent = null;

  if (!state.started) {
    state.countdown -= dt;
    const whole = Math.ceil(state.countdown);
    if (whole !== state.countdownShown && whole >= 0) {
      state.countdownShown = whole;
      state.countEvent = whole;
    } else state.countEvent = -1;
    // Revving on the grid: hold the gas through the last beep for a
    // rocket start, but cook it too long and the kart bogs down.
    if (input.up && state.countdown < 1.4) state.revTime = (state.revTime || 0) + dt;
    if (state.countdown <= 0) {
      state.started = true;
      const rev = state.revTime || 0;
      if (rev > 0.35 && rev < 1.25) {
        state.player.boostT = 1.3;
        state.player.speed = MAX_SPEED * 0.42;
        showBanner(state, 'ROCKET START!', 1.6);
        spawnParticles(state, 'flame', state.player.z, state.player.x, 22, '#ffb400');
      } else if (rev >= 1.25) {
        state.player.slowT = 0.9;
        showBanner(state, 'BOGGED DOWN! TOO MUCH REV!', 1.6);
      } else {
        showBanner(state, 'GO! GO! GO!', 1.4);
      }
    }
    if (!state.started) {
      for (const racer of state.racers) {
        racer.speed = input.up && racer.index === 0 ? MAX_SPEED * 0.02 : 0;
      }
    }
    stepParticles(state, dt);
    return state;
  }
  state.countEvent = -1;
  state.time += dt;
  state.cameraShake = Math.max(0, state.cameraShake - dt * 1.6);

  stepPlayer(state, input, dt);
  for (const racer of state.racers) {
    if (racer.index !== 0) stepRival(state, racer, dt);
  }
  for (const racer of state.racers) stepRacerCommon(state, racer, dt);
  stepContact(state);
  stepProjectiles(state, dt);
  stepCrown(state, dt);
  stepIslandEvent(state, dt);
  stepParticles(state, dt);

  // Item boxes regrow; coins stay collected for the lap.
  for (const seg of state.track.segments) {
    for (const box of seg.boxes) if (box.taken > 0) box.taken -= dt;
  }

  // Ghost recording for time-trial mode.
  if (state.mode === 'ghost' && !state.player.finished) {
    state.ghostClock += dt;
    if (state.ghostClock >= 0.1) {
      state.ghostClock = 0;
      state.ghostRecord.push({ t: state.time, z: state.player.z, x: state.player.x });
    }
  }
  if (state.dialog && state.time > state.dialog.until) state.dialog = null;
  return state;
}

// Where the ghost kart is right now, interpolated from its recording.
export function ghostAt(state) {
  const samples = state.ghostSamples;
  if (!samples || samples.length < 2) return null;
  const t = state.time;
  if (t <= samples[0].t) return samples[0];
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].t >= t) {
      const a = samples[i - 1], b = samples[i];
      const f = (t - a.t) / Math.max(0.0001, b.t - a.t);
      return { z: a.z + (b.z - a.z) * f, x: a.x + (b.x - a.x) * f };
    }
  }
  return samples[samples.length - 1];
}

export function formatRaceTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
