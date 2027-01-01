import { soundtrack } from './music.js'
import { scene } from './particles.js'

const stage = document.querySelector('#stage')
const back = document.querySelector('#back')
const musicButton = document.querySelector('#music')
const bookIcon =
  '<svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
const arrow = '<svg viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
const heart =
  '<svg class="heart" viewBox="0 0 24 24"><path d="M12 21C9 18 2 14 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 6-7 10-10 13Z"/></svg>'
const divider = '<span class="divider">' + heart + '</span>'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
reduced.addEventListener('change', () => {
  if (reduced.matches) stage.querySelector('.finale')?.removeAttribute('inert')
})
const escape = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const cta = (label, next, icon = '') =>
  `<button class="cta" data-go="${next}">${icon}${label}${arrow}</button>`
const artwork = (src, alt) =>
  `<img class="art" src="assets/${src}.webp" alt="${alt}">`
const action = (next, content, label) =>
  `<button class="illustration" aria-label="${label}" data-go="${next}">${content}</button>`
const line = (text) => `<p>${escape(text)}</p>`
let cfg,
  music,
  photos,
  page,
  photo = 0,
  moves = 0,
  timer,
  transitioning = false

function cover() {
  return `<div class="front">
    <button class="book" data-go="cake" aria-label="Buka sampul untuk ${escape(cfg.name)}">
      <img src="assets/cover.webp" width="948" height="1185" fetchpriority="high" alt="Buku hijau bersulam bunga dengan pita merah muda">
      <span class="inscription">
        <span class="script">Happy<br>Birthday</span>
        ${divider}
        <span class="recipient">Untuk ${escape(cfg.name)}</span>
      </span>
      <span class="glint" aria-hidden="true"></span>
    </button>
    ${cta('Buka Buku', 'cake', bookIcon)}
  </div>`
}

// On narrow screens the two leaves become a single page, with the title first.
function sheet(illustration, title, content) {
  return `<article class="sheet">
    <div class="leaf verso">${illustration}</div>
    <div class="leaf recto">
      <header>${title}</header>
      ${content}
    </div>
  </article>`
}

function birthday(lit) {
  const cake = `<span class="cake">${artwork('cake', 'Kue ulang tahun stroberi')}<span class="candle">${lit ? '<i></i>' : ''}</span></span>`
  const age = cfg.age ? ' ke-' + escape(cfg.age) : ''
  if (lit) {
    return sheet(
      action('wish', cake, 'Padamkan lilin'),
      '<h1>Buat satu harapan</h1>',
      cta('Tiup Lilin', 'wish'),
    )
  }
  return sheet(
    cake,
    `<h1>Selamat ulang tahun${age}, ${escape(cfg.name)}!</h1>`,
    line(cfg.greeting) + cta('Lihat Kenangan', 'album'),
  )
}

function album() {
  const item = photos[photo]
  const thumbnails =
    photos.length > 1
      ? `<div class="thumbnails">${photos
          .map(
            (entry, i) =>
              `<button data-index="${i}" aria-label="Lihat foto ${i + 1}" aria-current="${i === photo}">
      <img loading="lazy" src="${escape(entry.src || 'assets/garden.webp')}" alt="">
    </button>`,
          )
          .join('')}</div>`
      : ''
  return sheet(
    `<figure><img src="${escape(item.src || 'assets/garden.webp')}" alt="Kenangan ${photo + 1}">
      <figcaption>${escape(item.caption)}</figcaption>
    </figure>`,
    '<h1>Album kenangan</h1>',
    `${thumbnails}
    <div class="pager" ${photos.length === 1 ? 'hidden' : ''}>
      <button aria-label="Foto sebelumnya" data-photo="-1" ${photo === 0 ? 'disabled' : ''}>${arrow}</button>
      <span aria-live="polite">${photo + 1} / ${photos.length}</span>
      <button aria-label="Foto berikutnya" data-photo="1" ${photo === photos.length - 1 ? 'disabled' : ''}>${arrow}</button>
    </div>
    ${cta('Lanjut ke Surat', 'envelope')}`,
  )
}

function note(prayer) {
  const heading = prayer ? 'Doaku untukmu' : 'Untuk ' + escape(cfg.name)
  return sheet(
    `<div class="keepsake">${prayer ? artwork('dove', 'Merpati membawa bunga') : artwork('envelope', 'Amplop bersegel bunga')}</div>`,
    `<h1>${heading}</h1>`,
    `<div class="writing">${line(prayer ? cfg.prayer : cfg.letter)}</div>
    ${prayer ? '' : `<span class="signature">Dari ${escape(cfg.sender)}</span>`}
    ${cta(prayer ? 'Lihat Hadiah' : 'Baca Doa', prayer ? 'gift' : 'prayer')}`,
  )
}

