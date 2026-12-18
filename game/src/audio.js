// WebAudio synthesized sound — no audio files. Lazy AudioContext, mutable.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  play()   { noise(0.12, 0.10, 1600); tone(520, 0.10, 'triangle', 0.10, 760); },
  hit()    { noise(0.16, 0.20, 420); tone(150, 0.20, 'sawtooth', 0.14, 60); },
  shield() { tone(340, 0.22, 'sine', 0.14, 510); tone(680, 0.18, 'sine', 0.08, null, 0.05); },
  heal()   { [523, 659, 784].forEach((f, i) => tone(f, 0.24, 'sine', 0.11, null, i * 0.09)); },
  curse()  { tone(392, 0.34, 'triangle', 0.13, 196); noise(0.25, 0.06, 700); },
  draw()   { noise(0.08, 0.07, 2200); },
  sap()    { tone(880, 0.14, 'sine', 0.10, 1320); },
  blocked(){ tone(180, 0.14, 'square', 0.08, 140); },
  combo(n) { tone(660 + n * 90, 0.16, 'triangle', 0.12, 990 + n * 90); },
  turn()   { tone(440, 0.12, 'triangle', 0.09); tone(587, 0.14, 'triangle', 0.09, null, 0.1); },
  win()    { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.14)); },
  lose()   { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, null, i * 0.2)); },
};
