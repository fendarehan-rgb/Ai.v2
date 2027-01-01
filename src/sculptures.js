// Project the Python models into the page. Coordinates, lettering and colours
// are baked by tools/export_models.py, while camera and pose change every frame.
import { reduced } from './motion.js'

const tau = 2 * Math.PI
const clamp = (x) => Math.max(0, Math.min(1, x))
function ease(lo, hi, t) {
  const x = clamp((t - lo) / (hi - lo))
  return x * x * (3 - 2 * x)
}

const models = new Map()
async function load(name) {
  const response = await fetch('assets/' + name + '.bin')
  if (!response.ok) throw new Error(name + ' ' + response.status)
  const data = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const length = new DataView(data).getUint32(0, true)
  const model = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 4, length)),
  )
  if (name === 'heart') {
    model.atlas = new Image()
    model.atlas.src = 'assets/phrases.png'
    await model.atlas.decode()
  } else {
    // Read the component-major planes without copying the point cloud.
    let offset = 4 + length
    const { count, fixed, fly } = model
    function plane(Type, n) {
      const a = new Type(data, offset, n)
      offset += a.byteLength
      return a
    }
    const vector = (Type, n = count) =>
      Array.from({ length: 3 }, () => plane(Type, n))
    model.xyz = vector(Int16Array)
    model.closed = vector(Int16Array, fly - fixed)
    model.half = vector(Int16Array, fly - fixed)
    model.rgb = vector(Uint8Array)
    model.material = plane(Uint8Array, count)
    model.normal = vector(Int8Array)
    model.closedN = vector(Int8Array, fly - fixed)
    model.halfN = vector(Int8Array, fly - fixed)
    model.lilies = plane(Uint8Array, fly - fixed)
  }
  return model
}
export function prepareModel(name) {
  if (reduced.matches || !window.DecompressionStream) return
  if (!models.has(name)) {
    models.set(
      name,
      load(name).catch(() => {
        models.delete(name)
        return null
      }),
    )
  }
  return models.get(name)
}

