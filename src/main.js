import { CelebrationAudio } from './audio.js';
import { SkyFireworksCanvas } from './fireworks.js';

function testImageUrl(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(src);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resolvePhotoUrl(photoCfg, index) {
  const candidates = [];
  if (photoCfg?.file) {
    candidates.push(`./${photoCfg.file.replace(/^\.\//, '')}`);
  }
  const base = `./photos/photo${index + 1}`;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const p = `${base}.${ext}`;
    if (!candidates.includes(p)) candidates.push(p);
  }
  if (photoCfg?.fallback) {
    candidates.push(`./${photoCfg.fallback.replace(/^\.\//, '')}`);
  }
  candidates.push(`./assets/samples/sample${index + 1}.jpg`);

  for (const url of candidates) {
    const ok = await testImageUrl(url);
    if (ok) return ok;
  }
  return '';
}

async function bootstrap() {
  let config;
  try {
    const res = await fetch('./config.json', { cache: 'no-store' });
    config = await res.json();
  } catch {
    config = {
      fromYear: '2026',
      toYear: '2027',
      greeting: 'Happy New Year!',
      customMessage: '[MASUKKAN KATA-KATA TAMBAHAN KAMU DI SINI]',
      cityLabel: 'Medan, Indonesia',
      photos: [1, 2, 3, 4].map((n) => ({
        file: `photos/photo${n}.jpg`,
        fallback: `assets/samples/sample${n}.jpg`,
        title: `Photo ${n}`,
        description: `[DESKRIPSI FOTO ${n}]`,
      })),
    };
  }

  const stage = document.getElementById('celebrationStage');
  const skylineLayer = document.getElementById('skylineLayer');
  const canvas = document.getElementById('fireworksCanvas');
  const cityLabel = document.getElementById('cityLabel');
  const fromYearEl = document.getElementById('fromYearText');
  const toYearEl = document.getElementById('toYearText');
  const greetingEl = document.getElementById('greetingHeading');
  const customMessageEl = document.getElementById('customMessageText');
  const collageEl = document.getElementById('skyCollage');

  cityLabel.textContent = config.cityLabel || 'Medan, Indonesia';
  fromYearEl.textContent = config.fromYear || '2026';
  toYearEl.textContent = config.toYear || '2027';
  greetingEl.textContent = config.greeting || 'Happy New Year!';
  customMessageEl.textContent = config.customMessage || '';

  const audio = new CelebrationAudio();
  const fireworks = new SkyFireworksCanvas(canvas, audio);
  fireworks.start();

  // Resolve all 4 photos (preferring photos/photoN.*, falling back to assets/samples/sampleN.jpg)
  const resolvedPhotos = await Promise.all(
    [0, 1, 2, 3].map(async (idx) => {
      const meta = config.photos?.[idx] || {};
      const src = await resolvePhotoUrl(meta, idx);
      return {
        src,
        title: meta.title || `Photo ${idx + 1}`,
        description: meta.description || `[DESKRIPSI FOTO ${idx + 1}]`,
      };
    })
  );

  // Render the 4 framed photo cards
  collageEl.innerHTML = '';
  resolvedPhotos.forEach((photo, idx) => {
    const figure = document.createElement('figure');
    figure.className = 'photo-card';
    figure.dataset.slot = String(idx);
    figure.tabIndex = 0;
    figure.setAttribute('role', 'button');
    figure.setAttribute('aria-label', `Open ${photo.title}: ${photo.description}`);

    const media = document.createElement('div');
    media.className = 'photo-card-media';

    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = `${photo.title} - ${photo.description}`;
    img.loading = 'eager';

    const badge = document.createElement('span');
    badge.className = 'photo-badge';
    badge.textContent = photo.title;

    media.append(img, badge);

    const caption = document.createElement('figcaption');
    caption.className = 'photo-caption';
    caption.textContent = photo.description;

    figure.append(media, caption);
    figure.addEventListener('click', () => openLightbox(idx));
    figure.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx);
      }
    });
    collageEl.appendChild(figure);
  });

  // Choreography timeline: 2026 -> 2027 -> Happy New Year! -> Custom Message + 4 Photo Cards
  let timers = [];
  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  function runCountdownSequence() {
    clearTimers();
    stage.dataset.phase = 'countdown';
    fireworks.launchRocket(fireworks.width * 0.34, fireworks.height * 0.25);
    timers.push(
      window.setTimeout(() => {
        fireworks.launchRocket(fireworks.width * 0.66, fireworks.height * 0.24);
      }, 350)
    );

    timers.push(
      window.setTimeout(() => {
        stage.dataset.phase = 'transition';
        fireworks.triggerClimaxSalvo();
      }, 2400)
    );

    timers.push(
      window.setTimeout(() => {
        stage.dataset.phase = 'celebrate';
      }, 3200)
    );
  }

  runCountdownSequence();

  // Interactive click/tap in the sky to launch fireworks
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = Math.min(rect.height * 0.56, Math.max(40, e.clientY - rect.top));
    fireworks.launchRocket(x, y);
  });

  // Subtle depth parallax on desktop pointer movement
  window.addEventListener('pointermove', (e) => {
    if (window.innerWidth < 1024) return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    skylineLayer.style.transform = `translate3d(${(-nx * 8).toFixed(1)}px, ${(-ny * 5).toFixed(1)}px, 0)`;
  });

  // Top controls
  const replayBtn = document.getElementById('replayBtn');
  const salvoBtn = document.getElementById('salvoBtn');
  const soundBtn = document.getElementById('soundBtn');

  replayBtn.addEventListener('click', runCountdownSequence);
  salvoBtn.addEventListener('click', () => fireworks.triggerClimaxSalvo());
  soundBtn.addEventListener('click', () => {
    const next = !audio.enabled;
    const active = audio.setEnabled(next);
    soundBtn.setAttribute('aria-pressed', String(active));
    soundBtn.textContent = active ? 'Sound: On' : 'Sound: Off';
  });

  // Lightbox logic
  const lightbox = document.getElementById('photoLightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
  const lightboxNextBtn = document.getElementById('lightboxNextBtn');
  let activePhotoIdx = 0;

  function showLightboxIndex(idx) {
    activePhotoIdx = (idx + resolvedPhotos.length) % resolvedPhotos.length;
    const item = resolvedPhotos[activePhotoIdx];
    lightboxImg.src = item.src;
    lightboxImg.alt = `${item.title} - ${item.description}`;
    lightboxTitle.textContent = item.title;
    lightboxDesc.textContent = item.description;
  }

  function openLightbox(idx) {
    showLightboxIndex(idx);
    lightbox.hidden = false;
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
  }

  lightboxBackdrop.addEventListener('click', closeLightbox);
  lightboxCloseBtn.addEventListener('click', closeLightbox);
  lightboxPrevBtn.addEventListener('click', () => showLightboxIndex(activePhotoIdx - 1));
  lightboxNextBtn.addEventListener('click', () => showLightboxIndex(activePhotoIdx + 1));
  window.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLightboxIndex(activePhotoIdx - 1);
    if (e.key === 'ArrowRight') showLightboxIndex(activePhotoIdx + 1);
  });
}

bootstrap();
