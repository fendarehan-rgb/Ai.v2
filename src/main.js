import { prepareModel, animateModel } from './sculptures.js'
import { afterVisible, reduced, play, busy, flowerEffect } from './motion.js'
import { hangPhotos } from './album.js'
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
  moves = 0

function binding() {
  return `
      <img src="assets/cover.webp" width="948" height="1185" fetchpriority="high" alt="Buku hijau bersulam bunga dengan pita merah muda">
      <span class="ribbon-tail" aria-hidden="true"></span>
      <span class="inscription">
        <span class="script">Happy<br>Birthday</span>
        ${divider}
        <span class="recipient">Untuk ${escape(cfg.name)}</span>
      </span>
      <span class="glint" aria-hidden="true"></span>
    `
}
function cover() {
  return `<div class="front">
    <div class="inside-cover" aria-hidden="true"></div>
    <button class="book" data-go="cake" aria-label="Buka sampul untuk ${escape(cfg.name)}">${binding()}</button>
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
  const cake = `<span class="cake">${artwork('cake', 'Kue ulang tahun stroberi')}<span class="candle">${lit ? '<i></i><svg viewBox="0 0 60 100" class="smoke"><path d="M30 98 Q2 75 34 56 T21 4"/></svg>' : ''}</span></span>`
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
  return `<section class="album">
    <h1>Album kenangan</h1>
    <div class="rail">
      <svg class="rope" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0Q50 72 100 0"/><path d="M0 0Q50 72 100 0"/>
      </svg>
      ${photos
        .map(
          (
            item,
            i,
          ) => `<button class="print-card" aria-label="Perbesar foto ${i + 1}" style="--tilt:${[-4, 3, -2, 5][i % 4]}deg;--delay:-${i * 0.85}s">
        <span class="polaroid">
          <span class="pin"></span>
          <img loading="${Math.abs(i - photo) < 3 ? 'eager' : 'lazy'}" draggable="false" src="${escape(item.src || fallbackPhoto)}" alt="Kenangan ${i + 1}">
          <span class="caption">${escape(item.caption)}</span>
        </span>
      </button>`,
        )
        .join('')}
    </div>
    <div class="pager" ${photos.length === 1 ? 'hidden' : ''}>
      <button aria-label="Foto sebelumnya" data-photo="-1">${arrow}</button>
      <span aria-live="polite"></span>
      <button aria-label="Foto berikutnya" data-photo="1">${arrow}</button>
    </div>
    ${cta('Lanjut ke Surat', 'envelope')}
    <dialog aria-label="Foto kenangan"><figure><img alt=""><figcaption></figcaption></figure>
    <button aria-label="Tutup foto">×</button></dialog>
  </section>`
}

function paragraphs(text) {
  const parts = String(text ?? '').split(/\n\s*\n/)
  const interval = Math.min(0.65, 3 / parts.length)
  return `<div class="writing" tabindex="0" aria-label="Tampilkan seluruh tulisan">${parts.map((part, i) => `<p style="--wait:${0.45 + i * interval}s">${escape(part)}</p>`).join('')}</div>`
}
function note(prayer) {
  const heading = prayer ? 'Doaku untukmu' : 'Untuk ' + escape(cfg.name)
  return sheet(
    `<div class="keepsake">${prayer ? artwork('dove', 'Merpati membawa bunga') : artwork('envelope', 'Amplop bersegel bunga')}</div>`,
    `<h1>${heading}</h1>`,
    `${paragraphs(prayer ? cfg.prayer : cfg.letter)}
    ${prayer ? '' : `<span class="signature">Dari ${escape(cfg.sender)}</span>`}
    ${cta(prayer ? 'Lihat Hadiah' : 'Baca Doa', prayer ? 'gift' : 'prayer')}`,
  )
}

function parcel(gift) {
  if (gift) {
    const box = `<span class="parcel" aria-hidden="true">
      <span class="box"></span><span class="lid"></span>
      <span class="ribbon"></span><span class="knot"></span>
    </span>`
    return sheet(
      action('lily', box, 'Buka Hadiah'),
      '<h1>Hadiah kecil dariku</h1>',
      cta('Buka Hadiah', 'lily'),
    )
  }
  const mail = `<span class="mail" aria-hidden="true">
    <span class="flap"></span><span class="paper">${heart}</span>
    <span class="pocket"></span><span class="seal"></span>
  </span>`
  return `<section class="garden-letter">
    <h1>Sepucuk surat</h1>
    ${action('letter', mail, 'Buka Surat')}
    ${cta('Buka Surat', 'letter')}
    <div class="guide" aria-hidden="true"></div>
  </section>`
}
function lily() {
  return `<article class="display">
    <h1>Untuk ${escape(cfg.name)}</h1>
    <button class="bouquet" disabled aria-label="Jeda atau putar animasi buket" aria-pressed="false"><img class="print" src="assets/lily_bouquet.png" alt="Buket lili dan mawar dari karakter teks"></button><small class="credit">diamondart.dev</small>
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
    <button class="love" disabled aria-label="Jeda atau putar animasi hati" aria-pressed="false"><img class="print" src="assets/love_heart.png" alt="Hati bercahaya dari ungkapan cinta dalam berbagai bahasa"></button><small class="credit">diamondart.dev</small>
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
    `<div class="ending"><div class="book">${binding()}</div> <h1>${escape(cfg.closing)}</h1></div>`,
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
      target.matches('.print-card img, dialog img') &&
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
// Page-specific work is disposed before its DOM is replaced.
let dispose = () => {}
function render(next, returning = false) {
  dispose()
  dispose = () => {}
  page = next
  const night = ['question', 'party', 'decline'].includes(page)
  document.body.dataset.page = page
  document.body.classList.toggle('night', night)
  document.body.classList.toggle('dark', night || page === 'lily')
  back.hidden = sequence.indexOf(page) < 1
  music.changePage(page)
  // Only the simulated failure arms the next reload.
  history.replaceState(page === 'error' ? { refreshGarden: true } : null, '')
  stage.innerHTML = pages[page]()
  stage.className = returning ? 'returning' : 'enter'
  if (page === 'cover') {
    photo = 0
    document.fonts.ready.then(fitRecipient)
  }
  if (page === 'album')
    dispose = hangPhotos(stage, photos, photo, (i) => (photo = i), !returning)
  if (page === 'letter' || page === 'prayer') {
    const writing = stage.querySelector('.writing')
    const reveal = () => stage.classList.add('read')
    writing.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        reveal()
      }
    }
    stage.querySelector('.sheet').onclick = reveal
    const last = writing.lastElementChild
    stage
      .querySelector('.signature')
      ?.style.setProperty(
        '--wait',
        parseFloat(last.style.getPropertyValue('--wait')) + 0.7 + 's',
      )
  }
  if (page === 'question') moves = 0
  if (page === 'lily')
    dispose = animateModel(stage.querySelector('.bouquet'), 'bouquet')
  if (page === 'party')
    dispose = animateModel(stage.querySelector('.love'), 'heart', 8000)
  if (page === 'end') {
    document.fonts.ready.then(fitRecipient)
    dispose = afterVisible(3000, () => render('error'))
  }
  if (page === 'party' && !reduced.matches) {
    const content = stage.querySelector('.finale')
    content.inert = true
    content.querySelector('.actions').onanimationend = () => {
      content.inert = false
    }
  }
  if (!navigator.connection?.saveData) {
    if (page === 'gift') prepareModel('bouquet')
    if (page === 'question') prepareModel('heart')
    const preload = {
      cover: 'cake.webp',
      wish: 'meadow.webp',
      album: 'envelope.webp',
      prayer: 'gift.webp',
      gift: 'lily_bouquet.png',
    }
    if (preload[page]) {
      const image = new Image()
      image.fetchPriority = 'low'
      image.src = 'assets/' + preload[page]
    }
  }
  scene(page)
  stage.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function go(next) {
  if (busy()) return
  if (page === 'cover' || (page === 'question' && next === 'party'))
    music.start()
  const returning =
    sequence.includes(next) && sequence.indexOf(next) < sequence.indexOf(page)
  if (
    reduced.matches ||
    returning ||
    page === 'error' ||
    next === 'decline' ||
    next === 'cover' ||
    page === 'party'
  ) {
    render(next, returning)
    return
  }
  music.cue(page)
  const done = () => render(next)
  if (page === 'cover') {
    // Replace the cover only while the flower layer is opaque.
    flowerEffect(
      'open',
      6000,
      () => {
        if (page === 'cover') done()
      },
      stage.querySelector('.book'),
      () => render('cake'),
    )
  } else if (page === 'cake') {
    flowerEffect('wish', 2800, done, stage.querySelector('.cake'))
  } else if (page === 'album') {
    dispose()
    dispose = () => {}
    play(
      'walk',
      7000,
      () => {
        if (page === 'album') done()
      },
      (time) => {
        if (time >= 800 && page === 'album') render('envelope')
      },
      true,
    )
  } else if (page === 'envelope') {
    play('unseal', 2100, done)
  } else if (page === 'gift') {
    flowerEffect('unwrap', 2900, done, stage.querySelector('.parcel'))
  } else if (page === 'lily') {
    scene('dissolve')
    play('dissolve', 1050, done)
  } else if (page === 'question') {
    play('accept', 700, done)
  } else {
    stage.className = 'leave'
    play('turn', 400, done)
  }
}
back.onclick = () => go(sequence[sequence.indexOf(page) - 1])
stage.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b || busy()) return
  if (b.dataset.go) go(b.dataset.go)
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
