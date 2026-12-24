// Pictures of the new ride. usage: node next/look.mjs <folder> [name=x,z,height above the street,compass,pitch,fov ...] [--size=1600x900] [--time=day|golden|night] [--query=..]
// A spot written as js:<code> runs in the page between two pictures and prints what it gives.
import path from 'node:path'; import fs from 'node:fs'; import { open } from './open.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), [dir, ...spots] = args.filter(a => !a.startsWith('--')), size = (opt.size || '1600x900').split('x').map(Number); fs.mkdirSync(dir, { recursive: true });
const { page, errors, notes, loaded, warm, close } = await open({ size, query: opt.query || '' }); console.log('ready after', loaded, 'ms, all drawn after', warm, 'ms');
console.log(JSON.stringify(await page.evaluate(() => ({ mode: LDN.mode, at: [LDN.bike.pos.x, LDN.bike.pos.z, LDN.bike.yaw * 180 / Math.PI].map(v => Math.round(v)), plots: LDN.city.plots, named: LDN.city.named, styles: LDN.city.styled, tris: Math.round(LDN.city.tris), calls: LDN.renderer.info.render.calls, records: LDN.city.relief.records }))));
if (opt.time) await page.evaluate(t => { LDN.ui.saved.time = t; LDN.A.weather(); }, opt.time);
for (const s of spots) { if (s.startsWith('js:')) { console.log(JSON.stringify(await page.evaluate(s.slice(3)))); continue; } const [name, v] = s.split('='), n = v.split(',').map(Number); if (n.length < 4) { await page.evaluate(([x, z, yaw]) => { LDN.go(x, z, yaw || 0); }, n); } else await page.evaluate(n => LDN.shot(...n), n);
  await page.evaluate(() => new Promise(r => setTimeout(r, 2600))); await page.screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 82 }); }
for (const e of [...new Set(errors)].slice(0, 12)) console.log('ERROR', e.slice(0, 900)); for (const t of [...new Set(notes)].slice(0, 10)) console.log('note', t); console.log(errors.length, 'errors'); await close(); process.exit(0);
