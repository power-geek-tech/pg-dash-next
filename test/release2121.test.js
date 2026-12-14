// 2.12.1: the moving backgrounds run a little faster. Only their speed changed: what stops them, and how often the grid is drawn, did not.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';
import {STEAMPUNK_CSS, gearImage} from '../src/ui/steampunk-styles.js';
import {createScene} from '../src/ui/synthwave-scene.js';

test('Studio\'s wallpaper drifts in 17, 21 and 24 seconds', () => {
  assert.match(CSS, /\.blob\{animation-name:drift2;animation-duration:17s\}\.b2\{animation-duration:21s\}\.b3\{animation-duration:24s\}/);
});

test('Steampunk\'s gears turn faster, and the two that mesh pass their teeth at the same rate', () => {
  const big = +STEAMPUNK_CSS.match(/animation:gear (\d+)s linear infinite/)[1];
  const b2 = STEAMPUNK_CSS.match(/\.b2\{[^}]*animation-duration:(\d+)s/), b3 = STEAMPUNK_CSS.match(/\.b3\{[^}]*animation:gear-back (\d+)s/);
  assert.deepEqual([big, +b2[1], +b3[1]], [192, 128, 80]);
  assert.ok(b2.input.includes(gearImage(16, 5)) && b3.input.includes(gearImage(10, 4)));   // 16 and 10 teeth
  assert.equal(+b2[1] / 16, +b3[1] / 10);
});

test('Steampunk\'s gears still stop for every motion mode but on, under a panel and in Clock Mode', () => {
  assert.match(STEAMPUNK_CSS, /:is\(\[data-motion=still\],\[data-motion=off\],\[data-motion=static\]\) \.blob\{animation:none\}/);
  assert.match(STEAMPUNK_CSS, /:is\(\[data-motion=lite\],\[data-sheet\],\[data-clock\]\) \.blob\{animation-play-state:paused\}/);
});

test('Synthwave\'s grid moves one square in 2.08 seconds, drawn no more often than every 40 ms', () => {
  const ys = [];
  const ctx = new Proxy({}, {get: (t, k) => k === 'clearRect' ? () => ys.push([]) : k === 'fillRect' ? (x, y, w, h) => ys.at(-1)?.push(y + h / 2) : k in t ? t[k] : () => ({addColorStop() {}}), set: (t, k, v) => { t[k] = v; return true; }});
  const host = {ownerDocument: {createElement: () => ({getContext: () => ctx, remove() {}})}, clientWidth: 800, clientHeight: 500, append() {}};
  let next = null;
  const old = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame = f => { next = f; return 1; }; globalThis.cancelAnimationFrame = () => { next = null; };
  try {
    createScene(host, () => true).sync();
    const start = ys.at(-1), drawn = ys.length;
    next(39); assert.equal(ys.length, drawn);
    for (let t = 40; t <= 1040; t += 40) next(t);
    assert.equal(ys.length, drawn + 26);
    // 1040 ms is half of 2080: the nearest line is halfway through its square, at 3 / (3 + 1 - .5) of the floor's 200 px.
    assert.ok(Math.abs(Math.max(...ys.at(-1).filter(y => y < 200)) - 200 * 3 / 3.5) < .5);
    for (let t = 1080; t <= 2080; t += 40) next(t);
    assert.ok(ys.at(-1).every((y, i) => Math.abs(y - start[i]) < .5));   // a whole square later it looks as it did
  } finally { [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = old; }
});