function bouquet(ctx, m) {
  const cols = 150,
    rows = 106,
    cells = cols * rows
  const letters = m.ink.map((glyph) => glyph.flat().map((v) => v / 255))
  const tokens = m.tokens
    .flat()
    .map((word) => [...word].map((c) => letters[m.chars.indexOf(c)]))
  const cw = m.ink[0][0].length,
    ch = m.ink[0].length
  const width = (ctx.canvas.width = cols * cw)
  const height = (ctx.canvas.height = rows * ch)
  const frame = ctx.createImageData(width, height),
    pixels = frame.data
  const depth = new Float32Array(cells),
    hit = new Int32Array(cells)
  const [x, y, z] = m.xyz,
    [nx, ny, nz] = m.normal,
    [r, g, b] = m.rgb

  const ambience = [0, 0.5, 0.54, 0.46, 0.38, 0.6, 0.58, 0.66, 0.62]
  const sheen = [0, 0.13, 0.25, 0.04, 0.12, 0.1, 0.38, 0.3, 0.2]
  const stages = new Float32Array(9)
  const focus = (m.distance * width) / (m.view * 1.06)
  // Small neighbouring gaps become visible when the camera moves close.
  function closeGaps() {
    for (let k = cols; k < cells - cols; k++) {
      if (hit[k] !== -1) continue
      const edge = k % cols === 0 || k % cols === cols - 1
      for (let step = edge ? cols : 1; step <= cols; step += cols - 1) {
        if (
          hit[k - step] !== -1 &&
          hit[k + step] !== -1 &&
          Math.abs(depth[k - step] - depth[k + step]) < 0.25
        ) {
          hit[k] = hit[k - step]
          depth[k] = depth[k - step]
          break
        }
      }
    }
  }
  return (t, drag) => {
    const turn = (t * tau) / 15 + 0.14 + drag,
      c = Math.cos(turn),
      s = Math.sin(turn)
    const close = ease(4, 8.3, t) - ease(9.1, 13, t)
    const tilt = ((m.tilt + 22 * close) * tau) / 360
    const ca = Math.cos(tilt),
      sa = Math.sin(tilt)
    const focal = focus * (0.93 + 2.02 * close)
    const pan = -m.center + 0.05 + close * 1.16
    const limit = -5.6 + 9 * clamp((t - 0.5) / 1.88)
    for (let j = 0; j < 9; j++)
      stages[j] = ease(1.84 + j * 0.06, 3.78 + j * 0.06, t) * 2
    // A morpho circles the wrapping and hovers above the opening lilies.
    const flight = t * 2.6 - 2.5
    const bx = 2.6 * Math.sin(flight) * (1 - 0.21 * ease(2, 4, t))
    const by = -3.48 + 5.83 * ease(0, 2.5, t) + 0.23 * Math.sin(t * 4)
    const bz = 1.14 + 1.22 * Math.cos(flight)
    const wing = 0.45 + 0.79 * Math.sin(22 * t)
    const flap = Math.sin(wing),
      fold = Math.cos(wing)
    const heading = Math.sin(flight) * 0.98
    const side = Math.cos(heading),
      ahead = Math.sin(heading)
    depth.fill(-100)
    hit.fill(-1)
    for (let i = 0; i < m.count; i++) {
      let px = x[i] / 4096,
        py = y[i] / 4096,
        pz = z[i] / 4096
      let u, v
      if (i >= m.fly) {
        if (i - m.fly < m.wings) {
          py += Math.abs(px) * flap
          px *= fold
        }
        u = bx + px * side + pz * ahead
        v = bz + pz * side - px * ahead
        py += by
      } else {
        if (i >= m.fixed) {
          const j = i - m.fixed,
            amount = stages[m.lilies[j]]
          if (amount < 2) {
            const from = amount < 1 ? m.closed : m.half
            const to = amount < 1 ? m.half : m.xyz
            const k = amount < 1 ? j : i
            const w = amount < 1 ? amount : amount - 1
            px = (from[0][j] * (1 - w) + to[0][k] * w) / 4096
            py = (from[1][j] * (1 - w) + to[1][k] * w) / 4096
            pz = (from[2][j] * (1 - w) + to[2][k] * w) / 4096
          }
        }
        if (py > limit) continue
        u = c * px + s * pz
        v = c * pz - s * px
      }
      const zz = ca * v + sa * py,
        scale = focal / (m.distance - zz)
      const screenX = cols / 2 + (scale * u) / cw
      const screenY = rows / 2 - (scale * (ca * py - sa * v - pan)) / ch
      const col = Math.floor(screenX)
      const row = Math.floor(screenY)
      if (col < 0 || row < 0 || col >= cols || row >= rows) continue
      const k = row * cols + col
      // Widen the footprint of nearby samples during the macro shot.
      if (close > 0.15) {
        const dx = screenX - col - 0.5
        const dy = screenY - row - 0.5
        const right = dx > 0 ? 1 : -1,
          down = dy > 0 ? cols : -cols
        const spread = 0.49 - 0.45 * close
        if (
          Math.abs(dx) > spread &&
          zz > depth[k + right] &&
          col > 0 &&
          col < cols - 1
        ) {
          hit[k + right] = i
          depth[k + right] = zz
        }
        if (Math.abs(dy) > spread + 0.12 && zz > depth[k + down]) {
          hit[k + down] = i
          depth[k + down] = zz
        }
      }
      if (zz > depth[k]) {
        depth[k] = zz
        hit[k] = i
      }
    }
    closeGaps()
    pixels.fill(0)
    for (let k = 0; k < cells; k++) {
      const i = hit[k]
      if (i < 0) continue
      const mat = m.material[i]
      let a = nx[i],
        b0 = ny[i],
        d = nz[i]
      if (i >= m.fixed && i < m.fly) {
        const j = i - m.fixed,
          amount = stages[m.lilies[j]]
        if (amount < 2) {
          const from = amount < 1 ? m.closedN : m.halfN
          const to = amount < 1 ? m.halfN : m.normal
          const w = amount < 1 ? amount : amount - 1,
            end = amount < 1 ? j : i
          a = from[0][j] * (1 - w) + to[0][end] * w
          b0 = from[1][j] * (1 - w) + to[1][end] * w
          d = from[2][j] * (1 - w) + to[2][end] * w
        }
      }
      const facing = ca * (d * c - a * s) + sa * b0
      const sign = facing < 0 ? -1 / 127 : 1 / 127
      const ux = (a * c + d * s) * sign,
        uy = (ca * b0 - sa * (d * c - a * s)) * sign,
        uz = facing * sign
      const key = -0.5 * ux + 0.68 * uy + 0.54 * uz
      const diffuse = clamp((key + 0.35) / 1.35)
      const spec = Math.pow(clamp(-0.28 * ux + 0.39 * uy + 0.88 * uz), 24)
      let light = ambience[mat] + (1.1 - ambience[mat]) * diffuse
      const near = Math.max(
        depth[k - cols] ?? -100,
        depth[k + cols] ?? -100,
        depth[k - 1] ?? -100,
        depth[k + 1] ?? -100,
      )
      light *= 1.32 * (1 - 0.52 * ease(0.1, 0.5, near - depth[k]))
      if (mat === 7) light = 1.32
      const shine = 255 * sheen[mat] * spec
      const red = Math.min(255, r[i] * light + shine)
      const green = Math.min(255, g[i] * light + shine)
      const blue = Math.min(255, b[i] * light + shine)
      const l = 0.3 * red + 0.59 * green + 0.11 * blue
      const word = tokens[mat * 3 + (l > 118 ? 2 : l > 52 ? 1 : 0)]
      const col = k % cols,
        row = Math.floor(k / cols)
      const glyph = word[(col + 5 * row) % word.length]
      let n = 0
      for (let line = 0; line < ch; line++) {
        let p = ((row * ch + line) * width + col * cw) * 4
        for (let j = 0; j < cw; j++) {
          const ink = glyph[n++]
          pixels[p++] = red * ink
          pixels[p++] = green * ink
          pixels[p++] = blue * ink
          pixels[p++] = 255
        }
      }
    }
    ctx.putImageData(frame, 0, 0)
  }
}