function parcel(gift) {
  const next = gift ? 'lily' : 'letter'
  const label = gift ? 'Buka Hadiah' : 'Buka Surat'
  const art = gift
    ? artwork('gift', 'Kotak hadiah berpita')
    : artwork('envelope', 'Amplop bersegel bunga')
  return sheet(
    action(next, art, label),
    `<h1>${gift ? 'Hadiah kecil dariku' : 'Sepucuk surat'}</h1>`,
    cta(label, next),
  )
}
function lily() {
  return `<article class="display">
    <h1>Untuk ${escape(cfg.name)}</h1>
    <div class="bouquet"><img class="print" src="assets/lily_bouquet.png" alt="Buket lili dan mawar dari karakter teks"></div><small class="credit">diamondart.dev</small>
    ${line(cfg.giftMessage)}<span class="signature">Dari ${escape(cfg.sender)}</span>
    <div class="actions"><a download="Buket-Lili.png" href="assets/lily_bouquet.png">Simpan buket ↓</a>${cta('Tutup Buku', 'end')}</div>
  </article>`
}
function errorPage() {
  return `<article class="error">
    <svg viewBox="0 0 32 40"><path d="M3 2h17l9 9v27H3zM20 2v10h9M10 19v3m10-3v3M10 30v-2h10v2"/></svg>
    <h1>This page isn’t working</h1>
    <p><strong>${escape(location.hostname)}</strong> is currently unable to handle this request.</p>
    <small>HTTP ERROR 500</small>
    <button data-go="question">Refresh</button>
  </article>`
}
function question() {
  return `<article class="question">
    ${divider}
    ${cfg.confession.trim() ? `<h1>${escape(cfg.confession)}</h1>` : ''}
    <div class="answers"><button class="cta" data-go="party">Yes</button>
      <button class="cta" id="no">No</button></div>
  </article>`
}
function finale() {
  return `<article class="display finale">
    <div class="love"><img class="print" src="assets/love_heart.png" alt="Hati bercahaya dari ungkapan cinta dalam berbagai bahasa"></div><small class="credit">diamondart.dev</small>
    ${line(cfg.yesMessage)}
    <div class="actions"><button class="cta" data-go="party">Ulangi Perayaan</button>
      <button class="restart" data-go="cover">Kembali ke sampul</button>
    </div>
  </article>`
}

const pages = {
  cover,
  cake: () => birthday(true),
  wish: () => birthday(false),
  album,
  envelope: () => parcel(false),
  letter: () => note(false),
  prayer: () => note(true),
  gift: () => parcel(true),
  lily,
  end: () =>
    `<div class="ending"><img src="assets/cover.webp" alt=""> <h1>${escape(cfg.closing)}</h1></div>`,
  error: errorPage,
  question,
  party: finale,
  decline: () =>
    `<div class="question">${divider}${line(cfg.noMessage)}<button class="restart" data-go="cover">Kembali ke sampul</button></div>`,
}
const sequence = [
  'cover',
  'cake',
  'wish',
  'album',
  'envelope',
  'letter',
  'prayer',
  'gift',
  'lily',
]
const fallbackPhoto = 'assets/garden.webp'

stage.addEventListener(
  'error',
  ({ target }) => {
    if (
      target.matches('figure img, .thumbnails img') &&
      target.getAttribute('src') !== fallbackPhoto
    ) {
      target.src = fallbackPhoto
    }
  },
  true,
)

