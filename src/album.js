import { reduced } from './motion.js'

// The pin follows the quadratic curve of the clothesline as the rail moves.
export function hangPhotos(stage, photos, initial, onSelect, automatic) {
  const cards = [...stage.querySelectorAll('.print-card')]
  const counter = stage.querySelector('.pager span')
  const prev = stage.querySelector('[data-photo="-1"]')
  const next = stage.querySelector('[data-photo="1"]')
  const dialog = stage.querySelector('dialog')
  const listeners = new AbortController()
  const { signal } = listeners
  let index = initial,
    timer,
    origin,
    dragged = false
  function stop() {
    clearTimeout(timer)
    automatic = false
  }
  function schedule() {
    clearTimeout(timer)
    if (
      automatic &&
      !document.hidden &&
      !reduced.matches &&
      index < photos.length - 1
    )
      timer = setTimeout(() => select(index + 1), 3500)
  }
  function select(target) {
    if (!photos[target]) return
    index = target
    onSelect(index)
    const step = cards[0].offsetWidth + (innerWidth <= 600 ? 32 : 54)
    // Leave a glimpse of the next print, even at either end on wide screens.
    const edge = Math.max(
      0,
      Math.min((innerWidth / step - 1.65) / 2, 0.75, (cards.length - 1) * 0.32),
    )
    const shift = target === 0 ? -edge : target === cards.length - 1 ? edge : 0
    for (const [i, card] of cards.entries()) {
      const offset = (i - index + shift) * step
      card.style.setProperty('--offset', offset + 'px')
      card.style.setProperty(
        '--drop',
        (1 - Math.min(1, ((offset * 2) / innerWidth) ** 2)) * 36 + 'px',
      )
      card.setAttribute('aria-current', i === index)
      card.tabIndex = i === index ? 0 : -1
    }
    prev.disabled = index === 0
    next.disabled = index === photos.length - 1
    counter.textContent = index + 1 + ' / ' + photos.length
    schedule()
  }
  stage.addEventListener(
    'pointerdown',
    (e) => {
      stop()
      dragged = false
      if (e.target.closest('.rail') && e.isPrimary)
        origin = { x: e.clientX, y: e.clientY }
    },
    { signal },
  )
  stage.addEventListener(
    'pointercancel',
    () => {
      origin = null
    },
    { signal },
  )
  stage.addEventListener(
    'pointerup',
    (e) => {
      if (!origin) return
      const dx = e.clientX - origin.x
      dragged =
        Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - origin.y)
      origin = null
      if (dragged) select(index - Math.sign(dx))
    },
    { signal },
  )
  document.addEventListener(
    'keydown',
    (e) => {
      stop()
      if (dialog.open || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const focused = document.activeElement.closest('.print-card')
      select(index + (e.key === 'ArrowLeft' ? -1 : 1))
      if (focused) cards[index].focus({ preventScroll: true })
    },
    { signal },
  )
  prev.onclick = () => {
    stop()
    select(index - 1)
  }
  next.onclick = () => {
    stop()
    select(index + 1)
  }
  cards.forEach((card, i) => {
    card.onclick = (e) => {
      if (dragged && e.detail) return
      stop()
      select(i)
      const img = card.querySelector('img')
      dialog.querySelector('img').src = img.getAttribute('src')
      dialog.querySelector('img').alt = img.alt
      dialog.querySelector('figcaption').textContent = photos[i].caption || ''
      dialog.showModal()
    }
  })
  dialog.onclick = (e) => {
    if (e.target === dialog || e.target.closest('button')) dialog.close()
  }
  window.addEventListener('resize', () => select(index), { signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  reduced.addEventListener('change', stop, { signal })
  select(index)
  return () => {
    stop()
    listeners.abort()
  }
}
