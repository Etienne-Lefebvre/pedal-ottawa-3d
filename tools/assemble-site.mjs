// tools/assemble-site.mjs — copies what the published site needs into a folder: node tools/assemble-site.mjs <folder> <version> [first|test|both]
//
// first: only the first ride, as published so far. This is what happens when nothing is said.
// test:  the same page, and the new ride (next/) at the address next/, which nothing links to.
// both:  computers go on to the new ride, phones and tablets stay with the first, and each ride has a link to the other.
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

/** index.html that sends computers on to the new ride, with a link to it beside the credits */
export const withChoice = (html) => {
  const script = fs.readFileSync(path.join(ROOT, 'tools/start-choice.js'), 'utf8').trim();
  const links = [[/<head>/, () => `<head>\n  <script>\n${script}\n  </script>`], [/(<button id="btn-credits")/, () => '<a class="attribution-btn" href="./?ride=new" data-fr="La nouvelle balade">The new ride</a> ·\n    <button id="btn-credits"']];
  for (const [at, text] of links) { if (!at.test(html)) throw new Error(`index.html has no ${at}`); html = html.replace(at, text); }
  return html;
};

export async function assembleSite(out, version, rides = 'first') {
  if (!['first', 'test', 'both'].includes(rides)) throw new Error('which rides: first, test or both');
  if (!/^[\w-]+$/.test(version || '')) throw new Error('a version is needed: letters, digits, - and _');
  if (fs.existsSync(out)) throw new Error(`${out} exists already`);
  const inside = path.join(out, 'v', version);
  fs.mkdirSync(inside, { recursive: true });
  for (const name of FOLDERS) fs.cpSync(path.join(ROOT, name), path.join(inside, name), { recursive: true });
  for (const name of ['.nojekyll', 'LICENSE']) fs.copyFileSync(path.join(ROOT, name), path.join(out, name));
  const html = versioned(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), version);
  fs.writeFileSync(path.join(out, 'index.html'), rides === 'both' ? withChoice(html) : html);
  if (rides !== 'first') await (await import('../next/build.mjs')).pack(path.join(out, 'next'), { hidden: rides === 'test' }); // (loaded only here: it needs Vite)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , out, version, rides] = process.argv;
  if (!out) throw new Error('usage: node tools/assemble-site.mjs <folder> <version> [first|test|both]');
  await assembleSite(path.resolve(out), version, rides);
  console.log(`site ${version} (${rides || 'first'}) in ${out}`);
}