function fitRecipient() {
  const name = stage.querySelector('.recipient')
  if (!name) return
  name.style.fontSize = ''
  const ratio = name.clientWidth / name.scrollWidth
  if (ratio < 1) name.style.fontSize = Math.max(2, 5.4 * ratio * 0.98) + 'em'
}
function render(next) {
  clearTimeout(timer)
  transitioning = false
  page = next
  const night = ['question', 'party', 'decline'].includes(page)
  document.body.dataset.page = page
  document.body.classList.toggle('night', night)
  document.body.classList.toggle('dark', night || page === 'lily')
  back.hidden = sequence.indexOf(page) < 1
  music.changePage(page)
  // State belongs only to this history entry. A browser reload consumes it.
  history.replaceState(page === 'error' ? { refreshGarden: true } : null, '')
  stage.innerHTML = pages[page]()
  stage.className = 'enter'

  if (page === 'cover') {
    photo = 0
    document.fonts.ready.then(fitRecipient)
  }
  if (page === 'album') centerThumbnail()
  if (page === 'gift' && !navigator.connection?.saveData) {
    const bouquet = new Image()
    bouquet.fetchPriority = 'low'
    bouquet.src = 'assets/lily_bouquet.png'
  }
  if (page === 'question') moves = 0
  if (page === 'end') timer = setTimeout(() => render('error'), 3000)
  if (page === 'party') {
    const content = stage.querySelector('.finale')
    if (!reduced.matches) {
      content.inert = true
      content.querySelector('.actions').addEventListener(
        'animationend',
        () => {
          content.inert = false
        },
        { once: true },
      )
    }
  }
  scene(page)
  stage.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function go(next) {
  if (transitioning) return
  if (page === 'cover' || (page === 'question' && next === 'party'))
    music.start()
  if (
    reduced.matches ||
    page === 'error' ||
    document.body.classList.contains('night')
  ) {
    render(next)
    return
  }
  transitioning = true
  stage.className = 'leave'
  timer = setTimeout(() => render(next), page === 'cover' ? 620 : 330)
}
back.onclick = () => go(sequence[sequence.indexOf(page) - 1])
function centerThumbnail() {
  const active = stage.querySelector('.thumbnails [aria-current="true"]')
  if (!active) return
  const strip = active.parentElement
  strip.scrollLeft =
    active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2
}

function changePhoto(delta) {
  const index = photo + delta
  if (page !== 'album' || transitioning || !photos[index] || delta === 0) return
  const figure = stage.querySelector('figure')
  const image = figure.querySelector('img')
  const thumbnails = stage.querySelectorAll('[data-index]')
  thumbnails[photo].setAttribute('aria-current', 'false')
  photo = index
  image.src = photos[photo].src || fallbackPhoto
  image.alt = 'Kenangan ' + (photo + 1)
  figure.querySelector('figcaption').textContent = photos[photo].caption ?? ''
  thumbnails[photo].setAttribute('aria-current', 'true')
  centerThumbnail()
  stage.querySelector('[data-photo="-1"]').disabled = photo === 0
  stage.querySelector('[data-photo="1"]').disabled = photo === photos.length - 1
  stage.querySelector('.pager span').textContent =
    photo + 1 + ' / ' + photos.length
  if (!reduced.matches) {
    figure.animate(
      [
        {
          opacity: 0,
          translate: Math.sign(delta) * 26 + 'px 0',
          rotate: Math.sign(delta) * 5 + 'deg',
        },
        { opacity: 1, translate: '0 0', rotate: '0deg' },
      ],
      { duration: 320, easing: 'ease-out' },
    )
  }
}
let origin
stage.addEventListener(
  'touchstart',
  (e) => {
    origin =
      e.target.closest('figure') && e.touches.length === 1 ? e.touches[0] : null
  },
  { passive: true },
)
stage.addEventListener(
  'touchend',
  (e) => {
    if (!origin || page !== 'album') return
    const dx = e.changedTouches[0].clientX - origin.clientX
    if (
      Math.abs(dx) > 55 &&
      Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - origin.clientY)
    )
      changePhoto(Math.sign(-dx))
  },
  { passive: true },
)
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    changePhoto(e.key === 'ArrowLeft' ? -1 : 1)
})
stage.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b || transitioning) return
  if (b.dataset.go) go(b.dataset.go)
  else if (b.dataset.index) changePhoto(Number(b.dataset.index) - photo)
  else if (b.dataset.photo) changePhoto(Number(b.dataset.photo))
  else if (b.id === 'no') {
    if (moves === 3 || reduced.matches || e.detail === 0) go('decline')
    else b.dataset.move = String(++moves)
  }
}
async function init() {
  const response = await fetch('./config.json', { cache: 'no-store' })
  if (!response.ok) throw new Error('Konfigurasi gagal dimuat')
  cfg = await response.json()
  cfg.confession = String(cfg.confession ?? '')
  photos = cfg.photos?.length
    ? cfg.photos
    : [{ src: 'assets/garden.webp', caption: 'Sebuah kenangan' }]
  music = soundtrack(cfg.music, musicButton)
  render(history.state?.refreshGarden ? 'question' : 'cover')
}
init().catch((err) => {
  console.error(err)
  stage.textContent =
    'Buku belum bisa dibuka. Periksa config.json lalu muat ulang halaman.'
})
