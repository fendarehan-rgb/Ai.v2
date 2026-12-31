// Full-viewport interactive fireworks, stars, and warm architectural reflection canvas

const PALETTES = [
  ['#ffd166', '#ffb703', '#fff4cc'], // Champagne Gold
  ['#ff4d6d', '#ff8fa3', '#ffe5ec'], // Festive Crimson
  ['#4cc9f0', '#90e0ef', '#e0fbfc'], // Sky Cyan
  ['#ff9f1c', '#ffbf69', '#ffffff'], // Warm Amber
  ['#7ae582', '#38b000', '#d8f3dc'], // Emerald Spark
];

const STYLES = ['chrysanthemum', 'peony', 'willow', 'ring'];

export class SkyFireworksCanvas {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.stars = [];
    this.rockets = [];
    this.particles = [];
    this.flashes = [];
    this.autoTimer = 0;
    this.nextInterval = 0.65;
    this.running = false;
    this.lastTime = 0;
    this.elapsed = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width || window.innerWidth));
    this.height = Math.max(320, Math.floor(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const starCount = Math.min(130, Math.round((this.width * this.height) / 14000));
    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * (this.height * 0.56),
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 1.0 + Math.random() * 2.2,
      tint: Math.random() > 0.72 ? '#ffe8a3' : '#e2ecff',
    }));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  launchRocket(targetX, targetY, options = {}) {
    const w = this.width;
    const h = this.height;
    const x1 = targetX ?? w * (0.16 + Math.random() * 0.68);
    const y1 = targetY ?? h * (0.12 + Math.random() * 0.32);
    const x0 = Math.max(w * 0.1, Math.min(w * 0.9, x1 + (Math.random() - 0.5) * (w * 0.14)));
    const y0 = h * 0.68;

    const palette =
      options.palette ?? PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const style =
      options.style ?? STYLES[Math.floor(Math.random() * STYLES.length)];
    const scale = options.scale ?? (w < 640 ? 0.68 : 0.95 + Math.random() * 0.25);

    this.rockets.push({
      x0,
      y0,
      x1,
      y1,
      x: x0,
      y: y0,
      age: 0,
      duration: 0.62 + Math.random() * 0.18,
      palette,
      style,
      scale,
      trail: [],
    });

    if (this.audio) {
      const pan = (x1 / w) * 2 - 1;
      this.audio.playLaunch(pan);
    }
  }

  triggerClimaxSalvo() {
    const w = this.width;
    const h = this.height;
    this.launchRocket(w * 0.5, h * 0.2, {
      palette: PALETTES[0],
      style: 'chrysanthemum',
      scale: w < 640 ? 0.95 : 1.35,
    });
    window.setTimeout(() => {
      this.launchRocket(w * 0.32, h * 0.24, {
        palette: PALETTES[2],
        style: 'ring',
        scale: w < 640 ? 0.8 : 1.1,
      });
      this.launchRocket(w * 0.68, h * 0.24, {
        palette: PALETTES[1],
        style: 'willow',
        scale: w < 640 ? 0.8 : 1.1,
      });
    }, 180);
  }

  explode(x, y, palette, style, scale) {
    const count =
      style === 'willow'
        ? Math.round(95 * scale)
        : style === 'ring'
          ? Math.round(72 * scale)
          : Math.round(105 * scale);

    this.flashes.push({
      x,
      y,
      color: palette[0],
      intensity: scale,
      age: 0,
      maxAge: 0.95,
    });

    if (this.audio) {
      const pan = (x / this.width) * 2 - 1;
      this.audio.playBurst(pan, Math.min(1.2, scale));
    }

    for (let i = 0; i < count; i++) {
      const angle =
        style === 'ring'
          ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.05
          : Math.random() * Math.PI * 2;
      const baseSpeed =
        style === 'ring'
          ? (165 + Math.random() * 25) * scale
          : style === 'willow'
            ? (90 + Math.random() * 155) * scale
            : (70 + Math.pow(Math.random(), 0.65) * 195) * scale;

      const color = palette[Math.floor(Math.random() * palette.length)];
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        gravity: style === 'willow' ? 125 : 92,
        drag: style === 'willow' ? 0.96 : 0.95,
        age: 0,
        maxAge: (style === 'willow' ? 1.75 : 1.25) + Math.random() * 0.45,
        size: (style === 'willow' ? 2.1 : 2.5) + Math.random() * 1.4,
        color,
        twinkle: Math.random() > 0.45,
        trail: [],
        maxTrail: style === 'willow' || style === 'chrysanthemum' ? 7 : 4,
      });
    }
  }

  update(dt) {
    this.elapsed += dt;
    this.autoTimer += dt;
    if (this.autoTimer >= this.nextInterval) {
      this.autoTimer = 0;
      this.nextInterval = 0.55 + Math.random() * 0.75;
      this.launchRocket();
      if (Math.random() > 0.62) {
        window.setTimeout(() => this.launchRocket(), 190);
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      const p = Math.min(1, r.age / r.duration);
      const easeP = 1 - Math.pow(1 - p, 1.85);
      const curve = Math.sin(p * Math.PI) * ((r.x1 - r.x0) * 0.14);
      r.x = r.x0 + (r.x1 - r.x0) * easeP + curve;
      r.y = r.y0 + (r.y1 - r.y0) * easeP;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      if (p >= 1) {
        this.explode(r.x1, r.y1, r.palette, r.style, r.scale);
        this.rockets.splice(i, 1);
      }
    }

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

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].age += dt;
      if (this.flashes[i].age >= this.flashes[i].maxAge) {
        this.flashes.splice(i, 1);
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Twinkling stars in upper sky
    ctx.save();
    for (const s of this.stars) {
      const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Warm light reflections on Medan buildings & foreground plaza
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    let flashPower = 0;
    let lastColor = '#ffd166';
    for (const fl of this.flashes) {
      const p = fl.age / fl.maxAge;
      const env = Math.sin(Math.min(1, p * 3.2) * Math.PI * 0.5) * Math.pow(1 - p, 1.8);
      const strength = fl.intensity * env;
      if (strength <= 0.01) continue;
      flashPower += strength;
      lastColor = fl.color;

      const skyGlow = ctx.createRadialGradient(fl.x, fl.y, 8, fl.x, fl.y, 260 * fl.intensity);
      skyGlow.addColorStop(0, `${fl.color}44`);
      skyGlow.addColorStop(0.5, `${fl.color}18`);
      skyGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = skyGlow;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 260 * fl.intensity, 0, Math.PI * 2);
      ctx.fill();
    }

    if (flashPower > 0.02) {
      const clamped = Math.min(1.5, flashPower);
      // Warm reflection across Balai Kota Medan (left-center)
      const bkGrad = ctx.createRadialGradient(w * 0.31, h * 0.78, 12, w * 0.31, h * 0.8, w * 0.22);
      bkGrad.addColorStop(0, `rgba(255, 208, 120, ${clamped * 0.16})`);
      bkGrad.addColorStop(0.55, `rgba(255, 165, 80, ${clamped * 0.07})`);
      bkGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bkGrad;
      ctx.beginPath();
      ctx.arc(w * 0.31, h * 0.8, w * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Warm reflection across Istana Maimun (right-center)
      const imGrad = ctx.createRadialGradient(w * 0.72, h * 0.8, 12, w * 0.72, h * 0.82, w * 0.24);
      imGrad.addColorStop(0, `rgba(255, 214, 110, ${clamped * 0.17})`);
      imGrad.addColorStop(0.55, `rgba(255, 170, 75, ${clamped * 0.075})`);
      imGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = imGrad;
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.82, w * 0.24, 0, Math.PI * 2);
      ctx.fill();

      // Wet foreground boulevard reflection shimmer
      const plazaGrad = ctx.createLinearGradient(0, h * 0.88, 0, h);
      plazaGrad.addColorStop(0, 'rgba(255, 200, 100, 0)');
      plazaGrad.addColorStop(0.5, `rgba(255, 198, 110, ${clamped * 0.13})`);
      plazaGrad.addColorStop(1, `${lastColor}1f`);
      ctx.fillStyle = plazaGrad;
      ctx.fillRect(0, h * 0.88, w, h * 0.12);
    }

    // 3. Ascending rockets
    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        for (let i = 1; i < r.trail.length; i++) {
          const a = i / r.trail.length;
          ctx.strokeStyle = `rgba(255, 232, 165, ${a * 0.75})`;
          ctx.lineWidth = 2.2 * a;
          ctx.beginPath();
          ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y);
          ctx.lineTo(r.trail[i].x, r.trail[i].y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Firework burst particles
    for (const pt of this.particles) {
      const life = pt.age / pt.maxAge;
      let alpha = 1 - Math.pow(life, 1.5);
      if (pt.twinkle && life > 0.35) {
        alpha *= 0.45 + 0.55 * Math.sin(pt.age * 28 + pt.x);
      }
      if (alpha <= 0.02) continue;

      if (pt.trail.length > 1) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, pt.size * 0.62 * (1 - life * 0.5));
        ctx.globalAlpha = alpha * 0.55;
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
    }

    ctx.restore();
  }
}
