// What the page tries when the browser takes the graphics card away: Low, then the other way to draw, then it says so.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pickEngine } from '../js/quality.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
let visit = 0;
/** Opens the page: a fresh js/quality.js in a browser like this one. The same stores: the same tab */
async function open({ gpu = true, userAgent = 'Android', touch = true, search = '', session, local }) {
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  put('navigator', { userAgent, platform: '', maxTouchPoints: touch ? 5 : 0, gpu: gpu ? {} : undefined });
  put('matchMedia', (q) => ({ matches: touch && q === '(pointer: coarse)' }));
  put('location', { search }); put('sessionStorage', session); put('localStorage', local);
  return (await import(`../js/quality.js?visit=${++visit}`)).quality;
}

test('the way to draw: WebGPU where there is any, WebGL first on an iPhone', () => {
  assert.equal(pickEngine(), 'webgpu');
  assert.equal(pickEngine({ webgpu: false, asked: 'webgpu' }), 'webgl');
  assert.equal(pickEngine({ apple: true }), 'webgl');
  assert.equal(pickEngine({ apple: true, asked: 'webgpu' }), 'webgpu');
  assert.equal(pickEngine({ apple: true, lost: ['webgl'] }), 'webgpu');
  assert.equal(pickEngine({ apple: true, worked: 'webgpu' }), 'webgpu');
  assert.equal(pickEngine({ apple: true, worked: 'webgpu', lost: ['webgpu'] }), 'webgl');
  assert.equal(pickEngine({ lost: ['webgpu', 'webgl'] }), 'webgpu');
});

test('an iPhone: WebGL, then WebGPU, then the message, and "Try again" starts over', async () => {
  const tab = { userAgent: IPHONE, session: store(), local: store() };
  let q = await open(tab);
  assert.deepEqual([q.engine, q.built], ['webgl', 'low']);
  assert.equal(q.recover('webgl'), 'other');
  q = await open(tab);
  assert.deepEqual([q.engine, q.built], ['webgpu', 'low']);
  assert.equal(q.recover('webgpu'), null);
  assert.equal((await open(tab)).engine, 'webgl');
});

test('the way that works is remembered for the next visit, and only after the other one failed', async () => {
  const tab = { userAgent: IPHONE, session: store(), local: store() };
  (await open(tab)).settleEngine('webgl');
  assert.equal(tab.local.getItem('slopottawa.engine'), null);
  (await open(tab)).recover('webgl');
  (await open(tab)).settleEngine('webgpu');
  assert.equal((await open({ ...tab, session: store() })).engine, 'webgpu');
});

test('a computer: Low first, then the other way to draw', async () => {
  const tab = { userAgent: 'Windows', touch: false, session: store(), local: store() };
  let q = await open(tab);
  assert.deepEqual([q.engine, q.built], ['webgpu', 'high']);
  assert.equal(q.recover('webgpu'), 'lower');
  q = await open(tab);
  assert.deepEqual([q.engine, q.built], ['webgpu', 'low']);
  assert.equal(q.recover('webgpu'), 'other');
  assert.equal((await open(tab)).engine, 'webgl');
});

test('no second way: without WebGPU, with a way asked for in the address, or where nothing can be remembered', async () => {
  assert.equal((await open({ gpu: false, session: store(), local: store() })).recover('webgl'), null);
  assert.equal((await open({ search: '?engine=webgl', session: store(), local: store() })).recover('webgl'), null);
  assert.equal((await open({ session: undefined, local: undefined })).recover('webgpu'), null);
});

test('every answer of recover() has its sentence on the loading screen', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const what of ['lower', 'other']) assert.match(page, new RegExp(`${what}: \\['[^']+', '[^']+'\\]`));
});
