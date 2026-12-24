// Opens the new ride in a test browser, for the measurements and pictures. One at a time.
import os from 'node:os'; import path from 'node:path'; import { execSync } from 'node:child_process';
import { chromium } from 'playwright'; import { serve } from './serve.mjs';

export const memory = () => { try { return +execSync('nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits').toString().trim(); } catch { return NaN; } }; // MB on the graphics card, all programs together
export async function open({ size = [2560, 1440], query = '', port = 8791, free = false, init = null, profile = path.join(os.tmpdir(), 'slop-next-profile') } = {}) {
  const server = await serve(port), b = await chromium.launchPersistentContext(profile, { viewport: { width: size[0], height: size[1] }, channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', ...(free ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
  const page = b.pages()[0] || await b.newPage(), errors = [], notes = [];
  page.on('pageerror', e => errors.push('page: ' + (e.stack || e).toString().slice(0, 600))); page.on('console', m => { const t = m.text(); if (m.type() === 'error') errors.push(t.slice(0, 1500)); else if (/buildings|LAND/.test(t)) notes.push(t); });
  await page.addInitScript(() => { window.MARKS = []; window.MARK = t => MARKS.push([Math.round(performance.now()), t]); });
  if (init) await page.addInitScript(init);
  const t = Date.now(), close = async () => { await b.close(); server.close(); }; await page.goto(`http://127.0.0.1:${port}/` + (query ? '?' + query : ''));
  for (;;) { await new Promise(r => setTimeout(r, 200)); if (await page.evaluate(() => !!(window.LDN && LDN.mode) || !!document.querySelector('.err')).catch(() => false)) break; if (errors.some(e => e.startsWith('page:')) && Date.now() - t > 4000) break; /* an error while starting: no use waiting */ if (Date.now() - t > 100000) { errors.push('never ready'); break; } }
  const loaded = Date.now() - t; if (!await page.evaluate(() => !!window.LDN)) { console.log('did not start', errors.slice(0, 4).join('\n')); await close(); process.exit(1); }
  await page.evaluate(() => Promise.race([LDN.warm, new Promise(r => setTimeout(r, 120000))])); const warm = Date.now() - t;
  await page.evaluate(() => { LDN.fly = null; LDN.ui.riding(true); LDN.ui.loadEl?.remove(); document.getElementById('ui').style.display = 'none'; });
  return { page, errors, notes, loaded, warm, marks: () => page.evaluate(() => MARKS), close };
}
