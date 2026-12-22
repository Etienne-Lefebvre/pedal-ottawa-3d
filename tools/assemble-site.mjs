// tools/assemble-site.mjs — copies what the published site needs into a folder: node tools/assemble-site.mjs <folder> <version>
//
// GitHub Pages lets browsers keep each file for ten minutes. Right after an update that could mix old and new modules,
// which don't fit each other, and the page would never open. So every version has a folder of its own, v/<version>/, and
// only index.html, which names it, stays in place.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDERS = ['css', 'js', 'data'];

/** index.html with its own files (./js/…, ./css/…) in the version's folder */
export const versioned = (html, version) => html.replace(/((?:href|src)=")\.\/(css|js|data)\//g, `$1./v/${version}/$2/`);

export function assembleSite(out, version) {
  if (!/^[\w-]+$/.test(version || '')) throw new Error('a version is needed: letters, digits, - and _');
  if (fs.existsSync(out)) throw new Error(`${out} exists already`);
  const inside = path.join(out, 'v', version);
  fs.mkdirSync(inside, { recursive: true });
  for (const name of FOLDERS) fs.cpSync(path.join(ROOT, name), path.join(inside, name), { recursive: true });
  for (const name of ['.nojekyll', 'LICENSE']) fs.copyFileSync(path.join(ROOT, name), path.join(out, name));
  fs.writeFileSync(path.join(out, 'index.html'), versioned(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), version));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , out, version] = process.argv;
  if (!out) throw new Error('usage: node tools/assemble-site.mjs <folder> <version>');
  assembleSite(path.resolve(out), version);
  console.log(`site ${version} in ${out}`);
}
