// Opens the new ride in a test browser, for the measurements and pictures. One at a time.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execSync } from 'node:child_process';
import { chromium } from 'playwright'; import { serve, serveFolder } from './serve.mjs';

export const memory = () => { try { return +execSync('nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits').toString().trim(); } catch { return NaN; } }; // MB on the graphics card, all programs together
// Only one test browser runs at a time, whoever starts it: the next one waits here until the one before has closed (or is gone).
const LOCK = path.join(os.tmpdir(), 'slop-next.lock'), alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function turn() { for (let said = false; ;) { try { fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' }); process.on('exit', free); return; } catch { let pid = 0; try { pid = +fs.readFileSync(LOCK, 'utf8'); } catch { continue; } if (pid && !alive(pid)) { try { if (+fs.readFileSync(LOCK, 'utf8') === pid) fs.unlinkSync(LOCK); } catch { } continue; } if (!said) { console.error('waiting for the other test browser to finish'); said = true; } await new Promise(r => setTimeout(r, 500 + Math.random() * 500)); } } }
function free() { try { if (+fs.readFileSync(LOCK, 'utf8') === process.pid) fs.unlinkSync(LOCK); } catch { } }
/** The browser before this one may still be closing: then its folder is locked for a moment. */
async function start(...a) { for (let k = 0; ; k++) try { return await chromium.launchPersistentContext(...a); } catch (e) { if (k > 4) throw e; await new Promise(r => setTimeout(r, 1500)); } }
export async function open({ size = [2560, 1440], query = '', port = 8791, free: fast = false, init = null, profile = path.join(os.tmpdir(), 'slop-next-profile'), site = null, log = [], at = '', slow = 0, watch = null, flags = [], whole = false, note = false, ...more } = {}) { /* site: a finished folder instead of the files as they are, log: what it was asked for, at: the page in it, slow: Mbit/s of the line, whole: the whole city stands, not only the blocks round the start, note: keep what the last start noted */
  await turn(); const server = await (site ? serveFolder(path.resolve(site), port, log) : serve(port)), b = await start(profile, { viewport: { width: size[0], height: size[1] }, channel: 'chrome', headless: true, ...more, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', ...flags, ...(fast ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
  const page = b.pages()[0] || await b.newPage(), errors = [], notes = []; watch?.(page);
  page.on('pageerror', e => errors.push('page: ' + (e.stack || e).toString().slice(0, 600))); page.on('console', m => { const t = m.text(); if (m.type() === 'error') errors.push(t.slice(0, 1500)); else if (/buildings|LAND/.test(t)) notes.push(t); });
  await page.addInitScript(() => { window.MARKS = []; window.MARK = t => MARKS.push([Math.round(performance.now()), t]); });
  if (!note) await page.addInitScript(() => { try { localStorage.removeItem('pedal-ottawa-start'); } catch { } }); // a test browser is closed without a word: the next one shouldn't take that for a start that failed (src/gentle.js)
  if (init) await page.addInitScript(init);
  const t = Date.now(), close = async () => { await b.close(); server.close(); free(); }; if (slow) await (await b.newCDPSession(page)).send('Network.emulateNetworkConditions', { offline: false, latency: 30, downloadThroughput: slow * 125000, uploadThroughput: slow * 25000 }); await page.goto(`http://127.0.0.1:${port}/` + at + (query ? '?' + query : ''));
  for (;;) { await new Promise(r => setTimeout(r, 200)); if (await page.evaluate(() => !!(window.LDN && LDN.mode) || !!document.querySelector('.err')).catch(() => false)) break; if (errors.some(e => e.startsWith('page:')) && Date.now() - t > 4000) break; /* an error while starting: no use waiting */ if (Date.now() - t > 100000) { errors.push('never ready'); break; } }
  const loaded = Date.now() - t; if (!await page.evaluate(() => !!window.LDN)) { console.log('did not start', errors.slice(0, 4).join('\n')); await close(); process.exit(1); }
  await page.evaluate(() => Promise.race([LDN.warm, new Promise(r => setTimeout(r, 120000))])); const warm = Date.now() - t;
  if (whole) await page.evaluate(() => LDN.whole());
  await page.evaluate(() => { LDN.fly = null; LDN.ui.riding(true); LDN.ui.loadEl?.remove(); document.getElementById('ui').style.display = 'none'; });
  return { page, errors, notes, loaded, warm, marks: () => page.evaluate(() => MARKS), close };
}
