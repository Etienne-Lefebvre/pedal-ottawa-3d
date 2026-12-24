// tools/open-ride.mjs
// Opens the ride in a test browser for the checks (reference-views, check-objects, check-speed): the files come straight
// from this folder, so no server has to run. Pass --url= to a check to look at a served copy instead.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'http://localhost:1/'; // (never reached: every request to it is answered below. localhost, because WebGPU needs a trusted address)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

export const options = (words = process.argv.slice(2)) => Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => { const [k, v] = w.slice(2).split('='); return [k, v ?? true]; }));

/**
 * One browser with the ride open and ready: { page, errors, close }. `webgl` draws the way phones without WebGPU do.
 * `device`: more of what Playwright can pretend (userAgent, hasTouch…). `edit`: { 'js/file.js': (text) => text } changes a file on its way, in this browser only. `before` runs in the page first.
 */
export async function openRide({ query = '', size = [1280, 720], webgl = false, device = {}, edit = {}, before = null, url = null, flags = [] } = {}) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(webgl ? ['--use-angle=vulkan', '--enable-features=Vulkan'] : ['--enable-unsafe-webgpu']), '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...flags] });
  const errors = [], base = url || HOST;
  try {
    const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, ...device });
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
    if (webgl) await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
    if (before) await page.addInitScript(before);
    await page.route((u) => u.href.startsWith(base), async (route) => {
      const name = decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(base).pathname.length)) || 'index.html';
      if (url && !edit[name]) return route.continue();
      const file = path.join(ROOT, name);
      let body;
      if (url) body = Buffer.from(await (await route.fetch()).body());
      else if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
      else body = fs.readFileSync(file);
      if (edit[name]) body = edit[name](body.toString('utf8'));
      return route.fulfill({ body, contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
    });
    await page.goto(`${base}?${query}`);
    await page.waitForFunction(() => window.__slopottawa?.ready, null, { timeout: 90000, polling: 200 });
    return { page, errors, close: () => browser.close() };
  } catch (e) { await browser.close(); throw e; }
}
