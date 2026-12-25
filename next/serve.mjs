// Serves the new ride while it is being built: http://127.0.0.1:8777/
// A file in next/ wins over the untouched copy of Boris Bikes in tools/data/cache/boris-bikes (not in Git).
//   node next/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const NEXT = path.dirname(fileURLToPath(import.meta.url)), OURS = path.dirname(NEXT), CACHE = path.resolve(process.env.OTTAWA_CACHE || path.join(OURS, 'tools/data/cache')); // OTTAWA_CACHE: a second copy of the project (git worktree) borrows the downloads of the first
const THREE = path.join(CACHE, 'three-0.188/package');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const IMPORTS = '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>';
// where each kind of address may be found, the first that exists
const ROOTS = [['/three/', [THREE]], ['/ours/tools/data/cache/', [CACHE]], ['/ours/', [OURS]], ['/', [NEXT, path.join(CACHE, 'boris-bikes'), path.join(CACHE, 'boris-bikes/public')]]];

export function find(url) {
  const name = decodeURIComponent(new URL(url, 'http://x').pathname), [prefix, roots] = ROOTS.find(([p]) => name.startsWith(p));
  const rest = name.slice(prefix.length) || 'index.html';
  for (const root of roots) { const file = path.join(root, rest); if (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return file; }
  return null;
}
export const serve = port => new Promise((ok, no) => {
  const s = http.createServer((q, r) => {
    const file = find(q.url); if (!file) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(file); if (path.basename(file) === 'index.html') body = body.toString().replace('<head>', '<head>' + IMPORTS);
    r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(body);
  });
  s.on('error', no); s.listen(port, '127.0.0.1', () => ok(s));
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const port = +process.argv[2] || 8777; await serve(port); console.log(`http://127.0.0.1:${port}/`); }
