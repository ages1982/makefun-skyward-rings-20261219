// WebAudio engine hum, ring chime and touchdown thump — no audio files.
export function makeAudio() {
  let ctx = null, osc = null, gain = null, muted = false;
  function ensure() {
    if (ctx || muted) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); gain = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 62; gain.gain.value = 0.0;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
    } catch { ctx = null; }
  }
  function tone(freq, dur, vol = 0.12, type = 'sine') {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (gain) gain.gain.value = 0; return muted; },
    engine(throttle, speed, flying) {
      if (!ctx || muted) return;
      osc.frequency.value = 48 + throttle * 74 + speed * 0.22;
      gain.gain.value = flying ? 0.018 + throttle * 0.03 : 0;
    },
    ring() { tone(880, 0.35); setTimeout(() => tone(1318, 0.45), 90); },
    warn() { tone(220, 0.22, 0.1, 'square'); },
    thump(hard) { tone(hard ? 70 : 110, 0.4, 0.22, 'triangle'); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5), i * 140)); },
  };
}