function heart(ctx, m) {
  const size = (ctx.canvas.width = ctx.canvas.height = 960)
  const words = m.words.map(
    ([x, y, z, nx, ny, nz, font, light, soft, bias, label], i) => ({
      x,
      y,
      z,
      nx,
      ny,
      nz,
      font,
      light,
      soft,
      bias,
      rect: m.rects[label],
      scatter: Math.sin(i * 71.45),
      phase: Math.cos(i * 11.17),
    }),
  )
  // Blur a downsampled copy to give the letters their own pink glow.
  const halo = document.createElement('canvas')
  halo.width = halo.height = 96
  const blur = halo.getContext('2d')
  return (t, drag) => {
    const yaw = Math.PI * (t / 15 - Math.sin((t * tau) / 15) / tau) + drag
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const beat = t % 1.8
    const pulse =
      1 +
      0.027 * Math.exp(-((beat - 0.28) ** 2) * 110) +
      0.016 * Math.exp(-((beat - 0.56) ** 2) * 120)
    const scale = size * 0.458 * pulse
    ctx.clearRect(0, 0, size, size)
    for (const w of words) {
      const scatter = 1 - ease(0.05, 0.95 + (1 + w.phase) * 0.48, t)
      const x = w.x * c + w.z * s
      w.depth = w.z * c - w.x * s
      const zoom = m.distance / (m.distance - w.depth)
      w.u = size * 0.5 + scale * (x * zoom + scatter * w.scatter * 1.26)
      w.v = size * 0.49 - scale * (w.y * zoom + scatter * w.phase * 0.44)
      const facing = w.nz * c - w.nx * s
      const front = clamp((w.depth + 1) / 2)
      const key = Math.max(
        0,
        -0.45 * (w.nx * c + w.nz * s) + 0.55 * w.ny + 0.7 * facing,
      )
      const shade =
        (0.8 + 0.2 * front ** 1.3) *
        (0.72 + 0.28 * key) *
        (0.06 + 0.94 * ease(-0.35, 0.2, facing))
      w.alpha =
        clamp(
          (shade * w.light ** 1.6 * 1.23 + w.bias) * (1 + (w.soft - 1) * c * c),
        ) *
        (1 - scatter * 0.76)
      w.scale = (((w.font * size) / m.width) * zoom * pulse * 0.78) / 48
      w.fold = 0.55 + 0.45 * Math.abs(facing)
    }
    words.sort((a, b) => a.depth - b.depth)
    for (const w of words) {
      if (w.alpha < 0.034) continue
      const [left, top, width, height] = w.rect
      const dx = width * w.scale * w.fold,
        dy = height * w.scale
      ctx.globalAlpha = w.alpha
      ctx.drawImage(
        m.atlas,
        left,
        top,
        width,
        height,
        w.u - dx / 2,
        w.v - dy / 2,
        dx,
        dy,
      )
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < m.stars.length; i++) {
      const [x, y, z] = m.stars[i]
      const glow = clamp(Math.cos(i * 3.8 + t * (1.6 + (i % 5) * 0.34))) ** 44
      if (glow < 0.06) continue
      const d = z * c - x * s,
        zoom = (scale * m.distance) / (m.distance - d)
      const u = size * 0.5 + (x * c + z * s) * zoom,
        v = size * 0.49 - y * zoom
      ctx.globalAlpha = clamp(glow * (0.84 + 0.3 * d))
      ctx.fillStyle = '#ffebfa'
      const r = glow * (13 + (i % 22))
      ctx.beginPath()
      ctx.moveTo(u - r, v)
      ctx.quadraticCurveTo(u, v - 1, u, v - r)
      ctx.quadraticCurveTo(u + 1, v, u + r, v)
      ctx.quadraticCurveTo(u, v + 1, u, v + r)
      ctx.quadraticCurveTo(u - 1, v, u - r, v)
      ctx.fill()
    }
    blur.clearRect(0, 0, 96, 96)
    blur.drawImage(ctx.canvas, 0, 0, 96, 96)
    ctx.globalAlpha = 0.36
    ctx.drawImage(halo, 0, 0, size, size)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
}

// Animation time excludes time in background tabs and manual pauses.
// The inline PNG is also the no-motion and network-error fallback.
export function animateModel(host, name, delay = 0) {
  const listeners = new AbortController()
  const { signal } = listeners
  const canvas = document.createElement('canvas')
  canvas.className = 'sculpture'
  canvas.setAttribute('aria-hidden', 'true')
  let elapsed = -delay,
    last = performance.now(),
    painted = -Infinity,
    request,
    draw
  let drag = 0,
    pointer = null,
    paused = false,
    dragged = false
  function tick(now) {
    elapsed += Math.max(0, now - last)
    last = now
    if (elapsed >= 0 && elapsed - painted > 32) {
      draw(elapsed / 1000, drag)
      painted = elapsed
      if (!canvas.isConnected) {
        host.append(canvas)
        host.classList.add('live')
        host.disabled = false
      }
    }
    request = requestAnimationFrame(tick)
  }
  function schedule() {
    cancelAnimationFrame(request)
    if (reduced.matches) {
      host.classList.remove('live')
      host.disabled = true
      paused = false
      host.setAttribute('aria-pressed', 'false')
      painted = -Infinity
      canvas.remove()
      return
    }
    if (!draw || paused || document.hidden || signal.aborted) return
    last = performance.now()
    request = requestAnimationFrame(tick)
  }
  async function init() {
    const model = await prepareModel(name)
    if (!model || signal.aborted || reduced.matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    draw = (name === 'heart' ? heart : bouquet)(ctx, model)
    elapsed = Math.max(-delay, Math.min(0, elapsed + performance.now() - last))
    schedule()
  }
  host.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || !host.classList.contains('live')) return
      dragged = false
      pointer = { x: e.clientX, drag }
      host.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  host.addEventListener(
    'pointermove',
    (e) => {
      if (!pointer || !e.isPrimary) return
      if (Math.abs(e.clientX - pointer.x) > 5) dragged = true
      if (!dragged) return
      drag = pointer.drag + ((e.clientX - pointer.x) / host.clientWidth) * tau
      if (paused) draw(elapsed / 1000, drag)
    },
    { signal },
  )
  host.addEventListener(
    'lostpointercapture',
    () => {
      pointer = null
    },
    { signal },
  )
  host.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      drag += e.key === 'ArrowLeft' ? -tau / 24 : tau / 24
      if (paused) draw(elapsed / 1000, drag)
    },
    { signal },
  )
  host.addEventListener(
    'click',
    (e) => {
      if (!host.classList.contains('live') || (e.detail && dragged)) return
      paused = !paused
      host.setAttribute('aria-pressed', String(paused))
      schedule()
    },
    { signal },
  )
  document.addEventListener('visibilitychange', schedule, { signal })
  reduced.addEventListener(
    'change',
    () => {
      if (!draw && !reduced.matches) init()
      else schedule()
    },
    { signal },
  )
  init()
  return () => {
    listeners.abort()
    cancelAnimationFrame(request)
  }
}
