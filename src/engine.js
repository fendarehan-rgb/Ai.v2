// Deterministic HTML5 Canvas Video Engine for Medan New Year 2026 -> 2027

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

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

const PALETTES = [
  ['#ffd166', '#ffb703', '#fff3b0'], // Royal Gold
  ['#ff4d6d', '#ff8fa3', '#ffd6e0'], // Crimson Rose
  ['#4cc9f0', '#90e0ef', '#e0fbfc'], // Electric Cyan
  ['#c77dff', '#e0aaff', '#ffcbf2'], // Festive Violet
  ['#80ed99', '#57cc99', '#d8f3dc'], // Emerald Mint
  ['#ff9f1c', '#ffbf69', '#ffffff'], // Warm Amber
];

function sampleTextPoints(text, font, targetX, targetY, maxPoints = 950) {
  const off = document.createElement('canvas');
  off.width = 960;
  off.height = 280;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, off.width, off.height);
  octx.font = font;
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.fillStyle = '#ffffff';
  octx.fillText(text, off.width / 2, off.height / 2);

  const img = octx.getImageData(0, 0, off.width, off.height).data;
  const raw = [];
  const step = 4;
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = img[(y * off.width + x) * 4 + 3];
      if (alpha > 110) {
        raw.push({
          x: targetX + (x - off.width / 2),
          y: targetY + (y - off.height / 2),
        });
      }
    }
  }
  if (raw.length <= maxPoints) return raw;
  const stride = raw.length / maxPoints;
  const out = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(raw[Math.floor(i * stride)]);
  }
  return out;
}

