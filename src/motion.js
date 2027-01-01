// One foreground transition at a time. Its clock stops when the tab is hidden.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stage = document.querySelector('#stage')
const skip = document.querySelector('#skip')
const canvas = document.querySelector('#petals')
const ctx = canvas.getContext('2d')
const glint = new Path2D('M 0 -10 Q 0 0 7 0 Q 0 0 0 10 Q 0 0 -7 0 Q 0 0 0 -10')
const atlas = new Image()
atlas.fetchPriority = 'low'
atlas.src = 'assets/blooms.webp'
let current, frame, hiddenAt
const clamp = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => x * x * (3 - 2 * x)

function finish() {
  if (!current) return
  const { done } = current
  current = null
  cancelAnimationFrame(frame)
  skip.hidden = canvas.hidden = true
  canvas.width = 1
  delete document.body.dataset.effect
  stage.inert = false
  done()
  stage.focus({ preventScroll: true })
}
function tick(now) {
  const { start, duration, draw } = current
  const time = Math.max(0, now - start)
  if (time >= duration) return finish()
  draw?.(time)
  frame = requestAnimationFrame(tick)
}
export function play(name, duration, done, draw, canSkip = false) {
  if (current) return
  if (reduced.matches) return done()
  current = { duration, done, draw, start: performance.now() }
  stage.inert = true
  document.body.dataset.effect = name
  skip.hidden = !canSkip
  if (canSkip) skip.focus({ preventScroll: true })
  frame = requestAnimationFrame(tick)
}
// Non-blocking delays also count visible time, including in reduced motion.
export function afterVisible(ms, callback) {
  let timer, start
  function schedule() {
    if (document.hidden) {
      clearTimeout(timer)
      if (start !== undefined) ms -= performance.now() - start
      start = undefined
    } else {
      start = performance.now()
      timer = setTimeout(callback, ms)
    }
  }
  document.addEventListener('visibilitychange', schedule)
  schedule()
  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
  }
}
export const busy = () => Boolean(current)
skip.onclick = finish
reduced.addEventListener('change', () => {
  if (reduced.matches) finish()
})
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('paused', document.hidden)
  if (document.hidden) {
    hiddenAt = performance.now()
    cancelAnimationFrame(frame)
  } else if (current && hiddenAt !== undefined) {
    current.start += performance.now() - hiddenAt
    hiddenAt = undefined
    frame = requestAnimationFrame(tick)
  }
})

