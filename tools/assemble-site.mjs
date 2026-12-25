// tools/assemble-site.mjs — puts the published site into a folder: node tools/assemble-site.mjs <folder>
//
// index.html  the new ride (next/), for every device
// first/      the first ride, archived: always as it was at the Git tag `first-ride`, whatever has changed in js/ since
// next/       where the new ride was tried out before it moved to the start page: passes visitors on
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ARCHIVED = 'first-ride';
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

/** The archived page: a link to the new ride beside the credits, and search engines are asked to show the new one instead. */
export function archived(html) {
  const changes = [
    [/<\/title>/, '</title>\n  <meta name="robots" content="noindex" />'],
    [/<button id="btn-credits"/, '<a class="attribution-btn" href="../" data-fr="La nouvelle balade">The new ride</a> ·\n    <button id="btn-credits"'],
  ];
  for (const [at, text] of changes) { if (!at.test(html)) throw new Error(`the first ride's index.html has no ${at}`); html = html.replace(at, text); }
  return html;
}

/** Writes the first ride into a folder, from the tag and not from the files as they are now */
export function writeArchive(out) {
  let names;
  try { names = git('ls-tree', '-r', '-z', '--name-only', ARCHIVED, 'index.html', 'css', 'js', 'data', 'LICENSE').toString().split('\0').filter(Boolean); }
  catch { throw new Error(`the Git tag ${ARCHIVED} is missing here: git fetch origin tag ${ARCHIVED}`); }
  for (const name of names) {
    const file = path.join(out, name), body = git('cat-file', 'blob', `${ARCHIVED}:${name}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, name === 'index.html' ? archived(body.toString()) : body);
  }
}

/** The old test address. What stands behind ? and # travels along. */
export const MOVED = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Pedal Ottawa 3D</title>
<meta name="robots" content="noindex">
<script>location.replace('../' + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=../"></noscript>
</head>
<body><p><a href="../">Pedal Ottawa 3D</a></p></body>
</html>
`;

export async function assembleSite(out) {
  if (fs.existsSync(out)) throw new Error(`${out} exists already`);
  await (await import('../next/build.mjs')).pack(out, { first: './first/' }); // (loaded only here: it needs Vite)
  fs.copyFileSync(path.join(ROOT, '.nojekyll'), path.join(out, '.nojekyll'));
  writeArchive(path.join(out, 'first'));
  fs.mkdirSync(path.join(out, 'next'));
  fs.writeFileSync(path.join(out, 'next/index.html'), MOVED);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('usage: node tools/assemble-site.mjs <folder>');
  await assembleSite(path.resolve(process.argv[2]));
  console.log(`site in ${process.argv[2]}`);
}