function wrapTextLines(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

export class MedanNewYearEngine {
  constructor(canvas, config, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config;
    this.assets = assets; // { skyline: Image, photos: Array<Image|null> }
    this.width = config.width || 1920;
    this.height = config.height || 1080;
    this.fps = config.fps || 30;
    this.duration = config.durationSeconds || 20;

    this.points2026 = [];
    this.points2027 = [];
    this.stars = [];
    this.scheduledRockets = [];
    this.resetSimulation();
  }

  initGeometry() {
    const fromYear = this.config.fromYear || '2026';
    const toYear = this.config.toYear || '2027';
    this.points2026 = sampleTextPoints(
      fromYear,
      '900 176px "Cinzel", Georgia, serif',
      this.width * 0.5,
      202,
      880
    );
    this.points2027 = sampleTextPoints(
      toYear,
      '900 186px "Cinzel", Georgia, serif',
      this.width * 0.5,
      198,
      960
    );

    const rng = mulberry32(20270101);
    this.stars = Array.from({ length: 140 }, () => ({
      x: rng() * this.width,
      y: rng() * (this.height * 0.58),
      r: 0.7 + rng() * 1.6,
      phase: rng() * Math.PI * 2,
      speed: 1.2 + rng() * 2.5,
      tint: rng() > 0.75 ? '#ffe8a3' : '#dbeafe',
    }));

    // Deterministic rocket show choreography across 0..durationSeconds
    this.scheduledRockets = [
      // Opening anticipation volleys
      { launchAt: 0.25, x0: 470, x1: 510, y1: 250, palette: 0, style: 'chrysanthemum', scale: 0.95 },
      { launchAt: 0.55, x0: 1420, x1: 1380, y1: 230, palette: 2, style: 'peony', scale: 0.95 },
      { launchAt: 1.05, x0: 960, x1: 960, y1: 195, palette: 1, style: 'willow', scale: 1.15 },

      // Rockets forming 2026
      { launchAt: 1.45, x0: 760, x1: 810, y1: 205, palette: 0, style: 'peony', scale: 0.9 },
      { launchAt: 1.55, x0: 1160, x1: 1110, y1: 205, palette: 5, style: 'peony', scale: 0.9 },

      // Supporting side bursts during 2026
      { launchAt: 2.3, x0: 320, x1: 290, y1: 280, palette: 2, style: 'ring', scale: 0.85 },
      { launchAt: 2.8, x0: 1620, x1: 1640, y1: 270, palette: 3, style: 'chrysanthemum', scale: 0.88 },
      { launchAt: 3.5, x0: 540, x1: 495, y1: 225, palette: 4, style: 'peony', scale: 0.9 },
      { launchAt: 4.1, x0: 1380, x1: 1435, y1: 220, palette: 1, style: 'willow', scale: 0.95 },
      { launchAt: 4.7, x0: 820, x1: 790, y1: 310, palette: 0, style: 'ring', scale: 0.85 },

      // Transition climax -> 2027!
      { launchAt: 5.05, x0: 960, x1: 960, y1: 200, palette: 0, style: 'grand2027', scale: 1.35 },
      { launchAt: 5.25, x0: 660, x1: 610, y1: 190, palette: 2, style: 'chrysanthemum', scale: 1.05 },
      { launchAt: 5.30, x0: 1260, x1: 1310, y1: 190, palette: 1, style: 'chrysanthemum', scale: 1.05 },

      // Greeting bloom & side sky celebration
      { launchAt: 6.4, x0: 420, x1: 470, y1: 260, palette: 5, style: 'willow', scale: 1.0 },
      { launchAt: 6.9, x0: 1500, x1: 1450, y1: 255, palette: 3, style: 'peony', scale: 1.0 },
      { launchAt: 7.7, x0: 710, x1: 680, y1: 160, palette: 0, style: 'chrysanthemum', scale: 0.95 },
      { launchAt: 8.3, x0: 1220, x1: 1255, y1: 155, palette: 2, style: 'ring', scale: 0.95 },
      { launchAt: 9.1, x0: 540, x1: 540, y1: 430, palette: 4, style: 'peony', scale: 0.85 },
      { launchAt: 9.8, x0: 1390, x1: 1380, y1: 425, palette: 1, style: 'chrysanthemum', scale: 0.85 },

      // Photo cards entrance + continuous lively fireworks
      { launchAt: 10.6, x0: 880, x1: 840, y1: 130, palette: 0, style: 'willow', scale: 1.0 },
      { launchAt: 11.2, x0: 1060, x1: 1105, y1: 135, palette: 2, style: 'peony', scale: 1.0 },
      { launchAt: 11.9, x0: 590, x1: 560, y1: 290, palette: 3, style: 'chrysanthemum', scale: 0.9 },
      { launchAt: 12.5, x0: 1330, x1: 1365, y1: 280, palette: 5, style: 'ring', scale: 0.9 },
      { launchAt: 13.2, x0: 960, x1: 960, y1: 118, palette: 1, style: 'chrysanthemum', scale: 1.1 },
      { launchAt: 13.5, x0: 670, x1: 635, y1: 215, palette: 2, style: 'peony', scale: 1.05 },
      { launchAt: 13.7, x0: 1250, x1: 1290, y1: 210, palette: 0, style: 'chrysanthemum', scale: 1.05 },
      { launchAt: 13.9, x0: 495, x1: 525, y1: 185, palette: 5, style: 'willow', scale: 0.95 },
      { launchAt: 14.4, x0: 1425, x1: 1395, y1: 185, palette: 4, style: 'peony', scale: 0.95 },

      // Grand Finale salvo through the ending
      { launchAt: 15.1, x0: 660, x1: 620, y1: 155, palette: 2, style: 'chrysanthemum', scale: 1.08 },
      { launchAt: 15.3, x0: 1260, x1: 1300, y1: 155, palette: 1, style: 'chrysanthemum', scale: 1.08 },
      { launchAt: 15.9, x0: 960, x1: 960, y1: 125, palette: 0, style: 'willow', scale: 1.2 },
      { launchAt: 16.5, x0: 530, x1: 500, y1: 270, palette: 3, style: 'ring', scale: 0.95 },
      { launchAt: 16.8, x0: 1390, x1: 1420, y1: 270, palette: 5, style: 'peony', scale: 0.95 },
      { launchAt: 17.3, x0: 780, x1: 750, y1: 140, palette: 4, style: 'chrysanthemum', scale: 1.05 },
      { launchAt: 17.6, x0: 1140, x1: 1170, y1: 140, palette: 2, style: 'chrysanthemum', scale: 1.05 },
      { launchAt: 18.1, x0: 960, x1: 960, y1: 115, palette: 0, style: 'willow', scale: 1.25 },
      { launchAt: 18.5, x0: 620, x1: 585, y1: 220, palette: 1, style: 'peony', scale: 1.0 },
      { launchAt: 18.7, x0: 1300, x1: 1335, y1: 220, palette: 3, style: 'chrysanthemum', scale: 1.0 },
      { launchAt: 19.1, x0: 840, x1: 810, y1: 155, palette: 5, style: 'willow', scale: 1.05 },
      { launchAt: 19.2, x0: 1080, x1: 1110, y1: 155, palette: 2, style: 'chrysanthemum', scale: 1.05 },
    ];
  }

  resetSimulation() {
    this.rng = mulberry32(987654321);
    this.simTime = 0;
    this.simStep = 0;
    this.nextRocketIdx = 0;
    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.numeralBurst2026Done = false;
    this.numeralScatterDone = false;
    this.numeralBurst2027Done = false;
    this.greetingBurstDone = false;
  }

  spawnRocket(spec) {
    const flightDuration = 0.72;
    this.rockets.push({
      x0: spec.x0,
      y0: 665,
      x1: spec.x1,
      y1: spec.y1,
      x: spec.x0,
      y: 665,
      age: 0,
      duration: flightDuration,
      palette: PALETTES[spec.palette % PALETTES.length],
      style: spec.style,
      scale: spec.scale || 1,
      trail: [],
    });
  }

  explodeFirework(x, y, palette, style, scale = 1) {
    const count =
      style === 'willow'
        ? Math.round(130 * scale)
        : style === 'chrysanthemum'
          ? Math.round(145 * scale)
          : style === 'ring'
            ? Math.round(95 * scale)
            : Math.round(115 * scale);

    this.flashes.push({
      x,
      y,
      color: palette[0],
      intensity: 1.0 * scale,
      age: 0,
      maxAge: 1.05,
    });

    for (let i = 0; i < count; i++) {
      const angle =
        style === 'ring'
          ? (i / count) * Math.PI * 2 + (this.rng() - 0.5) * 0.05
          : this.rng() * Math.PI * 2;
      const baseSpeed =
        style === 'ring'
          ? (205 + this.rng() * 30) * scale
          : style === 'willow'
            ? (115 + this.rng() * 195) * scale
            : (85 + Math.pow(this.rng(), 0.65) * 245) * scale;

      const color = palette[Math.floor(this.rng() * palette.length)];
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        gravity: style === 'willow' ? 145 : 105,
        drag: style === 'willow' ? 0.962 : 0.952,
        age: 0,
        maxAge: (style === 'willow' ? 1.85 : 1.35) + this.rng() * 0.55,
        size: (style === 'willow' ? 2.4 : 2.8) + this.rng() * 1.8,
        color,
        twinkle: this.rng() > 0.45,
        trail: [],
        maxTrail: style === 'willow' || style === 'chrysanthemum' ? 8 : 5,
      });
    }

    // Inner bright core flash sparks
    for (let i = 0; i < 24; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = (40 + this.rng() * 90) * scale;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        gravity: 60,
        drag: 0.92,
        age: 0,
        maxAge: 0.45 + this.rng() * 0.25,
        size: 3.2,
        color: '#ffffff',
        twinkle: false,
        trail: [],
        maxTrail: 3,
      });
    }
  }

  stepPhysics(dt) {
    this.simTime += dt;
    this.simStep += 1;
    const t = this.simTime;

    while (
      this.nextRocketIdx < this.scheduledRockets.length &&
      t >= this.scheduledRockets[this.nextRocketIdx].launchAt
    ) {
      this.spawnRocket(this.scheduledRockets[this.nextRocketIdx]);
      this.nextRocketIdx++;
    }

    // Special firework bursts synced to numeral transitions
    if (!this.numeralBurst2026Done && t >= 1.9) {
      this.numeralBurst2026Done = true;
      this.flashes.push({
        x: this.width * 0.5,
        y: 200,
        color: '#ffd166',
        intensity: 1.25,
        age: 0,
        maxAge: 1.2,
      });
    }
    if (!this.numeralScatterDone && t >= 5.35) {
      this.numeralScatterDone = true;
      // Scatter sparks from 2026 points
      for (let i = 0; i < this.points2026.length; i += 4) {
        const p = this.points2026[i];
        const dx = p.x - this.width * 0.5;
        const dy = p.y - 202;
        const ang = Math.atan2(dy, dx) + (this.rng() - 0.5) * 0.7;
        const spd = 90 + this.rng() * 190;
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          gravity: 130,
          drag: 0.96,
          age: 0,
          maxAge: 0.9 + this.rng() * 0.5,
          size: 2.5,
          color: this.rng() > 0.4 ? '#ffd166' : '#ff8fa3',
          twinkle: true,
          trail: [],
          maxTrail: 5,
        });
      }
    }
    if (!this.numeralBurst2027Done && t >= 5.75) {
      this.numeralBurst2027Done = true;
      this.flashes.push({
        x: this.width * 0.5,
        y: 198,
        color: '#ffd166',
        intensity: 1.65,
        age: 0,
        maxAge: 1.4,
      });
      this.flashes.push({
        x: this.width * 0.42,
        y: 198,
        color: '#4cc9f0',
        intensity: 0.9,
        age: 0,
        maxAge: 1.1,
      });
      // Celebratory gold ring around 2027
      this.explodeFirework(this.width * 0.5, 198, PALETTES[0], 'ring', 1.35);
    }

    // Update rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      const p = clamp(r.age / r.duration, 0, 1);
      const easeP = 1 - Math.pow(1 - p, 1.85);
      const curve = Math.sin(p * Math.PI) * ((r.x1 - r.x0) * 0.15);
      r.x = lerp(r.x0, r.x1, easeP) + curve;
      r.y = lerp(r.y0, r.y1, easeP);
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.shift();

      // Emit rocket tail sparks
      if (this.simStep % 1 === 0) {
        this.particles.push({
          x: r.x + (this.rng() - 0.5) * 4,
          y: r.y + 4,
          vx: (this.rng() - 0.5) * 28,
          vy: 45 + this.rng() * 55,
          gravity: 80,
          drag: 0.94,
          age: 0,
          maxAge: 0.32 + this.rng() * 0.18,
          size: 2.1,
          color: '#ffe8a3',
          twinkle: false,
          trail: [],
          maxTrail: 2,
        });
      }

      if (p >= 1) {
        this.explodeFirework(r.x1, r.y1, r.palette, r.style, r.scale);
        this.rockets.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.maxAge) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.trail.push({ x: pt.x, y: pt.y });
      if (pt.trail.length > pt.maxTrail) pt.trail.shift();

      const damp = Math.pow(pt.drag, dt * 30);
      pt.vx *= damp;
      pt.vy = pt.vy * damp + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    // Update flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const fl = this.flashes[i];
      fl.age += dt;
      if (fl.age >= fl.maxAge) {
        this.flashes.splice(i, 1);
      }
    }
  }

  seekToTime(targetTime) {
    const clamped = clamp(targetTime, 0, this.duration);
    const dt = 1 / this.fps;
    if (clamped < this.simTime - 0.001) {
      this.resetSimulation();
    }
    const stepsNeeded = Math.round((clamped - this.simTime) / dt);
    for (let i = 0; i < stepsNeeded; i++) {
      this.stepPhysics(dt);
    }
  }

  renderAtTime(targetTime) {
    this.seekToTime(targetTime);
    this.drawFrame(this.simTime);
  }

  renderFrameIndex(frameIdx) {
    const targetTime = frameIdx / this.fps;
    this.renderAtTime(targetTime);
  }

  drawFrame(t) {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    if (this.points2026.length === 0) {
      this.initGeometry();
    }

    ctx.clearRect(0, 0, W, H);

    // 1. Base Medan Skyline Artwork with subtle slow cinematic breathing zoom
    const zoom = 1 + 0.015 * easeInOutCubic(t / this.duration);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.72);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.72);
    if (this.assets.skyline) {
      ctx.drawImage(this.assets.skyline, 0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#050816');
      g.addColorStop(1, '#141a33');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // 2. Twinkling night stars in upper sky
    ctx.save();
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Ambient firework sky glow & warm reflections on Medan buildings + plaza
    this.drawSkyAndBuildingReflections(ctx, t);

    // 4. Firework rockets & burst particles
    this.drawFireworks(ctx, t);

    // 5. Particle-formed "2026" -> "2027" transition
    this.drawYearTransition(ctx, t);

    // 6. Glowing "Happy New Year!" & Custom Message
    this.drawGreetingAndMessage(ctx, t);

    // 7. Four Framed Photo Cards along upper/mid left & right sky wings
    this.drawPhotoCards(ctx, t);

    // 8. Subtle Medan city header pill + cinematic vignette
    this.drawCityBadgeAndVignette(ctx, t);
  }

  drawSkyAndBuildingReflections(ctx, t) {
    const W = this.width;
    const H = this.height;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Always-on warm architectural glow pulse on Balai Kota clock tower & Istana Maimun
    const clockPulse = 0.16 + 0.08 * Math.sin(t * 2.4);
    const clockGrad = ctx.createRadialGradient(605, 747, 4, 605, 747, 130);
    clockGrad.addColorStop(0, `rgba(255, 224, 140, ${clockPulse + 0.18})`);
    clockGrad.addColorStop(0.5, `rgba(255, 175, 64, ${clockPulse})`);
    clockGrad.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = clockGrad;
    ctx.beginPath();
    ctx.arc(605, 747, 130, 0, Math.PI * 2);
    ctx.fill();

    // Dynamic reflections driven by active firework flashes
    let totalFlash = 0;
    let avgX = W * 0.5;
    let weightedColor = '#ffd166';
    for (const fl of this.flashes) {
      const p = fl.age / fl.maxAge;
      const env = Math.sin(clamp(p * 3.2, 0, 1) * Math.PI * 0.5) * Math.pow(1 - p, 1.8);
      const strength = fl.intensity * env;
      if (strength <= 0.01) continue;
      totalFlash += strength;
      avgX = fl.x;
      weightedColor = fl.color;

      // Sky bloom behind burst
      const skyGlow = ctx.createRadialGradient(fl.x, fl.y, 10, fl.x, fl.y, 380 * fl.intensity);
      skyGlow.addColorStop(0, `${fl.color}55`);
      skyGlow.addColorStop(0.45, `${fl.color}22`);
      skyGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = skyGlow;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 380 * fl.intensity, 0, Math.PI * 2);
      ctx.fill();
    }

    if (totalFlash > 0.02) {
      const clampedFlash = Math.min(totalFlash, 1.8);

      // Warm reflection wash across Balai Kota Medan (left-center)
      const bkIntensity = clampedFlash * (0.14 + 0.08 * (1 - Math.min(1, Math.abs(avgX - 580) / 1100)));
      const bkGrad = ctx.createRadialGradient(580, 810, 30, 580, 830, 380);
      bkGrad.addColorStop(0, `rgba(255, 208, 120, ${bkIntensity})`);
      bkGrad.addColorStop(0.55, `rgba(255, 165, 80, ${bkIntensity * 0.42})`);
      bkGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bkGrad;
      ctx.beginPath();
      ctx.arc(580, 830, 380, 0, Math.PI * 2);
      ctx.fill();

      // Warm reflection wash across Istana Maimun (right-center)
      const imIntensity = clampedFlash * (0.15 + 0.08 * (1 - Math.min(1, Math.abs(avgX - 1380) / 1100)));
      const imGrad = ctx.createRadialGradient(1375, 830, 30, 1375, 845, 430);
      imGrad.addColorStop(0, `rgba(255, 214, 110, ${imIntensity})`);
      imGrad.addColorStop(0.55, `rgba(255, 170, 75, ${imIntensity * 0.45})`);
      imGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = imGrad;
      ctx.beginPath();
      ctx.arc(1375, 845, 430, 0, Math.PI * 2);
      ctx.fill();

      // Wet foreground plaza reflection shimmer
      const plazaGrad = ctx.createLinearGradient(0, 955, 0, H);
      plazaGrad.addColorStop(0, 'rgba(255, 200, 100, 0)');
      plazaGrad.addColorStop(0.5, `rgba(255, 198, 110, ${clampedFlash * 0.14})`);
      plazaGrad.addColorStop(1, `${weightedColor}22`);
      ctx.fillStyle = plazaGrad;
      ctx.fillRect(0, 955, W, H - 955);
    }

    ctx.restore();
  }

  drawFireworks(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Ascending rockets
    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        for (let i = 1; i < r.trail.length; i++) {
          const a = i / r.trail.length;
          ctx.strokeStyle = `rgba(255, 232, 165, ${a * 0.75})`;
          ctx.lineWidth = 2.5 * a;
          ctx.beginPath();
          ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y);
          ctx.lineTo(r.trail[i].x, r.trail[i].y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Burst particles + trails
    for (const pt of this.particles) {
      const life = pt.age / pt.maxAge;
      let alpha = 1 - Math.pow(life, 1.5);
      if (pt.twinkle && life > 0.35) {
        alpha *= 0.45 + 0.55 * Math.sin(pt.age * 28 + pt.x);
      }
      if (alpha <= 0.02) continue;

      if (pt.trail.length > 1) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, pt.size * 0.65 * (1 - life * 0.5));
        ctx.globalAlpha = alpha * 0.58;
        ctx.beginPath();
        ctx.moveTo(pt.trail[0].x, pt.trail[0].y);
        for (let i = 1; i < pt.trail.length; i++) {
          ctx.lineTo(pt.trail[i].x, pt.trail[i].y);
        }
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1 - life * 0.35), 0, Math.PI * 2);
      ctx.fill();

      // Soft spark halo
      if (pt.size > 2.2) {
        ctx.globalAlpha = alpha * 0.25;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawYearTransition(ctx, t) {
    const W = this.width;
    const fromYear = this.config.fromYear || '2026';
    const toYear = this.config.toYear || '2027';

    // 2026 appears 1.85s -> 5.45s
    if (t >= 1.75 && t <= 5.75) {
      const enter = easeOutBack((t - 1.75) / 0.65);
      const exit = t > 5.2 ? 1 - easeInOutCubic((t - 5.2) / 0.55) : 1;
      const alpha = clamp(enter, 0, 1) * clamp(exit, 0, 1);
      const scale = lerp(0.75, 1.0, enter) * (t > 5.2 ? lerp(1.0, 1.18, (t - 5.2) / 0.55) : 1);

      // Glowing firework-particle numeral points for 2026
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.points2026.length; i++) {
        const pt = this.points2026[i];
        const px = W * 0.5 + (pt.x - W * 0.5) * scale;
        const py = 202 + (pt.y - 202) * scale;
        const shimmer = 0.55 + 0.45 * Math.sin(t * 14 + pt.x * 0.09 + pt.y * 0.13);
        ctx.globalAlpha = alpha * shimmer * 0.85;
        ctx.fillStyle = i % 3 === 0 ? '#fff5cc' : i % 3 === 1 ? '#ffd166' : '#ff9f1c';
        ctx.beginPath();
        ctx.arc(px, py, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle glowing core text underneath particles for legibility
      ctx.globalAlpha = alpha * 0.6;
      ctx.font = '900 176px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 32;
      ctx.fillStyle = '#fff3b0';
      ctx.save();
      ctx.translate(W * 0.5, 202);
      ctx.scale(scale, scale);
      ctx.fillText(fromYear, 0, 0);
      ctx.restore();
      ctx.restore();
    }

    // 2027 bursts in at t = 5.65s and holds brightly through the ending!
    if (t >= 5.65) {
      const enter = easeOutBack((t - 5.65) / 0.7);
      const scale = lerp(0.55, 1.0, enter);
      const alpha = clamp((t - 5.65) / 0.45, 0, 1);

      // Gentle upward settle once "Happy New Year!" enters around 7.5s
      const settleY = lerp(202, 180, easeInOutCubic((t - 7.1) / 0.9));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Shimmering firework ember particles outlining 2027
      for (let i = 0; i < this.points2027.length; i++) {
        const pt = this.points2027[i];
        const px = W * 0.5 + (pt.x - W * 0.5) * scale;
        const py = settleY + (pt.y - 198) * scale;
        const twinkle = 0.5 + 0.5 * Math.sin(t * 16 + pt.x * 0.08 + pt.y * 0.11);
        ctx.globalAlpha = alpha * twinkle * 0.9;
        ctx.fillStyle =
          i % 4 === 0
            ? '#ffffff'
            : i % 4 === 1
              ? '#ffd166'
              : i % 4 === 2
                ? '#ffbe0b'
                : '#90e0ef';
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Radiant metallic gold fill for crisp readability
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha * 0.94;
      ctx.save();
      ctx.translate(W * 0.5, settleY);
      ctx.scale(scale, scale);
      ctx.font = '900 180px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const goldGrad = ctx.createLinearGradient(0, -85, 0, 85);
      goldGrad.addColorStop(0, '#ffffff');
      goldGrad.addColorStop(0.32, '#ffe89c');
      goldGrad.addColorStop(0.68, '#ffbe2e');
      goldGrad.addColorStop(1, '#ff8800');

      ctx.shadowColor = 'rgba(255, 190, 46, 0.92)';
      ctx.shadowBlur = 38;
      ctx.fillStyle = goldGrad;
      ctx.fillText(toYear, 0, 0);

      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 250, 220, 0.75)';
      ctx.strokeText(toYear, 0, 0);
      ctx.restore();

      ctx.restore();
    }
  }

  drawGreetingAndMessage(ctx, t) {
    const W = this.width;
    const greeting = this.config.greeting || 'Happy New Year!';
    const customMsg = this.config.customMessage || '';

    // "Happy New Year!" blooms at t = 7.4s
    if (t >= 7.4) {
      const p = easeOutCubic((t - 7.4) / 0.95);
      const y = lerp(346, 318, p);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '400 92px "Great Vibes", "Cinzel", Georgia, serif';

      const grad = ctx.createLinearGradient(W * 0.35, y - 35, W * 0.65, y + 35);
      grad.addColorStop(0, '#ffe8a3');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(1, '#ffd166');

      ctx.shadowColor = 'rgba(255, 200, 80, 0.95)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = grad;
      ctx.fillText(greeting, W * 0.5, y);

      // Subtle decorative gold divider line
      const lineW = 360 * p;
      const lineGrad = ctx.createLinearGradient(W * 0.5 - lineW * 0.5, 0, W * 0.5 + lineW * 0.5, 0);
      lineGrad.addColorStop(0, 'rgba(255, 209, 102, 0)');
      lineGrad.addColorStop(0.5, 'rgba(255, 232, 163, 0.92)');
      lineGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - lineW * 0.5, y + 54);
      ctx.lineTo(W * 0.5 + lineW * 0.5, y + 54);
      ctx.stroke();
      ctx.restore();
    }

    // Custom message appears at t = 8.4s cleanly inside central sky safe zone
    if (t >= 8.4 && customMsg.trim().length > 0) {
      const p = easeOutCubic((t - 8.4) / 0.95);
      const baseY = lerp(436, 418, p);

      ctx.save();
      ctx.globalAlpha = p;
      ctx.font = '600 28px "Plus Jakarta Sans", "Liberation Sans", sans-serif';
      const lines = wrapTextLines(ctx, customMsg, 790).slice(0, 3);
      const lineH = 38;
      const boxH = Math.max(66, lines.length * lineH + 34);
      const boxW = Math.min(860, Math.max(460, ...lines.map((l) => ctx.measureText(l).width + 76)));
      const boxX = W * 0.5 - boxW * 0.5;
      const boxY = baseY - 14;

      // Soft dark celestial glass card so custom text stays crisp against fireworks
      ctx.fillStyle = 'rgba(8, 14, 34, 0.62)';
      ctx.strokeStyle = 'rgba(255, 215, 115, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = 'rgba(255, 209, 102, 0.45)';
      ctx.shadowBlur = 12;

      const startTextY = boxY + boxH * 0.5 - ((lines.length - 1) * lineH) * 0.5;
      lines.forEach((line, idx) => {
        ctx.fillText(line, W * 0.5, startTextY + idx * lineH);
      });
      ctx.restore();
    }
  }

  drawPhotoCards(ctx, t) {
    const photos = this.config.photos || [];
    // 4 safe sky wing positions (strictly left/right of central text & above Medan skyline)
    const slots = [
      { cx: 224, cy: 174, tilt: -0.048, enterAt: 8.5, fromX: -260, fromY: 130 },
      { cx: 1696, cy: 174, tilt: 0.048, enterAt: 9.4, fromX: 2180, fromY: 130 },
      { cx: 234, cy: 444, tilt: 0.036, enterAt: 10.3, fromX: -260, fromY: 480 },
      { cx: 1686, cy: 444, tilt: -0.036, enterAt: 11.2, fromX: 2180, fromY: 480 },
    ];

    const cardW = 352;
    const cardH = 236;
    const imgPad = 12;
    const imgW = cardW - imgPad * 2;
    const imgH = 166;

    slots.forEach((slot, idx) => {
      if (t < slot.enterAt) return;

      const p = easeOutBack((t - slot.enterAt) / 0.85);
      const fade = clamp((t - slot.enterAt) / 0.45, 0, 1);

      // Gentle ambient float after entrance
      const floatAge = Math.max(0, t - slot.enterAt - 0.85);
      const floatY = Math.sin(floatAge * 1.4 + idx * 1.7) * 5;
      const floatTilt = slot.tilt + Math.sin(floatAge * 0.9 + idx) * 0.009;

      // Spotlight pulse cycling across the 4 photos in finale (t >= 13.0)
      let spotlight = 0;
      if (t >= 13.0) {
        const cycle = (t - 13.0) / 1.45;
        const activeIdx = Math.floor(cycle) % 4;
        const local = cycle - Math.floor(cycle);
        if (activeIdx === idx) {
          spotlight = Math.sin(local * Math.PI);
        }
      }

      const cx = lerp(slot.fromX, slot.cx, p);
      const cy = lerp(slot.fromY, slot.cy, p) + floatY;
      const scale = lerp(0.84, 1.0, p) + spotlight * 0.038;

      const meta = photos[idx] || { title: `Photo ${idx + 1}`, description: '' };
      const img = this.assets.photos ? this.assets.photos[idx] : null;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(cx, cy);
      ctx.rotate(floatTilt);
      ctx.scale(scale, scale);

      // Outer golden spotlight shadow
      ctx.shadowColor =
        spotlight > 0.15
          ? `rgba(255, 209, 102, ${0.45 + spotlight * 0.4})`
          : 'rgba(0, 0, 0, 0.58)';
      ctx.shadowBlur = spotlight > 0.15 ? 28 : 18;
      ctx.shadowOffsetY = 8;

      // Frame card body (deep midnight glass + gold rim)
      const cardGrad = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
      cardGrad.addColorStop(0, 'rgba(20, 28, 56, 0.92)');
      cardGrad.addColorStop(1, 'rgba(11, 16, 36, 0.95)');
      ctx.fillStyle = cardGrad;
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = spotlight > 0.15 ? 2.6 : 1.6;
      ctx.strokeStyle =
        spotlight > 0.15
          ? `rgba(255, 224, 130, ${0.75 + spotlight * 0.25})`
          : 'rgba(255, 209, 102, 0.62)';
      ctx.stroke();

      // Photo viewport clip
      const vx = -cardW / 2 + imgPad;
      const vy = -cardH / 2 + imgPad;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(vx, vy, imgW, imgH, 8);
      ctx.clip();

      if (img && img.complete && img.naturalWidth > 0) {
        // Cover-fit with gentle Ken Burns zoom
        const kb = 1 + 0.06 * clamp((t - slot.enterAt) / 9, 0, 1);
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = imgW / imgH;
        let dw, dh;
        if (imgAspect > boxAspect) {
          dh = imgH * kb;
          dw = dh * imgAspect;
        } else {
          dw = imgW * kb;
          dh = dw / imgAspect;
        }
        ctx.drawImage(img, -dw / 2, vy + imgH / 2 - dh / 2, dw, dh);
      } else {
        // Clean celebratory placeholder when user hasn't dropped photo yet
        const ph = ctx.createLinearGradient(vx, vy, vx + imgW, vy + imgH);
        ph.addColorStop(0, '#172554');
        ph.addColorStop(0.5, '#1e1b4b');
        ph.addColorStop(1, '#311042');
        ctx.fillStyle = ph;
        ctx.fillRect(vx, vy, imgW, imgH);

        // Decorative bokeh circles inside placeholder
        ctx.fillStyle = 'rgba(255, 209, 102, 0.18)';
        ctx.beginPath();
        ctx.arc(vx + 56, vy + 48, 28, 0, Math.PI * 2);
        ctx.arc(vx + imgW - 48, vy + imgH - 36, 36, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 232, 163, 0.9)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(meta.title || `Photo ${idx + 1}`, 0, vy + imgH * 0.44);
        ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
        ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`photos/photo${idx + 1}.jpg`, 0, vy + imgH * 0.62);
      }
      ctx.restore();

      // Badge pill on top-left corner of photo
      ctx.fillStyle = 'rgba(10, 15, 34, 0.78)';
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(vx + 8, vy + 8, 72, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe8a3';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.title || `Photo ${idx + 1}`, vx + 44, vy + 19);

      // Caption area below photo
      const capY = vy + imgH + 14;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const descLines = wrapTextLines(ctx, meta.description || '', imgW - 12).slice(0, 2);
      if (descLines.length === 1) {
        ctx.fillText(descLines[0], 0, capY + 13);
      } else if (descLines.length >= 2) {
        ctx.fillText(descLines[0], 0, capY + 5);
        ctx.fillText(descLines[1], 0, capY + 23);
      }

      ctx.restore();
    });
  }

  drawCityBadgeAndVignette(ctx, t) {
    const W = this.width;
    const H = this.height;

    // Subtle cinematic edge vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2, 5, 16, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Top-center subtle location label ("MEDAN, INDONESIA")
    const cityLabel = (this.config.cityLabel || 'Medan, Indonesia').toUpperCase();
    const fade = clamp(t / 1.2, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade * 0.9;
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(cityLabel).width;
    const pillW = textW + 46;
    const pillX = W * 0.5 - pillW * 0.5;
    const pillY = 18;

    ctx.fillStyle = 'rgba(9, 14, 34, 0.65)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe8a3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cityLabel, W * 0.5, pillY + 14);
    ctx.restore();
  }
}
