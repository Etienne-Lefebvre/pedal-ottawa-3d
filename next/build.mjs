// Packs the new ride into one folder that any web host can serve: node next/build.mjs <folder>
// The files of the engine and ours are laid over each other as next/serve.mjs does it, then Vite makes one small program of them. The data travels zipped, as in the engine's own
// vite.config.js. Every name carries a fingerprint of its contents, so that a browser never mixes an old version with a new one.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { build } from 'vite';
const NEXT = path.dirname(fileURLToPath(import.meta.url)), OURS = path.dirname(NEXT), CACHE = path.resolve(process.env.OTTAWA_CACHE || path.join(OURS, 'tools/data/cache')), ENGINE = path.join(CACHE, 'boris-bikes'), THREE = path.join(CACHE, 'three-0.188/package');
/* what the ride asks for of the engine's own data. London's map, its landmarks, its film and the scanned models by other authors stay behind. next/check-site.mjs finds what is missing */
const CARS = fs.readdirSync(path.join(NEXT, 'src/models')).concat(fs.readdirSync(path.join(ENGINE, 'src/models'))).map(f => f.slice(0, -3));
const OF_THE_ENGINE = f => /^((tx-(?!brick)|wall-|sky-)[\w-]+|green-[\w-]+)\.webp$/.test(f) || /^hero-(play|far|grip|sleeve|hair)[\w-]*\.(json|webp)$/.test(f) || /^shops(-s)?\.webp$/.test(f) || /^people\/\w+\.json$/.test(f) || (/^m\/\w+\.car\.json$/.test(f) && USED.has(/^m\/(\w+?)(_far)?\./.exec(f)[1]));
const USED = new Set([...fs.readFileSync(path.join(NEXT, 'src/models/index.js'), 'utf8').matchAll(/import \* as (\w+)/g)].map(m => m[1]).filter(id => CARS.includes(id)));

/** first: where the archived first ride is, seen from the page. Without it the menu has no link there. */
export async function pack(out, { first = '' } = {}) {
  if (fs.existsSync(out)) throw new Error(`${out} exists already`); const stage = path.join(CACHE, 'next/stage'); fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(path.join(stage, 'public/data'), { recursive: true });
  fs.cpSync(path.join(ENGINE, 'src'), path.join(stage, 'src'), { recursive: true }); fs.cpSync(path.join(NEXT, 'src'), path.join(stage, 'src'), { recursive: true }); fs.cpSync(path.join(OURS, 'js'), path.join(stage, 'ours/js'), { recursive: true }); fs.copyFileSync(path.join(NEXT, 'index.html'), path.join(stage, 'index.html'));
  const data = path.join(stage, 'public/data'), from = path.join(ENGINE, 'public/data'); for (const f of fs.readdirSync(from, { recursive: true }).map(f => f.replaceAll('\\', '/'))) if (OF_THE_ENGINE(f)) { fs.mkdirSync(path.dirname(path.join(data, f)), { recursive: true }); fs.copyFileSync(path.join(from, f), path.join(data, f)); }
  fs.cpSync(path.join(NEXT, 'data'), data, { recursive: true }); const files = fs.readdirSync(data, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name)).sort(), sum = createHash('sha256'); for (const f of files) sum.update(path.relative(data, f)).update(fs.readFileSync(f));
  const name = 'data-' + sum.digest('hex').slice(0, 10), swap = code => code.includes('./data/') ? { code: code.replaceAll('./data/', `./${name}/`), map: null } : null, hashed = 'assets/[name]-[hash]';
  await build({ configFile: false, root: stage, base: './', logLevel: 'warn', resolve: { alias: [{ find: /^three\/addons\//, replacement: path.join(THREE, 'examples/jsm').replaceAll('\\', '/') + '/' }, { find: /^three$/, replacement: path.join(THREE, 'build/three.module.js') }] },
    worker: { format: 'es', plugins: () => [{ name: 'fresh-data', renderChunk: swap }] }, plugins: [{ name: 'fresh-data', renderChunk: swap, transformIndexHtml: h => first ? h.replace('</title>', `</title>\n<meta name="first-ride" content="${first}">`) : h }],
    build: { outDir: path.resolve(out), emptyOutDir: false, chunkSizeWarningLimit: 9999, rollupOptions: { output: { entryFileNames: hashed + '.js', chunkFileNames: hashed + '.js', assetFileNames: hashed + '[extname]' } } } });
  fs.renameSync(path.join(out, 'data'), path.join(out, name)); const { zip } = await import(pathToFileURL(path.join(ENGINE, 'tools/zip.mjs')).href); await zip(path.join(out, name));
  for (const [f, to] of [['LICENSE-boris-bikes', NEXT], ['LICENSE', OURS]]) fs.copyFileSync(path.join(to, f), path.join(out, f)); fs.copyFileSync(path.join(THREE, 'LICENSE'), path.join(out, 'LICENSE-three.js')); fs.rmSync(stage, { recursive: true, force: true });
  let n = 0, all = 0; for (const f of fs.readdirSync(out, { recursive: true, withFileTypes: true })) if (f.isFile()) { n++; all += fs.statSync(path.join(f.parentPath, f.name)).size; } return { files: n, size: all };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const out = process.argv[2]; if (!out) throw new Error('usage: node next/build.mjs <folder>'); const r = await pack(path.resolve(out)); console.log(`${out}: ${r.files} files, ${(r.size / 1e6).toFixed(1)} MB`); }
