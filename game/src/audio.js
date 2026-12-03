// audio.js — tiny WebAudio bleeps, generated in code, no sound files.
// Created lazily on first user gesture so browsers allow it.
let actx = null;

export function ensureAudio(state) {
  if (state.muted) return null;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  } catch {
    return null;
  }
}

export function blip(state, freq = 880, dur = 0.08, type = 'sine', gain = 0.05) {
  const ctx = ensureAudio(state);
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch { /* sound is optional */ }
}

export function coinSound(state) {
  blip(state, 1320, 0.07, 'sine', 0.045);
  setTimeout(() => blip(state, 1760, 0.09, 'sine', 0.04), 55);
}

export function buildSound(state) {
  blip(state, 523, 0.1, 'triangle', 0.06);
  setTimeout(() => blip(state, 784, 0.12, 'triangle', 0.06), 90);
}

export function badSound(state) {
  blip(state, 220, 0.16, 'sawtooth', 0.03);
}
