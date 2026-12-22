// Caldera Crown GP — all sound is synthesised live with WebAudio.
// A steel-drum-flavoured island loop per screen, engine hum, and one-shot
// effects for boosts, hits, pickups, the crown and the finish fanfare.

let audioContext = null;
let masterGain = null;
let musicTimer = null;
let engineNodes = null;
let currentTrack = -1;
let stepIndex = 0;
let muted = false;

// M toggles all sound; returns the new muted state for the HUD notice.
export function toggleMute() {
  muted = !muted;
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.5, audioContext.currentTime, 0.03);
  }
  return muted;
}

// Four island grooves: bass line + pluck melody over a shaker pulse.
const GROOVES = [
  { tempo: 132, root: 196.0, bass: [0, -1, 7, -1, 5, -1, 7, -1], lead: [12, 16, 19, 16, 21, 19, 16, 14] },
  { tempo: 118, root: 174.6, bass: [0, -1, -1, 3, -1, 5, -1, 3], lead: [12, -1, 15, 17, 15, -1, 12, 10] },
  { tempo: 142, root: 220.0, bass: [0, 0, -1, 7, 0, 0, -1, 10], lead: [19, 16, 19, 24, 21, 19, 16, 19] },
  { tempo: 108, root: 164.8, bass: [0, -1, 3, -1, -2, -1, 3, -1], lead: [12, 15, -1, 19, 17, 15, 12, -1] },
];

function ensureContext() {
  if (audioContext) return true;
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return false;
  audioContext = new Factory();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioContext.destination);
  return true;
}

function noteFrequency(root, semitones) {
  return root * Math.pow(2, semitones / 12);
}

function pluckTone(frequency, when, length, volume, type) {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type || 'triangle';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
  osc.connect(gain).connect(masterGain);
  osc.start(when);
  osc.stop(when + length + 0.02);
}

function shakerTick(when, volume) {
  const bufferSize = audioContext.sampleRate * 0.04;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 6000;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(when);
}

function scheduleGrooveStep() {
  const groove = GROOVES[currentTrack] || GROOVES[0];
  const stepSeconds = 60 / groove.tempo / 2;
  const when = audioContext.currentTime + 0.03;
  const bar = stepIndex % 8;
  const bassNote = groove.bass[bar];
  const leadNote = groove.lead[bar];
  if (bassNote >= 0) pluckTone(noteFrequency(groove.root / 2, bassNote), when, stepSeconds * 1.8, 0.20, 'sine');
  if (leadNote >= 0) {
    pluckTone(noteFrequency(groove.root, leadNote), when, stepSeconds * 1.4, 0.10, 'triangle');
    pluckTone(noteFrequency(groove.root, leadNote) * 2, when, stepSeconds * 0.7, 0.03, 'sine');
  }
  shakerTick(when, bar % 2 === 0 ? 0.05 : 0.025);
  if (bar === 4) pluckTone(noteFrequency(groove.root, 7), when, stepSeconds * 2, 0.05, 'sine');
  stepIndex += 1;
  musicTimer = setTimeout(scheduleGrooveStep, stepSeconds * 1000);
}

// Start (or switch) the music for a track index 0..3; -1 is the title groove.
export function startMusic(trackIndex) {
  if (!ensureContext()) return;
  if (audioContext.state === 'suspended') audioContext.resume();
  const wanted = trackIndex < 0 ? 0 : trackIndex % GROOVES.length;
  if (musicTimer && wanted === currentTrack) return;
  currentTrack = wanted;
  stepIndex = 0;
  if (musicTimer) clearTimeout(musicTimer);
  scheduleGrooveStep();
}

export function stopMusic() {
  if (musicTimer) clearTimeout(musicTimer);
  musicTimer = null;
  currentTrack = -1;
}