// The opening, wish and gift share one transparent foreground surface.
function painter(kind, origin) {
  let w,
    h,
    centerX,
    centerY,
    flowers,
    previous = -100,
    interval = 1000 / 60
  canvas.hidden = false
  const curtain = kind === 'open'
  const wish = kind === 'wish'
  function layout() {
    w = innerWidth
    h = innerHeight
    const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(1500000 / (w * h)))
    canvas.width = Math.ceil(w * ratio)
    canvas.height = Math.ceil(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    flowers = []
    const step = Math.max(Math.min(w, h) / 6, Math.sqrt((w * h) / 92))
    const radius = Math.min(w, h) * 0.31
    const add = (x, y, size, distance) =>
      flowers.push({
        x,
        y,
        size,
        distance,
        angle: Math.random() * 6.28,
        tile: Math.floor(Math.random() * 9),
      })
    if (curtain) {
      // Stagger adjacent rows to cover the corners even on landscape screens.
      for (let row = 0; row <= Math.ceil(h / step); row++) {
        for (let col = -1; col <= Math.ceil(w / step); col++) {
          const x =
            (col + (row % 2) * 0.5 + Math.random() * 0.25) * step - w / 2
          const y = (row + Math.random() * 0.24) * step - h / 2
          add(
            x,
            y,
            step * (1.58 + Math.random() * 0.52),
            Math.hypot(x, y) / Math.hypot(w / 2, h / 2),
          )
          add(
            x + step * 0.42,
            y + step * 0.47,
            step * (0.45 + Math.random() * 0.45),
            Math.hypot(x, y) / Math.hypot(w / 2, h / 2) + 0.08,
          )
        }
      }
      flowers.sort((a, b) => b.size - a.size)
    } else {
      for (let i = 0; i < 54; i++) {
        const a = (i / 54) * Math.PI * 2
        if (wish)
          add(
            radius * Math.sin(a) ** 3,
            (-radius *
              (13 * Math.cos(a) -
                5 * Math.cos(2 * a) -
                2 * Math.cos(3 * a) -
                Math.cos(4 * a))) /
              16,
            radius * (0.14 + Math.random() * 0.11),
            Math.random(),
          )
        else
          add(
            Math.cos(a) * radius * 1.5,
            -radius * (0.3 + Math.random() * 1.3),
            radius * (0.09 + Math.random() * 0.22),
            Math.random(),
          )
      }
    }
  }
  return (time) => {
    if (w !== innerWidth || h !== innerHeight) {
      layout()
      if (!curtain) {
        const rect = origin.getBoundingClientRect()
        centerX = rect.left + rect.width / 2
        centerY = rect.top + rect.height * 0.35
      }
    }
    if (time - previous < interval - 1) return
    if (time - previous > 31 && previous > 0) interval = 1000 / 30
    previous = time
    ctx.clearRect(0, 0, w, h)
    const hasArt = atlas.naturalWidth > 0
    if (curtain) {
      ctx.fillStyle = '#ffe4d7'
      ctx.globalAlpha = clamp((time - 2150) / 700) * clamp((4650 - time) / 150)
      ctx.fillRect(0, 0, w, h)
    }
    for (const f of flowers) {
      const { x, y, size, distance: d, angle, tile } = f
      const onset = curtain
        ? 440 + Math.min(1, d) * 1840
        : (wish ? 480 : 900) + d * 450
      const a = ease(clamp((time - onset) / (curtain ? 720 : 740)))
      const b = ease(
        clamp(
          (time - (curtain ? 4500 + Math.min(1, d) * 790 : 1850 + d * 320)) /
            680,
        ),
      )
      if (!a || b === 1) continue
      const spread = curtain
        ? 0.64 + 0.36 * a + 0.52 * b
        : wish
          ? 2 - a + 0.65 * b
          : a + b
      const px = (curtain ? w / 2 : centerX) + x * spread
      const py =
        (curtain ? h / 2 : centerY) +
        y * spread +
        (kind === 'unwrap' ? b * h * 0.28 : 0)
      const s = size * a * (1 - b)
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(
        angle +
          (a - 1) * 0.93 +
          b * 1.2 +
          Math.sin(time * 0.002 + angle) * 0.06,
      )
      ctx.globalAlpha = Math.min(1, a * 3, (1 - b) * 2)
      if (hasArt) {
        ctx.drawImage(
          atlas,
          (tile % 3) * 288 + 2,
          Math.floor(tile / 3) * 288 + 2,
          284,
          284,
          -s / 2,
          -s / 2,
          s,
          s,
        )
      } else {
        ctx.fillStyle = ['#f9c1bf', '#fff4d2', '#f1a8c6'][tile % 3]
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3)
          ctx.beginPath()
          ctx.ellipse(0, -s * 0.25, s * 0.18, s * 0.25, 0, 0, 2 * Math.PI)
          ctx.fill()
        }
      }
      // Brief four-point glints between the petals.
      const twinkle = Math.max(0, Math.sin(time * 0.005 + angle * 11)) ** 12
      if (twinkle > 0.1 && size > 40) {
        ctx.fillStyle = '#fffbe3'
        ctx.globalAlpha *= twinkle
        ctx.translate(0, -s * 0.35)
        ctx.scale(s / 110, s / 110)
        ctx.fill(glint)
      }
      ctx.restore()
    }
  }
}
export function flowerEffect(name, duration, done, anchor, swap) {
  const paint = painter(name, anchor)
  play(
    name,
    duration,
    done,
    (time) => {
      paint(time)
      if (swap && time >= 3550) {
        swap()
        swap = null
      }
    },
    name === 'open',
  )
}
