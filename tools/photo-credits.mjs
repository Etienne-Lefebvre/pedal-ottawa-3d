// Who took the photographs on Wikimedia Commons and Fotoshi that js/seen-walls.js and js/more-churches.js name, and under which licence: writes tools/data/building-photos.md.
// Asks Commons for 50 files at a time, one question every six seconds, and waits when it is asked to. usage: node tools/photo-credits.mjs [file with one title a line: prints lines for tools/data/landmark-photos.md instead]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { SEEN } from '../js/seen-walls.js'; import { MORE_CHURCHES } from '../js/more-churches.js'; import { CACHE } from './sources.mjs'; import { read } from '../next/tools/ldn.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'data', 'building-photos.md'), list = process.argv[2], names = new Map(read(fs.readFileSync(path.join(HERE, '..', 'next', 'data', 'map.z'))).head.g.churches.map((c) => [c.id, c.name])), api = 'https://commons.wikimedia.org/w/api.php', wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const tidy = (t) => t.replaceAll('_', ' ').trim(), of = new Map(); // photo -> what it was looked at for
if (list) for (const t of fs.readFileSync(list, 'utf8').split('\n')) { if (t.trim()) of.set(tidy(t), []); } else for (const s of [...SEEN.values(), ...Object.entries(MORE_CHURCHES).map(([id, c]) => ({ source: c.seen, what: names.get(id) || 'church ' + id }))]) if (s.source.startsWith('c ')) { const t = tidy(s.source.slice(2)); of.set(t, [...(of.get(t) || []), s.what]); }
const text = (h) => (h || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim(), found = new Map(), titles = [...of.keys()];
for (let i = 0; i < titles.length; i += 50) for (let k = 0; k < 6; k++) {
  await wait(6); const r = await fetch(api, { method: 'POST', headers: { 'user-agent': 'city-map-research/1.0' }, body: new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, prop: 'imageinfo', iiprop: 'extmetadata|user', iiextmetadatafilter: 'Artist|LicenseShortName', titles: titles.slice(i, i + 50).map((t) => 'File:' + t).join('|') }) }).catch(() => null);
  if (r?.status === 429) { await wait(+(r.headers.get('retry-after') || 60) + 10); continue; } const q = r?.ok && (await r.json()).query; if (!q) continue;
  const back = new Map((q.normalized || []).map((n) => [n.to, n.from])); for (const p of q.pages) { const m = p.imageinfo?.[0]; if (m) found.set((back.get(p.title) || p.title).slice(5), { by: ((a) => a && !/licen[sc]e/i.test(a) ? a : m.user)(text(m.extmetadata?.Artist?.value).slice(0, 60)), lic: text(m.extmetadata?.LicenseShortName?.value) }); } break;
}
const link = (t) => `[${t.replace(/\.\w+$/, '').replace(/[[\]]/g, '')}](https://commons.wikimedia.org/wiki/File:${encodeURIComponent(t.replaceAll(' ', '_')).replace(/\(/g, '%28').replace(/\)/g, '%29')})`, line = (t) => { const f = found.get(t); return `${link(t)}, ${f ? `${f.by}, ${f.lic}` : 'not found again'}`; };
// (Fotoshi: its list was kept when the photographs were looked at one by one)
const F = path.join(CACHE, 'wide', 'fotoshi', 'list.json'), shi = fs.existsSync(F) ? new Map(Object.values(JSON.parse(fs.readFileSync(F, 'utf8'))).map((v) => [v.key, v])) : new Map(), used = [...SEEN.values()].filter((s) => s.source.startsWith('f ')).map((s) => [s.what, s.source.slice(2), shi.get(s.source.slice(2))]);
if (used.some((u) => !u[2])) throw Error('photographs on Fotoshi without their photographer: tools/data/cache/wide/fotoshi/list.json');
if (list) console.log(titles.map((t) => '- ' + line(t)).join('\n')); else fs.writeFileSync(OUT, `# Photographs behind the walls of single buildings

\`js/seen-walls.js\` and \`js/more-churches.js\` describe the walls of single buildings after photographs. Every line there names its own. Most are street photos from
[KartaView](https://kartaview.org) (CC BY-SA 4.0, by its contributors), some are pages of landlords, sellers, builders and architects. These are the ${titles.length} from Wikimedia Commons
and the ${used.length} from [Fotoshi](https://fotoshi.com), with the building each was looked at for. None of the photographs is copied into the project.
\`node tools/photo-credits.mjs\` writes this list.

## Wikimedia Commons

${titles.sort((a, b) => of.get(a)[0].localeCompare(of.get(b)[0])).map((t) => `- ${[...new Set(of.get(t))].slice(0, 3).join('; ')}: ${line(t)}`).join('\n')}

## Fotoshi

${used.sort((a, b) => a[0].localeCompare(b[0])).map(([what, key, v]) => `- ${what}: \`${key}\`, ${v.by}, ${v.licence.replace(/^CC-BY-/, 'CC BY ')}`).join('\n')}
`);
const miss = titles.filter((t) => !found.has(t)); console.error(titles.length, 'photographs,', miss.length, 'not found', miss.slice(0, 5));
