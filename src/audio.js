// Lightweight Web Audio API synthesizer for firework bursts & upbeat celebratory chimes

export class CelebrationAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.noiseBuffer = null;
    this.chimeTimer = null;
    this.step = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(1.5);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  createNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.enabled) {
      if (!this.ensureContext()) return false;
      this.startChimes();
    } else {
      this.stopChimes();
    }
    return this.enabled;
  }

  startChimes() {
    this.stopChimes();
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99];
    this.chimeTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = notes[this.step % notes.length];
      this.step += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    }, 420);
  }

  stopChimes() {
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  playLaunch(panValue = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.45);
    filter.Q.value = 3.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    src.connect(filter);
    filter.connect(gain);
    if (panner) {
      panner.pan.value = Math.max(-0.8, Math.min(0.8, panValue));
      gain.connect(panner);
      panner.connect(this.ctx.destination);
    } else {
      gain.connect(this.ctx.destination);
    }
    src.start(now);
    src.stop(now + 0.55);
  }

  playBurst(panValue = 0, intensity = 1) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Deep boom thump
    const osc = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);

    boomGain.gain.setValueAtTime(0.18 * intensity, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(boomGain);
    boomGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    // Crackle tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2400, now);
    lowpass.frequency.exponentialRampToValueAtTime(420, now + 0.9);

    const crackleGain = this.ctx.createGain();
    crackleGain.gain.setValueAtTime(0.09 * intensity, now);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    noise.connect(lowpass);
    lowpass.connect(crackleGain);
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, panValue));
      crackleGain.connect(panner);
      panner.connect(this.ctx.destination);
    } else {
      crackleGain.connect(this.ctx.destination);
    }
    noise.start(now);
    noise.stop(now + 1.0);
  }
}
