// The Last Light — sound: tiny WebAudio synth, no audio files.
// Everything starts on the first user gesture (autoplay policy).

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientOn = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch { return false; }
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
    if (!ensure() || muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* ignore */ }
  }

  function startAmbient() {
    if (ambientOn || !ensure() || muted) return;
    ambientOn = true;
    try {
      // Gentle sea wash: looped noise through a low-pass filter, very quiet.
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 320;
      const g = ctx.createGain();
      g.gain.value = 0.035;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start();
      lfo.start();
    } catch { /* ignore */ }
  }

  return {
    unlock() { if (ensure()) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); startAmbient(); } },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; },
    isMuted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.08); },
    pickup() { tone(523, 0.1, 'sine', 0.14); tone(784, 0.14, 'sine', 0.14, 0.08); },
    page() { tone(300, 0.08, 'triangle', 0.08); tone(420, 0.08, 'triangle', 0.07, 0.06); },
    door() { tone(180, 0.25, 'triangle', 0.12, 0, 120); tone(90, 0.3, 'sine', 0.1, 0.05); },
    success() { tone(523, 0.12, 'sine', 0.14); tone(659, 0.12, 'sine', 0.14, 0.09); tone(784, 0.2, 'sine', 0.16, 0.18); },
    error() { tone(160, 0.18, 'square', 0.06, 0, 110); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.16, i * 0.14));
      tone(1319, 0.6, 'sine', 0.14, 0.6);
    },
  };
}
