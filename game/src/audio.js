// audio.js — synthesized gamelan-flavoured music and sound effects.
// No audio files: WebAudio oscillators only, started on the first input.
'use strict';
const OWA = window.OW;
OWA.audio = { ctx: null, muted: false, step: 0, nextNote: 0 };

OWA.startAudio = function startAudio() {
  const A = OWA.audio;
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  try {
    A.ctx = new (window.AudioContext || window.webkitAudioContext)();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.5;
    A.master.connect(A.ctx.destination);
    A.nextNote = A.ctx.currentTime + 0.1;
  } catch (e) { /* silent game is still a game */ }
};
OWA.tone = function tone(freq, dur, type, vol, slideTo) {
  const A = OWA.audio;
  if (!A.ctx || A.muted) return;
  const t = A.ctx.currentTime;
  const o = A.ctx.createOscillator(), g = A.ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dur + 0.02);
};
OWA.sfx = function sfx(name) {
  const T = OWA.tone;
  if (name === 'swing') T(620, 0.12, 'triangle', 0.05, 180);
  else if (name === 'hit') { T(160, 0.1, 'square', 0.07, 70); T(880, 0.06, 'triangle', 0.04); }
  else if (name === 'hurt') T(220, 0.18, 'sawtooth', 0.08, 90);
  else if (name === 'bow') T(980, 0.1, 'triangle', 0.05, 420);
  else if (name === 'gather') { T(660, 0.09, 'sine', 0.08); setTimeout(() => T(990, 0.12, 'sine', 0.08), 60); }
  else if (name === 'lantern') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => T(f, 0.5, 'sine', 0.1), i * 110));
  else if (name === 'quest') [392, 523, 659, 784].forEach((f, i) => setTimeout(() => T(f, 0.35, 'triangle', 0.1), i * 90));
  else if (name === 'level') [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => T(f, 0.4, 'triangle', 0.1), i * 80));
  else if (name === 'boss') { T(98, 0.9, 'sawtooth', 0.14, 65); T(147, 0.9, 'triangle', 0.1, 98); }
  else if (name === 'burst') { T(180, 0.6, 'sawtooth', 0.12, 1400); T(1200, 0.5, 'sine', 0.08, 2400); }
  else if (name === 'coin') { T(1320, 0.08, 'square', 0.04); setTimeout(() => T(1760, 0.14, 'square', 0.04), 50); }
  else if (name === 'splash') T(300, 0.2, 'sine', 0.05, 120);
  else if (name === 'craft') { T(440, 0.1, 'square', 0.06); setTimeout(() => T(660, 0.16, 'square', 0.06), 80); }
};
// Pelog-ish scale, slow metallophone pattern with a deep gong every 16 steps.
OWA.updateMusic = function updateMusic(night) {
  const A = OWA.audio;
  if (!A.ctx || A.muted) return;
  const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
  const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1];
  while (A.nextNote < A.ctx.currentTime + 0.25) {
    const i = A.step % 16;
    const t = Math.max(0, (A.nextNote - A.ctx.currentTime) * 1000);
    const f = scale[pattern[i]] * (night ? 0.5 : 1);
    setTimeout(() => OWA.tone(f, 0.7, 'sine', 0.045), t);
    if (i === 0) setTimeout(() => OWA.tone(98, 2.2, 'sine', 0.09), t);
    if (i % 4 === 2) setTimeout(() => OWA.tone(f * 2, 0.3, 'triangle', 0.02), t);
    A.step++; A.nextNote += night ? 0.52 : 0.42;
  }
};
