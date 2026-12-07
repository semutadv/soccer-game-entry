// Golden Boot Club — a tiny static file server for local playtesting.
// Serves game/ at http://localhost:8080 (or $PORT) with the right MIME types
// for modules and images, nothing else. Usage: node serve.ts

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(join(fileURLToPath(import.meta.url), '..', 'game'));
const PORT = Number(process.env.PORT ?? 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

const server = createServer((req, res) => {
  const rawPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const safe = normalize(join(ROOT, rawPath === '/' ? 'index.html' : rawPath));
  if (!safe.startsWith(ROOT) || !existsSync(safe) || !statSync(safe).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 — no such file under game/\n');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(safe)] ?? 'application/octet-stream' });
  createReadStream(safe).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Golden Boot Club at http://localhost:${PORT}/ — open it in desktop Chrome to play.`);
});
