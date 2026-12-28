// A lighter start where a browser gives a page little memory: on iPhones and iPads from the first time, elsewhere after starts that failed.
//   0  as usual
//   1  light: the large pictures at half size, the city built nearer round the rider, drawing programs made a few at a time, graphics on Low (but as sharp as on other phones)
//   2  lightest: nearer still, with fewer cars and people, the largest pictures at a quarter, the lamps' light close by only, and fewer pixels
// No browser says how much memory a page may use, nor why it stopped one. So every step of the start is noted (localStorage). A note that is still open the next time means that the page was stopped there.
// Then the ride starts one level lighter, and after the lightest it says so instead of trying for ever. ?gentle=0, 1 or 2 picks a level, for the checks.
const KEY = 'pedal-ottawa-start', page = typeof document !== 'undefined' && typeof localStorage !== 'undefined' && typeof location !== 'undefined', DAY = 864e5;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = n => { try { localStorage.setItem(KEY, JSON.stringify(n)); return true; } catch { return false; } };

/** An iPad says that it is a Mac, but no Mac has a touch screen. */
export const isApple = ({ userAgent: u = '', maxTouchPoints: t = 0 }) => /iPhone|iPad|iPod/.test(u) || /Macintosh/.test(u) && t > 1;
/** What follows from the last note. base: the level this device starts with, touch: phones and tablets, where one failed start is enough to go lighter; elsewhere it takes two. */
export function after(n, { base = 0, touch = false, now = Date.now() } = {}) {
  const stopped = !!n.open && now - n.at < DAY, need = touch ? 1 : 2; let level = n.until > now ? Math.max(base, n.level || 0) : base, fails = stopped ? n.fine ? 1 : (n.fails || 0) + 1 : 0, until = n.until > now ? n.until : 0, stop = false;
  if (fails >= need) { if (level < 2) { level++; fails = 0; until = now + 30 * DAY; } else if (n.fine) fails = 0; /* it had been riding for a while: simply once more */ else stop = true; }
  return { level, fails, until, stop, last: stopped ? { step: n.step || '', why: n.why || 'page' } : null };
}

const asked = page && /[?&]gentle=([012])/.exec(location.search), apple = page && isApple(navigator), touch = page && matchMedia('(pointer: coarse)').matches;
const found = page ? after(read(), { base: apple ? 1 : 0, touch }) : { level: 0 }, note = { open: false, at: 0, fine: false, fails: found.fails, level: found.level, until: found.until };
/** 0, 1 or 2: see above */
export const gentle = asked ? +asked[1] : found.level;
/** Whether even the lightest start failed, and how the last one ended: { step, why: 'graphics' or 'page' } */
export const stopped = !asked && found.stop ? found.last || {} : null;
/** One of three values, by level */
export const by = (usual, light, lightest = light) => [usual, light, lightest][gentle];

let leaving = false; const write = o => keep(Object.assign(note, { at: Date.now() }, o));
/** The start begins: from here on, a page that ends without a word has been stopped. */
export function begin() {
  if (asked) return; write({ open: !document.hidden }); addEventListener('pagehide', () => { if (!leaving) write({ open: false }); }); document.addEventListener('visibilitychange', () => { if (!leaving) write({ open: !document.hidden }); }); // (what sleeps in the background may be put away at any time)
}
export const step = (k, name) => { if (!asked) write({ step: `${name || (note.step || '').replace(/ \d+ %$/, '')} ${Math.round(k * 100)} %` }); };
/** The ride runs: after a minute the start counts as a good one. */
export function riding() { if (asked) return; setTimeout(() => write({ fine: true, fails: 0 }), 60000); setInterval(() => { if (!document.hidden) write({}); }, 60000); }
/** The graphics card was taken away. True if it makes sense to open the page again. */
export function lost() { leaving = true; return !asked && write({ open: true, why: 'graphics' }); }
/** Once more, at the lightest */
export function again() { leaving = true; keep({ open: false, level: 2, until: Date.now() + 30 * DAY }); location.reload(); }

/** A picture that was read from a file, at half its size where the start is light, and the largest at a quarter in the lightest. Small ones stay as they are. */
export async function lighter(im, from = 1024) {
  if (!gentle || im.width < from) return im; const k = gentle > 1 && im.width >= 2048 ? 2 : 1;
  try { const s = await createImageBitmap(im, { resizeWidth: im.width >> k, resizeHeight: im.height >> k, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (s.width !== im.width >> k) { s.close(); return im; } im.close(); return s; } catch { return im; }
}
/** The same for n pictures of plain numbers (RGBA), one after the other */
export function halved(d, w, h, n = 1) {
  const W = w >> 1, H = h >> 1, o = new Uint8Array(W * H * 4 * n); let q = 0;
  for (let k = 0; k < n; k++) for (let y = 0; y < H; y++) for (let x = 0, a = (k * h + y * 2) * w * 4, b = a + w * 4; x < W; x++, a += 8, b += 8) for (let c = 0; c < 4; c++) o[q++] = d[a + c] + d[a + 4 + c] + d[b + c] + d[b + 4 + c] + 2 >> 2;
  return o;
}
