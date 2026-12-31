import fs from 'node:fs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Upbeat celebratory soundtrack + synced firework whistles, booms & crackles
export function generateSoundtrackWav(outPath, durationSec = 20) {
  const sampleRate = 48000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);
  const rng = mulberry32(2027);

  // Uplifting C-major / G / Am / F celebratory progression (120 BPM = 0.5s beat)
  const chords = [
    [261.63, 329.63, 392.0, 523.25], // Cmaj
    [196.0, 246.94, 293.66, 392.0], // Gmaj
    [220.0, 261.63, 329.63, 440.0], // Amin
    [174.61, 220.0, 261.63, 349.23], // Fmaj
  ];
  const arpPattern = [0, 1, 2, 3, 2, 1, 3, 2];

  // Warm synth pad + bright chime arpeggio
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const bar = Math.floor(t / 2.0);
    const chord = chords[bar % chords.length];
    const barPos = (t % 2.0) / 2.0;

    // Gentle swell envelope
    const masterEnv =
      Math.min(1, t / 0.8) *
      Math.min(1, Math.max(0, (durationSec - t) / 1.2)) *
      (t >= 5.65 ? 1.18 : 0.82);

    // Warm pad
    let pad = 0;
    for (let k = 0; k < chord.length; k++) {
      const f = chord[k];
      pad += Math.sin(2 * Math.PI * f * t) * 0.045;
      pad += Math.sin(2 * Math.PI * f * 0.5 * t) * 0.03;
    }

    // Sparkly upbeat arpeggio every 0.25s (16th/8th feel)
    const stepIdx = Math.floor(t / 0.25);
    const stepLocal = t - stepIdx * 0.25;
    const noteFreq = chord[arpPattern[stepIdx % arpPattern.length]] * 2;
    const bellEnv = Math.exp(-stepLocal * 10.5) * (t > 1.2 ? 1.0 : 0.5);
    const bell =
      (Math.sin(2 * Math.PI * noteFreq * t) +
        0.35 * Math.sin(2 * Math.PI * noteFreq * 2 * t)) *
      bellEnv *
      0.085;

    // Soft celebratory pulse kick on beat after 2027 drop
    let kick = 0;
    if (t >= 5.75) {
      const beatLocal = (t - 5.75) % 0.5;
      if (beatLocal < 0.18) {
        const kf = 110 * Math.exp(-beatLocal * 22) + 42;
        kick = Math.sin(2 * Math.PI * kf * beatLocal) * Math.exp(-beatLocal * 16) * 0.22;
      }
    }

    const pan = Math.sin(barPos * Math.PI * 2) * 0.12;
    left[i] += (pad + bell * (1 - pan) + kick) * masterEnv;
    right[i] += (pad + bell * (1 + pan) + kick) * masterEnv;
  }

  // Add firework launch whooshes + bursts synced with engine.js schedule
  const bursts = [
    { t: 0.97, pan: -0.45, gain: 0.55 },
    { t: 1.27, pan: 0.45, gain: 0.55 },
    { t: 1.77, pan: 0.0, gain: 0.72 },
    { t: 2.17, pan: -0.15, gain: 0.65 },
    { t: 2.27, pan: 0.15, gain: 0.65 },
    { t: 3.02, pan: -0.65, gain: 0.52 },
    { t: 3.52, pan: 0.68, gain: 0.55 },
    { t: 4.22, pan: -0.4, gain: 0.55 },
    { t: 4.82, pan: 0.45, gain: 0.6 },
    { t: 5.42, pan: -0.15, gain: 0.55 },
    // Grand 2027 climax!
    { t: 5.77, pan: 0.0, gain: 0.98 },
    { t: 5.97, pan: -0.35, gain: 0.72 },
    { t: 6.02, pan: 0.35, gain: 0.72 },
    { t: 7.12, pan: -0.45, gain: 0.58 },
    { t: 7.62, pan: 0.45, gain: 0.58 },
    { t: 8.42, pan: -0.25, gain: 0.55 },
    { t: 9.02, pan: 0.25, gain: 0.55 },
    { t: 9.82, pan: -0.35, gain: 0.5 },
    { t: 10.52, pan: 0.35, gain: 0.5 },
    { t: 11.32, pan: -0.15, gain: 0.58 },
    { t: 11.92, pan: 0.15, gain: 0.58 },
    { t: 12.62, pan: -0.35, gain: 0.55 },
    { t: 13.22, pan: 0.35, gain: 0.55 },
    { t: 13.92, pan: 0.0, gain: 0.68 },
    { t: 14.52, pan: -0.4, gain: 0.55 },
    { t: 15.12, pan: 0.4, gain: 0.55 },
    // Finale salvo
    { t: 15.82, pan: -0.35, gain: 0.68 },
    { t: 16.02, pan: 0.35, gain: 0.68 },
    { t: 16.62, pan: 0.0, gain: 0.8 },
    { t: 17.22, pan: -0.45, gain: 0.58 },
    { t: 17.52, pan: 0.45, gain: 0.58 },
    { t: 18.02, pan: -0.2, gain: 0.65 },
    { t: 18.32, pan: 0.2, gain: 0.65 },
    { t: 18.82, pan: 0.0, gain: 0.85 },
    { t: 19.22, pan: -0.3, gain: 0.65 },
    { t: 19.42, pan: 0.3, gain: 0.65 },
  ];

  for (const b of bursts) {
    // Launch whoosh (0.45s before burst)
    const wStart = Math.max(0, Math.floor((b.t - 0.45) * sampleRate));
    const wLen = Math.floor(0.42 * sampleRate);
    let lp = 0;
    for (let k = 0; k < wLen && wStart + k < numSamples; k++) {
      const u = k / wLen;
      const env = Math.sin(u * Math.PI) * 0.09 * b.gain;
      const n = (rng() * 2 - 1);
      lp = lp * 0.82 + n * 0.18;
      const lGain = Math.max(0.2, 1 - b.pan * 0.5);
      const rGain = Math.max(0.2, 1 + b.pan * 0.5);
      left[wStart + k] += lp * env * lGain;
      right[wStart + k] += lp * env * rGain;
    }

    // Burst boom + crackle tail
    const bStart = Math.floor(b.t * sampleRate);
    const bLen = Math.floor(1.35 * sampleRate);
    let low = 0;
    for (let k = 0; k < bLen && bStart + k < numSamples; k++) {
      const dt = k / sampleRate;
      const boomEnv = Math.exp(-dt * 7.5);
      const thump = Math.sin(2 * Math.PI * (65 * Math.exp(-dt * 8) + 32) * dt) * boomEnv * 0.36;
      const noise = rng() * 2 - 1;
      low = low * 0.9 + noise * 0.1;
      const crackleGate = dt > 0.12 && rng() > 0.975 ? 1.8 : 0.35;
      const tail = (low * 0.65 + noise * 0.35 * crackleGate) * Math.exp(-dt * 3.4) * 0.28;
      const sig = (thump + tail) * b.gain;

      const lGain = Math.max(0.15, 1 - b.pan * 0.55);
      const rGain = Math.max(0.15, 1 + b.pan * 0.55);
      left[bStart + k] += sig * lGain;
      right[bStart + k] += sig * rGain;
    }
  }

  // Soft limiter + 16-bit PCM WAV encoding
  const headerSize = 44;
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(headerSize + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const l = Math.tanh(left[i]);
    const r = Math.tanh(right[i]);
    buf.writeInt16LE(Math.round(l * 32767), headerSize + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), headerSize + i * 4 + 2);
  }

  fs.writeFileSync(outPath, buf);
}
