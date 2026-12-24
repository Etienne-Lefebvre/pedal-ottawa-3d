// js/quality.js
// How much the ride asks of the computer: three levels, the menu's choice, and the automatic one.
//
// - Automatic (the default) starts phones and tablets on Low and everything else on High, then steps down while riding
//   when the frames stay slow (createGovernor), and remembers where it ended up for the next visit.
// - `built` is the level the page was opened with: its shaders are compiled for it. `level` is the one in use. Going down
//   is done while riding (`tuning`, and the switches main.js turns off); going back up needs the page to open again.
// - When the browser takes the graphics card away, the page opens once more on Low, then once with the other way to draw,
//   WebGL or WebGPU (recover, js/main.js). The one that then works is remembered.
//
// ?quality=low|medium|high picks a level for this page; ?shadows=, ?ssr=, ?bloom=, ?msaa= and ?res= (js/perf.js) go over it.
// ?engine=webgl|webgpu picks the way to draw. No three.js here.

export const LEVELS = ['low', 'medium', 'high'];
const ENGINES = ['webgpu', 'webgl'];

// shadows, ssr (reflections), bloom, msaa: whether the shaders have them at all
// shadowTile, shadowFar: pixels per shadow map, and how far the shadows reach at street level (m)
// treeNear, treeMid: full detail, then simpler trees within these distances (m)
// cull, cullMin: small things disappear at this share of their distance, but never closer than cullMin (m)
// pixels: how many to draw at most; minScale: how far the automatic resolution may go down
// people, traffic: share of the full crowd and of the cars and bicycles
// photo: pixels across the photos of the ground and the walls (js/photo-surfaces.js)
// leaves: pixels down the picture of the trees' leaves (js/tree-leaves.js)
// grass: how far the blades of grass reach around you (m), 0 for none (js/grass.js)
// clouds, cloudSteps, cloudEdges: pixels across their picture, how finely it is worked out, and finer edges on screen (js/clouds.js)
// cloudShadows: whether they throw shadows on the city
// mirror: which windows around Elgin and Laurier reflect the buildings: 2 all, 1 those of glass towers (js/glass.js)
export const PRESETS = {
  high: { grass: 16, shadows: true, ssr: true, bloom: true, msaa: true, shadowTile: 3072, shadowFar: 300, treeNear: 80, treeMid: 420, cull: 1, cullMin: 300, pixels: Infinity, minScale: 0.85, people: 1, traffic: 1, photo: 1024, leaves: 1024, mirror: 2, clouds: 768, cloudSteps: 88, cloudEdges: true, cloudShadows: true },
  medium: { grass: 11, shadows: true, ssr: false, bloom: true, msaa: true, shadowTile: 2048, shadowFar: 220, treeNear: 55, treeMid: 260, cull: 0.7, cullMin: 220, pixels: 3.7e6, minScale: 0.7, people: 0.7, traffic: 0.75, photo: 512, leaves: 1024, mirror: 1, clouds: 640, cloudSteps: 72, cloudEdges: true, cloudShadows: true },
  low: { grass: 0, shadows: false, ssr: false, bloom: false, msaa: true, shadowTile: 1024, shadowFar: 220, treeNear: 40, treeMid: 140, cull: 0.45, cullMin: 130, pixels: 2.1e6, minScale: 0.6, people: 0.4, traffic: 0.5, photo: 512, leaves: 512, mirror: 0, clouds: 512, cloudSteps: 56, cloudEdges: false, cloudShadows: false }
};

const CHOICE = 'slopottawa.quality'; // localStorage: 'low' | 'medium' | 'high', absent for automatic
const FOUND = 'slopottawa.quality.auto'; // localStorage: the level the automatic choice ended up on
const FELL = 'slopottawa.fallback'; // sessionStorage: the graphics card was taken away in this tab
const LOST = 'slopottawa.fallback.engines'; // sessionStorage: the ways to draw it was taken away from on Low, 'webgl,webgpu'
const WORKED = 'slopottawa.engine'; // localStorage: the way to draw that worked after the other one didn't
const isLevel = (id) => LEVELS.includes(id);
const read = (store, key) => { try { return globalThis[store]?.getItem(key) ?? null; } catch { return null; } };
const write = (store, key, value) => { try { if (value === null) globalThis[store].removeItem(key); else globalThis[store].setItem(key, value); return true; } catch { return false; } };

/** The level to open with. `asked`: the address, `fell`: after a lost graphics card, `chosen`: the menu, `found`: earlier automatic step, `phone` */
export function pickLevel({ asked = null, fell = false, chosen = null, found = null, phone = false } = {}) {
  if (fell) return 'low';
  if (isLevel(asked)) return asked;
  if (isLevel(chosen)) return chosen;
  if (isLevel(found)) return found;
  return phone ? 'low' : 'high';
}

/**
 * The way to draw. WebGPU where there is any, but WebGL first on Apple's phones and tablets: their WebGPU keeps more and
 * more memory for a page with many repeated shapes, until the system stops it (WebKit bugs 302711 and 303203).
 * `lost`: the ways that already lost the graphics card in this tab, `worked`: the one that worked on an earlier visit
 */
