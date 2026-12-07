// All sound is synthesised with the Web Audio API — no audio files, no network.
// A kick is a short low thump, the whistle is two tones, a goal is a horn plus a
// swell of crowd noise. Everything is created lazily on the first user gesture,
// so the game stays silent (and error-free) until the player interacts.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume, filterFreq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + seconds);
  }

  kick(power = 1) {
    this.tone(140, 0.09, 'sine', 0.5 * power);
    this.noise(0.06, 0.25 * power, 900);
  }

  pass() {
    this.tone(220, 0.07, 'triangle', 0.3);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this.tone(2350, 0.28, 'square', 0.12, i * 0.34);
      this.tone(2450, 0.28, 'square', 0.08, i * 0.34);
    }
  }

  goalCheer() {
    // A rising crowd roar, then a short horn.
    this.noise(1.6, 0.5, 700);
    this.noise(1.2, 0.35, 1400, 0.15);
    this.tone(392, 0.7, 'sawtooth', 0.16, 0.1);
    this.tone(523, 0.7, 'sawtooth', 0.16, 0.1);
  }

  bounce() {
    this.tone(180, 0.05, 'sine', 0.15);
  }
}
