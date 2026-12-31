import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

export function resolveConfigWithPhotos() {
  const cfgPath = path.join(ROOT, 'config.json');
  const config = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const exts = ['jpg', 'jpeg', 'png', 'webp'];

  config.photos = (config.photos || []).map((item, idx) => {
    const out = { ...item };
    const configured = out.file ? path.join(ROOT, out.file) : null;
    if (!configured || !fs.existsSync(configured)) {
      for (const ext of exts) {
        const candidate = `photos/photo${idx + 1}.${ext}`;
        if (fs.existsSync(path.join(ROOT, candidate))) {
          out.file = candidate;
          break;
        }
      }
    }
    return out;
  });

  return config;
}

export function startServer(port = 4173) {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

    if (urlPath === '/api/config') {
      try {
        const cfg = resolveConfigWithPhotos();
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(cfg));
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
      return;
    }

    let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const safePath = path.normalize(path.join(ROOT, relPath));
    if (!safePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(safePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 4173);
  const { port: boundPort } = await startServer(port);
  console.log(`Medan New Year 2027 Studio running at http://127.0.0.1:${boundPort}`);
}
