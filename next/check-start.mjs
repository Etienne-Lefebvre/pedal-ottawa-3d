// Starts that fail (src/gentle.js): pretends to be an iPhone, takes the graphics card away again and again, and checks what the page does. Then once more after an ordinary reload. usage: node next/check-start.mjs [picture.png of the page that gives up]
import { open } from './open.mjs';
const KEY = 'pedal-ottawa-start', userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
const g = await open({ size: [393, 660], deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent, note: true, init: `if (!sessionStorage.seen) { sessionStorage.seen = 1; localStorage.removeItem('${KEY}'); }` }), p = g.page; let bad = 0;
const up = () => p.waitForFunction(() => !!(window.LDN && LDN.renderer) || !!document.querySelector('.err'), null, { timeout: 90000 }), next = f => Promise.all([p.waitForNavigation({ timeout: 20000 }), f()]).then(up);
const lose = () => next(() => p.evaluate(() => { LDN.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); }).catch(() => { }));
const check = async (what, level, stopped) => { const [n, err] = await p.evaluate(k => [JSON.parse(localStorage.getItem(k)), document.querySelector('.err')?.innerText?.replace(/\s+/g, ' ') || ''], KEY), ok = n.level === level && !!err === stopped; if (!ok) bad++; console.log(ok ? 'ok ' : 'NOT AS PLANNED', what, `| level ${n.level}, planned ${level} |`, err || 'riding'); };
await check('an iPhone starts light', 1, false);
await lose(); await check('the graphics card taken away: lighter', 2, false);
await lose(); await check('and once more: the page says so', 2, true); if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
await next(() => p.click('.err .again')); await check('Try again', 2, false);
await next(() => p.evaluate(() => location.reload())); await check('an ordinary reload is no failed start', 2, false);
const errors = [...new Set(g.errors)]; for (const e of errors.slice(0, 5)) console.log('ERROR', e.slice(0, 400)); await g.close(); process.exit(bad || errors.length ? 1 : 0);
