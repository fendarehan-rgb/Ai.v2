const canvas = document.querySelector('#effects'),
  ctx = canvas.getContext('2d')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const rand = (a, b) => a + Math.random() * (b - a),
  full = Math.PI * 2
let w, h, moteCount, start, frame, page, lastBurst, last
const particles = []
const hues = ['#ffc4bc', '#ff9ccb', '#ffe280', '#b6e7ff', '#fffde7']

function resize() {
  w = innerWidth
  h = innerHeight
  // Keep the decorative layer light on high-DPI phones and large monitors.
  const dpr = Math.min(devicePixelRatio, 1.5, Math.sqrt(2200000 / (w * h)))
  moteCount = Math.min(105, Math.max(35, Math.round((w * h) / 9000)))
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
resize()
addEventListener('resize', resize)
const dust = Array.from({ length: 105 }, () => [
  Math.random(),
  Math.random(),
  rand(0, full),
  rand(0.6, 2),
])
// Cache the soft halos instead of blurring each spark on every frame.
const halos = new Map()
function glow(x, y, size, color) {
  if (!halos.has(color)) {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 32
    const brush = sprite.getContext('2d')
    const halo = brush.createRadialGradient(16, 16, 0, 16, 16, 16)
    halo.addColorStop(0, color)
    halo.addColorStop(0.22, color + '70')
    halo.addColorStop(1, color + '00')
    brush.fillStyle = halo
    brush.fillRect(0, 0, 32, 32)
    halos.set(color, sprite)
  }
  ctx.drawImage(halos.get(color), x - size / 2, y - size / 2, size, size)
}

const petal = new Path2D('M -6 1 Q 0 -6 6 -2 L 5 0 Q 4 5 -6 1 Z')
const blush = ctx.createLinearGradient(-5, 1, 6, -2)
blush.addColorStop(0, '#cc7073')
blush.addColorStop(0.45, '#f8a7a2')
blush.addColorStop(1, '#ffe1d3')
function light(x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, full)
  ctx.fill()
}
function atmosphere(t) {
  const dark = document.body.classList.contains('dark')
  const gather =
    page === 'lily'
      ? Math.max(0, 1 - t / 2.5)
      : page === 'party'
        ? Math.max(0, Math.min(1, (t - 5) / 3, (11 - t) / 3))
        : 0
  for (let i = 0; i < moteCount; i++) {
    const [u, v, a, r] = dust[i]
    let x = w * u,
      y = v * h
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 1.5 + a)
    if (page === 'question')
      ctx.globalAlpha *= Math.min(1, Math.max(0, t * 2 - a * 0.48))
    if (dark && v > 0.38) {
      x += 23 * Math.sin(t * 0.8 + a)
      y += 14 * Math.cos(t * 0.5 + a)
      x += (w * 0.5 - x) * gather
      y += (h * 0.5 - y) * gather
      glow(x, y, 16 * r, '#ffd37a')
      light(x, y, r, '#ffe99e')
    } else light(x, y, r, dark ? '#fff' : '#fff9d5')
  }
  if (!dark)
    for (let i = 0; i < Math.ceil(moteCount / 6); i++) {
      const [u, v, a, r] = dust[i]
      ctx.save()
      ctx.globalAlpha = 0.78
      ctx.translate(
        w * u + Math.sin(t * 0.65 + a) * 35,
        ((v * (h + 60) + t * r * 19) % (h + 60)) - 30,
      )
      ctx.rotate(a + t * 0.46)
      ctx.scale(r, r * (0.68 + 0.32 * Math.sin(a + t)))
      ctx.fillStyle = blush
      ctx.fill(petal)
      ctx.restore()
    }
  ctx.globalAlpha = 1
}
function burst(x, y, heart = false, confetti = false) {
  const hue = heart ? '#ff96c9' : hues[Math.floor(rand(0, hues.length))]
  const radius = Math.min(260, w * 0.31, h * 0.29)
  for (let i = 0; i < 84; i++) {
    const a = (i * full) / 84,
      s = radius * (heart ? 1.18 : rand(0.48, 1.45))
    const dx = heart ? Math.sin(a) ** 3 : Math.sin(a)
    const dy = heart
      ? -(
          13 * Math.cos(a) -
          5 * Math.cos(2 * a) -
          2 * Math.cos(3 * a) -
          Math.cos(4 * a)
        ) / 16
      : Math.cos(a)
    particles.push({
      x,
      y,
      dx: dx * s,
      dy: dy * s - (confetti ? 115 : 0),
      life: rand(1.2, 2.1),
      age: 0,
      color: confetti ? hues[i % 5] : hue,
      confetti,
    })
  }
}