// A little two-oscillator engine whose pitch follows the player's speed.
export function setEngine(speedRatio, drifting) {
  if (!audioContext) return;
  if (!engineNodes) {
    const oscA = audioContext.createOscillator();
    const oscB = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscA.type = 'sawtooth';
    oscB.type = 'square';
    gain.gain.value = 0.0;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    oscA.connect(filter); oscB.connect(filter);
    filter.connect(gain).connect(masterGain);
    oscA.start(); oscB.start();
    engineNodes = { oscA, oscB, gain, filter };
  }
  const base = 55 + speedRatio * 165 + (drifting ? 18 : 0);
  const now = audioContext.currentTime;
  engineNodes.oscA.frequency.setTargetAtTime(base, now, 0.05);
  engineNodes.oscB.frequency.setTargetAtTime(base * 1.5 + 2, now, 0.05);
  engineNodes.gain.gain.setTargetAtTime(speedRatio > 0.02 ? 0.035 : 0.0, now, 0.1);
  engineNodes.filter.frequency.setTargetAtTime(500 + speedRatio * 1400, now, 0.1);
}

export function silenceEngine() {
  if (engineNodes && audioContext) {
    engineNodes.gain.gain.setTargetAtTime(0.0, audioContext.currentTime, 0.05);
  }
}

// One-shot effects, named for what happened in the race.
export function playEffect(name) {
  if (!ensureContext()) return;
  if (audioContext.state === 'suspended') audioContext.resume();
  const now = audioContext.currentTime;
  const tone = (freq, delay, length, volume, type) =>
    pluckTone(freq, now + delay, length, volume, type);
  switch (name) {
    case 'coin':
      tone(1318, 0, 0.09, 0.12, 'square'); tone(1760, 0.07, 0.16, 0.12, 'square'); break;
    case 'itemBox':
      tone(880, 0, 0.08, 0.10, 'triangle'); tone(1174, 0.06, 0.08, 0.10, 'triangle');
      tone(1568, 0.12, 0.14, 0.10, 'triangle'); break;
    case 'roulette':
      for (let i = 0; i < 6; i++) tone(700 + i * 90, i * 0.07, 0.05, 0.06, 'square'); break;
    case 'boost':
      tone(392, 0, 0.28, 0.14, 'sawtooth'); tone(587, 0.05, 0.28, 0.12, 'sawtooth');
      tone(880, 0.10, 0.30, 0.10, 'sawtooth'); break;
    case 'driftTier':
      tone(1046, 0, 0.10, 0.10, 'triangle'); tone(1568, 0.05, 0.14, 0.10, 'triangle'); break;
    case 'hit':
      tone(196, 0, 0.22, 0.18, 'square'); tone(147, 0.08, 0.26, 0.16, 'square'); break;
    case 'shellFire':
      tone(740, 0, 0.12, 0.10, 'sawtooth'); tone(520, 0.06, 0.14, 0.08, 'sawtooth'); break;
    case 'shield':
      tone(659, 0, 0.30, 0.10, 'sine'); tone(988, 0.08, 0.30, 0.08, 'sine'); break;
    case 'star':
      for (let i = 0; i < 8; i++) tone(1046 + (i % 4) * 262, i * 0.06, 0.12, 0.09, 'triangle'); break;
    case 'crown':
      tone(523, 0, 0.16, 0.14, 'triangle'); tone(659, 0.10, 0.16, 0.14, 'triangle');
      tone(784, 0.20, 0.16, 0.14, 'triangle'); tone(1046, 0.30, 0.34, 0.16, 'triangle'); break;
    case 'crownDrop':
      tone(1046, 0, 0.14, 0.12, 'triangle'); tone(784, 0.08, 0.14, 0.12, 'triangle');
      tone(523, 0.16, 0.22, 0.12, 'triangle'); break;
    case 'countBeep':
      tone(440, 0, 0.14, 0.14, 'square'); break;
    case 'countGo':
      tone(880, 0, 0.45, 0.16, 'square'); break;
    case 'lap':
      tone(784, 0, 0.12, 0.12, 'triangle'); tone(1046, 0.09, 0.20, 0.12, 'triangle'); break;
    case 'fanfare':
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.30, 0.14, 'triangle')); break;
    case 'click':
      tone(660, 0, 0.05, 0.08, 'square'); break;
    case 'buy':
      tone(988, 0, 0.09, 0.12, 'square'); tone(1318, 0.07, 0.16, 0.12, 'square'); break;
    case 'denied':
      tone(220, 0, 0.16, 0.12, 'square'); tone(185, 0.10, 0.20, 0.12, 'square'); break;
    case 'splash':
      shakerTick(now, 0.16); shakerTick(now + 0.08, 0.12); break;
    default:
      tone(520, 0, 0.08, 0.06, 'sine');
  }
}
