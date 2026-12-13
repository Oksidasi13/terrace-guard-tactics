// Synthesized sound: every effect is a few oscillators and filtered noise,
// built on first user gesture. No audio files, no network. M toggles mute.

let ctx = null;
let muted = false;
let master = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.3, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.15, vol = 0.25, delay = 0, freq = 1200, q = 0.8 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  select() { tone({ freq: 660, freqEnd: 880, type: 'triangle', dur: 0.07, vol: 0.16 }); },
  cancel() { tone({ freq: 440, freqEnd: 330, type: 'triangle', dur: 0.08, vol: 0.14 }); },
  step() { noise({ dur: 0.05, vol: 0.08, freq: 500 }); },
  splash() { noise({ dur: 0.22, vol: 0.2, freq: 900 }); },
  bow() { noise({ dur: 0.16, vol: 0.18, freq: 2400 }); tone({ freq: 220, freqEnd: 90, type: 'sawtooth', dur: 0.12, vol: 0.06 }); },
  swing() { noise({ dur: 0.12, vol: 0.16, freq: 1600 }); },
  hit() { tone({ freq: 160, freqEnd: 60, type: 'square', dur: 0.14, vol: 0.22 }); noise({ dur: 0.1, vol: 0.18, freq: 700 }); },
  crit() { tone({ freq: 880, freqEnd: 1320, type: 'square', dur: 0.16, vol: 0.16 }); tone({ freq: 140, freqEnd: 50, type: 'square', dur: 0.2, vol: 0.24, delay: 0.02 }); },
  miss() { noise({ dur: 0.2, vol: 0.14, freq: 3000 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.22, vol: 0.16, delay: i * 0.07 })); },
  flare() { noise({ dur: 0.4, vol: 0.22, freq: 3600 }); tone({ freq: 1200, freqEnd: 2400, type: 'sine', dur: 0.35, vol: 0.1 }); },
  stomp() { tone({ freq: 90, freqEnd: 35, type: 'sine', dur: 0.5, vol: 0.5 }); noise({ dur: 0.4, vol: 0.3, freq: 220 }); },
  death() { tone({ freq: 320, freqEnd: 70, type: 'triangle', dur: 0.45, vol: 0.22 }); },
  phase() { tone({ freq: 392, type: 'triangle', dur: 0.18, vol: 0.18 }); tone({ freq: 587, type: 'triangle', dur: 0.24, vol: 0.18, delay: 0.12 }); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.34, vol: 0.2, delay: i * 0.13 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, vol: 0.2, delay: i * 0.16 })); },
  ui() { tone({ freq: 520, type: 'triangle', dur: 0.05, vol: 0.1 }); },
};