// Each flower opens once, at a slightly different moment along the garden edge.
const flowers = Array.from({ length: 32 }, (_, i) => ({
  u: (i + Math.random()) / 32,
  height: rand(0.045, 0.17),
  offset: rand(0, 1.7),
  color: hues[i % hues.length],
  tilt: rand(-0.5, 0.5),
}))
function bloom(time) {
  const size = Math.min(1, w / 700)
  for (const f of flowers) {
    const progress = Math.min(1, Math.max(0, time - f.offset))
    if (!progress) continue
    const height = h * f.height * progress
    ctx.save()
    ctx.translate(f.u * w, h)
    ctx.globalAlpha = 0.65 * progress
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(-10, -height * 0.65, 0, -height)
    ctx.strokeStyle = '#8bba91'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.translate(0, -height)
    ctx.rotate(f.tilt + Math.sin(time + f.offset) * 0.1)
    ctx.scale(size * progress, size * progress)
    ctx.fillStyle = f.color
    for (let i = 0; i < 8; i++) {
      ctx.rotate(full / 8)
      ctx.beginPath()
      ctx.ellipse(0, -10, 4, 9, 0, 0, full)
      ctx.fill()
    }
    light(0, 0, 4, '#ffd35b')
    ctx.restore()
  }
}
function draw(now) {
  frame = requestAnimationFrame(draw)
  const t = (now - start) / 1000
  const active = particles.length > 0 || (page === 'party' && t < 8)
  if (now - last < 1000 / (active ? 60 : 24) - 1) return
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  ctx.clearRect(0, 0, w, h)
  atmosphere(t)
  if (page === 'dissolve') {
    const spread = Math.min(1, t)
    for (const [u, v, a, r] of dust) {
      const x =
        w / 2 + (u - 0.5) * Math.min(w * 0.75, h * 0.42) * (1 + spread * 1.45)
      const y =
        h / 2 + (v - 0.5) * h * 0.4 - spread * 90 + Math.sin(a + t * 3) * 20
      ctx.globalAlpha = Math.sin(Math.PI * spread)
      glow(x, y, 17 * r, '#ffb1bf')
      light(x, y, r, '#fff0b9')
    }
    ctx.globalAlpha = 1
  }
  if (page === 'party' && t > 5) bloom(t - 5)
  if (page === 'party' && t >= 2 && t < 8 && t - lastBurst > 0.55) {
    lastBurst = t
    burst(rand(0.18, 0.82) * w, rand(0.18, 0.53) * h, t > 3)
  }
  let count = 0
  for (const p of particles) {
    p.age += dt
    if (p.age >= p.life) continue
    particles[count++] = p
    const k = Math.exp(-p.age * 0.82)
    const dx = p.dx * k,
      dy = p.dy * k + 95 * p.age
    p.x += dx * dt
    p.y += dy * dt
    ctx.globalAlpha = 1 - p.age / p.life
    ctx.strokeStyle = p.color
    ctx.lineWidth = p.confetti ? 4 : 2
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.lineTo(p.x - dx * 0.085, p.y - dy * 0.085)
    ctx.stroke()
    glow(p.x, p.y, 19, p.color)
    light(p.x, p.y, 1.35, '#fff9dc')
  }
  particles.length = count
  ctx.globalAlpha = 1
}
function schedule() {
  cancelAnimationFrame(frame)
  if (document.hidden || !page || motion.matches || page === 'error') return
  last = performance.now()
  frame = requestAnimationFrame(draw)
}
let stoppedAt
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stoppedAt = performance.now()
  else if (stoppedAt) start += performance.now() - stoppedAt
  schedule()
})
export function scene(name) {
  ctx.clearRect(0, 0, w, h)
  page = name
  particles.length = 0
  if (!motion.matches && (page === 'party' || page === 'wish')) {
    burst(w * 0.24, h * 0.54, false, true)
    burst(w * 0.76, h * 0.54, false, true)
    if (page === 'party') burst(w * 0.5, h * 0.41, true)
  }
  start = performance.now()
  lastBurst = -1
  schedule()
}
motion.addEventListener('change', () => scene(page))
