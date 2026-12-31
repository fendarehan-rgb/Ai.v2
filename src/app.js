import { MedanNewYearEngine } from './engine.js';

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resolvePhotoImage(configuredPath, index) {
  const candidates = [];
  if (configuredPath) candidates.push(`./${configuredPath.replace(/^\.\//, '')}`);
  const base = `./photos/photo${index + 1}`;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const p = `${base}.${ext}`;
    if (!candidates.includes(p)) candidates.push(p);
  }
  for (const url of candidates) {
    const img = await loadImage(url);
    if (img) return img;
  }
  return null;
}

async function bootstrap() {
  const params = new URLSearchParams(window.location.search);
  const renderMode = params.get('render') === '1';
  if (renderMode) {
    document.body.classList.add('render-mode');
  }

  await document.fonts.ready;

  let config;
  try {
    const res = await fetch('./api/config', { cache: 'no-store' });
    if (res.ok) {
      config = await res.json();
    }
  } catch {
    // Fallback to static config.json
  }
  if (!config) {
    const res = await fetch('./config.json', { cache: 'no-store' });
    config = await res.json();
  }

  const skyline = await loadImage('./assets/medan-skyline.jpg');
  const photoPromises = [0, 1, 2, 3].map((i) =>
    resolvePhotoImage(config.photos?.[i]?.file, i)
  );
  const photos = await Promise.all(photoPromises);

  const canvas = document.getElementById('stage');
  canvas.width = config.width || 1920;
  canvas.height = config.height || 1080;

  const engine = new MedanNewYearEngine(canvas, config, { skyline, photos });
  engine.initGeometry();
  engine.renderFrameIndex(0);

  // Expose deterministic frame API for headless Chromium / FFmpeg MP4 render
  window.__medanVideo = {
    fps: engine.fps,
    duration: engine.duration,
    totalFrames: Math.round(engine.duration * engine.fps),
    width: engine.width,
    height: engine.height,
    renderFrame(frameIdx) {
      engine.renderFrameIndex(frameIdx);
    },
    renderAtTime(t) {
      engine.renderAtTime(t);
    },
    ready: true,
  };

  if (renderMode) {
    return;
  }

  // Interactive studio controls
  const statusNote = document.getElementById('statusNote');
  const loadedCount = photos.filter(Boolean).length;
  statusNote.textContent = `Ready • ${loadedCount}/4 photos loaded from photos/ • Run "npm run render" for 1080p MP4`;

  const playPauseBtn = document.getElementById('playPauseBtn');
  const restartBtn = document.getElementById('restartBtn');
  const scrubber = document.getElementById('scrubber');
  const timecode = document.getElementById('timecode');
  const exportWebmBtn = document.getElementById('exportWebmBtn');

  scrubber.max = String(engine.duration);

  let isPlaying = true;
  let currentTime = 0;
  let lastRaf = performance.now();

  function updateUI() {
    scrubber.value = currentTime.toFixed(3);
    timecode.textContent = `${currentTime.toFixed(1)}s / ${engine.duration.toFixed(1)}s`;
    playPauseBtn.textContent = isPlaying ? 'Pause' : 'Play';
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastRaf) / 1000);
    lastRaf = now;
    if (isPlaying) {
      currentTime += dt;
      if (currentTime > engine.duration) {
        currentTime = 0;
        engine.resetSimulation();
      }
      engine.renderAtTime(currentTime);
      updateUI();
    }
    requestAnimationFrame(tick);
  }
  updateUI();
  requestAnimationFrame(tick);

  playPauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    lastRaf = performance.now();
    updateUI();
  });

  restartBtn.addEventListener('click', () => {
    currentTime = 0;
    engine.resetSimulation();
    engine.renderAtTime(0);
    isPlaying = true;
    lastRaf = performance.now();
    updateUI();
  });

  scrubber.addEventListener('input', () => {
    isPlaying = false;
    currentTime = Number(scrubber.value);
    engine.renderAtTime(currentTime);
    updateUI();
  });

  // Live text & photo preview editing
  const customInput = document.getElementById('customMessageInput');
  customInput.value = config.customMessage || '';
  customInput.addEventListener('input', () => {
    config.customMessage = customInput.value;
    engine.renderAtTime(currentTime);
  });

  [0, 1, 2, 3].forEach((idx) => {
    const descInput = document.getElementById(`photo${idx + 1}Desc`);
    const fileInput = document.getElementById(`photo${idx + 1}File`);
    descInput.value = config.photos?.[idx]?.description || '';
    descInput.addEventListener('input', () => {
      if (!config.photos[idx]) config.photos[idx] = { title: `Photo ${idx + 1}` };
      config.photos[idx].description = descInput.value;
      engine.renderAtTime(currentTime);
    });
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = await loadImage(url);
      if (img) {
        engine.assets.photos[idx] = img;
        engine.renderAtTime(currentTime);
      }
    });
  });

  // Client-side WebM export
  exportWebmBtn.addEventListener('click', async () => {
    exportWebmBtn.disabled = true;
    exportWebmBtn.textContent = 'Recording...';
    isPlaying = false;

    const stream = canvas.captureStream(engine.fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm',
      videoBitsPerSecond: 10_000_000,
    });
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'medan-new-year-2027.webm';
      a.click();
      exportWebmBtn.disabled = false;
      exportWebmBtn.textContent = 'Export WebM';
    };

    recorder.start();
    const totalFrames = Math.round(engine.duration * engine.fps);
    engine.resetSimulation();
    for (let f = 0; f < totalFrames; f++) {
      engine.renderFrameIndex(f);
      currentTime = f / engine.fps;
      updateUI();
      await new Promise((r) => setTimeout(r, Math.round(1000 / engine.fps)));
    }
    recorder.stop();
  });
}

bootstrap();
