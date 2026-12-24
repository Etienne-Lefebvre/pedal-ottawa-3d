// tools/reference-views.mjs
// The same pictures of the same places every time (tools/reference-views.json), to compare the ride before and after a change.
//
//   npm run views -- before                    # every spot by day, at golden hour, in the evening, at night and in winter: screenshots/before/
//   npm run views -- after --lights=day,night  # some lights only; --spots=ground,park for some spots only
//   npm run views -- after --phone             # the phone's pictures: small, on Low, drawn with WebGL (added to the same folder)
//   npm run views -- --compare=before,after    # screenshots/before-after.html, side by side, and how much each picture changed
//
// It opens the ride in a test browser (tools/open-ride.mjs). People, vehicles and the interface are left out (--moving keeps the first two),
// the random numbers and the resolution are fixed, so what differs between two folders comes from the code.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openRide, options } from './open-ride.mjs';

const OUT = path.join(ROOT, 'screenshots');
const VIEWS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'reference-views.json'), 'utf8'));
const words = process.argv.slice(2);
const name = words.find((w) => !w.startsWith('--'));
const args = options(words);
const pick = (all, wanted, key = (x) => x) => (typeof wanted === 'string' ? all.filter((x) => wanted.split(',').includes(key(x))) : all);
const sane = (n) => { if (!/^[\w-]+$/.test(n || '')) throw new Error(`a folder name is needed (letters, digits, - and _), not "${n}"`); return n; };

/** What moves by itself: hidden, so that two runs show the same street */
const MOVING = ['GenevaTrafficAndPedestrians', 'Cyclists', 'HighwayTraffic', 'PeopleNear', 'PeopleFar', 'SkatersNear', 'SkatersFar', 'PlayerPerson', 'PlayerTaxiCar', 'PlayerCyclist', 'PlayerCargoBike', 'PlayerHelicopter'];

async function takePictures() {
  const phone = !!args.phone, folder = path.join(OUT, sane(name));
  const [width, height] = phone ? VIEWS.phone.size : VIEWS.size;
  const spots = pick(phone ? VIEWS.spots.filter((s) => VIEWS.phone.spots.includes(s.id)) : VIEWS.spots, args.spots, (s) => s.id);
  const lights = pick(phone ? VIEWS.phone.lights : Object.keys(VIEWS.lights), args.lights);
  fs.mkdirSync(folder, { recursive: true });
  const { page, errors, close } = await openRide({
    url: args.url, size: [width, height], webgl: phone, query: `quality=${args.quality || (phone ? 'low' : 'high')}&res=1`,
    before: () => {
      let s = 20261223; // (mulberry32)
      Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
  });
  try {
    await page.addStyleTag({ content: 'body > *:not(#canvas-container) { display: none !important; }' });
    console.log(`${name}: ${spots.length} spots, ${lights.join(', ')}, ${width} × ${height}, ${await page.evaluate(() => __slopottawa.backend)}`);
    await page.evaluate(() => { __slopottawa.mode('person'); __slopottawa.teleport('elginargyle'); });
    for (const light of lights) {
      const { time, season } = VIEWS.lights[light];
      await page.evaluate(([t, s]) => { __slopottawa.season(s); __slopottawa.time(t); }, [time, season]);
      await page.waitForTimeout(1500);
      for (const spot of spots) {
        await page.evaluate(async ({ spot, moving }) => {
          const { surfaceHeight } = await import(new URL('js/terrain.js', location.href).href), s = __slopottawa, [tx, tz, up] = spot.to;
          s.setCamera(spot.x, surfaceHeight(spot.x, spot.z) + spot.eye, spot.z, tx, surfaceHeight(tx, tz) + up, tz);
          for (const n of moving) s.scene.traverse((o) => { if (o.name === n && !o.userData.leftOut) { o.userData.leftOut = true; Object.defineProperty(o, 'visible', { get: () => false, set() {} }); } });
        }, { spot, moving: args.moving ? [] : MOVING });
        await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(folder, `${phone ? 'phone-' : ''}${spot.id}-${light}.jpg`), type: 'jpeg', quality: 88 });
      }
    }
  } finally { await close(); }
  for (const e of errors) console.log('error in the page:', e);
  console.log(`pictures in ${folder}, ${errors.length || 'no'} errors`);
  if (errors.length) process.exitCode = 1;
}

/** How much of the picture changed (%): the share of 4 × 4 pixel blocks whose colour moved by more than 6 of 255 */
const changed = (page, a, b) => page.evaluate(async ([a, b]) => {
  const read = async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = new OffscreenCanvas(Math.round(i.width / 4), Math.round(i.height / 4)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height).data; };
  const [p, q] = [await read(a), await read(b)];
  if (p.length !== q.length) return 100;
  let n = 0;
  for (let i = 0; i < p.length; i += 4) if ((Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3 > 6) n++;
  return (n / (p.length / 4)) * 100;
}, [a, b]);

async function compare([a, b]) {
  const list = (n) => fs.readdirSync(path.join(OUT, sane(n))).filter((f) => f.endsWith('.jpg'));
  const both = list(a).filter((f) => list(b).includes(f));
  if (!both.length) throw new Error(`no picture is in both ${a} and ${b}`);
  const browser = await chromium.launch({ channel: 'chrome', headless: true }), rows = [];
  try {
    const page = await browser.newPage(), data = (n, f) => `data:image/jpeg;base64,${fs.readFileSync(path.join(OUT, n, f)).toString('base64')}`;
    const lightsInOrder = Object.keys(VIEWS.lights);
    for (const phone of [false, true]) for (const spot of VIEWS.spots) for (const light of lightsInOrder) {
      const file = `${phone ? 'phone-' : ''}${spot.id}-${light}.jpg`;
      if (both.includes(file)) rows.push({ file, spot, light, phone, share: await changed(page, data(a, file), data(b, file)) });
    }
  } finally { await browser.close(); }
  for (const r of rows) console.log(`${r.share.toFixed(1).padStart(6)} %  ${r.file}`);
  const out = path.join(OUT, `${a}-${b}.html`);
  fs.writeFileSync(out, sheet(a, b, rows));
  console.log('wrote', out);
}

const sheet = (a, b, rows) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${a} and ${b}</title>
<style>body{margin:24px;font:15px/1.5 system-ui,sans-serif;background:#16181b;color:#e8e8e6}h1{font-size:22px}h2{font-size:17px;margin:32px 0 8px}h2 small{color:#a3a7ab;font-weight:400}
figure{position:relative;margin:0 0 20px;max-width:1600px;--at:50%}figure.phone{max-width:412px}img{display:block;width:100%}img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--at))}
figure::after{content:"";position:absolute;top:0;bottom:0;left:var(--at);width:2px;background:#fff;pointer-events:none}input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}figure:focus-within{outline:2px solid #7db7ff}</style>
<h1>Left: ${a}. Right: ${b}.</h1><p>Drag across a picture to move the line. The number says how much of the picture changed.</p>
${rows.map((r) => `<h2>${r.spot.name}, ${r.light}${r.phone ? ', phone' : ''} <small>${r.share.toFixed(1)} % changed${r.spot.area === 'rest' ? ', outside the pilot area' : ''}</small></h2>
<figure${r.phone ? ' class="phone"' : ''}><img loading="lazy" src="${a}/${r.file}" alt="${a}"><img loading="lazy" src="${b}/${r.file}" alt="${b}"><input type="range" aria-label="Compare" oninput="this.parentNode.style.setProperty('--at',this.value+'%')"></figure>`).join('\n')}</html>
`;

if (args.compare) await compare(String(args.compare).split(','));
else await takePictures();
