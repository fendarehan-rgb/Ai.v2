import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startServer, resolveConfigWithPhotos } from './serve.mjs';
import { generateSoundtrackWav } from './generate-audio.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const config = resolveConfigWithPhotos();
  const fps = config.fps || 30;
  const duration = config.durationSeconds || 20;
  const totalFrames = Math.round(fps * duration);

  const wavPath = path.join(OUT_DIR, 'soundtrack.wav');
  const mp4Path = path.join(OUT_DIR, 'medan-new-year-2027.mp4');

  console.log(`Generating festive soundtrack (${duration}s)...`);
  generateSoundtrackWav(wavPath, duration);

  const { server, port } = await startServer(0);
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: config.width || 1920, height: config.height || 1080 },
      deviceScaleFactor: 1,
    });

    await page.goto(`http://127.0.0.1:${port}/?render=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__medanVideo?.ready === true, { timeout: 20000 });

    console.log(`Rendering ${totalFrames} frames @ ${fps}fps (1920x1080)...`);

    const ffmpeg = spawn(
      'ffmpeg',
      [
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        '-',
        '-i',
        wavPath,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-shortest',
        '-movflags',
        '+faststart',
        mp4Path,
      ],
      { stdio: ['pipe', 'inherit', 'pipe'] }
    );

    let ffmpegStderr = '';
    ffmpeg.stderr.on('data', (chunk) => {
      ffmpegStderr += chunk.toString();
    });

    const ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}\n${ffmpegStderr}`));
      });
    });

    // Save 3 reference snapshots while rendering for quick visual verification
    const previewFrames = new Map([
      [Math.round(3.6 * fps), path.join(OUT_DIR, 'preview-2026.png')],
      [Math.round(6.3 * fps), path.join(OUT_DIR, 'preview-2027.png')],
      [Math.round(14.5 * fps), path.join(OUT_DIR, 'preview-finale.png')],
    ]);

    for (let f = 0; f < totalFrames; f++) {
      const savePreview = previewFrames.has(f);
      const result = await page.evaluate(({ frameIdx, wantPng }) => {
        window.__medanVideo.renderFrame(frameIdx);
        const c = document.getElementById('stage');
        return {
          jpg: c.toDataURL('image/jpeg', 0.97),
          png: wantPng ? c.toDataURL('image/png') : null,
        };
      }, { frameIdx: f, wantPng: savePreview });

      const jpgBuf = Buffer.from(result.jpg.slice('data:image/jpeg;base64,'.length), 'base64');

      if (savePreview && result.png) {
        const pngBuf = Buffer.from(result.png.slice('data:image/png;base64,'.length), 'base64');
        fs.writeFileSync(previewFrames.get(f), pngBuf);
      }

      if (!ffmpeg.stdin.write(jpgBuf)) {
        await new Promise((r) => ffmpeg.stdin.once('drain', r));
      }

      if ((f + 1) % 60 === 0 || f === totalFrames - 1) {
        const pct = Math.round(((f + 1) / totalFrames) * 100);
        console.log(`Progress: ${f + 1}/${totalFrames} frames (${pct}%)`);
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;
    console.log(`Done! Video saved to: ${mp4Path}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
