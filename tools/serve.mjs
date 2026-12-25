// tools/serve.mjs
// The local server: npm run serve:first, then http://127.0.0.1:8766/
//
// It has the browser ask for every file again on each visit (`no-cache`; an unchanged one is answered with "304", without
// its contents). Without that, browsers reuse the files they kept for hours or days, and an old module among new ones
// stops the ride from starting.
//
// usage: node tools/serve.mjs [port] [folder]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.md': 'text/plain; charset=utf-8'
};

export function createServer(root) {
  return http.createServer((request, response) => {
    const refuse = (status) => { response.writeHead(status, { 'Content-Type': 'text/plain' }); response.end(String(status)); };
    if (request.method !== 'GET' && request.method !== 'HEAD') return refuse(405);
    let file;
    try { file = path.join(root, decodeURIComponent(new URL(request.url, 'http://local').pathname)); } catch { return refuse(400); }
    if (file !== root && !file.startsWith(root + path.sep)) return refuse(403);
    fs.stat(file, (error, stats) => {
      if (!error && stats.isDirectory()) { file = path.join(file, 'index.html'); stats = fs.statSync(file, { throwIfNoEntry: false }); }
      if (error || !stats?.isFile()) return refuse(404);
      const tag = `"${stats.size.toString(36)}-${Math.round(stats.mtimeMs).toString(36)}"`, headers = { 'Cache-Control': 'no-cache', ETag: tag };
      if (request.headers['if-none-match'] === tag) { response.writeHead(304, headers); return response.end(); }
      response.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': stats.size });
      if (request.method === 'HEAD') return response.end();
      fs.createReadStream(file).on('error', () => response.destroy()).pipe(response);
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const port = Number(process.argv[2] || 8766), root = path.resolve(process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  createServer(root).on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken: the server may already be running. Open http://127.0.0.1:${port}/` : error.message);
    process.exit(1);
  }).listen(port, '127.0.0.1', () => console.log(`Slop Ottawa: http://127.0.0.1:${port}/  (Ctrl+C stops it)`));
}
