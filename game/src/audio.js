// Tiny WebAudio synth: no assets, every sound is an oscillator envelope.
// Deal flip, play snap, hit thump, shield chime, surge arpeggio, win jingle.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = !!value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) { ctx = null; }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain || 0.12, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain, delay) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const amp = ac.createGain(); amp.gain.value = gain || 0.08;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  deal() { noise(0.09, 0.05); tone(520, 0.07, 'triangle', 0.04, 760); },
  play() { noise(0.06, 0.09); tone(300, 0.09, 'square', 0.05, 180); },
  hit(big) { tone(big ? 110 : 150, 0.22, 'sawtooth', 0.14, 55); noise(0.14, 0.1); },
  shield() { tone(880, 0.16, 'sine', 0.09, 1320); tone(1320, 0.2, 'sine', 0.05, 1760, 0.05); },
  mend() { tone(523, 0.18, 'sine', 0.08); tone(659, 0.22, 'sine', 0.08, null, 0.09); },
  surge() { [660, 880, 1100, 1470].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, null, i * 0.06)); },
  roar() { tone(90, 0.6, 'sawtooth', 0.18, 60); tone(140, 0.5, 'square', 0.1, 70, 0.08); noise(0.5, 0.12); },
  click() { tone(700, 0.05, 'triangle', 0.05, 900); },
  deny() { tone(180, 0.14, 'square', 0.06, 140); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'sine', 0.1, null, i * 0.16)); },
};
