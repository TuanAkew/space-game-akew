// Small synthesized sounds: scan ping, docking chime, hull groan. No audio files.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination); osc.start(); osc.stop(ac.currentTime + dur);
}
export const sound = {
  scan: () => tone(880, 0.7, 'sine', 0.07, 1320),
  found: () => { tone(660, 0.25); setTimeout(() => tone(990, 0.4), 120); },
  dock: () => { tone(392, 0.3, 'triangle', 0.09); setTimeout(() => tone(587, 0.45, 'triangle', 0.09), 140); },
  hurt: () => tone(90, 0.35, 'sawtooth', 0.06, 55),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.09), i * 160)),
};