export function pickEngine({ asked = null, lost = [], worked = null, apple = false, webgpu = true } = {}) {
  if (!webgpu) return 'webgl';
  if (ENGINES.includes(asked)) return asked;
  const first = ENGINES.includes(worked) ? worked : apple ? 'webgl' : 'webgpu';
  return lost.includes(first) ? ENGINES.find((id) => !lost.includes(id)) ?? first : first;
}

// A phone or tablet: touched, with nothing else to point with (a laptop with a touch screen has its trackpad)
const phone = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const address = (key) => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(key));
const asked = address('quality');
// (an iPad says it is a Mac, one with a touch screen)
const nav = globalThis.navigator, apple = /iPhone|iPad|iPod/.test(nav?.userAgent) || (/Mac/.test(nav?.platform) && nav.maxTouchPoints > 1);
const lostEngines = () => (read('sessionStorage', LOST) || '').split(',').filter(Boolean);
const engine = pickEngine({ asked: address('engine'), lost: lostEngines(), worked: read('localStorage', WORKED), apple, webgpu: !!nav?.gpu });

const built = pickLevel({ asked, fell: read('sessionStorage', FELL) !== null, chosen: read('localStorage', CHOICE), found: read('localStorage', FOUND), phone: phone() });
/** The distances in use, read every frame */
export const tuning = { ...PRESETS[built] };
let level = built;

export const quality = {
  built,
  engine,
  apple,
  preset: PRESETS[built],
  get level() { return level; },
  /** Whether the level follows the frame rate: nobody picked one */
  get automatic() { return !isLevel(asked) && !isLevel(read('localStorage', CHOICE)) && read('sessionStorage', FELL) === null; },
  /** Whether `id` can be reached without opening the page again */
  canUse: (id) => LEVELS.indexOf(id) <= LEVELS.indexOf(built),
  /** Uses a level the shaders are ready for */
  use(id) { level = id; Object.assign(tuning, PRESETS[id]); },
  /** Remembers the menu's choice ('auto' or a level) for the next visits and returns the level it stands for */
  choose(id) {
    write('sessionStorage', FELL, null);
    write('sessionStorage', LOST, null);
    write('localStorage', FOUND, null);
    write('localStorage', CHOICE, isLevel(id) ? id : null);
    return isLevel(id) ? id : pickLevel({ phone: phone() });
  },
  /** Remembers what the automatic choice ended up on */
  settle(id) { write('localStorage', FOUND, id); },
  /**
   * The graphics card was taken away while drawing with `used`. What to try next in this tab: 'lower' (Low), 'other' (the
   * other way to draw) or null, when nothing is left. The page has to open again for it
   */
  recover(used) {
    if (!write('sessionStorage', FELL, '1')) return null; // (nothing can be remembered: it would open again for ever)
    if (built !== 'low') return 'lower';
    const lost = [...new Set([...lostEngines(), used])];
    if (nav?.gpu && !ENGINES.includes(address('engine')) && lost.length < ENGINES.length) { write('sessionStorage', LOST, lost.join(',')); return 'other'; }
    write('sessionStorage', LOST, null); // ("Try again" starts over)
    return null;
  },
  /** The ride has been running for a while with `used`: next time straight away, if the other one didn't work */
  settleEngine(used) { if (lostEngines().length) write('localStorage', WORKED, used); }
};

/** The pixel ratios to draw at in a window of `width` x `height` on a screen of `density`: { start, max } */
export function pixelRatios({ width, height, density = 1, pixels = Infinity, minScale = 0.85 }) {
  const fits = Math.max(minScale, Math.sqrt(pixels / Math.max(1, width * height)));
  const max = Math.min(Math.max(1, Math.min(density, 1.5)), fits);
  return { start: Math.min(1, max), max };
}

/**
 * The automatic step down. update(frame ms, now) is called every frame and returns the level to go to, or null. Frames
 * that stay under 45 a second for 8 seconds (after the resolution had its chance: js/dynamic-resolution.js) take one step;
 * each step is judged after 8 more. When not even Low is faster, something else is the limit (a battery saver that holds
 * the display at 30, another program): back to the first level, and no more tries. `settled(level)`: a step that helped.
 */
export function createGovernor({ from, settled = () => {}, slowMs = 22, windowMs = 8000, better = 0.92 }) {
  let at = LEVELS.indexOf(from), first = 0, sum = 0, frames = 0, startedOn = at, slowest = 0, stepped = false, done = at <= 0;
  const restart = (now) => { first = now; sum = 0; frames = 0; };
  return {
    get done() { return done; },
    /** Forget the last seconds: a teleport, a hidden tab */
    reset(now) { restart(now); },
    update(ms, now) {
      if (done) return null;
      if (!first) restart(now);
      sum += Math.min(ms, 150); frames++;
      if (now - first < windowMs) return null;
      const mean = sum / frames;
      restart(now);
      if (stepped && mean < slowest * better) { settled(LEVELS[at]); startedOn = at; slowest = mean; stepped = false; }
      if (mean <= slowMs) { stepped = false; return null; }
      if (at > 0) { if (!stepped) slowest = mean; stepped = true; return LEVELS[--at]; }
      done = true;
      return startedOn === at ? null : LEVELS[startedOn];
    }
  };
}
