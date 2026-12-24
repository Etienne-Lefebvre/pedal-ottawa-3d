// tools/check-speed.mjs
// Rides the same bit of Elgin at each quality level and compares what a frame costs with the limits (tools/speed-limits.json).
//
//   npm run check:speed                    # high, medium, low and the phone's drawing, one after the other (about two minutes)
//   npm run check:speed -- --levels=high   # one of them
//   npm run check:speed -- --set           # write the limits: what was measured plus the room given in the file
//   npm run check:speed -- --set=nightGpuMs  # only the ones named, separated by commas
//
// The milliseconds belong to the computer the limits were written on: on another one, run --set on the old code first.
// Close other programs, and don't run it next to another check. The phone's line uses this computer's graphics card, so
// only its counts and its memory say something about a phone.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openRide, options } from './open-ride.mjs';

const FILE = path.join(ROOT, 'tools', 'speed-limits.json'), args = options(), plan = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const levels = String(args.levels || Object.keys(plan.levels).join(',')).split(',');
let over = 0;
for (const id of levels) {
  const level = plan.levels[id];
  const ride = await openRide({ url: args.url, size: level.size, webgl: !!level.webgl, query: `perf=1&quality=${level.quality}&res=${level.res ?? 1}` });
  let m;
  try {
    const { page } = ride;
    const measure = async (ms) => { await page.evaluate(() => __perf.startWindow()); await page.waitForTimeout(ms); return page.evaluate(() => __perf.readWindow()); };
    await page.evaluate(() => { __slopottawa.season('ete'); __slopottawa.time('midday'); __slopottawa.mode('cyclist'); __slopottawa.teleport('laurierelgin'); });
    await page.waitForTimeout(2500);
    const corner = await measure(5000);
    await page.evaluate(() => __slopottawa.teleport('elginsomerset')); await page.waitForTimeout(2000);
    await page.keyboard.down('KeyW'); const riding = await measure(8000); await page.keyboard.up('KeyW');
    // The lamps, the lit windows and the long shadows make evening and night dearer than midday: the same corner once more
    const later = {};
    for (const [name, time] of level.webgl ? [] : [['eveningGpuMs', 'twilight'], ['nightGpuMs', 'midnight']]) {
      await page.evaluate((t) => { __slopottawa.time(t); __slopottawa.teleport('laurierelgin'); }, time); await page.waitForTimeout(2500);
      later[name] = (await measure(4000)).gpuMs?.total;
    }
    // Under the trees of Confederation Park, where leaves fill the picture
    if (!level.webgl) {
      await page.evaluate(async () => {
        const { surfaceHeight } = await import(new URL('js/terrain.js', location.href).href), y = surfaceHeight(92, -88) + 1.9;
        __slopottawa.time('midday'); __slopottawa.setCamera(92, y, -88, 20, y + 2, 20);
      });
      await page.waitForTimeout(2000);
      later.parkGpuMs = (await measure(4000)).gpuMs?.total;
    }
    const worst = (f) => { const v = [corner, riding].map(f).filter((n) => n != null); return v.length ? Math.max(...v) : null; };
    m = { gpuMs: worst((w) => w.gpuMs?.total), cpuMs: worst((w) => w.cpuMs.total), frameMs: worst((w) => w.frameMs.p50), draws: worst((w) => Math.round(w.drawCallsTotal)), millionTriangles: worst((w) => Math.round(w.trianglesTotal / 1e4) / 100), graphicsMB: Math.round((await page.evaluate(() => __perf.memory())).total / 1048576), ...later };
  } finally { await ride.close(); }
  if (args.set) level.limits = { ...level.limits, ...Object.fromEntries(Object.entries(m).filter(([k, v]) => v != null && plan.room[k] != null && !(level.webgl && /Ms$/.test(k)) && (args.set === true || args.set.split(',').includes(k)))
    .map(([k, v]) => [k, Math.round(v * plan.room[k] * 100) / 100])) };
  console.log(`\n${id} (${level.size.join(' × ')}${level.webgl ? ', WebGL' : ''})`);
  for (const [k, v] of Object.entries(m)) { if (v == null) continue; const limit = level.limits?.[k], bad = limit != null && v > limit; if (bad) over++; console.log(`  ${k.padEnd(17)} ${String(v).padStart(8)}${limit != null ? `   limit ${limit}${bad ? '   OVER' : ''}` : ''}`); }
  for (const e of ride.errors) { over++; console.log('  error in the page:', e); }
}
if (args.set) { fs.writeFileSync(FILE, JSON.stringify(plan, null, 2) + '\n'); console.log('\nlimits written'); }
else { console.log(over ? `\n${over} over the limit or wrong` : '\nwithin the limits'); if (over) process.exitCode = 1; }
